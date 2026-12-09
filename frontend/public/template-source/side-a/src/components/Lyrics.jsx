import { useEffect, useRef } from "react";

// Karaoke-style text. Click a line to jump to it.
export default function Lyrics({ album, player }) {
  const loaded = player.albumId === album.id;
  const idx = loaded ? player.idx : 0;
  const track = album.tracks[idx];
  const per = track.duration / track.lines.length;
  const active = loaded ? Math.min(track.lines.length - 1, Math.floor(player.t / per)) : -1;
  const box = useRef(null);
  const line = useRef(null);

  useEffect(() => {
    if (!box.current || !line.current) return;
    box.current.scrollTo({ top: line.current.offsetTop - box.current.clientHeight / 2 + 20, behavior: "smooth" });
  }, [active, idx]);

  return (
    <div className="lyrics" ref={box} aria-live="off">
      <p className="muted">{track.title}</p>
      {track.lines.map((l, i) => (
        <button
          key={i}
          ref={i === active ? line : null}
          className={`lyrics__line ${i === active ? "is-now" : i < active ? "is-past" : ""}`}
          onClick={() => { if (!loaded || player.idx !== idx) player.play(album.id, idx); player.seek(i * per); }}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
