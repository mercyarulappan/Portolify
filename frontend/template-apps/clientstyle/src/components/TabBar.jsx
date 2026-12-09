import MethodBadge from "../../MethodBadge.jsx";

export default function TabBar({ tabs, activeId, onSelect, onClose }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <div key={t.id} className={`tabs__tab ${t.id === activeId ? "is-active" : ""}`}>
          <button role="tab" aria-selected={t.id === activeId} onClick={() => onSelect(t.id)}>
            <MethodBadge method={t.method} /> <span>{t.name}</span>
          </button>
          <button className="tabs__x" onClick={() => onClose(t.id)} aria-label={`Close ${t.name}`}>×</button>
        </div>
      ))}
    </div>
  );
}
