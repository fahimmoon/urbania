import * as THREE from 'three';
import { buildMarineOne } from '../../../models/buildMarineOne';
import { getSharedVehicleMaterials } from './ModelRegistry';

export interface MarineOneOptions {
  includeMarineSentry?: boolean;
}

export interface MarineOneInstance {
  group: THREE.Group;
  update(elapsed: number): void;
}

/**
 * Builds the Marine One Presidential Helicopter using the custom
 * `models/buildMarineOne.ts` builder, scaled to Urbania's South Lawn helipad.
 */
export function createMarineOneHelicopter(_options: MarineOneOptions = {}): MarineOneInstance {
  const group = new THREE.Group();
  group.name = 'MarineOneHelicopter';

  const materials = getSharedVehicleMaterials();
  const rig = buildMarineOne(materials);
  rig.root.scale.setScalar(0.785);
  group.add(rig.root);

  const mainRotor = rig.root.getObjectByName('MainRotorHub');
  const tailRotor = rig.root.getObjectByName('TailRotorHub');

  return {
    group,
    update(elapsed: number) {
      if (mainRotor) {
        mainRotor.rotation.y = elapsed * 22.0;
      }
      if (tailRotor) {
        tailRotor.rotation.x = elapsed * 32.0;
      }
    },
  };
}
