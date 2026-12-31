import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import { buildSeatedBoothOfficer } from '../characters/TacticalGuardFactory';

export interface ArffSecurityInstance {
  group: THREE.Group;
  setEveningMode(isEve: boolean): void;
  update(dt: number, elapsed: number): void;
}

// ---------------------------------------------------------------------------
// Module-Level Cached Procedural PBR Textures (zero per-instance leaks)
// ---------------------------------------------------------------------------
let cachedConcColor: THREE.CanvasTexture | null = null;
let cachedConcBump: THREE.CanvasTexture | null = null;
let cachedRoofColor: THREE.CanvasTexture | null = null;
let cachedRoofBump: THREE.CanvasTexture | null = null;
let cachedChainLinkTex: THREE.CanvasTexture | null = null;
let cachedPavementTex: THREE.CanvasTexture | null = null;
let cachedArffSignTex: THREE.CanvasTexture | null = null;
let cachedAsfSignTex: THREE.CanvasTexture | null = null;
let cachedSecMonitorTex: THREE.CanvasTexture | null = null;
let cachedBoomStripeTex: THREE.CanvasTexture | null = null;
let cachedRollerShutterTex: THREE.CanvasTexture | null = null;
let cachedAsfDoorDecalTex: THREE.CanvasTexture | null = null;
let cachedContactShadowTex: THREE.CanvasTexture | null = null;

const PAV_X0 = 50.0;
const PAV_W = 38.0; // X ∈ [50.0, 88.0]
const PAV_Z0 = -16.2;
const PAV_D = 45.2; // Z ∈ [-16.2, +29.0]

// Shared ARFF roof arch bounds (gable walls sample this exact curve)
const ARFF_ROOF_X0 = 51.4;
const ARFF_ROOF_X1 = 73.6;
const ARFF_ROOF_Z0 = 1.1;
const ARFF_ROOF_Z1 = 12.1;
const ARFF_ROOF_BASE_Y = 5.55;
const ARFF_ROOF_ARCH_H = 1.35;

function sampleArffRoofY(x: number): number {
  const u = (x - ARFF_ROOF_X0) / (ARFF_ROOF_X1 - ARFF_ROOF_X0);
  return ARFF_ROOF_BASE_Y + Math.cos((u * 2 - 1) * Math.PI * 0.5) * ARFF_ROOF_ARCH_H;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function getArffConcreteTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedConcColor && cachedConcBump) return [cachedConcColor, cachedConcBump];
  const [cc, cctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#d8dee4';
  cctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 256, 256);

  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 2; col++) {
      const sh = (r + col) % 2 === 0 ? 4 : -4;
      cctx.fillStyle = `rgb(${216 + sh},${222 + sh},${228 + sh})`;
      cctx.fillRect(col * 128 + 2, r * 64 + 2, 124, 60);
    }
  }
  for (let i = 0; i < 1800; i++) {
    const px = (i * 97) % 256;
    const py = (i * 53) % 256;
    cctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(55,65,75,0.05)';
    cctx.fillRect(px, py, 2, 2);
  }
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

  cachedConcColor = new THREE.CanvasTexture(cc);
  cachedConcColor.colorSpace = THREE.SRGBColorSpace;
  cachedConcColor.wrapS = THREE.RepeatWrapping;
  cachedConcColor.wrapT = THREE.RepeatWrapping;
  cachedConcColor.anisotropy = 4;
  cachedConcBump = new THREE.CanvasTexture(bc);
  cachedConcBump.wrapS = THREE.RepeatWrapping;
  cachedConcBump.wrapT = THREE.RepeatWrapping;
  return [cachedConcColor, cachedConcBump];
}

function getArffRoofTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedRoofColor && cachedRoofBump) return [cachedRoofColor, cachedRoofBump];
  const [cc, cctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#5c728a';
  cctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    cctx.fillStyle = (x / 32) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    cctx.fillRect(x, 0, 32, 256);
    cctx.fillStyle = '#3d4f62';
    cctx.fillRect(x, 0, 2, 256);
    cctx.fillStyle = '#89a0b8';
    cctx.fillRect(x + 2, 0, 2, 256);
    bctx.fillStyle = '#303030';
    bctx.fillRect(x, 0, 2, 256);
    bctx.fillStyle = '#dcdcdc';
    bctx.fillRect(x + 2, 0, 2, 256);
  }
  cachedRoofColor = new THREE.CanvasTexture(cc);
  cachedRoofColor.colorSpace = THREE.SRGBColorSpace;
  cachedRoofColor.wrapS = THREE.RepeatWrapping;
  cachedRoofColor.wrapT = THREE.RepeatWrapping;
  cachedRoofColor.anisotropy = 4;
  cachedRoofBump = new THREE.CanvasTexture(bc);
  cachedRoofBump.wrapS = THREE.RepeatWrapping;
  cachedRoofBump.wrapT = THREE.RepeatWrapping;
  return [cachedRoofColor, cachedRoofBump];
}

function getChainLinkTexture(): THREE.CanvasTexture {
  if (cachedChainLinkTex) return cachedChainLinkTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(175,186,198,0.88)';
  ctx.lineWidth = 3;
  for (let i = -128; i <= 256; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + 128, 0); ctx.lineTo(i, 128); ctx.stroke();
  }
  cachedChainLinkTex = new THREE.CanvasTexture(c);
  cachedChainLinkTex.colorSpace = THREE.SRGBColorSpace;
  cachedChainLinkTex.wrapS = THREE.RepeatWrapping;
  cachedChainLinkTex.wrapT = THREE.RepeatWrapping;
  cachedChainLinkTex.repeat.set(8, 2);
  cachedChainLinkTex.anisotropy = 4;
  return cachedChainLinkTex;
}

/**
 * Single baked 1024×1024 painter's-order compound pavement texture covering `X ∈ [50, 88], Z ∈ [-16.2, 29]`:
 * - Weathered slate asphalt (`#454c56`) matching Urbania's main road (`0x4a5058`)
 * - Crisp concrete curb rims along grass islands
 * - Cleanly broken dashed yellow centerline (ZERO overlap over `FIRE LANE — KEEP CLEAR`!)
 * - Directional arrows, checkpoint stop bar, bright ASF parking stalls & hatched no-parking box
 */
