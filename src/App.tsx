import { useEffect, useState } from "react";
import { fetchDeals, type DealRow } from "./lib/supabase";

const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

export default function App() {
  const [search, setSearch] = useState("");
  const [onlyStock, setOnlyStock] = useState(true);
  const [minStores, setMinStores] = useState(2);
  const [rows, setRows] = useState<DealRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchDeals({ search, onlyStock, minStores, sort: "deals", limit: 30 })
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, onlyStock, minStores]);

  return (
    <main style={{ maxWidth: 980, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui" }}>
      <h1>BoardGameRadar — Comparador</h1>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar juego..."
          style={{ padding: 8, minWidth: 240 }}
        />
        <label>
          <input
            type="checkbox"
            checked={onlyStock}
            onChange={(e) => setOnlyStock(e.target.checked)}
          />{" "}
          Solo con stock
        </label>
        <label>
          Mín. tiendas:{" "}
          <select value={minStores} onChange={(e) => setMinStores(Number(e.target.value))}>
            <option value={1}>1+</option>
            <option value={2}>2+</option>
            <option value={3}>3+</option>
          </select>
        </label>
      </div>

      {loading && <p>Cargando ofertas...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {error}</p>}

      {!loading && !error && (
        <table width="100%" cellPadding={8} style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #ccc", textAlign: "left" }}>
              <th>Juego</th>
              <th>Mejor tienda</th>
              <th>Precio</th>
              <th>Mediana</th>
              <th>vs Mediana</th>
              <th>Tiendas</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.game_id} style={{ borderBottom: "1px solid #eee" }}>
                <td>{r.title}</td>
                <td>
                  {r.best_product_url ? (
                    <a href={r.best_product_url} target="_blank" rel="noreferrer">
                      {r.best_store_name ?? "Ver"}
                    </a>
                  ) : (
                    r.best_store_name ?? "-"
                  )}
                </td>
                <td>{r.best_price != null ? clp.format(Number(r.best_price)) : "-"}</td>
                <td>{r.median_price != null ? clp.format(Number(r.median_price)) : "-"}</td>
                <td>{r.pct_below_median != null ? `${r.pct_below_median}%` : "-"}</td>
                <td>
                  {r.stock_stores_count}/{r.total_stores_count}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
