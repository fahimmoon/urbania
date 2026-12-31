import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';

export interface VipTerminalInstance {
  group: THREE.Group;
  setEveningMode(isEve: boolean): void;
  update(dt: number, elapsed: number): void;
}

// ---------------------------------------------------------------------------
// Module-Level Cached Procedural PBR Textures
// ---------------------------------------------------------------------------
let cachedVipRoofColor: THREE.CanvasTexture | null = null;
let cachedVipRoofBump: THREE.CanvasTexture | null = null;
let cachedVipSignTex: THREE.CanvasTexture | null = null;
let cachedVipAsphaltTex: THREE.CanvasTexture | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function getVipRoofTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedVipRoofColor && cachedVipRoofBump) return [cachedVipRoofColor, cachedVipRoofBump];
  const [cc, cctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);

  cctx.fillStyle = '#5c728a';
  cctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 32) {
    cctx.fillStyle = (x / 32) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    cctx.fillRect(x, 0, 32, 256);
    cctx.fillStyle = '#3f5063';
    cctx.fillRect(x, 0, 2, 256);
    cctx.fillStyle = '#8aa0b8';
    cctx.fillRect(x + 2, 0, 2, 256);

    bctx.fillStyle = '#303030';
    bctx.fillRect(x, 0, 2, 256);
    bctx.fillStyle = '#e0e0e0';
    bctx.fillRect(x + 2, 0, 2, 256);
  }

  cachedVipRoofColor = new THREE.CanvasTexture(cc);
  cachedVipRoofColor.colorSpace = THREE.SRGBColorSpace;
  cachedVipRoofColor.wrapS = THREE.RepeatWrapping;
  cachedVipRoofColor.wrapT = THREE.RepeatWrapping;
  cachedVipRoofColor.anisotropy = 4;

  cachedVipRoofBump = new THREE.CanvasTexture(bc);
  cachedVipRoofBump.wrapS = THREE.RepeatWrapping;
  cachedVipRoofBump.wrapT = THREE.RepeatWrapping;
  cachedVipRoofBump.anisotropy = 4;
  return [cachedVipRoofColor, cachedVipRoofBump];
}

function getVipSignTexture(): THREE.CanvasTexture {
  if (cachedVipSignTex) return cachedVipSignTex;
  const [c, ctx] = makeCanvas(512, 64);
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#0f1726');
  grad.addColorStop(1, '#1a273b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = '#e8be4a';
  ctx.fillRect(0, 52, 512, 3);
  ctx.fillStyle = '#b84a27';
  ctx.fillRect(0, 55, 512, 9);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VIP PRIVATE TERMINAL  •  FBO', 256, 28);
  cachedVipSignTex = new THREE.CanvasTexture(c);
  cachedVipSignTex.colorSpace = THREE.SRGBColorSpace;
  cachedVipSignTex.anisotropy = 4;
  return cachedVipSignTex;
}

function getVipSlipRoadTexture(): THREE.CanvasTexture {
  if (cachedVipAsphaltTex) return cachedVipAsphaltTex;
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const px = (i * 89) % 256;
    const py = (i * 53) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.036)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(px, py, 2, 2);
  }
  cachedVipAsphaltTex = new THREE.CanvasTexture(c);
  cachedVipAsphaltTex.colorSpace = THREE.SRGBColorSpace;
  cachedVipAsphaltTex.wrapS = THREE.RepeatWrapping;
  cachedVipAsphaltTex.wrapT = THREE.RepeatWrapping;
  cachedVipAsphaltTex.repeat.set(3, 3);
  cachedVipAsphaltTex.anisotropy = 4;
  return cachedVipAsphaltTex;
}

const VIP_X = -35.2;
const VIP_Z = 12.6;
const VIP_W = 19.6; // X ∈ [-45.0, -25.4]
const VIP_D = 10.4; // Z ∈ [7.4, 17.8]