function getCompoundPavementTexture(): THREE.CanvasTexture {
  if (cachedPavementTex) return cachedPavementTex;
  const S = 1024;
  const [c, ctx] = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);

  const pxX = S / PAV_W;
  const pxZ = S / PAV_D;
  const wx = (x: number) => (x - PAV_X0) * pxX;
  const wz = (z: number) => (z - PAV_Z0) * pxZ;
  const rect = (x0: number, z0: number, x1: number, z1: number) =>
    ctx.fillRect(wx(x0), wz(z0), (x1 - x0) * pxX, (z1 - z0) * pxZ);

  const fillQuarterFillet = (cx: number, ez: number, dirX: -1 | 1, r: number) => {
    ctx.beginPath();
    ctx.moveTo(wx(cx), wz(ez));
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * Math.PI * 0.5;
      ctx.lineTo(wx(cx + dirX * r * (1 - Math.cos(t))), wz(ez - r + r * Math.sin(t)));
    }
    ctx.closePath();
    ctx.fill();
  };

  // Pale concrete curb border pass slightly wider than asphalt footprint
  ctx.fillStyle = '#d1ccc2';
  rect(54.75, -16.2, 62.25, 4.0);
  rect(51.75, 10.75, 74.25, 24.75);
  rect(56.75, 23.75, 65.75, 29.0);
  fillQuarterFillet(56.75, 29.0, -1, 4.0);
  fillQuarterFillet(65.75, 29.0, 1, 4.0);
  rect(73.25, 19.55, 86.85, 24.75);
  rect(75.45, 23.75, 82.95, 29.0);
  fillQuarterFillet(75.45, 29.0, -1, 3.2);
  fillQuarterFillet(82.95, 29.0, 1, 3.2);
  rect(79.95, 4.25, 86.85, 21.25);

  // Weathered medium slate-grey asphalt base matching Urbania's main road
  ctx.fillStyle = '#454c56';
  // 1. Airside emergency road straight north to Taxiway Alpha (Z = -16.2..+4.0)
  rect(55.0, -16.2, 62.0, 4.0);
  // 2. ARFF turnout apron & 8.5m south exit driveway with 3.8m fillets
  rect(52.0, 11.0, 74.0, 24.5);
  rect(57.0, 24.0, 65.5, 29.0);
  fillQuarterFillet(57.0, 29.0, -1, 3.8);
  fillQuarterFillet(65.5, 29.0, 1, 3.8);
  // 3. ASF service road & patrol parking lot + 7.0m entrance with 3.0m fillets
  rect(73.5, 19.8, 86.6, 24.5);
  rect(75.7, 24.0, 82.7, 29.0);
  fillQuarterFillet(75.7, 29.0, -1, 3.0);
  fillQuarterFillet(82.7, 29.0, 1, 3.0);
  rect(80.2, 4.5, 86.6, 21.0);

  // Subtle asphalt mineral grain speckle (only on paved pixels)
  for (let i = 0; i < 3600; i++) {
    const gx = (i * 173) % S;
    const gy = (i * 97) % S;
    const worldX = PAV_X0 + gx / pxX;
    const worldZ = PAV_Z0 + gy / pxZ;
    if (
      (worldX >= 55 && worldX <= 62 && worldZ <= 4) ||
      (worldX >= 52 && worldX <= 74 && worldZ >= 11 && worldZ <= 24.5) ||
      (worldX >= 75 && worldX <= 86.6 && worldZ >= 4.5 && worldZ <= 29)
    ) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(20,24,32,0.06)';
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // Faint curved rubber tire wear streaks exiting the fire bays
  ctx.strokeStyle = 'rgba(30,34,42,0.22)';
  ctx.lineWidth = 10;
  for (const bx of [59.2, 64.8]) {
    ctx.beginPath();
    ctx.moveTo(wx(bx - 0.9), wz(14.8));
    ctx.quadraticCurveTo(wx(bx - 0.4), wz(21.0), wx(60.4), wz(28.5));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx(bx + 0.9), wz(14.8));
    ctx.quadraticCurveTo(wx(bx + 0.4), wz(21.0), wx(62.2), wz(28.5));
    ctx.stroke();
  }

  // Concrete apron pad directly in front of the 3 ARFF garage bays
  ctx.fillStyle = '#cfcac0';
  rect(52.5, 11.0, 72.5, 15.0);
  // Subtle expansion joints on bay apron pad
  ctx.strokeStyle = 'rgba(110,106,98,0.38)';
  ctx.lineWidth = 1.5;
  for (const jx of [59.35, 65.65]) {
    ctx.beginPath(); ctx.moveTo(wx(jx), wz(11.0)); ctx.lineTo(wx(jx), wz(15.0)); ctx.stroke();
  }

  // Yellow shoulder lines & dashed centerlines on airside emergency road
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  for (const sx of [55.35, 61.65]) {
    ctx.beginPath(); ctx.moveTo(wx(sx), wz(-16.2)); ctx.lineTo(wx(sx), wz(2.4)); ctx.stroke();
  }
  ctx.setLineDash([16, 12]);
  ctx.beginPath(); ctx.moveTo(wx(58.5), wz(-15.5)); ctx.lineTo(wx(58.5), wz(2.2)); ctx.stroke();
  // South ARFF turnout dashed yellow centerline — cleanly BROKEN around FIRE LANE box!
  ctx.beginPath(); ctx.moveTo(wx(61.25), wz(15.2)); ctx.lineTo(wx(61.25), wz(19.5)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx(61.25), wz(23.5)); ctx.lineTo(wx(61.25), wz(28.6)); ctx.stroke();
  ctx.setLineDash([]);

  // Bold red/yellow FIRE LANE - KEEP CLEAR marking on turnout apron (Z ∈ [20.2, 22.8])
  ctx.fillStyle = '#b91c1c';
  rect(54.2, 20.2, 68.4, 22.8);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(wx(54.2), wz(20.2), 14.2 * pxX, 2.6 * pxZ);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 21px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FIRE LANE  —  KEEP CLEAR', wx(61.3), wz(21.5));

  // Checkpoint white stop bar & directional arrows at guard booth lane
  ctx.fillStyle = '#e5e7eb';
  rect(76.2, 23.75, 82.2, 24.15);
  const drawArrow = (ax: number, az: number, dirY: -1 | 1) => {
    ctx.beginPath();
    ctx.moveTo(wx(ax), wz(az + dirY * 0.9));
    ctx.lineTo(wx(ax - 0.52), wz(az - dirY * 0.1));
    ctx.lineTo(wx(ax - 0.2), wz(az - dirY * 0.1));
    ctx.lineTo(wx(ax - 0.2), wz(az - dirY * 0.9));
    ctx.lineTo(wx(ax + 0.2), wz(az - dirY * 0.9));
    ctx.lineTo(wx(ax + 0.2), wz(az - dirY * 0.1));
    ctx.lineTo(wx(ax + 0.52), wz(az - dirY * 0.1));
    ctx.closePath();
    ctx.fill();
  };
  drawArrow(77.7, 26.2, -1); // inbound
  drawArrow(80.9, 26.2, 1);  // outbound

  // Crisp bright white parking stall lines & hatched no-parking zone for ASF patrol lot
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 3.5;
  for (const sz of [10.8, 15.8, 20.8]) {
    ctx.beginPath(); ctx.moveTo(wx(80.6), wz(sz)); ctx.lineTo(wx(86.2), wz(sz)); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(wx(86.2), wz(5.5)); ctx.lineTo(wx(86.2), wz(20.8)); ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx(80.8), wz(5.8), 5.2 * pxX, 4.4 * pxZ);
  ctx.clip();
  ctx.strokeStyle = 'rgba(229,231,235,0.82)';
  ctx.lineWidth = 2.5;
  for (let i = -80; i < 200; i += 14) {
    ctx.beginPath();
    ctx.moveTo(wx(80.8) + i, wz(5.8));
    ctx.lineTo(wx(80.8) + i + 60, wz(10.2));
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeRect(wx(80.8), wz(5.8), 5.2 * pxX, 4.4 * pxZ);

  cachedPavementTex = new THREE.CanvasTexture(c);
  cachedPavementTex.colorSpace = THREE.SRGBColorSpace;
  cachedPavementTex.anisotropy = 4;
  return cachedPavementTex;
}

function getArffSignTexture(): THREE.CanvasTexture {
  if (cachedArffSignTex) return cachedArffSignTex;
  const [c, ctx] = makeCanvas(512, 64);
  ctx.fillStyle = '#181e28';
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 54, 512, 10);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 50, 512, 4);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 23px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARFF STATION 01  •  FIRE & RESCUE', 256, 26);
  cachedArffSignTex = new THREE.CanvasTexture(c);
  cachedArffSignTex.colorSpace = THREE.SRGBColorSpace;
  return cachedArffSignTex;
}

function getAsfCommandSignTexture(): THREE.CanvasTexture {
  if (cachedAsfSignTex) return cachedAsfSignTex;
  const [c, ctx] = makeCanvas(256, 48);
  ctx.fillStyle = '#181e28';
  ctx.fillRect(0, 0, 256, 48);
  ctx.fillStyle = '#b84a27';
  ctx.fillRect(0, 40, 256, 8);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ASF COMMAND  •  SECURITY', 128, 21);
  cachedAsfSignTex = new THREE.CanvasTexture(c);
  cachedAsfSignTex.colorSpace = THREE.SRGBColorSpace;
  return cachedAsfSignTex;
}

