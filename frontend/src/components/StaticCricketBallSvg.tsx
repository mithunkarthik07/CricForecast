export function StaticCricketBallSvg() {
  return (
    <div className="ball-fallback-wrap" aria-hidden="true">
      <svg viewBox="0 0 320 320" className="ball-fallback-svg">
        <defs>
          <radialGradient id="ballGlow" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#E2E8F0" />
            <stop offset="82%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#334155" />
          </radialGradient>
          <radialGradient id="rimTeal" cx="50%" cy="50%" r="50%">
            <stop offset="70%" stopColor="rgba(0, 212, 170, 0)" />
            <stop offset="100%" stopColor="rgba(0, 212, 170, 0.25)" />
          </radialGradient>
        </defs>
        <ellipse cx="160" cy="292" rx="92" ry="16" fill="rgba(0, 0, 0, 0.55)" />
        <circle cx="160" cy="152" r="118" fill="url(#ballGlow)" />
        <circle cx="160" cy="152" r="118" fill="url(#rimTeal)" />
        <path
          d="M66 95 C135 130, 185 174, 254 209"
          stroke="#0F172A"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          opacity="0.25"
        />
        <path
          d="M68 92 C135 127, 185 171, 252 206"
          stroke="#00D4AA"
          strokeWidth="3.2"
          strokeDasharray="6 6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M64 100 C131 135, 181 179, 248 214"
          stroke="#1E293B"
          strokeWidth="3"
          strokeDasharray="6 6"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
}
