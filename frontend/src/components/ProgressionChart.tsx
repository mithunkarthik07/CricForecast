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
      <div className="prog-empty-white" role="status" data-testid="timeline-empty">
        <LineChart size={20} aria-hidden="true" />
        <p>
          No overs logged in this session yet. Submit a prediction to plot the opening point, then
          update <strong>Overs Completed</strong> and <strong>Current Score</strong> to trace the
          trajectory.
        </p>
      </div>
    );
  }

  const width = 920;
  const height = 280;
  const padLeft = 52;
  const padRight = 28;
  const padTop = 24;
  const padBottom = 40;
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
    hoveredOver !== null
      ? points.find((p) => p.overs_completed === hoveredOver)
      : points[points.length - 1];

  return (
    <div className="prog-chart-wrap">
      <div className="prog-chart-legend" aria-label="Chart legend">
        <span>
          <i className="dot-solid-orange" aria-hidden="true" />
          CricForecast ML (solid)
        </span>
        <span>
          <i className="dot-dashed-charcoal" aria-hidden="true" />
          Run-rate projection (dashed)
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="prog-svg-white"
        role="img"
        aria-label={`Forecast progression across ${points.length} recorded over(s)`}
        data-testid="progression-chart"
      >
        {yTicks.map((tick) => {
          const y = yForScore(tick);
          return (
            <g key={tick}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} className="chart-grid-light" />
              <text x={padLeft - 10} y={y + 4} textAnchor="end" className="chart-axis-light">
                {Math.round(tick)}
              </text>
            </g>
          );
        })}

        {[1, 5, 10, 15, 19].map((ov) => (
          <text
            key={ov}
            x={xForOver(ov)}
            y={height - 12}
            textAnchor="middle"
            className="chart-axis-light"
          >
            Ov {ov}
          </text>
        ))}

        {points.length === 1 &&
          (() => {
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
                  stroke="#FF6500"
                  strokeOpacity={0.45}
                  strokeDasharray="4 4"
                />
                <line
                  x1={cx}
                  y1={cyMl}
                  x2={cx}
                  y2={height - padBottom}
                  stroke="#FF6500"
                  strokeOpacity={0.35}
                  strokeDasharray="4 4"
                />
                <line
                  x1={padLeft}
                  y1={cyRr}
                  x2={cx}
                  y2={cyRr}
                  stroke="#303030"
                  strokeOpacity={0.35}
                  strokeDasharray="4 4"
                />
              </g>
            );
          })()}

        {points.length > 1 && (
          <path
            d={rrPath}
            fill="none"
            stroke="#303030"
            strokeWidth={2}
            strokeDasharray="6 5"
          />
        )}
        {points.length > 1 && (
          <path
            d={mlPath}
            fill="none"
            stroke="#FF6500"
            strokeWidth={2.8}
            className="animated-curve-path"
          />
        )}

        {points.map((p) => {
          const cx = xForOver(p.overs_completed);
          const cyMl = yForScore(p.predicted_final_score);
          const cyRr = yForScore(p.run_rate_projection);
          const focused = hoveredOver === p.overs_completed;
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
                fill="#303030"
              />
              <circle
                cx={cx}
                cy={cyMl}
                r={focused ? 7 : 5}
                fill="#FF6500"
                stroke="#FFFFFF"
                strokeWidth={1.8}
              />
              {points.length === 1 && (
                <>
                  <text
                    x={cx + 10}
                    y={cyMl + 4}
                    className="chart-axis-light"
                    style={{ fill: "#E85A00", fontWeight: 700 }}
                  >
                    CF {Math.round(p.predicted_final_score)}
                  </text>
                  <text
                    x={cx + 10}
                    y={cyRr + 4}
                    className="chart-axis-light"
                    style={{ fill: "#303030", fontWeight: 600 }}
                  >
                    RR {Math.round(p.run_rate_projection)}
                  </text>
                </>
              )}
              <title>{`Over ${p.overs_completed}: CricForecast ${Math.round(p.predicted_final_score)} vs Run-Rate ${Math.round(p.run_rate_projection)}`}</title>
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div className="prog-tooltip-strip tabular-nums">
          <strong>
            Over {activePoint.overs_completed} ({activePoint.current_score}/{activePoint.wickets_lost})
          </strong>
          <span className="text-orange">
            CricForecast: {Math.round(activePoint.predicted_final_score)}
          </span>
          <span>Run-rate: {Math.round(activePoint.run_rate_projection)}</span>
          {points.length === 1 && (
            <span className="text-muted-dark">· Log another over to connect the curve</span>
          )}
        </div>
      )}
    </div>
  );
}
