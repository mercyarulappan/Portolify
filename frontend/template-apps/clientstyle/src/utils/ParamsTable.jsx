import { parseUrl, buildUrl } from "../utils/format.js";

// Query params are read from the URL and written back to it.
export default function ParamsTable({ url, onUrl }) {
  const { path, params } = parseUrl(url);
  const rows = [...params, ["", ""]];
  const update = (i, k, v) => {
    const next = rows.map((r, idx) => (idx === i ? [k, v] : r));
    onUrl(buildUrl(path, next));
  };
  const remove = (i) => onUrl(buildUrl(path, params.filter((_, idx) => idx !== i)));

  return (
    <table className="kv">
      <thead><tr><th>Key</th><th>Value</th><th aria-label="Remove" /></tr></thead>
      <tbody>
        {rows.map(([k, v], i) => (
          <tr key={i}>
            <td><input value={k} placeholder="Key" onChange={(e) => update(i, e.target.value, v)} aria-label={`Param ${i + 1} key`} /></td>
            <td><input value={v} placeholder="Value" onChange={(e) => update(i, k, e.target.value)} aria-label={`Param ${i + 1} value`} /></td>
            <td>{i < params.length && <button className="kv__x" onClick={() => remove(i)} aria-label="Remove param">×</button>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
