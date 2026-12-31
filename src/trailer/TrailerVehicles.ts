import * as THREE from 'three';
import { buildMarineOne } from '../../models/buildMarineOne';
import { getSharedVehicleMaterials } from '../game/vehicles/ModelRegistry';
import {
  createSecretServiceSuburban,
  type SecretServiceSuburbanInstance,
} from '../game/vehicles/SecretServiceSuburban';
import {
  createPresidentialLimousine,
  type PresidentialLimousineInstance,
} from '../game/vehicles/TheBeastLimousine';

export interface TrailerHelicopterInstance {
  group: THREE.Group;
  /** Deterministic update strictly from trailer elapsedSec (supports scrubbing). */
  update(elapsedSec: number): { rotorGain: number };
}

export type TrailerLimoInstance = PresidentialLimousineInstance;
export type TrailerSuvInstance = SecretServiceSuburbanInstance;

export function createTrailerLimo(): TrailerLimoInstance {
  return createPresidentialLimousine();
}

export function createTrailerSuv(enableEcmRoof: boolean): TrailerSuvInstance {
  return createSecretServiceSuburban({ enableEcmRoof, enableStrobes: true });
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Trailer-only Marine One powered by the custom `models/buildMarineOne.ts` rig,
 * with deterministic CatmullRomCurve3 approach, hover, H-pad touchdown, and rotor slowdown.
 */
export function createTrailerHelicopter(): TrailerHelicopterInstance {
  const group = new THREE.Group();
  group.name = 'trailer-marine-one';

  const materials = getSharedVehicleMaterials();
  const rig = buildMarineOne(materials);
  rig.root.scale.setScalar(0.785);
  group.add(rig.root);

  const mainRotor = rig.root.getObjectByName('MainRotorHub');
  const tailRotor = rig.root.getObjectByName('TailRotorHub');

  const PAD_X = 0;
  const PAD_Y = 0.056;
  const PAD_Z = -18.5;

  const flightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-96, 36.0, -58),
    new THREE.Vector3(-56, 24.0, -40),
    new THREE.Vector3(-22, 11.5, -25),
    new THREE.Vector3(-4, 4.2, -19.5),
    new THREE.Vector3(PAD_X, 2.2, PAD_Z),
  ]);
  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  return {
    group,
    update(elapsedSec: number) {
      if (elapsedSec < 19.5) {
        flightCurve.getPointAt(0, tmpPos);
        flightCurve.getTangentAt(0, tmpTan);
        group.position.copy(tmpPos);
        group.rotation.set(0.08, Math.atan2(tmpTan.x, tmpTan.z), -0.1);
        rig.root.position.y = 0;
      } else if (elapsedSec < 26.0) {
        const t = (elapsedSec - 19.5) / 6.5;
        const e = easeInOutCubic(t);
        flightCurve.getPointAt(e, tmpPos);
        flightCurve.getTangentAt(e, tmpTan);
        group.position.copy(tmpPos);

        const targetYaw = Math.atan2(tmpTan.x, tmpTan.z);
        const yawBlend = easeInOutCubic(Math.max(0, (t - 0.7) / 0.3));
        const yaw = THREE.MathUtils.lerp(targetYaw, -Math.PI / 2, yawBlend);
        const bank = Math.sin(t * Math.PI) * -0.14;
        const pitch = (1 - t) * 0.1 - Math.max(0, (t - 0.75) / 0.25) * 0.05;
        group.rotation.set(pitch, yaw, bank);
        rig.root.position.y = 0;
      } else if (elapsedSec < 27.2) {
        const t = (elapsedSec - 26.0) / 1.2;
        const descend = t < 0.3 ? 0 : easeInOutCubic((t - 0.3) / 0.7);
        group.position.set(PAD_X, THREE.MathUtils.lerp(2.2, PAD_Y, descend), PAD_Z);
        group.rotation.set(0, -Math.PI / 2, 0);
        rig.root.position.y = 0;
      } else if (elapsedSec < 27.7) {
        const st = (elapsedSec - 27.2) / 0.5;
        group.position.set(PAD_X, PAD_Y, PAD_Z);
        group.rotation.set(0, -Math.PI / 2, 0);
        rig.root.position.y = -Math.sin(st * Math.PI) * 0.08 * (1 - st * 0.5);
      } else {
        group.position.set(PAD_X, PAD_Y, PAD_Z);
        group.rotation.set(0, -Math.PI / 2, 0);
        rig.root.position.y = 0;
      }

      const fullSpeed = 24.0;
      let rotorSpeedFactor = 1.0;
      let rotorAngle = elapsedSec * fullSpeed;
      if (elapsedSec >= 27.7) {
        const slowT = Math.min(1, (elapsedSec - 27.7) / 2.8);
        rotorSpeedFactor = Math.max(0.08, 1.0 - easeOutCubic(slowT) * 0.92);
        const u = Math.min(2.8, elapsedSec - 27.7);
        const postAngle =
          fullSpeed * (u - 0.46 * ((u * u) / 2.8)) +
          Math.max(0, elapsedSec - 30.5) * fullSpeed * 0.08;
        rotorAngle = 27.7 * fullSpeed + postAngle;
      }

      if (mainRotor) mainRotor.rotation.y = rotorAngle;
      if (tailRotor) tailRotor.rotation.x = rotorAngle * 1.4;
      materials.mainRotorBlur.opacity = 0.22 * rotorSpeedFactor;
      materials.tailRotorBlur.opacity = 0.22 * rotorSpeedFactor;

      const blinkOn = elapsedSec % 1.1 < 0.14;
      materials.beaconRed.emissiveIntensity = blinkOn ? 2.6 : 0.2;

      return { rotorGain: rotorSpeedFactor };
    },
  };
}
