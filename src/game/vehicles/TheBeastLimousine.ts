import * as THREE from 'three';
import { buildPresidentialLimousine } from '../../../models/buildMotorcade';
import { getSharedVehicleMaterials, getSharedVehicleTextures } from './ModelRegistry';

export interface PresidentialLimousineInstance {
  group: THREE.Group;
  update(elapsed: number, distanceMeters?: number): void;
}

/**
 * Builds the US Presidential State Car ("The Beast" / Cadillac One) using the custom
 * `models/buildMotorcade.ts` builder, scaled to Urbania's 4.60m lane footprint.
 */
export function createPresidentialLimousine(): PresidentialLimousineInstance {
  const group = new THREE.Group();
  group.name = 'TheBeastLimousine';

  const materials = getSharedVehicleMaterials();
  const textures = getSharedVehicleTextures();
  const dummyGeos: THREE.BufferGeometry[] = [];
  const dummyMats: THREE.Material[] = [];

  const fenderFlags: THREE.Object3D[] = [];
  const car = buildPresidentialLimousine(
    materials,
    textures,
    (g) => {
      dummyGeos.push(g);
      return g;
    },
    (m) => {
      dummyMats.push(m);
      return m;
    },
    fenderFlags,
  );
  // Scale 5.92m -> 4.60m to fit Urbania's road lanes and White House portico turnaround
  car.scale.setScalar(0.777);
  group.add(car);

  const wheelGroups: THREE.Group[] = [];
  car.traverse((obj) => {
    if (obj instanceof THREE.Group && obj.name === 'ArmoredWheel') {
      wheelGroups.push(obj);
    }
  });

  return {
    group,
    update(elapsed: number, distanceMeters?: number) {
      const cycle = elapsed % 0.8;
      const redOn = (cycle >= 0.0 && cycle < 0.09) || (cycle >= 0.16 && cycle < 0.25);
      const blueOn = (cycle >= 0.4 && cycle < 0.49) || (cycle >= 0.56 && cycle < 0.65);
      materials.strobeRed.emissiveIntensity = redOn ? 2.4 : 0.25;
      materials.strobeBlue.emissiveIntensity = blueOn ? 2.4 : 0.25;

      if (distanceMeters !== undefined) {
        const wheelAngle = distanceMeters / 0.34;
        for (let i = 0; i < wheelGroups.length; i++) {
          wheelGroups[i]!.rotation.x = wheelAngle;
        }
      }
    },
  };
}
