import * as THREE from 'three';
import type { CityState, LifecycleModule, Vec2 } from '../../core/types';
import {
  ROAD_2LANE_CARRIAGEWAY_WIDTH,
  ROAD_2LANE_TOTAL_WIDTH,
  chunkKeyForPoint,
  getRoadSpec,
  sampleSegmentCenterline,
  type RoadGraph,
} from '../../roads/RoadGraph';
import type { SolidColliderRegistry } from '../collision/SolidColliderRegistry';
import {
  createRoadSecurityCheckpoint,
  type CheckpointMode,
  type RoadSecurityCheckpointInstance,
} from './RoadSecurityCheckpoint';

export interface PlacedRoadCheckpoint {
  id: string;
  position: Vec2;
  rotationY: number;
  asphaltWidth: number;
  totalWidth: number;
  roadSegmentId: string;
  chunkKey: string;
  instance: RoadSecurityCheckpointInstance;
}

let checkpointCounter = 1;

/**
 * Manages placement, road-centerline snapping, 180-deg flipping, roadside prop
 * suppression, SolidColliderRegistry sync, animation, and inspection of `prop_road_checkpoint_01`.
 */
export class RoadCheckpointManager implements LifecycleModule {
  readonly checkpoints: PlacedRoadCheckpoint[] = [];
  readonly group = new THREE.Group();

  private readonly state: CityState;
  private readonly roadGraph: RoadGraph;
  private readonly solidRegistry: SolidColliderRegistry;
  private onChanged: ((dirtyChunks: string[]) => void) | null = null;

  private readonly ghostGroup = new THREE.Group();
  private readonly ghostMat: THREE.MeshBasicMaterial;
  private readonly borderMat: THREE.LineBasicMaterial;
  private readonly padMesh: THREE.Mesh;
  private readonly borderLoop: THREE.LineLoop;
  private readonly arrowMesh: THREE.Mesh;

  private previewValid = false;
  private previewPos: Vec2 = { x: 0, z: 0 };
  private previewRotY = 0;
  private previewAsphaltW = ROAD_2LANE_CARRIAGEWAY_WIDTH;
  private previewTotalW = ROAD_2LANE_TOTAL_WIDTH;
  private previewSegId: string | null = null;
  private previewChunkKey = '';
  private flip180 = false;
  private elapsed = 0;

  constructor(
    parentScene: THREE.Scene,
    state: CityState,
    roadGraph: RoadGraph,
    solidRegistry: SolidColliderRegistry,
  ) {
    this.state = state;
    this.roadGraph = roadGraph;
    this.solidRegistry = solidRegistry;

    this.group.name = 'road-checkpoints';
    parentScene.add(this.group);

    this.ghostMat = new THREE.MeshBasicMaterial({
      color: 0x34c759,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.borderMat = new THREE.LineBasicMaterial({ color: 0x34c759, transparent: true, opacity: 0.9 });

    const hw = ROAD_2LANE_TOTAL_WIDTH * 0.5;
    const hd = 3.5;
    const padGeo = new THREE.PlaneGeometry(ROAD_2LANE_TOTAL_WIDTH, 7.0);
    padGeo.rotateX(-Math.PI / 2);
    this.padMesh = new THREE.Mesh(padGeo, this.ghostMat);
    this.padMesh.position.y = 0.14;

    const borderGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-hw, 0.16, -hd),
      new THREE.Vector3(hw, 0.16, -hd),
      new THREE.Vector3(hw, 0.16, hd),
      new THREE.Vector3(-hw, 0.16, hd),
    ]);
    this.borderLoop = new THREE.LineLoop(borderGeo, this.borderMat);

    const arrowGeo = new THREE.ConeGeometry(0.7, 1.5, 3);
    arrowGeo.rotateX(Math.PI / 2);
    this.arrowMesh = new THREE.Mesh(arrowGeo, this.ghostMat);
    this.arrowMesh.position.set(hw - 1.2, 0.2, 2.2);

