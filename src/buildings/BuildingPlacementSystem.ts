import * as THREE from 'three';
import { BUILDING_SPECS, URBANIA_HOME_01_SPEC } from '../assets/buildings';
import type { CityState, LifecycleModule, Vec2 } from '../core/types';
import {
  createAirportTerminalBuilding,
  type AirportTerminalController,
} from '../game/buildings/AirportTerminalBuilding';
import { createBlairHouseBuilding } from '../game/buildings/BlairHouseBuilding';
import { createEisenhowerBuilding } from '../game/buildings/EisenhowerBuilding';
import type { SolidColliderRegistry } from '../game/collision/SolidColliderRegistry';
import {
  ROAD_2LANE_TOTAL_WIDTH,
  sampleSegmentCenterline,
  type RoadGraph,
} from '../roads/RoadGraph';
import { URBANIA_THEME } from '../theme/UrbaniaTheme';
import type { BuildingConstructionSystem } from './BuildingConstructionSystem';
import type { BuildingSpec, PlacedBuilding } from './BuildingTypes';
import { createModernSteppedHome } from './models/ModernSteppedHome';
import type { WhiteHouseSecurityController } from './models/whitehouse/SecurityCheckpoints';
import { createWhiteHouseComplex } from './models/whitehouse/WhiteHouseComplex';

let buildingIdCounter = 1;

/**
 * Handles road-side flush snapping, 2D OBB collision checking against roads and
 * existing buildings, green/red ghost preview, placement, and building picking.
 */
export class BuildingPlacementSystem implements LifecycleModule {
  readonly buildings: PlacedBuilding[] = [];
  readonly buildingsGroup = new THREE.Group();

  private readonly state: CityState;
  private readonly roadGraph: RoadGraph;
  private readonly construction: BuildingConstructionSystem;

  private readonly ghostGroup = new THREE.Group();
  private readonly ghostMat: THREE.MeshBasicMaterial;
  private readonly borderMat: THREE.LineBasicMaterial;
  private readonly arrowMat: THREE.MeshBasicMaterial;
  private padMesh: THREE.Mesh;
  private borderLoop: THREE.LineLoop;
  private arrowMesh: THREE.Mesh;
  private readonly roadSnapLine: THREE.Line;
  private readonly roadSnapAttr: THREE.BufferAttribute;
  private activeGhostSpecId = '';
  private animClock = 0;

  private previewValid = false;
  private previewPos: Vec2 = { x: 0, z: 0 };
  private previewRotY = 0;
  private manualRotOffset = 0;
  private previewRoadSegId: string | null = null;
  private onBuildingsChanged: (() => void) | null = null;
  private solidRegistry: SolidColliderRegistry | null = null;

