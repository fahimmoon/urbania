import type { CityState } from '../core/types';

const STORAGE_KEY = 'urbania_city_save_v1';
const SUPPORTED_SAVE_VERSION = 1;

export interface SerializedCityEnvelope {
  schemaVersion: number;
  savedAtIso: string;
  state: CityState;
}

/**
 * Plain-object JSON serializer for localStorage autosaves and manual export/import.
 */
export class CitySerializer {
  exportJson(state: CityState): string {
    const envelope: SerializedCityEnvelope = {
      schemaVersion: SUPPORTED_SAVE_VERSION,
      savedAtIso: new Date().toISOString(),
      state,
    };
    return JSON.stringify(envelope);
  }

  importJson(rawJson: string): CityState | null {
    try {
      const parsed = JSON.parse(rawJson) as Partial<SerializedCityEnvelope>;
      if (parsed.schemaVersion !== SUPPORTED_SAVE_VERSION || !parsed.state) {
        return null;
      }
      return parsed.state;
    } catch {
      return null;
    }
  }

  saveToLocalStorage(state: CityState): boolean {
    try {
      window.localStorage.setItem(STORAGE_KEY, this.exportJson(state));
      return true;
    } catch {
      return false;
    }
  }

  loadFromLocalStorage(): CityState | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? this.importJson(raw) : null;
    } catch {
      return null;
    }
  }
}
