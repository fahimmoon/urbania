import * as THREE from 'three';

export interface AircraftAnimState {
  enginesOn: boolean;
  navLightsOn: boolean;
  boardingOpen: boolean;
  interiorView?: boolean;
  insideCamera?: boolean;
}

export interface AircraftInstance {
  group: THREE.Group;
  update(dt: number, elapsed: number, state: AircraftAnimState): void;
}

export interface FuselageStation {
  z: number;
  rx: number;
  yBot: number;
  yTop: number;
  power?: number;
}

export interface WingStation {
  x: number;
  y: number;
  zLE: number;
  zTE: number;
  thickness: number;
  camber?: number;
}

export interface FinStation {
  y: number;
  zLE: number;
  zTE: number;
  halfThick: number;
}

export interface AircraftMaterials {
  white: THREE.MeshPhysicalMaterial;
  wingWhite: THREE.MeshPhysicalMaterial;
  terracotta: THREE.MeshPhysicalMaterial;
  slateBlue: THREE.MeshPhysicalMaterial;
  navy: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshPhysicalMaterial;
  verdigris: THREE.MeshPhysicalMaterial;
  piaGreen: THREE.MeshPhysicalMaterial;
  piaGold: THREE.MeshPhysicalMaterial;
  cockpitMask: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  tire: THREE.MeshStandardMaterial;
  silver: THREE.MeshPhysicalMaterial;
  darkCharcoal: THREE.MeshStandardMaterial;
  cabinGlow: THREE.MeshStandardMaterial;
  propBlur: THREE.MeshBasicMaterial;
}

let cachedMats: AircraftMaterials | null = null;
let cachedSkinTex: THREE.CanvasTexture | null = null;
let cachedSkinNormal: THREE.CanvasTexture | null = null;
let cachedSkinRough: THREE.CanvasTexture | null = null;
let cachedWingTex: THREE.CanvasTexture | null = null;
let cachedTarmacTex: THREE.CanvasTexture | null = null;
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
let cachedSeatMat: THREE.MeshStandardMaterial | null = null;
let cachedDoorMat: THREE.MeshPhysicalMaterial | null = null;
let cachedCargoDoorMat: THREE.MeshPhysicalMaterial | null = null;
let cachedWindowMat: THREE.MeshPhysicalMaterial | null = null;
let cachedGulfstreamWindowMat: THREE.MeshPhysicalMaterial | null = null;
let cachedTurbofanMat: THREE.MeshStandardMaterial | null = null;
let cachedDarkDuctMat: THREE.MeshStandardMaterial | null = null;
const cachedTailLiveryMats = new Map<string, THREE.MeshPhysicalMaterial>();
const cachedPiaMarkhorMats = new Map<boolean, THREE.MeshPhysicalMaterial>();
const cachedPakFlagMats = new Map<boolean, THREE.MeshPhysicalMaterial>();
const cachedPiaRegMats = new Map<string, THREE.MeshPhysicalMaterial>();
let cachedPiaTitleMat: THREE.MeshPhysicalMaterial | null = null;
let cachedPiaSubtitleMat: THREE.MeshPhysicalMaterial | null = null;
let cachedPiaUrduMat: THREE.MeshPhysicalMaterial | null = null;
let cachedWingletLiveryMat: THREE.MeshPhysicalMaterial | null = null;
let cachedNavLensRedMat: THREE.MeshPhysicalMaterial | null = null;
let cachedNavLensGreenMat: THREE.MeshPhysicalMaterial | null = null;
let cachedNavLensGeo: THREE.SphereGeometry | null = null;

const INK_COLOR = 0x2c2824;

function buildAircraftSkinTextures(): [
  THREE.CanvasTexture,
  THREE.CanvasTexture,
  THREE.CanvasTexture,
] {
  if (cachedSkinTex && cachedSkinNormal && cachedSkinRough) {
    return [cachedSkinTex, cachedSkinNormal, cachedSkinRough];
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d2d8e0';
  ctx.fillRect(0, 0, 256, 256);

  // Tangent-space normal map (neutral = #8080ff)
  const n = document.createElement('canvas');
  n.width = 256;
  n.height = 256;
  const nctx = n.getContext('2d')!;
  nctx.fillStyle = '#8080ff';
  nctx.fillRect(0, 0, 256, 256);

  // Roughness map (glossy center panels, slightly rougher panel seams)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 256;
  const rctx = rCanvas.getContext('2d')!;
  rctx.fillStyle = '#d4d4d4';
  rctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(68, 78, 92, 0.28)';
  ctx.lineWidth = 1.2;
  rctx.strokeStyle = '#ffffff';
  rctx.lineWidth = 1.5;

  for (let p = 32; p < 256; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();

    rctx.beginPath();
    rctx.moveTo(p, 0);
    rctx.lineTo(p, 256);
    rctx.stroke();

    // Tangent-space X bevel across vertical seam
    nctx.fillStyle = '#6480ff';
    nctx.fillRect(p - 1, 0, 1, 256);
    nctx.fillStyle = '#9c80ff';
    nctx.fillRect(p, 0, 1, 256);
  }
  for (let row = 48; row < 256; row += 64) {
    ctx.beginPath();
    ctx.moveTo(0, row);
    ctx.lineTo(256, row);
    ctx.stroke();

    rctx.beginPath();
    rctx.moveTo(0, row);
    rctx.lineTo(256, row);
    rctx.stroke();

    nctx.fillStyle = '#8064ff';
    nctx.fillRect(0, row - 1, 256, 1);
    nctx.fillStyle = '#809cff';
    nctx.fillRect(0, row, 256, 1);
  }

  // Subtle rivet dots along major seams
  ctx.fillStyle = 'rgba(72, 82, 96, 0.24)';
  for (let p = 32; p < 256; p += 64) {
    for (let y = 8; y < 256; y += 14) {
      ctx.fillRect(p + 3, y, 1.5, 1.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const normal = new THREE.CanvasTexture(n);
  normal.wrapS = THREE.RepeatWrapping;
  normal.wrapT = THREE.RepeatWrapping;
  normal.repeat.set(3, 2);
  normal.needsUpdate = true;

  const rough = new THREE.CanvasTexture(rCanvas);
  rough.wrapS = THREE.RepeatWrapping;
  rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(3, 2);
  rough.needsUpdate = true;

  cachedSkinTex = tex;
  cachedSkinNormal = normal;
  cachedSkinRough = rough;
  return [tex, normal, rough];
}

function buildWingPanelTexture(): THREE.CanvasTexture {
  if (cachedWingTex) return cachedWingTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cdd4dd';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle wing rib lines & flap/aileron hinge line
  ctx.strokeStyle = 'rgba(115, 110, 102, 0.24)';
  ctx.lineWidth = 1.2;
  for (let x = 24; x < 256; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  // Trailing flap/aileron seam
  ctx.strokeStyle = 'rgba(85, 80, 74, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 184);
  ctx.lineTo(256, 184);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedWingTex = tex;
  return tex;
}

export function buildTarmacRunwayPad(
  width: number,
  length: number,
): THREE.Mesh {
  if (!cachedTarmacTex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#2b303a';
    ctx.fillRect(0, 0, 256, 256);
    // Fine asphalt aggregate grain
    for (let i = 0; i < 1800; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, y, 2, 2);
    }
    // Painted yellow centerline & nosewheel stop bar
    ctx.fillStyle = '#d9b23c';
    ctx.fillRect(125, 18, 6, 220);
    ctx.fillRect(102, 46, 52, 5);
    // Crisp white edge stripes
    ctx.fillStyle = 'rgba(225, 228, 232, 0.72)';
    ctx.fillRect(10, 0, 4, 256);
    ctx.fillRect(242, 0, 4, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    cachedTarmacTex = tex;
  }

  const geo = new THREE.PlaneGeometry(width, length);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    map: cachedTarmacTex,
    roughness: 0.9,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const pad = new THREE.Mesh(geo, mat);
  pad.position.y = 0.008;
  pad.receiveShadow = true;
  pad.castShadow = false;
  return pad;
}

export function buildContactShadowPlane(
  width: number,
  length: number,
): THREE.Mesh {
  if (!cachedContactShadowTex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(8, 10, 14, 0.58)');
    grad.addColorStop(0.55, 'rgba(10, 12, 16, 0.28)');
    grad.addColorStop(1, 'rgba(10, 12, 16, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    cachedContactShadowTex = tex;
  }
  const geo = new THREE.PlaneGeometry(width, length);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: cachedContactShadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.015;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export function buildCockpitInterior(
  parent: THREE.Group,
  mats: AircraftMaterials,
  centerY: number,
  centerZ: number,
  width: number,
): void {
  if (!cachedSeatMat) {
    cachedSeatMat = new THREE.MeshStandardMaterial({
      color: 0x9c7a5c,
      roughness: 0.72,
      metalness: 0.02,
    });
  }
  const w = width * 0.62;
  const tub = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.14, 0.48),
    mats.darkCharcoal,
  );
  tub.position.set(0, centerY - 0.06, centerZ);
  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.86, 0.12, 0.16),
    mats.darkCharcoal,
  );
  dash.position.set(0, centerY + 0.02, centerZ + 0.18);
  parent.add(tub, dash);

  const seatOffset = w * 0.25;
  for (const sx of [-seatOffset, seatOffset]) {
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.28, 0.06, 0.2),
      cachedSeatMat,
    );
    cushion.position.set(sx, centerY + 0.02, centerZ - 0.04);
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.26, 0.24, 0.06),
      cachedSeatMat,
    );
    back.position.set(sx, centerY + 0.13, centerZ - 0.13);
    back.rotation.x = -0.14;
    parent.add(cushion, back);
  }
}

