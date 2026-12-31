import * as THREE from 'three';
import type {
  CityState,
  LifecycleModule,
  PlacedVehiclePropRecord,
  Vec2,
  VehiclePropType,
} from '../../core/types';
import { sampleSegmentCenterline } from '../../roads/RoadGraph';
import type { SolidColliderRegistry } from '../collision/SolidColliderRegistry';
import { createATR72Aircraft } from '../vehicles/ATR72Aircraft';
import type { AircraftAnimState } from '../vehicles/AircraftShared';
import { createC130HerculesAircraft } from '../vehicles/C130HerculesAircraft';
import { createCharterPlaneAircraft } from '../vehicles/CharterPlaneAircraft';
import { createCodeCAirlinerAircraft } from '../vehicles/CodeCAirlinerAircraft';
import { createMarineOneHelicopter } from '../vehicles/MarineOneHelicopter';
import { createPrivateJetAircraft } from '../vehicles/PrivateJetAircraft';
import { createSecretServiceSuburban } from '../vehicles/SecretServiceSuburban';
import { createPresidentialLimousine } from '../vehicles/TheBeastLimousine';

export interface VehiclePropSpec {
  id: VehiclePropType;
  label: string;
  subtitle: string;
  cost: number;
  halfW: number;
  halfD: number;
  maxY: number;
  isAircraft: boolean;
  isFixedWingAircraft?: boolean;
  supportsStrobes: boolean;
}

export const VEHICLE_PROP_SPECS: Record<VehiclePropType, VehiclePropSpec> = {
  prop_vehicle_beast_01: {
    id: 'prop_vehicle_beast_01',
    label: 'The Beast',
    subtitle: 'Limo • 4.8m',
    cost: 600,
    halfW: 0.98,
    halfD: 2.38,
    maxY: 1.55,
    isAircraft: false,
    supportsStrobes: true,
  },
  prop_vehicle_suburban_01: {
    id: 'prop_vehicle_suburban_01',
    label: 'Secret Service SUV',
    subtitle: 'Escort • 4.4m',
    cost: 450,
    halfW: 0.94,
    halfD: 2.15,
    maxY: 1.72,
    isAircraft: false,
    supportsStrobes: true,
  },
  prop_vehicle_marine_one_01: {
    id: 'prop_vehicle_marine_one_01',
    label: 'Marine One',
    subtitle: 'Helicopter • 13.5m',
    cost: 1800,
    halfW: 2.05,
    halfD: 5.15,
    maxY: 3.6,
    isAircraft: true,
    supportsStrobes: false,
  },
  prop_aircraft_atr72_01: {
    id: 'prop_aircraft_atr72_01',
    label: 'ATR 72 Regional',
    subtitle: 'Regional • 14.5m',
    cost: 3200,
    halfW: 7.7,
    halfD: 7.25,
    maxY: 5.05,
    isAircraft: true,
    isFixedWingAircraft: true,
    supportsStrobes: false,
  },
  prop_aircraft_a320_01: {
    id: 'prop_aircraft_a320_01',
    label: 'A320 Airliner',
    subtitle: 'Code C • 13.2m',
    cost: 3800,
    halfW: 6.16,
    halfD: 6.6,
    maxY: 4.55,
    isAircraft: true,
    isFixedWingAircraft: true,
    supportsStrobes: false,
  },
  prop_aircraft_c130_01: {
    id: 'prop_aircraft_c130_01',
    label: 'C-130 Hercules',
    subtitle: 'Tactical • 12.4m',
    cost: 4200,
    halfW: 8.1,
    halfD: 6.2,
    maxY: 5.1,
    isAircraft: true,
    isFixedWingAircraft: true,
    supportsStrobes: false,
  },
  prop_aircraft_private_jet_01: {
    id: 'prop_aircraft_private_jet_01',
    label: 'Executive Private Jet',
    subtitle: 'VIP Jet • 11.5m',
    cost: 2600,
    halfW: 5.6,
    halfD: 5.75,
    maxY: 3.85,
    isAircraft: true,
    isFixedWingAircraft: true,
    supportsStrobes: false,
  },
  prop_aircraft_charter_01: {
    id: 'prop_aircraft_charter_01',
    label: 'Charter Utility Plane',
    subtitle: 'Utility • 8.2m',
    cost: 1400,
    halfW: 4.8,
    halfD: 4.1,
    maxY: 3.1,
    isAircraft: true,
    isFixedWingAircraft: true,
    supportsStrobes: false,
  },
};