    this.ghostGroup.add(this.padMesh, this.borderLoop, this.arrowMesh);
    this.ghostGroup.visible = false;
    parentScene.add(this.ghostGroup);
  }

  setOnChanged(cb: (dirtyChunks: string[]) => void): void {
    this.onChanged = cb;
  }

  init(): void {}

  toggleFlip(): void {
    this.flip180 = !this.flip180;
    this.previewRotY += Math.PI;
  }

  flipCheckpoint180(id: string): boolean {
    const cp = this.checkpoints.find((c) => c.id === id);
    if (!cp) return false;
    cp.rotationY += Math.PI;
    this.syncColliders(cp);
    this.onChanged?.([cp.chunkKey]);
    return true;
  }

  hidePreview(): void {
    this.ghostGroup.visible = false;
    this.previewValid = false;
  }

  updatePreview(cursor: Vec2): void {
    const hit = this.roadGraph.findClosestSegment(cursor, 12.0);
    let valid = false;

    if (hit && !hit.segment.controlPoint) {
      const seg = hit.segment;
      const samples = sampleSegmentCenterline(seg, this.state.nodes, 2.0);
      const idx = Math.min(samples.length - 1, Math.max(0, Math.round(hit.t * (samples.length - 1))));
      const sample = samples[idx];
      const startNode = this.state.nodes[seg.startNodeId];
      const endNode = this.state.nodes[seg.endNodeId];

      if (sample && startNode && endNode) {
        this.previewPos.x = hit.point.x;
        this.previewPos.z = hit.point.z;
        this.previewRotY =
          Math.atan2(sample.tangent.x, sample.tangent.z) + (this.flip180 ? Math.PI : 0);
        this.previewAsphaltW = getRoadSpec(seg.roadType).carriagewayWidth;
        this.previewTotalW = seg.width;
        this.previewSegId = seg.id;
        this.previewChunkKey = seg.chunkKey;

        const dStart = Math.hypot(hit.point.x - startNode.position.x, hit.point.z - startNode.position.z);
        const dEnd = Math.hypot(hit.point.x - endNode.position.x, hit.point.z - endNode.position.z);
        let clearOther = true;
        for (const cp of this.checkpoints) {
          if (Math.hypot(hit.point.x - cp.position.x, hit.point.z - cp.position.z) < 10.0) {
            clearOther = false;
            break;
          }
        }
        valid = dStart >= 6.0 && dEnd >= 6.0 && clearOther;
      }
    } else {
      this.previewPos.x = cursor.x;
      this.previewPos.z = cursor.z;
      this.previewRotY = this.flip180 ? Math.PI : 0;
      this.previewSegId = null;
    }

    this.previewValid = valid;
    const color = valid ? 0x34c759 : 0xe5484d;
    this.ghostMat.color.setHex(color);
    this.borderMat.color.setHex(color);
    this.ghostGroup.position.set(this.previewPos.x, 0, this.previewPos.z);
    if (!this.ghostGroup.visible) {
      this.ghostGroup.rotation.y = this.previewRotY;
    }
    this.ghostGroup.visible = true;
  }

  tryPlaceAtPreview(): PlacedRoadCheckpoint | null {
    if (!this.previewValid || !this.previewSegId) {
      return null;
    }
    const cost = 800;
    if (this.state.metrics.funds < cost) {
      return null;
    }
    this.state.metrics.funds -= cost;

    const instance = createRoadSecurityCheckpoint({
      asphaltWidth: this.previewAsphaltW,
      totalWidth: this.previewTotalW,
    });
    instance.group.position.set(this.previewPos.x, 0, this.previewPos.z);
    instance.group.rotation.y = this.previewRotY;
    this.group.add(instance.group);

    const id = `chk_${checkpointCounter++}`;
    const placed: PlacedRoadCheckpoint = {
      id,
      position: { x: this.previewPos.x, z: this.previewPos.z },
      rotationY: this.previewRotY,
      asphaltWidth: this.previewAsphaltW,
      totalWidth: this.previewTotalW,
      roadSegmentId: this.previewSegId,
      chunkKey: this.previewChunkKey || chunkKeyForPoint(this.previewPos),
      instance,
    };
    this.checkpoints.push(placed);
    this.syncColliders(placed);
    this.onChanged?.([placed.chunkKey]);
    return placed;
  }

  setMode(id: string, mode: CheckpointMode): void {
    const cp = this.checkpoints.find((c) => c.id === id);
    if (!cp) return;
    cp.instance.setMode(mode);
    this.syncBarrierCollider(cp);
  }

  toggleBoom(id: string): void {
    const cp = this.checkpoints.find((c) => c.id === id);
    cp?.instance.toggleBoom();
  }

  findAtPoint(worldPos: Vec2): PlacedRoadCheckpoint | null {
    for (const cp of this.checkpoints) {
      const dx = worldPos.x - cp.position.x;
      const dz = worldPos.z - cp.position.z;
      const cos = Math.cos(-cp.rotationY);
      const sin = Math.sin(-cp.rotationY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= cp.totalWidth * 0.5 + 1.0 && Math.abs(lz) <= 4.0) {
        return cp;
      }
    }
    return null;
  }

  removeCheckpoint(id: string): boolean {
    const idx = this.checkpoints.findIndex((c) => c.id === id);
    if (idx < 0) return false;
    const cp = this.checkpoints[idx]!;
    this.solidRegistry.unregisterBuilding(cp.id);
    cp.instance.group.removeFromParent();
    cp.instance.dispose();
    this.checkpoints.splice(idx, 1);
    this.onChanged?.([cp.chunkKey]);
    return true;
  }

  isBlockedByCheckpoint(worldX: number, worldZ: number, extraMargin: number): boolean {
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i]!;
      const dx = worldX - cp.position.x;
      const dz = worldZ - cp.position.z;
      const cos = Math.cos(-cp.rotationY);
      const sin = Math.sin(-cp.rotationY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const halfW = cp.totalWidth * 0.5 + 1.75 + extraMargin;
      const halfD = 4.5 + extraMargin;
      if (Math.abs(lx) <= halfW && Math.abs(lz) <= halfD) {
        return true;
      }
    }
    return false;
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
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i]!;
      let diff = (cp.rotationY - cp.instance.group.rotation.y) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 1e-4) {
        cp.instance.group.rotation.y += diff * rotAlpha;
      }
      cp.instance.update(clampedDt, this.elapsed);
    }
  }

  dispose(): void {
    for (const cp of this.checkpoints) {
      this.solidRegistry.unregisterBuilding(cp.id);
      cp.instance.group.removeFromParent();
      cp.instance.dispose();
    }
    this.checkpoints.length = 0;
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

  private syncColliders(cp: PlacedRoadCheckpoint): void {
    this.solidRegistry.unregisterBuilding(cp.id);
    const cosY = Math.cos(cp.rotationY);
    const sinY = Math.sin(cp.rotationY);
    const halfRoad = cp.asphaltWidth * 0.5;
    const halfTotal = cp.totalWidth * 0.5;

    const addLocal = (suffix: string, lx: number, lz: number, hw: number, hd: number, maxY: number, cam = true) => {
      this.solidRegistry.addBox({
        id: `${cp.id}_${suffix}`,
        buildingId: cp.id,
        cx: cp.position.x + lx * cosY + lz * sinY,
        cz: cp.position.z - lx * sinY + lz * cosY,
        halfW: hw,
        halfD: hd,
        minY: 0,
        maxY,
        cosY,
        sinY,
        cameraSolid: cam,
      });
    };

    // 4 Limestone Gate Piers + Guardhouse Booth
    addLocal('pier_il', -(halfRoad + 0.48), 0, 0.5, 0.5, 3.3);
    addLocal('pier_ir', halfRoad + 0.48, 0, 0.5, 0.5, 3.3);
    addLocal('pier_ol', -(halfTotal + 0.15), 0, 0.42, 0.42, 3.1);
    addLocal('pier_or', halfTotal + 0.15, 0, 0.42, 0.42, 3.1);
    addLocal('guardhouse', halfRoad + 1.55, 2.45, 1.35, 2.15, 3.3);

    this.syncBarrierCollider(cp);
  }

  private syncBarrierCollider(cp: PlacedRoadCheckpoint): void {
    const barrierId = `${cp.id}_barrier`;
    this.solidRegistry.removeBoxById(barrierId);
    if (cp.instance.getMode() === 'lockdown') {
      const cosY = Math.cos(cp.rotationY);
      const sinY = Math.sin(cp.rotationY);
      this.solidRegistry.addBox({
        id: barrierId,
        buildingId: cp.id,
        cx: cp.position.x,
        cz: cp.position.z,
        halfW: cp.asphaltWidth * 0.5,
        halfD: 1.4,
        minY: 0,
        maxY: 2.3,
        cosY,
        sinY,
        cameraSolid: false,
      });
    }
  }
}