/** Sweeping single-story curved roof height evaluation matching the main terminal boomerang silhouette. */
function evalVipRoof(u: number, v: number): [number, number, number] {
  const halfSpanX = VIP_W * 0.5 + 1.05; // overhangs smoothly past end piers
  const x = VIP_X + u * halfSpanX;
  const absU = Math.abs(u);
  const arch = Math.cos(absU * Math.PI * 0.5);
  const yBottom = 4.08 + arch * 0.82; // single-story peak ~4.90m (half of main terminal!)
  const frontZ = VIP_Z + VIP_D * 0.5 + 0.9 - absU * 0.35;
  const rearZ = VIP_Z - VIP_D * 0.5 - 0.85;
  const z = THREE.MathUtils.lerp(frontZ, rearZ, v);
  return [x, yBottom, z];
}

function buildVipCurvedRoofGeometry(): THREE.BufferGeometry {
  const segX = 24;
  const segZ = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = segX + 1;
  const rows = segZ + 1;
  const thickness = 0.28;

  for (let layer = 0; layer < 2; layer++) {
    const dy = layer === 0 ? 0 : thickness;
    for (let r = 0; r < rows; r++) {
      const v = r / segZ;
      for (let c = 0; c < cols; c++) {
        const u = (c / segX) * 2 - 1;
        const [x, y, z] = evalVipRoof(u, v);
        positions.push(x, y + dy, z);
        uvs.push((c / segX) * 8, v * 2);
      }
    }
  }
  const topOff = rows * cols;
  for (let r = 0; r < segZ; r++) {
    for (let c = 0; c < segX; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      // Top surface (+Y)
      indices.push(topOff + a, topOff + b, topOff + d, topOff + b, topOff + e, topOff + d);
      // Bottom soffit (-Y)
      indices.push(a, d, b, b, d, e);
    }
  }
  // Front & rear edges
  for (let c = 0; c < segX; c++) {
    const f0 = c;
    const f1 = c + 1;
    indices.push(f0, f1, topOff + f0, f1, topOff + f1, topOff + f0);
    const rr0 = segZ * cols + c;
    const rr1 = rr0 + 1;
    indices.push(rr0, topOff + rr0, rr1, rr1, topOff + rr0, topOff + rr1);
  }
  // Left & right side edges
  for (let r = 0; r < segZ; r++) {
    const l0 = r * cols;
    const l1 = (r + 1) * cols;
    indices.push(l0, l1, topOff + l0, l1, topOff + l1, topOff + l0);
    const rt0 = r * cols + segX;
    const rt1 = (r + 1) * cols + segX;
    indices.push(rt0, topOff + rt0, rt1, rt1, topOff + rt0, topOff + rt1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a flat upward-facing fillet fan matching a quarter-circle curve at the bottom road edge. */
function buildQuarterFilletGeometry(
  cornerX: number,
  edgeZ: number,
  dirX: -1 | 1,
  radius: number,
  y: number,
  segs = 12,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  // Inner straight/road corner vertex
  positions.push(cornerX, y, edgeZ);
  uvs.push(0.5, 0.5);
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * (Math.PI * 0.5);
    const x = cornerX + dirX * radius * (1 - Math.cos(t));
    const z = edgeZ - radius + radius * Math.sin(t);
    positions.push(x, y, z);
    uvs.push(0.5 + (x - cornerX) * 0.1, 0.5 + (z - edgeZ) * 0.1);
  }
  for (let i = 1; i <= segs; i++) {
    if (dirX > 0) {
      indices.push(0, i + 1, i);
    } else {
      indices.push(0, i, i + 1);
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
 * Builds the compact, single-story VIP Private Aviation Terminal (FBO) on the open left plaza
 * behind Stand S1 (`X ∈ [-45.0, -25.4], Z ∈ [7.4, 17.8], height ~4.9m`), matching the main
 * terminal's standing-seam metallic roof, reflective curtain glass, terracotta louvers, luxury
 * lounge interior, ground-level red-carpet airside boarding exit, valet portico, and two-lane
 * asphalt slip-road with 4.5m quarter-circle turnout fillets & zebra crosswalk to the lot edge.
 */
export function createAirportVipTerminal(): VipTerminalInstance {
  const group = new THREE.Group();
  group.name = 'AirportVipTerminalFBO';
  const staticGroup = new THREE.Group();

  const [roofColor, roofBump] = getVipRoofTextures();
  const signTex = getVipSignTexture();
  const asphaltTex = getVipSlipRoadTexture();

  // Matching PBR Palette (ZERO `transmission` — locked 60 FPS!)
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roofColor,
    bumpMap: roofBump,
    bumpScale: 0.022,
    metalness: 0.65,
    roughness: 0.32,
    envMapIntensity: 1.4,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x16324f,
    metalness: 0.22,
    roughness: 0.08,
    transparent: true,
    opacity: 0.55,
    envMapIntensity: 1.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const skylightMat = new THREE.MeshStandardMaterial({
    color: 0x1e3f60,
    metalness: 0.2,
    roughness: 0.08,
    transparent: true,
    opacity: 0.58,
    envMapIntensity: 1.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xcfd6de,
    metalness: 0.85,
    roughness: 0.25,
    envMapIntensity: 1.3,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x242b35, metalness: 0.65, roughness: 0.34 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb84a27, roughness: 0.45, metalness: 0.2 });
  const alabasterMat = new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.64, metalness: 0.05 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.82, metalness: 0.03 });
  const terrazzoMat = new THREE.MeshStandardMaterial({ color: 0xe3dcd0, roughness: 0.46, metalness: 0.08 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x1f3047, roughness: 0.92, metalness: 0.0 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x6e3f26, roughness: 0.62, metalness: 0.08 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x8f623c, roughness: 0.7, metalness: 0.04 });
  const carpetRedMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xe8be4a, roughness: 0.3, metalness: 0.72 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.95, metalness: 0.0 });
  const shrubDarkMat = new THREE.MeshStandardMaterial({ color: 0x355b2b, roughness: 0.88, metalness: 0.0 });
  const shrubLightMat = new THREE.MeshStandardMaterial({ color: 0x5d8d48, roughness: 0.84, metalness: 0.0 });
  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e0,
    emissive: new THREE.Color(0xfff1d6),
    emissiveIntensity: 1.0,
    roughness: 0.3,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.78,
    roughness: 0.32,
  });
  const monitorMat = new THREE.MeshStandardMaterial({
    color: 0x5caee6,
    emissive: new THREE.Color(0x5caee6),
    emissiveIntensity: 0.88,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: asphaltTex,
    roughness: 0.85,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const whitePaintMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.76,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const yellowPaintMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.72,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = false,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    staticGroup.add(m);
    return m;
  };

  // =========================================================================
  // 1. SINGLE-STORY CURVED ROOF, SKYLIGHT, GLASS CURTAIN WALL & LOUVERS
  // =========================================================================
  const roofMesh = new THREE.Mesh(buildVipCurvedRoofGeometry(), roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  staticGroup.add(roofMesh);

  // Central tinted skylight strip + aluminum mullions atop roof crown
  addBox(9.6, 0.08, 1.7, skylightMat, VIP_X, 5.2, VIP_Z, false);
  addBox(9.8, 0.14, 0.12, aluminumMat, VIP_X, 5.22, VIP_Z + 0.88, false);
  addBox(9.8, 0.14, 0.12, aluminumMat, VIP_X, 5.22, VIP_Z - 0.88, false);
  for (let mx = -4.2; mx <= 4.2; mx += 1.4) {
    addBox(0.08, 0.12, 1.76, aluminumMat, VIP_X + mx, 5.24, VIP_Z, false);
  }

  // Brushed-aluminum front/rear fascia trim tracing curved roof edge
  for (let i = 0; i < 12; i++) {
    const u0 = (i / 12) * 2 - 1;
    const u1 = ((i + 1) / 12) * 2 - 1;
    const [x0, y0, z0] = evalVipRoof(u0, 0);
    const [x1, y1, z1] = evalVipRoof(u1, 0);
    const segLen = Math.hypot(x1 - x0, y1 - y0, z1 - z0) + 0.06;
    const fF = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.34, 0.12), aluminumMat);
    fF.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.14, (z0 + z1) * 0.5 + 0.04);
    fF.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    staticGroup.add(fF);
  }

  // Terrazzo floor slab + 4-sided full-height reflective glass curtain wall
  addBox(VIP_W, 0.12, VIP_D, terrazzoMat, VIP_X, 0.24, VIP_Z, false);
  const fGlass = new THREE.Mesh(new THREE.BoxGeometry(VIP_W, 3.88, 0.08), glassMat);
  fGlass.position.set(VIP_X, 2.22, VIP_Z + VIP_D * 0.5);
  const bGlass = fGlass.clone();
  bGlass.position.z = VIP_Z - VIP_D * 0.5;
  const lGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.88, VIP_D), glassMat);
  lGlass.position.set(VIP_X - VIP_W * 0.5, 2.22, VIP_Z);
  const rGlass = lGlass.clone();
  rGlass.position.x = VIP_X + VIP_W * 0.5;
  staticGroup.add(fGlass, bGlass, lGlass, rGlass);

  // Corner precast concrete piers + brushed-aluminum vertical mullions & transoms
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      addBox(0.56, 4.02, 0.56, concreteMat, VIP_X + sx * (VIP_W * 0.5), 2.22, VIP_Z + sz * (VIP_D * 0.5), true);
    }
  }
  for (let x = -VIP_W * 0.5 + 1.96; x < VIP_W * 0.5; x += 1.96) {
    const u = x / (VIP_W * 0.5 + 1.05);
    const [, roofY] = evalVipRoof(u, 0.1);
    const mh = roofY - 0.18;
    for (const zSide of [-1, 1] as const) {
      addBox(0.075, mh, 0.12, aluminumMat, VIP_X + x, 0.22 + mh * 0.5, VIP_Z + zSide * (VIP_D * 0.5 + 0.02), false);
    }
  }
  for (const ty of [2.15, 3.88]) {
    for (const zSide of [-1, 1] as const) {
      addBox(VIP_W, 0.08, 0.1, aluminumMat, VIP_X, ty, VIP_Z + zSide * (VIP_D * 0.5 + 0.02), false);
    }
    for (const xSide of [-1, 1] as const) {
      addBox(0.1, 0.08, VIP_D, aluminumMat, VIP_X + xSide * (VIP_W * 0.5 + 0.02), ty, VIP_Z, false);
    }
  }

  // Horizontal Terracotta-Orange Sunshade Louvers (#b84a27) along upper roofline (front & airside)
  for (const ly of [3.54, 3.78, 4.02]) {
    for (const zSide of [-1, 1] as const) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(VIP_W + 0.4, 0.055, 0.36), terracottaMat);
      blade.position.set(VIP_X, ly, VIP_Z + zSide * (VIP_D * 0.5 + 0.2));
      blade.rotation.x = zSide * 0.28;
      staticGroup.add(blade);
    }
  }

  // =========================================================================
  // 2. GROUND-LEVEL AIRSIDE VIP BOARDING EXIT (Red Carpet to Stand S1, NO Jetway!)
  // =========================================================================
  const exitX = -32.2;
  addBox(3.4, 0.2, 1.5, darkMetalMat, exitX, 3.08, 6.72, true);
  addBox(3.48, 0.06, 1.56, terracottaMat, exitX, 2.98, 6.72, false);
  addBox(2.6, 2.55, 0.14, darkMetalMat, exitX, 1.52, 7.36, false);
  addBox(2.1, 0.05, 0.12, warmLedMat, exitX, 2.95, 6.72, false);

  // Crimson red-carpet VIP boarding walkway running out to Stand S1 edge (Z = 4.45)
  addBox(2.0, 0.02, 2.95, carpetRedMat, exitX, 0.218, 5.92, false);
  for (const sx of [-1, 1] as const) {
    addBox(0.1, 0.024, 2.95, goldTrimMat, exitX + sx * 1.0, 0.22, 5.92, false);
    for (const sz of [4.65, 5.65, 6.65]) {
      const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.88, 8), goldTrimMat);
      stanchion.position.set(exitX + sx * 1.18, 0.65, sz);
      staticGroup.add(stanchion);
    }
  }

  // Flanking glass-balustrade outdoor airside VIP patio decks
  for (const [px0, px1] of [[-44.5, -34.2], [-30.0, -25.8]] as const) {
    const pw = px1 - px0;
    const pcx = (px0 + px1) * 0.5;
    addBox(pw, 0.04, 2.2, terrazzoMat, pcx, 0.218, 6.3, false);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.92, 0.06), glassMat);
    rail.position.set(pcx, 0.68, 5.22);
    staticGroup.add(rail);
    addBox(pw + 0.04, 0.05, 0.09, aluminumMat, pcx, 1.15, 5.22, false);
    // Small patio planter
    addBox(1.4, 0.42, 0.68, concreteMat, pcx, 0.43, 5.6, false);
    addBox(1.24, 0.06, 0.52, soilMat, pcx, 0.63, 5.6, false);
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), shrubDarkMat);
    sh.position.set(pcx, 0.82, 5.6);
    staticGroup.add(sh);
  }

  // =========================================================================
  // 3. VISIBLE LUXURY VIP LOUNGE INTERIOR (Desks, Club Armchairs, Rug, LEDs)
  // =========================================================================
  addBox(11.6, 0.03, 5.2, rugMat, VIP_X - 1.2, 0.31, VIP_Z + 0.4, false);
  // Warm interior ceiling cove light strips
  for (const lz of [-2.4, 0.0, 2.4]) {
    addBox(VIP_W - 2.4, 0.08, 0.26, warmLedMat, VIP_X, 3.85, VIP_Z + lz, false);
  }
  // Private Concierge / Reception Desk (east side facing front door)
  addBox(3.4, 0.98, 0.9, alabasterMat, VIP_X + 4.8, 0.78, VIP_Z - 1.6, false);
  addBox(3.52, 0.08, 1.02, teakMat, VIP_X + 4.8, 1.3, VIP_Z - 1.6, false);
  addBox(0.52, 0.3, 0.05, monitorMat, VIP_X + 4.8, 1.54, VIP_Z - 1.5, false);

  // 3 Luxury Leather Club Armchair Lounge Clusters + Low Coffee Tables
  for (const lx of [-5.8, -1.6, 2.2]) {
    const cx = VIP_X + lx;
    const cz = VIP_Z + 0.6;
    addBox(1.35, 0.32, 0.72, teakMat, cx, 0.46, cz, false);
    for (const side of [-1, 1] as const) {
      addBox(0.76, 0.42, 0.72, leatherMat, cx + side * 1.12, 0.5, cz, false);
      addBox(0.76, 0.46, 0.16, leatherMat, cx + side * 1.12, 0.84, cz - 0.28, false);
    }
  }
  // 4 Indoor Architectural Planters
  for (const [px, pz] of [[-8.2, -3.6], [-8.2, 3.6], [8.2, -3.6], [8.2, 3.6]] as const) {
    addBox(0.95, 0.52, 0.95, alabasterMat, VIP_X + px, 0.56, VIP_Z + pz, false);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), shrubLightMat);
    bush.position.set(VIP_X + px, 1.12, VIP_Z + pz);
    staticGroup.add(bush);
  }

  // =========================================================================
  // 4. LANDSIDE VIP VALET PORTICO & ANIMATED SLIDING GLASS DOORS (+Z)
  // =========================================================================
  const porticoZ = 20.1;
  addBox(10.6, 0.28, 4.6, alabasterMat, VIP_X, 3.22, porticoZ, true);
  addBox(10.72, 0.08, 4.72, aluminumMat, VIP_X, 3.38, porticoZ, false);
  addBox(10.72, 0.08, 4.72, terracottaMat, VIP_X, 3.06, porticoZ, false);

  // Backlit VIP fascia banner
  addBox(8.2, 0.72, 0.14, darkMetalMat, VIP_X, 3.56, porticoZ + 2.34, false);
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 0.64), signMat);
  signMesh.position.set(VIP_X, 3.56, porticoZ + 2.42);
  staticGroup.add(signMesh);

  // 6 Recessed warm LED soffit downlights under portico
  for (const lz of [19.0, 21.1]) {
    for (const lx of [-3.4, 0.0, 3.4]) {
      const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 10), warmLedMat);
      dl.position.set(VIP_X + lx, 3.05, lz);
      staticGroup.add(dl);
    }
  }
  // 4 Brushed steel support columns + concrete collars + 6 safety bollards
  for (const cx of [-4.5, -1.8, 1.8, 4.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 10), aluminumMat);
    col.position.set(VIP_X + cx, 1.72, porticoZ + 1.85);
    col.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.34, 8), concreteMat);
    collar.position.set(VIP_X + cx, 0.38, porticoZ + 1.85);
    staticGroup.add(col, collar);
  }
  for (const bx of [-4.6, -3.1, -1.6, 1.6, 3.1, 4.6]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.84, 8), aluminumMat);
    b.position.set(VIP_X + bx, 0.62, 18.45);
    staticGroup.add(b);
  }

  // Animated automatic bi-parting sliding glass entrance doors
  addBox(3.4, 0.24, 0.42, darkMetalMat, VIP_X, 2.78, 17.85, false);
  addBox(0.18, 2.6, 0.42, darkMetalMat, VIP_X - 1.62, 1.5, 17.85, false);
  addBox(0.18, 2.6, 0.42, darkMetalMat, VIP_X + 1.62, 1.5, 17.85, false);
  const makeDoorLeaf = (ox: number) => {
    const leaf = new THREE.Group();
    leaf.userData['dynamic'] = true;
    leaf.position.set(VIP_X + ox, 1.44, 17.92);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.34, 0.05), glassMat);
    const railT = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.07), aluminumMat);
    railT.position.y = 1.18;
    const railB = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.07), aluminumMat);
    railB.position.y = -1.16;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 0.06), aluminumMat);
    bar.position.set(0, -0.34, 0.06);
    leaf.add(pane, railT, railB, bar);
    optimizeStaticGroup(leaf);
    group.add(leaf);
    return leaf;
  };
  const leftDoor = makeDoorLeaf(-0.62);
  const rightDoor = makeDoorLeaf(0.62);

  // Flanking landside concrete planters with shrubs
  for (const side of [-1, 1] as const) {
    const px = VIP_X + side * 7.6;
    addBox(3.4, 0.46, 1.1, concreteMat, px, 0.44, 18.65, false);
    addBox(3.16, 0.06, 0.88, soilMat, px, 0.66, 18.65, false);
    for (let s = -1; s <= 1; s++) {
      const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), s === 0 ? shrubLightMat : shrubDarkMat);
      sh.position.set(px + s * 0.9, 0.86, 18.65);
      staticGroup.add(sh);
    }
  }

  // =========================================================================
  // 5. VIP TWO-LANE ACCESS SLIP-ROAD (8m W) + 4.5m QUARTER-CIRCLE FILLETS
  //    MARKINGS, RAISED CONCRETE CURBS & ZEBRA CROSSWALK
  // =========================================================================
  const roadHalfW = 4.0;
  const roadY = 0.216;
  const filletR = 4.5;

  // Curved drop-off lane beneath portico + straight 8.0m connecting slip-road down to Z = 29.0
  const dropOffBay = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 4.2), asphaltMat);
  dropOffBay.rotation.x = -Math.PI / 2;
  dropOffBay.position.set(VIP_X, roadY, 21.1);
  dropOffBay.receiveShadow = true;
  staticGroup.add(dropOffBay);

  const slipRoad = new THREE.Mesh(new THREE.PlaneGeometry(roadHalfW * 2, 7.6), asphaltMat);
  slipRoad.rotation.x = -Math.PI / 2;
  slipRoad.position.set(VIP_X, roadY, 25.2);
  slipRoad.receiveShadow = true;
  staticGroup.add(slipRoad);

  // Quarter-circle curved asphalt corner fillets (radius = 4.5m) meeting bottom lot edge (Z = 29.0)
  for (const side of [-1, 1] as const) {
    const cornerX = VIP_X + side * roadHalfW;
    const filletMesh = new THREE.Mesh(
      buildQuarterFilletGeometry(cornerX, 29.0, side, filletR, roadY, 12),
      asphaltMat,
    );
    filletMesh.receiveShadow = true;
    staticGroup.add(filletMesh);
  }

  // Raised concrete curbs along straight slip-road sides + curved 4.5m fillet arcs
  for (const side of [-1, 1] as const) {
    const edgeX = VIP_X + side * (roadHalfW + 0.14);
    addBox(0.28, 0.12, 2.2, concreteMat, edgeX, 0.27, 23.4, false);
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const t0 = (i / segs) * (Math.PI * 0.5);
      const t1 = ((i + 1) / segs) * (Math.PI * 0.5);
      const x0 = VIP_X + side * (roadHalfW + 0.14 + filletR * (1 - Math.cos(t0)));
      const z0 = 29.0 - filletR + filletR * Math.sin(t0);
      const x1 = VIP_X + side * (roadHalfW + 0.14 + filletR * (1 - Math.cos(t1)));
      const z1 = 29.0 - filletR + filletR * Math.sin(t1);
      const len = Math.hypot(x1 - x0, z1 - z0) + 0.04;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.26), concreteMat);
      curb.position.set((x0 + x1) * 0.5, 0.27, (z0 + z1) * 0.5);
      curb.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      staticGroup.add(curb);
    }
  }

  // Crisp solid white road edge lines (#f8fafc) & dashed yellow centerline (#eab308)
  for (const side of [-1, 1] as const) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 7.2), whitePaintMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(VIP_X + side * (roadHalfW - 0.34), roadY + 0.008, 25.4);
    staticGroup.add(line);
  }
  for (let dz = 22.8; dz <= 28.4; dz += 1.6) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.9), yellowPaintMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(VIP_X, roadY + 0.008, dz);
    staticGroup.add(dash);
  }

  // White zebra pedestrian crosswalk where concrete plaza walkway crosses the VIP driveway
  for (let s = -3; s <= 3; s++) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.55), whitePaintMat);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(VIP_X + s * 0.96, roadY + 0.01, 24.4);
    staticGroup.add(bar);
  }

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  return {
    group,
    setEveningMode(isEve: boolean) {
      warmLedMat.emissiveIntensity = isEve ? 1.7 : 1.0;
      signMat.emissiveIntensity = isEve ? 1.45 : 0.78;
    },
    update(_dt: number, elapsed: number) {
      // Gentle automatic sliding VIP doors (zero allocations)
      const raw = Math.max(0, Math.sin(elapsed * 0.45 + 0.8) - 0.4) / 0.6;
      const smooth = raw * raw * (3 - 2 * raw);
      const slide = smooth * 0.52;
      leftDoor.position.x = VIP_X - 0.62 - slide;
      rightDoor.position.x = VIP_X + 0.62 + slide;
    },
  };
}
