import type { TflArrival, StationResult } from '../types';
import { TFL_LINES } from '../types';

const BASE_URL = 'https://api.tfl.gov.uk';

// Minimal shapes for the TfL API responses we actually consume.
// Full spec: https://api.tfl.gov.uk/swagger/docs/v1
interface TflStopMatch {
  id: string;
  name: string;
  modes?: string[];
}

interface TflStopLine {
  id: string;
}

function getApiKeyParams(): string {
  const key = import.meta.env.VITE_TFL_APP_KEY;
  return key ? `&app_key=${key}` : '';
}

async function fetchWithRetry(url: string, retries = 3): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
      if (res.status === 429 || res.status >= 500) {
        await new Promise(r => setTimeout(r, 2000 * (i + 1)));
        continue;
      }
      throw new Error(`API error: ${res.status}`);
    } catch (e) {
      if (i === retries - 1) throw e;
      await new Promise(r => setTimeout(r, 2000 * (i + 1)));
    }
  }
  throw new Error('Max retries reached');
}

export async function searchStations(query: string): Promise<StationResult[]> {
  if (!query || query.length < 2) return [];
  const url = `${BASE_URL}/StopPoint/Search?query=${encodeURIComponent(query)}&modes=tube,elizabeth-line,dlr,overground${getApiKeyParams()}`;
  const res = await fetchWithRetry(url);
  const data = await res.json() as { matches?: TflStopMatch[] };
  return (data.matches ?? []).map(m => ({
    id: m.id,
    name: m.name,
    modes: m.modes ?? [],
  }));
}

export async function getStationLines(stationId: string): Promise<string[]> {
  const url = `${BASE_URL}/StopPoint/${stationId}?${getApiKeyParams().replace(/^&/, '')}`;
  const res = await fetchWithRetry(url);
  const data = await res.json() as { lines?: TflStopLine[] };
  const knownIds = new Set(TFL_LINES.map(l => l.id));
  return (data.lines ?? []).map(l => l.id).filter(id => knownIds.has(id as typeof TFL_LINES[number]['id']));
}

export async function getArrivals(stationId: string): Promise<TflArrival[]> {
  const url = `${BASE_URL}/StopPoint/${stationId}/Arrivals?mode=tube,elizabeth-line,dlr,overground${getApiKeyParams()}`;
  const res = await fetchWithRetry(url);
  const data = await res.json() as TflArrival[] | object;
  return Array.isArray(data) ? data : [];
}
