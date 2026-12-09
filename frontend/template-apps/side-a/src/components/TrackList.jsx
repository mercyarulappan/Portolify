import Equalizer from "./Equalizer.jsx";
import { mmss } from "../utils/format.js";

export default function TrackList({ album, player }) {
  return (
    <ol className="tracks">
      {album.tracks.map((tr, i) => {
        const current = player.albumId === album.id && player.idx === i;
        return (
          <li key={tr.id}>
            <button className={`track ${current ? "is-current" : ""}`} onClick={() => (current ? player.toggle() : player.play(album.id, i))} aria-label={`Play ${tr.title}`}>
              <span className="track__n">{current ? <Equalizer active={player.playing} /> : i + 1}</span>
              <span className="track__title">{tr.title}</span>
              <span className="muted">{mmss(tr.duration)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
