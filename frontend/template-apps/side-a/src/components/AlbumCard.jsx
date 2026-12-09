import Cover from "./Cover.jsx";
import IconButton from "./IconButton.jsx";

export default function AlbumCard({ album, playing, onOpen, onPlay }) {
  return (
    <article className="acard">
      <div className="acard__art">
        <button className="acard__open" onClick={() => onOpen(album.id)} aria-label={`Open ${album.title}`}><Cover album={album} /></button>
        <IconButton className="acard__play" variant="big" icon={playing ? "pause" : "play"} label={`Play ${album.title}`} onClick={() => onPlay(album.id)} />
      </div>
      <button className="acard__title" onClick={() => onOpen(album.id)}>{album.title}</button>
      <p className="muted">{album.year} · {album.tags.join(", ")}</p>
    </article>
  );
}
