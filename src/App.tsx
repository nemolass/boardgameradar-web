import { useEffect, useMemo, useRef, useState } from "react";
import { BundleCartBar } from "./components/BundleCartBar";
import { CatalogAccordionSection, type CatalogGameGroup } from "./components/CatalogAccordionSection";
import { DealsTable } from "./components/DealsTable";
import { FilterToolbar } from "./components/FilterToolbar";
import { GameOffersDrawer } from "./components/GameOffersDrawer";
import { WhatsHotSection } from "./components/WhatsHotSection";
import {
  buildStoreLogisticsIndex,
  getStoreLogistics,
} from "./data/storeLogistics";
import { enrichDealRow, enrichOfferRow } from "./lib/grouping";
import { fetchActiveStores, fetchComparatorDeals, fetchGameOffers } from "./lib/queries";
import { buildCatalogGameGroups, buildHotDealItems } from "./lib/sectionsAdapter";
import type {
  ComparatorSort,
  DealRow,
  EnrichedDeal,
  EnrichedOffer,
  RadarFilters,
  StoreRow,
  ZoneKey,
} from "./types/radar";
import "./App.css";

type ActiveSection = "comparator" | "hot" | "catalog";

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

function readInitialTab(): ActiveSection {
  const tab = new URLSearchParams(window.location.search).get("tab");
  if (tab === "hot" || tab === "catalog" || tab === "comparator") return tab;
  return "comparator";
}

