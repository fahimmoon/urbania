import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CityState, LifecycleModule, Vec2 } from '../../core/types';
import type { SolidColliderRegistry } from '../collision/SolidColliderRegistry';
import { optimizeStaticGroup } from '../utils/StaticBatcher';

export interface PlacedSecurityWall {
  id: string;
  start: Vec2;
  end: Vec2;
  length: number;
  group: THREE.Group;
}

const WALL_COST_PER_METER = 40;
let wallCounter = 1;

/**
 * Manages drawable, snap-chaining `prop_security_wall_01` ("Security Wall") segments
 * with White House-style limestone plinths, pyramidal piers, globe lamps, CCTV poles,
 * InstancedMesh spear pickets, SolidColliderRegistry OBBs, and Inspect removal.
 */
export class SecurityWallManager implements LifecycleModule {
  readonly walls: PlacedSecurityWall[] = [];
  readonly group = new THREE.Group();

  private readonly state: CityState;
  private readonly solidRegistry: SolidColliderRegistry;
  private readonly extraSnapTargets: () => Vec2[];

  private draftStart: Vec2 | null = null;
  private readonly ghostGroup = new THREE.Group();
  private readonly ghostMat: THREE.MeshBasicMaterial;
  private readonly ghostRibbon: THREE.Mesh;
  private readonly snapRing: THREE.Mesh;
  private readonly labelEl: HTMLDivElement;
  private lastLabelText = '';

