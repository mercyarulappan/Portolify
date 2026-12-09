import Icon from "./Icons.jsx";

const ITEMS = [["home", "Home", "home"], ["albums", "Albums", "disc"], ["playlists", "Playlists", "list"], ["about", "Liner notes", "user"]];

export default function Sidebar({ view, onView }) {
  const current = view === "album" ? "albums" : view;
  return (
    <aside className="side">
      <button className="side__brand" onClick={() => onView("home")}>
        <span className="side__disc" aria-hidden="true" /> Side A
      </button>
      <nav className="side__nav" aria-label="Main">
        {ITEMS.map(([id, label, icon]) => (
          <button key={id} className={`side__link ${current === id ? "is-active" : ""}`} aria-current={current === id ? "page" : undefined} onClick={() => onView(id)}>
            <Icon name={icon} /> <span>{label}</span>
          </button>
        ))}
      </nav>
      <p className="side__note">Press play on any album and the case study sings along.</p>
    </aside>
  );
}
