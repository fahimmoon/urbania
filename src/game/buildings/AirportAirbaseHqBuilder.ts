import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import { createC130HerculesAircraft } from '../vehicles/C130HerculesAircraft';

export interface AirbaseHqInstance {
  group: THREE.Group;
  setEveningMode(isEve: boolean): void;
  update(dt: number, elapsed: number): void;
}

// ---------------------------------------------------------------------------
// Module-Level Cached Procedural PBR Textures
// ---------------------------------------------------------------------------
let cachedRampTex: THREE.CanvasTexture | null = null;
let cachedHqConcColor: THREE.CanvasTexture | null = null;
let cachedHqConcBump: THREE.CanvasTexture | null = null;
let cachedHqSignTex: THREE.CanvasTexture | null = null;
let cachedRadomeTex: THREE.CanvasTexture | null = null;
let cachedFenceTex: THREE.CanvasTexture | null = null;

const RAMP_X0 = -101.0;
const RAMP_W = 48.0; // X ∈ [-101.0, -53.0]
const RAMP_Z0 = -16.2;
const RAMP_D = 37.7; // Z ∈ [-16.2, +21.5]

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function getMilitaryRampTexture(): THREE.CanvasTexture {
  if (cachedRampTex) return cachedRampTex;
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);

  const pxX = S / RAMP_W;
  const pxZ = S / RAMP_D;
  const wx = (x: number) => (x - RAMP_X0) * pxX;
  const wz = (z: number) => (z - RAMP_Z0) * pxZ;
  const rect = (x0: number, z0: number, x1: number, z1: number) =>
    ctx.fillRect(wx(x0), wz(z0), (x1 - x0) * pxX, (z1 - z0) * pxZ);

  // Heavy military concrete apron slab (X ∈ [-98, -56], Z ∈ [-11.5, +8.5])
  ctx.fillStyle = '#c8c5bc';
  rect(-98, -11.5, -56, 8.5);

  // Subtle concrete expansion grid joints
  ctx.strokeStyle = 'rgba(72,70,64,0.28)';
  ctx.lineWidth = 2;
  for (let x = -98; x <= -56; x += 6) {
    ctx.beginPath(); ctx.moveTo(wx(x), wz(-11.5)); ctx.lineTo(wx(x), wz(8.5)); ctx.stroke();
  }
  for (let z = -11.5; z <= 8.5; z += 5) {
    ctx.beginPath(); ctx.moveTo(wx(-98), wz(z)); ctx.lineTo(wx(-56), wz(z)); ctx.stroke();
  }

  // Asphalt taxiway connector throat leading north into Taxiway Alpha (X ∈ [-81, -69], Z ∈ [-16.2, -11.5])
  ctx.fillStyle = '#282c34';
  rect(-81, -16.2, -69, -11.5);

  // Tactical yellow taxi centerline & C-130 parking lead-in + stop bar
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(wx(-75), wz(-16.2));
  ctx.lineTo(wx(-75), wz(-7.2));
  ctx.quadraticCurveTo(wx(-75), wz(-3.5), wx(-70.5), wz(-0.8));
  ctx.lineTo(wx(-67.2), wz(1.2));
  ctx.stroke();

  // Nose gear yellow stop bar
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(wx(-68.6), wz(-0.4));
  ctx.lineTo(wx(-65.8), wz(2.6));
  ctx.stroke();

  // Side concrete walkway around Airbase Command HQ
  ctx.fillStyle = '#d5d1c8';
  rect(-98.5, 8.5, -73.5, 20.5);

  cachedRampTex = new THREE.CanvasTexture(c);
  cachedRampTex.colorSpace = THREE.SRGBColorSpace;
  cachedRampTex.anisotropy = 4;
  return cachedRampTex;
}

function getHqConcreteTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedHqConcColor && cachedHqConcBump) return [cachedHqConcColor, cachedHqConcBump];
  const [cc, cctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#d8dee4';
  cctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 256, 256);
  cctx.strokeStyle = 'rgba(70,80,92,0.34)';
  cctx.lineWidth = 2;
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 3;
  for (let y = 0; y <= 256; y += 64) {
    cctx.beginPath(); cctx.moveTo(0, y); cctx.lineTo(256, y); cctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(256, y); bctx.stroke();
  }
  for (let x = 0; x <= 256; x += 128) {
    cctx.beginPath(); cctx.moveTo(x, 0); cctx.lineTo(x, 256); cctx.stroke();
    bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x, 256); bctx.stroke();
  }
  cachedHqConcColor = new THREE.CanvasTexture(cc);
  cachedHqConcColor.colorSpace = THREE.SRGBColorSpace;
  cachedHqConcColor.wrapS = THREE.RepeatWrapping;
  cachedHqConcColor.wrapT = THREE.RepeatWrapping;
  cachedHqConcBump = new THREE.CanvasTexture(bc);
  cachedHqConcBump.wrapS = THREE.RepeatWrapping;
  cachedHqConcBump.wrapT = THREE.RepeatWrapping;
  return [cachedHqConcColor, cachedHqConcBump];
}

