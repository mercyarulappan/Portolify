// Small animated bars. Pass `levels` (0–100) for a tall equalizer where each bar is a skill.
export default function Equalizer({ active = true, levels }) {
  const bars = levels || [60, 100, 45, 80];
  return (
    <span className={`eq ${levels ? "eq--wall" : ""} ${active ? "is-active" : ""}`} aria-hidden="true">
      {bars.map((h, i) => (
        <i key={i} style={{ "--h": `${h}%`, animationDelay: `${(i % 5) * 0.12}s` }} />
      ))}
    </span>
  );
}
