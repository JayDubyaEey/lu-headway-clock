export interface TflArrival {
  id: string;
  vehicleId: string;
  stationName: string;
  lineId: string;
  lineName: string;
  platformName: string;
  direction: string;
  destinationName: string;
  timeToStation: number; // seconds
  expectedArrival: string;
  towards: string;
}

export interface StationResult {
  id: string; // NaptanId
  name: string;
  modes: string[];
}

export interface ArrivalMark {
  angle: number; // radians, position on chart when arrival occurred
  timestamp: number; // ms
  lineName: string;
  vehicleId: string;
}

export type Direction = 'all' | 'inbound' | 'outbound';

export const TFL_LINES = [
  { id: 'bakerloo', name: 'Bakerloo' },
  { id: 'central', name: 'Central' },
  { id: 'circle', name: 'Circle' },
  { id: 'district', name: 'District' },
  { id: 'hammersmith-city', name: 'Hammersmith & City' },
  { id: 'jubilee', name: 'Jubilee' },
  { id: 'metropolitan', name: 'Metropolitan' },
  { id: 'northern', name: 'Northern' },
  { id: 'piccadilly', name: 'Piccadilly' },
  { id: 'victoria', name: 'Victoria' },
  { id: 'waterloo-city', name: 'Waterloo & City' },
  { id: 'elizabeth', name: 'Elizabeth' },
  { id: 'dlr', name: 'DLR' },
  { id: 'london-overground', name: 'Overground' },
] as const;

export type LineId = typeof TFL_LINES[number]['id'];
