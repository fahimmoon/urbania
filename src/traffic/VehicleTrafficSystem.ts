import type { CityState, LifecycleModule, VehicleAgentState } from '../core/types';

export const MAX_STREET_VEHICLES = 30;
export const MAX_ASTAR_QUERIES_PER_FRAME = 2;

/**
 * 1D arc-length vehicle traffic system stub.
 * Uses pooled per-frame edgeBuckets, exact halfLength IDM car-following,
 * rate-limited A* pathfinding, and a deferred post-loop despawnQueue.
 */
export class VehicleTrafficSystem implements LifecycleModule {
  private readonly state: CityState;
  private readonly edgeBuckets = new Map<string, VehicleAgentState[]>();
  private readonly despawnQueue: string[] = [];
  private readonly pathRequestQueue: string[] = [];

  constructor(state: CityState) {
    this.state = state;
  }

  init(): void {
    // Ready for vehicle spawning and lane-bucket updates.
  }

  update(dt: number): void {
    if (this.state.simSpeed === 0 || dt <= 0) {
      return;
    }

    this.rebuildEdgeBuckets();
    this.processRateLimitedPathfinding();
    this.flushDespawnQueue();
  }

  requestRoute(vehicleId: string): void {
    if (!this.pathRequestQueue.includes(vehicleId)) {
      this.pathRequestQueue.push(vehicleId);
    }
  }

  dispose(): void {
    this.edgeBuckets.clear();
    this.despawnQueue.length = 0;
    this.pathRequestQueue.length = 0;
  }

  private rebuildEdgeBuckets(): void {
    for (const bucket of this.edgeBuckets.values()) {
      bucket.length = 0;
    }

    for (const vehicle of Object.values(this.state.vehicles)) {
      if (vehicle.pendingDespawn) {
        this.despawnQueue.push(vehicle.id);
        continue;
      }
      let bucket = this.edgeBuckets.get(vehicle.currentEdgeId);
      if (!bucket) {
        bucket = [];
        this.edgeBuckets.set(vehicle.currentEdgeId, bucket);
      }
      bucket.push(vehicle);
    }

    for (const bucket of this.edgeBuckets.values()) {
      if (bucket.length > 1) {
        bucket.sort((a, b) => a.s - b.s);
      }
    }
  }

  private processRateLimitedPathfinding(): void {
    let processed = 0;
    while (processed < MAX_ASTAR_QUERIES_PER_FRAME && this.pathRequestQueue.length > 0) {
      this.pathRequestQueue.shift();
      processed++;
    }
  }

  private flushDespawnQueue(): void {
    for (let i = 0; i < this.despawnQueue.length; i++) {
      const id = this.despawnQueue[i];
      if (id !== undefined) {
        delete this.state.vehicles[id];
      }
    }
    this.despawnQueue.length = 0;
  }
}
