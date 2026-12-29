interface LoadingSkeletonProps {
  lines?: number;
  height?: number;
  label?: string;
}

export function LoadingSkeleton({
  lines = 3,
  height = 20,
  label = "Loading content...",
}: LoadingSkeletonProps) {
  return (
    <div className="skeleton-card" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="skeleton-line"
          style={{
            height: idx === 0 ? `${Math.round(height * 1.4)}px` : `${height}px`,
            width: idx === lines - 1 ? "64%" : "100%",
          }}
        />
      ))}
    </div>
  );
}
