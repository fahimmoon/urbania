import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LifecycleModule } from '../core/types';
import type { PlacedBuilding } from './BuildingTypes';

interface ActiveSite {
  building: PlacedBuilding;
  siteGroup: THREE.Group;
  dirtPad: THREE.Mesh;
  slab: THREE.Mesh;
  scaffolding: THREE.Group;
  dustPuffs: THREE.Mesh[];
  dustMat: THREE.MeshBasicMaterial;
  dustAngles: number[];
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Reusable 3-stage phased construction controller (clearing -> framing -> complete)
 * over 5.0 seconds with zero per-frame allocations.
 */
export class BuildingConstructionSystem implements LifecycleModule {
  private readonly parentScene: THREE.Scene;
  private readonly activeSites: ActiveSite[] = [];

  private readonly dirtMat = new THREE.MeshStandardMaterial({
    color: 0xb99d7a,
    roughness: 0.94,
    metalness: 0.0,
  });
  private readonly stakeMat = new THREE.MeshStandardMaterial({
    color: 0x7a4e2d,
    roughness: 0.85,
  });
  private readonly slabMat = new THREE.MeshStandardMaterial({
    color: 0xc2bcb2,
    roughness: 0.9,
  });
  private readonly scaffoldMat = new THREE.MeshStandardMaterial({
    color: 0x363e4a,
    roughness: 0.55,
    metalness: 0.2,
  });
  private readonly lumberMat = new THREE.MeshStandardMaterial({
    color: 0xb87c4c,
    roughness: 0.8,
  });
  private readonly stringMat = new THREE.LineBasicMaterial({
    color: 0xf7f3ea,
  });

  constructor(parentScene: THREE.Scene) {
    this.parentScene = parentScene;
  }

  init(): void {}

  startConstruction(building: PlacedBuilding): void {
    building.rootGroup.visible = false;
    building.rootGroup.scale.set(1, 0.05, 1);

    const siteGroup = new THREE.Group();
    siteGroup.position.set(building.position.x, building.position.y, building.position.z);
    siteGroup.rotation.y = building.rotationY;

    // Stage 1: 14m x 16m compacted dirt pad + 4 stakes + boundary string
    const dirtGeo = new THREE.BoxGeometry(building.lotWidth - 0.2, 0.04, building.lotDepth - 0.2);
    const dirtPad = new THREE.Mesh(dirtGeo, this.dirtMat);
    dirtPad.position.y = 0.02;
    dirtPad.receiveShadow = true;
    siteGroup.add(dirtPad);

    const hw = building.lotWidth * 0.5 - 0.3;
    const hd = building.lotDepth * 0.5 - 0.3;
    const stakeGeo = new THREE.BoxGeometry(0.1, 0.55, 0.1);
    for (const [sx, sz] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]] as [number, number][]) {
      const stake = new THREE.Mesh(stakeGeo, this.stakeMat);
      stake.position.set(sx, 0.275, sz);
      siteGroup.add(stake);
    }
    const stringPts = [
      new THREE.Vector3(-hw, 0.42, -hd),
      new THREE.Vector3(hw, 0.42, -hd),
      new THREE.Vector3(hw, 0.42, hd),
      new THREE.Vector3(-hw, 0.42, hd),
    ];
    const stringGeo = new THREE.BufferGeometry().setFromPoints(stringPts);
    siteGroup.add(new THREE.LineLoop(stringGeo, this.stringMat));

    // Pooled dust puffs
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xd9cbb8,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const puffGeo = new THREE.SphereGeometry(0.55, 6, 5);
    const dustPuffs: THREE.Mesh[] = [];
    const dustAngles: number[] = [];
    for (let i = 0; i < 8; i++) {
      const puff = new THREE.Mesh(puffGeo, dustMat);
      puff.position.set(0, 0.35, 0);
      siteGroup.add(puff);
      dustPuffs.push(puff);
      dustAngles.push((i / 8) * Math.PI * 2);
    }

    // Stage 2: Rising concrete foundation slab + perimeter scaffolding + lumber stack
    const slabW = building.lotWidth * 0.72;
    const slabD = building.lotDepth * 0.45;
    const slabGeo = new THREE.BoxGeometry(slabW, 0.28, slabD);
    const slab = new THREE.Mesh(slabGeo, this.slabMat);
    slab.position.set(0, 0.14, 0);
    slab.scale.y = 0.01;
    slab.visible = false;
    siteGroup.add(slab);

