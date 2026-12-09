import { useState } from "react";
import MethodBadge from "../../MethodBadge.jsx";

export default function Sidebar({ collections, activeKey, history, onOpen, onHistory, open }) {
  const [view, setView] = useState("collections");
  const [closed, setClosed] = useState({});
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();

  return (
    <aside className={`side ${open ? "is-open" : ""}`}>
      <div className="side__tabs" role="tablist">
        {["collections", "history"].map((v) => (
          <button key={v} role="tab" aria-selected={view === v} className={view === v ? "is-active" : ""} onClick={() => setView(v)}>
            {v === "collections" ? "Collections" : "History"}
          </button>
        ))}
      </div>
      {view === "collections" ? (
        <>
          <input className="input side__search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter requests" aria-label="Filter requests" />
          <ul className="tree">
            {collections.map((c) => {
              const items = c.items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.url.includes(q));
              if (!items.length) return null;
              const shut = closed[c.id] && !q;
              return (
                <li key={c.id}>
                  <button className="tree__folder" aria-expanded={!shut} onClick={() => setClosed({ ...closed, [c.id]: !closed[c.id] })}>
                    <span className={`tree__chev ${shut ? "" : "is-open"}`}>›</span> {c.name}
                  </button>
                  {!shut && (
                    <ul className="tree__items">
                      {items.map((i) => (
                        <li key={i.id}>
                          <button className={`tree__req ${activeKey === i.id ? "is-active" : ""}`} onClick={() => onOpen(i)}>
                            <MethodBadge method={i.method} /> <span>{i.name}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <ul className="tree tree--history">
          {!history.length && <li className="muted pad">Requests you send appear here.</li>}
          {history.map((h, i) => (
            <li key={i}>
              <button className="tree__req" onClick={() => onHistory(h)}>
                <MethodBadge method={h.method} /> <span className="mono">{h.url}</span>
                <b className={h.status < 300 ? "ok" : "warn"}>{h.status}</b>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