function getAirbaseSignTexture(): THREE.CanvasTexture {
  if (cachedHqSignTex) return cachedHqSignTex;
  const [c, ctx] = makeCanvas(512, 64);
  ctx.fillStyle = '#182230';
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = '#b84a27';
  ctx.fillRect(0, 54, 512, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AIRBASE COMMAND', 256, 28);
  cachedHqSignTex = new THREE.CanvasTexture(c);
  cachedHqSignTex.colorSpace = THREE.SRGBColorSpace;
  return cachedHqSignTex;
}

function getRadomeTexture(): THREE.CanvasTexture {
  if (cachedRadomeTex) return cachedRadomeTex;
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#ea580c';
  for (let y = 0; y < 128; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      if ((x / 32 + y / 32) % 2 === 0 && y < 64) {
        ctx.fillRect(x, y, 32, 32);
      }
    }
  }
  ctx.strokeStyle = 'rgba(80,86,96,0.32)';
  ctx.lineWidth = 2;
  for (let i = -128; i < 384; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + 128, 0); ctx.lineTo(i, 128); ctx.stroke();
  }
  cachedRadomeTex = new THREE.CanvasTexture(c);
  cachedRadomeTex.colorSpace = THREE.SRGBColorSpace;
  return cachedRadomeTex;
}

function getChainFenceTexture(): THREE.CanvasTexture {
  if (cachedFenceTex) return cachedFenceTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(175,186,198,0.85)';
  ctx.lineWidth = 3;
  for (let i = -128; i <= 256; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + 128, 0); ctx.lineTo(i, 128); ctx.stroke();
  }
  cachedFenceTex = new THREE.CanvasTexture(c);
  cachedFenceTex.colorSpace = THREE.SRGBColorSpace;
  cachedFenceTex.wrapS = THREE.RepeatWrapping;
  cachedFenceTex.wrapT = THREE.RepeatWrapping;
  cachedFenceTex.repeat.set(8, 2);
  return cachedFenceTex;
}

/**
 * Builds the Airbase Command HQ, concrete military ramp, yellow ground-power cart,
 * and parked showcase PAF C-130 Hercules Tactical Transport on the west airfield zone
 * (`X ∈ [-101.0, -53.0], Z ∈ [-16.2, +21.5]`) — zero PointLights, zero transmission!
 */
