interface CricLogoProps {
  size?: number;
  className?: string;
}

export function CricLogo({ size = 30, className = "" }: CricLogoProps) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.72)}
      viewBox="0 0 36 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Original three-bar orange cricket speed & trajectory mark */}
      <path d="M8.5 2L3.2 24H7.4L12.7 2H8.5Z" fill="#FF6500" />
      <path d="M17.5 2L12.2 24H16.4L21.7 2H17.5Z" fill="#FF6500" />
      <path d="M26.5 2L21.2 24H25.4L30.7 2H26.5Z" fill="#FF8533" />
    </svg>
  );
}
