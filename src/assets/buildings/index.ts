import type { BuildingSpec } from '../../buildings/BuildingTypes';
import type { BuildingCatalogEntry } from '../../core/types';

export const URBANIA_HOME_01_SPEC: BuildingSpec = {
  id: 'urbania_home_01',
  name: 'Modern Stepped Home',
  category: 'RESIDENTIAL',
  lotWidth: 14.0,
  lotDepth: 16.0,
  buildCost: 2400,
  residentCapacity: 4,
  energyLabel: 'Solar Assisted',
  drivewayEntries: [
    { localX: -4.0, localZ: 8.0, width: 3.2, dirX: 0, dirZ: 1, kind: 'driveway' },
    { localX: 1.2, localZ: 8.0, width: 1.6, dirX: 0, dirZ: 1, kind: 'walkway' },
  ],
};

export const CIVIC_TOWN_HALL_01_SPEC: BuildingSpec = {
  id: 'civic_town_hall_01',
  name: 'Urbania Town Hall',
  category: 'CIVIC',
  lotWidth: 78.0,
  lotDepth: 56.0,
  buildCost: 2500,
  residentCapacity: 0,
  energyLabel: 'Civic Airpad',
  drivewayEntries: [
    { localX: 22.5, localZ: 27.4, width: 3.4, dirX: 0, dirZ: 1, kind: 'driveway' }, // North-West Vehicle Gate
    { localX: -22.5, localZ: 27.4, width: 3.4, dirX: 0, dirZ: 1, kind: 'driveway' }, // North-East Vehicle Gate
    { localX: 38.4, localZ: 11.7, width: 4.2, dirX: 1, dirZ: 0, kind: 'driveway' }, // West Vehicle Gate
    { localX: -38.4, localZ: 11.5, width: 4.2, dirX: -1, dirZ: 0, kind: 'driveway' }, // East Vehicle Gate
    { localX: 38.4, localZ: 4.9, width: 1.8, dirX: 1, dirZ: 0, kind: 'walkway' }, // West Pedestrian Gate
    { localX: -38.4, localZ: 17.9, width: 1.8, dirX: -1, dirZ: 0, kind: 'walkway' }, // East Pedestrian Gate
  ],
};

export const CIVIC_EEOB_01_SPEC: BuildingSpec = {
  id: 'civic_eeob_01',
  name: 'Eisenhower Executive Office Building',
  category: 'CIVIC',
  lotWidth: 62.0,
  lotDepth: 46.0,
  buildCost: 2800,
  residentCapacity: 0,
  energyLabel: 'French Second Empire (1888)',
  drivewayEntries: [
    // South Long Facade (+Z, outward (0, +1))
    { localX: -13.5, localZ: 17.16, width: 4.2, dirX: 0, dirZ: 1, kind: 'driveway' },
    { localX: 13.5, localZ: 17.16, width: 4.2, dirX: 0, dirZ: 1, kind: 'driveway' },
    { localX: 0, localZ: 22.85, width: 8.2, dirX: 0, dirZ: 1, kind: 'walkway' },
    // North Long Facade (-Z, outward (0, -1))
    { localX: -13.5, localZ: -17.16, width: 4.2, dirX: 0, dirZ: -1, kind: 'driveway' },
    { localX: 13.5, localZ: -17.16, width: 4.2, dirX: 0, dirZ: -1, kind: 'driveway' },
    { localX: 0, localZ: -22.85, width: 8.2, dirX: 0, dirZ: -1, kind: 'walkway' },
    // East & West Short Ceremonial Ends (+-X)
    { localX: -30.85, localZ: 0, width: 9.0, dirX: -1, dirZ: 0, kind: 'walkway' },
    { localX: 30.85, localZ: 0, width: 9.0, dirX: 1, dirZ: 0, kind: 'walkway' },
  ],
};

export const CIVIC_BLAIR_HOUSE_01_SPEC: BuildingSpec = {
  id: 'civic_blair_house_01',
  name: 'Blair House',
  category: 'CIVIC',
  lotWidth: 36.0,
  lotDepth: 26.0,
  buildCost: 1600,
  residentCapacity: 0,
  energyLabel: 'Presidential Guest House',
  drivewayEntries: [
    { localX: -4.0, localZ: 13.0, width: 12.0, dirX: 0, dirZ: 1, kind: 'walkway' },
  ],
};