export function createAirportAirbaseHq(): AirbaseHqInstance {
  const group = new THREE.Group();
  group.name = 'AirportAirbaseHqComplex';
  const staticGroup = new THREE.Group();

  const [concColor, concBump] = getHqConcreteTextures();
  const rampTex = getMilitaryRampTexture();
  const signTex = getAirbaseSignTexture();
  const radomeTex = getRadomeTexture();
  const fenceTex = getChainFenceTexture();

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee4, map: concColor, bumpMap: concBump, bumpScale: 0.022, roughness: 0.76, metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.74, metalness: 0.05 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb84a27, roughness: 0.45, metalness: 0.18 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c728a, roughness: 0.35, metalness: 0.62 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x16324f, metalness: 0.22, roughness: 0.08, transparent: true, opacity: 0.6, envMapIntensity: 1.5, depthWrite: false,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xcfd6de, metalness: 0.82, roughness: 0.26 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x242b35, metalness: 0.6, roughness: 0.36 });
  const radomeMat = new THREE.MeshStandardMaterial({ map: radomeTex, roughness: 0.42, metalness: 0.08 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.5, metalness: 0.06 });
  const gpuYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.12 });
  const coneOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6, metalness: 0.04 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.9, metalness: 0.02 });
  const fenceMat = new THREE.MeshStandardMaterial({
    map: fenceTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.4,
  });
  const rampMat = new THREE.MeshLambertMaterial({
    map: rampTex, transparent: true, alphaTest: 0.08, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex, emissiveMap: signTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.72, roughness: 0.32,
  });
  const beaconRedMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e, toneMapped: false });

  const addBox = (
    w: number, h: number, d: number, mat: THREE.Material,
    x: number, y: number, z: number, cast = false,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    staticGroup.add(m);
    return m;
  };

  // 1. Single Baked Concrete Military Ramp & Taxiway Alpha Connector
  const rampMesh = new THREE.Mesh(new THREE.PlaneGeometry(RAMP_W, RAMP_D), rampMat);
  rampMesh.rotation.x = -Math.PI / 2;
  rampMesh.position.set(RAMP_X0 + RAMP_W * 0.5, 0.214, RAMP_Z0 + RAMP_D * 0.5);
  rampMesh.castShadow = false;
  rampMesh.receiveShadow = true;
  rampMesh.userData['dynamic'] = true;
  group.add(rampMesh);

  // 2. Two-Story Airbase Command HQ Building (X ∈ [-97.0, -75.0], Z ∈ [9.2, 18.8])
  const hqX = -86.0;
  const hqZ = 14.0;
  addBox(22.0, 6.2, 9.6, concreteMat, hqX, 3.3, hqZ, true);
  addBox(22.4, 0.36, 10.0, trimMat, hqX, 6.45, hqZ, false);
  addBox(21.0, 0.22, 8.6, roofMat, hqX, 6.62, hqZ, false);

  // Ribbon tinted windows + terracotta architectural accent band across both floors
  for (const wy of [2.1, 4.95]) {
    addBox(22.08, 1.32, 8.0, glassMat, hqX, wy, hqZ, false);
    addBox(21.6, 1.32, 9.68, glassMat, hqX, wy, hqZ, false);
  }
  addBox(22.24, 0.92, 9.84, terracottaMat, hqX, 3.55, hqZ, false);

  // Central full-height glass atrium portal + backlit AIRBASE COMMAND sign + portico canopy
  addBox(5.8, 5.8, 0.22, darkMetalMat, hqX, 3.2, 9.15, false);
  addBox(5.2, 4.8, 0.14, glassMat, hqX, 2.8, 9.08, false);
  addBox(6.2, 0.24, 1.8, trimMat, hqX, 2.65, 8.35, true);
  addBox(6.4, 0.88, 0.18, darkMetalMat, hqX, 5.65, 9.08, false);
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 0.78), signMat);
  signMesh.rotation.y = Math.PI;
  signMesh.position.set(hqX, 5.65, 8.98);
  staticGroup.add(signMesh);

  // Rooftop Geodesic White-and-Orange Radar Radome + Twin Satellite Dishes + Beacons
  const radBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.75, 14), trimMat);
  radBase.position.set(hqX, 7.05, hqZ);
  const radome = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), radomeMat);
  radome.position.set(hqX, 8.65, hqZ);
  radome.castShadow = true;
  staticGroup.add(radBase, radome);

  for (const sx of [-6.8, 6.8]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 8), aluminumMat);
    mast.position.set(hqX + sx, 7.25, hqZ);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.82, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), whiteMat);
    dish.position.set(hqX + sx, 7.95, hqZ);
    dish.rotation.x = Math.PI * 0.65;
    staticGroup.add(mast, dish);
  }
  for (const [bx, bz] of [[-10.4, -4.4], [10.4, -4.4], [-10.4, 4.4], [10.4, 4.4]] as const) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconRedMat);
    b.position.set(hqX + bx, 6.85, hqZ + bz);
    staticGroup.add(b);
  }

  // Yellow GPU Ground Power Cart, Towbar & Safety Cones beside parked C-130
  addBox(1.85, 1.05, 1.02, gpuYellowMat, -62.5, 0.92, 4.2, true);
  addBox(1.4, 0.12, 0.85, darkMetalMat, -62.5, 0.42, 4.2, false);
  for (const wx of [-0.6, 0.6]) {
    for (const wz of [-0.45, 0.45]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10), tireMat);
      tw.rotation.x = Math.PI / 2;
      tw.position.set(-62.5 + wx, 0.44, 4.2 + wz);
      staticGroup.add(tw);
    }
  }
  for (const [cx, cz] of [[-78.5, 4.5], [-63.5, -6.2], [-66.5, 7.4]] as const) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 8), coneOrangeMat);
    cone.position.set(cx, 0.46, cz);
    staticGroup.add(cone);
  }

  // Chain-link perimeter security fence separating military zone from civilian plaza
  const fencePanel = new THREE.Mesh(new THREE.PlaneGeometry(31.5, 2.3), fenceMat);
  fencePanel.rotation.y = Math.PI / 2;
  fencePanel.position.set(-54.5, 1.35, 4.5);
  staticGroup.add(fencePanel);
  for (let z = -11.0; z <= 20.0; z += 4.4) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), aluminumMat);
    p.position.set(-54.5, 1.45, z);
    staticGroup.add(p);
  }

  // 3. Parked Showcase PAF C-130 Hercules Tactical Transport on Concrete Military Ramp
  const c130 = createC130HerculesAircraft();
  c130.group.position.set(-72.0, 0.216, -2.2);
  c130.group.rotation.y = 0.55;
  c130.group.userData['dynamic'] = true;
  group.add(c130.group);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  return {
    group,
    setEveningMode(isEve: boolean) {
      signMat.emissiveIntensity = isEve ? 1.4 : 0.72;
    },
    update(dt: number, elapsed: number) {
      const pulse = Math.sin(elapsed * 2.8) > 0.1;
      beaconRedMat.color.setHex(pulse ? 0xff2b2b : 0x450a0a);
      c130.update(dt, elapsed, {
        enginesOn: false,
        navLightsOn: true,
        boardingOpen: false,
      });
    },
  };
}