export function getSharedAircraftMaterials(): AircraftMaterials {
  if (cachedMats) return cachedMats;
  const [skinTex, skinNormal, skinRough] = buildAircraftSkinTextures();
  const wingTex = buildWingPanelTexture();
  cachedMats = {
    white: new THREE.MeshPhysicalMaterial({
      map: skinTex,
      normalMap: skinNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughnessMap: skinRough,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.5,
      envMapIntensity: 1.25,
    }),
    wingWhite: new THREE.MeshPhysicalMaterial({
      map: wingTex,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.5,
      envMapIntensity: 1.25,
    }),
    terracotta: new THREE.MeshPhysicalMaterial({
      color: 0xb55d47,
      roughness: 0.2,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.3,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    slateBlue: new THREE.MeshPhysicalMaterial({
      color: 0x4f6d82,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.3,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    navy: new THREE.MeshPhysicalMaterial({
      color: 0x23344d,
      roughness: 0.2,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xe8be4a,
      roughness: 0.22,
      metalness: 0.72,
      clearcoat: 0.6,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    verdigris: new THREE.MeshPhysicalMaterial({
      color: 0x6ea89b,
      roughness: 0.2,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.3,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    piaGreen: new THREE.MeshPhysicalMaterial({
      color: 0x01411c,
      roughness: 0.25,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.4,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    piaGold: new THREE.MeshPhysicalMaterial({
      color: 0xc8a045,
      roughness: 0.24,
      metalness: 0.45,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    cockpitMask: new THREE.MeshPhysicalMaterial({
      color: 0x10141c,
      roughness: 0.22,
      metalness: 0.14,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.2,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x0a111e,
      roughness: 0.05,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      ior: 1.5,
      reflectivity: 0.95,
      envMapIntensity: 2.0,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    tire: new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.88, metalness: 0.02 }),
    silver: new THREE.MeshPhysicalMaterial({
      color: 0xd8dde3,
      roughness: 0.24,
      metalness: 0.88,
      anisotropy: 0.55,
    }),
    darkCharcoal: new THREE.MeshStandardMaterial({ color: 0x2c2e34, roughness: 0.58, metalness: 0.1 }),
    cabinGlow: new THREE.MeshStandardMaterial({
      color: 0xffefc4,
      emissive: new THREE.Color(0xffdca0),
      emissiveIntensity: 0.85,
      roughness: 0.4,
    }),
    propBlur: new THREE.MeshBasicMaterial({
      color: 0xd8dfe6,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
  return cachedMats;
}

export function addAircraftInk(mesh: THREE.Mesh, thresholdAngle = 42): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: INK_COLOR }));
  mesh.add(line);
}

/**
 * Evaluates Catmull-Rom subdivided fuselage stations so both the hull loft
 * and any surface-conforming cockpit visor/radome seam sample the EXACT same mesh profile.
 */
export function evaluateFuselageStations(
  rawStations: FuselageStation[],
  axialSubdivs = 1,
): FuselageStation[] {
  if (axialSubdivs <= 1 || rawStations.length < 3) {
    return rawStations;
  }
  const zCurve = new THREE.CatmullRomCurve3(
    rawStations.map((s) => new THREE.Vector3(s.rx, s.yBot, s.z)),
    false,
    'centripetal',
    0.35,
  );
  const topCurve = new THREE.CatmullRomCurve3(
    rawStations.map((s) => new THREE.Vector3(s.power ?? 2.1, s.yTop, s.z)),
    false,
    'centripetal',
    0.35,
  );
  const total = (rawStations.length - 1) * axialSubdivs;
  const stations: FuselageStation[] = [];
  for (let i = 0; i <= total; i++) {
    const t = i / total;
    const p1 = zCurve.getPoint(t);
    const p2 = topCurve.getPoint(t);
    stations.push({
      z: p1.z,
      rx: Math.max(0.01, p1.x),
      yBot: p1.y,
      yTop: p2.y,
      power: p2.x,
    });
  }
  return stations;
}

/**
 * Generates a smooth closed (or open-ended) BufferGeometry by lofting rounded superellipse
 * cross-sections across longitudinal Z stations (+Z = nose, -Z = tail).
 * Supports Catmull-Rom longitudinal subdivision (`axialSubdivs`) for seamless curves.
 */
export function buildLoftedFuselage(
  rawStations: FuselageStation[],
  radialSegs = 48,
  axialSubdivs = 1,
  openEnds = false,
): THREE.BufferGeometry {
  const stations = evaluateFuselageStations(rawStations, axialSubdivs);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringVerts = radialSegs;

  const zMin = stations[stations.length - 1]!.z;
  const zMax = stations[0]!.z;
  const zSpan = Math.max(0.1, zMax - zMin);

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s]!;
    const yMid = (st.yBot + st.yTop) * 0.5;
    const ry = Math.max(0.01, (st.yTop - st.yBot) * 0.5);
    const rx = Math.max(0.01, st.rx);
    const exp = 2 / (st.power ?? 2.1);
    const u = (st.z - zMin) / zSpan;

    for (let r = 0; r < ringVerts; r++) {
      const a = (r / ringVerts) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), exp) * rx;
      const y = yMid + Math.sign(sa) * Math.pow(Math.abs(sa), exp) * ry;
      positions.push(x, y, st.z);
      uvs.push(u * 2.0, r / ringVerts);
    }
  }

  for (let s = 0; s < stations.length - 1; s++) {
    const rowA = s * ringVerts;
    const rowB = (s + 1) * ringVerts;
    for (let r = 0; r < ringVerts; r++) {
      const rNext = (r + 1) % ringVerts;
      const a0 = rowA + r;
      const a1 = rowA + rNext;
      const b0 = rowB + r;
      const b1 = rowB + rNext;
      indices.push(a0, b0, a1);
      indices.push(a1, b0, b1);
    }
  }

  if (!openEnds) {
    const frontCenterIdx = positions.length / 3;
    const first = stations[0]!;
    positions.push(0, (first.yBot + first.yTop) * 0.5, first.z);
    uvs.push(2.0, 0.5);
    for (let r = 0; r < ringVerts; r++) {
      indices.push(frontCenterIdx, r, (r + 1) % ringVerts);
    }

    const rearCenterIdx = positions.length / 3;
    const last = stations[stations.length - 1]!;
    const lastRow = (stations.length - 1) * ringVerts;
    positions.push(0, (last.yBot + last.yTop) * 0.5, last.z);
    uvs.push(0, 0.5);
    for (let r = 0; r < ringVerts; r++) {
      indices.push(rearCenterIdx, lastRow + ((r + 1) % ringVerts), lastRow + r);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface VisorPatchOptions {
  stations: FuselageStation[];
  side: 1 | -1;
  uStart: number;
  uEnd: number;
  zRear: number;
  yBotFront: number;
  yTopFront: number;
  yBotSide?: number;
  yTopSide?: number;
  rearTaper?: number;
  offset: number;
  uSegs?: number;
  vSegs?: number;
}

function evalStationAtZ(stations: FuselageStation[], z: number): FuselageStation {
  if (z >= stations[0]!.z) return stations[0]!;
  const lastIdx = stations.length - 1;
  if (z <= stations[lastIdx]!.z) return stations[lastIdx]!;
  for (let i = 0; i < lastIdx; i++) {
    const a = stations[i]!;
    const b = stations[i + 1]!;
    if (z <= a.z && z >= b.z) {
      const span = a.z - b.z;
      const t = span > 1e-6 ? (a.z - z) / span : 0;
      return {
        z,
        rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
        yBot: THREE.MathUtils.lerp(a.yBot, b.yBot, t),
        yTop: THREE.MathUtils.lerp(a.yTop, b.yTop, t),
        power: THREE.MathUtils.lerp(a.power ?? 2.2, b.power ?? 2.2, t),
      };
    }
  }
  return stations[0]!;
}

function findNoseZAtY(stations: FuselageStation[], y: number): number {
  const lastIdx = stations.length - 1;
  for (let i = 0; i < lastIdx; i++) {
    const a = stations[i]!;
    const b = stations[i + 1]!;
    if (b.yTop >= y) {
      const span = b.yTop - a.yTop;
      const t = span > 1e-6 ? THREE.MathUtils.clamp((y - a.yTop) / span, 0, 1) : 0;
      return THREE.MathUtils.lerp(a.z, b.z, t);
    }
  }
  return stations[lastIdx]!.z;
}

/**
 * Builds a horizontal wrap-around airliner cockpit visor patch (mask or glass pane)
 * that conforms EXACTLY to the subdivided fuselage superellipse surface with outward
 * normal offset and guaranteed outward-facing FrontSide winding.
 */
export function buildHorizontalVisorPatch(opts: VisorPatchOptions): THREE.BufferGeometry {
  const {
    stations,
    side,
    uStart,
    uEnd,
    zRear,
    yBotFront,
    yTopFront,
    yBotSide = yBotFront - 0.02,
    yTopSide = yTopFront,
    rearTaper = 0.04,
    offset,
    uSegs = 10,
    vSegs = 4,
  } = opts;

  const smoothstep01 = (t: number) => {
    const c = THREE.MathUtils.clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };

  const sampleSurface = (u: number, v: number, out: THREE.Vector3): number => {
    const blend = smoothstep01(u / 0.45);
    const taperT = u > 0.82 ? (u - 0.82) / 0.18 : 0;
    const yLow = THREE.MathUtils.lerp(yBotFront, yBotSide, blend) + taperT * rearTaper;
    const yHigh = THREE.MathUtils.lerp(yTopFront, yTopSide, blend) - taperT * (rearTaper * 0.65);
    const y = THREE.MathUtils.lerp(yLow, yHigh, v);
    const zFront = findNoseZAtY(stations, y);
    const z = zFront - (zFront - zRear) * Math.pow(THREE.MathUtils.clamp(u, 0, 1), 1.85);
    const st = evalStationAtZ(stations, z);
    const yMid = (st.yBot + st.yTop) * 0.5;
    const ry = Math.max(0.01, (st.yTop - st.yBot) * 0.5);
    const p = st.power ?? 2.2;
    const yNorm = THREE.MathUtils.clamp((y - yMid) / ry, -0.9995, 0.9995);
    const rem = Math.max(0, 1 - Math.pow(Math.abs(yNorm), p));
    const x = side * st.rx * Math.pow(rem, 1 / p);
    out.set(x, y, z);
    return yMid;
  };

  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const outHints: number[] = [];

  const p0 = new THREE.Vector3();
  const pUm = new THREE.Vector3();
  const pUp = new THREE.Vector3();
  const pVm = new THREE.Vector3();
  const pVp = new THREE.Vector3();
  const dU = new THREE.Vector3();
  const dV = new THREE.Vector3();
  const n = new THREE.Vector3();
  const du = 0.008;
  const dv = 0.02;

  for (let iu = 0; iu <= uSegs; iu++) {
    const tu = iu / uSegs;
    const u = THREE.MathUtils.lerp(uStart, uEnd, tu);
    for (let iv = 0; iv <= vSegs; iv++) {
      const tv = iv / vSegs;
      const yMid = sampleSurface(u, tv, p0);
      const u0 = Math.max(0, u - du);
      const u1 = Math.min(1, u + du);
      const v0 = Math.max(0, tv - dv);
      const v1 = Math.min(1, tv + dv);
      sampleSurface(u0, tv, pUm);
      sampleSurface(u1, tv, pUp);
      sampleSurface(u, v0, pVm);
      sampleSurface(u, v1, pVp);
      dU.subVectors(pUp, pUm);
      dV.subVectors(pVp, pVm);
      n.crossVectors(dU, dV);
      if (n.lengthSq() < 1e-10) {
        n.set(p0.x, p0.y - yMid, 0.5);
      }
      const hintX = p0.x;
      const hintY = p0.y - yMid;
      const hintZ = 0.45;
      if (n.x * hintX + n.y * hintY + n.z * hintZ < 0) {
        n.negate();
      }
      n.normalize();
      positions.push(
        p0.x + n.x * offset,
        p0.y + n.y * offset,
        p0.z + n.z * offset,
      );
      uvs.push(tu, tv);
      outHints.push(hintX, hintY, hintZ);
    }
  }

  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  const pushTri = (i0: number, i1: number, i2: number) => {
    va.fromArray(positions, i0 * 3);
    vb.fromArray(positions, i1 * 3);
    vc.fromArray(positions, i2 * 3);
    e1.subVectors(vb, va);
    e2.subVectors(vc, va);
    fn.crossVectors(e1, e2);
    const hx = (outHints[i0 * 3]! + outHints[i1 * 3]! + outHints[i2 * 3]!) / 3;
    const hy = (outHints[i0 * 3 + 1]! + outHints[i1 * 3 + 1]! + outHints[i2 * 3 + 1]!) / 3;
    const hz = (outHints[i0 * 3 + 2]! + outHints[i1 * 3 + 2]! + outHints[i2 * 3 + 2]!) / 3;
    if (fn.x * hx + fn.y * hy + fn.z * hz < 0) {
      indices.push(i0, i2, i1);
    } else {
      indices.push(i0, i1, i2);
    }
  };

  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a0 = iu * rows + iv;
      const a1 = iu * rows + iv + 1;
      const b0 = (iu + 1) * rows + iv;
      const b1 = (iu + 1) * rows + iv + 1;
      pushTri(a0, b0, a1);
      pushTri(a1, b0, b1);
    }
  }
  void cols;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a hairline radome seam ring that hugs the exact subdivided hull superellipse at Z.
 */
export function buildHairlineRadomeRing(
  stations: FuselageStation[],
  z: number,
  tubeRadius = 0.0045,
): THREE.BufferGeometry {
  const st = evalStationAtZ(stations, z);
  const yMid = (st.yBot + st.yTop) * 0.5;
  const ry = Math.max(0.01, (st.yTop - st.yBot) * 0.5) + 0.004;
  const rx = Math.max(0.01, st.rx) + 0.004;
  const exp = 2 / (st.power ?? 2.2);
  const pts: THREE.Vector3[] = [];
  const segs = 48;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    pts.push(
      new THREE.Vector3(
        Math.sign(ca) * Math.pow(Math.abs(ca), exp) * rx,
        yMid + Math.sign(sa) * Math.pow(Math.abs(sa), exp) * ry,
        z,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 48, tubeRadius, 8, true);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Cached singleton PBR material for flush stadium-shaped airliner doors
 * (brushed silver surround, thin dark gasket, porthole window, lever handle, EXIT plaque).
 */
export function getAirlinerDoorMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedDoorMat) return cachedDoorMat;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 256);

  // Brushed silver outer stadium surround
  drawRoundedRectPath(ctx, 6, 6, 116, 244, 24);
  ctx.fillStyle = '#9aa4b0';
  ctx.fill();

  // Crisp thin dark rubber gasket seam
  drawRoundedRectPath(ctx, 11, 11, 106, 234, 20);
  ctx.strokeStyle = '#303844';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#d2d8e0';
  ctx.fill();
  ctx.stroke();

  // Small top EXIT plaque outline
  drawRoundedRectPath(ctx, 44, 24, 40, 12, 3);
  ctx.strokeStyle = '#6c7582';
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#e5e9ee';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9e453b';
  ctx.fillRect(50, 28, 28, 4);

  // Circular observation porthole window
  ctx.beginPath();
  ctx.arc(64, 66, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#aeb7c2';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(64, 66, 10.5, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(54, 56, 74, 76);
  g.addColorStop(0, '#0c1626');
  g.addColorStop(1, '#2d4b6e');
  ctx.fillStyle = g;
  ctx.fill();

  // Recessed lever handle box & outline
  ctx.strokeStyle = '#5a6370';
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#bfc7d1';
  ctx.fillRect(36, 128, 12, 34);
  ctx.strokeRect(36, 128, 12, 34);
  ctx.fillStyle = '#6b7582';
  ctx.fillRect(39, 136, 6, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedDoorMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.24,
    metalness: 0.1,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.25,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedDoorMat;
}

/**
 * Cached singleton PBR material for flush stadium-shaped airliner cabin windows
 * (brushed silver bezel, dark rubber seal, reflective navy-blue sky gradient glass).
 */
export function getCabinWindowMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedWindowMat) return cachedWindowMat;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 96);

  // Brushed silver outer bezel
  drawRoundedRectPath(ctx, 4, 4, 56, 88, 18);
  ctx.fillStyle = '#9ca6b2';
  ctx.fill();

  // Dark rubber seal
  drawRoundedRectPath(ctx, 8, 8, 48, 80, 15);
  ctx.fillStyle = '#1d2430';
  ctx.fill();

  // Reflective dark navy-blue sky gradient glass
  drawRoundedRectPath(ctx, 11, 11, 42, 74, 12);
  const grad = ctx.createLinearGradient(0, 11, 0, 85);
  grad.addColorStop(0, '#0e1b2d');
  grad.addColorStop(0.55, '#223a54');
  grad.addColorStop(1, '#3a5a7c');
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle diagonal sky highlight band clipped to glass
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(220, 238, 255, 0.26)';
  ctx.beginPath();
  ctx.moveTo(6, 12);
  ctx.lineTo(24, 12);
  ctx.lineTo(54, 72);
  ctx.lineTo(36, 86);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedWindowMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.07,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedWindowMat;
}

/**
 * Builds a flush curved decal patch (for airliner doors and stadium cabin windows)
 * conforming strictly to the subdivided fuselage superellipse surface with outward normals.
 */
export function buildFuselageCurvedDecalPatch(
  stations: FuselageStation[],
  side: 1 | -1,
  zCenter: number,
  widthZ: number,
  yCenter: number,
  heightY: number,
  offset = 0.008,
  uSegs = 6,
  vSegs = 8,
): THREE.BufferGeometry {
  const rows = vSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const outHints: number[] = [];

  for (let iu = 0; iu <= uSegs; iu++) {
    const tu = iu / uSegs;
    const z = zCenter + (side === -1 ? tu - 0.5 : 0.5 - tu) * widthZ;
    const st = evalStationAtZ(stations, z);
    const yMid = (st.yBot + st.yTop) * 0.5;
    const ry = Math.max(0.01, (st.yTop - st.yBot) * 0.5);
    const p = st.power ?? 2.2;

    for (let iv = 0; iv <= vSegs; iv++) {
      const tv = iv / vSegs;
      const y = yCenter + (tv - 0.5) * heightY;
      const yNorm = THREE.MathUtils.clamp((y - yMid) / ry, -0.995, 0.995);
      const xSurf = side * st.rx * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(yNorm), p)), 1 / p);
      let nx = side * Math.pow(Math.max(1e-6, Math.abs(xSurf / st.rx)), p - 1) / st.rx;
      let ny = Math.sign(yNorm) * Math.pow(Math.max(1e-6, Math.abs(yNorm)), p - 1) / ry;
      const nLen = Math.hypot(nx, ny) || 1;
      nx /= nLen;
      ny /= nLen;
      positions.push(xSurf + nx * offset, y + ny * offset, z);
      uvs.push(tu, tv);
      outHints.push(nx, ny, 0);
    }
  }

  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  const pushTri = (i0: number, i1: number, i2: number) => {
    va.fromArray(positions, i0 * 3);
    vb.fromArray(positions, i1 * 3);
    vc.fromArray(positions, i2 * 3);
    e1.subVectors(vb, va);
    e2.subVectors(vc, va);
    fn.crossVectors(e1, e2);
    const hx = (outHints[i0 * 3]! + outHints[i1 * 3]! + outHints[i2 * 3]!) / 3;
    const hy = (outHints[i0 * 3 + 1]! + outHints[i1 * 3 + 1]! + outHints[i2 * 3 + 1]!) / 3;
    if (fn.x * hx + fn.y * hy < 0) {
      indices.push(i0, i2, i1);
    } else {
      indices.push(i0, i1, i2);
    }
  };

  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a0 = iu * rows + iv;
      const a1 = iu * rows + iv + 1;
      const b0 = (iu + 1) * rows + iv;
      const b1 = (iu + 1) * rows + iv + 1;
      pushTri(a0, b0, a1);
      pushTri(a1, b0, b1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lofts a conforming metallic de-icing leading-edge boot directly from the
 * exact NACA 4-digit wing airfoil stations so it hugs swept/tapered wings cleanly.
 */
export function buildAirfoilLeadingEdgeGeometry(
  stations: WingStation[],
  chordFrac = 0.14,
  offset = 0.006,
): THREE.BufferGeometry {
  const halfSamples = 10;
  const ringVerts = halfSamples * 2 - 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const nacaYt = (thickness: number, t: number) =>
    5 *
    thickness *
    (0.2969 * Math.sqrt(t) -
      0.126 * t -
      0.3516 * t * t +
      0.2843 * t * t * t -
      0.1015 * t * t * t * t);

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s]!;
    const chord = Math.max(0.05, st.zLE - st.zTE);
    const camber = st.camber ?? 0.025;
    const u = s / Math.max(1, stations.length - 1);

    // Upper surface: t = chordFrac down to 0
    for (let i = 0; i < halfSamples; i++) {
      const k = 1 - i / (halfSamples - 1);
      const t = k * chordFrac;
      const yt = nacaYt(st.thickness, t);
      const yc = camber * chord * 4 * t * (1 - t);
      const z = THREE.MathUtils.lerp(st.zLE, st.zTE, t) + (1 - k) * offset;
      positions.push(st.x, st.y + yc + yt + offset * (0.4 + 0.6 * k), z);
      uvs.push(u, i / (ringVerts - 1));
    }
    // Lower surface: skip t=0, go up to chordFrac
    for (let i = 1; i < halfSamples; i++) {
      const k = i / (halfSamples - 1);
      const t = k * chordFrac;
      const yt = nacaYt(st.thickness, t);
      const yc = camber * chord * 4 * t * (1 - t);
      const z = THREE.MathUtils.lerp(st.zLE, st.zTE, t) + (1 - k) * offset;
      positions.push(st.x, st.y + yc - yt * 0.65 - offset * (0.4 + 0.6 * k), z);
      uvs.push(u, (halfSamples - 1 + i) / (ringVerts - 1));
    }
  }

  const flip = stations.length > 1 && stations[stations.length - 1]!.x < stations[0]!.x;
  for (let s = 0; s < stations.length - 1; s++) {
    const rowA = s * ringVerts;
    const rowB = (s + 1) * ringVerts;
    for (let r = 0; r < ringVerts - 1; r++) {
      if (flip) {
        indices.push(rowA + r, rowA + r + 1, rowB + r);
        indices.push(rowA + r + 1, rowB + r + 1, rowB + r);
      } else {
        indices.push(rowA + r, rowB + r, rowA + r + 1);
        indices.push(rowA + r + 1, rowB + r, rowB + r + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cached singleton PBR material for iconic large horizontal oval Gulfstream panoramic windows
 * (brushed silver bezel, thin dark gasket, deep reflective glass with subtle tan cabin undertone).
 */
export function getGulfstreamOvalWindowMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedGulfstreamWindowMat) return cachedGulfstreamWindowMat;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 96, 64);

  // Outer brushed-silver oval bezel
  ctx.beginPath();
  ctx.ellipse(48, 32, 44, 28, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#9aa4b2';
  ctx.fill();

  // Thin dark rubber gasket
  ctx.beginPath();
  ctx.ellipse(48, 32, 40, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#1e2530';
  ctx.fill();

  // Deep reflective glass with subtle warm tan cabin leather undertone
  ctx.beginPath();
  ctx.ellipse(48, 32, 37, 21, 0, 0, Math.PI * 2);
  const grad = ctx.createLinearGradient(0, 11, 0, 53);
  grad.addColorStop(0, '#141e2b');
  grad.addColorStop(0.55, '#2a3d52');
  grad.addColorStop(1, '#4a4038');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(225, 240, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.lineTo(36, 10);
  ctx.lineTo(66, 54);
  ctx.lineTo(44, 54);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedGulfstreamWindowMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.9,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedGulfstreamWindowMat;
}

/**
 * Cached singleton material showing 20 swept titanium turbofan blades
 * around a dark metallic spinner with a subtle white safety swirl.
 */
export function getTurbofanFaceMaterial(): THREE.MeshStandardMaterial {
  if (cachedTurbofanMat) return cachedTurbofanMat;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d1118';
  ctx.fillRect(0, 0, 128, 128);

  ctx.save();
  ctx.translate(64, 64);
  const blades = 20;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(14, -30, 8, -60);
    ctx.lineTo(-4, -58);
    ctx.quadraticCurveTo(-2, -32, -5, -10);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#242a34' : '#4c5664';
    ctx.fill();
    ctx.restore();
  }

  // Center spinner cap + subtle white swirl
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#1d222b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(235, 240, 246, 0.78)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 6.5, -0.4, Math.PI * 1.1);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedTurbofanMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.36,
    metalness: 0.65,
  });
  return cachedTurbofanMat;
}

/**
 * Cached singleton dark matte material for hollow jet intake barrels and exhaust recesses.
 */
export function getDarkDuctMaterial(): THREE.MeshStandardMaterial {
  if (cachedDarkDuctMat) return cachedDarkDuctMat;
  cachedDarkDuctMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    roughness: 0.72,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  return cachedDarkDuctMat;
}

/**
 * Cached singleton material for deep-navy vertical tail fin gold/white swooshes + crisp white registration.
 * Mirrors only the swoosh ribbons when `faceLeft` is true so registration text ALWAYS reads left-to-right.
 */
export function getTailLiveryMaterial(
  regText = 'N650LX',
  faceLeft = false,
): THREE.MeshPhysicalMaterial {
  const key = `${regText}_${faceLeft ? 'L' : 'R'}`;
  const existing = cachedTailLiveryMats.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.save();
  if (faceLeft) {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }

  // Sweeping upper champagne-gold swoosh ribbon
  ctx.fillStyle = '#c8a045';
  ctx.beginPath();
  ctx.moveTo(0, 82);
  ctx.quadraticCurveTo(126, 46, 256, 42);
  ctx.lineTo(256, 60);
  ctx.quadraticCurveTo(126, 64, 0, 96);
  ctx.closePath();
  ctx.fill();

  // Subtle warm-white companion ribbon beneath gold swoosh
  ctx.strokeStyle = '#e8e4dc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 108);
  ctx.quadraticCurveTo(128, 76, 256, 70);
  ctx.stroke();

  // Sweeping champagne-gold lower base ribbon separating navy fin from white tailcone
  ctx.fillStyle = '#c8a045';
  ctx.beginPath();
  ctx.moveTo(0, 212);
  ctx.quadraticCurveTo(132, 206, 256, 178);
  ctx.lineTo(256, 198);
  ctx.quadraticCurveTo(132, 226, 0, 232);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Crisp bold warm-white registration text (always un-mirrored, reads left-to-right on both sides!)
  ctx.fillStyle = '#f4f2ec';
  ctx.font = 'bold italic 44px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(regText, 132, 152);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  cachedTailLiveryMats.set(key, mat);
  return mat;
}

/**
 * Cached singleton flush hairline cargo-door outline material (transparent interior,
 * no porthole, subtle recessed seam and tiny latch recess).
 */
export function getCargoDoorMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedCargoDoorMat) return cachedCargoDoorMat;

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 256);

  // Subtle outer brushed highlight bevel
  drawRoundedRectPath(ctx, 8, 8, 112, 240, 18);
  ctx.strokeStyle = 'rgba(245, 247, 250, 0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Crisp hairline cargo door seam
  drawRoundedRectPath(ctx, 10, 10, 108, 236, 16);
  ctx.strokeStyle = '#525c68';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Tiny flush latch recess near bottom-center
  drawRoundedRectPath(ctx, 52, 206, 24, 12, 3);
  ctx.fillStyle = 'rgba(130, 140, 152, 0.72)';
  ctx.fill();
  ctx.strokeStyle = '#48525e';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedCargoDoorMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.24,
    metalness: 0.1,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedCargoDoorMat;
}

/**
 * Cached singleton high-resolution (2048x2048 color + 1024x1024 bumpMap) PIA tail fin
 * texture in deep emerald green (#01411c) with baked smooth gold swoop band, structural
 * vertical rudder hinge line, panel seams, rivets, and authentic noble Markhor emblem.
 * When `faceLeft` is true, mirrors horizontally so the Markhor always faces the nose.
 */
export function getPiaTailMarkhorMaterial(faceLeft: boolean): THREE.MeshPhysicalMaterial {
  const existing = cachedPiaMarkhorMats.get(faceLeft);
  if (existing) return existing;

  const size = 2048;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Work in crisp 512x512 logical coordinates scaled 4x to 2048x2048
  ctx.scale(4, 4);
  ctx.fillStyle = '#01411c';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical sky-tone sheen gradient for rich clearcoat depth
  const finGrad = ctx.createLinearGradient(0, 0, 0, 512);
  finGrad.addColorStop(0, 'rgba(30, 110, 62, 0.16)');
  finGrad.addColorStop(0.55, 'rgba(1, 65, 28, 0.0)');
  finGrad.addColorStop(1, 'rgba(0, 24, 10, 0.26)');
  ctx.fillStyle = finGrad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.save();
  if (faceLeft) {
    ctx.translate(512, 0);
    ctx.scale(-1, 1);
  }

  // Structural panel seams & vertical rudder hinge line (aft ~26% chord)
  ctx.strokeStyle = 'rgba(0, 18, 8, 0.24)';
  ctx.lineWidth = 1.2;
  for (const sy of [95, 195, 295, 395]) {
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(512, sy);
    ctx.stroke();
  }
  // Subtle rivet dots along horizontal rib seams
  ctx.fillStyle = 'rgba(0, 14, 6, 0.22)';
  for (const sy of [95, 195, 295, 395]) {
    for (let sx = 14; sx < 508; sx += 22) {
      ctx.beginPath();
      ctx.arc(sx, sy - 3, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Crisp vertical rudder hinge line + highlight + 4 actuator brackets
  ctx.strokeStyle = 'rgba(0, 14, 6, 0.62)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(132, 0);
  ctx.lineTo(132, 512);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(134.5, 0);
  ctx.lineTo(134.5, 512);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0, 22, 10, 0.55)';
  for (const hy of [118, 220, 322, 424]) {
    ctx.fillRect(128, hy, 9, 4.5);
  }

  // Clean white aft-fuselage root curve (bottom-forward corner, zero 3D clipping!)
  ctx.fillStyle = '#d2d8e0';
  ctx.beginPath();
  ctx.moveTo(232, 512);
  ctx.quadraticCurveTo(368, 474, 512, 428);
  ctx.lineTo(512, 512);
  ctx.closePath();
  ctx.fill();

  // Smooth tapered champagne-gold swoosh band bordering the emerald-to-white curve
  const goldGrad = ctx.createLinearGradient(70, 512, 512, 412);
  goldGrad.addColorStop(0, '#a8833e');
  goldGrad.addColorStop(0.5, '#c5a059');
  goldGrad.addColorStop(0.85, '#dfbe72');
  goldGrad.addColorStop(1, '#c5a059');
  ctx.fillStyle = goldGrad;
  ctx.beginPath();
  ctx.moveTo(64, 512);
  ctx.bezierCurveTo(210, 492, 365, 456, 512, 408);
  ctx.lineTo(512, 434);
  ctx.bezierCurveTo(372, 478, 240, 508, 138, 512);
  ctx.closePath();
  ctx.fill();

  // Fine inner dark-gold accent crease line
  ctx.strokeStyle = 'rgba(105, 76, 26, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(118, 512);
  ctx.bezierCurveTo(250, 492, 385, 460, 512, 421);
  ctx.stroke();

  // === Authentic Noble PIA Markhor Emblem (facing right = forward toward nose) ===

  // Helper to draw a thick, twisted S-curved Markhor horn with alternating cream/gold spiral lobes
  const drawSpiraledHorn = (
    pts: Array<[number, number, number]>, // [x, y, halfWidth]
    isFront: boolean,
  ) => {
    const leftEdge: Array<[number, number]> = [];
    const rightEdge: Array<[number, number]> = [];
    for (let i = 0; i < pts.length; i++) {
      const [x, y, w] = pts[i]!;
      const prev = pts[Math.max(0, i - 1)]!;
      const next = pts[Math.min(pts.length - 1, i + 1)]!;
      const tx = next[0] - prev[0];
      const ty = next[1] - prev[1];
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      // Subtle twist wave along horn length
      const wave = Math.sin(i * 1.45) * w * 0.24;
      leftEdge.push([x + nx * (w + wave), y + ny * (w + wave)]);
      rightEdge.push([x - nx * (w - wave * 0.6), y - ny * (w - wave * 0.6)]);
    }

    // Soft dark-emerald drop contour behind horn for crisp separation
    ctx.fillStyle = 'rgba(0, 26, 11, 0.45)';
    ctx.beginPath();
    ctx.moveTo(leftEdge[0]![0] - 2, leftEdge[0]![1] + 2);
    for (let i = 1; i < leftEdge.length; i++) {
      ctx.lineTo(leftEdge[i]![0] - 2, leftEdge[i]![1] + 2);
    }
    for (let i = rightEdge.length - 1; i >= 0; i--) {
      ctx.lineTo(rightEdge[i]![0] - 2, rightEdge[i]![1] + 2);
    }
    ctx.closePath();
    ctx.fill();

    // Main horn body fill (rear horn subtly warmer/gold-shaded, front horn bright off-white)
    const hornGrad = ctx.createLinearGradient(pts[0]![0], pts[0]![1], pts[pts.length - 1]![0], pts[pts.length - 1]![1]);
    if (isFront) {
      hornGrad.addColorStop(0, '#f4f6f8');
      hornGrad.addColorStop(0.55, '#e8e5dc');
      hornGrad.addColorStop(1, '#d4af37');
    } else {
      hornGrad.addColorStop(0, '#d8d2c2');
      hornGrad.addColorStop(0.55, '#c5a059');
      hornGrad.addColorStop(1, '#9d7a36');
    }
    ctx.fillStyle = hornGrad;
    ctx.beginPath();
    ctx.moveTo(leftEdge[0]![0], leftEdge[0]![1]);
    for (let i = 1; i < leftEdge.length; i++) {
      ctx.lineTo(leftEdge[i]![0], leftEdge[i]![1]);
    }
    for (let i = rightEdge.length - 1; i >= 0; i--) {
      ctx.lineTo(rightEdge[i]![0], rightEdge[i]![1]);
    }
    ctx.closePath();
    ctx.fill();

    // Bold diagonal spiral twist ridge bands across the horn
    for (let i = 1; i < pts.length - 1; i += 2) {
      const a = leftEdge[i]!;
      const b = rightEdge[Math.min(rightEdge.length - 1, i + 1)]!;
      const cPt = rightEdge[i]!;
      const d = leftEdge[Math.max(0, i - 1)]!;
      ctx.fillStyle = isFront ? 'rgba(182, 144, 64, 0.78)' : 'rgba(116, 86, 30, 0.72)';
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(cPt[0], cPt[1]);
      ctx.lineTo(d[0], d[1]);
      ctx.closePath();
      ctx.fill();
    }
  };

  // Rear companion S-curved spiraled Markhor horn
  drawSpiraledHorn(
    [
      [252, 206, 12],
      [246, 178, 13.5],
      [226, 152, 12],
      [206, 134, 11.5],
      [196, 110, 9.5],
      [188, 90, 6.5],
      [176, 74, 3.5],
      [164, 64, 1.2],
    ],
    false,
  );

  // Front hero S-curved spiraled Markhor horn
  drawSpiraledHorn(
    [
      [244, 212, 14],
      [226, 184, 15],
      [198, 162, 13.5],
      [170, 146, 12],
      [152, 124, 9.8],
      [138, 102, 7.0],
      [120, 82, 3.8],
      [104, 68, 1.2],
    ],
    true,
  );

  // Broad muscular noble neck & flowing shoulder mane base (off-white #f4f6f8)
  ctx.fillStyle = '#f4f6f8';
  ctx.beginPath();
  ctx.moveTo(148, 404); // lower aft shoulder
  ctx.bezierCurveTo(164, 336, 192, 272, 226, 224); // nape of neck
  ctx.bezierCurveTo(240, 204, 266, 202, 286, 216); // rounded crown & brow
  ctx.bezierCurveTo(304, 234, 326, 258, 342, 280); // natural straight nose bridge
  ctx.quadraticCurveTo(352, 294, 344, 308); // blunt natural muzzle tip
  ctx.quadraticCurveTo(332, 318, 312, 316); // lower lip / jaw
  ctx.bezierCurveTo(318, 332, 312, 352, 298, 366); // compact tufted chin beard outer
  ctx.quadraticCurveTo(294, 346, 284, 330); // beard notch
  ctx.bezierCurveTo(286, 362, 282, 396, 272, 426); // chest front sweep
  ctx.quadraticCurveTo(222, 418, 148, 404);
  ctx.closePath();
  ctx.fill();

  // Warm gold inner shading along cheek, neck muscles & flowing mane
  ctx.strokeStyle = '#c5a059';
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(248, 288);
  ctx.bezierCurveTo(256, 330, 256, 376, 248, 418);
  ctx.stroke();

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6.0;
  ctx.beginPath();
  ctx.moveTo(274, 296);
  ctx.bezierCurveTo(280, 324, 284, 348, 296, 360);
  ctx.stroke();

  // Lower sweeping PIA Markhor shoulder accent ribbon arcs (gold + off-white)
  ctx.fillStyle = '#c5a059';
  ctx.beginPath();
  ctx.moveTo(140, 398);
  ctx.quadraticCurveTo(212, 408, 276, 434);
  ctx.lineTo(266, 444);
  ctx.quadraticCurveTo(202, 418, 134, 412);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#f4f6f8';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(138, 420);
  ctx.quadraticCurveTo(202, 428, 256, 452);
  ctx.stroke();

  // Alert leaf-shaped ear with gold inner shading
  ctx.fillStyle = '#f4f6f8';
  ctx.beginPath();
  ctx.moveTo(228, 226);
  ctx.quadraticCurveTo(194, 210, 178, 232);
  ctx.quadraticCurveTo(196, 246, 224, 238);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c5a059';
  ctx.beginPath();
  ctx.moveTo(216, 228);
  ctx.quadraticCurveTo(198, 222, 188, 232);
  ctx.quadraticCurveTo(200, 238, 216, 234);
  ctx.closePath();
  ctx.fill();

  // Soft brow ridge shadow & crisp dark-emerald almond eye + nostril + calm mouth
  ctx.fillStyle = 'rgba(182, 144, 64, 0.55)';
  ctx.beginPath();
  ctx.ellipse(282, 246, 13, 6.5, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#01411c';
  ctx.beginPath();
  ctx.ellipse(282, 249, 8.5, 4.4, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(336, 294, 4.2, 2.8, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#01411c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(324, 308);
  ctx.quadraticCurveTo(336, 306, 342, 302);
  ctx.stroke();

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  // Matching 1024x1024 structural bumpMap (rudder hinge line, horizontal seams, rivets)
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 1024;
  bCanvas.height = 1024;
  const bctx = bCanvas.getContext('2d')!;
  bctx.scale(2, 2);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  bctx.save();
  if (faceLeft) {
    bctx.translate(512, 0);
    bctx.scale(-1, 1);
  }
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 3.2;
  bctx.beginPath();
  bctx.moveTo(132, 0);
  bctx.lineTo(132, 512);
  bctx.stroke();
  bctx.strokeStyle = '#5a5a5a';
  bctx.lineWidth = 1.6;
  for (const sy of [95, 195, 295, 395]) {
    bctx.beginPath();
    bctx.moveTo(0, sy);
    bctx.lineTo(512, sy);
    bctx.stroke();
  }
  bctx.fillStyle = '#484848';
  for (const sy of [95, 195, 295, 395]) {
    for (let sx = 14; sx < 508; sx += 22) {
      bctx.beginPath();
      bctx.arc(sx, sy - 3, 1.1, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  bctx.restore();

  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.anisotropy = 4;
  bumpTex.needsUpdate = true;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    bumpMap: bumpTex,
    bumpScale: 0.015,
    roughness: 0.25,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  cachedPiaMarkhorMats.set(faceLeft, mat);
  return mat;
}

/**
 * Cached singleton bold serif "PIA" fuselage & roof title decal material.
 */
export function getPiaTitleMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedPiaTitleMat) return cachedPiaTitleMat;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = '#145c32';
  ctx.font = 'bold 104px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PIA', 256, 66);

  // Crisp subtle champagne-gold baseline accent bar
  ctx.fillStyle = '#c8a045';
  ctx.fillRect(142, 110, 228, 5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedPiaTitleMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedPiaTitleMat;
}

/**
 * Cached singleton "Pakistan International" subtitle decal material.
 */
export function getPiaSubtitleMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedPiaSubtitleMat) return cachedPiaSubtitleMat;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 64);

  ctx.fillStyle = '#145c32';
  ctx.font = '600 34px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Pakistan International', 256, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedPiaSubtitleMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedPiaSubtitleMat;
}

/**
 * Cached singleton stylized flowing emerald-green & champagne-gold Urdu PIA nose/nacelle emblem.
 */
export function getPiaUrduEmblemMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedPiaUrduMat) return cachedPiaUrduMat;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 192);

  // Flowing champagne-gold base swoosh
  ctx.strokeStyle = '#c8a045';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(42, 134);
  ctx.quadraticCurveTo(128, 174, 218, 114);
  ctx.stroke();

  // Flowing calligraphic emerald-green strokes
  ctx.strokeStyle = '#145c32';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(56, 108);
  ctx.quadraticCurveTo(122, 152, 206, 98);
  ctx.stroke();

  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(86, 52);
  ctx.quadraticCurveTo(96, 86, 128, 96);
  ctx.moveTo(148, 42);
  ctx.lineTo(148, 92);
  ctx.moveTo(174, 52);
  ctx.quadraticCurveTo(186, 74, 172, 92);
  ctx.stroke();

  // Accent calligraphic dots
  ctx.fillStyle = '#145c32';
  for (const [dx, dy] of [
    [66, 146],
    [88, 152],
    [78, 166],
    [168, 36],
  ] as const) {
    ctx.beginPath();
    ctx.arc(dx, dy, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedPiaUrduMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedPiaUrduMat;
}

/**
 * Cached singleton Pakistani national flag decal (hoist always faces aircraft nose).
 */
export function getPakistanFlagMaterial(hoistRight: boolean): THREE.MeshPhysicalMaterial {
  const existing = cachedPakFlagMats.get(hoistRight);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 100;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f5a2d';
  ctx.fillRect(0, 0, 160, 100);

  // White hoist band (25% width)
  ctx.fillStyle = '#f4f2ec';
  if (hoistRight) {
    ctx.fillRect(120, 0, 40, 100);
  } else {
    ctx.fillRect(0, 0, 40, 100);
  }

  // Subtle 1px hairline border so white hoist band separates cleanly from fuselage
  ctx.strokeStyle = 'rgba(40, 46, 56, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 158, 98);

  // White crescent & 5-pointed star centered in green field
  const cx = hoistRight ? 62 : 98;
  const cy = 50;
  ctx.fillStyle = '#f4f2ec';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f5a2d';
  ctx.beginPath();
  ctx.arc(cx + (hoistRight ? -7 : 7), cy - 5, 20, 0, Math.PI * 2);
  ctx.fill();

  const sx = cx + (hoistRight ? -10 : 10);
  const sy = cy - 10;
  ctx.fillStyle = '#f4f2ec';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? 10 : 4.2;
    const px = sx + Math.cos(a) * r;
    const py = sy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  cachedPakFlagMats.set(hoistRight, mat);
  return mat;
}

/**
 * Cached singleton PIA registration decal (e.g. AP-BKZ).
 */
export function getPiaRegMaterial(regText = 'AP-BKZ'): THREE.MeshPhysicalMaterial {
  const existing = cachedPiaRegMats.get(regText);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  ctx.fillStyle = '#252c36';
  ctx.font = 'bold 40px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(regText, 128, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  cachedPiaRegMats.set(regText, mat);
  return mat;
}

export interface CheatlinePoint {
  z: number;
  yCenter: number;
  halfHeight: number;
}

/**
 * Lofts a sweeping curved livery cheatline strip that conforms strictly to
 * the evaluated fuselage superellipse stations with outward-facing FrontSide winding.
 */
export function buildSweepingCheatlineGeometry(
  stations: FuselageStation[],
  side: 1 | -1,
  points: CheatlinePoint[],
  offset = 0.008,
  samples = 42,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p.z, p.yCenter, p.halfHeight)),
    false,
    'catmullrom',
    0.4,
  );

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const outHints: number[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = curve.getPoint(t);
    const z = pt.x;
    const yc = pt.y;
    const hh = Math.max(0.004, pt.z);
    const st = evalStationAtZ(stations, z);
    const yMid = (st.yBot + st.yTop) * 0.5;
    const ry = Math.max(0.01, (st.yTop - st.yBot) * 0.5);
    const p = st.power ?? 2.2;

    for (let r = 0; r < 2; r++) {
      const y = r === 0 ? yc - hh : yc + hh;
      const yNorm = THREE.MathUtils.clamp((y - yMid) / ry, -0.995, 0.995);
      const xSurf = side * st.rx * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(yNorm), p)), 1 / p);
      let nx = side * Math.pow(Math.max(1e-6, Math.abs(xSurf / st.rx)), p - 1) / st.rx;
      let ny = Math.sign(yNorm) * Math.pow(Math.max(1e-6, Math.abs(yNorm)), p - 1) / ry;
      const nLen = Math.hypot(nx, ny) || 1;
      nx /= nLen;
      ny /= nLen;
      positions.push(xSurf + nx * offset, y + ny * offset, z);
      uvs.push(t, r);
      outHints.push(nx, ny, 0);
    }
  }

  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  const pushTri = (i0: number, i1: number, i2: number) => {
    va.fromArray(positions, i0 * 3);
    vb.fromArray(positions, i1 * 3);
    vc.fromArray(positions, i2 * 3);
    e1.subVectors(vb, va);
    e2.subVectors(vc, va);
    fn.crossVectors(e1, e2);
    const hx = (outHints[i0 * 3]! + outHints[i1 * 3]! + outHints[i2 * 3]!) / 3;
    const hy = (outHints[i0 * 3 + 1]! + outHints[i1 * 3 + 1]! + outHints[i2 * 3 + 1]!) / 3;
    if (fn.x * hx + fn.y * hy < 0) {
      indices.push(i0, i2, i1);
    } else {
      indices.push(i0, i1, i2);
    }
  };

  for (let i = 0; i < samples; i++) {
    const a0 = i * 2;
    const a1 = i * 2 + 1;
    const b0 = (i + 1) * 2;
    const b1 = (i + 1) * 2 + 1;
    pushTri(a0, b0, a1);
    pushTri(a1, b0, b1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lofts a true cambered NACA-style airfoil wing across spanwise stations.
 * Eliminates flat boxy plank wings completely!
 */
export function buildAirfoilWingGeometry(stations: WingStation[]): THREE.BufferGeometry {
  const chordSamples = 24; // around upper & lower surface
  const ringVerts = chordSamples * 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s]!;
    const chord = Math.max(0.05, st.zLE - st.zTE);
    const camber = st.camber ?? 0.025;
    const u = s / Math.max(1, stations.length - 1);

    // Sample from leading edge (t=0) -> trailing edge (t=1) along upper, then back along lower
    for (let i = 0; i < chordSamples; i++) {
      const t = i / (chordSamples - 1);
      // NACA 4-digit thickness distribution
      const yt =
        5 *
        st.thickness *
        (0.2969 * Math.sqrt(t) -
          0.126 * t -
          0.3516 * t * t +
          0.2843 * t * t * t -
          0.1015 * t * t * t * t);
      const yc = camber * chord * 4 * t * (1 - t);
      const z = THREE.MathUtils.lerp(st.zLE, st.zTE, t);
      positions.push(st.x, st.y + yc + yt, z);
      uvs.push(u * 2.0, t);
    }
    for (let i = chordSamples - 1; i >= 0; i--) {
      const t = i / (chordSamples - 1);
      const yt =
        5 *
        st.thickness *
        (0.2969 * Math.sqrt(t) -
          0.126 * t -
          0.3516 * t * t +
          0.2843 * t * t * t -
          0.1015 * t * t * t * t);
      const yc = camber * chord * 4 * t * (1 - t);
      const z = THREE.MathUtils.lerp(st.zLE, st.zTE, t);
      positions.push(st.x, st.y + yc - yt * 0.65, z);
      uvs.push(u * 2.0, t);
    }
  }

  for (let s = 0; s < stations.length - 1; s++) {
    const rowA = s * ringVerts;
    const rowB = (s + 1) * ringVerts;
    for (let r = 0; r < ringVerts; r++) {
      const rNext = (r + 1) % ringVerts;
      indices.push(rowA + r, rowA + rNext, rowB + r);
      indices.push(rowA + rNext, rowB + rNext, rowB + r);
    }
  }

  // Cap root and tip
  const capRing = (rowOffset: number, flip: boolean) => {
    const st = stations[rowOffset === 0 ? 0 : stations.length - 1]!;
    const cIdx = positions.length / 3;
    positions.push(st.x, st.y, (st.zLE + st.zTE) * 0.5);
    uvs.push(0.5, 0.5);
    for (let r = 0; r < ringVerts; r++) {
      const rNext = (r + 1) % ringVerts;
      if (flip) {
        indices.push(cIdx, rowOffset + rNext, rowOffset + r);
      } else {
        indices.push(cIdx, rowOffset + r, rowOffset + rNext);
      }
    }
  };
  capRing(0, true);
  capRing((stations.length - 1) * ringVerts, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lofts a symmetric airfoil vertical stabilizer fin along Y.
 */
export function buildVerticalFinGeometry(stations: FinStation[]): THREE.BufferGeometry {
  const chordSamples = 12;
  const ringVerts = chordSamples * 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s]!;
    const u = s / Math.max(1, stations.length - 1);
    for (let i = 0; i < chordSamples; i++) {
      const t = i / (chordSamples - 1);
      const xt =
        5 *
        st.halfThick *
        (0.2969 * Math.sqrt(t) -
          0.126 * t -
          0.3516 * t * t +
          0.2843 * t * t * t -
          0.1015 * t * t * t * t);
      const z = THREE.MathUtils.lerp(st.zLE, st.zTE, t);
      positions.push(xt, st.y, z);
      uvs.push(u, t);
    }
    for (let i = chordSamples - 1; i >= 0; i--) {
      const t = i / (chordSamples - 1);
      const xt =
        5 *
        st.halfThick *
        (0.2969 * Math.sqrt(t) -
          0.126 * t -
          0.3516 * t * t +
          0.2843 * t * t * t -
          0.1015 * t * t * t * t);
      const z = THREE.MathUtils.lerp(st.zLE, st.zTE, t);
      positions.push(-xt, st.y, z);
      uvs.push(u, t);
    }
  }

  for (let s = 0; s < stations.length - 1; s++) {
    const rowA = s * ringVerts;
    const rowB = (s + 1) * ringVerts;
    for (let r = 0; r < ringVerts; r++) {
      const rNext = (r + 1) % ringVerts;
      indices.push(rowA + r, rowB + r, rowA + rNext);
      indices.push(rowA + rNext, rowB + r, rowB + rNext);
    }
  }

  const topRow = (stations.length - 1) * ringVerts;
  const topSt = stations[stations.length - 1]!;
  const topCenter = positions.length / 3;
  positions.push(0, topSt.y, (topSt.zLE + topSt.zTE) * 0.5);
  uvs.push(1, 0.5);
  for (let r = 0; r < ringVerts; r++) {
    indices.push(topCenter, topRow + r, topRow + ((r + 1) % ringVerts));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function evalFinAtY(stations: FinStation[], y: number): FinStation {
  if (y <= stations[0]!.y) return stations[0]!;
  const lastIdx = stations.length - 1;
  if (y >= stations[lastIdx]!.y) return stations[lastIdx]!;
  for (let i = 0; i < lastIdx; i++) {
    const a = stations[i]!;
    const b = stations[i + 1]!;
    if (y >= a.y && y <= b.y) {
      const span = b.y - a.y;
      const t = span > 1e-6 ? (y - a.y) / span : 0;
      return {
        y,
        zLE: THREE.MathUtils.lerp(a.zLE, b.zLE, t),
        zTE: THREE.MathUtils.lerp(a.zTE, b.zTE, t),
        halfThick: THREE.MathUtils.lerp(a.halfThick, b.halfThick, t),
      };
    }
  }
  return stations[0]!;
}

/**
 * Lofts a skin-tight decal mesh conforming directly to the exact curved NACA 4-digit
 * vertical stabilizer airfoil surface with zero floating edges or clipping.
 */
export function buildVerticalFinDecalGeometry(
  stations: FinStation[],
  side: 1 | -1,
  yMin: number,
  yMax: number,
  offset = 0.006,
  uSegs = 12,
  vSegs = 4,
): THREE.BufferGeometry {
  const rows = vSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= uSegs; iu++) {
    const tu = iu / uSegs;
    // Left-to-right canvas orientation matches right-hand rule on both sides
    const t = side === -1 ? THREE.MathUtils.lerp(0.96, 0.04, tu) : THREE.MathUtils.lerp(0.04, 0.96, tu);
    for (let iv = 0; iv <= vSegs; iv++) {
      const tv = iv / vSegs;
      const y = THREE.MathUtils.lerp(yMin, yMax, tv);
      const st = evalFinAtY(stations, y);
      const xt =
        5 *
        st.halfThick *
        (0.2969 * Math.sqrt(t) -
          0.126 * t -
          0.3516 * t * t +
          0.2843 * t * t * t -
          0.1015 * t * t * t * t);
      const z = THREE.MathUtils.lerp(st.zLE, st.zTE, t);
      const x = side * (xt + offset);
      positions.push(x, y, z);
      uvs.push(tu, tv);
    }
  }

  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a0 = iu * rows + iv;
      const a1 = iu * rows + iv + 1;
      const b0 = (iu + 1) * rows + iv;
      const b1 = (iu + 1) * rows + iv + 1;

      for (const [i0, i1, i2] of [
        [a0, b0, a1],
        [a1, b0, b1],
      ] as const) {
        va.fromArray(positions, i0 * 3);
        vb.fromArray(positions, i1 * 3);
        vc.fromArray(positions, i2 * 3);
        e1.subVectors(vb, va);
        e2.subVectors(vc, va);
        fn.crossVectors(e1, e2);
        if (fn.x * side < 0) {
          indices.push(i0, i2, i1);
        } else {
          indices.push(i0, i1, i2);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cached singleton executive navy & champagne-gold winglet swoosh decal material.
 */
export function getWingletLiveryMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedWingletLiveryMat) return cachedWingletLiveryMat;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 256);

  // Sweeping deep-navy tapered winglet swoosh
  ctx.fillStyle = '#1e3148';
  ctx.beginPath();
  ctx.moveTo(22, 248);
  ctx.quadraticCurveTo(44, 150, 96, 16);
  ctx.lineTo(122, 24);
  ctx.quadraticCurveTo(96, 156, 98, 248);
  ctx.closePath();
  ctx.fill();

  // Thin champagne-gold leading accent streak
  ctx.strokeStyle = '#c8a045';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, 244);
  ctx.quadraticCurveTo(38, 148, 86, 20);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  cachedWingletLiveryMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.2,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedWingletLiveryMat;
}

