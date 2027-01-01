import type { StoreLogisticsInfo, StoreRow, ZoneKey } from "../types/radar";

export const DEFAULT_LOGISTICS_BY_ZONE: Record<ZoneKey, StoreLogisticsInfo> = {
  all: {
    zone: "all",
    pickupCities: [],
    freeShippingFrom: 90000,
    flatShippingEstimate: 4990,
  },
  vina_valpo: {
    zone: "vina_valpo",
    pickupCities: [],
    freeShippingFrom: 90000,
    flatShippingEstimate: 4990,
  },
  santiago: {
    zone: "santiago",
    pickupCities: ["Santiago"],
    freeShippingFrom: 80000,
    flatShippingEstimate: 3990,
  },
  regiones: {
    zone: "regiones",
    pickupCities: [],
    freeShippingFrom: 100000,
    flatShippingEstimate: 5990,
  },
};

export const STORE_LOGISTICS_BY_HOST: Record<string, Partial<StoreLogisticsInfo>> = {
  // Valparaíso / Viña del Mar
  "gatoarcano.cl": { zone: "vina_valpo", pickupCities: ["Viña del Mar", "Valparaíso"] },
  "comunidadarquera.cl": { zone: "vina_valpo", pickupCities: ["Viña del Mar"] },

  // Región Metropolitana (Santiago)
  "devir.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "drjuegos.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "enroque.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "magic4ever.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "ludi.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "weplay.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "mirax.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "bovedadelmago.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "flexogames.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "magicsur.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "playcenter.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "jugones.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "vortexjuegos.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "top8.cl": { zone: "santiago", pickupCities: ["Santiago"] },
  "tertulia.cl": { zone: "santiago", pickupCities: ["Santiago"] },

  // Regiones
  "araucaniajuegos.cl": { zone: "regiones", pickupCities: ["Temuco"] },
  "revaruk.cl": { zone: "regiones", pickupCities: ["Concepción"] },
  "aukinko.cl": { zone: "regiones", pickupCities: ["Valdivia"] },
};

export interface StoreLogisticsIndex {
  hostByStoreId: Map<string, string>;
  hostByStoreName: Map<string, string>;
}

export function normalizeStoreName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function normalizeHost(rootUrl: string): string {
  try {
    return new URL(rootUrl).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return rootUrl.replace(/^https?:\/\/(www\.)?/, "").split("/")[0].toLowerCase();
  }
}

export function buildStoreLogisticsIndex(stores: StoreRow[]): StoreLogisticsIndex {
  const hostByStoreId = new Map<string, string>();
  const hostByStoreName = new Map<string, string>();

  for (const store of stores) {
    if (!store.root_url) continue;
    const host = normalizeHost(store.root_url);
    hostByStoreId.set(store.id, host);
    const normName = normalizeStoreName(store.name);
    if (normName && !hostByStoreName.has(normName)) {
      hostByStoreName.set(normName, host);
    }
  }

  return { hostByStoreId, hostByStoreName };
}

export function resolveStoreHost(
  storeRef: { id?: string | null; name?: string | null; rootUrl?: string | null },
  index?: StoreLogisticsIndex
): string | null {
  if (storeRef.rootUrl) return normalizeHost(storeRef.rootUrl);
  if (storeRef.id && index?.hostByStoreId.has(storeRef.id)) {
    return index.hostByStoreId.get(storeRef.id) ?? null;
  }
  if (storeRef.name && index) {
    const host = index.hostByStoreName.get(normalizeStoreName(storeRef.name));
    if (host) return host;
  }
  if (storeRef.name && (storeRef.name.includes(".") || storeRef.name.includes("://"))) {
    return normalizeHost(storeRef.name);
  }
  return null;
}

export function getStoreLogistics(
  rootUrlOrStoreName: string | null | undefined,
  activeZone: ZoneKey,
  index?: StoreLogisticsIndex,
  storeId?: string | null
): StoreLogisticsInfo {
  const base = DEFAULT_LOGISTICS_BY_ZONE[activeZone];
  if (!rootUrlOrStoreName && !storeId) return base;

  const host = resolveStoreHost(
    { id: storeId, name: rootUrlOrStoreName, rootUrl: null },
    index
  );
  if (!host) return base;

  const override = STORE_LOGISTICS_BY_HOST[host];
  if (!override) return base;

  return {
    zone: activeZone,
    pickupCities: override.pickupCities ?? base.pickupCities,
    freeShippingFrom:
      override.freeShippingFrom !== undefined ? override.freeShippingFrom : base.freeShippingFrom,
    flatShippingEstimate: override.flatShippingEstimate ?? base.flatShippingEstimate,
    notes: override.notes,
  };
}

