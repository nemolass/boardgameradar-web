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
  const allVisibleOpen =
    sortedGames.length > 0 && sortedGames.every((g) => Boolean(openKeys[g.gameKey]));

  return (
    <section aria-labelledby="catalog-heading" className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-neutral-200/80 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="catalog-heading" className="text-lg font-semibold tracking-tight text-neutral-900">
            Catálogo alfabético
          </h2>
          <p className="text-sm text-neutral-500 tabular-nums">
            {sortedGames.length} títulos · Despliega para comparar tiendas y regiones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por título..."
            aria-label="Filtrar catálogo por título"
            className="h-9 w-full rounded-md border border-neutral-200/90 bg-white px-3 text-sm text-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-900 sm:w-56"
          />
          {sortedGames.length > 0 && (
            <button
              type="button"
              onClick={allVisibleOpen ? collapseAll : expandVisible}
              className="h-9 rounded-md border border-neutral-200/90 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-neutral-900"
            >
              {allVisibleOpen ? "Colapsar todo" : "Expandir visibles"}
            </button>
          )}
        </div>
      </div>

      <nav
        aria-label="Índice alfabético"
        className="flex items-center gap-1 overflow-x-auto whitespace-nowrap pb-1"
      >
        <button
          type="button"
          onClick={() => setActiveLetter(null)}
          aria-pressed={activeLetter === null}
          className={`h-8 shrink-0 rounded-md px-2.5 text-xs font-medium transition focus-visible:ring-2 focus-visible:ring-neutral-900 ${
            activeLetter === null
              ? "bg-neutral-900 text-white"
              : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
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
              className={`h-8 w-8 shrink-0 rounded-md text-xs font-medium transition focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                active
                  ? "bg-neutral-900 text-white"
                  : enabled
                    ? "text-neutral-700 hover:bg-neutral-100"
                    : "cursor-not-allowed text-neutral-300"
              }`}
            >
              {letter}
            </button>
          );
        })}
      </nav>

      {sortedGames.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-neutral-200/80 bg-neutral-50 p-5 text-sm">
          <span className="text-neutral-700">Ningún juego coincide con esa búsqueda o letra.</span>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveLetter(null);
            }}
            className="h-9 rounded-md bg-neutral-900 px-3.5 text-xs font-medium text-white hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-900"
          >
            Mostrar todo el catálogo
          </button>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200/80 rounded-md border border-neutral-200/80 bg-white">
          {sortedGames.map((game) => {
            const isOpen = Boolean(openKeys[game.gameKey]);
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
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-900"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-neutral-900">{game.title}</p>
                    <p className="text-xs text-neutral-500 tabular-nums">
                      {validOffers.length} {validOffers.length === 1 ? "tienda" : "tiendas"} ·{" "}
                      {stockCount} en stock
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-neutral-900">
                    {minPrice !== null
                      ? `Desde $${Math.round(minPrice).toLocaleString("es-CL")}`
                      : "Sin precio"}
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-neutral-200/70 bg-neutral-50/70 px-4 py-3">
                    {isLoadingOffers && validOffers.length <= 1 ? (
                      <div className="space-y-2 py-1">
                        <div className="h-8 animate-pulse rounded-md bg-neutral-200/80" />
                        <div className="h-8 animate-pulse rounded-md bg-neutral-200/80" />
                      </div>
                    ) : validOffers.length === 0 ? (
                      <p className="py-2 text-sm text-neutral-500">
                        Sin publicaciones vigentes en este momento.
                      </p>
                    ) : (
                      <>
                        <div className="space-y-2 sm:hidden">
                          {validOffers.map((offer, idx) => {
                            const isBest = idx === 0;
                            const inStock = offer.inStock !== false;
                            return (
                              <div
                                key={`m-${game.gameKey}-${offer.storeName}-${idx}`}
                                className={`rounded-md border border-neutral-200/80 bg-white p-3 text-sm ${
                                  isBest ? "border-l-2 border-l-emerald-700" : ""
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-neutral-900">
                                      {offer.storeName}
                                    </p>
                                    <p className="text-xs text-neutral-500">
                                      {offer.region || "Sin región"} ·{" "}
                                      {inStock ? "Stock" : "Sin stock"}
                                      {isBest ? " · Mejor precio" : ""}
                                    </p>
                                  </div>
                                  <span className="shrink-0 font-semibold tabular-nums text-neutral-900">
                                    ${Math.round(offer.price).toLocaleString("es-CL")}
                                  </span>
                                </div>
                                <div className="mt-2.5 flex justify-end">
                                  <a
                                    href={offer.productUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-600"
                                  >
                                    Ir a la tienda
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="hidden overflow-x-auto sm:block">
                          <table className="w-full text-left text-sm">
                            <thead>
                              <tr className="border-b border-neutral-200/80 text-xs font-medium text-neutral-500">
                                <th className="py-2 pr-4">Tienda</th>
                                <th className="py-2 pr-4">Región</th>
                                <th className="py-2 pr-4">Estado</th>
                                <th className="py-2 pr-4 text-right">Precio</th>
                                <th className="py-2 text-right">Enlace</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-200/60">
                              {validOffers.map((offer, idx) => {
                                const isBest = idx === 0;
                                const inStock = offer.inStock !== false;
                                return (
                                  <tr
                                    key={`${game.gameKey}-${offer.storeName}-${idx}`}
                                    className={isBest ? "border-l-2 border-l-emerald-700" : ""}
                                  >
                                    <td className="py-2.5 pr-4 font-medium text-neutral-900">
                                      {offer.storeName}
                                    </td>
                                    <td className="py-2.5 pr-4 text-xs text-neutral-500">
                                      {offer.region || "Sin región"}
                                    </td>
                                    <td className="py-2.5 pr-4 text-xs text-neutral-600">
                                      {inStock ? "En stock" : "Sin stock"}
                                    </td>
                                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums text-neutral-900">
                                      ${Math.round(offer.price).toLocaleString("es-CL")}
                                    </td>
                                    <td className="py-2.5 text-right">
                                      <a
                                        href={offer.productUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-600"
                                      >
                                        Ir a la tienda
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
