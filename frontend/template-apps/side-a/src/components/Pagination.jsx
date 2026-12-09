import IconButton from "./IconButton.jsx";

// Builds [1, "…a", 4, 5, 6, "…b", 12] style page lists.
function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...set].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push(`…${p}`);
    out.push(p);
  });
  return out;
}

export default function Pagination({ current, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <IconButton variant="ghost" onClick={() => onPage(current - 1)} disabled={current === 1}>Prev</IconButton>
      <ul className="pager__list">
        {pageList(current, totalPages).map((p) =>
          typeof p === "string" ? (
            <li key={p} className="pager__gap" aria-hidden="true">…</li>
          ) : (
            <li key={p}>
              <button className={`pager__n ${p === current ? "is-active" : ""}`} aria-current={p === current ? "page" : undefined} onClick={() => onPage(p)}>{p}</button>
            </li>
          )
        )}
      </ul>
      <IconButton variant="ghost" onClick={() => onPage(current + 1)} disabled={current === totalPages}>Next</IconButton>
    </nav>
  );
}
