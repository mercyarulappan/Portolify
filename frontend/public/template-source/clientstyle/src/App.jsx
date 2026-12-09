import { useCallback, useEffect, useRef, useState } from "react";
import { collections, root } from "./data/portfolio.js";
import { handle } from "./utils/api.js";
import { parseUrl, setParam } from "./utils/format.js";
import TopBar from "./components/TopBar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import TabBar from "./components/TabBar.jsx";
import UrlBar from "./components/UrlBar.jsx";
import RequestPanel from "./components/RequestPanel.jsx";
import ResponsePanel from "./components/ResponsePanel.jsx";

let seq = 1;
const makeTab = (item) => ({ id: `t${seq++}`, key: item.id, method: item.method, name: item.name, url: item.url, body: item.body ?? "", desc: item.desc ?? "", res: null, loading: false });

export default function App() {
  const [tabs, setTabs] = useState(() => [makeTab(root)]);
  const [activeId, setActiveId] = useState(tabs[0].id);
  const [history, setHistory] = useState([]);
  const [sideOpen, setSideOpen] = useState(false);
  const timers = useRef({});

  const active = tabs.find((t) => t.id === activeId);
  const patch = useCallback((id, p) => setTabs((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t))), []);

  // Runs a request against the mock API after a short, realistic delay.
  const run = useCallback((t) => {
    clearTimeout(timers.current[t.id]);
    patch(t.id, { loading: true });
    const ms = 90 + Math.floor(Math.random() * 260);
    timers.current[t.id] = setTimeout(() => {
      const r = handle(t.method, t.url, t.body);
      patch(t.id, { loading: false, res: { ...r, ms } });
      setHistory((h) => [{ method: t.method, url: t.url, status: r.status }, ...h].slice(0, 12));
    }, ms);
  }, [patch]);

  const cancel = (id) => { clearTimeout(timers.current[id]); patch(id, { loading: false }); };

  // Open the welcome request once on load.
  useEffect(() => { run(tabs[0]); return () => Object.values(timers.current).forEach(clearTimeout); }, []); // eslint-disable-line

  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && active) run(active); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, run]);

  const openItem = (item) => {
    const found = tabs.find((t) => t.key === item.id);
    if (found) setActiveId(found.id);
    else { const t = makeTab(item); setTabs((ts) => [...ts, t]); setActiveId(t.id); }
    setSideOpen(false);
  };

  // Following a link in a response opens a new GET tab and sends it.
  const openLink = (url, method = "GET") => {
    const t = makeTab({ id: `link:${method}:${url}`, method, name: url, url, desc: "Opened from a link." });
    setTabs((ts) => [...ts, t]);
    setActiveId(t.id);
    setSideOpen(false);
    run(t);
  };

  const closeTab = (id) => {
    const i = tabs.findIndex((t) => t.id === id);
    const rest = tabs.filter((t) => t.id !== id);
    setTabs(rest);
    if (id === activeId) setActiveId(rest[Math.max(0, i - 1)]?.id ?? null);
  };

  const goPage = (n) => { const url = setParam(active.url, "page", n); patch(active.id, { url }); run({ ...active, url }); };
  const setLimit = (n) => { const url = setParam(setParam(active.url, "limit", n), "page", 1); patch(active.id, { url }); run({ ...active, url }); };

  return (
    <div className="app">
      <TopBar onToggleSidebar={() => setSideOpen((v) => !v)} />
      <div className="app__body">
        <Sidebar collections={collections} activeKey={active?.key} history={history} open={sideOpen} onOpen={openItem} onHistory={(h) => openLink(h.url, h.method)} />
        <main className="main">
          <TabBar tabs={tabs} activeId={activeId} onSelect={setActiveId} onClose={closeTab} />
          {active ? (
            <>
              <UrlBar method={active.method} url={active.url} loading={active.loading} onMethod={(m) => patch(active.id, { method: m })} onUrl={(u) => patch(active.id, { url: u })} onSend={() => run(active)} onCancel={() => cancel(active.id)} />
              <RequestPanel key={active.id} tab={active} onUrl={(u) => patch(active.id, { url: u })} onBody={(b) => patch(active.id, { body: b })} />
              <ResponsePanel key={`r${active.id}`} res={active.res} loading={active.loading} onLink={(u) => openLink(u)} onPage={goPage} onLimit={setLimit} />
            </>
          ) : (
            <div className="blank"><p>No request open. Pick one from the collections on the left.</p></div>
          )}
        </main>
      </div>
    </div>
  );
}
