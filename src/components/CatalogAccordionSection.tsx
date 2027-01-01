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
}

export function CatalogAccordionSection({ games }: CatalogAccordionSectionProps) {
  const [query, setQuery] = useState("");
  const [openKeys, setOpenKeys] = useState<Record<string, boolean>>({});

  const sortedGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...games]
      .filter((g) => !q || g.title.toLowerCase().includes(q))
      .sort((a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base" }));
  }, [games, query]);

  const toggle = (key: string) => {
    setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section aria-labelledby="catalog-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="catalog-heading" className="text-xl font-semibold">
            Listado completo de juegos
          </h2>
          <p className="text-sm opacity-75">
            Orden alfabético. Despliega cada juego para ver tiendas, precios, región y enlace.
          </p>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar juego..."
          className="rounded border px-3 py-1.5 text-sm"
        />
      </div>

      <div className="divide-y rounded-lg border">
        {sortedGames.map((game) => {
          const isOpen = !!openKeys[game.gameKey];
          const validOffers = [...game.offers]
            .filter((o) => o.price > 0)
            .sort((a, b) => a.price - b.price);
          const minPrice = validOffers[0]?.price ?? null;

          return (
            <div key={game.gameKey}>
              <button
                type="button"
                onClick={() => toggle(game.gameKey)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-black/5"
              >
                <span className="font-medium">{game.title}</span>
                <span className="shrink-0 text-sm opacity-80">
                  {minPrice !== null
                    ? `Desde $${Math.round(minPrice).toLocaleString("es-CL")} (${validOffers.length} tiendas)`
                    : "Sin precio activo"}
                </span>
              </button>

              {isOpen && (
                <div className="overflow-x-auto bg-black/[0.02] px-4 pb-4 pt-1">
                  {validOffers.length === 0 ? (
                    <p className="text-sm opacity-70">No hay tiendas con precio válido.</p>
                  ) : (
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b opacity-70">
                          <th className="py-2 pr-4">Tienda</th>
                          <th className="py-2 pr-4">Región</th>
                          <th className="py-2 pr-4">Precio</th>
                          <th className="py-2 text-right">Compra</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {validOffers.map((offer, idx) => (
                          <tr key={`${game.gameKey}-${offer.storeName}-${idx}`}>
                            <td className="py-2 pr-4 font-medium">{offer.storeName}</td>
                            <td className="py-2 pr-4">{offer.region || "Sin especificar"}</td>
                            <td className="py-2 pr-4">
                              ${Math.round(offer.price).toLocaleString("es-CL")}
                            </td>
                            <td className="py-2 text-right">
                              <a
                                href={offer.productUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline hover:opacity-75"
                              >
                                Ver tienda
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
