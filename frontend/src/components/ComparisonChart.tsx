import { useState } from "react";

export interface HorizontalBarItem {
  label: string;
  value: number;
  unit?: string;
  color?: string;
  selected?: boolean;
  subtitle?: string;
}

interface HorizontalComparisonChartProps {
  items: HorizontalBarItem[];
  title: string;
  maxValue?: number;
  lowerIsBetter?: boolean;
}

export function HorizontalComparisonChart({
  items,
  title,
  maxValue,
  lowerIsBetter = true,
}: HorizontalComparisonChartProps) {
  const computedMax = maxValue ?? Math.max(...items.map((item) => item.value), 1);

  return (
    <div className="light-comp-chart" role="region" aria-label={title}>
      {items.map((item) => {
        const pct = Math.max(4, Math.min(100, (item.value / computedMax) * 100));
        return (
          <div
            key={item.label}
            className={`light-comp-row ${item.selected ? "is-selected" : ""}`}
          >
            <div className="light-comp-meta">
              <span className="light-comp-label">{item.label}</span>
              {item.subtitle && <span className="light-comp-sub">{item.subtitle}</span>}
            </div>
            <div className="light-track" aria-hidden="true">
              <div
                className="light-fill"
                style={{
                  width: `${pct}%`,
                  backgroundColor: item.selected ? "#FF6500" : item.color || "#303030",
                }}
              />
            </div>
            <strong className="light-comp-val tabular-nums">
              {item.value.toFixed(2)} {item.unit ?? "MAE"}
            </strong>
          </div>
        );
      })}
      {lowerIsBetter && (
        <p className="text-muted-dark comp-caption">
          Lower MAE means smaller average absolute difference from the actual final score.
        </p>
      )}
    </div>
  );
}

export interface OverCurveSeries {
  label: string;
  color: string;
  dashed?: boolean;
  values: Record<string, number>;
}

interface OverCurveChartProps {
  series: OverCurveSeries[];
  highlightOvers?: number[];
  ariaLabel: string;
}

