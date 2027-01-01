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

function basisText(basis?: DiscountBasis): string {
  if (basis === "median") return "vs. mediana";
  if (basis === "all_time_low") return "vs. mínimo";
  return "oferta";
}

export function WhatsHotSection({ items }: WhatsHotSectionProps) {
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [onlyInStock, setOnlyInStock] = useState<boolean>(true);
  const [sortOrder, setSortOrder] = useState<"savings_desc" | "desc" | "price_asc">("savings_desc");

  const filtered = useMemo(() => {
    const valid = items.filter((it) => {
      if (it.price <= 0 || it.discountPct < minDiscount) return false;
      if (onlyInStock && it.inStock === false) return false;
      return true;
    });

    return [...valid].sort((a, b) => {
      if (sortOrder === "desc") return b.discountPct - a.discountPct;
      if (sortOrder === "price_asc") return a.price - b.price;
      const savA = a.referencePrice && a.referencePrice > a.price ? a.referencePrice - a.price : 0;
      const savB = b.referencePrice && b.referencePrice > b.price ? b.referencePrice - b.price : 0;
      return savB - savA || b.discountPct - a.discountPct;
    });
  }, [items, minDiscount, onlyInStock, sortOrder]);

  const resetFilters = () => {
    setMinDiscount(15);
    setOnlyInStock(false);
    setSortOrder("savings_desc");
  };

  return (
    <section aria-labelledby="whats-hot-heading" className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-neutral-200/80 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="whats-hot-heading" className="text-lg font-semibold tracking-tight text-neutral-900">
            What&apos;s Hot
          </h2>
          <p className="text-sm text-neutral-500 tabular-nums">
            {filtered.length} de {items.length} ofertas con descuento detectado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex h-9 items-center gap-1 rounded-md bg-neutral-100 p-1"
            role="group"
            aria-label="Descuento mínimo"
          >
            {DISCOUNT_CHIPS.map((chip) => {
              const active = minDiscount === chip;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setMinDiscount(chip)}
                  aria-pressed={active}
                  className={`h-7 rounded px-2.5 text-xs font-medium transition focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                    active
                      ? "bg-white text-neutral-900 shadow-xs"
                      : "text-neutral-600 hover:text-neutral-900"
                  }`}
                >
                  {chip === 0 ? "Todo" : `${chip}%+`}
                </button>
              );
            })}
          </div>

          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-neutral-200/90 bg-white px-3 text-xs font-medium text-neutral-700">
            <input
              type="checkbox"
              checked={onlyInStock}
              onChange={(e) => setOnlyInStock(e.target.checked)}
              className="accent-neutral-900"
            />
            En stock
          </label>

          <label className="sr-only" htmlFor="hot-sort-select">
            Ordenar ofertas
          </label>
          <select
            id="hot-sort-select"
            value={sortOrder}
            onChange={(e) =>
              setSortOrder(e.target.value as "savings_desc" | "desc" | "price_asc")
            }
            className="h-9 rounded-md border border-neutral-200/90 bg-white px-3 text-xs font-medium text-neutral-700 focus-visible:ring-2 focus-visible:ring-neutral-900"
          >
            <option value="savings_desc">Mayor ahorro ($)</option>
            <option value="desc">Mayor % descuento</option>
            <option value="price_asc">Menor precio</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-neutral-200/80 bg-neutral-50 p-5 text-sm">
          <div>
            <p className="font-medium text-neutral-900">Sin ofertas bajo ese umbral.</p>
            <p className="text-neutral-500">Prueba ver desde 15% o incluir títulos sin stock.</p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="h-9 rounded-md bg-neutral-900 px-3.5 text-xs font-medium text-white hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-900"
          >
            Ver desde 15%
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {filtered.map((item) => {
            const savings =
              item.referencePrice && item.referencePrice > item.price
                ? item.referencePrice - item.price
                : 0;
            const inStock = item.inStock !== false;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-md border border-neutral-200/80 bg-white p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-medium leading-snug text-neutral-900">
                      {item.title}
                    </h3>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-emerald-700">
                      -{item.discountPct.toFixed(0)}%
                    </span>
                  </div>

                  <p className="text-xs text-neutral-500">
                    {item.storeName}
                    {item.region ? ` · ${item.region}` : ""}
                    {` · ${basisText(item.referenceBasis)}`}
                    {!inStock ? " · Sin stock" : ""}
                  </p>

                  <div className="flex flex-wrap items-baseline gap-2 pt-1">
                    <span className="text-xl font-semibold tabular-nums text-neutral-900">
                      ${Math.round(item.price).toLocaleString("es-CL")}
                    </span>
                    {item.referencePrice && item.referencePrice > item.price ? (
                      <span className="text-xs tabular-nums text-neutral-400 line-through">
                        ${Math.round(item.referencePrice).toLocaleString("es-CL")}
                      </span>
                    ) : null}
                    {savings > 0 ? (
                      <span className="text-xs font-medium tabular-nums text-emerald-700">
                        -${Math.round(savings).toLocaleString("es-CL")}
                      </span>
                    ) : null}
                  </div>
                </div>

                <a
                  href={item.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-neutral-900 px-3 text-sm font-medium text-white transition hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-900"
                >
                  Ir a la tienda
                </a>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
