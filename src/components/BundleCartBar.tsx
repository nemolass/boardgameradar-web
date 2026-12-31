import { useState } from "react";
import type { EnrichedDeal, ZoneKey } from "../types/radar";
import { getStoreLogistics, type StoreLogisticsIndex } from "../data/storeLogistics";

interface BundleCartBarProps {
  items: EnrichedDeal[];
  zone: ZoneKey;
  logisticsIndex?: StoreLogisticsIndex;
  onRemove: (gameId: string) => void;
  onClear: () => void;
}

const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

export function BundleCartBar({
  items,
  zone,
  logisticsIndex,
  onRemove,
  onClear,
}: BundleCartBarProps) {
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0) return null;

  const byStore = new Map<string, { storeName: string; subtotal: number; count: number }>();
  for (const item of items) {
    const storeName = item.best_store_name || "Tienda";
    const price = item.bestPriceNum ?? 0;
    const entry = byStore.get(storeName) ?? { storeName, subtotal: 0, count: 0 };
    entry.subtotal += price;
    entry.count += 1;
    byStore.set(storeName, entry);
  }

  const rankedStores = Array.from(byStore.values())
    .map((entry) => {
      const logistics = getStoreLogistics(entry.storeName, zone, logisticsIndex);
      const freeShip =
        logistics.freeShippingFrom !== null && entry.subtotal >= logistics.freeShippingFrom;
      const shipping = freeShip ? 0 : logistics.flatShippingEstimate;
      return { ...entry, shipping, total: entry.subtotal + shipping, freeShip };
    })
    .sort((a, b) => a.total - b.total);

  const bestStore = rankedStores[0];

  return (
    <section className="bundle-bar" aria-label="Consolidación de carrito">
      <div className="bundle-bar__summary">
        {bestStore && (
          <span className="bundle-bar__text">
            Lista ({items.length}) · Mejor: <strong>{bestStore.storeName}</strong> (
            {bestStore.count}/{items.length} · Est. {clp.format(bestStore.total)}
            {bestStore.freeShip ? " · Envío gratis" : ""})
          </span>
        )}
        <div className="bundle-bar__controls">
          <button
            type="button"
            className="btn-sm bundle-bar__toggle"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Ocultar" : "Juegos"}
          </button>
          <button type="button" className="btn-sm" onClick={onClear}>
            Vaciar
          </button>
        </div>
      </div>

      {expanded && (
        <div className="bundle-bar__items">
          {items.map((item) => (
            <span key={item.game_id} className="bundle-pill">
              {item.title}
              <button type="button" onClick={() => onRemove(item.game_id)} aria-label="Quitar">
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