export function isVehiclePropId(id: string | null | undefined): id is VehiclePropType {
  return (
    id === 'prop_vehicle_beast_01' ||
    id === 'prop_vehicle_suburban_01' ||
    id === 'prop_vehicle_marine_one_01' ||
    id === 'prop_aircraft_atr72_01' ||
    id === 'prop_aircraft_a320_01' ||
    id === 'prop_aircraft_c130_01' ||
    id === 'prop_aircraft_private_jet_01' ||
    id === 'prop_aircraft_charter_01'
  );
}

export interface PlacedVehicleProp {
  id: string;
  type: VehiclePropType;
  position: { x: number; y: number; z: number };
  rotationY: number;
  strobesOn: boolean;
  enginesOn: boolean;
  navLightsOn: boolean;
  boardingOpen: boolean;
  interiorView: boolean;
  insideCamera: boolean;
  group: THREE.Group;
  updateInstance: (elapsed: number) => void;
  updateAircraft?: (dt: number, elapsed: number, state: AircraftAnimState) => void;
  strobeRedMeshes?: THREE.Mesh[];
  strobeBlueMeshes?: THREE.Mesh[];
}

const ROAD_ASPHALT_TOP_Y = 0.062;
let vehiclePropCounter = 1;

/**
 * Manages free & road-aligned placement, cached ghost previews, solid colliders,
 * interactive inspection, optional emissive strobes, and CityState serialization
 * for placeable Presidential Fleet vehicles and Marine One.
 */
export class VehiclePropManager implements LifecycleModule {
  readonly vehicles: PlacedVehicleProp[] = [];
  readonly group = new THREE.Group();

  private readonly state: CityState;
  private readonly solidRegistry: SolidColliderRegistry;
  private readonly onShadowsDirty?: () => void;

  private readonly ghostRoot = new THREE.Group();
  private readonly ghostValidMat: THREE.MeshBasicMaterial;
  private readonly ghostInvalidMat: THREE.MeshBasicMaterial;
  private readonly ghostBorderMat: THREE.LineBasicMaterial;
  private readonly ghostBorderAttr: THREE.BufferAttribute;
  private readonly ghostBorderLoop: THREE.LineLoop;
  private readonly ghostArrowMesh: THREE.Mesh;
  private readonly ghostCache = new Map<VehiclePropType, THREE.Group>();
  private lastGhostBorderType: VehiclePropType | null = null;

  private readonly strobeLedGeo = new THREE.BoxGeometry(0.09, 0.045, 0.045);
  private readonly strobeRedMat = new THREE.MeshBasicMaterial({ color: 0xff3028 });
  private readonly strobeBlueMat = new THREE.MeshBasicMaterial({ color: 0x2880ff });

  private activeType: VehiclePropType = 'prop_vehicle_beast_01';
  private previewValid = false;
  private previewPos: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  private previewRotY = 0;
  private manualRotOffset = 0;
  private flipOffset = 0;
  private hasManualRotation = false;
  private elapsed = 0;