  // Shared materials for all placed wall segments
  private readonly limestoneMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.78, metalness: 0.02 });
  private readonly ironMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.52, metalness: 0.1 });
  private readonly steelMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, roughness: 0.34, metalness: 0.14 });
  private readonly globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: 0xffebb8,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  private readonly inkMat = new THREE.LineBasicMaterial({
    color: 0x2c2824,
    opacity: 0.62,
    transparent: true,
    depthWrite: false,
  });

  constructor(
    parentScene: THREE.Scene,
    state: CityState,
    solidRegistry: SolidColliderRegistry,
    extraSnapTargets: () => Vec2[],
  ) {
    this.state = state;
    this.solidRegistry = solidRegistry;
    this.extraSnapTargets = extraSnapTargets;

    this.group.name = 'security-walls';
    parentScene.add(this.group);

    this.ghostMat = new THREE.MeshBasicMaterial({
      color: 0x34c759,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const ribGeo = new THREE.BoxGeometry(0.65, 2.8, 1.0);
    this.ghostRibbon = new THREE.Mesh(ribGeo, this.ghostMat);
    this.ghostRibbon.position.y = 1.4;
    this.ghostRibbon.visible = false;
    this.ghostGroup.add(this.ghostRibbon);

    const ringGeo = new THREE.RingGeometry(0.6, 0.9, 18);
    ringGeo.rotateX(-Math.PI / 2);
    this.snapRing = new THREE.Mesh(ringGeo, this.ghostMat);
    this.snapRing.position.y = 0.15;
    this.snapRing.visible = false;
    this.ghostGroup.add(this.snapRing);

    parentScene.add(this.ghostGroup);

    this.labelEl = document.createElement('div');
    this.labelEl.style.cssText =
      'position:fixed;pointer-events:none;z-index:25;padding:4px 9px;border-radius:8px;' +
      'background:#2c2824;border:1.5px solid #f7f3ea;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;' +
      'color:#f7f3ea;box-shadow:0 2px 0 rgba(0,0,0,0.28);transform:translate(14px,-28px);display:none;white-space:nowrap;';
    document.body.appendChild(this.labelEl);
  }

  init(): void {}

  getDraftStart(): Vec2 | null {
    return this.draftStart;
  }

  clearDraft(): void {
    this.draftStart = null;
    this.ghostRibbon.visible = false;
    this.snapRing.visible = false;
    this.labelEl.style.display = 'none';
  }

  hasDraftStart(): boolean {
    return this.draftStart !== null;
  }

  resolveSnap(raw: Vec2, angleSnap: boolean): Vec2 {
    let bestPt: Vec2 | null = null;
    let bestD = 1.5;

    for (const w of this.walls) {
      for (const ep of [w.start, w.end]) {
        const d = Math.hypot(raw.x - ep.x, raw.z - ep.z);
        if (d < bestD) {
          bestD = d;
          bestPt = { x: ep.x, z: ep.z };
        }
      }
    }
    if (!bestPt) {
      const extras = this.extraSnapTargets();
      for (const pt of extras) {
        const d = Math.hypot(raw.x - pt.x, raw.z - pt.z);
        if (d < bestD) {
          bestD = d;
          bestPt = { x: pt.x, z: pt.z };
        }
      }
    }
    if (bestPt) return bestPt;

    if (angleSnap && this.draftStart) {
      const dx = raw.x - this.draftStart.x;
      const dz = raw.z - this.draftStart.z;
      const len = Math.hypot(dx, dz);
      if (len > 0.5) {
        const ang = Math.atan2(dz, dx);
        const snappedAng = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
        return {
          x: this.draftStart.x + Math.cos(snappedAng) * len,
          z: this.draftStart.z + Math.sin(snappedAng) * len,
        };
      }
    }
    return raw;
  }

  updatePreview(rawCursor: Vec2, clientX: number, clientY: number, angleSnap: boolean): void {
    const snapped = this.resolveSnap(rawCursor, angleSnap);
    this.snapRing.position.set(snapped.x, 0.15, snapped.z);
    this.snapRing.visible = true;

    if (!this.draftStart) {
      this.ghostRibbon.visible = false;
      this.labelEl.style.display = 'none';
      return;
    }

    const dx = snapped.x - this.draftStart.x;
    const dz = snapped.z - this.draftStart.z;
    const len = Math.hypot(dx, dz);
    const valid = len >= 2.0 && this.state.metrics.funds >= Math.round(len * WALL_COST_PER_METER);
    this.ghostMat.color.setHex(valid ? 0x34c759 : 0xe5484d);

    if (len >= 0.4) {
      this.ghostRibbon.position.set(
        (this.draftStart.x + snapped.x) * 0.5,
        1.4,
        (this.draftStart.z + snapped.z) * 0.5,
      );
      this.ghostRibbon.rotation.y = Math.atan2(dx, dz);
      this.ghostRibbon.scale.set(1, 1, len);
      this.ghostRibbon.visible = true;
    } else {
      this.ghostRibbon.visible = false;
    }

    const meters = Math.round(len);
    const deg = Math.round(((Math.atan2(dz, dx) * 180) / Math.PI + 360) % 360);
    const cost = meters * WALL_COST_PER_METER;
    const txt = `${meters}m • ${deg}° • $${cost.toLocaleString('en-US')}`;
    if (txt !== this.lastLabelText) {
      this.lastLabelText = txt;
      this.labelEl.textContent = txt;
    }
    this.labelEl.style.color = valid ? '#f7f3ea' : '#ffb4ab';
    this.labelEl.style.left = `${clientX}px`;
    this.labelEl.style.top = `${clientY}px`;
    this.labelEl.style.display = len >= 1.0 ? 'block' : 'none';
  }

  handleClick(rawCursor: Vec2, angleSnap: boolean): void {
    const snapped = this.resolveSnap(rawCursor, angleSnap);
    if (!this.draftStart) {
      this.draftStart = snapped;
      return;
    }

    const len = Math.hypot(snapped.x - this.draftStart.x, snapped.z - this.draftStart.z);
    if (len < 2.0) return;

    const cost = Math.round(len) * WALL_COST_PER_METER;
    if (this.state.metrics.funds < cost) return;
    this.state.metrics.funds -= cost;

    this.createWallSegment(this.draftStart, snapped);
    // Chain seamlessly from end pier
    this.draftStart = snapped;
    this.ghostRibbon.visible = false;
    this.labelEl.style.display = 'none';
  }

  findAtPoint(worldPos: Vec2): PlacedSecurityWall | null {
    for (const w of this.walls) {
      const dx = w.end.x - w.start.x;
      const dz = w.end.z - w.start.z;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 1e-4) continue;
      const t = Math.max(
        0,
        Math.min(1, ((worldPos.x - w.start.x) * dx + (worldPos.z - w.start.z) * dz) / lenSq),
      );
      const px = w.start.x + dx * t;
      const pz = w.start.z + dz * t;
      if (Math.hypot(worldPos.x - px, worldPos.z - pz) <= 1.2) {
        return w;
      }
    }
    return null;
  }

  removeWall(id: string): boolean {
    const idx = this.walls.findIndex((w) => w.id === id);
    if (idx < 0) return false;
    const w = this.walls[idx]!;
    this.solidRegistry.unregisterBuilding(w.id);
    w.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
      }
    });
    w.group.removeFromParent();
    this.walls.splice(idx, 1);
    return true;
  }

  update(_dt: number): void {}

  dispose(): void {
    for (const w of this.walls) {
      this.solidRegistry.unregisterBuilding(w.id);
      w.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
        }
      });
      w.group.removeFromParent();
    }
    this.walls.length = 0;
    this.ghostRibbon.geometry.dispose();
    this.snapRing.geometry.dispose();
    this.ghostMat.dispose();
    this.ghostGroup.removeFromParent();
    this.group.removeFromParent();
    this.labelEl.remove();

    this.limestoneMat.dispose();
    this.ironMat.dispose();
    this.steelMat.dispose();
    this.globeMat.dispose();
    this.inkMat.dispose();
  }

  private createWallSegment(start: Vec2, end: Vec2): PlacedSecurityWall {
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const midX = (start.x + end.x) * 0.5;
    const midZ = (start.z + end.z) * 0.5;

    const segGroup = new THREE.Group();
    segGroup.position.set(midX, 0, midZ);
    segGroup.rotation.y = yaw;

    const staticRaw = new THREE.Group();
    const addBox = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      outline = true,
      castShadow = true,
    ) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = castShadow;
      m.receiveShadow = true;
      m.userData['outline'] = outline;
      staticRaw.add(m);
    };

    // Continuous Alabaster Limestone Plinth Wall + Coping Cap
    addBox(0.52, 0.78, len, 0, 0.39, 0, this.limestoneMat, true, true);
    addBox(0.6, 0.1, len + 0.08, 0, 0.81, 0, this.limestoneMat, true, false);

    // Horizontal wrought-iron rails (Y = 0.86..3.10m)
    for (const ry of [1.05, 2.0, 2.95]) {
      addBox(0.06, 0.06, len, 0, ry, 0, this.ironMat, false, false);
    }

    // Monumental Pyramidal Limestone Piers every ~7.5m + globe lamps + every-3rd CCTV pole
    const pierCount = Math.max(2, Math.ceil(len / 7.5) + 1);
    const globeMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < pierCount; i++) {
      const pz = -len * 0.5 + (i / (pierCount - 1)) * len;
      addBox(0.84, 0.32, 0.84, 0, 0.16, pz, this.limestoneMat, true, true);
      addBox(0.76, 2.75, 0.76, 0, 1.695, pz, this.limestoneMat, true, true);
      addBox(0.88, 0.14, 0.88, 0, 3.12, pz, this.limestoneMat, true, false);
      const pyr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.54, 0.28, 4), this.limestoneMat);
      pyr.rotation.y = Math.PI / 4;
      pyr.position.set(0, 3.33, pz);
      pyr.userData['outline'] = true;
      staticRaw.add(pyr);

      // Intrusion-sensor box on inner face
      addBox(0.18, 0.24, 0.1, -0.44, 1.45, pz, this.ironMat, false, false);

      // Frosted globe lamp
      addBox(0.06, 0.14, 0.06, 0, 3.52, pz, this.ironMat, false, false);
      dummy.position.set(0, 3.7, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      globeMatrices.push(dummy.matrix.clone());

      // Every 3rd pier includes a slim brushed-steel CCTV security camera mast
      if (i % 3 === 0) {
        addBox(0.06, 1.15, 0.06, 0.3, 3.65, pz, this.steelMat, false, false);
        addBox(0.12, 0.1, 0.22, 0.3, 4.22, pz + 0.06, this.ironMat, false, false);
      }
    }

    // InstancedMesh for frosted globe lamps
    const globeInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.15, 8, 6),
      this.globeMat,
      globeMatrices.length,
    );
    globeInst.castShadow = false;
    for (let i = 0; i < globeMatrices.length; i++) {
      globeInst.setMatrixAt(i, globeMatrices[i]!);
    }
    segGroup.add(globeInst);

    // InstancedMesh for spear-tipped anti-climb wrought-iron pickets every 0.24m
    const shaftG = new THREE.BoxGeometry(0.036, 2.25, 0.036);
    shaftG.translate(0, 1.98, 0);
    const spearG = new THREE.ConeGeometry(0.038, 0.14, 4);
    spearG.translate(0, 3.17, 0);
    const picketGeo = mergeGeometries([shaftG.toNonIndexed(), spearG.toNonIndexed()], false);
    shaftG.dispose();
    spearG.dispose();

    const picketPositions: number[] = [];
    const steps = Math.max(2, Math.floor(len / 0.24));
    for (let s = 1; s < steps; s++) {
      const pz = -len * 0.5 + (s / steps) * len;
      let nearPier = false;
      for (let i = 0; i < pierCount; i++) {
        const pierZ = -len * 0.5 + (i / (pierCount - 1)) * len;
        if (Math.abs(pz - pierZ) < 0.44) {
          nearPier = true;
          break;
        }
      }
      if (!nearPier) picketPositions.push(pz);
    }
    if (picketGeo && picketPositions.length > 0) {
      const picketInst = new THREE.InstancedMesh(picketGeo, this.ironMat, picketPositions.length);
      picketInst.castShadow = false;
      for (let i = 0; i < picketPositions.length; i++) {
        dummy.position.set(0, 0, picketPositions[i]!);
        dummy.updateMatrix();
        picketInst.setMatrixAt(i, dummy.matrix);
      }
      segGroup.add(picketInst);
    }

    // Batch static limestone plinths, piers & rails + ink outlines
    const inkPositions: number[] = [];
    const tempV = new THREE.Vector3();
    staticRaw.updateMatrixWorld(true);
    staticRaw.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.userData['outline'] === true) {
        const edges = new THREE.EdgesGeometry(obj.geometry, 30);
        const pos = edges.getAttribute('position');
        if (pos) {
          for (let i = 0; i < pos.count; i++) {
            tempV.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            inkPositions.push(tempV.x, tempV.y, tempV.z);
          }
        }
        edges.dispose();
      }
    });
    const optimized = optimizeStaticGroup(staticRaw);
    staticRaw.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    segGroup.add(optimized);

    if (inkPositions.length > 0) {
      const inkGeo = new THREE.BufferGeometry();
      inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
      const lines = new THREE.LineSegments(inkGeo, this.inkMat);
      lines.castShadow = false;
      segGroup.add(lines);
    }

    this.group.add(segGroup);

    const id = `wall_${wallCounter++}`;
    const placed: PlacedSecurityWall = {
      id,
      start: { x: start.x, z: start.z },
      end: { x: end.x, z: end.z },
      length: len,
      group: segGroup,
    };
    this.walls.push(placed);

    // Register solid 3D + 2D OBB collider
    this.solidRegistry.addBox({
      id: `${id}_main`,
      buildingId: id,
      cx: midX,
      cz: midZ,
      halfW: 0.325,
      halfD: len * 0.5,
      minY: 0,
      maxY: 3.15,
      cosY: Math.cos(yaw),
      sinY: Math.sin(yaw),
      cameraSolid: true,
    });

    return placed;
  }
}
