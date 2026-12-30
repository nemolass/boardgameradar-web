import type { StoreLogisticsInfo, ZoneKey } from "../types/radar";

export const DEFAULT_LOGISTICS_BY_ZONE: Record<ZoneKey, StoreLogisticsInfo> = {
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

// Overrides por hostname normalizado (sin www) a medida que confirmes retiro/despacho
export const STORE_LOGISTICS_BY_HOST: Record<string, Partial<StoreLogisticsInfo>> = {
  // Ej: "gatoarcano.cl": { pickupCities: ["Viña del Mar"], freeShippingFrom: 85000, flatShippingEstimate: 3990 }
};

export function normalizeHost(rootUrl: string): string {
  try {
    return new URL(rootUrl).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return rootUrl.replace(/^https?:\/\/(www\.)?/, "").split("/")[0].toLowerCase();
  }
}

export function getStoreLogistics(
  rootUrlOrStoreName: string | null | undefined,
  activeZone: ZoneKey
): StoreLogisticsInfo {
  const base = DEFAULT_LOGISTICS_BY_ZONE[activeZone];
  if (!rootUrlOrStoreName) return base;

  const host = normalizeHost(rootUrlOrStoreName);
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