    const scaffolding = new THREE.Group();
    scaffolding.visible = false;
    const scafParts: THREE.BufferGeometry[] = [];
    const scafH = building.lotWidth > 20 ? 8.2 : 5.4;
    const hwS = slabW * 0.5 + 0.2;
    const hdS = slabD * 0.5 + 0.2;
    const corners: [number, number][] = [
      [-hwS, -hdS],
      [hwS, -hdS],
      [hwS, hdS],
      [-hwS, hdS],
      [0, -hdS],
      [0, hdS],
    ];
    for (const [cx, cz] of corners) {
      const pole = new THREE.CylinderGeometry(0.05, 0.05, scafH, 6).toNonIndexed();
      pole.translate(cx, scafH * 0.5, cz);
      scafParts.push(pole);
    }
    for (const ry of [scafH * 0.33, scafH * 0.66, scafH * 0.94]) {
      const barF = new THREE.BoxGeometry(hwS * 2, 0.06, 0.06).toNonIndexed();
      barF.translate(0, ry, hdS);
      scafParts.push(barF);

      const barB = new THREE.BoxGeometry(hwS * 2, 0.06, 0.06).toNonIndexed();
      barB.translate(0, ry, -hdS);
      scafParts.push(barB);

      const barL = new THREE.BoxGeometry(0.06, 0.06, hdS * 2).toNonIndexed();
      barL.translate(-hwS, ry, 0);
      scafParts.push(barL);

      const barR = new THREE.BoxGeometry(0.06, 0.06, hdS * 2).toNonIndexed();
      barR.translate(hwS, ry, 0);
      scafParts.push(barR);
    }
    const mergedScaf = mergeGeometries(scafParts, false);
    for (const p of scafParts) p.dispose();
    if (mergedScaf) {
      scaffolding.add(new THREE.Mesh(mergedScaf, this.scaffoldMat));
    }

    // Lumber / limestone stack on front apron
    const lumber = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 2.8), this.lumberMat);
    lumber.position.set(-hwS * 0.5, 0.28, hdS + 1.8);
    scaffolding.add(lumber);

    siteGroup.add(scaffolding);
    this.parentScene.add(siteGroup);

    this.activeSites.push({
      building,
      siteGroup,
      dirtPad,
      slab,
      scaffolding,
      dustPuffs,
      dustMat,
      dustAngles,
    });
  }

  update(dt: number): void {
    if (dt <= 0 || this.activeSites.length === 0) {
      return;
    }

    for (let i = this.activeSites.length - 1; i >= 0; i--) {
      const site = this.activeSites[i];
      if (!site) {
        continue;
      }
      const b = site.building;
      b.constructionElapsedSec += dt;
      const t = b.constructionElapsedSec;
      const t1 = b.constructionDurationSec * 0.32;
      const t2 = b.constructionDurationSec * 0.78;

      if (t < t1) {
        b.stage = 'clearing';
        const p = t / t1;
        site.dustMat.opacity = Math.max(0, (1 - p) * 0.75);
        for (let k = 0; k < site.dustPuffs.length; k++) {
          const puff = site.dustPuffs[k];
          const ang = site.dustAngles[k] ?? 0;
          if (!puff) continue;
          const dist = p * (b.lotWidth * 0.4);
          puff.position.set(Math.cos(ang) * dist, 0.35 + p * 1.4, Math.sin(ang) * dist);
          puff.scale.setScalar(0.6 + p * 1.6);
        }
      } else if (t < t2) {
        b.stage = 'framing';
        for (const puff of site.dustPuffs) {
          puff.visible = false;
        }
        site.slab.visible = true;
        site.scaffolding.visible = true;

        const p = (t - t1) / Math.max(0.1, t2 - t1);
        const slabP = Math.min(1, p * 2.5);
        site.slab.scale.y = Math.max(0.01, slabP);
        site.slab.position.y = 0.14 * slabP;
        site.scaffolding.scale.y = Math.min(1, Math.max(0.05, p * 1.25));
      } else if (t < b.constructionDurationSec) {
        b.stage = 'complete';
        site.siteGroup.visible = false;
        b.rootGroup.visible = true;
        const p = (t - t2) / Math.max(0.1, b.constructionDurationSec - t2);
        const eased = Math.max(0.05, easeOutBack(Math.min(1, p)));
        b.rootGroup.scale.set(1, eased, 1);
      } else {
        b.stage = 'complete';
        b.residents = b.maxResidents;
        b.rootGroup.visible = true;
        b.rootGroup.scale.set(1, 1, 1);
        this.disposeSite(site);
        this.activeSites.splice(i, 1);
      }
    }
  }

  cancelForBuilding(buildingId: string): void {
    for (let i = this.activeSites.length - 1; i >= 0; i--) {
      const site = this.activeSites[i];
      if (site && site.building.id === buildingId) {
        this.disposeSite(site);
        this.activeSites.splice(i, 1);
      }
    }
  }

  dispose(): void {
    for (const site of this.activeSites) {
      this.disposeSite(site);
    }
    this.activeSites.length = 0;
    this.dirtMat.dispose();
    this.stakeMat.dispose();
    this.slabMat.dispose();
    this.scaffoldMat.dispose();
    this.lumberMat.dispose();
    this.stringMat.dispose();
  }

  private disposeSite(site: ActiveSite): void {
    site.siteGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineLoop) {
        obj.geometry.dispose();
      }
    });
    site.dustMat.dispose();
    site.siteGroup.removeFromParent();
  }
}
