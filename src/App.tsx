import { useEffect, useMemo, useState } from "react";
import { BundleCartBar } from "./components/BundleCartBar";
import { DealsTable } from "./components/DealsTable";
import { FilterToolbar } from "./components/FilterToolbar";
import { GameOffersDrawer } from "./components/GameOffersDrawer";
import {
  buildStoreLogisticsIndex,
  getStoreLogistics,
} from "./data/storeLogistics";
import { enrichDealRow } from "./lib/grouping";
import { fetchActiveStores, fetchComparatorDeals } from "./lib/queries";
import type {
  ComparatorSort,
  DealRow,
  EnrichedDeal,
  RadarFilters,
  StoreRow,
  ZoneKey,
} from "./types/radar";
import "./App.css";

const DEFAULT_FILTERS: RadarFilters = {
  search: "",
  zone: "all",
  onlyStock: true,
  excludePreorder: true,
  onlyDeals: false,
  onlyLocalPickup: false,
  minStores: 2,
  minDiscountPct: null,
  sort: "deals",
};

function readInitialFilters(): RadarFilters {
  const params = new URLSearchParams(window.location.search);
  const zoneParam = params.get("zone");
  const sortParam = params.get("sort");

  const zone: ZoneKey =
    zoneParam === "all" ||
    zoneParam === "vina_valpo" ||
    zoneParam === "santiago" ||
    zoneParam === "regiones"
      ? zoneParam
      : DEFAULT_FILTERS.zone;

  const validSorts: ComparatorSort[] = ["deals", "price_asc", "price_desc", "coverage", "recent"];
  const sort: ComparatorSort =
    sortParam && validSorts.includes(sortParam as ComparatorSort)
      ? (sortParam as ComparatorSort)
      : DEFAULT_FILTERS.sort;

  const minStoresRaw = Number(params.get("minStores"));
  const minStores =
    Number.isFinite(minStoresRaw) && minStoresRaw >= 1 ? minStoresRaw : DEFAULT_FILTERS.minStores;

  return {
    search: params.get("q") ?? DEFAULT_FILTERS.search,
    zone,
    onlyStock: params.get("stock") !== "0",
    excludePreorder: params.get("nopre") !== "0",
    onlyDeals: params.get("deals") === "1",
    onlyLocalPickup: zone === "all" ? false : params.get("pickup") === "1",
    minStores,
    minDiscountPct: null,
    sort,
  };
}

function syncFiltersToUrl(filters: RadarFilters) {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("q", filters.search.trim());
  if (filters.zone !== DEFAULT_FILTERS.zone) params.set("zone", filters.zone);
  if (!filters.onlyStock) params.set("stock", "0");
  if (!filters.excludePreorder) params.set("nopre", "0");
  if (filters.onlyDeals) params.set("deals", "1");
  if (filters.onlyLocalPickup && filters.zone !== "all") params.set("pickup", "1");
  if (filters.minStores !== DEFAULT_FILTERS.minStores) params.set("minStores", String(filters.minStores));
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set("sort", filters.sort);

  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}

export default function App() {
  const [filters, setFilters] = useState<RadarFilters>(readInitialFilters);
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [rows, setRows] = useState<DealRow[]>([]);
  const [stores, setStores] = useState<StoreRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<EnrichedDeal | null>(null);
  const [bundleItems, setBundleItems] = useState<EnrichedDeal[]>([]);

  useEffect(() => {
    let active = true;
    fetchActiveStores()
      .then((data) => {
        if (active) setStores(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(filters.search), 250);
    return () => window.clearTimeout(t);
  }, [filters.search]);

  useEffect(() => {
    syncFiltersToUrl(filters);
  }, [filters]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchComparatorDeals({
      search: debouncedSearch,
      onlyStock: filters.onlyStock,
      excludePreorder: filters.excludePreorder,
      minStores: filters.minStores,
      minDiscountPct: filters.onlyDeals ? 10 : filters.minDiscountPct,
      sort: filters.sort,
      limit: 60,
      offset: 0,
    })
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    debouncedSearch,
    filters.onlyStock,
    filters.excludePreorder,
    filters.minStores,
    filters.onlyDeals,
    filters.minDiscountPct,
    filters.sort,
  ]);

  const logisticsIndex = useMemo(() => buildStoreLogisticsIndex(stores), [stores]);

  const bundleSubtotalsByStore = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of bundleItems) {
      const store = item.best_store_name || "Tienda";
      const price = item.bestPriceNum ?? 0;
      map.set(store, (map.get(store) ?? 0) + price);
    }
    return map;
  }, [bundleItems]);

  const enrichedDeals = useMemo(() => {
    const list = rows.map((r) =>
      enrichDealRow(r, filters.zone, bundleSubtotalsByStore, logisticsIndex)
    );
    if (!filters.onlyLocalPickup || filters.zone === "all") return list;
    return list.filter((d) => d.hasPickupInZone);
  }, [rows, filters.zone, filters.onlyLocalPickup, bundleSubtotalsByStore, logisticsIndex]);

  const selectedIds = useMemo(
    () => new Set(bundleItems.map((item) => item.game_id)),
    [bundleItems]
  );

  const toggleBundle = (deal: EnrichedDeal) => {
    setBundleItems((prev) => {
      const exists = prev.some((x) => x.game_id === deal.game_id);
      if (exists) return prev.filter((x) => x.game_id !== deal.game_id);
      return [...prev, deal];
    });
  };

  const totalServerCount = rows[0]?.total_count ?? rows.length;
  const activeZoneLogistics = getStoreLogistics(null, filters.zone);

  return (
    <main className="radar-shell">
      <header className="radar-header">
        <div>
          <span className="radar-kicker">Chile · Comparador de juegos de mesa</span>
          <h1>BoardGameRadar</h1>
          <p className="submeta">
            Envío gratis referencial:{" "}
            {activeZoneLogistics.freeShippingFrom
              ? `$${activeZoneLogistics.freeShippingFrom.toLocaleString("es-CL")}`
              : "variable"}{" "}
            · Base estimada: ${activeZoneLogistics.flatShippingEstimate.toLocaleString("es-CL")}
          </p>
        </div>
      </header>

      <FilterToolbar
        filters={filters}
        totalCount={totalServerCount}
        visibleCount={enrichedDeals.length}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {loading && <p className="radar-status">Cargando ofertas...</p>}
      {error && <p className="error-text">Error: {error}</p>}

      {!loading && !error && (
        <DealsTable
          deals={enrichedDeals}
          selectedIds={selectedIds}
          onSelectGame={setSelectedDeal}
          onToggleBundle={toggleBundle}
        />
      )}

      <GameOffersDrawer
        deal={selectedDeal}
        zone={filters.zone}
        bundleSubtotalsByStore={bundleSubtotalsByStore}
        onClose={() => setSelectedDeal(null)}
      />

      <BundleCartBar
        items={bundleItems}
        zone={filters.zone}
        logisticsIndex={logisticsIndex}
        onRemove={(id) => setBundleItems((prev) => prev.filter((x) => x.game_id !== id))}
        onClear={() => setBundleItems([])}
      />
    </main>
  );
}
