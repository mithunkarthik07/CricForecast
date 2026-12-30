interface CricLogoProps {
  size?: number;
  className?: string;
}

export function CricLogo({ size = 34, className = "" }: CricLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="1" width="38" height="38" rx="11" fill="#111A28" stroke="#243044" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="13" stroke="#F8FAFC" strokeOpacity="0.22" strokeWidth="1.5" />
      {/* Cricket seam arc */}
      <path
        d="M13 29.5C18.2 24.5 18.2 15.5 13 10.5"
        stroke="#00D4AA"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="2.5 2.8"
      />
      {/* Upward forecast curve */}
      <path
        d="M10.5 26L17 20.2L22 23L29.5 13"
        stroke="#C5FF35"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="29.5" cy="13" r="2.3" fill="#C5FF35" />
    </svg>
  );
}