function getRollerShutterTexture(): THREE.CanvasTexture {
  if (cachedRollerShutterTex) return cachedRollerShutterTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, y, 128, 3);
    ctx.fillStyle = '#8b97a8';
    ctx.fillRect(0, y + 6, 128, 2);
  }
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.fillStyle = '#334155';
  ctx.fillRect(44, 108, 40, 8);
  cachedRollerShutterTex = new THREE.CanvasTexture(c);
  cachedRollerShutterTex.colorSpace = THREE.SRGBColorSpace;
  return cachedRollerShutterTex;
}

function getAsfDoorDecalTexture(): THREE.CanvasTexture {
  if (cachedAsfDoorDecalTex) return cachedAsfDoorDecalTex;
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 5);
  ctx.fillRect(0, 59, 256, 5);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ASF  •  AIRPORT SECURITY', 128, 33);
  cachedAsfDoorDecalTex = new THREE.CanvasTexture(c);
  cachedAsfDoorDecalTex.colorSpace = THREE.SRGBColorSpace;
  return cachedAsfDoorDecalTex;
}

function getVehicleContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(15,18,24,0.48)');
  g.addColorStop(0.55, 'rgba(15,18,24,0.28)');
  g.addColorStop(1.0, 'rgba(15,18,24,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  cachedContactShadowTex = new THREE.CanvasTexture(c);
  return cachedContactShadowTex;
}

function getSecurityMonitorTexture(): THREE.CanvasTexture {
  if (cachedSecMonitorTex) return cachedSecMonitorTex;
  const [c, ctx] = makeCanvas(128, 64);
  ctx.fillStyle = '#071828';
  ctx.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 4; i++) {
    const x = 4 + (i % 2) * 62;
    const y = 4 + Math.floor(i / 2) * 29;
    ctx.fillStyle = i === 0 ? '#0d3652' : '#102a42';
    ctx.fillRect(x, y, 58, 25);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 58, 25);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + 6, y + 6, 6, 4);
  }
  cachedSecMonitorTex = new THREE.CanvasTexture(c);
  cachedSecMonitorTex.colorSpace = THREE.SRGBColorSpace;
  return cachedSecMonitorTex;
}

function getRedWhiteStripeTexture(): THREE.CanvasTexture {
  if (cachedBoomStripeTex) return cachedBoomStripeTex;
  const [c, ctx] = makeCanvas(128, 32);
  for (let x = 0; x < 128; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? '#dc2626' : '#f8fafc';
    ctx.fillRect(x, 0, 16, 32);
  }
  cachedBoomStripeTex = new THREE.CanvasTexture(c);
  cachedBoomStripeTex.colorSpace = THREE.SRGBColorSpace;
  return cachedBoomStripeTex;
}

