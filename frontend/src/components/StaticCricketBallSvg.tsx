export function StaticCricketBallSvg() {
  return (
    <div className="ball-fallback-wrap" aria-hidden="true">
      <svg viewBox="0 0 320 320" className="ball-fallback-svg">
        <defs>
          <radialGradient id="ballGlow" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#E5E5E5" />
            <stop offset="82%" stopColor="#A3A3A3" />
            <stop offset="100%" stopColor="#262626" />
          </radialGradient>
          <radialGradient id="rimOrange" cx="78%" cy="76%" r="54%">
            <stop offset="52%" stopColor="rgba(255, 101, 0, 0)" />
            <stop offset="100%" stopColor="rgba(255, 101, 0, 0.42)" />
          </radialGradient>
        </defs>
        <ellipse cx="160" cy="292" rx="92" ry="15" fill="rgba(0, 0, 0, 0.65)" />
        <circle cx="160" cy="152" r="118" fill="url(#ballGlow)" />
        <circle cx="160" cy="152" r="118" fill="url(#rimOrange)" />
        <path
          d="M66 95 C135 130, 185 174, 254 209"
          stroke="#171717"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          opacity="0.22"
        />
        <path
          d="M68 92 C135 127, 185 171, 252 206"
          stroke="#FF6500"
          strokeWidth="3.2"
          strokeDasharray="6 6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M64 100 C131 135, 181 179, 248 214"
          stroke="#262626"
          strokeWidth="3"
          strokeDasharray="6 6"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
}
