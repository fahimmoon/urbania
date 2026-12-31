import type * as THREE from 'three';
import type { BuildingCategory, Vec3 } from '../core/types';

export type ConstructionStage = 'clearing' | 'framing' | 'complete';

export interface DrivewayEntry {
  localX: number;
  localZ: number;
  width: number;
  dirX: number;
  dirZ: number;
  kind?: 'driveway' | 'walkway';
  filletRadius?: number;
  markedSlipRoad?: boolean;
}

export type BuildingRoadEntry = DrivewayEntry;

export interface BuildingSpec {
  id: string;
  name: string;
  category: BuildingCategory;
  lotWidth: number;
  lotDepth: number;
  buildCost: number;
  residentCapacity: number;
  energyLabel: string;
  drivewayEntries?: DrivewayEntry[];
}

export interface PlacedBuilding {
  id: string;
  specId: string;
  position: Vec3;
  rotationY: number;
  lotWidth: number;
  lotDepth: number;
  roadSegmentId: string | null;
  stage: ConstructionStage;
  constructionElapsedSec: number;
  constructionDurationSec: number;
  residents: number;
  maxResidents: number;
  taxRate?: 7 | 9 | 12;
  rootGroup: THREE.Group;
}