function syncTabToUrl(tab: ActiveSection) {
  const params = new URLSearchParams(window.location.search);
  if (tab === "comparator") {
    params.delete("tab");
  } else {
    params.set("tab", tab);
  }
  const currentTab = new URLSearchParams(window.location.search).get("tab");
  if (currentTab === "hot" || currentTab === "catalog") params.set("tab", currentTab);
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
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

  const currentTab = new URLSearchParams(window.location.search).get("tab");
  if (currentTab === "hot" || currentTab === "catalog") params.set("tab", currentTab);
  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>(readInitialTab);
  const [filters, setFilters] = useState<RadarFilters>(readInitialFilters);
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [rows, setRows] = useState<DealRow[]>([]);
  const [stores, setStores] = useState<StoreRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<EnrichedDeal | null>(null);
  const [bundleItems, setBundleItems] = useState<EnrichedDeal[]>([]);

  // Caché de ofertas completas por game_id para el Listado completo
  const [offersByGameId, setOffersByGameId] = useState<Record<string, EnrichedOffer[]>>({});
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [loadingGameIds, setLoadingGameIds] = useState<Set<string>>(() => new Set());
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const requestedGameIdsRef = useRef<Set<string>>(new Set());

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
    syncTabToUrl(activeSection);
  }, [activeSection]);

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

  useEffect(() => {
    requestedGameIdsRef.current.clear();
    setOffersByGameId({});
  }, [filters.zone]);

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

  // Cargar todas las ofertas de cada juego cuando se abre "Listado completo"
  useEffect(() => {
    if (activeSection !== "catalog" || enrichedDeals.length === 0) return;

    const missingIds = enrichedDeals
      .map((d) => d.game_id)
      .filter((id) => Boolean(id) && !requestedGameIdsRef.current.has(id));

    if (missingIds.length === 0) return;

    missingIds.forEach((id) => requestedGameIdsRef.current.add(id));
    setLoadingGameIds((prev) => new Set([...prev, ...missingIds]));
    let active = true;
    setCatalogLoading(true);
    setCatalogError(null);

    Promise.all(
      missingIds.map(async (gameId) => {
        try {
          const rawOffers = await fetchGameOffers(gameId);
          const subtotal = bundleSubtotalsByStore.get(
            enrichedDeals.find((d) => d.game_id === gameId)?.best_store_name || ""
          ) ?? 0;
          const enriched = rawOffers.map((o) =>
            enrichOfferRow(o, filters.zone, 36, Date.now(), subtotal, logisticsIndex)
          );
          return [gameId, enriched] as const;
        } catch {
          return [gameId, [] as EnrichedOffer[]] as const;
        }
      })
    )
      .then((entries) => {
        if (!active) return;
        setOffersByGameId((prev) => {
          const next = { ...prev };
          for (const [gameId, list] of entries) {
            next[gameId] = list;
          }
          return next;
        });
      })
      .catch((err: Error) => {
        if (active) setCatalogError(err.message);
      })
      .finally(() => {
        if (active) {
          setCatalogLoading(false);
          setLoadingGameIds((prev) => {
            const next = new Set(prev);
            missingIds.forEach((id) => next.delete(id));
            return next;
          });
        }
      });

    return () => {
      active = false;
    };
  }, [activeSection, enrichedDeals, filters.zone, logisticsIndex, bundleSubtotalsByStore]);

  const hotDealItems = useMemo(
    () => buildHotDealItems(enrichedDeals, filters.zone, logisticsIndex),
    [enrichedDeals, filters.zone, logisticsIndex]
  );

  const catalogGroups = useMemo<CatalogGameGroup[]>(() => {
    const titleByGameId = new Map<string, string>();
    const allOffers: EnrichedOffer[] = [];

    for (const deal of enrichedDeals) {
      const raw = deal as unknown as Record<string, unknown>;
      const title = String(raw.title ?? raw.game_title ?? deal.game_id);
      titleByGameId.set(deal.game_id, title);

      const loaded = offersByGameId[deal.game_id];
      if (loaded && loaded.length > 0) {
        allOffers.push(...loaded);
      } else if (deal.bestPriceNum && deal.bestPriceNum > 0) {
        // Fallback temporal mientras termina de cargar ese game_id
        allOffers.push({
          id: `fallback-${deal.game_id}`,
          game_id: deal.game_id,
          store_id: "",
          store_name: deal.best_store_name ?? "Tienda",
          root_url: "",
          product_url: String(raw.best_product_url ?? raw.product_url ?? "#"),
          price: deal.bestPriceNum,
          compareAtPrice: null,
          in_stock: Boolean(raw.in_stock ?? true),
          is_preorder: false,
          is_listed_sale: false,
          discountVsLowPct: deal.pctBelowMedianNum,
          deal_tier: "none",
          last_scraped_at: "",
          staleHours: 0,
          isStale: false,
          logistics: deal.bestLogistics,
          hasPickupInZone: deal.hasPickupInZone,
          estimatedShipping: deal.estimatedShipping,
          estimatedTotal: deal.estimatedTotal ?? deal.bestPriceNum,
        });
      }
    }

    return buildCatalogGameGroups(allOffers, titleByGameId, filters.zone, logisticsIndex);
  }, [enrichedDeals, offersByGameId, filters.zone, logisticsIndex]);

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
    <main className="radar-shell pb-24">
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

        <nav aria-label="Secciones" className="flex items-center gap-1 overflow-x-auto whitespace-nowrap rounded-md bg-neutral-100 p-1">
          <button
            type="button"
            onClick={() => setActiveSection("comparator")}
            aria-pressed={activeSection === "comparator"}
            className="rounded border px-3 py-1.5 text-sm font-medium"
          >
            Comparador
          </button>
          <button
            type="button"
            onClick={() => setActiveSection("hot")}
            aria-pressed={activeSection === "hot"}
            className="rounded border px-3 py-1.5 text-sm font-medium"
          >
            What&apos;s Hot ({hotDealItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection("catalog")}
            aria-pressed={activeSection === "catalog"}
            className="rounded border px-3 py-1.5 text-sm font-medium"
          >
            Listado completo ({catalogGroups.length})
          </button>
        </nav>
      </header>

      <FilterToolbar
        filters={filters}
        totalCount={totalServerCount}
        visibleCount={enrichedDeals.length}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {loading && <p className="radar-status">Cargando ofertas...</p>}
            {error && (
        <div
          role="alert"
          className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-neutral-200/80 bg-neutral-50 px-4 py-3 text-sm"
        >
          <p className="text-neutral-700">
            No pudimos actualizar los precios ahora. Revisa tu conexión o reintenta.
          </p>
          <button
            type="button"
            onClick={() => setFilters((prev) => ({ ...prev }))}
            className="h-9 rounded-md bg-neutral-900 px-3.5 text-xs font-medium text-white hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-900"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && activeSection === "comparator" && (
        <DealsTable
          deals={enrichedDeals}
          selectedIds={selectedIds}
          onSelectGame={setSelectedDeal}
          onToggleBundle={toggleBundle}
        />
      )}

      {!loading && !error && activeSection === "hot" && (
        <WhatsHotSection items={hotDealItems} />
      )}

      {!loading && !error && activeSection === "catalog" && (
        <>
          {filters.minStores > 1 && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
              <span>
                Mostrando juegos en {filters.minStores}+ tiendas.
              </span>
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, minStores: 1 }))}
                className="rounded border px-2 py-1 font-semibold hover:bg-black/5"
              >
                Mostrar todas las tiendas
              </button>
            </div>
          )}
          {catalogLoading && (
            <p className="radar-status">Cargando tiendas por juego...</p>
          )}
          {catalogError && <p className="error-text">Error: {catalogError}</p>}
          <CatalogAccordionSection games={catalogGroups} loadingGameIds={loadingGameIds} />
        </>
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



