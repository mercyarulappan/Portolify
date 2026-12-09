export default function Pagination({ current, totalPages, onPage }) {
  if (totalPages <= 1) return null
  return <nav className="pager" aria-label="Pagination"><button type="button" className="btn" disabled={current === 1} onClick={() => onPage(current - 1)}>Prev</button><div className="pager__list">{Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => <button type="button" key={page} className={`btn btn--tab ${page === current ? 'is-active' : ''}`} onClick={() => onPage(page)}>{page}</button>)}</div><button type="button" className="btn" disabled={current === totalPages} onClick={() => onPage(current + 1)}>Next</button></nav>
}