export function OverCurveChart({
  series,
  highlightOvers = [6, 10, 15, 19],
  ariaLabel,
}: OverCurveChartProps) {
  const [hoveredOver, setHoveredOver] = useState<number | null>(null);
  const overs = Array.from({ length: 19 }, (_, idx) => idx + 1);
  const allVals = series.flatMap((s) =>
    overs.map((ov) => s.values[String(ov)]).filter((v): v is number => Number.isFinite(v))
  );
  const minY = 0;
  const maxY = Math.max(25, Math.ceil((Math.max(...allVals, 30) + 3) / 5) * 5);

  const width = 880;
  const height = 280;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xForOver = (ov: number) => padLeft + ((ov - 1) / 18) * plotW;
  const yForVal = (val: number) => padTop + (1 - (val - minY) / (maxY - minY)) * plotH;
  const yTicks = [0, Math.round(maxY * 0.33), Math.round(maxY * 0.66), maxY];

  const xPpEnd = xForOver(6);
  const xMidEnd = xForOver(15);
  const xDeathEnd = xForOver(19);

  return (
    <div className="over-curve-wrap">
      <div className="prog-chart-legend">
        {series.map((s) => (
          <span key={s.label}>
            <i
              className="legend-swatch-line"
              style={{
                borderTop: `2.5px ${s.dashed ? "dashed" : "solid"} ${s.color}`,
              }}
            />
            {s.label}
          </span>
        ))}
      </div>

      <div className="svg-container">
        <svg viewBox={`0 0 ${width} ${height}`} className="prog-svg-white" role="img" aria-label={ariaLabel}>
          <rect x={padLeft} y={padTop} width={xPpEnd - padLeft} height={plotH} fill="rgba(10,10,10,0.03)" />
          <rect x={xMidEnd} y={padTop} width={xDeathEnd - xMidEnd} height={plotH} fill="rgba(255,101,0,0.05)" />

          <text x={(padLeft + xPpEnd) / 2} y={padTop - 9} textAnchor="middle" className="phase-lbl-light">
            POWERPLAY (1–6)
          </text>
          <text x={(xPpEnd + xMidEnd) / 2} y={padTop - 9} textAnchor="middle" className="phase-lbl-light">
            MIDDLE (7–15)
          </text>
          <text x={(xMidEnd + xDeathEnd) / 2} y={padTop - 9} textAnchor="middle" className="phase-lbl-light">
            DEATH (16–19)
          </text>

          {yTicks.map((t) => {
            const y = yForVal(t);
            return (
              <g key={t}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} className="chart-grid-light" />
                <text x={padLeft - 10} y={y + 4} textAnchor="end" className="chart-axis-light">
                  {t}
                </text>
              </g>
            );
          })}

          {highlightOvers.map((ov) => (
            <line
              key={`hl-${ov}`}
              x1={xForOver(ov)}
              y1={padTop}
              x2={xForOver(ov)}
              y2={height - padBottom}
              stroke="#E2E2E2"
              strokeDasharray="4 4"
            />
          ))}

          {[1, 6, 10, 15, 19].map((ov) => (
            <text
              key={`lbl-${ov}`}
              x={xForOver(ov)}
              y={height - 12}
              textAnchor="middle"
              className={`chart-axis-light ${highlightOvers.includes(ov) ? "is-hl" : ""}`}
            >
              Ov {ov}
            </text>
          ))}

          {series.map((s) => {
            const pts = overs
              .map((ov) => {
                const v = s.values[String(ov)];
                if (!Number.isFinite(v)) return null;
                return `${xForOver(ov).toFixed(1)},${yForVal(v).toFixed(1)}`;
              })
              .filter(Boolean);
            const pathD = pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt}`).join(" ");
            return (
              <g key={s.label}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.dashed ? 2 : 2.8}
                  strokeDasharray={s.dashed ? "6 5" : undefined}
                />
                {overs.map((ov) => {
                  const v = s.values[String(ov)];
                  if (!Number.isFinite(v)) return null;
                  const hi = highlightOvers.includes(ov) || hoveredOver === ov;
                  return (
                    <circle
                      key={`${s.label}-${ov}`}
                      cx={xForOver(ov)}
                      cy={yForVal(v)}
                      r={hi ? 4.5 : 2.5}
                      fill={s.color}
                      stroke="#FFFFFF"
                      strokeWidth={1.3}
                    />
                  );
                })}
              </g>
            );
          })}

          {hoveredOver !== null && (
            <line
              x1={xForOver(hoveredOver)}
              y1={padTop}
              x2={xForOver(hoveredOver)}
              y2={height - padBottom}
              stroke="#111111"
              strokeOpacity={0.28}
              strokeDasharray="3 3"
            />
          )}

          {overs.map((ov) => (
            <rect
              key={`hit-${ov}`}
              x={xForOver(ov) - plotW / 38}
              y={padTop}
              width={plotW / 19}
              height={plotH}
              fill="transparent"
              tabIndex={0}
              aria-label={`Over ${ov} MAE breakdown`}
              onMouseEnter={() => setHoveredOver(ov)}
              onMouseLeave={() => setHoveredOver(null)}
              onFocus={() => setHoveredOver(ov)}
              onBlur={() => setHoveredOver(null)}
            />
          ))}
        </svg>

        {hoveredOver !== null && (
          <div className="prog-tooltip-strip tabular-nums" role="status">
            <strong>Over {hoveredOver}</strong>
            {series.map((s) => {
              const val = s.values[String(hoveredOver)];
              return Number.isFinite(val) ? (
                <span key={s.label} style={{ color: s.color === "#FF6500" ? "#E85A00" : "#303030" }}>
                  {s.label}: {val.toFixed(2)} runs
                </span>
              ) : null;
            })}
          </div>
        )}
      </div>
    </div>
  );
}
