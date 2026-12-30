import { getStoreLogistics, type StoreLogisticsIndex } from "../data/storeLogistics";
import type {
  DealRow,
  EnrichedDeal,
  EnrichedOffer,
  ListingOfferRow,
  ZoneKey,
} from "../types/radar";

const ZONE_KEYWORDS: Record<ZoneKey, string[]> = {
  all: [],
  vina_valpo: ["vina", "viña", "valparaiso", "valparaíso"],
  santiago: ["santiago", "providencia", "las condes", "macul", "ñuñoa", "nunoa"],
  regiones: [],
};

export function toFiniteNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function computeHoursSince(isoDate: string, nowMs = Date.now()): number {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return 999;
  return Math.max(0, (nowMs - ts) / (1000 * 60 * 60));
}

export function enrichDealRow(
  row: DealRow,
  zone: ZoneKey,
  bundleSubtotalByStore?: Map<string, number>,
  logisticsIndex?: StoreLogisticsIndex
): EnrichedDeal {
  const bestPriceNum = toFiniteNumber(row.best_price);
  const medianPriceNum = toFiniteNumber(row.median_price);
  const allTimeLowNum = toFiniteNumber(row.all_time_low_price);
  const pctBelowMedianNum = toFiniteNumber(row.pct_below_median);

  const logistics = getStoreLogistics(row.best_store_name, zone, logisticsIndex);
  const keywords = ZONE_KEYWORDS[zone];
  const hasPickupInZone =
    keywords.length > 0 &&
    logistics.pickupCities.some((city) =>
      keywords.some((kw) => city.toLowerCase().includes(kw))
    );

  const basisForFreeShipping =
    bundleSubtotalByStore && row.best_store_name
      ? bundleSubtotalByStore.get(row.best_store_name) ?? (bestPriceNum ?? 0)
      : (bestPriceNum ?? 0);

  const qualifiesFreeShipping =
    logistics.freeShippingFrom !== null && basisForFreeShipping >= logistics.freeShippingFrom;

  const estimatedShipping =
    bestPriceNum === null || bestPriceNum <= 0 || hasPickupInZone || qualifiesFreeShipping
      ? 0
      : logistics.flatShippingEstimate;

  const isRealDeal =
    (pctBelowMedianNum !== null && pctBelowMedianNum >= 10) ||
    (bestPriceNum !== null &&
      allTimeLowNum !== null &&
      allTimeLowNum > 0 &&
      bestPriceNum <= allTimeLowNum * 1.02);

  return {
    ...row,
    bestPriceNum,
    medianPriceNum,
    allTimeLowNum,
    pctBelowMedianNum,
    bestLogistics: logistics,
    hasPickupInZone,
    estimatedShipping,
    estimatedTotal: bestPriceNum !== null && bestPriceNum > 0 ? bestPriceNum + estimatedShipping : null,
    isRealDeal,
  };
}

export function enrichOfferRow(
  row: ListingOfferRow,
  zone: ZoneKey,
  staleThresholdHours = 36,
  nowMs = Date.now(),
  bundleSubtotalForStore = 0,
  logisticsIndex?: StoreLogisticsIndex
): EnrichedOffer {
  const price = toFiniteNumber(row.current_price) ?? 0;
  const compareAtPrice = toFiniteNumber(row.compare_at_price);
  const discountVsLowPct = toFiniteNumber(row.discount_vs_low_pct);
  const logistics = getStoreLogistics(row.stores.root_url, zone, logisticsIndex, row.stores.id);

  const keywords = ZONE_KEYWORDS[zone];
  const hasPickupInZone =
    keywords.length > 0 &&
    logistics.pickupCities.some((city) =>
      keywords.some((kw) => city.toLowerCase().includes(kw))
    );

  const basis = Math.max(price, bundleSubtotalForStore);
  const qualifiesFreeShipping =
    logistics.freeShippingFrom !== null && basis >= logistics.freeShippingFrom;

  const estimatedShipping =
    price <= 0 || hasPickupInZone || qualifiesFreeShipping ? 0 : logistics.flatShippingEstimate;

  const staleHours = computeHoursSince(row.last_scraped_at, nowMs);

  return {
    id: row.id,
    game_id: row.game_id,
    store_id: row.store_id,
    store_name: row.stores.name,
    root_url: row.stores.root_url,
    product_url: row.product_url,
    price,
    compareAtPrice,
    in_stock: row.in_stock,
    is_preorder: row.is_preorder,
    is_listed_sale: row.is_listed_sale,
    discountVsLowPct,
    deal_tier: row.deal_tier,
    last_scraped_at: row.last_scraped_at,
    staleHours,
    isStale: staleHours > staleThresholdHours,
    logistics,
    hasPickupInZone,
    estimatedShipping,
    estimatedTotal: price > 0 ? price + estimatedShipping : 0,
  };
}
