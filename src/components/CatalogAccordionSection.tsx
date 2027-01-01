import { useMemo, useState } from "react";

export interface StoreOfferEntry {
  storeName: string;
  region: string;
  price: number;
  productUrl: string;
  inStock?: boolean;
}

export interface CatalogGameGroup {
  gameKey: string;
  title: string;
  offers: StoreOfferEntry[];
}

interface CatalogAccordionSectionProps {
  games: CatalogGameGroup[];
  loadingGameIds?: Set<string>;
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function CatalogAccordionSection({
  games,
  loadingGameIds,
}: CatalogAccordionSectionProps) {
  const [query, setQuery] = useState("");
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [openKeys, setOpenKeys] = useState<Record<string, boolean>>({});

  const sortedGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...games]
      .filter((g) => {
        if (q && !g.title.toLowerCase().includes(q)) return false;
        if (activeLetter) {
          const first = g.title
            .normalize("NFD")
            .replace(/\p{Diacritic}/gu, "")
            .trim()
            .charAt(0)
            .toUpperCase();
          if (first !== activeLetter) return false;
        }
        return true;
      })
      .sort((a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base" }));
  }, [games, query, activeLetter]);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const g of games) {
      const ch = g.title
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .trim()
        .charAt(0)
        .toUpperCase();
      if (ch && /[A-Z]/.test(ch)) set.add(ch);
    }
    return set;
  }, [games]);

  const toggle = (key: string) => {
    setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const expandVisible = () => {
    setOpenKeys((prev) => {
      const next = { ...prev };
      for (const g of sortedGames) next[g.gameKey] = true;
      return next;
    });
  };

  const collapseAll = () => setOpenKeys({});

  return (
    <section aria-labelledby="catalog-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="catalog-heading" className="text-xl font-semibold">
            Listado completo de juegos
          </h2>
          <p className="text-sm opacity-75">
            Orden alfabético (<span className="tabular-nums">{sortedGames.length}</span> juegos).
            Despliega cada fila para ver tiendas, precios, región y compra.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar juego..."
            className="rounded-lg border px-3 py-1.5 text-sm"
          />
          <button
            type="button"
            onClick={expandVisible}
            className="rounded-lg border px-2.5 py-1.5 text-xs font-medium hover:bg-black/5"
          >
            Expandir visibles
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="rounded-lg border px-2.5 py-1.5 text-xs font-medium hover:bg-black/5"
          >
            Colapsar todo
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1" role="navigation" aria-label="Índice alfabético">
        <button
          type="button"
          onClick={() => setActiveLetter(null)}
          aria-pressed={activeLetter === null}
          className={`rounded px-2 py-1 text-xs font-semibold ${
            activeLetter === null ? "bg-black text-white" : "border hover:bg-black/5"
          }`}
        >
          Todo
        </button>
        {ALPHABET.map((letter) => {
          const enabled = availableLetters.has(letter);
          const active = activeLetter === letter;
          return (
            <button
              key={letter}
              type="button"
              disabled={!enabled}
              onClick={() => setActiveLetter(active ? null : letter)}
              aria-pressed={active}
              className={`rounded px-2 py-1 text-xs font-medium ${
                active
                  ? "bg-black text-white"
                  : enabled
                    ? "border hover:bg-black/5"
                    : "border opacity-35 cursor-not-allowed"
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      {sortedGames.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed p-5 text-sm">
          <span>No hay juegos que coincidan con la búsqueda o letra seleccionada.</span>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveLetter(null);
            }}
            className="rounded border px-3 py-1.5 text-xs font-semibold hover:bg-black/5"
          >
            Limpiar filtro
          </button>
        </div>
      ) : (
        <div className="divide-y rounded-xl border">
          {sortedGames.map((game) => {
            const isOpen = !!openKeys[game.gameKey];
            const isLoadingOffers = Boolean(loadingGameIds?.has(game.gameKey));
            const validOffers = [...game.offers]
              .filter((o) => o.price > 0)
              .sort((a, b) => a.price - b.price);
            const minPrice = validOffers[0]?.price ?? null;
            const stockCount = validOffers.filter((o) => o.inStock !== false).length;

            return (
              <div key={game.gameKey}>
                <button
                  type="button"
                  onClick={() => toggle(game.gameKey)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition hover:bg-black/5 focus-visible:outline focus-visible:outline-2"
                >
                  <div className="min-w-0">
                    <span className="font-medium">{game.title}</span>
                    <span className="ml-2 text-xs opacity-65 tabular-nums">
                      {validOffers.length} {validOffers.length === 1 ? "tienda" : "tiendas"} ·{" "}
                      {stockCount} en stock
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {minPrice !== null
                      ? `Desde $${Math.round(minPrice).toLocaleString("es-CL")}`
                      : "Sin precio activo"}
                  </span>
                </button>

                {isOpen && (
                  <div className="bg-black/[0.02] px-4 pb-4 pt-2">
                    {isLoadingOffers && validOffers.length <= 1 ? (
                      <div className="space-y-2 py-2">
                        <div className="h-7 animate-pulse rounded bg-black/10" />
                        <div className="h-7 animate-pulse rounded bg-black/10" />
                      </div>
                    ) : validOffers.length === 0 ? (
                      <p className="text-sm opacity-70">No hay tiendas con precio válido.</p>
                    ) : (
                      <>
                      <div className="space-y-2 sm:hidden">
                        {validOffers.map((offer, idx) => {
                          const isBest = idx === 0;
                          const inStock = offer.inStock !== false;
                          return (
                            <div
                              key={`m-${game.gameKey}-${offer.storeName}-${idx}`}
                              className={`rounded-lg border p-3 text-sm ${
                                isBest ? "border-emerald-600/40 bg-emerald-500/[0.06]" : "bg-white/60"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-medium">{offer.storeName}</p>
                                  <p className="text-xs opacity-75">{offer.region || "Sin especificar"}</p>
                                </div>
                                <span className="font-semibold tabular-nums">
                                  ${Math.round(offer.price).toLocaleString("es-CL")}
                                </span>
                              </div>
                              <div className="mt-2 flex items-center justify-between text-xs">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`rounded px-1.5 py-0.5 font-medium ${
                                      inStock
                                        ? "bg-emerald-500/10 text-emerald-800"
                                        : "bg-amber-500/15 text-amber-900"
                                    }`}
                                  >
                                    {inStock ? "Stock" : "Sin stock"}
                                  </span>
                                  {isBest && (
                                    <span className="rounded bg-emerald-600/15 px-1.5 py-0.5 font-semibold text-emerald-800">
                                      Mejor precio
                                    </span>
                                  )}
                                </div>
                                <a
                                  href={offer.productUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold underline"
                                >
                                  Ver tienda ↗
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="hidden overflow-x-auto sm:block">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b text-xs opacity-70">
                              <th className="py-2 pr-4">Tienda</th>
                              <th className="py-2 pr-4">Región</th>
                              <th className="py-2 pr-4">Estado</th>
                              <th className="py-2 pr-4">Precio</th>
                              <th className="py-2 text-right">Compra</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {validOffers.map((offer, idx) => {
                              const isBest = idx === 0;
                              const inStock = offer.inStock !== false;
                              return (
                                <tr
                                  key={`${game.gameKey}-${offer.storeName}-${idx}`}
                                  className={isBest ? "bg-emerald-500/[0.06]" : undefined}
                                >
                                  <td className="py-2.5 pr-4 font-medium">
                                    {offer.storeName}
                                    {isBest && (
                                      <span className="ml-2 rounded bg-emerald-600/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                                        Mejor precio
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 pr-4 text-xs opacity-80">
                                    {offer.region || "Sin especificar"}
                                  </td>
                                  <td className="py-2.5 pr-4 text-xs">
                                    <span
                                      className={`rounded px-1.5 py-0.5 font-medium ${
                                        inStock
                                          ? "bg-emerald-500/10 text-emerald-800"
                                          : "bg-amber-500/15 text-amber-900"
                                      }`}
                                    >
                                      {inStock ? "Stock" : "Sin stock"}
                                    </span>
                                  </td>
                                  <td className="py-2.5 pr-4 font-semibold tabular-nums">
                                    ${Math.round(offer.price).toLocaleString("es-CL")}
                                  </td>
                                  <td className="py-2.5 text-right">
                                    <a
                                      href={offer.productUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-medium underline hover:opacity-75"
                                    >
                                      Ir ↗
                                    </a>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

