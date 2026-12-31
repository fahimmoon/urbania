import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import {
  buildAirfoilLeadingEdgeGeometry,
  buildAirfoilWingGeometry,
  buildContactShadowPlane,
  buildFuselageCurvedDecalPatch,
  buildHairlineRadomeRing,
  buildHorizontalVisorPatch,
  buildLoftedFuselage,
  buildVerticalFinDecalGeometry,
  buildVerticalFinGeometry,
  createAircraftNavRig,
  createWingtipNavLens,
  evaluateFuselageStations,
  getAirlinerDoorMaterial,
  getCargoDoorMaterial,
  getDarkDuctMaterial,
  getPakistanFlagMaterial,
  getPiaRegMaterial,
  getPiaSubtitleMaterial,
  getPiaTailMarkhorMaterial,
  getPiaTitleMaterial,
  getPiaUrduEmblemMaterial,
  getSharedAircraftMaterials,
  type AircraftAnimState,
  type AircraftInstance,
  type FinStation,
  type FuselageStation,
  type WingStation,
} from './AircraftShared';

// ---------------------------------------------------------------------------
// Auto-Calibrated Code C Narrow-Body Constants (Matched to AirportTerminalBuilding.ts)
// Gate-to-gate spacing = 14.0m -> Wingspan = 12.32m (88% of 14.0m!)
// ---------------------------------------------------------------------------
export const CODE_C_WINGSPAN = 12.32;
export const CODE_C_LENGTH = 13.2;
export const CODE_C_NOSE_GEAR_Z = 4.85;
export const CODE_C_L1_DOOR = { x: 0.85, y: 1.9, z: 3.95 } as const;

let cachedLiveryColor: THREE.CanvasTexture | null = null;
let cachedLiveryBump: THREE.CanvasTexture | null = null;
let cachedLiveryRough: THREE.CanvasTexture | null = null;
let cachedSpiralTex: THREE.CanvasTexture | null = null;
let cachedA320WindowMat: THREE.MeshPhysicalMaterial | null = null;
let cachedBladeGeo: THREE.BufferGeometry | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/**
 * Generates high-resolution 2048×2048 PIA-inspired Code C fuselage livery & panel maps.
 * UV convention from `buildCodeCFuselageGeometry`:
 *  - `u ∈ [0, 1]`: `0` = tailcone tip (`z = -6.60`), `1` = nose tip (`z = +6.60`)
 *  - `v ∈ [0, 1]`: `0 / 1` = starboard mid (`-X`), `0.25` = crown (`+Y`), `0.5` = port mid (`+X`), `0.75` = belly (`-Y`)
 */
