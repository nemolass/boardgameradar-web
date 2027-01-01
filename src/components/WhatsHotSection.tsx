import { useMemo, useState } from "react";

export type DiscountBasis = "median" | "all_time_low" | "none";

export interface HotDealItem {
  id: string;
  title: string;
  storeName: string;
  region?: string;
  price: number;
  referencePrice?: number | null;
  referenceBasis?: DiscountBasis;
  discountPct: number;
  productUrl: string;
  inStock?: boolean;
}

interface WhatsHotSectionProps {
  items: HotDealItem[];
}

const DISCOUNT_CHIPS = [0, 15, 25, 40] as const;

function basisLabel(basis?: DiscountBasis): string {
  if (basis === "median") return "vs. mediana";
  if (basis === "all_time_low") return "vs. mínimo hist.";
  return "oferta";
}

export function WhatsHotSection({ items }: WhatsHotSectionProps) {
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [onlyInStock, setOnlyInStock] = useState<boolean>(true);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc" | "price_asc" | "savings_desc">("desc");

  const filtered = useMemo(() => {
    const valid = items.filter((it) => {
      if (it.price <= 0 || it.discountPct < minDiscount) return false;
      if (onlyInStock && it.inStock === false) return false;
      return true;
    });

    return [...valid].sort((a, b) => {
      if (sortOrder === "desc") return b.discountPct - a.discountPct;
      if (sortOrder === "asc") return a.discountPct - b.discountPct;
      if (sortOrder === "price_asc") return a.price - b.price;
      const savA = a.referencePrice && a.referencePrice > a.price ? a.referencePrice - a.price : 0;
      const savB = b.referencePrice && b.referencePrice > b.price ? b.referencePrice - b.price : 0;
      return savB - savA;
    });
  }, [items, minDiscount, onlyInStock, sortOrder]);

  const resetFilters = () => {
    setMinDiscount(0);
    setOnlyInStock(false);
    setSortOrder("desc");
  };

  return (
    <section aria-labelledby="whats-hot-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="whats-hot-heading" className="text-xl font-semibold">
            What&apos;s Hot
          </h2>
          <p className="text-sm opacity-75">
            Mostrando <span className="font-medium tabular-nums">{filtered.length}</span> de{" "}
            <span className="tabular-nums">{items.length}</span> ofertas con descuento detectado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border p-1" role="group" aria-label="Descuento mínimo">
            {DISCOUNT_CHIPS.map((chip) => {
              const active = minDiscount === chip;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setMinDiscount(chip)}
                  aria-pressed={active}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                    active ? "bg-emerald-700 text-white" : "hover:bg-black/5"
                  }`}
                >
                  {chip === 0 ? "Todos" : `${chip}%+`}
                </button>
              );
            })}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
            />
            Solo en stock
          </label>

          <label className="text-xs">
            <span className="sr-only">Ordenar ofertas</span>
            <select
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as "desc" | "asc" | "price_asc" | "savings_desc")
              }
              className="rounded border px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="desc">Mayor % descuento</option>
              <option value="savings_desc">Mayor ahorro ($)</option>
              <option value="price_asc">Menor precio</option>
              <option value="asc">Menor % descuento</option>
            </select>
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed p-5 text-sm">
          <div>
            <p className="font-medium">No hay ofertas que coincidan con este filtro.</p>
            <p className="opacity-75">Prueba bajando el umbral de descuento o incluyendo sin stock.</p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded border px-3 py-1.5 text-xs font-semibold hover:bg-black/5"
          >
            Restablecer filtros
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const savings =
              item.referencePrice && item.referencePrice > item.price
                ? item.referencePrice - item.price
                : 0;
            const inStock = item.inStock !== false;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border p-4 transition hover:border-black/30"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold leading-snug">{item.title}</h3>
                    <span className="shrink-0 rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-800">
                      -{item.discountPct.toFixed(1)}%
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="rounded bg-black/5 px-2 py-0.5 font-medium">
                      {basisLabel(item.referenceBasis)}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-medium ${
                        inStock
                          ? "bg-emerald-500/10 text-emerald-800"
                          : "bg-amber-500/15 text-amber-900"
                      }`}
                    >
                      {inStock ? "En stock" : "Sin stock"}
                    </span>
                  </div>

                  <p className="text-xs opacity-75">
                    {item.storeName}
                    {item.region ? ` · ${item.region}` : ""}
                  </p>

                  <div className="flex flex-wrap items-baseline gap-2 pt-1">
                    <span className="text-xl font-bold tabular-nums">
                      ${Math.round(item.price).toLocaleString("es-CL")}
                    </span>
                    {item.referencePrice && item.referencePrice > item.price ? (
                      <span className="text-xs line-through tabular-nums opacity-60">
                        ${Math.round(item.referencePrice).toLocaleString("es-CL")}
                      </span>
                    ) : null}
                    {savings > 0 ? (
                      <span className="text-xs font-semibold tabular-nums text-emerald-700">
                        Ahorras ${Math.round(savings).toLocaleString("es-CL")}
                      </span>
                    ) : null}
                  </div>
                </div>

                <a
                  href={item.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center justify-center rounded-lg border px-3 py-2 text-sm font-semibold transition hover:bg-black/5 focus-visible:outline focus-visible:outline-2"
                >
                  Ver en tienda ↗
                </a>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
