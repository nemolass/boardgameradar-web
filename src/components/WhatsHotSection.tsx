import { useMemo, useState } from "react";

export interface HotDealItem {
  id: string;
  title: string;
  storeName: string;
  region?: string;
  price: number;
  referencePrice?: number | null;
  discountPct: number;
  productUrl: string;
  inStock?: boolean;
}

interface WhatsHotSectionProps {
  items: HotDealItem[];
}

export function WhatsHotSection({ items }: WhatsHotSectionProps) {
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc" | "price_asc">("desc");

  const filtered = useMemo(() => {
    const valid = items.filter((it) => it.price > 0 && it.discountPct >= minDiscount);
    return [...valid].sort((a, b) => {
      if (sortOrder === "desc") return b.discountPct - a.discountPct;
      if (sortOrder === "asc") return a.discountPct - b.discountPct;
      return a.price - b.price;
    });
  }, [items, minDiscount, sortOrder]);

  return (
    <section aria-labelledby="whats-hot-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="whats-hot-heading" className="text-xl font-semibold">
            What&apos;s Hot
          </h2>
          <p className="text-sm opacity-75">
            Juegos con mayor descuento detectado frente a su referencia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm">
            Mín. dto.:
            <select
              value={minDiscount}
              onChange={(e) => setMinDiscount(Number(e.target.value))}
              className="ml-2 rounded border px-2 py-1 text-sm"
            >
              <option value={0}>Todos</option>
              <option value={15}>15%+</option>
              <option value={25}>25%+</option>
              <option value={40}>40%+</option>
            </select>
          </label>

          <label className="text-sm">
            Ordenar:
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as "desc" | "asc" | "price_asc")}
              className="ml-2 rounded border px-2 py-1 text-sm"
            >
              <option value="desc">Mayor % descuento</option>
              <option value="asc">Menor % descuento</option>
              <option value="price_asc">Menor precio</option>
            </select>
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded border p-4 text-sm opacity-75">
          No hay ofertas que cumplan con el filtro seleccionado.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article key={item.id} className="flex flex-col justify-between rounded-lg border p-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium leading-snug">{item.title}</h3>
                  <span className="shrink-0 rounded bg-emerald-600/15 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    -{item.discountPct.toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs opacity-75">
                  {item.storeName}
                  {item.region ? ` · ${item.region}` : ""}
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold">
                    ${Math.round(item.price).toLocaleString("es-CL")}
                  </span>
                  {item.referencePrice && item.referencePrice > item.price ? (
                    <span className="text-xs line-through opacity-60">
                      ${Math.round(item.referencePrice).toLocaleString("es-CL")}
                    </span>
                  ) : null}
                </div>
              </div>

              <a
                href={item.productUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center rounded border px-3 py-2 text-sm font-medium hover:opacity-80"
              >
                Ir a la tienda
              </a>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
