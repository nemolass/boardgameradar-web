import { supabase } from "./supabase";
import type {
  DealRow,
  FetchDealsParams,
  ListingOfferRow,
  PriceHistoryPoint,
  StoreRow,
} from "../types/radar";

export async function fetchComparatorDeals(params: FetchDealsParams = {}): Promise<DealRow[]> {
  const { data, error } = await supabase.rpc("get_comparator_deals", {
    p_search: params.search?.trim() || null,
    p_only_stock: params.onlyStock ?? true,
    p_exclude_preorder: params.excludePreorder ?? true,
    p_min_stores: params.minStores ?? 2,
    p_min_discount_pct: params.minDiscountPct ?? null,
    p_sort: params.sort ?? "deals",
    p_limit: params.limit ?? 30,
    p_offset: params.offset ?? 0,
  });

  if (error) throw error;
  return (data ?? []) as DealRow[];
}

export async function fetchGameOffers(gameId: string): Promise<ListingOfferRow[]> {
  const { data, error } = await supabase
    .from("listings")
    .select(`
      id,
      game_id,
      store_id,
      product_url,
      external_id,
      current_price,
      compare_at_price,
      in_stock,
      is_preorder,
      is_listed_sale,
      discount_vs_low_pct,
      deal_tier,
      last_scraped_at,
      stores!inner (
        id,
        name,
        root_url,
        platform,
        is_active,
        created_at
      )
    `)
    .eq("game_id", gameId)
    .eq("stores.is_active", true)
    .order("in_stock", { ascending: false })
    .order("current_price", { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as ListingOfferRow[];
}

export async function fetchListingPriceHistory(
  listingId: string,
  limit = 90
): Promise<PriceHistoryPoint[]> {
  const { data, error } = await supabase
    .from("price_history")
    .select("id, listing_id, price, in_stock, is_preorder, recorded_at, product_url")
    .eq("listing_id", listingId)
    .order("recorded_at", { ascending: true })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as PriceHistoryPoint[];
}

export async function fetchActiveStores(): Promise<StoreRow[]> {
  const { data, error } = await supabase
    .from("stores")
    .select("id, name, root_url, platform, is_active, created_at")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as StoreRow[];
}
