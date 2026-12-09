import { useMemo } from "react";
import usePagination from "../hooks/usePagination.js";
import AlbumCard from "./AlbumCard.jsx";
import Pagination from "./Pagination.jsx";

const PAGE_SIZE = 6;

export default function AlbumsView({ albums, state, onState, player, onOpen }) {
  const { query, genre, page } = state;
  const genres = useMemo(() => {
    const count = {};
    albums.forEach((a) => a.tags.forEach((t) => (count[t] = (count[t] || 0) + 1)));
    return Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t);
  }, [albums]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return albums.filter((a) => (genre === "All" || a.tags.includes(genre)) && (!q || a.title.toLowerCase().includes(q) || a.blurb.toLowerCase().includes(q)));
  }, [albums, query, genre]);

  const paging = usePagination(filtered, page, PAGE_SIZE);

  return (
    <section>
      <h1 className="h1">Albums</h1>
      <p className="muted lead">Every project is an album. Open one to read the liner notes, or hit play to hear it.</p>
      <div className="filters">
        <input className="input" value={query} onChange={(e) => onState({ query: e.target.value, page: 1 })} placeholder="Search albums" aria-label="Search albums" />
        <div className="chips" role="group" aria-label="Genre">
          {["All", ...genres].map((g) => (
            <button key={g} className={`chip ${genre === g ? "is-active" : ""}`} onClick={() => onState({ genre: g, page: 1 })}>{g}</button>
          ))}
        </div>
      </div>
      {paging.slice.length ? (
        <div className="grid" key={`${paging.current}-${genre}-${query}`}>
          {paging.slice.map((a) => (
            <AlbumCard key={a.id} album={a} playing={player.playing && player.albumId === a.id} onOpen={onOpen} onPlay={(id) => (player.playing && player.albumId === id ? player.toggle() : player.play(id))} />
          ))}
        </div>
      ) : (
        <p className="empty">No album matches that search. Clear it or pick another genre.</p>
      )}
      <div className="foot">
        <span className="muted">Showing {paging.from}–{paging.to} of {filtered.length} albums</span>
        <Pagination current={paging.current} totalPages={paging.totalPages} onPage={(p) => onState({ page: p })} />
      </div>
    </section>
  );
}