  constructor(
    parentScene: THREE.Scene,
    state: CityState,
    solidRegistry: SolidColliderRegistry,
    onShadowsDirty?: () => void,
  ) {
    this.state = state;
    this.solidRegistry = solidRegistry;
    this.onShadowsDirty = onShadowsDirty;

    this.group.name = 'placed-vehicle-props';
    parentScene.add(this.group);

    this.ghostValidMat = new THREE.MeshBasicMaterial({
      color: 0x34c759,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.ghostInvalidMat = new THREE.MeshBasicMaterial({
      color: 0xe5484d,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.ghostBorderMat = new THREE.LineBasicMaterial({
      color: 0x34c759,
      transparent: true,
      opacity: 0.92,
    });

    const borderPos = new Float32Array(4 * 3);
    this.ghostBorderAttr = new THREE.BufferAttribute(borderPos, 3);
    const borderGeo = new THREE.BufferGeometry();
    borderGeo.setAttribute('position', this.ghostBorderAttr);
    this.ghostBorderLoop = new THREE.LineLoop(borderGeo, this.ghostBorderMat);

    const arrowGeo = new THREE.ConeGeometry(0.36, 0.72, 3);
    arrowGeo.rotateX(Math.PI / 2);
    this.ghostArrowMesh = new THREE.Mesh(arrowGeo, this.ghostValidMat);

    this.ghostRoot.name = 'vehicle-prop-ghost';
    this.ghostRoot.add(this.ghostBorderLoop, this.ghostArrowMesh);
    this.ghostRoot.visible = false;
    parentScene.add(this.ghostRoot);
  }

  init(): void {
    this.restoreFromState();
  }

  /** Restores all serialized placed vehicles from `state.placedVehicles`. */
  restoreFromState(): void {
    this.clearAllInstances();
    const saved = this.state.placedVehicles;
    if (!saved) return;
    for (const rec of Object.values(saved)) {
      if (!isVehiclePropId(rec.type)) continue;
      this.spawnFromRecord(rec);
    }
    this.onShadowsDirty?.();
  }

  rotatePreview(deltaRad: number): void {
    this.manualRotOffset += deltaRad;
    this.hasManualRotation = true;
    this.updatePreview({ x: this.previewPos.x, z: this.previewPos.z }, this.activeType);
  }

  flipPreview180(): void {
    this.flipOffset = this.flipOffset === 0 ? Math.PI : 0;
    this.updatePreview({ x: this.previewPos.x, z: this.previewPos.z }, this.activeType);
  }

  resetPreviewRotation(): void {
    this.manualRotOffset = 0;
    this.flipOffset = 0;
    this.hasManualRotation = false;
  }

  hidePreview(): void {
    this.ghostRoot.visible = false;
    this.previewValid = false;
  }

  updatePreview(cursor: Vec2, type: VehiclePropType): void {
    const wasVisible = this.ghostRoot.visible;
    const typeChanged = this.activeType !== type;
    if (typeChanged) {
      this.activeType = type;
      this.resetPreviewRotation();
    }

    const spec = VEHICLE_PROP_SPECS[type];
    const roadSnap = this.findNearestRoadInfo(cursor);
    const onRoad = roadSnap !== null && roadSnap.dist <= roadSnap.halfAsphalt + 1.5;

    let targetRotY = this.manualRotOffset + this.flipOffset;
    if (!spec.isAircraft && onRoad && roadSnap && !this.hasManualRotation) {
      targetRotY = roadSnap.heading + this.flipOffset;
    }

    const surfaceY = !spec.isAircraft && onRoad
      ? ROAD_ASPHALT_TOP_Y
      : spec.isAircraft && this.solidRegistry.overlapsAnyLot2D(cursor.x, cursor.z, targetRotY, 0.5, 0.5)
        ? 0.21
        : 0;

    this.previewPos.x = cursor.x;
    this.previewPos.y = surfaceY;
    this.previewPos.z = cursor.z;
    this.previewRotY = targetRotY;
    this.previewValid = this.checkValid(cursor, targetRotY, spec);

    const ghostModel = this.getOrCreateGhost(type);
    for (const child of this.ghostRoot.children) {
      if (child === this.ghostBorderLoop || child === this.ghostArrowMesh) {
        child.visible = true;
      } else {
        child.visible = child === ghostModel;
      }
    }
    if (this.lastGhostBorderType !== type) {
      this.lastGhostBorderType = type;
      const hw = spec.halfW + 0.12;
      const hd = spec.halfD + 0.12;
      const arr = this.ghostBorderAttr.array as Float32Array;
      arr[0] = -hw; arr[1] = 0.08; arr[2] = -hd;
      arr[3] = hw;  arr[4] = 0.08; arr[5] = -hd;
      arr[6] = hw;  arr[7] = 0.08; arr[8] = hd;
      arr[9] = -hw; arr[10] = 0.08; arr[11] = hd;
      this.ghostBorderAttr.needsUpdate = true;
      this.ghostArrowMesh.position.set(0, 0.14, hd + 0.45);
    }

    const ghostMat = this.previewValid ? this.ghostValidMat : this.ghostInvalidMat;
    this.ghostBorderMat.color.setHex(this.previewValid ? 0x34c759 : 0xe5484d);
    this.ghostArrowMesh.material = ghostMat;
    ghostModel.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.material = ghostMat;
      }
    });

    this.ghostRoot.position.set(this.previewPos.x, this.previewPos.y, this.previewPos.z);
    if (!wasVisible || typeChanged) {
      this.ghostRoot.rotation.y = this.previewRotY;
    }
    this.ghostRoot.visible = true;
  }

  tryPlaceAtPreview(): PlacedVehicleProp | null {
    if (!this.previewValid) return null;
    const spec = VEHICLE_PROP_SPECS[this.activeType];
    if (this.state.metrics.funds < spec.cost) return null;
    this.state.metrics.funds -= spec.cost;

    const id = `vehprop_${vehiclePropCounter++}`;
    const record: PlacedVehiclePropRecord = {
      id,
      type: this.activeType,
      x: this.previewPos.x,
      y: this.previewPos.y,
      z: this.previewPos.z,
      rotationY: this.previewRotY,
      strobesOn: false,
      enginesOn: false,
      navLightsOn: false,
      boardingOpen: false,
    };

    if (!this.state.placedVehicles) {
      this.state.placedVehicles = {};
    }
    this.state.placedVehicles[id] = record;

    const placed = this.spawnFromRecord(record);
    this.onShadowsDirty?.();
    return placed;
  }

  rotateVehicle(id: string, deltaRad: number): boolean {
    const vp = this.vehicles.find((v) => v.id === id);
    if (!vp) return false;
    vp.rotationY += deltaRad;
    this.syncRecord(vp);
    this.registerCollider(vp);
    this.onShadowsDirty?.();
    return true;
  }

  toggleStrobes(id: string): boolean {
    const vp = this.vehicles.find((v) => v.id === id);
    if (!vp || !VEHICLE_PROP_SPECS[vp.type].supportsStrobes) return false;
    vp.strobesOn = !vp.strobesOn;
    if (!vp.strobesOn) {
      if (vp.strobeRedMeshes) {
        for (const m of vp.strobeRedMeshes) m.visible = false;
      }
      if (vp.strobeBlueMeshes) {
        for (const m of vp.strobeBlueMeshes) m.visible = false;
      }
    }
    this.syncRecord(vp);
    return vp.strobesOn;
  }

  toggleEngines(id: string): boolean {
    const vp = this.vehicles.find((v) => v.id === id);
    if (!vp || !VEHICLE_PROP_SPECS[vp.type].isFixedWingAircraft) return false;
    vp.enginesOn = !vp.enginesOn;
    this.syncRecord(vp);
    return vp.enginesOn;
  }

  toggleNavLights(id: string): boolean {
    const vp = this.vehicles.find((v) => v.id === id);
    if (!vp || !VEHICLE_PROP_SPECS[vp.type].isFixedWingAircraft) return false;
    vp.navLightsOn = !vp.navLightsOn;
    this.syncRecord(vp);
    return vp.navLightsOn;
  }

  toggleBoarding(id: string): boolean {
    const vp = this.vehicles.find((v) => v.id === id);
    if (!vp || !VEHICLE_PROP_SPECS[vp.type].isFixedWingAircraft) return false;
    vp.boardingOpen = !vp.boardingOpen;
    this.syncRecord(vp);
    return vp.boardingOpen;
  }

  toggleInteriorView(id: string): boolean {
    const vp = this.vehicles.find((v) => v.id === id);
    if (!vp || vp.type !== 'prop_aircraft_atr72_01') return false;
    vp.interiorView = !vp.interiorView;
    return vp.interiorView;
  }

  setInsideCamera(id: string | null): void {
    for (let i = 0; i < this.vehicles.length; i++) {
      const vp = this.vehicles[i]!;
      vp.insideCamera = id !== null && vp.id === id;
    }
  }

  getLatestATR72(): PlacedVehicleProp | null {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const vp = this.vehicles[i]!;
      if (vp.type === 'prop_aircraft_atr72_01') return vp;
    }
    return null;
  }