function getCodeCLiveryTextures(): [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedLiveryColor && cachedLiveryBump && cachedLiveryRough) {
    return [cachedLiveryColor, cachedLiveryBump, cachedLiveryRough];
  }
  const S = 2048;
  const [cc, ctx] = makeCanvas(1024, 1024);
  ctx.scale(0.5, 0.5);
  const [bc, bctx] = makeCanvas(512, 512);
  bctx.scale(0.25, 0.25);
  const [rc, rctx] = makeCanvas(512, 512);
  rctx.scale(0.25, 0.25);

  // Pearl-white upper fuselage (#f1f5f9)
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);
  rctx.fillStyle = '#404040';
  rctx.fillRect(0, 0, S, S);

  // Deep PIA emerald-green belly (#01411c) sweeping upward gracefully toward the tail (u < 0.34)
  // In canvas Y-top-down coords with flipY=true: v=0.75 (belly) is y = (1 - 0.75) * S = 0.25 * S!
  // Let's paint directly using UV helper `py(v) = (1 - v) * S`.
  const py = (v: number) => (1 - v) * S;
  const emeraldYTop = (u: number, side: 'stbd' | 'port'): number => {
    // Belly band climbs smoothly at the rear fuselage toward the vertical tail
    const rearSweep = u < 0.34 ? Math.pow((0.34 - u) / 0.34, 1.55) * 0.28 : 0;
    const midLift = 0.08 + rearSweep;
    return side === 'port' ? 0.5 + midLift : 1.0 - midLift;
  };

  // Paint emerald green belly centered around v = 0.75 (canvas y = 512)
  ctx.fillStyle = '#01411c';
  ctx.beginPath();
  ctx.moveTo(0, py(emeraldYTop(0, 'stbd')));
  for (let i = 0; i <= 64; i++) {
    const u = i / 64;
    ctx.lineTo(u * S, py(emeraldYTop(u, 'stbd')));
  }
  for (let i = 64; i >= 0; i--) {
    const u = i / 64;
    ctx.lineTo(u * S, py(emeraldYTop(u, 'port')));
  }
  ctx.closePath();
  ctx.fill();

  // Subtle weathered belly soot/oil patina along keel center (v = 0.75)
  const bellyGrad = ctx.createLinearGradient(0, py(0.84), 0, py(0.66));
  bellyGrad.addColorStop(0, 'rgba(0,0,0,0)');
  bellyGrad.addColorStop(0.5, 'rgba(18,22,20,0.22)');
  bellyGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bellyGrad;
  ctx.fillRect(S * 0.16, py(0.84), S * 0.68, py(0.66) - py(0.84));

  // Sweeping gold cheatline stripe (#c5a059) hugging the emerald boundary on both sides
  ctx.strokeStyle = '#c5a059';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  for (const side of ['stbd', 'port'] as const) {
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const u = i / 64;
      const y = py(emeraldYTop(u, side));
      if (i === 0) ctx.moveTo(u * S, y);
      else ctx.lineTo(u * S, y);
    }
    ctx.stroke();
  }

  // Thin crisp twin gold accent pinstripe above main cheatline
  ctx.strokeStyle = '#d4b068';
  ctx.lineWidth = 5;
  for (const side of ['stbd', 'port'] as const) {
    const sign = side === 'port' ? -1 : 1;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const u = i / 64;
      const y = py(emeraldYTop(u, side) + sign * 0.016);
      if (i === 0) ctx.moveTo(u * S, y);
      else ctx.lineTo(u * S, y);
    }
    ctx.stroke();
  }

  // Crisp aluminum skin panel seams, rivets & subtle roughness variation
  ctx.strokeStyle = 'rgba(58, 70, 84, 0.2)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#505050';
  bctx.lineWidth = 2.5;
  rctx.strokeStyle = '#787878';
  rctx.lineWidth = 2.5;
  for (let u = 0; u <= S; u += 128) {
    ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u, S); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(u, 0); bctx.lineTo(u, S); bctx.stroke();
    rctx.beginPath(); rctx.moveTo(u, 0); rctx.lineTo(u, S); rctx.stroke();
    // Fine rivet dots along vertical ring frames
    ctx.fillStyle = 'rgba(52, 62, 74, 0.22)';
    bctx.fillStyle = '#383838';
    for (let ry = 16; ry < S; ry += 28) {
      ctx.fillRect(u + 6, ry, 2.5, 2.5);
      bctx.fillRect(u + 6, ry, 2.5, 2.5);
    }
  }
  for (let y = 0; y <= S; y += 170) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(S, y); bctx.stroke();
  }

  cachedLiveryColor = new THREE.CanvasTexture(cc);
  cachedLiveryColor.colorSpace = THREE.SRGBColorSpace;
  cachedLiveryColor.anisotropy = 4;
  cachedLiveryBump = new THREE.CanvasTexture(bc);
  cachedLiveryBump.anisotropy = 4;
  cachedLiveryRough = new THREE.CanvasTexture(rc);
  cachedLiveryRough.anisotropy = 4;
  return [cachedLiveryColor, cachedLiveryBump, cachedLiveryRough];
}

function getSpinnerSpiralTexture(): THREE.CanvasTexture {
  if (cachedSpiralTex) return cachedSpiralTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 64);
  for (let i = 1; i <= 48; i++) {
    const t = i / 48;
    const ang = t * Math.PI * 3.8;
    const rad = t * 52;
    ctx.lineTo(64 + Math.cos(ang) * rad, 64 + Math.sin(ang) * rad);
  }
  ctx.stroke();
  cachedSpiralTex = new THREE.CanvasTexture(c);
  cachedSpiralTex.colorSpace = THREE.SRGBColorSpace;
  return cachedSpiralTex;
}

