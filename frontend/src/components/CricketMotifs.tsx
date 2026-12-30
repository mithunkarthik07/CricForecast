export function SeamDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`seam-divider ${className}`} aria-hidden="true">
      <span className="seam-divider-line" />
      <svg
        width="36"
        height="14"
        viewBox="0 0 36 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="seam-divider-stitch"
      >
        <path
          d="M4 10L9 4M13 10L18 4M22 10L27 4M31 10L34 6"
          stroke="#FF6500"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="seam-divider-line" />
    </div>
  );
}

export function PitchGroundLines() {
  return (
    <svg
      viewBox="0 0 280 96"
      width="240"
      height="82"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="pitch-ground-lines"
      aria-hidden="true"
    >
      <ellipse cx="140" cy="48" rx="134" ry="44" stroke="#282828" strokeWidth="1" strokeDasharray="4 4" />
      <rect x="86" y="34" width="108" height="28" rx="4" stroke="#303030" strokeWidth="1" />
      <line x1="98" y1="30" x2="98" y2="66" stroke="#FF6500" strokeOpacity="0.4" strokeWidth="1.2" />
      <line x1="182" y1="30" x2="182" y2="66" stroke="#FF6500" strokeOpacity="0.4" strokeWidth="1.2" />
      <circle cx="94" cy="48" r="2" fill="#FAFAFA" fillOpacity="0.45" />
      <circle cx="186" cy="48" r="2" fill="#FF6500" fillOpacity="0.7" />
    </svg>
  );
}
