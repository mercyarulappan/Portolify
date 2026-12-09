import { useCallback, useEffect, useState } from "react";

const TICK = 0.25;

// A pretend player: time advances while "playing", tracks and albums chain together.
export default function usePlayer(albums) {
  const [s, setS] = useState({ albumId: null, idx: 0, playing: false, t: 0 });
  const album = albums.find((a) => a.id === s.albumId) || null;
  const track = album ? album.tracks[s.idx] : null;

  useEffect(() => {
    if (!s.playing) return undefined;
    const id = setInterval(() => {
      setS((p) => {
        const a = albums.find((x) => x.id === p.albumId);
        const tr = a.tracks[p.idx];
        const t = p.t + TICK;
        if (t < tr.duration) return { ...p, t };
        if (p.idx < a.tracks.length - 1) return { ...p, idx: p.idx + 1, t: 0 };
        return { ...p, playing: false, t: tr.duration };
      });
    }, TICK * 1000);
    return () => clearInterval(id);
  }, [s.playing, albums]);

  const play = useCallback((albumId, idx = 0) => setS({ albumId, idx, playing: true, t: 0 }), []);
  const toggle = useCallback(() => setS((p) => (p.albumId ? { ...p, playing: !p.playing, t: p.t >= albums.find((a) => a.id === p.albumId).tracks[p.idx].duration ? 0 : p.t } : p)), [albums]);
  const next = useCallback(() => setS((p) => {
    if (!p.albumId) return p;
    const a = albums.find((x) => x.id === p.albumId);
    return p.idx < a.tracks.length - 1 ? { ...p, idx: p.idx + 1, t: 0, playing: true } : p;
  }), [albums]);
  const prev = useCallback(() => setS((p) => (p.t > 3 || p.idx === 0 ? { ...p, t: 0 } : { ...p, idx: p.idx - 1, t: 0 })), []);
  const seek = useCallback((t) => setS((p) => ({ ...p, t })), []);

  return { ...s, album, track, play, toggle, next, prev, seek };
}