  findAtPoint(worldPos: Vec2): PlacedVehicleProp | null {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const vp = this.vehicles[i]!;
      const spec = VEHICLE_PROP_SPECS[vp.type];
      const dx = worldPos.x - vp.position.x;
      const dz = worldPos.z - vp.position.z;
      const cos = Math.cos(-vp.rotationY);
      const sin = Math.sin(-vp.rotationY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= spec.halfW + 0.35 && Math.abs(lz) <= spec.halfD + 0.35) {
        return vp;
      }
    }
    return null;
  }

  removeVehicle(id: string): boolean {
    const idx = this.vehicles.findIndex((v) => v.id === id);
    if (idx < 0) return false;
    const vp = this.vehicles[idx]!;
    this.solidRegistry.unregisterBuilding(vp.id);
    vp.group.removeFromParent();
    this.vehicles.splice(idx, 1);
    if (this.state.placedVehicles) {
      delete this.state.placedVehicles[id];
    }
    this.onShadowsDirty?.();
    return true;
  }

  update(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.elapsed += clampedDt;
    const rotAlpha = 1 - Math.exp(-16 * clampedDt);

    if (this.ghostRoot.visible) {
      let diff = (this.previewRotY - this.ghostRoot.rotation.y) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      this.ghostRoot.rotation.y += diff * rotAlpha;
    }

    const strobePhase = this.elapsed % 0.72;
    const redFlash =
      (strobePhase >= 0.0 && strobePhase < 0.09) || (strobePhase >= 0.16 && strobePhase < 0.25);
    const blueFlash =
      (strobePhase >= 0.36 && strobePhase < 0.45) || (strobePhase >= 0.52 && strobePhase < 0.61);

    for (let i = 0; i < this.vehicles.length; i++) {
      const vp = this.vehicles[i]!;
      let diff = (vp.rotationY - vp.group.rotation.y) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 1e-4) {
        vp.group.rotation.y += diff * rotAlpha;
      }

      if (vp.updateAircraft) {
        vp.updateAircraft(clampedDt, this.elapsed, {
          enginesOn: vp.enginesOn,
          navLightsOn: vp.navLightsOn,
          boardingOpen: vp.boardingOpen,
          interiorView: vp.interiorView,
          insideCamera: vp.insideCamera,
        });
      } else if (vp.type === 'prop_vehicle_marine_one_01') {
        vp.updateInstance(this.elapsed);
      } else if (vp.strobesOn) {
        if (vp.strobeRedMeshes) {
          for (let j = 0; j < vp.strobeRedMeshes.length; j++) {
            vp.strobeRedMeshes[j]!.visible = redFlash;
          }
        }
        if (vp.strobeBlueMeshes) {
          for (let j = 0; j < vp.strobeBlueMeshes.length; j++) {
            vp.strobeBlueMeshes[j]!.visible = blueFlash;
          }
        }
      }
    }
  }

  dispose(): void {
    this.clearAllInstances();
    for (const ghost of this.ghostCache.values()) {
      ghost.removeFromParent();
    }
    this.ghostCache.clear();
    this.ghostRoot.removeFromParent();
    this.group.removeFromParent();
    this.ghostValidMat.dispose();
    this.ghostInvalidMat.dispose();
    this.ghostBorderMat.dispose();
    this.ghostBorderLoop.geometry.dispose();
    this.ghostArrowMesh.geometry.dispose();
    this.strobeLedGeo.dispose();
    this.strobeRedMat.dispose();
    this.strobeBlueMat.dispose();
  }

  private clearAllInstances(): void {
    for (const vp of this.vehicles) {
      this.solidRegistry.unregisterBuilding(vp.id);
      vp.group.removeFromParent();
    }
    this.vehicles.length = 0;
  }

  private spawnFromRecord(rec: PlacedVehiclePropRecord): PlacedVehicleProp {
    const built = this.createVehicleModel(rec.type);
    built.group.position.set(rec.x, rec.y, rec.z);
    built.group.rotation.y = rec.rotationY;

    let strobeRedMeshes: THREE.Mesh[] | undefined;
    let strobeBlueMeshes: THREE.Mesh[] | undefined;
    if (VEHICLE_PROP_SPECS[rec.type].supportsStrobes) {
      const isBeast = rec.type === 'prop_vehicle_beast_01';
      const frontY = isBeast ? 0.62 : 0.72;
      const frontZ = isBeast ? 2.24 : 2.02;
      const rearY = isBeast ? 0.96 : 1.18;
      const rearZ = isBeast ? -2.06 : -1.92;

      const fRed = new THREE.Mesh(this.strobeLedGeo, this.strobeRedMat);
      fRed.position.set(-0.2, frontY, frontZ);
      fRed.castShadow = false;
      fRed.receiveShadow = false;
      fRed.visible = rec.strobesOn;

      const fBlue = new THREE.Mesh(this.strobeLedGeo, this.strobeBlueMat);
      fBlue.position.set(0.2, frontY, frontZ);
      fBlue.castShadow = false;
      fBlue.receiveShadow = false;
      fBlue.visible = rec.strobesOn;

      const rRed = new THREE.Mesh(this.strobeLedGeo, this.strobeRedMat);
      rRed.position.set(-0.22, rearY, rearZ);
      rRed.castShadow = false;
      rRed.receiveShadow = false;
      rRed.visible = rec.strobesOn;

      const rBlue = new THREE.Mesh(this.strobeLedGeo, this.strobeBlueMat);
      rBlue.position.set(0.22, rearY, rearZ);
      rBlue.castShadow = false;
      rBlue.receiveShadow = false;
      rBlue.visible = rec.strobesOn;

      built.group.add(fRed, fBlue, rRed, rBlue);
      strobeRedMeshes = [fRed, rRed];
      strobeBlueMeshes = [fBlue, rBlue];
    }

    this.group.add(built.group);

    // Ensure unique counter stays above any restored ID
    const numMatch = /^vehprop_(\d+)$/.exec(rec.id);
    if (numMatch) {
      const n = Number(numMatch[1]);
      if (Number.isFinite(n) && n >= vehiclePropCounter) {
        vehiclePropCounter = n + 1;
      }
    }

    const placed: PlacedVehicleProp = {
      id: rec.id,
      type: rec.type,
      position: { x: rec.x, y: rec.y, z: rec.z },
      rotationY: rec.rotationY,
      strobesOn: rec.strobesOn,
      enginesOn: rec.enginesOn ?? false,
      navLightsOn: rec.navLightsOn ?? false,
      boardingOpen: rec.boardingOpen ?? false,
      interiorView: false,
      insideCamera: false,
      group: built.group,
      updateInstance: built.update,
      updateAircraft: built.updateAircraft,
      strobeRedMeshes,
      strobeBlueMeshes,
    };
    this.vehicles.push(placed);
    this.registerCollider(placed);
    return placed;
  }

  private createVehicleModel(type: VehiclePropType): {
    group: THREE.Group;
    update: (elapsed: number) => void;
    updateAircraft?: (dt: number, elapsed: number, state: AircraftAnimState) => void;
  } {
    if (type === 'prop_vehicle_beast_01') {
      const inst = createPresidentialLimousine();
      return { group: inst.group, update: (t) => inst.update(t) };
    }
    if (type === 'prop_vehicle_suburban_01') {
      const inst = createSecretServiceSuburban({ enableEcmRoof: true, enableStrobes: false });
      return { group: inst.group, update: (t) => inst.update(t, false) };
    }
    if (type === 'prop_aircraft_atr72_01') {
      const inst = createATR72Aircraft();
      return { group: inst.group, update: () => {}, updateAircraft: inst.update };
    }
    if (type === 'prop_aircraft_a320_01') {
      const inst = createCodeCAirlinerAircraft();
      return { group: inst.group, update: () => {}, updateAircraft: inst.update };
    }
    if (type === 'prop_aircraft_c130_01') {
      const inst = createC130HerculesAircraft();
      return { group: inst.group, update: () => {}, updateAircraft: inst.update };
    }
    if (type === 'prop_aircraft_private_jet_01') {
      const inst = createPrivateJetAircraft();
      return { group: inst.group, update: () => {}, updateAircraft: inst.update };
    }
    if (type === 'prop_aircraft_charter_01') {
      const inst = createCharterPlaneAircraft();
      return { group: inst.group, update: () => {}, updateAircraft: inst.update };
    }
    const inst = createMarineOneHelicopter({ includeMarineSentry: false });
    return { group: inst.group, update: (t) => inst.update(t) };
  }

  private getOrCreateGhost(type: VehiclePropType): THREE.Group {
    const existing = this.ghostCache.get(type);
    if (existing) return existing;

    const built = this.createVehicleModel(type);
    const ghost = built.group;
    ghost.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.material = this.ghostValidMat;
      }
    });
    ghost.visible = false;
    this.ghostRoot.add(ghost);
    this.ghostCache.set(type, ghost);
    return ghost;
  }

  private findNearestRoadInfo(
    pos: Vec2,
  ): { dist: number; halfAsphalt: number; heading: number } | null {
    let bestDist = Infinity;
    let bestHalfAsphalt = 3.6;
    let bestHeading = 0;

    for (const seg of Object.values(this.state.segments)) {
      const samples = sampleSegmentCenterline(seg, this.state.nodes, 2.5);
      const halfAsphalt = Math.max(2.4, seg.width * 0.5 - 1.2);
      for (const s of samples) {
        const d = Math.hypot(pos.x - s.pos.x, pos.z - s.pos.z);
        if (d < bestDist) {
          bestDist = d;
          bestHalfAsphalt = halfAsphalt;
          bestHeading = Math.atan2(s.tangent.x, s.tangent.z);
        }
      }
    }

    return Number.isFinite(bestDist)
      ? { dist: bestDist, halfAsphalt: bestHalfAsphalt, heading: bestHeading }
      : null;
  }

  private checkValid(pos: Vec2, rotY: number, spec: VehiclePropSpec): boolean {
    if (this.solidRegistry.overlapsAnyBox2D(pos.x, pos.z, rotY, spec.halfW, spec.halfD)) {
      return false;
    }
    if (this.solidRegistry.containsPoint2D(pos.x, pos.z, Math.min(spec.halfW, spec.halfD))) {
      return false;
    }
    const cosA = Math.cos(rotY);
    const sinA = Math.sin(rotY);
    for (const other of this.vehicles) {
      const oSpec = VEHICLE_PROP_SPECS[other.type];
      if (
        this.obbOverlap2D(
          pos.x,
          pos.z,
          cosA,
          sinA,
          spec.halfW,
          spec.halfD,
          other.position.x,
          other.position.z,
          Math.cos(other.rotationY),
          Math.sin(other.rotationY),
          oSpec.halfW,
          oSpec.halfD,
        )
      ) {
        return false;
      }
    }
    return true;
  }

  private obbOverlap2D(
    ax: number,
    az: number,
    acos: number,
    asin: number,
    ahw: number,
    ahd: number,
    bx: number,
    bz: number,
    bcos: number,
    bsin: number,
    bhw: number,
    bhd: number,
  ): boolean {
    const dx = bx - ax;
    const dz = bz - az;
    // Test A's local X & Z axes and B's local X & Z axes
    const axes: readonly [number, number][] = [
      [acos, -asin],
      [asin, acos],
      [bcos, -bsin],
      [bsin, bcos],
    ];
    for (let i = 0; i < 4; i++) {
      const [ux, uz] = axes[i]!;
      const dist = Math.abs(dx * ux + dz * uz);
      const projA =
        ahw * Math.abs(acos * ux - asin * uz) + ahd * Math.abs(asin * ux + acos * uz);
      const projB =
        bhw * Math.abs(bcos * ux - bsin * uz) + bhd * Math.abs(bsin * ux + bcos * uz);
      if (dist >= projA + projB) {
        return false;
      }
    }
    return true;
  }

  private registerCollider(vp: PlacedVehicleProp): void {
    const spec = VEHICLE_PROP_SPECS[vp.type];
    this.solidRegistry.unregisterBuilding(vp.id);
    this.solidRegistry.addBox({
      id: `${vp.id}_body`,
      buildingId: vp.id,
      cx: vp.position.x,
      cz: vp.position.z,
      halfW: spec.halfW,
      halfD: spec.halfD,
      minY: vp.position.y,
      maxY: vp.position.y + spec.maxY,
      cosY: Math.cos(vp.rotationY),
      sinY: Math.sin(vp.rotationY),
      cameraSolid: false,
    });
  }

  private syncRecord(vp: PlacedVehicleProp): void {
    if (!this.state.placedVehicles) {
      this.state.placedVehicles = {};
    }
    this.state.placedVehicles[vp.id] = {
      id: vp.id,
      type: vp.type,
      x: vp.position.x,
      y: vp.position.y,
      z: vp.position.z,
      rotationY: vp.rotationY,
      strobesOn: vp.strobesOn,
      enginesOn: vp.enginesOn,
      navLightsOn: vp.navLightsOn,
      boardingOpen: vp.boardingOpen,
    };
  }
}
