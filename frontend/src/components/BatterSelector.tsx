import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { UNKNOWN_BATTER_LABEL } from "../data/mockData";
import { formatPlayerOptionLabel, getPlayerFullName, matchesPlayerQuery } from "../data/players";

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
    const matched = trimmed
      ? players.filter((p) => matchesPlayerQuery(p, trimmed))
      : players;
    const base = trimmed && matched.length === 0 ? players : matched;
    const ordered =
      value && value !== UNKNOWN_BATTER_LABEL && !base.includes(value)
        ? [value, ...base]
        : base;

    return {
      filtered: ordered,
      matchCount: matched.length,
    };
  }, [players, query, value]);

  const selectedFullName =
    value === UNKNOWN_BATTER_LABEL ? "Incoming / New Batter" : getPlayerFullName(value);

  return (
    <div className="field batter-selector-field">
      <div className="batter-label-row">
        <label htmlFor={id}>{label}</label>
        <span className="batter-resolved-name" title={selectedFullName}>
          {selectedFullName}
        </span>
      </div>

      <div className="batter-combo">
        <div className="batter-mini-search">
          <Search size={13} className="search-bar-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label={searchLabel}
            placeholder="Search name or initials (e.g. Kohli, V Kohli)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="search-clear-btn"
              aria-label={`Clear ${label} search`}
              onClick={() => setQuery("")}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value={UNKNOWN_BATTER_LABEL}>Unknown (Incoming / New Batter)</option>
          {filtered.map((p) => (
            <option key={p} value={p}>
              {formatPlayerOptionLabel(p)}
            </option>
          ))}
        </select>
      </div>

      {query.trim() && (
        <span className="filter-status-note">
          {matchCount > 0
            ? `${matchCount} matching player${matchCount === 1 ? "" : "s"}`
            : `No match for "${query.trim()}" — showing all players`}
        </span>
      )}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
