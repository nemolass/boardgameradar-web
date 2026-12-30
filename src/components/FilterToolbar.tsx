import type { ComparatorSort, RadarFilters, ZoneKey } from "../types/radar";

interface FilterToolbarProps {
  filters: RadarFilters;
  totalCount: number;
  visibleCount: number;
  onChange: (next: RadarFilters) => void;
  onReset: () => void;
}

const ZONE_LABELS: Record<ZoneKey, string> = {
  all: "Todas las zonas",
  vina_valpo: "Viña del Mar / Valpo",
  santiago: "Santiago",
  regiones: "Regiones",
};

export function FilterToolbar({
  filters,
  totalCount,
  visibleCount,
  onChange,
  onReset,
}: FilterToolbarProps) {
  const patch = (partial: Partial<RadarFilters>) => onChange({ ...filters, ...partial });
  const pickupDisabled = filters.zone === "all";

  return (
    <section className="radar-toolbar" aria-label="Filtros del comparador">
      <div className="radar-toolbar__row">
        <input
          type="search"
          className="radar-input"
          value={filters.search}
          onChange={(e) => patch({ search: e.target.value })}
          placeholder="Buscar juego (ej. Brass, Cascadia, Dune)..."
        />

        <label className="radar-field">
          <span>Zona</span>
          <select
            value={filters.zone}
            onChange={(e) => {
              const nextZone = e.target.value as ZoneKey;
              patch({
                zone: nextZone,
                onlyLocalPickup: nextZone === "all" ? false : filters.onlyLocalPickup,
              });
            }}
          >
            {(Object.keys(ZONE_LABELS) as ZoneKey[]).map((key) => (
              <option key={key} value={key}>
                {ZONE_LABELS[key]}
              </option>
            ))}
          </select>
        </label>

        <label className="radar-field">
          <span>Ordenar</span>
          <select
            value={filters.sort}
            onChange={(e) => patch({ sort: e.target.value as ComparatorSort })}
          >
            <option value="deals">Mejores ofertas</option>
            <option value="price_asc">Menor precio</option>
            <option value="price_desc">Mayor precio</option>
            <option value="coverage">Más tiendas</option>
            <option value="recent">Más recientes</option>
          </select>
        </label>

        <label className="radar-field">
          <span>Mín. tiendas</span>
          <select
            value={filters.minStores}
            onChange={(e) => patch({ minStores: Number(e.target.value) })}
          >
            <option value={1}>1+</option>
            <option value={2}>2+</option>
            <option value={3}>3+</option>
            <option value={5}>5+</option>
          </select>
        </label>
      </div>

      <div className="radar-toolbar__chips">
        <button
          type="button"
          className={filters.onlyStock ? "chip chip--active" : "chip"}
          onClick={() => patch({ onlyStock: !filters.onlyStock })}
        >
          En stock
        </button>
        <button
          type="button"
          className={filters.excludePreorder ? "chip chip--active" : "chip"}
          onClick={() => patch({ excludePreorder: !filters.excludePreorder })}
        >
          Sin preventa
        </button>
        <button
          type="button"
          className={filters.onlyDeals ? "chip chip--active" : "chip"}
          onClick={() => patch({ onlyDeals: !filters.onlyDeals })}
        >
          Caídas reales
        </button>
        <button
          type="button"
          disabled={pickupDisabled}
          title={pickupDisabled ? "Selecciona una zona para filtrar retiro local" : undefined}
          className={filters.onlyLocalPickup && !pickupDisabled ? "chip chip--active" : "chip"}
          onClick={() => patch({ onlyLocalPickup: !filters.onlyLocalPickup })}
        >
          Retiro en zona
        </button>

        <button type="button" className="chip chip--ghost" onClick={onReset}>
          Limpiar
        </button>

        <span className="radar-count">
          Mostrando {visibleCount} de {totalCount} juegos
        </span>
      </div>
    </section>
  );
}
