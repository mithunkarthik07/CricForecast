export function SeamDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`seam-divider ${className}`} aria-hidden="true">
      <span className="seam-divider-line" />
      <svg width="28" height="14" viewBox="0 0 28 14" fill="none">
        <path
          d="M2 7H26"
          stroke="#243044"
          strokeWidth="1"
        />
        <path
          d="M8 3.5L11 10.5M14 3.5L17 10.5M20 3.5L23 10.5"
          stroke="#00D4AA"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </svg>
      <span className="seam-divider-line" />
    </div>
  );
}

export function PitchGroundLines() {
  return (
    <svg
      className="pitch-ground-watermark"
      viewBox="0 0 360 180"
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="180" cy="90" rx="164" ry="76" stroke="#243044" strokeWidth="1.2" strokeDasharray="5 5" />
      <rect x="116" y="72" width="128" height="36" rx="4" stroke="#243044" strokeWidth="1.2" />
      <line x1="132" y1="68" x2="132" y2="112" stroke="#00D4AA" strokeOpacity="0.35" strokeWidth="1.2" />
      <line x1="228" y1="68" x2="228" y2="112" stroke="#00D4AA" strokeOpacity="0.35" strokeWidth="1.2" />
      <circle cx="132" cy="90" r="2.5" fill="#C5FF35" fillOpacity="0.55" />
      <circle cx="228" cy="90" r="2.5" fill="#C5FF35" fillOpacity="0.55" />
    </svg>
  );
}
