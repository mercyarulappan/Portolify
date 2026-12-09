import { useState } from "react";
import Button from "../../Button.jsx";
import StatusPill from "../../StatusPill.jsx";
import JsonView from "../../JsonView.jsx";
import PreviewCards from "../../PreviewCards.jsx";
import Pagination from "../../Pagination.jsx";

const LIMITS = [2, 4, 6, 12];

export default function ResponsePanel({ res, loading, onLink, onPage, onLimit }) {
  const [view, setView] = useState("Body");
  const [raw, setRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  if (loading) return <section className="res res--empty"><p className="spinner">Sending request…</p></section>;
  if (!res) return <section className="res res--empty"><p>Press <kbd>Send</kbd> or <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to get a response.</p></section>;

  const meta = res.body.meta;
  const copy = () => {
    navigator.clipboard?.writeText(JSON.stringify(res.body, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <section className="res">
      <div className="res__bar">
        <div className="subtabs" role="tablist">
          {["Body", "Preview", "Headers"].map((t) => (
            <Button key={t} variant="tab" role="tab" aria-selected={view === t} active={view === t} onClick={() => setView(t)}>{t}</Button>
          ))}
        </div>
        <div className="res__stats">
          <StatusPill status={res.status} text={res.statusText} />
          <span>{res.ms} ms</span>
          <span>{res.size} B</span>
        </div>
      </div>
      <div className="res__body">
        {view === "Body" && (
          <>
            <div className="res__tools">
              <Button variant="tab" active={!raw} onClick={() => setRaw(false)}>Pretty</Button>
              <Button variant="tab" active={raw} onClick={() => setRaw(true)}>Raw</Button>
              <Button onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
            </div>
            {raw ? <pre className="json json--raw">{JSON.stringify(res.body)}</pre> : <JsonView body={res.body} onLink={onLink} />}
          </>
        )}
        {view === "Preview" && <PreviewCards body={res.body} onLink={onLink} />}
        {view === "Headers" && (
          <table className="kv kv--ro"><tbody>{Object.entries(res.headers).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody></table>
        )}
      </div>
      {meta && (
        <footer className="res__foot">
          <span className="muted">Page {meta.page} of {meta.total_pages} · {meta.total} results</span>
          <Pagination current={meta.page} totalPages={meta.total_pages} onPage={onPage} />
          <label className="muted">Per page{" "}
            <select className="select" value={meta.per_page} onChange={(e) => onLimit(e.target.value)}>
              {LIMITS.map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        </footer>
      )}
    </section>
  );
}
