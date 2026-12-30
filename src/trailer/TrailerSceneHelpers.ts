import * as THREE from 'three';
import { createModernSteppedHome } from '../buildings/models/ModernSteppedHome';
import { buildArmedTacticalGuard } from '../game/characters/TacticalGuardFactory';
import { createSecurityWatchtowerProp } from '../game/props/SecurityWatchtowerProp';
import { URBANIA_THEME } from '../theme/UrbaniaTheme';
import { createTrailerSuv } from './TrailerVehicles';

export interface TrailerCheckpointInstance {
  group: THREE.Group;
  /** Deterministic update: open01 in [0..1] lifts barrier 0..85deg & opens gate; lookAtX turns guard. */
  update(open01: number, guardLookWorldX: number, guardLookWorldZ: number): void;
}

/**
 * Deterministic trailer-only road checkpoint with hinged barrier arms (0..85 deg),
 * double wrought-iron swing gates, guardhouse booth with red/green status lamp,
 * and an articulated guard watching the motorcade.
 */
export function createTrailerCheckpoint(): TrailerCheckpointInstance {
  const group = new THREE.Group();
  group.name = 'trailer-checkpoint';

  const halfRoad = 3.2; // 6.4m carriageway
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.76, metalness: 0.02 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x4d5966, roughness: 0.64, metalness: 0.08 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.52, metalness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3b5970,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.78,
  });
  const boomMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.45, metalness: 0.05 });
  const boomStripeMat = new THREE.MeshStandardMaterial({ color: 0xd6453a, roughness: 0.45, metalness: 0.05 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff3b30,
    emissiveIntensity: 1.8,
    roughness: 0.25,
  });

  // 1. Monumental limestone gate piers flanking the 6.4m carriageway
  for (const sx of [-1, 1]) {
    for (const sz of [-1.2, 1.2]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 3.2, 0.68), limestoneMat);
      pier.position.set(sx * (halfRoad + 0.52), 1.6, sz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      group.add(pier);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.26, 4), limestoneMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(sx * (halfRoad + 0.52), 3.33, sz);
      group.add(cap);
    }
  }

  // 2. Guardhouse Booth on +X sidewalk (clear of carriageway)
  const boothX = halfRoad + 1.95;
  const boothBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.05, 2.2), limestoneMat);
  boothBase.position.set(boothX, 0.525, 0);
  boothBase.castShadow = true;
  boothBase.receiveShadow = true;
  group.add(boothBase);

  const boothGlass = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 2.0), glassMat);
  boothGlass.position.set(boothX, 1.57, 0);
  group.add(boothGlass);

  const boothRoof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.72, 4), slateMat);
  boothRoof.rotation.y = Math.PI / 4;
  boothRoof.position.set(boothX, 2.46, 0);
  boothRoof.castShadow = true;
  group.add(boothRoof);

  // Booth status lamp (red when closed, green when open)
  const statusLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), lampMat);
  statusLamp.position.set(boothX - 0.88, 2.18, 0);
  group.add(statusLamp);

  // 3. Hinged Barrier Arms (pivoted at their outer hinge end, NOT center!)
  const makeBoomPivot = (sideX: number, zPos: number) => {
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.05, 0.36), ironMat);
    pedestal.position.set(sideX, 0.525, zPos);
    pedestal.castShadow = true;
    group.add(pedestal);

    const pivot = new THREE.Group();
    pivot.position.set(sideX, 0.96, zPos);
    const armLen = halfRoad - 0.12;
    const dir = sideX > 0 ? -1 : 1;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.085, 0.085), boomMat);
    arm.position.set(dir * armLen * 0.5, 0, 0);
    arm.castShadow = true;
    pivot.add(arm);

    for (let i = 0; i < 4; i++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.095, 0.095), boomStripeMat);
      band.position.set(dir * (0.45 + i * 0.72), 0, 0);
      pivot.add(band);
    }
    group.add(pivot);
    return pivot;
  };
  const leftBoomPivot = makeBoomPivot(-(halfRoad + 0.15), 1.65);
  const rightBoomPivot = makeBoomPivot(halfRoad + 0.15, -1.65);

  // 4. Double wrought-iron swing gates behind the barriers (at z = 0)
  const makeGateLeaf = (isRight: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(isRight ? halfRoad + 0.04 : -(halfRoad + 0.04), 0, 0);
    const dir = isRight ? -1 : 1;
    const leafW = halfRoad - 0.08;
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.07, 0.07), ironMat);
    railTop.position.set(dir * leafW * 0.5, 2.05, 0);
    pivot.add(railTop);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.07, 0.07), ironMat);
    railBot.position.set(dir * leafW * 0.5, 0.25, 0);
    pivot.add(railBot);
    for (let p = 0; p < 7; p++) {
      const picket = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.1, 0.045), ironMat);
      picket.position.set(dir * (0.2 + p * ((leafW - 0.35) / 6)), 1.15, 0);
      picket.castShadow = true;
      pivot.add(picket);
    }
    group.add(pivot);
    return pivot;
  };
  const leftGatePivot = makeGateLeaf(false);
  const rightGatePivot = makeGateLeaf(true);

  // 5. Guard standing clear of road on -X sidewalk, watching motorcade
  const guard = buildArmedTacticalGuard();
  const guardLocalX = -(halfRoad + 1.55);
  const guardLocalZ = 1.4;
  guard.group.position.set(guardLocalX, 0, guardLocalZ);
  group.add(guard.group);

  const tmpGuardWorld = new THREE.Vector3();

  return {
    group,
    update(open01: number, guardLookWorldX: number, guardLookWorldZ: number) {
      const clamped = THREE.MathUtils.clamp(open01, 0, 1);
      const maxBoomRad = (85 * Math.PI) / 180;
      leftBoomPivot.rotation.z = clamped * maxBoomRad;
      rightBoomPivot.rotation.z = -clamped * maxBoomRad;

      leftGatePivot.rotation.y = clamped * Math.PI * 0.48;
      rightGatePivot.rotation.y = -clamped * Math.PI * 0.48;

      const isGreen = clamped >= 0.5;
      const hex = isGreen ? 0x2ee86c : 0xff3b30;
      lampMat.color.setHex(hex);
      lampMat.emissive.setHex(hex);

      // Turn guard cleanly toward the motorcade
      guard.group.getWorldPosition(tmpGuardWorld);
      const dx = guardLookWorldX - tmpGuardWorld.x;
      const dz = guardLookWorldZ - tmpGuardWorld.z;
      const targetWorldYaw = Math.atan2(dx, dz);
      guard.group.rotation.y = targetWorldYaw - group.rotation.y;
    },
  };
}