/**
 * Lofts a skin-tight decal strip conforming directly to the upper/inner or lower/outer
 * NACA 4-digit airfoil surface of a blended canted winglet.
 */
export function buildAirfoilWingletDecalGeometry(
  stations: WingStation[],
  face: 'upper' | 'lower',
  offset = 0.005,
  chordSegs = 10,
): THREE.BufferGeometry {
  const cols = chordSegs + 1;
  const rows = stations.length;
  const basePts: THREE.Vector3[] = [];
  const uvs: number[] = [];

  const nacaYt = (thickness: number, t: number) =>
    5 *
    thickness *
    (0.2969 * Math.sqrt(t) -
      0.126 * t -
      0.3516 * t * t +
      0.2843 * t * t * t -
      0.1015 * t * t * t * t);

  for (let s = 0; s < rows; s++) {
    const st = stations[s]!;
    const chord = Math.max(0.05, st.zLE - st.zTE);
    const camber = st.camber ?? 0.0;
    const v = s / Math.max(1, rows - 1);
    for (let c = 0; c <= chordSegs; c++) {
      const u = c / chordSegs;
      const t = THREE.MathUtils.lerp(0.12, 0.94, u);
      const yt = nacaYt(st.thickness, t);
      const yc = camber * chord * 4 * t * (1 - t);
      const y = face === 'upper' ? st.y + yc + yt : st.y + yc - yt * 0.65;
      const z = THREE.MathUtils.lerp(st.zLE, st.zTE, t);
      basePts.push(new THREE.Vector3(st.x, y, z));
      uvs.push(u, v);
    }
  }

  const sideSign = stations[rows - 1]!.x >= 0 ? 1 : -1;
  const hint = new THREE.Vector3(
    face === 'upper' ? -sideSign : sideSign,
    face === 'upper' ? 0.65 : -0.65,
    0,
  ).normalize();

  const positions: number[] = [];
  const dSpan = new THREE.Vector3();
  const dChord = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let s = 0; s < rows; s++) {
    for (let c = 0; c <= chordSegs; c++) {
      const p = basePts[s * cols + c]!;
      const pS0 = basePts[Math.max(0, s - 1) * cols + c]!;
      const pS1 = basePts[Math.min(rows - 1, s + 1) * cols + c]!;
      const pC0 = basePts[s * cols + Math.max(0, c - 1)]!;
      const pC1 = basePts[s * cols + Math.min(chordSegs, c + 1)]!;
      dSpan.subVectors(pS1, pS0);
      dChord.subVectors(pC1, pC0);
      n.crossVectors(dSpan, dChord);
      if (n.dot(hint) < 0) n.negate();
      if (n.lengthSq() < 1e-10) n.copy(hint);
      else n.normalize();
      positions.push(p.x + n.x * offset, p.y + n.y * offset, p.z + n.z * offset);
    }
  }

  const indices: number[] = [];
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let s = 0; s < rows - 1; s++) {
    for (let c = 0; c < chordSegs; c++) {
      const a0 = s * cols + c;
      const a1 = s * cols + c + 1;
      const b0 = (s + 1) * cols + c;
      const b1 = (s + 1) * cols + c + 1;
      for (const [i0, i1, i2] of [
        [a0, b0, a1],
        [a1, b0, b1],
      ] as const) {
        va.fromArray(positions, i0 * 3);
        vb.fromArray(positions, i1 * 3);
        vc.fromArray(positions, i2 * 3);
        e1.subVectors(vb, va);
        e2.subVectors(vc, va);
        fn.crossVectors(e1, e2);
        if (fn.dot(hint) < 0) {
          indices.push(i0, i2, i1);
        } else {
          indices.push(i0, i1, i2);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sleek aerodynamic teardrop wingtip navigation light lens
 * with glossy clearcoat ruby-red (port) or emerald-green (starboard) glass.
 */
export function createWingtipNavLens(isPort: boolean): THREE.Mesh {
  if (!cachedNavLensGeo) {
    cachedNavLensGeo = new THREE.SphereGeometry(0.022, 10, 10);
    cachedNavLensGeo.scale(0.75, 0.65, 1.85);
  }
  if (isPort && !cachedNavLensRedMat) {
    cachedNavLensRedMat = new THREE.MeshPhysicalMaterial({
      color: 0xd91c18,
      emissive: new THREE.Color(0xff2b22),
      emissiveIntensity: 0.65,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
  }
  if (!isPort && !cachedNavLensGreenMat) {
    cachedNavLensGreenMat = new THREE.MeshPhysicalMaterial({
      color: 0x16a84c,
      emissive: new THREE.Color(0x22e866),
      emissiveIntensity: 0.65,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
  }
  return new THREE.Mesh(
    cachedNavLensGeo,
    isPort ? cachedNavLensRedMat! : cachedNavLensGreenMat!,
  );
}

/**
 * Builds a tapered, swept, pitched propeller blade geometry.
 */
export function buildSweptPropBladeGeometry(length: number, maxChord: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-maxChord * 0.25, 0.08);
  shape.quadraticCurveTo(-maxChord * 0.65, length * 0.45, -maxChord * 0.22, length * 0.92);
  shape.quadraticCurveTo(0, length, maxChord * 0.24, length * 0.9);
  shape.quadraticCurveTo(maxChord * 0.5, length * 0.45, maxChord * 0.25, 0.08);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false });
  geo.translate(0, 0, -0.011);
  return geo;
}

export interface NavStrobeRig {
  group: THREE.Group;
  update(elapsed: number, enabled: boolean): void;
}

export function createAircraftNavRig(
  portPos: [number, number, number],
  starboardPos: [number, number, number],
  tailPos: [number, number, number],
  beaconPos: [number, number, number],
): NavStrobeRig {
  const g = new THREE.Group();
  g.userData['dynamic'] = true;

  const pipGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff3028 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x28e86c });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfff8e8 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2820 });

  const portPip = new THREE.Mesh(pipGeo, redMat);
  portPip.position.set(portPos[0], portPos[1], portPos[2]);
  const starPip = new THREE.Mesh(pipGeo, greenMat);
  starPip.position.set(starboardPos[0], starboardPos[1], starboardPos[2]);
  const tailPip = new THREE.Mesh(pipGeo, whiteMat);
  tailPip.position.set(tailPos[0], tailPos[1], tailPos[2]);
  const beaconPip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), beaconMat);
  beaconPip.position.set(beaconPos[0], beaconPos[1], beaconPos[2]);

  g.add(portPip, starPip, tailPip, beaconPip);
  g.visible = false;

  return {
    group: g,
    update(elapsed: number, enabled: boolean) {
      g.visible = enabled;
      if (!enabled) return;
      const cycle = elapsed % 1.2;
      beaconPip.visible =
        (cycle >= 0.0 && cycle < 0.09) || (cycle >= 0.18 && cycle < 0.27);
    },
  };
}

