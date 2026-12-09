import { useState } from "react";
import Cover from "./Cover.jsx";
import IconButton from "./IconButton.jsx";
import ProgressBar from "./ProgressBar.jsx";

export default function PlayerBar({ player, onOpenAlbum }) {
  const { album, track, playing, t, idx } = player;
  const [saved, setSaved] = useState(false);
  return (
    <footer className="bar">
      <div className="bar__now">
        {album ? (
          <>
            <button className="bar__cover" onClick={() => onOpenAlbum(album.id)} aria-label={`Open ${album.title}`}><Cover album={album} /></button>
            <div className="bar__text">
              <b>{track.title}</b>
              <button className="link" onClick={() => onOpenAlbum(album.id)}>{album.title}</button>
            </div>
            <IconButton icon="heart" label={saved ? "Remove from shortlist" : "Save to shortlist"} active={saved} onClick={() => setSaved(!saved)} />
          </>
        ) : (
          <p className="muted">Pick an album to start the show.</p>
        )}
      </div>
      <div className="bar__center">
        <div className="bar__controls">
          <IconButton icon="prev" label="Previous" onClick={player.prev} disabled={!album} />
          <IconButton variant="big" icon={playing ? "pause" : "play"} label={playing ? "Pause" : "Play"} onClick={player.toggle} disabled={!album} />
          <IconButton icon="next" label="Next" onClick={player.next} disabled={!album || idx === album.tracks.length - 1} />
        </div>
        <ProgressBar t={t} duration={track?.duration} disabled={!album} onSeek={player.seek} />
      </div>
      <div className="bar__right muted">{album ? `Track ${idx + 1} of ${album.tracks.length}` : ""}</div>
    </footer>
  );
}