export interface TrailerConstructionSiteInstance {
  group: THREE.Group;
  update(elapsedSec: number): void;
  getCursorWorldPos(): { x: number; z: number } | null;
}

/**
 * Deterministic "SHAPE THE DISTRICT" construction scene (5.5s - 12.0s) on clear ground
 * at (-80, 0, 115): empty grid + moving cursor -> road draws with lamps -> buildings,
 * watchtower & trees rise one by one -> car drives down the new road.
 */
export function createTrailerConstructionSite(): TrailerConstructionSiteInstance {
  const originX = -80;
  const originZ = 115;
  const group = new THREE.Group();
  group.position.set(originX, 0, originZ);
  group.name = 'trailer-construction-site';

  // Moving 3D build cursor ring
  const cursorMat = new THREE.MeshBasicMaterial({
    color: 0x2ecc71,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cursorMesh = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.55, 24), cursorMat);
  cursorMesh.rotation.x = -Math.PI / 2;
  cursorMesh.position.set(-22, 0.08, 0);
  group.add(cursorMesh);

  // Road slab (52m long along X, 10m wide) anchored at left end (-26, 0, 0)
  const roadPivot = new THREE.Group();
  roadPivot.position.set(-26, 0, 0);
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.9 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xe2dbd0, roughness: 0.84 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe0b44c, roughness: 0.7 });

  const roadAsphalt = new THREE.Mesh(new THREE.BoxGeometry(52, 0.06, 6.4), asphaltMat);
  roadAsphalt.position.set(26, 0.03, 0);
  roadAsphalt.receiveShadow = true;
  roadPivot.add(roadAsphalt);

  const roadLine = new THREE.Mesh(new THREE.BoxGeometry(51.6, 0.065, 0.14), stripeMat);
  roadLine.position.set(26, 0.034, 0);
  roadPivot.add(roadLine);

  const cwWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.78 });
  for (const cx of [3.5, 48.5]) {
    for (let s = -2.4; s <= 2.4; s += 0.8) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.066, 0.36), cwWhiteMat);
      bar.position.set(cx, 0.036, s);
      roadPivot.add(bar);
    }
  }

  for (const sz of [-4.1, 4.1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(52, 0.1, 1.8), sidewalkMat);
    sw.position.set(26, 0.05, sz);
    sw.receiveShadow = true;
    roadPivot.add(sw);
  }
  group.add(roadPivot);

  // Street lamps along the new road
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6 });
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    emissive: 0xffe5a8,
    emissiveIntensity: 0.9,
  });
  const lampGroups: THREE.Group[] = [];
  for (const lx of [-18, -6, 6, 18]) {
    for (const lz of [-4.6, 4.6]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.1, lz);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.7, 8), postMat);
      p.position.y = 1.35;
      p.castShadow = true;
      lg.add(p);
      const g = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), globeMat);
      g.position.y = 2.78;
      lg.add(g);
      group.add(lg);
      lampGroups.push(lg);
    }
  }

  // 3 Stepped Homes + 1 Security Watchtower rising one by one
  const riseTargets: Array<{ obj: THREE.Object3D; startSec: number }> = [];
  const homePositions: Array<[number, number, number]> = [
    [-16, -12.5, 0],
    [0, -12.5, 0],
    [16, -12.5, 0],
  ];
  for (let i = 0; i < homePositions.length; i++) {
    const [hx, hz, ry] = homePositions[i]!;
    const home = createModernSteppedHome(URBANIA_THEME);
    home.position.set(hx, 0, hz);
    home.rotation.y = ry;
    group.add(home);
    riseTargets.push({ obj: home, startSec: 8.1 + i * 0.5 });
  }

  const wt = createSecurityWatchtowerProp();
  wt.group.position.set(0, 0, 11.5);
  wt.group.rotation.y = Math.PI;
  group.add(wt.group);
  riseTargets.push({ obj: wt.group, startSec: 9.4 });

  // Trees appearing along the block
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x6f9e52, roughness: 0.82 });
  for (const [tx, tz, idx] of [
    [-22, 9.5, 0],
    [-11, 9.5, 1],
    [11, 9.5, 2],
    [22, 9.5, 3],
  ] as [number, number, number][]) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 8), trunkMat);
    trunk.position.y = 0.8;
    trunk.castShadow = true;
    tg.add(trunk);
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), leafMat);
    canopy.position.y = 2.3;
    canopy.castShadow = true;
    tg.add(canopy);
    group.add(tg);
    riseTargets.push({ obj: tg, startSec: 9.7 + idx * 0.18 });
  }

  // Car driving along the new road at the end of Scene 2 (10.2 - 12.0s)
  const siteCar = createTrailerSuv(false);
  siteCar.group.rotation.y = Math.PI / 2;
  siteCar.group.position.set(-24, 0.06, 1.6);
  group.add(siteCar.group);

  const easeOut = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  let cursorWorld: { x: number; z: number } | null = null;

  return {
    group,
    getCursorWorldPos: () => cursorWorld,
    update(elapsedSec: number) {
      const visible = elapsedSec >= 5.2 && elapsedSec <= 12.3;
      group.visible = visible;
      if (!visible) {
        cursorWorld = null;
        return;
      }

      // 5.5 - 6.6s: moving cursor on empty grid
      // 6.6 - 8.1s: road draws along grid
      const cursorT = Math.max(0, Math.min(1, (elapsedSec - 5.5) / 2.6));
      const cx = THREE.MathUtils.lerp(-24, 24, cursorT);
      cursorMesh.position.set(cx, 0.08, Math.sin(cursorT * Math.PI) * 2.0);
      cursorMesh.visible = elapsedSec < 8.4;
      cursorWorld = { x: originX + cx, z: originZ };

      const roadT = easeOut((elapsedSec - 6.5) / 1.6);
      roadPivot.visible = roadT > 0.01;
      roadPivot.scale.set(Math.max(0.01, roadT), 1, 1);

      const lampT = easeOut((elapsedSec - 7.6) / 0.7);
      for (const lg of lampGroups) {
        lg.visible = lampT > 0.02;
        lg.scale.setScalar(Math.max(0.01, lampT));
      }

      for (const item of riseTargets) {
        const rt = easeOut((elapsedSec - item.startSec) / 0.75);
        item.obj.visible = rt > 0.01;
        item.obj.scale.set(1, Math.max(0.01, rt), 1);
      }
      wt.update(0.016, elapsedSec);

      // Car drives along the new road at end of Scene 2 (10.1 - 12.0s)
      if (elapsedSec >= 10.1) {
        const carT = Math.min(1, (elapsedSec - 10.1) / 1.9);
        const carX = THREE.MathUtils.lerp(-22, 22, carT);
        siteCar.group.visible = true;
        siteCar.group.position.set(carX, 0.06, 1.6);
        siteCar.update(elapsedSec, false, carX + 22);
      } else {
        siteCar.group.visible = false;
      }
    },
  };
}
