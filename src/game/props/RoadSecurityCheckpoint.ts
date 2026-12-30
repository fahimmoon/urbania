import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  buildArmedTacticalGuard,
  buildSeatedBoothOfficer,
} from '../characters/TacticalGuardFactory';
import { optimizeStaticGroup } from '../utils/StaticBatcher';

export type CheckpointMode = 'open' | 'screening' | 'lockdown';

export interface RoadSecurityCheckpointOptions {
  asphaltWidth?: number;
  totalWidth?: number;
}

export interface RoadSecurityCheckpointInstance {
  group: THREE.Group;
  setMode(mode: CheckpointMode): void;
  getMode(): CheckpointMode;
  toggleBoom(): void;
  update(dt: number, elapsed: number): void;
  dispose(): void;
}

let cachedBoomTex: THREE.CanvasTexture | null = null;
let cachedWedgeTex: THREE.CanvasTexture | null = null;

function getBoomStripeTexture(): THREE.CanvasTexture {
  if (cachedBoomTex) return cachedBoomTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#c84238' : '#f4f1ea';
      ctx.fillRect(i * 16, 0, 16, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedBoomTex = tex;
  return tex;
}

function getHazardWedgeTexture(): THREE.CanvasTexture {
  if (cachedWedgeTex) return cachedWedgeTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#262a30';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#e8b838';
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 16, 0);
      ctx.lineTo(i - 112, 128);
      ctx.lineTo(i - 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  cachedWedgeTex = tex;
  return tex;
}

/**
 * Builds `prop_road_checkpoint_01` ("Security Checkpoint") centered on a road
 * centerline (local X across road, local +/-Z along driving direction, Y = 0).
 */
export function createRoadSecurityCheckpoint(
  options: RoadSecurityCheckpointOptions = {},
): RoadSecurityCheckpointInstance {
  const asphaltWidth = options.asphaltWidth ?? 8.0;
  const totalWidth = options.totalWidth ?? 12.0;
  const halfRoad = asphaltWidth * 0.5;
  const halfTotal = totalWidth * 0.5;

  const group = new THREE.Group();
  group.name = 'prop_road_checkpoint_01';
  const staticRaw = new THREE.Group();

  // 1. Sunlit Urbania Material Palette
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.76, metalness: 0.02 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x4d5966, roughness: 0.64, metalness: 0.08 });
  const zincRibMat = new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.5, metalness: 0.12 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x282e35, roughness: 0.5, metalness: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3b5970,
    roughness: 0.16,
    metalness: 0.06,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, roughness: 0.34, metalness: 0.14 });
  const boomMat = new THREE.MeshStandardMaterial({ map: getBoomStripeTexture(), roughness: 0.45, metalness: 0.05 });
  const wedgeMat = new THREE.MeshStandardMaterial({ map: getHazardWedgeTexture(), roughness: 0.55, metalness: 0.1 });
  const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x2c323a, roughness: 0.58, metalness: 0.08 });
  const safetyYellowMat = new THREE.MeshStandardMaterial({ color: 0xe8b838, roughness: 0.45, metalness: 0.06 });
  const trenchMat = new THREE.MeshStandardMaterial({
    color: 0x22262c,
    roughness: 0.78,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: 0xffebb8,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const monitorScreenMat = new THREE.MeshStandardMaterial({
    color: 0x5caee6,
    emissive: 0x5caee6,
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });
  const doorSteelMat = new THREE.MeshStandardMaterial({ color: 0x353d47, roughness: 0.48, metalness: 0.12 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.24, metalness: 0.18 });
  const stopLineMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1ea,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const navyUniformMat = new THREE.MeshStandardMaterial({ color: 0x1b263b, roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2b898, roughness: 0.75 });
  const tacBootMat = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.8 });
  const tacPantsMat = new THREE.MeshStandardMaterial({ color: 0x272f3a, roughness: 0.82 });
  const tacVestMat = new THREE.MeshStandardMaterial({ color: 0x1f252d, roughness: 0.78 });
  const tacHelmetMat = new THREE.MeshStandardMaterial({ color: 0x252c36, roughness: 0.65 });
  const rifleMat = new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.42, metalness: 0.14 });
  const goldPatchMat = new THREE.MeshStandardMaterial({ color: 0xe8be4a, roughness: 0.35, metalness: 0.1 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x4e7c3e, roughness: 0.88 });
  const inkMat = new THREE.LineBasicMaterial({
    color: 0x2c2824,
    opacity: 0.62,
    transparent: true,
    depthWrite: false,
  });

  // Dynamic emissive materials (disposed on dispose())
  const redSignalMat = new THREE.MeshStandardMaterial({ color: 0x1e2428, emissive: 0xff352b, emissiveIntensity: 0.0, roughness: 0.25 });
  const greenSignalMat = new THREE.MeshStandardMaterial({ color: 0x1e2428, emissive: 0x2ee86c, emissiveIntensity: 0.0, roughness: 0.25 });
  const bollardRingMat = new THREE.MeshStandardMaterial({ color: 0xf5a623, emissive: 0xf5a623, emissiveIntensity: 1.2, roughness: 0.25 });
  const beaconAmberMat = new THREE.MeshStandardMaterial({ color: 0xf5a623, emissive: 0xf5a623, emissiveIntensity: 0.9, roughness: 0.25 });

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
    parent: THREE.Group = staticRaw,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    m.userData['outline'] = outline;
    parent.add(m);
    return m;
  };

  // =========================================================================
  // A. FOUR MONUMENTAL LIMESTONE GATE PIERS + TRAFFIC SIGNAL HEADS
  // =========================================================================
  const buildPier = (px: number, pz: number, shaftW: number, shaftH: number, isInner: boolean) => {
    addBox(shaftW + 0.22, 0.35, shaftW + 0.22, px, 0.175, pz, limestoneMat, true, true);
    addBox(shaftW, shaftH, shaftW, px, 0.35 + shaftH * 0.5, pz, limestoneMat, true, true);
    const capY = 0.35 + shaftH;
    addBox(shaftW + 0.18, 0.16, shaftW + 0.18, px, capY + 0.08, pz, limestoneMat, true, false);
    const pyr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, shaftW * 0.72, 0.32, 4), limestoneMat);
    pyr.rotation.y = Math.PI / 4;
    pyr.position.set(px, capY + 0.32, pz);
    pyr.userData['outline'] = true;
    staticRaw.add(pyr);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 8), ironMat);
    neck.position.set(px, capY + 0.54, pz);
    staticRaw.add(neck);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), globeMat);
    globe.position.set(px, capY + 0.72, pz);
    globe.castShadow = false;
    staticRaw.add(globe);

    if (isInner) {
      // Side-mounted LED Traffic Signal Heads facing +Z and -Z oncoming traffic
      for (const zDir of [-1, 1]) {
        const sz = pz + zDir * (shaftW * 0.5 + 0.08);
        addBox(0.24, 0.52, 0.16, px, 2.25, sz, ironMat, false, false);
        const rLens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12), redSignalMat);
        rLens.rotation.x = Math.PI / 2;
        rLens.position.set(px, 2.36, sz + zDir * 0.07);
        rLens.userData['dynamic'] = true;
        group.add(rLens);
        const gLens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12), greenSignalMat);
        gLens.rotation.x = Math.PI / 2;
        gLens.position.set(px, 2.14, sz + zDir * 0.07);
        gLens.userData['dynamic'] = true;
        group.add(gLens);
      }
    }
  };

  buildPier(-(halfRoad + 0.48), 0, 0.78, 2.35, true);
  buildPier(halfRoad + 0.48, 0, 0.78, 2.35, true);
  buildPier(-(halfTotal + 0.15), 0, 0.65, 2.2, false);
  buildPier(halfTotal + 0.15, 0, 0.65, 2.2, false);

  // =========================================================================
  // B. FLARED-GLASS NEOCLASSICAL SECRET SERVICE GUARDHOUSE BOOTH
  // =========================================================================
  const gx = halfRoad + 1.55;
  const gz = 2.45; // +0.60m clear of gate piers (Z = 0)
  // Extended chamfered stone island pad supporting booth & both planters cleanly (Y = 0..0.12m)
  addBox(2.7, 0.12, 4.35, gx, 0.06, gz, limestoneMat, true, false);
  addBox(1.88, 0.03, 2.18, gx, 0.15, gz, slateRoofMat, false, false);

  // 4 separate perimeter lower walls (0.14m thick, Y = 0.12..1.15m) — genuinely hollow interior!
  addBox(2.1, 1.03, 0.14, gx, 0.635, gz + 1.13, limestoneMat, true, true);
  addBox(2.1, 1.03, 0.14, gx, 0.635, gz - 1.13, limestoneMat, true, true);
  addBox(0.14, 1.03, 2.12, gx - 0.98, 0.635, gz, limestoneMat, true, true);
  addBox(0.14, 1.03, 0.62, gx + 0.98, 0.635, gz - 0.75, limestoneMat, true, true);
  addBox(0.14, 1.03, 0.62, gx + 0.98, 0.635, gz + 0.75, limestoneMat, true, true);
  // Satin charcoal steel rear/side door (+X) strictly flush on lower wall (Y = 0.14..1.14m)
  addBox(0.16, 1.0, 0.92, gx + 0.98, 0.64, gz, ironMat, false, false);
  addBox(0.12, 0.94, 0.8, gx + 1.01, 0.64, gz, doorSteelMat, false, false);
  addBox(0.05, 0.04, 0.14, gx + 1.08, 0.98, gz - 0.24, chromeMat, false, false);

  // 4 outward-flared corner mullions (~9 deg flare, Y = 1.15..2.38m) + hollow perimeter sill & header bars
  const botHW = 1.05;
  const botHD = 1.2;
  const topHW = 1.23;
  const topHD = 1.38;
  const flareTiltX = Math.atan2(topHW - botHW, 1.23);
  const flareTiltZ = Math.atan2(topHD - botHD, 1.23);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const m = addBox(0.12, 1.25, 0.12, gx + sx * 1.14, 1.765, gz + sz * 1.29, ironMat, false, true);
      m.rotation.z = -sx * flareTiltX;
      m.rotation.x = sz * flareTiltZ;
    }
  }
  // Hollow 4-sided perimeter sill bars (Y = 1.15m) and header bars (Y = 2.36m) — NO full-width slab!
  addBox(2.14, 0.08, 0.12, gx, 1.15, gz + 1.14, ironMat, false, false);
  addBox(2.14, 0.08, 0.12, gx, 1.15, gz - 1.14, ironMat, false, false);
  addBox(0.12, 0.08, 2.4, gx - 1.01, 1.15, gz, ironMat, false, false);
  addBox(0.12, 0.08, 2.4, gx + 1.01, 1.15, gz, ironMat, false, false);
  addBox(2.48, 0.08, 0.12, gx, 2.36, gz + 1.32, ironMat, false, false);
  addBox(2.48, 0.08, 0.12, gx, 2.36, gz - 1.32, ironMat, false, false);
  addBox(0.12, 0.08, 2.76, gx - 1.18, 2.36, gz, ironMat, false, false);
  addBox(0.12, 0.08, 2.76, gx + 1.18, 2.36, gz, ironMat, false, false);

  // Strictly inset bilinear trapezoidal glass quads aligned to exact mullion centerlines
  const buildFaceQuad = (
    pBL: [number, number, number],
    pBR: [number, number, number],
    pTR: [number, number, number],
    pTL: [number, number, number],
    insetN: number,
  ) => {
    const ux = pBR[0] - pBL[0], uy = pBR[1] - pBL[1], uz = pBR[2] - pBL[2];
    const vx = pTL[0] - pBL[0], vy = pTL[1] - pBL[1], vz = pTL[2] - pBL[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx = (nx / len) * insetN;
    ny = (ny / len) * insetN;
    nz = (nz / len) * insetN;

    const bilerp = (u: number, v: number): [number, number, number] => [
      pBL[0] + (pBR[0] - pBL[0]) * u + (pTL[0] + (pTR[0] - pTL[0]) * u - (pBL[0] + (pBR[0] - pBL[0]) * u)) * v - nx,
      pBL[1] + (pBR[1] - pBL[1]) * u + (pTL[1] + (pTR[1] - pTL[1]) * u - (pBL[1] + (pBR[1] - pBL[1]) * u)) * v - ny,
      pBL[2] + (pBR[2] - pBL[2]) * u + (pTL[2] + (pTR[2] - pTL[2]) * u - (pBL[2] + (pBR[2] - pBL[2]) * u)) * v - nz,
    ];
    const q0 = bilerp(0.015, 0.015);
    const q1 = bilerp(0.985, 0.015);
    const q2 = bilerp(0.985, 0.985);
    const q3 = bilerp(0.015, 0.985);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [q0[0], q0[1], q0[2], q1[0], q1[1], q1[2], q2[0], q2[1], q2[2], q0[0], q0[1], q0[2], q2[0], q2[1], q2[2], q3[0], q3[1], q3[2]],
        3,
      ),
    );
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, glassMat);
    mesh.castShadow = false;
    group.add(mesh);
  };

  const bFL: [number, number, number] = [gx - botHW, 1.17, gz + botHD];
  const bFR: [number, number, number] = [gx + botHW, 1.17, gz + botHD];
  const bBR: [number, number, number] = [gx + botHW, 1.17, gz - botHD];
  const bBL: [number, number, number] = [gx - botHW, 1.17, gz - botHD];
  const tFL: [number, number, number] = [gx - topHW, 2.36, gz + topHD];
  const tFR: [number, number, number] = [gx + topHW, 2.36, gz + topHD];
  const tBR: [number, number, number] = [gx + topHW, 2.36, gz - topHD];
  const tBL: [number, number, number] = [gx - topHW, 2.36, gz - topHD];
  buildFaceQuad(bFL, bFR, tFR, tFL, 0.005); // Front (+Z)
  buildFaceQuad(bBR, bBL, tBL, tBR, 0.005); // Rear (-Z)
  buildFaceQuad(bFR, bBR, tBR, tFR, 0.005); // Right (+X)
  buildFaceQuad(bBL, bFL, tFL, tBL, 0.005); // Left (-X)

  // Visible Hollow Interior: slim front console desk (-X ONLY, depth = 0.38m, top Y = 0.96m)
  addBox(0.38, 0.06, 1.72, gx - 0.68, 0.93, gz, pedestalMat, false, false);
  addBox(0.06, 0.78, 0.06, gx - 0.82, 0.54, gz - 0.78, ironMat, false, false);
  addBox(0.06, 0.78, 0.06, gx - 0.82, 0.54, gz + 0.78, ironMat, false, false);
  addBox(0.28, 0.025, 0.14, gx - 0.6, 0.975, gz, ironMat, false, false); // Keyboard
  addBox(0.1, 0.06, 0.12, gx - 0.64, 0.99, gz + 0.62, ironMat, false, false); // Radio
  for (const mz of [gz - 0.36, gz + 0.36]) {
    addBox(0.05, 0.16, 0.05, gx - 0.74, 1.04, mz, ironMat, false, false); // Monitor stand on Y=0.96
    const bez = addBox(0.04, 0.25, 0.4, gx - 0.72, 1.18, mz, pedestalMat, false, false);
    bez.rotation.y = mz < gz ? 0.22 : -0.22;
    const scr = addBox(0.02, 0.2, 0.35, gx - 0.695, 1.18, mz, monitorScreenMat, false, false);
    scr.rotation.y = mz < gz ? 0.22 : -0.22;
  }
  // Seated Secret Service Uniformed Division officer on swivel chair behind desk (facing -X toward road)
  const boothOfficer = buildSeatedBoothOfficer();
  boothOfficer.position.set(gx + 0.06, 0.15, gz);
  boothOfficer.rotation.y = -Math.PI / 2;
  group.add(boothOfficer);

  // Standing-Seam Slate Hip Roof (Y = 2.38..3.27m) + exact corner-to-peak zinc hip ribs
  addBox(2.85, 0.14, 3.15, gx, 2.42, gz, limestoneMat, true, true);
  const hipGeo = new THREE.ConeGeometry(1.98, 0.78, 4);
  hipGeo.rotateY(Math.PI / 4);
  const hipRoof = new THREE.Mesh(hipGeo, slateRoofMat);
  hipRoof.scale.set(1.0, 1.0, 1.12);
  hipRoof.position.set(gx, 2.88, gz);
  hipRoof.castShadow = true;
  hipRoof.userData['outline'] = true;
  staticRaw.add(hipRoof);

  const roofHalfW = 1.98 * Math.SQRT1_2;
  const roofHalfD = roofHalfW * 1.12;
  const eaveTopY = 2.49;
  const apexY = 3.27;
  const upVec = new THREE.Vector3(0, 1, 0);
  const apexVec = new THREE.Vector3(0, apexY, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerA = new THREE.Vector3(sx * roofHalfW, eaveTopY, sz * roofHalfD);
      const dir = apexVec.clone().sub(cornerA);
      const len = dir.length();
      const mid = cornerA.clone().addScaledVector(dir, 0.5);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, len, 0.045), zincRibMat);
      rib.position.set(gx + mid.x, mid.y + 0.015, gz + mid.z);
      rib.quaternion.setFromUnitVectors(upVec, dir.normalize());
      staticRaw.add(rib);
    }
  }
  const roofFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.24, 8), zincRibMat);
  roofFinial.position.set(gx, 3.35, gz);
  staticRaw.add(roofFinial);

  // Exterior Micro-Details: CCTV mast, rear HVAC box, 2 flush limestone planters on extended pad
  addBox(0.05, 0.35, 0.05, gx - 1.22, 2.65, gz - 1.38, ironMat, false, false);
  addBox(0.1, 0.1, 0.18, gx - 1.22, 2.84, gz - 1.44, zincRibMat, false, false);
  addBox(0.55, 0.48, 0.28, gx, 0.42, gz - 1.34, zincRibMat, true, false);
  for (const pzOff of [-1.84, 1.84]) {
    addBox(0.95, 0.32, 0.55, gx, 0.28, gz + pzOff, limestoneMat, false, false);
    addBox(0.82, 0.3, 0.42, gx, 0.56, gz + pzOff, hedgeMat, false, false);
  }

  // =========================================================================
  // B2. 2 ARTICULATED ARMED TACTICAL SOLDIERS WITH CARBINES (SECRET SERVICE CAT)
  // =========================================================================
  interface ArmedGuardInstance {
    upperPivot: THREE.Group;
    baseYaw: number;
    phase: number;
  }
  const placeCheckpointGuard = (x: number, z: number, baseYaw: number, phase: number): ArmedGuardInstance => {
    const built = buildArmedTacticalGuard();
    built.group.position.set(x, 0.1, z);
    built.group.rotation.y = baseYaw;
    group.add(built.group);
    return { upperPivot: built.upperBody, baseYaw, phase };
  };

  const armedGuards: ArmedGuardInstance[] = [
    placeCheckpointGuard(halfRoad + 1.05, -0.95, Math.PI, 0),
    placeCheckpointGuard(-(halfRoad + 1.05), 1.05, 0, 1.7),
  ];

  // =========================================================================
  // C. MOTORIZED DOUBLE-LEAF WROUGHT-IRON VEHICLE GATES (MERGED PER LEAF)
  // =========================================================================
  const buildGateLeaf = (leafWidth: number, isRight: boolean): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(isRight ? halfRoad + 0.02 : -(halfRoad + 0.02), 0, 0);
    pivot.userData['dynamic'] = true;

    const dir = isRight ? -1 : 1;
    const geos: THREE.BufferGeometry[] = [];
    const pushBoxGeo = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(x, y, z);
      geos.push(g);
    };
    const midX = dir * (leafWidth * 0.5);
    pushBoxGeo(leafWidth, 0.08, 0.08, midX, 2.26, 0); // Top rail
    pushBoxGeo(leafWidth, 0.07, 0.08, midX, 1.22, 0); // Mid rail
    pushBoxGeo(leafWidth, 0.09, 0.08, midX, 0.2, 0); // Bottom rail
    pushBoxGeo(0.08, 2.15, 0.08, dir * 0.04, 1.22, 0); // Hinge stile
    pushBoxGeo(0.08, 2.15, 0.08, dir * (leafWidth - 0.04), 1.22, 0); // Latch stile

    const picketCount = Math.max(3, Math.floor(leafWidth / 0.22));
    for (let i = 1; i < picketCount; i++) {
      const px = dir * ((i / picketCount) * leafWidth);
      pushBoxGeo(0.035, 2.08, 0.035, px, 1.24, 0);
      const spear = new THREE.ConeGeometry(0.035, 0.12, 4);
      spear.translate(px, 2.34, 0);
      geos.push(spear);
    }

    const merged = mergeGeometries(geos.map((g) => g.toNonIndexed()), false);
    for (const g of geos) g.dispose();
    if (merged) {
      const mesh = new THREE.Mesh(merged, ironMat);
      mesh.castShadow = true;
      pivot.add(mesh);
    }
    group.add(pivot);
    return pivot;
  };

  const leftGatePivot = buildGateLeaf(halfRoad - 0.04, false);
  const rightGatePivot = buildGateLeaf(halfRoad - 0.04, true);

  // =========================================================================
  // D. ACTIVE ROADWAY ANTI-RAM BARRIER SUITE (BOOMS, WEDGE, 5 BOLLARDS)
  // =========================================================================
  // 1. Twin Motorized Striped Boom Barrier Arms (X = +-(halfRoad + 0.25), Z = +2.1)
  const buildBoomUnit = (isRight: boolean): THREE.Group => {
    const px = isRight ? halfRoad + 0.25 : -(halfRoad + 0.25);
    addBox(0.36, 1.02, 0.36, px, 0.51, 2.1, pedestalMat, true, true);
    addBox(0.4, 0.08, 0.4, px, 1.06, 2.1, safetyYellowMat, false, false);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), beaconAmberMat);
    led.position.set(px, 1.15, 2.1);
    led.userData['dynamic'] = true;
    group.add(led);

    // Gooseneck intercom post
    addBox(0.06, 1.1, 0.06, px, 0.55, 2.55, pedestalMat, false, false);
    addBox(0.14, 0.18, 0.12, px, 1.12, 2.52, safetyYellowMat, false, false);

    const armPivot = new THREE.Group();
    armPivot.position.set(px, 0.92, 2.1);
    armPivot.userData['dynamic'] = true;
    const armLen = halfRoad - 0.18;
    const dir = isRight ? -1 : 1;
    const armMesh = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.09, 0.05), boomMat);
    armMesh.position.set(dir * (armLen * 0.5), 0, 0);
    armMesh.castShadow = true;
    armPivot.add(armMesh);
    const tipCap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), redSignalMat);
    tipCap.position.set(dir * armLen, 0, 0);
    armPivot.add(tipCap);
    group.add(armPivot);
    return armPivot;
  };
  const leftBoomPivot = buildBoomUnit(false);
  const rightBoomPivot = buildBoomUnit(true);

  // Painted white road STOP bar lines across both approaching lanes at Z = +-3.6m
  for (const sz of [-3.6, 3.6]) {
    addBox(asphaltWidth - 0.3, 0.026, 0.38, 0, 0.013, sz, stopLineMat, false, false);
  }

  // 2. Embedded Hydraulic Steel Anti-Ram Wedge Barrier (Z = -1.15m)
  addBox(asphaltWidth - 0.6, 0.025, 1.15, 0, 0.0125, -1.15, trenchMat, false, false);
  const wedgePivot = new THREE.Group();
  wedgePivot.position.set(0, 0.03, -0.7);
  wedgePivot.userData['dynamic'] = true;
  const wedgePlate = new THREE.Mesh(
    new THREE.BoxGeometry(asphaltWidth - 0.85, 0.08, 0.92),
    wedgeMat,
  );
  wedgePlate.position.set(0, 0.01, -0.46);
  wedgePlate.castShadow = true;
  wedgePivot.add(wedgePlate);
  for (const hx of [-halfRoad * 0.55, 0, halfRoad * 0.55]) {
    // Seated strictly UNDERNEATH wedgePlate so nothing pokes through top yellow stripes when flat
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.38, 8), steelMat);
    cyl.position.set(hx, -0.22, -0.55);
    wedgePivot.add(cyl);
  }
  group.add(wedgePivot);

  // 3. Row of 5 Retractable Glowing Steel Bollards (Z = +0.95m)
  const bollardPivots: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const bx = -halfRoad + 0.8 + (i / 4) * (asphaltWidth - 1.6);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.034, 10), trenchMat);
    collar.position.set(bx, 0.017, 0.95);
    staticRaw.add(collar);

    const bGroup = new THREE.Group();
    bGroup.position.set(bx, -0.86, 0.95);
    bGroup.userData['dynamic'] = true;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.88, 10), steelMat);
    shaft.position.y = 0.44;
    shaft.castShadow = false;
    bGroup.add(shaft);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 10), ironMat);
    cap.position.y = 0.9;
    bGroup.add(cap);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.114, 0.06, 10), bollardRingMat);
    ring.position.y = 0.78;
    bGroup.add(ring);
    group.add(bGroup);
    bollardPivots.push(bGroup);
  }

  // =========================================================================
  // E. SIDEWALK ANTI-RAM BOLLARDS (INSTANCED) & PEDESTRIAN TURNSTILES
  // =========================================================================
  const fixedBollardPositions: [number, number][] = [
    [-(halfRoad + 0.45), 1.4], [-(halfRoad + 0.45), -1.4],
    [halfRoad + 0.45, 1.4], [halfRoad + 0.45, 3.2], [halfRoad + 0.45, -1.4],
  ];
  const fixedBollards = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.09, 0.1, 0.82, 8),
    steelMat,
    fixedBollardPositions.length,
  );
  fixedBollards.castShadow = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < fixedBollardPositions.length; i++) {
    const [bx, bz] = fixedBollardPositions[i]!;
    dummy.position.set(bx, 0.41, bz);
    dummy.updateMatrix();
    fixedBollards.setMatrixAt(i, dummy.matrix);
  }
  group.add(fixedBollards);

  // Pedestrian Turnstile Arches on Left & Right Sidewalks (Z = 0, generous ~1.5-1.8m passage)
  for (const side of [-1, 1]) {
    const spanStart = side * (halfRoad + 0.87);
    const spanEnd = side * (halfTotal - 0.18);
    const midX = (spanStart + spanEnd) * 0.5;
    const spanW = Math.abs(spanEnd - spanStart);
    addBox(spanW, 0.08, 0.1, midX, 1.95, 0, ironMat, false, false);
    addBox(0.08, 1.9, 0.1, spanStart + side * 0.06, 0.95, 0, ironMat, false, false);
    addBox(0.08, 1.9, 0.1, spanEnd - side * 0.06, 0.95, 0, ironMat, false, false);
    addBox(0.12, 0.92, 0.14, midX, 0.46, 0, ironMat, false, false);
    addBox(spanW * 0.72, 0.05, 0.05, midX, 0.78, 0, steelMat, false, false);
  }

  // =========================================================================
  // STATIC BATCHING + INK OUTLINES
  // =========================================================================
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
  group.add(optimized);

  if (inkPositions.length > 0) {
    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
    const inkLines = new THREE.LineSegments(inkGeo, inkMat);
    inkLines.castShadow = false;
    group.add(inkLines);
  }

  // Animation state (zero per-frame allocations)
  let currentMode: CheckpointMode = 'screening';
  let boomOpenInScreening = false;
  let gateAngle = Math.PI * 0.48;
  let boomAngle = 0;
  let wedgeAngle = 0;
  let bollardY = -0.86;

  const setMode = (mode: CheckpointMode) => {
    currentMode = mode;
    if (mode !== 'screening') boomOpenInScreening = false;
  };

  return {
    group,
    setMode,
    getMode: () => currentMode,
    toggleBoom: () => {
      if (currentMode === 'screening') {
        boomOpenInScreening = !boomOpenInScreening;
      }
    },
    update(dt: number, elapsed: number) {
      const k = 1 - Math.exp(-6 * Math.min(dt, 0.05));
      const targetGate = currentMode === 'lockdown' ? 0 : Math.PI * 0.48;
      const targetBoom =
        currentMode === 'open' || (currentMode === 'screening' && boomOpenInScreening)
          ? (82 * Math.PI) / 180
          : 0;
      const targetWedge = currentMode === 'lockdown' ? (38 * Math.PI) / 180 : 0;
      const targetBollardY = currentMode === 'lockdown' ? 0.0 : -0.86;

      gateAngle += (targetGate - gateAngle) * k;
      boomAngle += (targetBoom - boomAngle) * k;
      wedgeAngle += (targetWedge - wedgeAngle) * k;
      bollardY += (targetBollardY - bollardY) * k;

      leftGatePivot.rotation.y = gateAngle;
      rightGatePivot.rotation.y = -gateAngle;
      leftBoomPivot.rotation.z = boomAngle;
      rightBoomPivot.rotation.z = -boomAngle;
      wedgePivot.rotation.x = wedgeAngle;
      for (let i = 0; i < bollardPivots.length; i++) {
        bollardPivots[i]!.position.y = bollardY;
      }

      // Armed guards living scan & breathing bob (zero allocations)
      for (let i = 0; i < armedGuards.length; i++) {
        const g = armedGuards[i]!;
        const targetScan = currentMode === 'lockdown' ? 0 : Math.sin(elapsed * 0.85 + g.phase) * 0.28;
        g.upperPivot.rotation.y += (targetScan - g.upperPivot.rotation.y) * k;
        g.upperPivot.position.y = 0.86 + Math.sin(elapsed * 2.1 + g.phase) * 0.008;
      }

      // Emissive status indicators (ONLY active lens glows!)
      if (currentMode === 'open') {
        greenSignalMat.emissive.setHex(0x2ee86c);
        greenSignalMat.emissiveIntensity = 1.4;
        redSignalMat.emissiveIntensity = 0.0;
        bollardRingMat.color.setHex(0x38d66b);
        bollardRingMat.emissive.setHex(0x38d66b);
        bollardRingMat.emissiveIntensity = 1.0;
        beaconAmberMat.emissiveIntensity = 0.15;
      } else if (currentMode === 'screening') {
        const blink = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
        if (boomOpenInScreening) {
          greenSignalMat.emissive.setHex(0x2ee86c);
          greenSignalMat.emissiveIntensity = 1.3;
          redSignalMat.emissiveIntensity = 0.0;
        } else {
          greenSignalMat.emissiveIntensity = 0.0;
          redSignalMat.emissive.setHex(0xf5a623);
          redSignalMat.emissiveIntensity = 1.3;
        }
        bollardRingMat.color.setHex(0xf5a623);
        bollardRingMat.emissive.setHex(0xf5a623);
        bollardRingMat.emissiveIntensity = 0.7 + blink * 0.7;
        beaconAmberMat.emissiveIntensity = 0.35 + blink * 1.1;
      } else {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 7.5);
        greenSignalMat.emissiveIntensity = 0.0;
        redSignalMat.emissive.setHex(0xff352b);
        redSignalMat.emissiveIntensity = 1.5;
        bollardRingMat.color.setHex(0xff3b30);
        bollardRingMat.emissive.setHex(0xff3b30);
        bollardRingMat.emissiveIntensity = 1.1 + pulse * 1.2;
        beaconAmberMat.emissiveIntensity = 0.5 + pulse * 1.4;
      }
    },
    dispose() {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
        }
      });
      limestoneMat.dispose();
      slateRoofMat.dispose();
      zincRibMat.dispose();
      ironMat.dispose();
      glassMat.dispose();
      steelMat.dispose();
      boomMat.dispose();
      wedgeMat.dispose();
      pedestalMat.dispose();
      safetyYellowMat.dispose();
      trenchMat.dispose();
      globeMat.dispose();
      monitorScreenMat.dispose();
      doorSteelMat.dispose();
      chromeMat.dispose();
      stopLineMat.dispose();
      navyUniformMat.dispose();
      skinMat.dispose();
      tacBootMat.dispose();
      tacPantsMat.dispose();
      tacVestMat.dispose();
      tacHelmetMat.dispose();
      rifleMat.dispose();
      goldPatchMat.dispose();
      hedgeMat.dispose();
      inkMat.dispose();
      redSignalMat.dispose();
      greenSignalMat.dispose();
      bollardRingMat.dispose();
      beaconAmberMat.dispose();
    },
  };
}
