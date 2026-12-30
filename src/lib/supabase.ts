import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type DealRow = {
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
};

export async function fetchDeals(params: {
  search?: string;
  onlyStock?: boolean;
  excludePreorder?: boolean;
  minStores?: number;
  sort?: "deals" | "price_asc" | "price_desc" | "coverage" | "recent";
  limit?: number;
  offset?: number;
}): Promise<DealRow[]> {
  const { data, error } = await supabase.rpc("get_comparator_deals", {
    p_search: params.search?.trim() || null,
    p_only_stock: params.onlyStock ?? true,
    p_exclude_preorder: params.excludePreorder ?? true,
    p_min_stores: params.minStores ?? 2,
    p_min_discount_pct: null,
    p_sort: params.sort ?? "deals",
    p_limit: params.limit ?? 24,
    p_offset: params.offset ?? 0,
  });

  if (error) throw error;
  return (data ?? []) as DealRow[];
}
