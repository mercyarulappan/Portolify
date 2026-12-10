// Original iridescent ribbon artwork (pure SVG), used as the hero visual.
export default function Ribbon() {
  return (
    <svg
      className="ribbon"
      viewBox="0 0 500 700"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="35%" stopColor="#6366f1" />
          <stop offset="70%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="g2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="45%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>

      <g filter="url(#soft)" fill="none" strokeLinecap="round">
        <path
          className="ribbon-path r1"
          d="M520 40 C 300 20, 120 120, 260 230 S 520 330, 380 450 S 80 520, 200 660"
          stroke="url(#g1)"
          strokeWidth="70"
          opacity="0.9"
        />
        <path
          className="ribbon-path r2"
          d="M540 120 C 340 110, 200 190, 300 280 S 500 380, 360 500 S 140 560, 240 700"
          stroke="url(#g2)"
          strokeWidth="38"
          opacity="0.75"
        />
        <path
          className="ribbon-path r3"
          d="M520 40 C 300 20, 120 120, 260 230 S 520 330, 380 450 S 80 520, 200 660"
          stroke="#0b0d12"
          strokeWidth="14"
          opacity="0.35"
        />
      </g>
    </svg>
  );
}