  constructor(
    parentScene: THREE.Scene,
    state: CityState,
    roadGraph: RoadGraph,
    construction: BuildingConstructionSystem,
  ) {
    this.state = state;
    this.roadGraph = roadGraph;
    this.construction = construction;

    this.buildingsGroup.name = 'placed-buildings';
    parentScene.add(this.buildingsGroup);

    this.ghostMat = new THREE.MeshBasicMaterial({
      color: 0x2ecc71,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.borderMat = new THREE.LineBasicMaterial({
      color: 0x2ecc71,
      transparent: true,
      opacity: 0.92,
    });
    this.arrowMat = new THREE.MeshBasicMaterial({
      color: 0x2ecc71,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });

    const hw = URBANIA_HOME_01_SPEC.lotWidth * 0.5;
    const hd = URBANIA_HOME_01_SPEC.lotDepth * 0.5;
    const padGeo = new THREE.PlaneGeometry(
      URBANIA_HOME_01_SPEC.lotWidth,
      URBANIA_HOME_01_SPEC.lotDepth,
    );
    padGeo.rotateX(-Math.PI / 2);
    this.padMesh = new THREE.Mesh(padGeo, this.ghostMat);
    this.padMesh.position.y = 0.09;

    const borderPts = [
      new THREE.Vector3(-hw, 0.11, -hd),
      new THREE.Vector3(hw, 0.11, -hd),
      new THREE.Vector3(hw, 0.11, hd),
      new THREE.Vector3(-hw, 0.11, hd),
    ];
    const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
    this.borderLoop = new THREE.LineLoop(borderGeo, this.borderMat);

    // Front (+Z) arrow indicator showing road-facing orientation
    const arrowGeo = new THREE.ConeGeometry(0.9, 2.0, 3);
    arrowGeo.rotateX(Math.PI / 2);
    this.arrowMesh = new THREE.Mesh(arrowGeo, this.arrowMat);
    this.arrowMesh.position.set(0, 0.14, hd - 1.2);

    this.activeGhostSpecId = URBANIA_HOME_01_SPEC.id;
    this.ghostGroup.add(this.padMesh, this.borderLoop, this.arrowMesh);
    this.ghostGroup.visible = false;
    parentScene.add(this.ghostGroup);

    const snapGeo = new THREE.BufferGeometry();
    this.roadSnapAttr = new THREE.BufferAttribute(new Float32Array(6), 3);
    this.roadSnapAttr.setUsage(THREE.DynamicDrawUsage);
    snapGeo.setAttribute('position', this.roadSnapAttr);
    const snapMat = new THREE.LineBasicMaterial({
      color: 0xa8ffd4,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    this.roadSnapLine = new THREE.Line(snapGeo, snapMat);
    this.roadSnapLine.visible = false;
    this.roadSnapLine.frustumCulled = false;
    parentScene.add(this.roadSnapLine);
  }

  setOnBuildingsChanged(cb: (() => void) | null): void {
    this.onBuildingsChanged = cb;
  }

  setSolidRegistry(registry: SolidColliderRegistry): void {
    this.solidRegistry = registry;
  }

  init(): void {}

  update(dt: number): void {
    if (dt <= 0) return;
    const clampedDt = Math.min(dt, 0.05);
    this.animClock += clampedDt;
    const t = (this.animClock * 0.55) % 1;
    const s = 0.7 + t * 1.45;
    const sway = Math.sin(this.animClock * 2.2) * 0.18;
    const rotAlpha = 1 - Math.exp(-16 * clampedDt);

    if (this.ghostGroup.visible) {
      this.ghostGroup.rotation.y = lerpAngle(
        this.ghostGroup.rotation.y,
        this.previewRotY,
        rotAlpha,
      );
    }

    for (const b of this.buildings) {
      if (Math.abs(b.rootGroup.rotation.y - b.rotationY) > 1e-4) {
        b.rootGroup.rotation.y = lerpAngle(b.rootGroup.rotation.y, b.rotationY, rotAlpha);
      }
      if (b.stage !== 'complete') continue;
      const ripple = b.rootGroup.userData['rippleRing'] as THREE.Mesh | undefined;
      if (ripple) {
        ripple.scale.set(s, s, 1);
      }
      const windsock = b.rootGroup.userData['windsock'] as THREE.Group | undefined;
      if (windsock) {
        windsock.rotation.y = sway;
      }
      const secCtrl = b.rootGroup.userData['securityController'] as WhiteHouseSecurityController | undefined;
      if (secCtrl) {
        secCtrl.update(clampedDt);
      }
      const onUpdate = b.rootGroup.userData['onUpdate'] as ((elapsed: number) => void) | undefined;
      if (onUpdate) {
        onUpdate(this.animClock);
      }
      const termCtrl = b.rootGroup.userData['terminalController'] as AirportTerminalController | undefined;
      if (termCtrl) {
        termCtrl.update(clampedDt);
      }
    }
  }

  rotatePreview(deltaRad: number): void {
    this.manualRotOffset += deltaRad;
    this.previewRotY += deltaRad;
    const spec = this.getActiveSpec();
    this.previewValid =
      (this.previewRoadSegId !== null || this.manualRotOffset !== 0) &&
      !this.checkObbCollision(
        this.previewPos,
        this.previewRotY,
        spec.lotWidth,
        spec.lotDepth,
        this.previewRoadSegId,
      );
    const statusColor = this.previewValid ? 0x34c759 : 0xe5484d;
    this.ghostMat.color.setHex(statusColor);
    this.borderMat.color.setHex(statusColor);
  }

  resetPreviewRotation(): void {
    this.manualRotOffset = 0;
  }

  rotateBuilding90(buildingId: string): boolean {
    const b = this.buildings.find((x) => x.id === buildingId);
    if (!b) return false;
    b.rotationY += Math.PI / 2;
    this.solidRegistry?.registerBuilding(b);
    this.onBuildingsChanged?.();
    return true;
  }

  private getActiveSpec(): BuildingSpec {
    const id = this.state.selectedBuildingCatalogId ?? URBANIA_HOME_01_SPEC.id;
    return BUILDING_SPECS[id] ?? URBANIA_HOME_01_SPEC;
  }

  private syncGhostSize(spec: BuildingSpec): void {
    if (this.activeGhostSpecId === spec.id) return;
    this.activeGhostSpecId = spec.id;

    this.padMesh.geometry.dispose();
    const padGeo = new THREE.PlaneGeometry(spec.lotWidth, spec.lotDepth);
    padGeo.rotateX(-Math.PI / 2);
    this.padMesh.geometry = padGeo;

    const hw = spec.lotWidth * 0.5;
    const hd = spec.lotDepth * 0.5;
    this.borderLoop.geometry.dispose();
    this.borderLoop.geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-hw, 0.11, -hd),
      new THREE.Vector3(hw, 0.11, -hd),
      new THREE.Vector3(hw, 0.11, hd),
      new THREE.Vector3(-hw, 0.11, hd),
    ]);
    this.arrowMesh.position.set(0, 0.14, hd - 1.2);
  }

  hidePreview(): void {
    this.ghostGroup.visible = false;
    this.roadSnapLine.visible = false;
    this.previewValid = false;
  }

  updatePreview(cursor: Vec2): void {
    const spec = this.getActiveSpec();
    this.syncGhostSize(spec);
    const hit = this.roadGraph.findClosestSegment(cursor, 24.0);

    if (hit) {
      const seg = hit.segment;
      const samples = sampleSegmentCenterline(seg, this.state.nodes, 2.5);
      const sampleIdx = Math.min(
        samples.length - 1,
        Math.max(0, Math.round(hit.t * (samples.length - 1))),
      );
      const sample = samples[sampleIdx];
      if (sample) {
        const rightX = -sample.tangent.z;
        const rightZ = sample.tangent.x;
        const toCursorX = cursor.x - hit.point.x;
        const toCursorZ = cursor.z - hit.point.z;
        const sideSign = toCursorX * rightX + toCursorZ * rightZ >= 0 ? 1 : -1;

        const nx = rightX * sideSign;
        const nz = rightZ * sideSign;
        const segTotalW = seg.width || ROAD_2LANE_TOTAL_WIDTH;
        const distFromRoadCenter = segTotalW * 0.5 + spec.lotDepth * 0.5 + 0.02;

        this.previewPos.x = hit.point.x + nx * distFromRoadCenter;
        this.previewPos.z = hit.point.z + nz * distFromRoadCenter;
        // Local +Z faces toward road (-nx, -nz), plus any manual rotation offset
        this.previewRotY = Math.atan2(-nx, -nz) + this.manualRotOffset;
        this.previewRoadSegId = seg.id;
      }
    } else {
      this.previewPos.x = cursor.x;
      this.previewPos.z = cursor.z;
      this.previewRotY = this.manualRotOffset;
      this.previewRoadSegId = null;
    }

    const hitSegTotalW = hit?.segment.width || ROAD_2LANE_TOTAL_WIDTH;
    const cursorOnRoad = hit !== null && hit.dist < hitSegTotalW * 0.5;
    this.previewValid =
      this.previewRoadSegId !== null &&
      !cursorOnRoad &&
      !this.checkObbCollision(
        this.previewPos,
        this.previewRotY,
        spec.lotWidth,
        spec.lotDepth,
        this.previewRoadSegId,
      );

    const statusColor = this.previewValid ? 0x2ecc71 : 0xe74c3c;
    this.ghostGroup.position.set(this.previewPos.x, 0, this.previewPos.z);
    if (!this.ghostGroup.visible) {
      this.ghostGroup.rotation.y = this.previewRotY;
    }
    this.ghostMat.color.setHex(statusColor);
    this.borderMat.color.setHex(statusColor);
    this.arrowMat.color.setHex(statusColor);
    this.ghostGroup.visible = true;

    if (this.previewRoadSegId !== null && hit) {
      const roadEdgeOffset = hitSegTotalW * 0.5;
      const seg = hit.segment;
      const sample = sampleSegmentCenterline(seg, this.state.nodes, 2.0).reduce((best, curr) => {
        const dBest = Math.hypot(best.pos.x - hit.point.x, best.pos.z - hit.point.z);
        const dCurr = Math.hypot(curr.pos.x - hit.point.x, curr.pos.z - hit.point.z);
        return dCurr < dBest ? curr : best;
      });
      const rx = -sample.tangent.z;
      const rz = sample.tangent.x;
      const sideSign =
        (this.previewPos.x - hit.point.x) * rx + (this.previewPos.z - hit.point.z) * rz >= 0 ? 1 : -1;
      const ex = hit.point.x + rx * sideSign * roadEdgeOffset;
      const ez = hit.point.z + rz * sideSign * roadEdgeOffset;
      const halfSpan = spec.lotWidth * 0.5;
      this.roadSnapAttr.setXYZ(0, ex - sample.tangent.x * halfSpan, 0.12, ez - sample.tangent.z * halfSpan);
      this.roadSnapAttr.setXYZ(1, ex + sample.tangent.x * halfSpan, 0.12, ez + sample.tangent.z * halfSpan);
      this.roadSnapAttr.needsUpdate = true;
      this.roadSnapLine.visible = true;
    } else {
      this.roadSnapLine.visible = false;
    }
  }

  tryPlaceAtPreview(): PlacedBuilding | null {
    if (!this.previewValid) {
      return null;
    }
    const spec = this.getActiveSpec();
    if (this.state.metrics.funds < spec.buildCost) {
      return null;
    }
    this.state.metrics.funds -= spec.buildCost;

    const rootGroup =
      spec.id === 'civic_town_hall_01'
        ? createWhiteHouseComplex(URBANIA_THEME)
        : spec.id === 'civic_eeob_01'
          ? createEisenhowerBuilding().group
          : spec.id === 'civic_blair_house_01'
            ? createBlairHouseBuilding().group
            : spec.id === 'civic_airport_terminal_01'
              ? createAirportTerminalBuilding().group
              : createModernSteppedHome(URBANIA_THEME);
    rootGroup.position.set(this.previewPos.x, 0, this.previewPos.z);
    rootGroup.rotation.y = this.previewRotY;
    this.buildingsGroup.add(rootGroup);

    const id = `bldg_${buildingIdCounter++}`;
    const placed: PlacedBuilding = {
      id,
      specId: spec.id,
      position: { x: this.previewPos.x, y: 0, z: this.previewPos.z },
      rotationY: this.previewRotY,
      lotWidth: spec.lotWidth,
      lotDepth: spec.lotDepth,
      roadSegmentId: this.previewRoadSegId,
      stage: 'clearing',
      constructionElapsedSec: 0,
      constructionDurationSec:
        spec.id === 'civic_town_hall_01' ||
        spec.id === 'civic_eeob_01' ||
        spec.id === 'civic_blair_house_01' ||
        spec.id === 'civic_airport_terminal_01'
          ? 5.6
          : 5.0,
      residents: 0,
      maxResidents: spec.residentCapacity,
      taxRate: spec.id === 'civic_town_hall_01' ? 9 : undefined,
      rootGroup,
    };
    this.buildings.push(placed);
    this.solidRegistry?.registerBuilding(placed);
    this.construction.startConstruction(placed);
    this.onBuildingsChanged?.();
    return placed;
  }

  findBuildingAtPoint(worldPos: Vec2): PlacedBuilding | null {
    for (const b of this.buildings) {
      const dx = worldPos.x - b.position.x;
      const dz = worldPos.z - b.position.z;
      const cos = Math.cos(-b.rotationY);
      const sin = Math.sin(-b.rotationY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= b.lotWidth * 0.5 && Math.abs(lz) <= b.lotDepth * 0.5) {
        return b;
      }
    }
    return null;
  }

  removeBuilding(buildingId: string): boolean {
    const idx = this.buildings.findIndex((b) => b.id === buildingId);
    if (idx < 0) {
      return false;
    }
    const b = this.buildings[idx];
    if (!b) {
      return false;
    }
    this.construction.cancelForBuilding(b.id);
    this.solidRegistry?.unregisterBuilding(b.id);
    b.rootGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
      }
    });
    b.rootGroup.removeFromParent();
    this.buildings.splice(idx, 1);
    this.onBuildingsChanged?.();
    return true;
  }

  dispose(): void {
    for (const b of this.buildings) {
      b.rootGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
        }
      });
      b.rootGroup.removeFromParent();
    }
    this.buildings.length = 0;
    this.ghostGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineLoop) {
        obj.geometry.dispose();
      }
    });
    this.ghostMat.dispose();
    this.borderMat.dispose();
    this.arrowMat.dispose();
    this.ghostGroup.removeFromParent();
    this.buildingsGroup.removeFromParent();
  }

  private checkObbCollision(
    center: Vec2,
    rotY: number,
    width: number,
    depth: number,
    snappedSegId: string | null,
  ): boolean {
    const bldgHw = width * 0.5 + 0.075;
    const bldgHd = depth * 0.5 + 0.075;

    // 1) Check against existing buildings (full 0.15m separation via SAT)
    if (this.solidRegistry) {
      if (this.solidRegistry.overlapsAnyLot2D(center.x, center.z, rotY, bldgHw, bldgHd)) {
        return true;
      }
    } else {
      for (const other of this.buildings) {
        if (
          obbOverlapXZ(
            center,
            rotY,
            bldgHw,
            bldgHd,
            { x: other.position.x, z: other.position.z },
            other.rotationY,
            other.lotWidth * 0.5 + 0.075,
            other.lotDepth * 0.5 + 0.075,
          )
        ) {
          return true;
        }
      }
    }

    // 2) Check against road nodes (cul-de-sacs & intersections) and other road segments
    const testHalfW = width * 0.5 - 0.25;
    const testHalfD = depth * 0.5 - 0.25;
    const cos = Math.cos(-rotY);
    const sin = Math.sin(-rotY);

    for (const node of Object.values(this.state.nodes)) {
      const deg = node.connectedSegmentIds.length;
      if (deg === 2) {
        continue;
      }
      const dx = node.position.x - center.x;
      const dz = node.position.z - center.z;
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const r = deg >= 3 ? 6.5 : 5.2;
      if (Math.abs(lx) < testHalfW + r && Math.abs(lz) < testHalfD + r) {
        return true;
      }
    }

    for (const seg of Object.values(this.state.segments)) {
      if (seg.id === snappedSegId) {
        continue;
      }
      const samples = sampleSegmentCenterline(seg, this.state.nodes, 3.0);
      for (const s of samples) {
        const dx = s.pos.x - center.x;
        const dz = s.pos.z - center.z;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        if (Math.abs(lx) < testHalfW + 5.0 && Math.abs(lz) < testHalfD + 5.0) {
          return true;
        }
      }
    }

    return false;
  }
}

function obbOverlapXZ(
  cA: Vec2,
  rotA: number,
  hwA: number,
  hdA: number,
  cB: Vec2,
  rotB: number,
  hwB: number,
  hdB: number,
): boolean {
  const axes: Vec2[] = [
    { x: Math.cos(rotA), z: Math.sin(rotA) },
    { x: -Math.sin(rotA), z: Math.cos(rotA) },
    { x: Math.cos(rotB), z: Math.sin(rotB) },
    { x: -Math.sin(rotB), z: Math.cos(rotB) },
  ];
  const dx = cB.x - cA.x;
  const dz = cB.z - cA.z;

  for (const ax of axes) {
    const dist = Math.abs(dx * ax.x + dz * ax.z);
    const projA =
      hwA * Math.abs(axes[0]!.x * ax.x + axes[0]!.z * ax.z) +
      hdA * Math.abs(axes[1]!.x * ax.x + axes[1]!.z * ax.z);
    const projB =
      hwB * Math.abs(axes[2]!.x * ax.x + axes[2]!.z * ax.z) +
      hdB * Math.abs(axes[3]!.x * ax.x + axes[3]!.z * ax.z);
    if (dist >= projA + projB) {
      return false;
    }
  }
  return true;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}
