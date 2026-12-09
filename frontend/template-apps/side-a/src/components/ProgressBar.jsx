import { mmss } from "../utils/format.js";

// Native range input: keyboard and screen reader friendly.
export default function ProgressBar({ t, duration, disabled, onSeek }) {
  const pct = duration ? (t / duration) * 100 : 0;
  return (
    <div className="prog">
      <span className="prog__time">{mmss(t)}</span>
      <input type="range" min="0" max={duration || 1} step="0.25" value={Math.min(t, duration || 1)} disabled={disabled} onChange={(e) => onSeek(Number(e.target.value))} style={{ "--pct": `${pct}%` }} aria-label="Seek" />
      <span className="prog__time">{mmss(duration || 0)}</span>
    </div>
  );
}
