import type { VehicleCatalogEntry } from '../../core/types';

/**
 * Vehicle catalog registry stub.
 * Civilian and Pakistani emergency vehicles (with exact length & halfLength)
 * will be registered here in later phases.
 */
export const VEHICLE_CATALOG: Readonly<Record<string, VehicleCatalogEntry>> = {};

export function getVehicleCatalogEntry(catalogId: string): VehicleCatalogEntry | undefined {
  return VEHICLE_CATALOG[catalogId];
}
