import type { EventBus } from '../core/EventBus';
import type { CityState } from '../core/types';

/**
 * Autonomous Police, Fire, Hospital, and Deathcare FSM coordinator stub.
 * Invoked exclusively on the decoupled 1 Hz simulation tick.
 */
export class EmergencySystems {
  private readonly state: CityState;
  private readonly eventBus: EventBus;

  constructor(state: CityState, eventBus: EventBus) {
    this.state = state;
    this.eventBus = eventBus;
  }

  init(): void {
    // Ready for autonomous incident evaluation.
  }

  tickOneSecond(): void {
    // Stub: will evaluate Police crime suppression/arrests, Fire spread/suppression,
    // Hospital patient recovery, and senior deathcare on each 1 Hz tick.
    void this.state;
    void this.eventBus;
  }

  dispose(): void {
    // Plain-object state; no GPU resources to release.
  }
}
