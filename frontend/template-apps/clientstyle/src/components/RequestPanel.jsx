import { useState } from "react";
import Button from "../../Button.jsx";
import ParamsTable from "../utils/ParamsTable.jsx";

const TABS = ["Params", "Body", "Headers", "Docs"];
const HEADERS = [["Accept", "application/json"], ["User-Agent", "visitor/1.0"], ["X-Looking-For", "a great frontend engineer"]];

export default function RequestPanel({ tab, onUrl, onBody }) {
  const [view, setView] = useState("Params");
  const canBody = tab.method !== "GET";
  return (
    <section className="req">
      <div className="subtabs" role="tablist">
        {TABS.map((t) => (
          <Button key={t} variant="tab" role="tab" aria-selected={view === t} active={view === t} onClick={() => setView(t)}>{t}</Button>
        ))}
      </div>
      <div className="req__body">
        {view === "Params" && <ParamsTable url={tab.url} onUrl={onUrl} />}
        {view === "Body" &&
          (canBody ? (
            <textarea className="req__editor" value={tab.body} onChange={(e) => onBody(e.target.value)} spellCheck="false" aria-label="Request body (JSON)" />
          ) : (
            <p className="muted pad">This request has no body. Switch the method to POST to add one.</p>
          ))}
        {view === "Headers" && (
          <table className="kv kv--ro"><tbody>{HEADERS.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody></table>
        )}
        {view === "Docs" && <p className="pad">{tab.desc || "No description."}</p>}
      </div>
    </section>
  );
}