function getA320CabinWindowMaterial(): THREE.MeshPhysicalMaterial {
  if (cachedA320WindowMat) return cachedA320WindowMat;
  const [c, ctx] = makeCanvas(96, 128);
  ctx.clearRect(0, 0, 96, 128);

  // Outer brushed-silver oval bezel
  ctx.beginPath();
  ctx.roundRect(14, 10, 68, 108, 34);
  ctx.fillStyle = '#aeb8c4';
  ctx.fill();

  // Thin dark gasket
  ctx.beginPath();
  ctx.roundRect(21, 17, 54, 94, 27);
  ctx.fillStyle = '#161c24';
  ctx.fill();

  // Deep reflective dark glass + subtle warm cabin glow near bottom
  const grad = ctx.createLinearGradient(0, 22, 0, 106);
  grad.addColorStop(0, '#0a1420');
  grad.addColorStop(0.58, '#1e334a');
  grad.addColorStop(1, '#c9a672');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(25, 21, 46, 86, 23);
  ctx.fill();

  // Subtle diagonal sky specular reflection
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(220,240,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(18, 22);
  ctx.lineTo(44, 22);
  ctx.lineTo(28, 72);
  ctx.lineTo(14, 72);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedA320WindowMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.1,
    metalness: 0.14,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return cachedA320WindowMat;
}

/**
 * Dedicated Code C fuselage loft with exact 1:1 `u ∈ [0, 1]` UV mapping
 * (no double-tiling so the 2048px emerald belly & gold cheatline sweep once cleanly!).
 */
function buildCodeCFuselageGeometry(
  rawStations: FuselageStation[],
  radialSegs = 64,
  axialSubdivs = 8,
): THREE.BufferGeometry {
  const stations = evaluateFuselageStations(rawStations, axialSubdivs);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const zMin = stations[stations.length - 1]!.z;
  const zMax = stations[0]!.z;
  const zSpan = Math.max(0.1, zMax - zMin);

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s]!;
    const yMid = (st.yBot + st.yTop) * 0.5;
    const ry = Math.max(0.01, (st.yTop - st.yBot) * 0.5);
    const rx = Math.max(0.01, st.rx);
    const exp = 2 / (st.power ?? 2.15);
    const u = (st.z - zMin) / zSpan;

    for (let r = 0; r <= radialSegs; r++) {
      const v = r / radialSegs;
      const a = v * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // v=0 -> -X (starboard), v=0.25 -> +Y (crown), v=0.5 -> +X (port), v=0.75 -> -Y (belly)
      const x = -Math.sign(ca) * Math.pow(Math.abs(ca), exp) * rx;
      const y = yMid + Math.sign(sa) * Math.pow(Math.abs(sa), exp) * ry;
      positions.push(x, y, st.z);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let s = 0; s < stations.length - 1; s++) {
    const rowA = s * stride;
    const rowB = (s + 1) * stride;
    for (let r = 0; r < radialSegs; r++) {
      const a0 = rowA + r;
      const a1 = a0 + 1;
      const b0 = rowB + r;
      const b1 = b0 + 1;
      indices.push(a0, a1, b0, a1, b1, b0);
    }
  }

  // Smooth end caps (nose tip & tailcone tip)
  const fIdx = positions.length / 3;
  const first = stations[0]!;
  positions.push(0, (first.yBot + first.yTop) * 0.5, first.z);
  uvs.push(1.0, 0.25);
  for (let r = 0; r < radialSegs; r++) {
    indices.push(fIdx, r + 1, r);
  }
  const rIdx = positions.length / 3;
  const last = stations[stations.length - 1]!;
  const lastRow = (stations.length - 1) * stride;
  positions.push(0, (last.yBot + last.yTop) * 0.5, last.z);
  uvs.push(0.0, 0.25);
  for (let r = 0; r < radialSegs; r++) {
    indices.push(rIdx, lastRow + r, lastRow + r + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getTwistedFanBladeGeometry(): THREE.BufferGeometry {
  if (cachedBladeGeo) return cachedBladeGeo;
  const geo = new THREE.BoxGeometry(0.088, 0.31, 0.016, 2, 4, 1);
  geo.translate(0, 0.2, 0);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y - 0.045) / 0.31, 0, 1);
    const twist = 0.52 - t * 0.28;
    const ct = Math.cos(twist);
    const st = Math.sin(twist);
    pos.setXYZ(i, x * ct - z * st, y, x * st + z * ct);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  cachedBladeGeo = geo;
  return geo;
}

/** Builds a detailed multi-part twin-wheel oleo landing gear strut with tire contact shadows. */
function buildDetailedGear(
  parent: THREE.Group,
  mats: ReturnType<typeof getSharedAircraftMaterials>,
  x: number,
  topY: number,
  z: number,
  tireR: number,
  tireW: number,
  isMainGear: boolean,
): void {
  const groovedTireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.85, metalness: 0.02 });
  const oleoWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf0, roughness: 0.32, metalness: 0.14 });
  const axleY = tireR;
  const upperH = Math.max(0.22, (topY - axleY) * 0.62);
  const lowerH = Math.max(0.18, (topY - axleY) * 0.44);

  // Upper white oleo shock absorber housing
  const upper = new THREE.Mesh(
    new THREE.CylinderGeometry(isMainGear ? 0.07 : 0.048, isMainGear ? 0.062 : 0.042, upperH, 12),
    oleoWhiteMat,
  );
  upper.position.set(x, topY - upperH * 0.5, z);
  upper.castShadow = true;

  // Lower gleaming chrome hydraulic piston
  const lower = new THREE.Mesh(
    new THREE.CylinderGeometry(isMainGear ? 0.048 : 0.034, isMainGear ? 0.048 : 0.034, lowerH, 12),
    mats.silver,
  );
  lower.position.set(x, axleY + lowerH * 0.5, z);

  // Scissor torque links
  const linkGeo = new THREE.BoxGeometry(0.022, 0.16, 0.032);
  const linkTop = new THREE.Mesh(linkGeo, mats.silver);
  linkTop.position.set(x, axleY + lowerH * 0.62, z - 0.085);
  linkTop.rotation.x = 0.58;
  const linkBot = new THREE.Mesh(linkGeo, mats.silver);
  linkBot.position.set(x, axleY + lowerH * 0.34, z - 0.085);
  linkBot.rotation.x = -0.58;
  parent.add(upper, lower, linkTop, linkBot);

  if (isMainGear) {
    // Diagonal side-stay retraction brace
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.92, 8), oleoWhiteMat);
    brace.position.set(x * 0.68, topY - 0.34, z);
    brace.rotation.z = x > 0 ? -0.68 : 0.68;
    parent.add(brace);
  }

  // Twin grooved dark rubber tires + brushed silver hubs + axle
  const wheelSep = isMainGear ? 0.2 : 0.115;
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, wheelSep * 2.2, 10), mats.silver);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(x, axleY, z);
  parent.add(axle);

  for (const wSide of [-1, 1] as const) {
    const wx = x + wSide * wheelSep;
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(tireR, tireR, tireW, 20), groovedTireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, axleY, z);
    tire.castShadow = true;

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(tireR * 0.54, tireR * 0.54, tireW + 0.014, 14),
      mats.silver,
    );
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, axleY, z);
    parent.add(tire, hub);
  }

  // Soft dark contact shadow directly under every tire bogie (zero tarmac slab!)
  const bogieShadow = buildContactShadowPlane(isMainGear ? 1.05 : 0.72, isMainGear ? 1.15 : 0.82);
  bogieShadow.position.set(x, 0.012, z);
  parent.add(bogieShadow);
}

