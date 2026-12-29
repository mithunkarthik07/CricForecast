import { useId, useState } from "react";
import { Info } from "lucide-react";

interface MetricTooltipProps {
  label: string;
  explanation: string;
}

export function MetricTooltip({ label, explanation }: MetricTooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span
      className="metric-tooltip-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="metric-tooltip-trigger"
        aria-label={`Explain ${label}`}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <Info size={14} aria-hidden="true" />
      </button>
      {open && (
        <span id={tooltipId} role="tooltip" className="metric-tooltip-popover">
          <strong>{label}:</strong> {explanation}
        </span>
      )}
    </span>
  );
}
