import { useState, useCallback } from 'react';
import { ChartCanvas } from './components/ChartCanvas';
import { ControlPanel } from './components/ControlPanel';
import { useTflArrivals, getCurrentAngle } from './hooks/useTflArrivals';
import { useAudioClick } from './hooks/useAudioClick';
import type { ArrivalMark, Direction, LineId, StationResult, TflArrival } from './types';

const ROTATION_PERIOD = 60 * 60 * 1000; // 60 minutes

function App() {
  const [stationId, setStationId] = useState<string | null>(null);
  const [direction, setDirection] = useState<Direction>('all');
  const [lineId, setLineId] = useState<LineId | null>(null);
  const [marks, setMarks] = useState<ArrivalMark[]>([]);
  const playClick = useAudioClick();

  const handleArrival = useCallback((arrivals: TflArrival[]) => {
    const angle = getCurrentAngle();
    const now = Date.now();
    const newMarks = arrivals.map(a => ({
      angle,
      timestamp: now,
      lineName: a.lineId,
      vehicleId: a.vehicleId,
    }));
    setMarks(prev => {
      // Prune marks older than 24h
      const cutoff = now - ROTATION_PERIOD;
      const pruned = prev.filter(m => m.timestamp > cutoff);
      return [...pruned, ...newMarks];
    });
    arrivals.forEach(() => playClick());
  }, [playClick]);

  const { error, loading, pendingCount, nextArrivalSecs } = useTflArrivals(stationId, direction, lineId, handleArrival);

  const handleStationSelect = (station: StationResult) => {
    setStationId(station.id);
    setMarks([]);
  };

  return (
    <div className="app">
      <header>
        <p className="heading-overline">London Underground</p>
        <div className="deco-rule"><div className="deco-diamond" /></div>
        <h1>Headway Recorder</h1>
        <p className="subtitle">55 Broadway · Mechanical Graph Recorder</p>
        <div className="deco-rule"><div className="deco-diamond" /></div>
        <p className="heading-underline">Digital Facsimile</p>
      </header>

      <div className="control-panel-wrapper">
        <ControlPanel
          onStationSelect={handleStationSelect}
          direction={direction}
          onDirectionChange={setDirection}
          lineId={lineId}
          onLineChange={setLineId}
        />
      </div>

      {error && <div className="error">{error}</div>}

      <div className="status-bar">
        {loading && <span className="status">Fetching...</span>}
        {stationId && lineId && !error && pendingCount > 0 && (
          <span className="status">
            {pendingCount} train{pendingCount !== 1 ? 's' : ''} approaching
            {nextArrivalSecs !== null && ` · next in ${Math.ceil(nextArrivalSecs)}s`}
          </span>
        )}
        {stationId && lineId && !error && pendingCount === 0 && !loading && (
          <span className="status">No trains approaching</span>
        )}
        {stationId && !lineId && (
          <span className="status">Select a line to begin recording</span>
        )}
      </div>

      <div className="chart-container">
        <ChartCanvas marks={marks} />
      </div>

      <footer>
        <span>{marks.length} arrival{marks.length !== 1 ? 's' : ''} recorded</span>
      </footer>
    </div>
  );
}

export default App;