/**
 * Builds an ultra-realistic, high-precision Code C Narrow-Body Commercial Airliner
 * (Airbus A320 / Boeing 737-800 proportions, PIA livery `AP-BLD`):
 * - Wingspan: `12.32m` (exact 88% of Airport Terminal's 14.0m gate spacing!)
 * - Length: `13.20m` (`z ∈ [-6.60, +6.60]`, `+Z` = nose)
 * - Nose gear: `z = +4.85m` (flush on yellow stop bar)
 * - L1 passenger door: `(x = +0.85, y = 1.90, z = +3.95)` (aligned to jet bridge hood!)
 */
export function createCodeCAirlinerAircraft(): AircraftInstance {
  const group = new THREE.Group();
  group.name = 'CodeCAirlinerAircraft';
  const staticGroup = new THREE.Group();
  const mats = getSharedAircraftMaterials();
  const darkDuctMat = getDarkDuctMaterial();

  const [livColor, livBump, livRough] = getCodeCLiveryTextures();
  const fuselagePaintMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: livColor,
    bumpMap: livBump,
    bumpScale: 0.012,
    roughnessMap: livRough,
    metalness: 0.15,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
  });

  const chromeLeadingEdgeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6ecf2,
    metalness: 0.92,
    roughness: 0.15,
    clearcoat: 0.5,
    envMapIntensity: 1.6,
  });

  const cockpitGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    roughness: 0.05,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.68,
    ior: 1.5,
    envMapIntensity: 2.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const cockpitDashGlowMat = new THREE.MeshStandardMaterial({
    color: 0x0e1824,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });

  const titaniumBladeMat = new THREE.MeshStandardMaterial({
    color: 0x262c34,
    metalness: 0.82,
    roughness: 0.32,
  });

  const spiralSpinnerMat = new THREE.MeshStandardMaterial({
    map: getSpinnerSpiralTexture(),
    roughness: 0.32,
    metalness: 0.18,
  });

  // 1. Soft Overall Fuselage Ground AO (NO rectangular tarmac pad!)
  staticGroup.add(buildContactShadowPlane(4.4, 11.8));

  // 2. Aerodynamic Fuselage (64 radial segs x 8x Catmull-Rom axial subdivs)
  const rawStations: FuselageStation[] = [
    { z: 6.6, rx: 0.12, yBot: 1.38, yTop: 1.56, power: 2.0 },
    { z: 6.32, rx: 0.38, yBot: 1.18, yTop: 1.76, power: 2.05 },
    { z: 5.88, rx: 0.62, yBot: 0.98, yTop: 2.06, power: 2.1 },
    { z: 5.26, rx: 0.78, yBot: 0.9, yTop: 2.48, power: 2.15 },
    { z: 4.35, rx: 0.86, yBot: 0.88, yTop: 2.66, power: 2.15 },
    { z: 1.8, rx: 0.86, yBot: 0.88, yTop: 2.66, power: 2.15 },
    { z: -0.9, rx: 0.86, yBot: 0.88, yTop: 2.66, power: 2.15 },
    { z: -2.95, rx: 0.86, yBot: 0.88, yTop: 2.66, power: 2.15 },
    { z: -4.45, rx: 0.68, yBot: 1.14, yTop: 2.58, power: 2.1 },
    { z: -5.8, rx: 0.36, yBot: 1.52, yTop: 2.42, power: 2.05 },
    { z: -6.6, rx: 0.11, yBot: 1.88, yTop: 2.22, power: 2.0 },
  ];
  const evalStations = evaluateFuselageStations(rawStations, 8);
  const hullGeo = buildCodeCFuselageGeometry(rawStations, 64, 8);
  const hullMesh = new THREE.Mesh(hullGeo, fuselagePaintMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  staticGroup.add(hullMesh);

  // Wing-to-Body Aerodynamic Belly Fairing Blister
  const bellyFairingGeo = buildLoftedFuselage(
    [
      { z: 1.85, rx: 0.4, yBot: 0.86, yTop: 1.16 },
      { z: 0.85, rx: 1.02, yBot: 0.72, yTop: 1.48 },
      { z: -1.35, rx: 1.02, yBot: 0.72, yTop: 1.48 },
      { z: -2.45, rx: 0.38, yBot: 0.86, yTop: 1.16 },
    ],
    32,
    4,
  );
  const bellyFairing = new THREE.Mesh(bellyFairingGeo, mats.white);
  bellyFairing.castShadow = true;
  staticGroup.add(bellyFairing);

  // Hairline Radome Lightning-Diverter Seam + Tailcone APU Exhaust Pipe
  staticGroup.add(new THREE.Mesh(buildHairlineRadomeRing(evalStations, 6.12, 0.004), mats.darkCharcoal));
  const apuPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.36, 14), chromeLeadingEdgeMat);
  apuPipe.rotation.x = Math.PI / 2;
  apuPipe.position.set(0, 2.03, -6.64);
  const apuBore = new THREE.Mesh(new THREE.CircleGeometry(0.062, 12), darkDuctMat);
  apuBore.rotation.y = Math.PI;
  apuBore.position.set(0, 2.03, -6.822);
  staticGroup.add(apuPipe, apuBore);

  // 3. Recessed 6-Pane Flush Cockpit Windshield + Glowing Interior Dashboard + Pillars
  const dashGlow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.22), cockpitDashGlowMat);
  dashGlow.position.set(0, 2.08, 5.66);
  staticGroup.add(dashGlow);

  for (const side of [-1, 1] as const) {
    // Body-colored window pillar mask + 3 dark reflective glass panes per side (6-pane wrap-around!)
    staticGroup.add(
      new THREE.Mesh(
        buildHorizontalVisorPatch({
          stations: evalStations,
          side,
          uStart: 0.0,
          uEnd: 1.0,
          zRear: 5.18,
          yBotFront: 2.04,
          yTopFront: 2.32,
          yBotSide: 2.0,
          yTopSide: 2.31,
          rearTaper: 0.045,
          offset: 0.011,
          uSegs: 16,
          vSegs: 4,
        }),
        mats.white,
      ),
    );
    for (const [u0, u1, segs] of [
      [0.05, 0.42, 7],
      [0.48, 0.74, 6],
      [0.8, 0.95, 5],
    ] as const) {
      const paneMesh = new THREE.Mesh(
        buildHorizontalVisorPatch({
          stations: evalStations,
          side,
          uStart: u0,
          uEnd: u1,
          zRear: 5.21,
          yBotFront: 2.062,
          yTopFront: 2.298,
          yBotSide: 2.025,
          yTopSide: 2.288,
          rearTaper: 0.04,
          offset: 0.017,
          uSegs: segs,
          vSegs: 4,
        }),
        cockpitGlassMat,
      );
      staticGroup.add(paneMesh);
    }
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.012), mats.darkCharcoal);
    wiper.position.set(side * 0.14, 2.06, 5.95);
    wiper.rotation.set(-0.62, side * 0.25, 0);
    staticGroup.add(wiper);
  }

  // 4. 24 Recessed Oval Cabin Windows Per Side + L1/L2/R1/R2 Doors + Cargo Hatches + PIA Titles
  const winMat = getA320CabinWindowMaterial();
  const doorMat = getAirlinerDoorMaterial();
  const cargoMat = getCargoDoorMaterial();
  const piaTitleMat = getPiaTitleMaterial();
  const piaSubMat = getPiaSubtitleMaterial();
  const piaUrduMat = getPiaUrduEmblemMaterial();
  const piaRegMat = getPiaRegMaterial('AP-BLD');

  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 24; i++) {
      const wz = 3.25 - i * 0.28;
      const winMesh = new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, wz, 0.15, 1.92, 0.23, 0.008, 3, 5),
        winMat,
      );
      staticGroup.add(winMesh);
    }

    // Forward boarding door L1/R1 (exact L1 at x=+0.85, y=1.90, z=+3.95!) & aft L2/R2
    staticGroup.add(
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, CODE_C_L1_DOOR.z, 0.56, CODE_C_L1_DOOR.y, 1.06, 0.01, 5, 7),
        doorMat,
      ),
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, -3.72, 0.52, 1.88, 1.02, 0.01, 5, 7),
        doorMat,
      ),
      // Bold PIA Title + Subtitle + Flag + Urdu Nose Emblem + Registration
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, 2.05, 1.92, 2.26, 0.42, 0.01, 7, 5),
        piaTitleMat,
      ),
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, 2.05, 1.65, 1.62, 0.15, 0.01, 6, 4),
        piaSubMat,
      ),
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, 4.65, 0.28, 2.02, 0.16, 0.011, 4, 4),
        getPakistanFlagMaterial(side === -1),
      ),
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, 5.18, 0.48, 1.56, 0.3, 0.011, 4, 4),
        piaUrduMat,
      ),
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, -4.55, 0.85, 1.86, 0.22, 0.01, 5, 4),
        piaRegMat,
      ),
    );
  }
  // Forward & Aft Cargo Bay Doors on starboard side (-X)
  for (const cz of [2.55, -2.15]) {
    staticGroup.add(
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, -1, cz, 0.88, 1.24, 0.72, 0.009, 5, 5),
        cargoMat,
      ),
    );
  }

  // 5. Swept Airfoil Wings (12.32m span, +5° dihedral) + Chrome Leading Edges + Sharklet Winglets
  for (const side of [-1, 1] as const) {
    const wingStations: WingStation[] = [
      { x: 0, y: 1.18, zLE: 1.62, zTE: -1.15, thickness: 0.23, camber: 0.028 },
      { x: side * 2.05, y: 1.36, zLE: 1.05, zTE: -0.92, thickness: 0.17, camber: 0.022 },
      { x: side * 4.25, y: 1.56, zLE: 0.18, zTE: -1.04, thickness: 0.11, camber: 0.018 },
      { x: side * 5.95, y: 1.71, zLE: -0.58, zTE: -1.28, thickness: 0.07, camber: 0.012 },
      // Upturned blended Sharklet winglet reaching exact ±6.16m span (12.32m total!)
      { x: side * 6.16, y: 2.58, zLE: -1.08, zTE: -1.48, thickness: 0.04, camber: 0.006 },
    ];
    const wing = new THREE.Mesh(buildAirfoilWingGeometry(wingStations), mats.wingWhite);
    wing.castShadow = true;
    wing.receiveShadow = false;
    staticGroup.add(wing);

    // Polished Chrome Leading-Edge Slats (metalness: 0.92, roughness: 0.15)
    const slat = new THREE.Mesh(
      buildAirfoilLeadingEdgeGeometry(wingStations.slice(0, 4), 0.15, 0.007),
      chromeLeadingEdgeMat,
    );
    staticGroup.add(slat);

    // Emerald-green Sharklet outer tip trim + wingtip navigation lens
    const navLens = createWingtipNavLens(side < 0);
    navLens.position.set(side * 6.12, 1.75, -0.78);
    staticGroup.add(navLens);

    // 4 Canoe-shaped Flap-Track Fairings under each wing
    const ftfGeo = buildLoftedFuselage(
      [
        { z: 0.3, rx: 0.025, yBot: -0.025, yTop: 0.032 },
        { z: 0.06, rx: 0.058, yBot: -0.062, yTop: 0.042 },
        { z: -0.22, rx: 0.045, yBot: -0.046, yTop: 0.035 },
        { z: -0.36, rx: 0.018, yBot: -0.018, yTop: 0.022 },
      ],
      10,
    );
    for (const fx of [1.45, 2.55, 3.65, 4.75]) {
      const t = fx / 5.95;
      const wy = THREE.MathUtils.lerp(1.18, 1.71, t);
      const wzTE = THREE.MathUtils.lerp(-1.15, -1.28, t);
      const ftf = new THREE.Mesh(ftfGeo, mats.white);
      ftf.position.set(side * fx, wy - 0.09, wzTE + 0.18);
      staticGroup.add(ftf);
    }
  }

  // 6. Twin Under-Wing High-Bypass Turbofan Engines (24 twisted blades + spiral spinner + chrome lip!)
  const fanGroups: THREE.Group[] = [];
  const bladeGeo = getTwistedFanBladeGeometry();

  for (const side of [-1, 1] as const) {
    const ex = side * 2.15;
    const ey = 0.72;
    const ez = 1.42;

    // Sculpted aerodynamic under-wing pylon fairing (strictly below upper wing skin!)
    const pylonGeo = buildLoftedFuselage(
      [
        { z: ez + 0.3, rx: 0.035, yBot: ey + 0.32, yTop: ey + 0.46 },
        { z: ez - 0.28, rx: 0.068, yBot: ey + 0.34, yTop: 1.32 },
        { z: ez - 0.88, rx: 0.062, yBot: ey + 0.3, yTop: 1.33 },
        { z: ez - 1.42, rx: 0.028, yBot: ey + 0.44, yTop: 1.26 },
      ],
      12,
      2,
    );
    const pylon = new THREE.Mesh(pylonGeo, mats.white);
    pylon.position.set(ex, 0, 0);
    pylon.castShadow = true;
    staticGroup.add(pylon);

    // Smooth open-ended high-bypass nacelle cowling (authentic CFM56/LEAP proportions)
    const nacGeo = buildLoftedFuselage(
      [
        { z: 0.74, rx: 0.41, yBot: -0.4, yTop: 0.4 },
        { z: 0.34, rx: 0.46, yBot: -0.44, yTop: 0.44 },
        { z: -0.48, rx: 0.43, yBot: -0.41, yTop: 0.41 },
        { z: -0.82, rx: 0.35, yBot: -0.34, yTop: 0.34 },
      ],
      32,
      4,
      true,
    );
    const nac = new THREE.Mesh(nacGeo, mats.white);
    nac.position.set(ex, ey, ez);
    nac.castShadow = true;
    staticGroup.add(nac);

    // Gleaming Polished Chrome Intake Lip Ring
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.036, 12, 32), chromeLeadingEdgeMat);
    lip.position.set(ex, ey, ez + 0.74);
    staticGroup.add(lip);

    // Dark Acoustic Intake Barrel & Exhaust Nozzle + Core Plug (strictly below wing belly!)
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.46, 24, 1, true), darkDuctMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(ex, ey, ez + 0.5);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.33, 0.36, 24), titaniumBladeMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(ex, ey, ez - 0.94);
    const corePlug = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 18), titaniumBladeMat);
    corePlug.rotation.x = -Math.PI / 2;
    corePlug.position.set(ex, ey, ez - 1.24);
    staticGroup.add(barrel, nozzle, corePlug);

    // Animated 24-Blade Dark Titanium Fan + White Spiral Spinner Cone
    const fanGroup = new THREE.Group();
    fanGroup.userData['dynamic'] = true;
    fanGroup.position.set(ex, ey, ez + 0.54);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 20), spiralSpinnerMat);
    spinner.rotation.x = Math.PI / 2;
    spinner.position.z = 0.13;
    fanGroup.add(spinner);

    for (let b = 0; b < 24; b++) {
      const blade = new THREE.Mesh(bladeGeo, titaniumBladeMat);
      blade.rotation.z = (b / 24) * Math.PI * 2;
      blade.castShadow = false;
      fanGroup.add(blade);
    }
    optimizeStaticGroup(fanGroup);
    fanGroups.push(fanGroup);
    group.add(fanGroup);
  }

  // 7. Swept Emerald-Green Vertical Stabilizer + PIA Markhor Emblem + Horizontal Tailplanes
  const vFinStations: FinStation[] = [
    { y: 2.38, zLE: -3.25, zTE: -5.85, halfThick: 0.12 },
    { y: 3.45, zLE: -4.45, zTE: -6.28, halfThick: 0.095 },
    { y: 4.55, zLE: -5.35, zTE: -6.58, halfThick: 0.072 },
  ];
  const vFin = new THREE.Mesh(buildVerticalFinGeometry(vFinStations), mats.piaGreen);
  vFin.castShadow = true;
  vFin.receiveShadow = false;
  staticGroup.add(vFin);

  for (const side of [-1, 1] as const) {
    const tailDecal = new THREE.Mesh(
      buildVerticalFinDecalGeometry(vFinStations, side, 2.42, 4.52, 0.005, 16, 8),
      getPiaTailMarkhorMaterial(side === 1),
    );
    staticGroup.add(tailDecal);

    const hTailStations: WingStation[] = [
      { x: 0, y: 2.12, zLE: -4.65, zTE: -6.02, thickness: 0.09, camber: 0 },
      { x: side * 2.18, y: 2.28, zLE: -5.45, zTE: -6.24, thickness: 0.055, camber: 0 },
      { x: side * 2.28, y: 2.29, zLE: -5.58, zTE: -6.26, thickness: 0.025, camber: 0 },
    ];
    const hTail = new THREE.Mesh(buildAirfoilWingGeometry(hTailStations), mats.wingWhite);
    hTail.castShadow = true;
    hTail.receiveShadow = false;
    staticGroup.add(hTail);

    const hSlat = new THREE.Mesh(
      buildAirfoilLeadingEdgeGeometry(hTailStations.slice(0, 2), 0.16, 0.005),
      chromeLeadingEdgeMat,
    );
    staticGroup.add(hSlat);
  }

  // 8. Multi-Part Tricycle Landing Gear (Nose z = +4.85, Mains x = ±1.48, z = -0.35)
  buildDetailedGear(staticGroup, mats, 0, 0.92, CODE_C_NOSE_GEAR_Z, 0.24, 0.14, false);
  buildDetailedGear(staticGroup, mats, -1.48, 0.92, -0.35, 0.34, 0.19, true);
  buildDetailedGear(staticGroup, mats, 1.48, 0.92, -0.35, 0.34, 0.19, true);

  // 9. Animated L1 Forward Left Boarding Door Slab (hidden when closed)
  const doorPivot = new THREE.Group();
  doorPivot.userData['dynamic'] = true;
  doorPivot.position.set(CODE_C_L1_DOOR.x, CODE_C_L1_DOOR.y, CODE_C_L1_DOOR.z + 0.28);
  doorPivot.visible = false;
  const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.02, 0.52), mats.white);
  doorSlab.position.set(0, 0, -0.26);
  doorPivot.add(doorSlab);
  group.add(doorPivot);

  // 10. Wingtip, Tail & Anti-Collision Strobe Navigation Lights
  const navRig = createAircraftNavRig(
    [-6.14, 1.75, -0.78],
    [6.14, 1.75, -0.78],
    [0, 2.08, -6.82],
    [0, 2.68, 0.3],
  );
  group.add(navRig.group);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  let fanSpeed = 1.1; // Gentle windmilling at idle
  let doorAngle = 0;

  return {
    group,
    update(dt: number, elapsed: number, state: AircraftAnimState) {
      const targetSpeed = state.enginesOn ? 22.0 : 0.85;
      fanSpeed += (targetSpeed - fanSpeed) * (1 - Math.exp(-3.0 * dt));
      for (let i = 0; i < fanGroups.length; i++) {
        fanGroups[i]!.rotation.z += fanSpeed * dt;
      }

      const targetDoor = state.boardingOpen ? 1.55 : 0.0;
      doorAngle += (targetDoor - doorAngle) * (1 - Math.exp(-6.0 * dt));
      doorPivot.rotation.y = -doorAngle;
      doorPivot.visible = doorAngle > 0.05;

      navRig.update(elapsed, state.navLightsOn);
    },
  };
}
