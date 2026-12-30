import { useEffect, useState } from "react";
import { enrichOfferRow } from "../lib/grouping";
import { fetchGameOffers, fetchListingPriceHistory } from "../lib/queries";
import type { EnrichedDeal, EnrichedOffer, PriceHistoryPoint, ZoneKey } from "../types/radar";

interface GameOffersDrawerProps {
  deal: EnrichedDeal | null;
  zone: ZoneKey;
  bundleSubtotalsByStore: Map<string, number>;
  onClose: () => void;
}

const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

function PriceSparkline({ points }: { points: PriceHistoryPoint[] }) {
  const numeric = points
    .map((p) => ({ date: p.recorded_at, price: Number(p.price) }))
    .filter((p) => Number.isFinite(p.price) && p.price > 0);

  if (numeric.length < 2) {
    return <p className="submeta">Historial insuficiente para graficar.</p>;
  }

  const min = Math.min(...numeric.map((p) => p.price));
  const max = Math.max(...numeric.map((p) => p.price));
  const span = Math.max(1, max - min);
  const w = 360;
  const h = 84;

  const coords = numeric.map((p, idx) => {
    const x = (idx / (numeric.length - 1)) * (w - 16) + 8;
    const y = h - 10 - ((p.price - min) / span) * (h - 24);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <div className="sparkline-box">
      <div className="sparkline-meta">
        <span>Mín: {clp.format(min)}</span>
        <span>Máx: {clp.format(max)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="sparkline-svg" role="img" aria-label="Historial de precio">
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          points={coords.join(" ")}
        />
      </svg>
    </div>
  );
}

export function GameOffersDrawer({
  deal,
  zone,
  bundleSubtotalsByStore,
  onClose,
}: GameOffersDrawerProps) {
  const [offers, setOffers] = useState<EnrichedOffer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [history, setHistory] = useState<PriceHistoryPoint[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (!deal) return;
    let active = true;
    setLoading(true);
    setError(null);
    setSelectedListingId(null);
    setHistory([]);

    fetchGameOffers(deal.game_id)
      .then((rows) => {
        if (!active) return;
        const now = Date.now();
        const enriched = rows
          .map((r) =>
            enrichOfferRow(
              r,
              zone,
              36,
              now,
              bundleSubtotalsByStore.get(r.stores.name) ?? 0
            )
          )
          .sort((a, b) => {
            if (a.in_stock !== b.in_stock) return a.in_stock ? -1 : 1;
            return a.estimatedTotal - b.estimatedTotal;
          });
        setOffers(enriched);
        if (enriched[0]) setSelectedListingId(enriched[0].id);
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [deal, zone, bundleSubtotalsByStore]);

  useEffect(() => {
    if (!selectedListingId) return;
    let active = true;
    setHistoryLoading(true);

    fetchListingPriceHistory(selectedListingId)
      .then((pts) => {
        if (active) setHistory(pts);
      })
      .catch(() => {
        if (active) setHistory([]);
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedListingId]);

  if (!deal) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        aria-label={`Ofertas de ${deal.title}`}
      >
        <div className="drawer-header">
          <div>
            <h2>{deal.title}</h2>
            <p className="submeta">
              Mín. histórico:{" "}
              {deal.allTimeLowNum !== null ? clp.format(deal.allTimeLowNum) : "—"} · Mediana:{" "}
              {deal.medianPriceNum !== null ? clp.format(deal.medianPriceNum) : "—"}
            </p>
          </div>
          <button type="button" className="btn-sm" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <section className="drawer-section">
          <h3>Historial del listing seleccionado</h3>
          {historyLoading ? (
            <p className="submeta">Cargando historial...</p>
          ) : (
            <PriceSparkline points={history} />
          )}
        </section>

        <section className="drawer-section">
          <h3>Tiendas ({offers.length})</h3>
          {loading && <p className="submeta">Cargando tiendas...</p>}
          {error && <p className="error-text">{error}</p>}

          <ul className="offer-list">
            {offers.map((offer) => {
              const isSelected = offer.id === selectedListingId;
              return (
                <li
                  key={offer.id}
                  className={isSelected ? "offer-item offer-item--selected" : "offer-item"}
                >
                  <div>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setSelectedListingId(offer.id)}
                    >
                      {offer.store_name}
                    </button>
                    <div className="submeta">
                      {offer.in_stock ? "En stock" : "Sin stock"}
                      {offer.is_preorder ? " · Preventa" : ""}
                      {offer.hasPickupInZone ? " · Retiro local" : ""}
                      {offer.isStale ? ` · Dato ${Math.round(offer.staleHours)}h` : ""}
                    </div>
                  </div>
                  <div className="offer-item__right">
                    <div className="strong">
                      {offer.price > 0 ? clp.format(offer.price) : "Sin precio"}
                    </div>
                    <div className="submeta">
                      Total zona:{" "}
                      {offer.price > 0 ? clp.format(offer.estimatedTotal) : "—"}
                    </div>
                    <a
                      href={offer.product_url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="btn-link"
                    >
                      Ir
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>
    </div>
  );
}
