import * as THREE from 'three';
import { buildEscortSUV } from '../../../models/buildMotorcade';
import { getSharedVehicleMaterials, getSharedVehicleTextures } from './ModelRegistry';

export interface SecretServiceSuburbanOptions {
  enableEcmRoof?: boolean;
  enableStrobes?: boolean;
}

export interface SecretServiceSuburbanInstance {
  group: THREE.Group;
  update(elapsed: number, lockdown?: boolean, distanceMeters?: number): void;
}

/**
 * Builds the Armored US Secret Service Chevrolet Suburban using the custom
 * `models/buildMotorcade.ts` builder, scaled to Urbania's 4.15m lane/bay footprint.
 */
export function createSecretServiceSuburban(
  options: SecretServiceSuburbanOptions = {},
): SecretServiceSuburbanInstance {
  const enableEcmRoof = options.enableEcmRoof ?? true;
  const enableStrobes = options.enableStrobes ?? true;

  const group = new THREE.Group();
  group.name = 'SecretServiceSuburban';

  const materials = getSharedVehicleMaterials();
  const textures = getSharedVehicleTextures();

  const suv = buildEscortSUV(
    enableEcmRoof ? 'countermeasures' : 'lead',
    materials,
    textures,
    (g) => g,
    (m) => m,
  );
  // Scale 5.71m -> 4.15m to fit Urbania's ERV bay, parking pavilion & road lanes
  suv.scale.setScalar(0.727);
  group.add(suv);

  const wheelGroups: THREE.Group[] = [];
  suv.traverse((obj) => {
    if (obj instanceof THREE.Group && obj.name === 'ArmoredWheel') {
      wheelGroups.push(obj);
    }
  });

  return {
    group,
    update(elapsed: number, lockdown = false, distanceMeters?: number) {
      if (distanceMeters !== undefined) {
        const wheelAngle = distanceMeters / 0.38;
        for (let i = 0; i < wheelGroups.length; i++) {
          wheelGroups[i]!.rotation.x = wheelAngle;
        }
      }

      if (enableStrobes) {
        const period = lockdown ? 0.56 : 0.84;
        const phase = (elapsed % period) / period;
        const redOn = (phase >= 0.0 && phase < 0.11) || (phase >= 0.2 && phase < 0.31);
        const blueOn = (phase >= 0.5 && phase < 0.61) || (phase >= 0.7 && phase < 0.81);
        materials.strobeRed.emissiveIntensity = redOn ? 2.5 : 0.25;
        materials.strobeBlue.emissiveIntensity = blueOn ? 2.5 : 0.25;
      }
    },
  };
}