/** Curved standing-seam metallic roof matching the main terminal & VIP FBO silhouette. */
function buildArffCurvedRoofGeometry(x0: number, x1: number, z0: number, z1: number, baseY: number, archH: number): THREE.BufferGeometry {
  const segX = 24;
  const segZ = 5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = segX + 1;
  const rows = segZ + 1;
  const thick = 0.28;

  for (let layer = 0; layer < 2; layer++) {
    const dy = layer === 0 ? 0 : thick;
    for (let r = 0; r < rows; r++) {
      const v = r / segZ;
      const z = THREE.MathUtils.lerp(z1, z0, v);
      for (let c = 0; c < cols; c++) {
        const u = c / segX;
        const x = THREE.MathUtils.lerp(x0, x1, u);
        const arch = Math.cos((u * 2 - 1) * Math.PI * 0.5) * archH;
        positions.push(x, baseY + arch + dy, z);
        uvs.push(u * 6, v * 2);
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
      indices.push(topOff + a, topOff + b, topOff + d, topOff + b, topOff + e, topOff + d);
      indices.push(a, d, b, b, d, e);
    }
  }
  for (let c = 0; c < segX; c++) {
    const f0 = c, f1 = c + 1;
    indices.push(f0, f1, topOff + f0, f1, topOff + f1, topOff + f0);
    const rr0 = segZ * cols + c, rr1 = rr0 + 1;
    indices.push(rr0, topOff + rr0, rr1, rr1, topOff + rr0, topOff + rr1);
  }
  for (let r = 0; r < segZ; r++) {
    const l0 = r * cols, l1 = (r + 1) * cols;
    indices.push(l0, l1, topOff + l0, l1, topOff + l1, topOff + l0);
    const rt0 = r * cols + segX, rt1 = (r + 1) * cols + segX;
    indices.push(rt0, topOff + rt0, rt1, rt1, topOff + rt0, topOff + rt1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Sealed arched-top concrete body matching the exact underside curve of the barrel roof. */
function buildSealedArffWallGeometry(x0: number, x1: number, z0: number, z1: number, yBottom: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(x0, yBottom);
  shape.lineTo(x1, yBottom);
  const segs = 24;
  for (let i = segs; i >= 0; i--) {
    const x = THREE.MathUtils.lerp(x0, x1, i / segs);
    const y = sampleArffRoofY(x) + 0.06; // tuck 6cm snugly into the 0.28m thick roof slab
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false });
  geo.translate(0, 0, z0);
  // Scale world-space UVs so precast concrete seams tile naturally without stretching
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 0.22, uv.getY(i) * 0.22);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Curved fascia trim strip following the front/rear roof arch edge. */
function buildCurvedFasciaGeometry(x0: number, x1: number, z: number, thickZ: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const segs = 24;
  for (let i = 0; i <= segs; i++) {
    const x = THREE.MathUtils.lerp(x0, x1, i / segs);
    const y = sampleArffRoofY(x) + 0.3;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const x = THREE.MathUtils.lerp(x0, x1, i / segs);
    const y = sampleArffRoofY(x) - 0.02;
    shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickZ, bevelEnabled: false });
  geo.translate(0, 0, z - thickZ * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** Extrude a side-profile silhouette (`u = worldZ`, `v = worldY`) symmetrically across `worldX`. */
function buildSideProfileGeo(
  pts: Array<[number, number]>,
  width: number,
  bevelThickness = 0.06,
  bevelSize = 0.05,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  pts.forEach(([z, y], idx) => {
    if (idx === 0) s.moveTo(z, y);
    else s.lineTo(z, y);
  });
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: bevelThickness > 0,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
  });
  // Rotate so shape X -> +worldZ, shape Y -> +worldY, extrude depth -> centered worldX
  geo.rotateY(-Math.PI / 2);
  geo.translate(width * 0.5, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Helper to orient a structural mullion/strut cylinder between two 3D points. */
function makeStrut(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

/**
 * Builds the modern Airport Rescue & Fire Fighting (ARFF) Station and Airport Security Force (ASF)
 * Command Post on the open green grass zone east of the main terminal and Stand S2
 * (`X ∈ [50.0, 88.0], Z ∈ [-16.2, +29.0]`) — locked 60 FPS, zero PointLights, zero transmission!
 */
export function createAirportArffSecurity(): ArffSecurityInstance {
  const group = new THREE.Group();
  group.name = 'AirportArffSecurityCompound';
  const staticGroup = new THREE.Group();

  const [concColor, concBump] = getArffConcreteTextures();
  const [roofColor, roofBump] = getArffRoofTextures();
  const chainLinkTex = getChainLinkTexture();
  const pavementTex = getCompoundPavementTexture();
  const signTex = getArffSignTexture();
  const asfSignTex = getAsfCommandSignTexture();
  const secMonTex = getSecurityMonitorTexture();
  const boomTex = getRedWhiteStripeTexture();
  const rollerTex = getRollerShutterTexture();
  const asfDecalTex = getAsfDoorDecalTexture();
  const contactShadowTex = getVehicleContactShadowTexture();

  // Shared PBR Materials (ZERO `transmission`!)
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee4, map: concColor, bumpMap: concBump, bumpScale: 0.022, roughness: 0.76, metalness: 0.04,
  });
  const concreteTrimMat = new THREE.MeshStandardMaterial({ color: 0xc2c8d0, roughness: 0.74, metalness: 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: roofColor, bumpMap: roofBump, bumpScale: 0.022, metalness: 0.65, roughness: 0.32, envMapIntensity: 1.4,
  });
  const flatRoofMat = new THREE.MeshStandardMaterial({ color: 0x565f6a, roughness: 0.78, metalness: 0.12 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb84a27, roughness: 0.45, metalness: 0.18 });
  const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xc8d1db, metalness: 0.80, roughness: 0.26 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x242b35, metalness: 0.62, roughness: 0.36 });
  const redBayDoorMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.24, metalness: 0.26, envMapIntensity: 1.25 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x16324f, metalness: 0.25, roughness: 0.08, transparent: true, opacity: 0.60, envMapIntensity: 1.55, depthWrite: false,
  });
  const officeBackdropMat = new THREE.MeshStandardMaterial({ color: 0x242d38, roughness: 0.85, metalness: 0.05 });
  const warmLedMat = new THREE.MeshBasicMaterial({ color: 0xfff1d6, toneMapped: false });
  const yellowSafetyMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.14 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.36, metalness: 0.10 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.40, metalness: 0.16 });
  const limeStripeMat = new THREE.MeshStandardMaterial({ color: 0xd9f99d, roughness: 0.38, metalness: 0.08 });
  const rollerShutterMat = new THREE.MeshStandardMaterial({ map: rollerTex, roughness: 0.36, metalness: 0.58 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.88, metalness: 0.04 });
  const wheelWellMat = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.92, metalness: 0.02 });
  const boomMat = new THREE.MeshStandardMaterial({ map: boomTex, roughness: 0.48, metalness: 0.10 });
  const chainLinkMat = new THREE.MeshStandardMaterial({
    map: chainLinkTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.45,
  });
  const pavementMat = new THREE.MeshLambertMaterial({
    map: pavementTex, transparent: true, alphaTest: 0.08, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex, emissiveMap: signTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.72, roughness: 0.32,
  });
  const asfSignMat = new THREE.MeshStandardMaterial({
    map: asfSignTex, emissiveMap: asfSignTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.72, roughness: 0.32,
  });
  const asfDecalMat = new THREE.MeshStandardMaterial({
    map: asfDecalTex, roughness: 0.32, metalness: 0.14, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const monitorMat = new THREE.MeshStandardMaterial({
    map: secMonTex, emissiveMap: secMonTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.05, roughness: 0.28,
  });

  // Hero vehicle glossy clearcoat materials (NO `transmission`!)
  const fireRedHeroMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626, roughness: 0.22, metalness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.14,
  });
  const suvWhiteHeroMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9, roughness: 0.24, metalness: 0.10, clearcoat: 1.0, clearcoatRoughness: 0.14,
  });
  const vehicleGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x111e2e, roughness: 0.06, metalness: 0.32, clearcoat: 1.0, clearcoatRoughness: 0.08,
  });

  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff8e7, toneMapped: false });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444, toneMapped: false });
  const fireRedFlashMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b, toneMapped: false });
  const fireAmberFlashMat = new THREE.MeshBasicMaterial({ color: 0xffb703, toneMapped: false });
  const asfBlueFlashMat = new THREE.MeshBasicMaterial({ color: 0x2563eb, toneMapped: false });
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

  // =========================================================================
  // 1. SINGLE BAKED COMPOUND PAVEMENT (Weathered slate asphalt + clean lines)
  // =========================================================================
  const pavMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAV_W, PAV_D), pavementMat);
  pavMesh.rotation.x = -Math.PI / 2;
  pavMesh.position.set(PAV_X0 + PAV_W * 0.5, 0.214, PAV_Z0 + PAV_D * 0.5);
  pavMesh.castShadow = false;
  pavMesh.receiveShadow = true;
  pavMesh.userData['dynamic'] = true;
  group.add(pavMesh);

  // =========================================================================
  // 2. ARFF FIRE STATION — SEALED BARREL-VAULTED ROOF & 3 APPARATUS BAYS
  // =========================================================================
  // Sealed arched-top precast concrete shell meeting underside of curved roof flush!
  const sealedShell = new THREE.Mesh(buildSealedArffWallGeometry(52.5, 72.5, 2.0, 11.2, 0.20), concreteMat);
  sealedShell.castShadow = true;
  sealedShell.receiveShadow = true;
  staticGroup.add(sealedShell);
  addBox(20.4, 0.36, 9.6, concreteTrimMat, 62.5, 0.38, 6.6, false);

  // Sweeping curved standing-seam blue-grey metallic roof + curved dark fascia trims
  const arffRoof = new THREE.Mesh(
    buildArffCurvedRoofGeometry(ARFF_ROOF_X0, ARFF_ROOF_X1, ARFF_ROOF_Z0, ARFF_ROOF_Z1, ARFF_ROOF_BASE_Y, ARFF_ROOF_ARCH_H),
    roofMat,
  );
  arffRoof.castShadow = true;
  arffRoof.receiveShadow = true;
  staticGroup.add(arffRoof);
  staticGroup.add(new THREE.Mesh(buildCurvedFasciaGeometry(ARFF_ROOF_X0, ARFF_ROOF_X1, ARFF_ROOF_Z1, 0.14), darkMetalMat));
  staticGroup.add(new THREE.Mesh(buildCurvedFasciaGeometry(ARFF_ROOF_X0, ARFF_ROOF_X1, ARFF_ROOF_Z0, 0.14), darkMetalMat));

  // Structural vertical concrete pilasters between apparatus bay doors (front & rear)
  for (const px of [52.8, 59.35, 65.65, 72.2]) {
    addBox(0.55, 5.2, 0.24, concreteTrimMat, px, 2.8, 11.22, false);
    addBox(0.55, 5.2, 0.24, concreteTrimMat, px, 2.8, 1.98, false);
  }

  // 3 Wide Drive-Through Red-Framed Glazed Fire Engine Bay Doors (Front +Z and Airside -Z)
  for (const bx of [56.2, 62.5, 68.8]) {
    for (const zFace of [11.24, 1.96]) {
      addBox(4.7, 3.82, 0.14, redBayDoorMat, bx, 2.12, zFace, false);
      for (const gy of [1.25, 2.15, 3.05]) {
        addBox(4.2, 0.62, 0.18, glassMat, bx, gy, zFace, false);
      }
      for (const mx of [-1.4, 0, 1.4]) {
        addBox(0.12, 3.55, 0.20, redBayDoorMat, bx + mx, 2.12, zFace, false);
      }
    }
  }

  // 6 Yellow-and-Black Steel Apparatus Bay Safety Bollards grounded at Y = 0.214
  for (const bollX of [53.6, 58.8, 59.9, 65.1, 66.2, 71.4]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 8), yellowSafetyMat);
    base.position.set(bollX, 0.214 + 0.46, 11.65);
    base.castShadow = true;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.12, 8), darkMetalMat);
    band.position.set(bollX, 0.214 + 0.72, 11.65);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.06, 8), darkMetalMat);
    cap.position.set(bollX, 0.214 + 0.94, 11.65);
    staticGroup.add(base, band, cap);
  }

  // Elevated watch-room clerestory windows framed with vertical aluminum mullions
  for (const zFace of [11.24, 1.96]) {
    addBox(18.6, 0.92, 0.14, darkMetalMat, 62.5, 4.72, zFace, false);
    addBox(18.2, 0.72, 0.18, glassMat, 62.5, 4.72, zFace, false);
    for (let mx = 53.6; mx <= 71.4; mx += 2.2) {
      addBox(0.08, 0.86, 0.22, aluminumMat, mx, 4.72, zFace, false);
    }
  }
  // Terracotta sunshade louver fins over south bay header + backlit ARFF station banner
  for (const ly of [4.16, 4.36]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.06, 0.42), terracottaMat);
    blade.position.set(62.5, ly, 11.45);
    blade.rotation.x = 0.26;
    staticGroup.add(blade);
  }
  addBox(9.4, 0.94, 0.16, darkMetalMat, 62.5, 5.65, 11.35, false);
  const arffSign = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 0.82), signMat);
  arffSign.position.set(62.5, 5.65, 11.44);
  staticGroup.add(arffSign);
  // Twin recessed warm LED floodlight pods flanking the ARFF banner
  for (const fx of [56.8, 68.2]) {
    addBox(0.45, 0.14, 0.22, darkMetalMat, fx, 5.65, 11.35, false);
    addBox(0.36, 0.08, 0.06, warmLedMat, fx, 5.62, 11.47, false);
  }

  // =========================================================================
  // 3. TWO SCULPTED 6×6 AIRPORT CRASH TENDER FIRE TRUCKS (Shared geos/mats)
  // =========================================================================
  const ctBodyGeo = buildSideProfileGeo([
    [-3.15, 0.62],
    [1.82, 0.62],
    [1.82, 0.56],
    [3.38, 0.56], // heavy rescue front bumper lip
    [3.42, 0.98],
    [3.30, 1.38], // sloped nose
    [2.78, 2.08], // panoramic forward-sloped windshield rake (~28 deg)
    [1.55, 2.16],
    [1.50, 2.08],
    [-3.08, 2.08],
    [-3.15, 1.98],
  ], 2.08, 0.06, 0.05);

  const ctTireGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 16);
  ctTireGeo.rotateZ(Math.PI / 2);
  const ctRimGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.36, 12);
  ctRimGeo.rotateZ(Math.PI / 2);
  const ctHubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.38, 8);
  ctHubGeo.rotateZ(Math.PI / 2);
  const ctShadowGeo = new THREE.PlaneGeometry(3.2, 7.6);
  ctShadowGeo.rotateX(-Math.PI / 2);

  const buildCrashTender = (tx: number, tz: number) => {
    const g = new THREE.Group();
    g.position.set(tx, 0.214, tz);

    const addPart = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };

    // Soft contact shadow directly under wheels
    const sh = new THREE.Mesh(ctShadowGeo, contactShadowMat);
    sh.position.set(0, 0.006, 0.1);
    g.add(sh);

    // Sculpted aerodynamic fire-red body
    const body = new THREE.Mesh(ctBodyGeo, fireRedHeroMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Dark recessed interior cab silhouette + forward-sloped panoramic windshield + wipers
    addPart(1.88, 0.54, 0.62, wheelWellMat, 0, 1.56, 2.52, false);
    addPart(0.50, 0.44, 0.14, darkMetalMat, -0.48, 1.52, 2.40, false); // driver seat back
    addPart(0.50, 0.44, 0.14, darkMetalMat, 0.48, 1.52, 2.40, false);  // passenger seat back
    const ws = addPart(1.94, 0.78, 0.08, vehicleGlassMat, 0, 1.72, 3.07, false);
    ws.rotation.x = -0.64; // align flush with sloped front rake
    for (const wx of [-0.45, 0.45]) {
      const wiper = addPart(0.03, 0.42, 0.03, darkMetalMat, wx, 1.56, 3.24, false);
      wiper.rotation.x = -0.64;
      wiper.rotation.z = -0.35;
    }
    // Wraparound side cab windows & cantilevered mirrors
    for (const sx of [-1, 1] as const) {
      addPart(0.06, 0.56, 1.05, vehicleGlassMat, sx * 1.10, 1.66, 2.28, false);
      addPart(0.20, 0.04, 0.04, darkMetalMat, sx * 1.18, 1.76, 2.75, false);
      addPart(0.06, 0.34, 0.14, darkMetalMat, sx * 1.28, 1.66, 2.75, false);
    }

    // Heavy front rescue bumper, slatted grille, LED headlights, amber turn pips, tow hooks & nozzle
    addPart(2.26, 0.38, 0.30, darkMetalMat, 0, 0.78, 3.40, false);
    addPart(1.24, 0.28, 0.08, aluminumMat, 0, 1.06, 3.41, false);
    for (const gy of [0.98, 1.06, 1.14]) {
      addPart(1.18, 0.03, 0.10, wheelWellMat, 0, gy, 3.42, false);
    }
    for (const hx of [-0.82, 0.82]) {
      addPart(0.32, 0.13, 0.08, headlightMat, hx, 1.06, 3.41, false);
      addPart(0.14, 0.10, 0.08, fireAmberFlashMat, hx * 1.18, 0.94, 3.40, false);
      addPart(0.09, 0.12, 0.20, fireRedHeroMat, hx * 0.58, 0.68, 3.55, false); // tow hook
    }
    // Front bumper foam turret nozzle
    addPart(0.24, 0.24, 0.32, darkMetalMat, 0, 0.84, 3.58, false);
    const bNozzle = addPart(0.09, 0.09, 0.42, aluminumMat, 0, 0.92, 3.74, false);
    bNozzle.rotation.x = -0.18;

    // Recessed metallic silver roller-shutter side lockers (3 bays/side) + neon yellow-lime chevrons
    for (const sx of [-1, 1] as const) {
      for (const lz of [-2.05, -0.75, 0.58]) {
        addPart(0.06, 0.88, 1.06, rollerShutterMat, sx * 1.10, 1.48, lz, false);
      }
      addPart(0.07, 0.18, 4.75, limeStripeMat, sx * 1.10, 0.92, -0.68, false);
      // Dark wheel well arch pads behind tires
      for (const az of [-2.25, -0.85, 2.05]) {
        addPart(0.22, 0.58, 1.08, wheelWellMat, sx * 1.02, 0.72, az, false);
      }
    }
    // Rear safety board + neon chevron bar + glowing taillights + folded rear ladder
    addPart(2.12, 0.24, 0.06, limeStripeMat, 0, 0.86, -3.22, false);
    for (const lx of [-0.78, 0.78]) {
      addPart(0.28, 0.14, 0.06, taillightMat, lx, 1.08, -3.22, false);
    }
    for (const lx of [0.35, 0.75]) {
      addPart(0.04, 1.42, 0.06, aluminumMat, lx, 1.38, -3.24, false);
    }
    for (let ry = 0.82; ry <= 1.98; ry += 0.28) {
      addPart(0.42, 0.04, 0.05, aluminumMat, 0.55, ry, -3.24, false);
    }

    // Roof equipment deck, articulated water-cannon turret & split LED lightbar
    addPart(1.86, 0.08, 4.25, darkMetalMat, 0, 2.15, -0.68, false);
    addPart(0.44, 0.26, 0.44, darkMetalMat, 0, 2.28, 1.55, false); // turret swivel base
    const cannon = addPart(0.14, 0.14, 1.12, whiteMat, 0, 2.48, 2.02, false);
    cannon.rotation.x = -0.22;
    addPart(0.18, 0.18, 0.18, fireRedHeroMat, 0, 2.60, 2.54, false); // nozzle tip
    // Low-profile split red/amber/blue roof lightbar
    addPart(0.60, 0.12, 0.22, fireRedFlashMat, -0.58, 2.22, 2.38, false);
    addPart(0.32, 0.12, 0.22, fireAmberFlashMat, 0, 2.22, 2.38, false);
    addPart(0.60, 0.12, 0.22, asfBlueFlashMat, 0.58, 2.22, 2.38, false);

    // 6 heavy grooved tires grounded flush at local Y = 0 (center y = 0.46, radius = 0.46)
    for (const az of [-2.25, -0.85, 2.05]) {
      for (const sx of [-1, 1] as const) {
        const tire = new THREE.Mesh(ctTireGeo, tireMat);
        tire.position.set(sx * 1.06, 0.46, az);
        const rim = new THREE.Mesh(ctRimGeo, aluminumMat);
        rim.position.set(sx * 1.06, 0.46, az);
        const hub = new THREE.Mesh(ctHubGeo, fireRedHeroMat);
        hub.position.set(sx * 1.06, 0.46, az);
        g.add(tire, rim, hub);
      }
    }

    optimizeStaticGroup(g);
    group.add(g);
  };
  buildCrashTender(59.2, 16.0);
  buildCrashTender(64.8, 16.0);

  // =========================================================================
  // 4. GLAZED 2-STORY ASF SECURITY COMMAND WING & 360° WATCHTOWER
  // =========================================================================
  // Concrete structure (X ∈ [72.5, 80.5], Z ∈ [4.2, 15.2])
  addBox(8.0, 5.2, 11.0, concreteMat, 76.5, 2.8, 9.7, true);
  // Roof parapet collar + membrane roof + HVAC chillers
  addBox(8.3, 0.30, 0.30, concreteTrimMat, 76.5, 5.55, 15.10, false);
  addBox(8.3, 0.30, 0.30, concreteTrimMat, 76.5, 5.55, 4.30, false);
  addBox(0.30, 0.30, 11.1, concreteTrimMat, 80.40, 5.55, 9.7, false);
  addBox(0.30, 0.30, 11.1, concreteTrimMat, 72.60, 5.55, 9.7, false);
  addBox(7.5, 0.12, 10.5, flatRoofMat, 76.5, 5.44, 9.7, false);
  addBox(1.8, 0.85, 1.35, concreteTrimMat, 74.8, 5.92, 12.6, false);
  addBox(1.55, 0.10, 1.15, darkMetalMat, 74.8, 6.36, 12.6, false);
  addBox(1.4, 0.72, 1.15, concreteTrimMat, 78.2, 5.85, 12.6, false);
  addBox(1.2, 0.10, 0.95, darkMetalMat, 78.2, 6.24, 12.6, false);

  // Helper to install recessed 2-story glazed curtain wall + warm-lit office interior + mullions
  const addAsfCurtainWall = (
    axis: 'z' | 'x',
    facePos: number,
    sign: 1 | -1,
    center: number,
    span: number,
    addLouvers: boolean,
  ) => {
    const out = (off: number) => facePos + sign * off;
    const place = (w: number, h: number, d: number, mat: THREE.Material, along: number, y: number, off: number) => {
      if (axis === 'z') addBox(w, h, d, mat, along, y, out(off), false);
      else addBox(d, h, w, mat, out(off), y, along, false);
    };

    for (const [yBot, yTop] of [[0.85, 2.65], [3.25, 4.90]] as const) {
      const h = yTop - yBot;
      const cy = (yBot + yTop) * 0.5;
      // Dark interior office shell + warm recessed ceiling LED strip + monitor glow
      place(span, h, 0.08, officeBackdropMat, center, cy, 0.02);
      place(span * 0.82, 0.08, 0.10, warmLedMat, center, yTop - 0.14, 0.05);
      for (const mo of [-span * 0.25, span * 0.25]) {
        place(0.85, 0.42, 0.06, monitorMat, center + mo, yBot + 0.65, 0.06);
      }
      // Reflective tinted glass pane sitting slightly proud of interior recess
      place(span, h, 0.06, glassMat, center, cy, 0.09);
      // Horizontal sill/header trim
      place(span + 0.16, 0.10, 0.16, aluminumMat, center, yBot, 0.10);
      place(span + 0.16, 0.10, 0.16, aluminumMat, center, yTop, 0.10);
      // Vertical brushed aluminum mullions every ~1.55m
      const bays = Math.max(2, Math.round(span / 1.55));
      for (let i = 0; i <= bays; i++) {
        const along = center - span * 0.5 + (i / bays) * span;
        place(0.09, h + 0.06, 0.16, aluminumMat, along, cy, 0.11);
      }
    }

    // Matching horizontal terracotta sunshade louvers on BOTH stories
    if (addLouvers) {
      for (const baseLy of [2.58, 4.65]) {
        for (let k = 0; k < 3; k++) {
          const ly = baseLy + k * 0.20;
          const b = new THREE.Mesh(
            axis === 'z'
              ? new THREE.BoxGeometry(span + 0.35, 0.055, 0.42)
              : new THREE.BoxGeometry(0.42, 0.055, span + 0.35),
            terracottaMat,
          );
          if (axis === 'z') {
            b.position.set(center, ly, out(0.28));
            b.rotation.x = sign * 0.28;
          } else {
            b.position.set(out(0.28), ly, center);
            b.rotation.z = -sign * 0.28;
          }
          staticGroup.add(b);
        }
      }
    }
  };

  addAsfCurtainWall('z', 15.20, 1, 76.5, 6.8, true);  // South (+Z) front facade
  addAsfCurtainWall('x', 80.50, 1, 9.7, 9.4, true);   // East (+X) side facade
  addAsfCurtainWall('z', 4.20, -1, 76.5, 6.8, false); // North (-Z) rear facade

  // South main entrance double aluminum-and-glass doors + canopy + backlit ASF COMMAND sign
  addBox(2.2, 2.25, 0.16, darkMetalMat, 76.5, 1.32, 15.26, false);
  addBox(1.9, 2.08, 0.18, glassMat, 76.5, 1.28, 15.28, false);
  addBox(0.06, 2.15, 0.22, aluminumMat, 76.5, 1.30, 15.30, false);
  for (const hx of [-0.14, 0.14]) {
    addBox(0.04, 0.52, 0.06, aluminumMat, 76.5 + hx, 1.20, 15.38, false);
  }
  addBox(3.4, 0.16, 1.45, aluminumMat, 76.5, 2.95, 15.90, true);
  addBox(2.8, 0.05, 0.16, warmLedMat, 76.5, 2.86, 15.90, false);
  addBox(3.2, 0.58, 0.12, darkMetalMat, 76.5, 3.30, 15.42, false);
  const asfSign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.48), asfSignMat);
  asfSign.position.set(76.5, 3.30, 15.49);
  staticGroup.add(asfSign);

  // Raised 360° Security Watchtower (X = 77.5, Z = 2.0)
  addBox(3.4, 5.0, 3.4, concreteTrimMat, 77.5, 2.7, 2.0, true);
  // Corner pilasters + horizontal reveal bands on concrete shaft
  for (const cx of [-1.62, 1.62]) {
    for (const cz of [-1.62, 1.62]) {
      addBox(0.32, 5.0, 0.32, concreteMat, 77.5 + cx, 2.7, 2.0 + cz, false);
    }
  }
  for (const ry of [1.8, 3.4, 4.9]) {
    addBox(3.52, 0.10, 3.52, darkMetalMat, 77.5, ry, 2.0, false);
  }
  // Vertical stairwell glazing strips on East & North faces
  addBox(0.10, 4.2, 0.90, glassMat, 79.22, 2.7, 2.0, false);
  addBox(0.90, 4.2, 0.10, glassMat, 77.5, 2.7, 0.28, false);
  for (let gy = 1.1; gy <= 4.4; gy += 0.85) {
    addBox(0.16, 0.06, 0.96, aluminumMat, 79.22, gy, 2.0, false);
    addBox(0.96, 0.06, 0.16, aluminumMat, 77.5, gy, 0.28, false);
  }
  // Cantilevered steel catwalk deck + perimeter safety handrail
  addBox(4.35, 0.18, 4.35, darkMetalMat, 77.5, 5.18, 2.0, false);
  for (const hr of [5.68, 6.08]) {
    addBox(4.32, 0.045, 0.045, aluminumMat, 77.5, hr, 2.0 + 2.12, false);
    addBox(4.32, 0.045, 0.045, aluminumMat, 77.5, hr, 2.0 - 2.12, false);
    addBox(0.045, 0.045, 4.32, aluminumMat, 77.5 + 2.12, hr, 2.0, false);
    addBox(0.045, 0.045, 4.32, aluminumMat, 77.5 - 2.12, hr, 2.0, false);
  }
  for (let i = -2.1; i <= 2.11; i += 1.05) {
    for (const s of [-2.12, 2.12]) {
      addBox(0.045, 0.88, 0.045, aluminumMat, 77.5 + i, 5.66, 2.0 + s, false);
      addBox(0.045, 0.88, 0.045, aluminumMat, 77.5 + s, 5.66, 2.0 + i, false);
    }
  }
  // Interior circular control desk + glowing monitors + warm ceiling ring
  const desk = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.12, 0.62, 12), darkMetalMat);
  desk.position.set(77.5, 5.58, 2.0);
  staticGroup.add(desk);
  for (let a = 0; a < 4; a++) {
    const ang = a * Math.PI * 0.5 + 0.3;
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.05), monitorMat);
    scr.position.set(77.5 + Math.sin(ang) * 0.92, 6.02, 2.0 + Math.cos(ang) * 0.92);
    scr.rotation.y = ang + Math.PI;
    staticGroup.add(scr);
  }
  const cabGlow = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.05, 12), warmLedMat);
  cabGlow.position.set(77.5, 7.12, 2.0);
  staticGroup.add(cabGlow);

  // Outward-tilted 360° anti-glare glass cab + 8 angled mullions
  const cabGlassGeo = new THREE.CylinderGeometry(2.45, 2.05, 1.95, 4, 1, true);
  cabGlassGeo.rotateY(Math.PI / 4);
  const cabGlass = new THREE.Mesh(cabGlassGeo, glassMat);
  cabGlass.position.set(77.5, 6.22, 2.0);
  staticGroup.add(cabGlass);
  const cabBotR = 2.05 * Math.SQRT1_2; // half-side ≈ 1.45
  const cabTopR = 2.45 * Math.SQRT1_2; // half-side ≈ 1.73
  for (const [dx, dz] of [
    [-1, -1], [1, -1], [1, 1], [-1, 1],
    [0, -1], [1, 0], [0, 1], [-1, 0],
  ] as const) {
    staticGroup.add(makeStrut(
      new THREE.Vector3(77.5 + dx * cabBotR, 5.25, 2.0 + dz * cabBotR),
      new THREE.Vector3(77.5 + dx * cabTopR, 7.20, 2.0 + dz * cabTopR),
      0.045, darkMetalMat,
    ));
  }
  // Beveled metallic roof cap + perimeter rail + VHF whips + radar bar + obstacle beacon
  addBox(4.4, 0.34, 4.4, roofMat, 77.5, 7.36, 2.0, true);
  for (const s of [-2.05, 2.05]) {
    addBox(4.1, 0.04, 0.04, aluminumMat, 77.5, 7.82, 2.0 + s, false);
    addBox(0.04, 0.04, 4.1, aluminumMat, 77.5 + s, 7.82, 2.0, false);
  }
  for (const ax of [-1.25, 1.25]) {
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 1.9, 5), whiteMat);
    whip.position.set(77.5 + ax, 8.48, 2.0);
    staticGroup.add(whip);
  }
  addBox(0.28, 0.32, 0.28, whiteMat, 77.5, 7.68, 2.0, false);
  addBox(1.85, 0.14, 0.22, whiteMat, 77.5, 7.92, 2.0, false);
  const twrBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconRedMat);
  twrBeacon.position.set(77.5, 8.26, 2.0);
  staticGroup.add(twrBeacon);

  // =========================================================================
  // 5. GUARD BOOTH (with seated officer!), SHORT BOOM BARRIER & 2 PATROL SUVs
  // =========================================================================
  // Roadside ASF Gatehouse Booth (X = 74.8, Z = 22.4)
  addBox(2.2, 0.18, 2.2, concreteTrimMat, 74.8, 0.30, 22.4, false);
  addBox(1.9, 0.92, 1.9, whiteMat, 74.8, 0.84, 22.4, false);
  addBox(1.86, 1.04, 1.86, glassMat, 74.8, 1.82, 22.4, false);
  // Crisp corner mullions & horizontal sill/header frames around booth glazing
  for (const cx of [-0.94, 0.94]) {
    for (const cz of [-0.94, 0.94]) {
      addBox(0.08, 1.08, 0.08, darkMetalMat, 74.8 + cx, 1.82, 22.4 + cz, false);
    }
  }
  addBox(1.96, 0.07, 1.96, darkMetalMat, 74.8, 1.30, 22.4, false);
  addBox(1.96, 0.07, 1.96, darkMetalMat, 74.8, 2.34, 22.4, false);
  // Interior desk & glowing monitor facing east (+X) toward lane
  addBox(0.55, 0.07, 1.45, concreteTrimMat, 75.32, 1.16, 22.4, false);
  addBox(0.06, 0.28, 0.56, monitorMat, 75.46, 1.36, 22.4, false);
  addBox(2.45, 0.22, 2.45, navyMat, 74.8, 2.46, 22.4, true);
  // Roof PTZ dome camera & side AC louver box
  const ptz = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), darkMetalMat);
  ptz.position.set(75.65, 2.66, 23.25);
  staticGroup.add(ptz);
  addBox(0.28, 0.42, 0.58, concreteTrimMat, 73.76, 0.88, 22.4, false);

  // Seated Secret Service / ASF officer inside booth facing lane (+X)
  const boothOfficer = buildSeatedBoothOfficer();
  boothOfficer.position.set(74.8, 0.39, 22.4);
  boothOfficer.rotation.y = Math.PI / 2;
  staticGroup.add(boothOfficer);

  // Realistic yellow steel pivot housing + counterweight + 4.35m boom arm + catch fork post
  addBox(0.48, 0.08, 0.48, darkMetalMat, 76.1, 0.254, 22.4, false);
  addBox(0.36, 1.05, 0.36, yellowSafetyMat, 76.1, 0.214 + 0.565, 22.4, false);
  addBox(0.48, 0.08, 0.48, darkMetalMat, 80.45, 0.254, 22.4, false);
  addBox(0.14, 0.86, 0.14, yellowSafetyMat, 80.45, 0.214 + 0.47, 22.4, false);
  addBox(0.26, 0.08, 0.22, darkMetalMat, 80.45, 0.214 + 0.90, 22.4, false);

  const boomPivot = new THREE.Group();
  boomPivot.userData['dynamic'] = true;
  boomPivot.position.set(76.1, 1.02, 22.4);
  const boomArm = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.09, 0.08), boomMat);
  boomArm.position.set(2.175, 0, 0);
  const counterStub = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.09, 0.09), darkMetalMat);
  counterStub.position.set(-0.225, 0, 0);
  const counterWt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.16), darkMetalMat);
  counterWt.position.set(-0.46, 0, 0);
  const tipReflector = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.10), taillightMat);
  tipReflector.position.set(4.35, 0, 0);
  boomPivot.add(boomArm, counterStub, counterWt, tipReflector);
  group.add(boomPivot);

  // 2 Sculpted ASF Security Patrol SUVs (facing -X toward guard booth / terminal)
  const suvBodyGeo = buildSideProfileGeo([
    [-2.14, 0.36],
    [2.16, 0.36],
    [2.20, 0.68],
    [2.10, 0.98], // sculpted front nose grille
    [1.15, 1.08], // tapered aerodynamic hood
    [0.52, 1.66], // raked windshield
    [-1.62, 1.66], // flat-curved SUV roof
    [-2.08, 1.12], // gently sloped tailgate
    [-2.16, 0.72],
  ], 1.72, 0.06, 0.05);

  const suvTireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
  suvTireGeo.rotateZ(Math.PI / 2);
  const suvRimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.26, 12);
  suvRimGeo.rotateZ(Math.PI / 2);
  const suvShadowGeo = new THREE.PlaneGeometry(2.5, 5.2);
  suvShadowGeo.rotateX(-Math.PI / 2);

  const buildPatrolSuv = (sx: number, sz: number) => {
    const g = new THREE.Group();
    g.position.set(sx, 0.214, sz);
    g.rotation.y = -Math.PI / 2;

    const addP = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = false) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = cast;
      g.add(m);
      return m;
    };

    const sh = new THREE.Mesh(suvShadowGeo, contactShadowMat);
    sh.position.set(0, 0.006, 0);
    g.add(sh);

    const body = new THREE.Mesh(suvBodyGeo, suvWhiteHeroMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Deep navy side livery band + readable ASF • AIRPORT SECURITY door decal
    for (const side of [-1, 1] as const) {
      addP(0.04, 0.26, 4.18, navyMat, side * 0.92, 0.66, -0.02, false);
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.30), asfDecalMat);
      decal.position.set(side * 0.945, 0.68, -0.15);
      decal.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
      g.add(decal);
      // Wraparound tinted side glass + crisp dark B/C pillars
      addP(0.05, 0.44, 2.22, vehicleGlassMat, side * 0.90, 1.36, -0.46, false);
      addP(0.06, 0.48, 0.12, darkMetalMat, side * 0.905, 1.36, -0.25, false);
      addP(0.06, 0.48, 0.14, darkMetalMat, side * 0.905, 1.36, -1.12, false);
      // Side wing mirrors & black roof rails
      addP(0.18, 0.10, 0.12, darkMetalMat, side * 0.98, 1.12, 0.62, false);
      addP(0.05, 0.06, 1.95, darkMetalMat, side * 0.68, 1.74, -0.58, false);
      // Dark flared wheel well arches
      for (const wz of [-1.30, 1.30]) {
        addP(0.16, 0.44, 0.84, wheelWellMat, side * 0.86, 0.56, wz, false);
      }
    }

    // Sloped front windshield + rear tailgate glass
    const fWs = addP(1.56, 0.64, 0.06, vehicleGlassMat, 0, 1.38, 0.85, false);
    fWs.rotation.x = -0.82;
    const rWs = addP(1.52, 0.48, 0.06, vehicleGlassMat, 0, 1.38, -1.86, false);
    rWs.rotation.x = 0.70;

    // Front slatted grille, LED headlights, bullbar push-bumper & rear LED taillight bar
    addP(1.06, 0.24, 0.08, wheelWellMat, 0, 0.78, 2.18, false);
    addP(1.02, 0.04, 0.10, aluminumMat, 0, 0.82, 2.19, false);
    addP(1.02, 0.04, 0.10, aluminumMat, 0, 0.74, 2.19, false);
    for (const hx of [-0.66, 0.66]) {
      addP(0.30, 0.12, 0.08, headlightMat, hx, 0.84, 2.16, false);
    }
    // Compact push-bumper bullbar
    addP(0.92, 0.08, 0.12, darkMetalMat, 0, 0.56, 2.30, false);
    for (const bx of [-0.36, 0.36]) {
      addP(0.06, 0.46, 0.08, darkMetalMat, bx, 0.72, 2.30, false);
    }
    addP(0.92, 0.05, 0.08, aluminumMat, 0, 0.90, 2.30, false);
    // Glowing red taillight bar across rear
    addP(1.56, 0.11, 0.06, taillightMat, 0, 0.90, -2.18, false);

    // Slim split red/blue roof LED lightbar + dorsal VHF whip antenna
    addP(0.56, 0.10, 0.20, fireRedFlashMat, -0.32, 1.77, 0.08, false);
    addP(0.56, 0.10, 0.20, asfBlueFlashMat, 0.32, 1.77, 0.08, false);
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.65, 5), darkMetalMat);
    whip.position.set(0, 2.02, -1.20);
    g.add(whip);

    // 4 rounded rubber tires with bright silver rims grounded flush at local Y = 0
    for (const wz of [-1.30, 1.30]) {
      for (const side of [-1, 1] as const) {
        const w = new THREE.Mesh(suvTireGeo, tireMat);
        w.position.set(side * 0.88, 0.34, wz);
        const rim = new THREE.Mesh(suvRimGeo, aluminumMat);
        rim.position.set(side * 0.88, 0.34, wz);
        g.add(w, rim);
      }
    }

    optimizeStaticGroup(g);
    group.add(g);
  };
  buildPatrolSuv(83.4, 13.5);
  buildPatrolSuv(83.4, 18.8);

  // =========================================================================
  // 6. CHAIN-LINK SECURITY PERIMETER FENCE & CONCRETE JERSEY BARRIERS
  // =========================================================================
  for (let z = -11.5; z <= 25.0; z += 4.2) {
    addBox(0.62, 0.85, 3.8, concreteTrimMat, 49.4, 0.62, z, false);
    addBox(0.32, 0.45, 3.8, concreteMat, 49.4, 1.15, z, false);
  }
  const addFenceSpan = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const angle = -Math.atan2(z1 - z0, x1 - x0);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.4), chainLinkMat);
    panel.position.set((x0 + x1) * 0.5, 1.4, (z0 + z1) * 0.5);
    panel.rotation.y = angle;
    staticGroup.add(panel);
    const posts = Math.max(2, Math.round(len / 4.2));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.65, 6), aluminumMat);
      p.position.set(THREE.MathUtils.lerp(x0, x1, t), 1.5, THREE.MathUtils.lerp(z0, z1, t));
      staticGroup.add(p);
    }
  };
  addFenceSpan(87.4, -12.0, 87.4, 27.6);
  addFenceSpan(63.2, -12.0, 87.4, -12.0);
  addFenceSpan(49.4, -12.0, 54.0, -12.0);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  let isEvening = false;

  return {
    group,
    setEveningMode(eve: boolean) {
      isEvening = eve;
      signMat.emissiveIntensity = eve ? 1.4 : 0.72;
      asfSignMat.emissiveIntensity = eve ? 1.4 : 0.72;
      monitorMat.emissiveIntensity = eve ? 1.6 : 1.05;
    },
    update(_dt: number, elapsed: number) {
      // Smooth animated flashing emergency strobes (zero allocations)
      const toggle = Math.sin(elapsed * 9.0) > 0;
      const mul = isEvening ? 1.4 : 1.0;
      fireRedFlashMat.color.setHex(toggle ? 0xff3b30 : 0x5c1111).multiplyScalar(mul);
      fireAmberFlashMat.color.setHex(!toggle ? 0xffd60a : 0x5c4605).multiplyScalar(mul);
      asfBlueFlashMat.color.setHex(!toggle ? 0x3b82f6 : 0x10254a).multiplyScalar(mul);

      const pulse = Math.sin(elapsed * 3.0) > 0.1;
      beaconRedMat.color.setHex(pulse ? 0xff2b2b : 0x450a0a);

      // Horizontal resting (0 rad), gently lifting to 45° (0.785 rad) — never vertical!
      const raw = Math.max(0, Math.sin(elapsed * 0.42) - 0.55) / 0.45;
      const smooth = raw * raw * (3 - 2 * raw);
      boomPivot.rotation.z = smooth * 0.785;
    },
  };
}
