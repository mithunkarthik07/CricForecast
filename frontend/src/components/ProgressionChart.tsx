import { TimelinePoint } from "../types";

interface ProgressionChartProps {
  points: TimelinePoint[];
}

export function ProgressionChart({ points }: ProgressionChartProps) {
  if (points.length === 0) {
    return (
      <div className="empty-state" role="status" data-testid="timeline-empty">
        No over predictions recorded for this match yet. Submit an over above to start plotting the
        in-match forecast progression.
      </div>
    );
  }

  const width = 640;
  const height = 260;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = points.flatMap((p) => [p.predicted_final_score, p.run_rate_projection]);
  const minY = Math.max(0, Math.floor((Math.min(...allValues) - 15) / 10) * 10);
  const maxY = Math.ceil((Math.max(...allValues) + 15) / 10) * 10;
  const ySpan = Math.max(20, maxY - minY);

  const xForOver = (over: number) => padLeft + ((over - 1) / 18) * plotW;
  const yForScore = (score: number) => padTop + (1 - (score - minY) / ySpan) * plotH;

  const mlPath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${xForOver(p.overs_completed).toFixed(1)} ${yForScore(p.predicted_final_score).toFixed(1)}`)
    .join(" ");

  const rrPath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${xForOver(p.overs_completed).toFixed(1)} ${yForScore(p.run_rate_projection).toFixed(1)}`)
    .join(" ");

  const yTicks = [minY, minY + ySpan * 0.5, maxY];

  return (
    <div className="chart-wrap">
      <div className="chart-legend" aria-label="Chart legend">
        <span className="legend-item">
          <span className="legend-swatch legend-ml" aria-hidden="true">●—</span>
          ML Predicted Total (solid)
        </span>
        <span className="legend-item">
          <span className="legend-swatch legend-rr" aria-hidden="true">◆--</span>
          Run-Rate Projection (dashed)
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="progression-svg"
        role="img"
        aria-label={`In-match forecast progression across ${points.length} recorded over(s)`}
        data-testid="progression-chart"
      >
        {yTicks.map((tick) => {
          const y = yForScore(tick);
          return (
            <g key={tick}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} className="chart-grid" />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" className="chart-axis-text">
                {Math.round(tick)}
              </text>
            </g>
          );
        })}

        {[1, 5, 10, 15, 19].map((ov) => (
          <text
            key={ov}
            x={xForOver(ov)}
            y={height - 10}
            textAnchor="middle"
            className="chart-axis-text"
          >
            Ov {ov}
          </text>
        ))}

        {points.length > 1 && <path d={rrPath} className="line-rr" fill="none" />}
        {points.length > 1 && <path d={mlPath} className="line-ml" fill="none" />}

        {points.map((p) => {
          const cx = xForOver(p.overs_completed);
          const cyMl = yForScore(p.predicted_final_score);
          const cyRr = yForScore(p.run_rate_projection);
          return (
            <g key={p.overs_completed} data-testid={`chart-point-${p.overs_completed}`}>
              <polygon
                points={`${cx},${cyRr - 5} ${cx + 5},${cyRr} ${cx},${cyRr + 5} ${cx - 5},${cyRr}`}
                className="marker-rr"
              />
              <circle cx={cx} cy={cyMl} r={5} className="marker-ml" />
              <title>{`Over ${p.overs_completed}: ML ${Math.round(p.predicted_final_score)} vs CRR ${Math.round(p.run_rate_projection)}`}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
