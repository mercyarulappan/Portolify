import { useState } from "react";
import usePagination from "../hooks/usePagination.js";
import Equalizer from "./Equalizer.jsx";
import Pagination from "./Pagination.jsx";
import { playlists } from "../data/portfolio.js";

const PAGE_SIZE = 4;

export default function Playlists() {
  const [id, setId] = useState(playlists[0].id);
  const [page, setPage] = useState(1);
  const list = playlists.find((p) => p.id === id);
  const paging = usePagination(list.skills, page, PAGE_SIZE);

  return (
    <section style={{ "--h": list.hue }} className="detail">
      <h1 className="h1">Playlists</h1>
      <p className="muted lead">Skills grouped like playlists. The equalizer shows how strong each one is.</p>
      <div className="chips" role="tablist">
        {playlists.map((p) => (
          <button key={p.id} role="tab" aria-selected={p.id === id} className={`chip ${p.id === id ? "is-active" : ""}`} onClick={() => { setId(p.id); setPage(1); }}>{p.name}</button>
        ))}
      </div>
      <div className="eqwall">
        <Equalizer levels={list.skills.map((s) => s.level)} />
        <p className="muted">{list.blurb}</p>
      </div>
      <table className="skills">
        <thead><tr><th>#</th><th>Skill</th><th>Level</th><th>Years</th></tr></thead>
        <tbody>
          {paging.slice.map((s, i) => (
            <tr key={s.name}>
              <td className="muted">{paging.from + i}</td>
              <td>{s.name}</td>
              <td><div className="meter"><i style={{ width: `${s.level}%` }} /></div></td>
              <td className="muted">{s.years} yrs</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="foot">
        <span className="muted">{paging.from}–{paging.to} of {list.skills.length} skills</span>
        <Pagination current={paging.current} totalPages={paging.totalPages} onPage={setPage} />
      </div>
    </section>
  );
}
