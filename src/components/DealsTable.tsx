import type { EnrichedDeal } from "../types/radar";

interface DealsTableProps {
  deals: EnrichedDeal[];
  selectedIds: Set<string>;
  onSelectGame: (deal: EnrichedDeal) => void;
  onToggleBundle: (deal: EnrichedDeal) => void;
}

const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

export function DealsTable({
  deals,
  selectedIds,
  onSelectGame,
  onToggleBundle,
}: DealsTableProps) {
  if (deals.length === 0) {
    return (
      <div className="radar-empty">
        No hay juegos que coincidan con los filtros actuales. Prueba bajar el mínimo de tiendas o
        desactivar “Caídas reales”.
      </div>
    );
  }

  return (
    <>
      <div className="radar-cards" aria-label="Ofertas en formato móvil">
        {deals.map((deal) => {
          const inBundle = selectedIds.has(deal.game_id);
          const pct = deal.pctBelowMedianNum;

          return (
            <article key={deal.game_id} className="deal-card">
              <div className="deal-card__top">
                <button
                  type="button"
                  className="link-btn deal-card__title"
                  onClick={() => onSelectGame(deal)}
                >
                  {deal.title}
                </button>
                {pct !== null && (
                  <span className={pct >= 10 ? "badge badge--deal" : "badge"}>
                    {pct > 0 ? "-" : ""}
                    {Math.abs(pct).toFixed(0)}% med.
                  </span>
                )}
              </div>

              <div className="deal-card__store">
                {deal.best_product_url ? (
                  <a
                    href={deal.best_product_url}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {deal.best_store_name ?? "Tienda"}
                  </a>
                ) : (
                  deal.best_store_name ?? "—"
                )}
                <span className="submeta">
                  · {deal.stock_stores_count}/{deal.total_stores_count} tiendas
                </span>
              </div>

              <div className="deal-card__metrics">
                <div>
                  <span className="metric-label">Base</span>
                  <strong>{deal.bestPriceNum !== null ? clp.format(deal.bestPriceNum) : "—"}</strong>
                </div>
                <div>
                  <span className="metric-label">Envío est.</span>
                  <span>
                    {deal.bestPriceNum === null
                      ? "—"
                      : deal.estimatedShipping === 0
                        ? "Gratis/Retiro"
                        : clp.format(deal.estimatedShipping)}
                  </span>
                </div>
                <div>
                  <span className="metric-label">Total zona</span>
                  <strong className="strong">
                    {deal.estimatedTotal !== null ? clp.format(deal.estimatedTotal) : "—"}
                  </strong>
                </div>
              </div>

              <div className="submeta deal-card__flags">
                {deal.language ? deal.language.toUpperCase() : "STD"}
                {deal.hasPickupInZone ? " · Retiro local" : ""}
                {deal.has_preorder ? " · Preventa" : ""}
                {deal.isRealDeal ? " · Oportunidad" : ""}
              </div>

              <div className="deal-card__actions">
                <button
                  type="button"
                  className="btn-sm"
                  onClick={() => onSelectGame(deal)}
                >
                  Ver tiendas
                </button>
                <button
                  type="button"
                  className={inBundle ? "btn-sm btn-sm--active" : "btn-sm"}
                  onClick={() => onToggleBundle(deal)}
                >
                  {inBundle ? "En lista" : "+ Lista"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="radar-table-wrap">
        <table className="radar-table">
          <thead>
            <tr>
              <th>Juego</th>
              <th>Mejor tienda</th>
              <th className="num">Precio</th>
              <th className="num col-tablet-hide">Est. envío</th>
              <th className="num">Total zona</th>
              <th className="num">vs Mediana</th>
              <th className="num col-tablet-hide">Tiendas</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {deals.map((deal) => {
              const inBundle = selectedIds.has(deal.game_id);
              const pct = deal.pctBelowMedianNum;

              return (
                <tr key={deal.game_id}>
                  <td>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => onSelectGame(deal)}
                    >
                      {deal.title}
                    </button>
                    <div className="submeta">
                      {deal.language ? deal.language.toUpperCase() : "STD"}
                      {deal.hasPickupInZone ? " · Retiro local" : ""}
                      {deal.has_preorder ? " · Incluye preventa" : ""}
                      {deal.isRealDeal ? " · Oportunidad" : ""}
                    </div>
                  </td>
                  <td>
                    {deal.best_product_url ? (
                      <a
                        href={deal.best_product_url}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        {deal.best_store_name ?? "Tienda"}
                      </a>
                    ) : (
                      deal.best_store_name ?? "—"
                    )}
                  </td>
                  <td className="num">
                    {deal.bestPriceNum !== null ? clp.format(deal.bestPriceNum) : "—"}
                  </td>
                  <td className="num col-tablet-hide">
                    {deal.bestPriceNum === null
                      ? "—"
                      : deal.estimatedShipping === 0
                        ? "Gratis / Retiro"
                        : clp.format(deal.estimatedShipping)}
                  </td>
                  <td className="num strong">
                    {deal.estimatedTotal !== null ? clp.format(deal.estimatedTotal) : "—"}
                  </td>
                  <td className="num">
                    {pct !== null ? `${pct > 0 ? "-" : ""}${Math.abs(pct).toFixed(0)}%` : "—"}
                  </td>
                  <td className="num col-tablet-hide">
                    {deal.stock_stores_count}/{deal.total_stores_count}
                  </td>
                  <td className="actions">
                    <button
                      type="button"
                      className="btn-sm"
                      onClick={() => onSelectGame(deal)}
                    >
                      Tiendas
                    </button>
                    <button
                      type="button"
                      className={inBundle ? "btn-sm btn-sm--active" : "btn-sm"}
                      onClick={() => onToggleBundle(deal)}
                    >
                      {inBundle ? "En lista" : "+ Lista"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
