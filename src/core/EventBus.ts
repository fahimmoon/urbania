import type { CityEventMap } from './types';

type EventCallback<T> = (payload: T) => void;

/**
 * Lightweight typed publish/subscribe event bus.
 * Pre-allocates listener arrays per channel to avoid per-frame allocations.
 */
export class EventBus {
  private readonly listeners = new Map<keyof CityEventMap, Set<EventCallback<never>>>();

  on<K extends keyof CityEventMap>(event: K, callback: EventCallback<CityEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set<EventCallback<never>>();
      this.listeners.set(event, set);
    }
    set.add(callback as EventCallback<never>);

    return () => {
      set?.delete(callback as EventCallback<never>);
    };
  }

  emit<K extends keyof CityEventMap>(event: K, payload: CityEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) {
      return;
    }
    for (const cb of set) {
      (cb as EventCallback<CityEventMap[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
