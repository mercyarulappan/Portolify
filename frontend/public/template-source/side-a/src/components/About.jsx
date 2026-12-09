import IconButton from "./IconButton.jsx";
import { artist, discography } from "../data/portfolio.js";

export default function About() {
  return (
    <section className="detail">
      <h1 className="h1">Liner notes</h1>
      <p className="lead">{artist.bio}</p>
      <h2 className="h2">Discography</h2>
      <ol className="disc">
        {discography.map((d) => (
          <li key={d.title}>
            <span className="muted">{d.year}</span>
            <div><b>{d.title}</b>, {d.label}<p className="muted">{d.note}</p></div>
          </li>
        ))}
      </ol>
      <h2 className="h2">Book a session</h2>
      <p className="muted">{artist.name} · {artist.role} · {artist.location}</p>
      <div className="row">
        <a className="ib ib--big-text" href={`mailto:${artist.email}`}>Email me</a>
        {artist.links.map(([label, href]) => <a key={label} className="ib ib--ghost" href={href} target="_blank" rel="noreferrer">{label}</a>)}
      </div>
    </section>
  );
}
