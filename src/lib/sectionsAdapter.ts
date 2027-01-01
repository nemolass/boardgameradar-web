import { getStoreLogistics, type StoreLogisticsIndex } from "../data/storeLogistics";
import type { EnrichedDeal, EnrichedOffer, StoreLogisticsInfo, ZoneKey } from "../types/radar";
import type { HotDealItem } from "../components/WhatsHotSection";
import type { CatalogGameGroup, StoreOfferEntry } from "../components/CatalogAccordionSection";

const ZONE_REGION_LABELS: Record<ZoneKey, string> = {
  all: "Sin especificar",
  vina_valpo: "Valparaíso",
  santiago: "Región Metropolitana",
  regiones: "Regiones",
};

export function resolveStoreRegionLabel(
  logistics: StoreLogisticsInfo | null | undefined,
  fallbackZone: ZoneKey = "all"
): string {
  if (logistics?.pickupCities && logistics.pickupCities.length > 0) {
    return logistics.pickupCities.join(", ");
  }
  const zone = logistics?.zone ?? fallbackZone;
  return ZONE_REGION_LABELS[zone] ?? "Sin especificar";
}

/**
 * Adapta EnrichedDeal[] -> HotDealItem[] para WhatsHotSection.
 * Filtra precios <= 0 y solo incluye juegos con descuento positivo.
 */
export function buildHotDealItems(
  deals: EnrichedDeal[],
  activeZone: ZoneKey,
  logisticsIndex?: StoreLogisticsIndex
): HotDealItem[] {
  const items: HotDealItem[] = [];

  for (const deal of deals) {
    const price = deal.bestPriceNum;
    if (price === null || price <= 0) continue;

    // Usa pctBelowMedianNum si existe; si no, calcula contra allTimeLowNum
    let discountPct = deal.pctBelowMedianNum ?? 0;
    let referencePrice: number | null = deal.medianPriceNum;

    if (discountPct <= 0 && deal.allTimeLowNum !== null && deal.allTimeLowNum > price) {
      discountPct = ((deal.allTimeLowNum - price) / deal.allTimeLowNum) * 100;
      referencePrice = deal.allTimeLowNum;
    }

    if (discountPct <= 0) continue;

    const anyDeal = deal as unknown as Record<string, unknown>;
    const id = String(anyDeal.game_id ?? anyDeal.id ?? anyDeal.title ?? Math.random());
    const title = String(anyDeal.title ?? anyDeal.game_title ?? "Juego sin título");
    const storeName = String(anyDeal.best_store_name ?? "Tienda");
    const productUrl = String(anyDeal.best_product_url ?? anyDeal.product_url ?? "#");

    const logistics =
      deal.bestLogistics ?? getStoreLogistics(storeName, activeZone, logisticsIndex);

    items.push({
      id,
      title,
      storeName,
      region: resolveStoreRegionLabel(logistics, activeZone),
      price,
      referencePrice,
      discountPct,
      productUrl,
      inStock: Boolean(anyDeal.in_stock ?? true),
    });
  }

  return items;
}

/**
 * Adapta EnrichedOffer[] (y un mapa opcional game_id -> title) -> CatalogGameGroup[]
 * para CatalogAccordionSection.
 */
export function buildCatalogGameGroups(
  offers: EnrichedOffer[],
  titleByGameId: Map<string, string>,
  activeZone: ZoneKey,
  logisticsIndex?: StoreLogisticsIndex
): CatalogGameGroup[] {
  const byGame = new Map<string, { title: string; offers: StoreOfferEntry[] }>();

  for (const offer of offers) {
    if (offer.price <= 0) continue;

    const title = titleByGameId.get(offer.game_id) ?? offer.game_id;
    const logistics =
      offer.logistics ??
      getStoreLogistics(offer.root_url, activeZone, logisticsIndex, offer.store_id);

    const entry: StoreOfferEntry = {
      storeName: offer.store_name,
      region: resolveStoreRegionLabel(logistics, activeZone),
      price: offer.price,
      productUrl: offer.product_url,
      inStock: offer.in_stock,
    };

    const existing = byGame.get(offer.game_id);
    if (existing) {
      existing.offers.push(entry);
    } else {
      byGame.set(offer.game_id, { title, offers: [entry] });
    }
  }

  return Array.from(byGame.entries()).map(([gameKey, data]) => ({
    gameKey,
    title: data.title,
    offers: data.offers,
  }));
}

