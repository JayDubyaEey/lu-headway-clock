import type { TflArrival, Direction } from '../types';

const ARRIVAL_THRESHOLD = 30; // seconds

export class ArrivalTracker {
  private markedVehicles = new Set<string>();

  /**
   * Given a list of arrivals, returns newly-arrived vehicles
   * (timeToStation < threshold and not previously marked).
   */
  detectArrivals(arrivals: TflArrival[], direction: Direction): TflArrival[] {
    const filtered = direction === 'all'
      ? arrivals
      : arrivals.filter(a => a.direction?.toLowerCase() === direction);

    const newArrivals: TflArrival[] = [];

    for (const a of filtered) {
      if (a.timeToStation <= ARRIVAL_THRESHOLD && !this.markedVehicles.has(a.vehicleId)) {
        this.markedVehicles.add(a.vehicleId);
        newArrivals.push(a);
      }
    }

    return newArrivals;
  }

  /**
   * Prune vehicles that are no longer in the API response
   * (they've departed and won't come back).
   */
  prune(currentVehicleIds: Set<string>) {
    for (const id of this.markedVehicles) {
      if (!currentVehicleIds.has(id)) {
        this.markedVehicles.delete(id);
      }
    }
  }

  reset() {
    this.markedVehicles.clear();
  }
}