/**
 * Builds a detailed oleo landing gear strut (outer housing, chrome inner piston,
 * torque scissor link, and twin or single rubber tires resting at Y = 0.0).
 */
export function buildLandingGearStrut(
  parent: THREE.Group,
  mats: AircraftMaterials,
  x: number,
  topY: number,
  z: number,
  wheelRadius: number,
  wheelWidth: number,
  twinWheels: boolean,
): void {
  const strutH = Math.max(0.14, topY - wheelRadius);
  const upperH = strutH * 0.62;
  const lowerH = strutH * 0.44;

  const upper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, upperH, 10),
    mats.white,
  );
  upper.position.set(x, topY - upperH * 0.5, z);
  upper.castShadow = true;

  const piston = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, lowerH, 10),
    mats.silver,
  );
  piston.position.set(x, wheelRadius + lowerH * 0.5, z);
  piston.castShadow = true;

  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, twinWheels ? wheelWidth * 2.4 : wheelWidth * 1.4, 8),
    mats.silver,
  );
  axle.rotation.z = Math.PI / 2;
  axle.position.set(x, wheelRadius, z);

  const torqueUpper = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, upperH * 0.45, 0.04),
    mats.silver,
  );
  torqueUpper.position.set(x, wheelRadius + lowerH * 0.85, z - 0.065);
  torqueUpper.rotation.x = 0.45;
  const torqueLower = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, lowerH * 0.5, 0.04),
    mats.silver,
  );
  torqueLower.position.set(x, wheelRadius + lowerH * 0.5, z - 0.065);
  torqueLower.rotation.x = -0.45;

  parent.add(upper, piston, axle, torqueUpper, torqueLower);

  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(wheelRadius * 0.54, wheelRadius * 0.54, wheelWidth + 0.02, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const offsets = twinWheels ? [-wheelWidth * 0.88, wheelWidth * 0.88] : [0];
  for (const ox of offsets) {
    const tire = new THREE.Mesh(tireGeo, mats.tire);
    tire.position.set(x + ox, wheelRadius, z);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, mats.silver);
    hub.position.set(x + ox, wheelRadius, z);
    parent.add(tire, hub);
  }
}
