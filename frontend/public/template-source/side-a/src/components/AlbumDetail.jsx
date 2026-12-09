import Cover from "./Cover.jsx";
import IconButton from "./IconButton.jsx";
import TrackList from "./TrackList.jsx";
import Lyrics from "./Lyrics.jsx";

export default function AlbumDetail({ album, albums, player, onOpen, onBack }) {
  const i = albums.findIndex((a) => a.id === album.id);
  const prev = albums[i - 1], next = albums[i + 1];
  const here = player.albumId === album.id;
  const spinning = here && player.playing;
  return (
    <section style={{ "--h": album.hue }} className="detail">
      <button className="link" onClick={onBack}>← All albums</button>
      <header className="detail__head">
        <div className="sleeve">
          <div className={`record ${spinning ? "is-spinning" : ""}`} aria-hidden="true" />
          <Cover album={album} />
        </div>
        <div>
          <p className="muted">Album · {album.year}</p>
          <h1 className="h1">{album.title}</h1>
          <p className="lead">{album.blurb}</p>
          <p className="chips">{album.tags.map((t) => <span key={t} className="chip">{t}</span>)}</p>
          <div className="row">
            <IconButton variant="big" icon={spinning ? "pause" : "play"} label={spinning ? "Pause" : "Play album"} onClick={() => (here ? player.toggle() : player.play(album.id))} />
            {album.link !== "#" && <a className="ib ib--ghost" href={album.link} target="_blank" rel="noreferrer">Visit project</a>}
          </div>
        </div>
      </header>
      <div className="detail__cols">
        <TrackList album={album} player={player} />
        <Lyrics album={album} player={player} />
      </div>
      <div className="foot">
        <IconButton variant="ghost" disabled={!prev} onClick={() => onOpen(prev.id)}>← {prev ? prev.title : "Start"}</IconButton>
        <IconButton variant="ghost" disabled={!next} onClick={() => onOpen(next.id)}>{next ? next.title : "End"} →</IconButton>
      </div>
    </section>
  );
}