export const CIVIC_AIRPORT_TERMINAL_01_SPEC: BuildingSpec = {
  id: 'civic_airport_terminal_01',
  name: 'Airport Terminal',
  category: 'CIVIC',
  lotWidth: 96.0,
  lotDepth: 58.0,
  buildCost: 4200,
  residentCapacity: 0,
  energyLabel: 'Regional & VIP Aviation Hub',
  drivewayEntries: [
    {
      localX: -35.2,
      localZ: 29.0,
      width: 8.0,
      dirX: 0,
      dirZ: 1,
      kind: 'driveway',
      filletRadius: 4.5,
      markedSlipRoad: true,
    },
    { localX: -10.0, localZ: 29.0, width: 4.5, dirX: 0, dirZ: 1, kind: 'driveway' },
    { localX: 0.0, localZ: 29.0, width: 6.5, dirX: 0, dirZ: 1, kind: 'walkway' },
    { localX: 10.0, localZ: 29.0, width: 4.5, dirX: 0, dirZ: 1, kind: 'driveway' },
    {
      localX: 61.2,
      localZ: 29.0,
      width: 8.5,
      dirX: 0,
      dirZ: 1,
      kind: 'driveway',
      filletRadius: 3.8,
      markedSlipRoad: true,
    },
    {
      localX: 79.2,
      localZ: 29.0,
      width: 7.0,
      dirX: 0,
      dirZ: 1,
      kind: 'driveway',
      filletRadius: 3.0,
      markedSlipRoad: true,
    },
  ],
};

export const BUILDING_SPECS: Readonly<Record<string, BuildingSpec>> = {
  urbania_home_01: URBANIA_HOME_01_SPEC,
  civic_town_hall_01: CIVIC_TOWN_HALL_01_SPEC,
  civic_eeob_01: CIVIC_EEOB_01_SPEC,
  civic_blair_house_01: CIVIC_BLAIR_HOUSE_01_SPEC,
  civic_airport_terminal_01: CIVIC_AIRPORT_TERMINAL_01_SPEC,
};

export const BUILDING_CATALOG: Readonly<Record<string, BuildingCatalogEntry>> = {
  urbania_home_01: {
    id: 'urbania_home_01',
    name: 'Modern Stepped Home',
    category: 'RESIDENTIAL',
    footprintWidth: 14.0,
    footprintDepth: 16.0,
    buildCost: 2400,
    upkeepPerTick: 10,
    maxLevel: 3,
    baseCapacity: 4,
    serviceRadius: 0,
  },
  civic_town_hall_01: {
    id: 'civic_town_hall_01',
    name: 'Urbania Town Hall',
    category: 'CIVIC',
    footprintWidth: 78.0,
    footprintDepth: 56.0,
    buildCost: 2500,
    upkeepPerTick: 45,
    maxLevel: 1,
    baseCapacity: 0,
    serviceRadius: 180,
  },
  civic_eeob_01: {
    id: 'civic_eeob_01',
    name: 'Eisenhower Executive Office Building',
    category: 'CIVIC',
    footprintWidth: 62.0,
    footprintDepth: 46.0,
    buildCost: 2800,
    upkeepPerTick: 50,
    maxLevel: 1,
    baseCapacity: 0,
    serviceRadius: 180,
  },
  civic_blair_house_01: {
    id: 'civic_blair_house_01',
    name: 'Blair House',
    category: 'CIVIC',
    footprintWidth: 36.0,
    footprintDepth: 26.0,
    buildCost: 1600,
    upkeepPerTick: 35,
    maxLevel: 1,
    baseCapacity: 0,
    serviceRadius: 140,
  },
  civic_airport_terminal_01: {
    id: 'civic_airport_terminal_01',
    name: 'Airport Terminal',
    category: 'CIVIC',
    footprintWidth: 96.0,
    footprintDepth: 58.0,
    buildCost: 4200,
    upkeepPerTick: 65,
    maxLevel: 1,
    baseCapacity: 0,
    serviceRadius: 220,
  },
};

export function getBuildingCatalogEntry(catalogId: string): BuildingCatalogEntry | undefined {
  return BUILDING_CATALOG[catalogId];
}
