import { useState } from "react";
import { LineChart } from "lucide-react";
import { TimelinePoint } from "../types";

interface ProgressionChartProps {
  points: TimelinePoint[];
}

export function ProgressionChart({ points }: ProgressionChartProps) {
  const [hoveredOver, setHoveredOver] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="empty-state-chart" role="status" data-testid="timeline-empty">
        <LineChart size={22} className="empty-chart-icon" aria-hidden="true" />
        <p>
          No over predictions recorded for this match yet. Click <strong>Predict Final Score</strong>{" "}
          to plot your first over, then update <strong>Overs Completed</strong> &amp;{" "}
          <strong>Current Score</strong> for a later over to draw the progression line.
        </p>
      </div>
    );
  }

  const width = 640;
  const height = 264;
  const padLeft = 48;
  const padRight = 22;
  const padTop = 22;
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
    .map(
      (p, idx) =>
        `${idx === 0 ? "M" : "L"} ${xForOver(p.overs_completed).toFixed(1)} ${yForScore(
          p.predicted_final_score
        ).toFixed(1)}`
    )
    .join(" ");

  const rrPath = points
    .map(
      (p, idx) =>
        `${idx === 0 ? "M" : "L"} ${xForOver(p.overs_completed).toFixed(1)} ${yForScore(
          p.run_rate_projection
        ).toFixed(1)}`
    )
    .join(" ");

  const yTicks = [minY, minY + ySpan * 0.5, maxY];
  const activePoint =
    hoveredOver !== null ? points.find((p) => p.overs_completed === hoveredOver) : points[points.length - 1];

  return (
    <div className="chart-wrap">
      <div className="chart-legend" aria-label="Chart legend">
        <span className="legend-item">
          <span className="dot-lime" aria-hidden="true" />
          ML Predicted Total (solid)
        </span>
        <span className="legend-item">
          <span className="dot-lavender" aria-hidden="true" />
          Traditional Projection (dashed)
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

        {points.length === 1 && (() => {
          const only = points[0];
          const cx = xForOver(only.overs_completed);
          const cyMl = yForScore(only.predicted_final_score);
          const cyRr = yForScore(only.run_rate_projection);
          return (
            <g aria-hidden="true">
              <line
                x1={padLeft}
                y1={cyMl}
                x2={cx}
                y2={cyMl}
                stroke="#C5FF35"
                strokeOpacity={0.45}
                strokeDasharray="4 4"
              />
              <line
                x1={cx}
                y1={cyMl}
                x2={cx}
                y2={height - padBottom}
                stroke="#C5FF35"
                strokeOpacity={0.35}
                strokeDasharray="4 4"
              />
              <line
                x1={padLeft}
                y1={cyRr}
                x2={cx}
                y2={cyRr}
                stroke="#A78BFA"
                strokeOpacity={0.4}
                strokeDasharray="4 4"
              />
            </g>
          );
        })()}

        {points.length > 1 && <path d={rrPath} className="line-rr" fill="none" />}
        {points.length > 1 && <path d={mlPath} className="line-ml animated-curve-path" fill="none" />}

        {points.map((p) => {
          const cx = xForOver(p.overs_completed);
          const cyMl = yForScore(p.predicted_final_score);
          const cyRr = yForScore(p.run_rate_projection);
          const isFocused = hoveredOver === p.overs_completed;
          return (
            <g
              key={p.overs_completed}
              data-testid={`chart-point-${p.overs_completed}`}
              tabIndex={0}
              onMouseEnter={() => setHoveredOver(p.overs_completed)}
              onMouseLeave={() => setHoveredOver(null)}
              onFocus={() => setHoveredOver(p.overs_completed)}
              onBlur={() => setHoveredOver(null)}
            >
              <polygon
                points={`${cx},${cyRr - 5} ${cx + 5},${cyRr} ${cx},${cyRr + 5} ${cx - 5},${cyRr}`}
                className="marker-rr"
              />
              <circle cx={cx} cy={cyMl} r={isFocused ? 7 : 5} className="marker-ml" />
              {points.length === 1 && (
                <>
                  <text
                    x={cx + 10}
                    y={cyMl + 4}
                    className="chart-axis-text"
                    style={{ fill: "#C5FF35", fontWeight: 700 }}
                  >
                    ML {Math.round(p.predicted_final_score)}
                  </text>
                  <text
                    x={cx + 10}
                    y={cyRr + 4}
                    className="chart-axis-text"
                    style={{ fill: "#A78BFA", fontWeight: 600 }}
                  >
                    CRR {Math.round(p.run_rate_projection)}
                  </text>
                </>
              )}
              <title>{`Over ${p.overs_completed}: ML ${Math.round(p.predicted_final_score)} vs CRR ${Math.round(p.run_rate_projection)}`}</title>
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div className="chart-hover-bar tabular-nums">
          <strong>
            Over {activePoint.overs_completed} ({activePoint.current_score}/{activePoint.wickets_lost})
          </strong>
          <span className="text-lime">
            ML: {Math.round(activePoint.predicted_final_score)}
          </span>
          <span className="text-lavender">
            CRR: {Math.round(activePoint.run_rate_projection)}
          </span>
          {points.length === 1 && (
            <span className="muted">
              · Predict one more over to connect the trend line
            </span>
          )}
        </div>
      )}
    </div>
  );
}
