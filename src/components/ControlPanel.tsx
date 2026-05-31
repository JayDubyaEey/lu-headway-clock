import { useState, useEffect, useRef } from 'react';
import { searchStations, getStationLines } from '../lib/tflApi';
import { TFL_LINES } from '../types';
import type { StationResult, Direction, LineId } from '../types';

interface Props {
  onStationSelect: (station: StationResult) => void;
  direction: Direction;
  onDirectionChange: (d: Direction) => void;
  lineId: LineId | null;
  onLineChange: (l: LineId) => void;
}

export function ControlPanel({ onStationSelect, direction, onDirectionChange, lineId, onLineChange }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<StationResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [availableLineIds, setAvailableLineIds] = useState<string[] | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.length < 2) return;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await searchStations(query);
        setResults(r);
        setShowDropdown(true);
      } catch { /* ignore */ }
    }, 300);
  }, [query]);

  // Derive which results to show: stale results are hidden when query is short
  // rather than clearing state (avoids synchronous setState in effect body).
  const displayResults = query.length >= 2 ? results : [];

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = async (station: StationResult) => {
    setQuery(station.name);
    setShowDropdown(false);
    setAvailableLineIds(null); // reset while loading
    onStationSelect(station);

    try {
      const ids = await getStationLines(station.id);
      setAvailableLineIds(ids);
      // If the currently selected line isn't served by this station, clear it
      if (lineId && !ids.includes(lineId)) {
        onLineChange(ids[0] as LineId);
      }
    } catch {
      setAvailableLineIds([]); // fallback: show all
    }
  };

  const stationSelected = availableLineIds !== null;
  const visibleLines = stationSelected
    ? TFL_LINES.filter(l => availableLineIds.includes(l.id))
    : [];

  return (
    <div className="control-panel">
      <div className="control-group" ref={containerRef}>
        <label>Station</label>
        <div className="search-container">
          <input
            type="text"
            value={query}
            onChange={e => { setQuery(e.target.value); setShowDropdown(true); }}
            onFocus={() => displayResults.length > 0 && setShowDropdown(true)}
            placeholder="Search station..."
          />
          {showDropdown && displayResults.length > 0 && (
            <ul className="dropdown">
              {displayResults.map(r => (
                <li key={r.id} onClick={() => handleSelect(r)}>
                  {r.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="control-group">
        <label>Line</label>
        <select
          value={lineId || ''}
          onChange={e => onLineChange(e.target.value as LineId)}
          disabled={!stationSelected || visibleLines.length === 0}
        >
          <option value="" disabled>
            {!stationSelected ? 'Select a station first' : visibleLines.length === 0 ? 'No lines found' : 'Select line...'}
          </option>
          {visibleLines.map(l => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
      </div>

      <div className="control-group">
        <label>Direction</label>
        <select
          value={direction}
          onChange={e => onDirectionChange(e.target.value as Direction)}
          disabled={!stationSelected}
        >
          <option value="all">All</option>
          <option value="inbound">Inbound</option>
          <option value="outbound">Outbound</option>
        </select>
      </div>
    </div>
  );
}
