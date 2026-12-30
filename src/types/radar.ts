export type ComparatorSort = "deals" | "price_asc" | "price_desc" | "coverage" | "recent";
export type ZoneKey = "all" | "vina_valpo" | "santiago" | "regiones";

export interface DealRow {
  game_id: string;
  canonical_slug: string;
  title: string;
  language: string | null;
  best_store_name: string | null;
  best_product_url: string | null;
  best_price: number | string | null;
  median_price: number | string | null;
  all_time_low_price: number | string | null;
  stock_stores_count: number;
  total_stores_count: number;
  pct_below_median: number | string | null;
  has_stock: boolean;
  has_preorder: boolean;
  total_count: number;
}

export interface FetchDealsParams {
  search?: string;
  onlyStock?: boolean;
  excludePreorder?: boolean;
  minStores?: number;
  minDiscountPct?: number | null;
  sort?: ComparatorSort;
  limit?: number;
  offset?: number;
}

export interface StoreRow {
  id: string;
  name: string;
  root_url: string;
  platform: string;
  is_active: boolean;
  created_at?: string;
}

export interface ListingOfferRow {
  id: string;
  game_id: string;
  store_id: string;
  product_url: string;
  external_id: string | null;
  current_price: number | string | null;
  compare_at_price: number | string | null;
  in_stock: boolean;
  is_preorder: boolean;
  is_listed_sale: boolean;
  discount_vs_low_pct: number | string | null;
  deal_tier: string | null;
  last_scraped_at: string;
  stores: StoreRow;
}

export interface PriceHistoryPoint {
  id: number;
  listing_id: string;
  price: number | string;
  in_stock: boolean;
  is_preorder: boolean;
  recorded_at: string;
  product_url: string;
}

export interface StoreLogisticsInfo {
  zone: ZoneKey;
  pickupCities: string[];
  freeShippingFrom: number | null;
  flatShippingEstimate: number;
  notes?: string;
}

export interface EnrichedOffer {
  id: string;
  game_id: string;
  store_id: string;
  store_name: string;
  root_url: string;
  product_url: string;
  price: number;
  compareAtPrice: number | null;
  in_stock: boolean;
  is_preorder: boolean;
  is_listed_sale: boolean;
  discountVsLowPct: number | null;
  deal_tier: string | null;
  last_scraped_at: string;
  staleHours: number;
  isStale: boolean;
  logistics: StoreLogisticsInfo;
  hasPickupInZone: boolean;
  estimatedShipping: number;
  estimatedTotal: number;
}

export interface EnrichedDeal extends DealRow {
  bestPriceNum: number | null;
  medianPriceNum: number | null;
  allTimeLowNum: number | null;
  pctBelowMedianNum: number | null;
  bestLogistics: StoreLogisticsInfo;
  hasPickupInZone: boolean;
  estimatedShipping: number;
  estimatedTotal: number | null;
  isRealDeal: boolean;
}

export interface RadarFilters {
  search: string;
  zone: ZoneKey;
  onlyStock: boolean;
  excludePreorder: boolean;
  onlyDeals: boolean;
  onlyLocalPickup: boolean;
  minStores: number;
  minDiscountPct: number | null;
  sort: ComparatorSort;
}
