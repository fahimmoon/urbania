import * as THREE from 'three';
import type { CityState, LifecycleModule, Vec2 } from '../../core/types';
import { sampleSegmentCenterline } from '../../roads/RoadGraph';
import type { SolidColliderRegistry } from '../collision/SolidColliderRegistry';
import {
  createSecurityWatchtowerProp,
  type SecurityWatchtowerInstance,
  type WatchtowerAlertMode,
} from './SecurityWatchtowerProp';

export interface PlacedWatchtower {
  id: string;
  position: Vec2;
  rotationY: number;
  instance: SecurityWatchtowerInstance;
}

let towerCounter = 1;

/**
 * Manages free placement, smooth damped rotation, OBB collision validation,
 * SolidColliderRegistry registration, animation, and inspection for `prop_security_watchtower_01`.
 */
export class WatchtowerManager implements LifecycleModule {
  readonly towers: PlacedWatchtower[] = [];
  readonly group = new THREE.Group();

  private readonly state: CityState;
  private readonly solidRegistry: SolidColliderRegistry;

  private readonly ghostGroup = new THREE.Group();
  private readonly ghostMat: THREE.MeshBasicMaterial;
  private readonly borderMat: THREE.LineBasicMaterial;
  private readonly padMesh: THREE.Mesh;
  private readonly borderLoop: THREE.LineLoop;
  private readonly arrowMesh: THREE.Mesh;

  private previewValid = false;
  private previewPos: Vec2 = { x: 0, z: 0 };
  private previewRotY = 0;
  private elapsed = 0;

  constructor(
    parentScene: THREE.Scene,
    state: CityState,
    solidRegistry: SolidColliderRegistry,
  ) {
    this.state = state;
    this.solidRegistry = solidRegistry;

    this.group.name = 'security-watchtowers';
    parentScene.add(this.group);

    this.ghostMat = new THREE.MeshBasicMaterial({
      color: 0x34c759,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.borderMat = new THREE.LineBasicMaterial({ color: 0x34c759, transparent: true, opacity: 0.9 });

    const hw = 2.0;
    const padGeo = new THREE.PlaneGeometry(4.0, 4.0);
    padGeo.rotateX(-Math.PI / 2);
    this.padMesh = new THREE.Mesh(padGeo, this.ghostMat);
    this.padMesh.position.y = 0.14;

    const borderGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-hw, 0.16, -hw),
      new THREE.Vector3(hw, 0.16, -hw),
      new THREE.Vector3(hw, 0.16, hw),
      new THREE.Vector3(-hw, 0.16, hw),
    ]);
    this.borderLoop = new THREE.LineLoop(borderGeo, this.borderMat);

    const arrowGeo = new THREE.ConeGeometry(0.55, 1.2, 3);
    arrowGeo.rotateX(Math.PI / 2);
    this.arrowMesh = new THREE.Mesh(arrowGeo, this.ghostMat);
    this.arrowMesh.position.set(0, 0.2, 1.35);

