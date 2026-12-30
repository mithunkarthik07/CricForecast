import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { UNKNOWN_BATTER_LABEL } from "../data/mockData";
import { formatPlayerOptionLabel, matchesPlayerQuery } from "../data/players";

interface BatterSelectorProps {
  id: string;
  label: string;
  searchLabel: string;
  value: string;
  players: string[];
  onChange: (value: string) => void;
  error?: string;
}

export function BatterSelector({
  id,
  label,
  searchLabel,
  value,
  players,
  onChange,
  error,
}: BatterSelectorProps) {
  const [query, setQuery] = useState("");

  const { filtered, matchCount } = useMemo(() => {
    const trimmed = query.trim();
    const matched = trimmed ? players.filter((p) => matchesPlayerQuery(p, trimmed)) : players;
    const base = trimmed && matched.length === 0 ? players : matched;
    const ordered =
      value && value !== UNKNOWN_BATTER_LABEL && !base.includes(value) ? [value, ...base] : base;
    return { filtered: ordered, matchCount: matched.length };
  }, [players, query, value]);

  return (
    <div className="batter-cell-control">
      <div className="batter-search-light">
        <Search size={12} className="search-ico-light" aria-hidden="true" />
        <input
          type="search"
          aria-label={searchLabel}
          placeholder="Search batter..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="search-clr-light"
            aria-label={`Clear ${label} search`}
            onClick={() => setQuery("")}
          >
            <X size={12} aria-hidden="true" />
          </button>
        )}
      </div>

      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value={UNKNOWN_BATTER_LABEL}>Unknown (Incoming / New Batter)</option>
        {filtered.map((p) => (
          <option key={p} value={p}>
            {formatPlayerOptionLabel(p)}
          </option>
        ))}
      </select>

      {query.trim() && (
        <span className="batter-match-hint">
          {matchCount > 0
            ? `${matchCount} matching player${matchCount === 1 ? "" : "s"}`
            : `No match — showing all`}
        </span>
      )}
      {error && <span className="field-error-light">{error}</span>}
    </div>
  );
}
