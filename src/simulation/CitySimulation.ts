import type { EventBus } from '../core/EventBus';
import type { CityState, LifecycleModule, SimSpeed } from '../core/types';
import { EmergencySystems } from './EmergencySystems';

export function createInitialCityState(): CityState {
  return {
    version: 1,
    simTimeSeconds: 0,
    simSpeed: 1,
    toolMode: 'hand',
    infoView: 'NONE',
    selectedRoadType: 'road_2lane',
    selectedBuildingCatalogId: null,
    inspectedEntityId: null,
    nodes: {},
    segments: {},
    laneEdges: {},
    sidewalkEdges: {},
    signals: {},
    buildings: {},
    vehicles: {},
    placedVehicles: {},
    citizens: {},
    incidents: {},
    metrics: {
      population: 0,
      funds: 250_000,
      happinessAvg: 100,
      activeVehicles: 0,
      activePedestrians: 0,
      activeIncidents: 0,
    },
  };
}

/**
 * Decoupled 1 Hz simulation brain.
 * Advances city economy, citizen lifecycle, and emergency FSMs on a fixed
 * 1-second accumulator scaled by SimSpeed (0x / 1x / 2x / 3x).
 */
export class CitySimulation implements LifecycleModule {
  readonly state: CityState;
  readonly emergencySystems: EmergencySystems;

  private readonly eventBus: EventBus;
  private accumulatorSec = 0;

  constructor(eventBus: EventBus, initialState?: CityState) {
    this.eventBus = eventBus;
    this.state = initialState ?? createInitialCityState();
    this.emergencySystems = new EmergencySystems(this.state, this.eventBus);
  }

  init(): void {
    this.emergencySystems.init();
  }

  setSimSpeed(speed: SimSpeed): void {
    if (this.state.simSpeed !== speed) {
      this.state.simSpeed = speed;
      this.eventBus.emit('sim:speedChanged', { simSpeed: speed });
    }
  }

  update(dt: number): void {
    if (this.state.simSpeed === 0 || dt <= 0) {
      return;
    }

    this.accumulatorSec += dt * this.state.simSpeed;
    while (this.accumulatorSec >= 1.0) {
      this.accumulatorSec -= 1.0;
      this.stepOneSecond();
    }
  }

  dispose(): void {
    this.emergencySystems.dispose();
  }

  private stepOneSecond(): void {
    this.state.simTimeSeconds += 1;
    this.emergencySystems.tickOneSecond();
    this.refreshMetrics();
    this.eventBus.emit('sim:tick', { simTimeSeconds: this.state.simTimeSeconds });
  }

  private refreshMetrics(): void {
    this.state.metrics.population = Object.keys(this.state.citizens).length;
    this.state.metrics.activeVehicles = Object.keys(this.state.vehicles).length;
    this.state.metrics.activeIncidents = Object.keys(this.state.incidents).length;
  }
}