    this.ghostGroup.add(this.padMesh, this.borderLoop, this.arrowMesh);
    this.ghostGroup.visible = false;
    parentScene.add(this.ghostGroup);
  }

  init(): void {}

  rotatePreview(deltaRad: number): void {
    this.previewRotY += deltaRad;
    this.previewValid = this.checkValid(this.previewPos, this.previewRotY);
    const color = this.previewValid ? 0x34c759 : 0xe5484d;
    this.ghostMat.color.setHex(color);
    this.borderMat.color.setHex(color);
  }

  hidePreview(): void {
    this.ghostGroup.visible = false;
    this.previewValid = false;
  }

  updatePreview(cursor: Vec2): void {
    this.previewPos.x = cursor.x;
    this.previewPos.z = cursor.z;
    this.previewValid = this.checkValid(this.previewPos, this.previewRotY);
    const color = this.previewValid ? 0x34c759 : 0xe5484d;
    this.ghostMat.color.setHex(color);
    this.borderMat.color.setHex(color);
    this.ghostGroup.position.set(this.previewPos.x, 0, this.previewPos.z);
    if (!this.ghostGroup.visible) {
      this.ghostGroup.rotation.y = this.previewRotY;
    }
    this.ghostGroup.visible = true;
  }

  tryPlaceAtPreview(): PlacedWatchtower | null {
    if (!this.previewValid) return null;
    const cost = 1200;
    if (this.state.metrics.funds < cost) return null;
    this.state.metrics.funds -= cost;

    const instance = createSecurityWatchtowerProp();
    instance.group.position.set(this.previewPos.x, 0, this.previewPos.z);
    instance.group.rotation.y = this.previewRotY;
    this.group.add(instance.group);

    const id = `wt_${towerCounter++}`;
    const placed: PlacedWatchtower = {
      id,
      position: { x: this.previewPos.x, z: this.previewPos.z },
      rotationY: this.previewRotY,
      instance,
    };
    this.towers.push(placed);
    this.registerCollider(placed);
    return placed;
  }

  rotateTower90(id: string): boolean {
    const tw = this.towers.find((t) => t.id === id);
    if (!tw) return false;
    tw.rotationY += Math.PI / 2;
    this.registerCollider(tw);
    return true;
  }

  toggleSearchlight(id: string): void {
    const tw = this.towers.find((t) => t.id === id);
    if (!tw) return;
    tw.instance.setSearchlightEnabled(!tw.instance.isSearchlightEnabled());
  }

  toggleAlertMode(id: string): void {
    const tw = this.towers.find((t) => t.id === id);
    if (!tw) return;
    const next: WatchtowerAlertMode =
      tw.instance.getAlertMode() === 'normal' ? 'high_alert' : 'normal';
    tw.instance.setAlertMode(next);
  }

  findAtPoint(worldPos: Vec2): PlacedWatchtower | null {
    for (const tw of this.towers) {
      const dx = worldPos.x - tw.position.x;
      const dz = worldPos.z - tw.position.z;
      const cos = Math.cos(-tw.rotationY);
      const sin = Math.sin(-tw.rotationY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= 2.2 && Math.abs(lz) <= 2.2) {
        return tw;
      }
    }
    return null;
  }

  removeTower(id: string): boolean {
    const idx = this.towers.findIndex((t) => t.id === id);
    if (idx < 0) return false;
    const tw = this.towers[idx]!;
    this.solidRegistry.unregisterBuilding(tw.id);
    tw.instance.group.removeFromParent();
    tw.instance.dispose();
    this.towers.splice(idx, 1);
    return true;
  }

  update(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.elapsed += clampedDt;
    const rotAlpha = 1 - Math.exp(-16 * clampedDt);
    if (this.ghostGroup.visible) {
      let diff = (this.previewRotY - this.ghostGroup.rotation.y) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      this.ghostGroup.rotation.y += diff * rotAlpha;
    }
    for (let i = 0; i < this.towers.length; i++) {
      const tw = this.towers[i]!;
      let diff = (tw.rotationY - tw.instance.group.rotation.y) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 1e-4) {
        tw.instance.group.rotation.y += diff * rotAlpha;
      }
      tw.instance.update(clampedDt, this.elapsed);
    }
  }

  dispose(): void {
    for (const tw of this.towers) {
      this.solidRegistry.unregisterBuilding(tw.id);
      tw.instance.group.removeFromParent();
      tw.instance.dispose();
    }
    this.towers.length = 0;
    this.ghostGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineLoop) {
        obj.geometry.dispose();
      }
    });
    this.ghostMat.dispose();
    this.borderMat.dispose();
    this.ghostGroup.removeFromParent();
    this.group.removeFromParent();
  }

  private checkValid(pos: Vec2, rotY: number): boolean {
    if (this.solidRegistry.overlapsAnyLot2D(pos.x, pos.z, rotY, 1.95, 1.95)) {
      return false;
    }
    if (this.solidRegistry.containsPoint2D(pos.x, pos.z, 1.95)) {
      return false;
    }
    for (const other of this.towers) {
      if (Math.hypot(pos.x - other.position.x, pos.z - other.position.z) < 4.2) {
        return false;
      }
    }
    for (const seg of Object.values(this.state.segments)) {
      const samples = sampleSegmentCenterline(seg, this.state.nodes, 3.0);
      for (const s of samples) {
        if (Math.hypot(pos.x - s.pos.x, pos.z - s.pos.z) < seg.width * 0.5 + 1.9) {
          return false;
        }
      }
    }
    return true;
  }

  private registerCollider(tw: PlacedWatchtower): void {
    this.solidRegistry.unregisterBuilding(tw.id);
    const cosY = Math.cos(tw.rotationY);
    const sinY = Math.sin(tw.rotationY);
    this.solidRegistry.addBox({
      id: `${tw.id}_main`,
      buildingId: tw.id,
      cx: tw.position.x,
      cz: tw.position.z,
      halfW: 1.9,
      halfD: 1.9,
      minY: 0,
      maxY: 6.4,
      cosY,
      sinY,
      cameraSolid: true,
    });
  }
}
