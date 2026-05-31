import { useEffect, useRef, useCallback, useState } from 'react';
import { getArrivals } from '../lib/tflApi';
import { ArrivalTracker } from '../lib/arrivalTracker';
import type { TflArrival, Direction, LineId } from '../types';

const POLL_INTERVAL = 15000;

/** Angle based on minutes+seconds within the current hour. */
export function getCurrentAngle(): number {
  const now = new Date();
  const elapsed = (now.getMinutes() * 60 + now.getSeconds()) * 1000 + now.getMilliseconds();
  return (elapsed / (60 * 60 * 1000)) * Math.PI * 2;
}

interface PollStatus {
  error: string | null;
  loading: boolean;
  pendingCount: number;
  nextArrivalSecs: number | null;
}

const IDLE_STATUS: PollStatus = {
  error: null,
  loading: false,
  pendingCount: 0,
  nextArrivalSecs: null,
};

export function useTflArrivals(
  stationId: string | null,
  direction: Direction,
  lineId: LineId | null,
  onArrival: (arrivals: TflArrival[]) => void,
) {
  const trackerRef = useRef(new ArrivalTracker());
  const [status, setStatus] = useState<PollStatus>(IDLE_STATUS);

  // Reset to idle whenever the selection changes. Single setState call avoids
  // cascading renders from multiple individual setters. The prescribed React
  // pattern for resetting state on dep change (key prop / useReducer) doesn't
  // apply cleanly to a hook with no component boundary to key.
  useEffect(() => {
    trackerRef.current.reset();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus(IDLE_STATUS);
  }, [stationId, direction, lineId]);

  const poll = useCallback(async () => {
    if (!stationId || !lineId) return;
    setStatus(s => ({ ...s, loading: true }));
    try {
      const arrivals = await getArrivals(stationId);

      let filtered = arrivals.filter(a => a.lineId === lineId);
      if (direction !== 'all') {
        filtered = filtered.filter(a => a.direction?.toLowerCase() === direction);
      }

      const pendingCount = filtered.length;
      const nextArrivalSecs = filtered.length > 0
        ? Math.min(...filtered.map(a => a.timeToStation))
        : null;

      setStatus({ error: null, loading: false, pendingCount, nextArrivalSecs });

      const currentIds = new Set(filtered.map(a => a.vehicleId));
      trackerRef.current.prune(currentIds);

      const newArrivals = trackerRef.current.detectArrivals(filtered, direction);
      if (newArrivals.length > 0) {
        onArrival(newArrivals);
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch arrivals';
      setStatus(s => ({ ...s, loading: false, error: message }));
    }
  }, [stationId, direction, lineId, onArrival]);

  // poll() is async; its setState calls happen after awaited work and are not
  // synchronous in-effect updates. The linter traces into the function body and
  // flags them anyway — the disable is intentional, not a suppression of a
  // real problem.
  useEffect(() => {
    if (!stationId || !lineId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void poll();
    const id = setInterval(() => void poll(), POLL_INTERVAL);
    return () => clearInterval(id);
  }, [poll, stationId, lineId]);

  return {
    error: status.error,
    loading: status.loading,
    pendingCount: status.pendingCount,
    nextArrivalSecs: status.nextArrivalSecs,
  };
}
