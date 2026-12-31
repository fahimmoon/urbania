import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import { createAirportAtcTower } from './AirportAtcTowerBuilder';

export interface AirportAirfieldInstance {
  group: THREE.Group;
  setEveningMode(isEve: boolean): void;
  update(dt: number, elapsed: number): void;
}

// ---------------------------------------------------------------------------
// Module-Level Cached Procedural Airfield Textures
// ---------------------------------------------------------------------------
let cachedAirfieldTex: THREE.CanvasTexture | null = null;
const cachedHoldSignTex = new Map<string, THREE.CanvasTexture>();

const FIELD_MIN_X = -152.0;
const FIELD_W = 304.0;
const FIELD_MIN_Z = -68.0;
const FIELD_D = 56.0;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/**
 * Single unified 3072×768 painter's-order airfield texture covering the ENTIRE
 * `304m × 56m` airfield (`X ∈ [-152, +152], Z ∈ [-68, -12]`):
 * - 1 draw call total for grass + Runway 09/27 + blast pads + Taxiway Alpha + A1/A4 + B1/B2
 *   + 5 apron throats + shoulder stripes + smooth centerlines + 4 hold-short bars!
 * - Zero overlapping planes -> ZERO Z-fighting anywhere at any camera angle!
 */
function getUnifiedAirfieldTexture(): THREE.CanvasTexture {
  if (cachedAirfieldTex) return cachedAirfieldTex;
  const CW = 3072;
  const CH = 768;
  const [c, ctx] = makeCanvas(CW, CH);

  const pxX = CW / FIELD_W; // ~10.105 px/m
  const pxZ = CH / FIELD_D; // ~13.714 px/m
  const avgPx = (pxX + pxZ) * 0.5;
  const wx = (x: number) => (x - FIELD_MIN_X) * pxX;
  const wz = (z: number) => (z - FIELD_MIN_Z) * pxZ;
  const rect = (x0: number, z0: number, x1: number, z1: number) =>
    ctx.fillRect(wx(x0), wz(z0), (x1 - x0) * pxX, (z1 - z0) * pxZ);

  // -------------------------------------------------------------------------
  // 1. Mowed Airfield Turf Base
  // -------------------------------------------------------------------------
  ctx.fillStyle = '#3b532e';
  ctx.fillRect(0, 0, CW, CH);
  for (let z = -68; z < -12; z += 4.5) {
    ctx.fillStyle = Math.floor((z + 68) / 4.5) % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    rect(-152, z, 152, z + 4.5);
  }
  for (let i = 0; i < 6000; i++) {
    const gx = (i * 211) % CW;
    const gy = (i * 113) % CH;
    ctx.fillStyle = i % 3 === 0 ? '#4a6838' : i % 3 === 1 ? '#324826' : '#587442';
    ctx.fillRect(gx, gy, 3, 2);
  }

  // -------------------------------------------------------------------------
  // 2. Smooth Asphalt Pavements (#282c34): Alpha + Rounded A1/A4 + B1/B2 + 5 Throats
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.strokeStyle = '#282c34';
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';

  // Smooth U-shaped Taxiway Alpha (Z = -21.0) + rounded 90° A1/A4 end connectors
  const traceMainU = (leftX: number, rightX: number, zAlpha: number, zEnd: number, rad: number) => {
    ctx.beginPath();
    ctx.moveTo(wx(leftX), wz(zEnd));
    ctx.arcTo(wx(leftX), wz(zAlpha), wx(0), wz(zAlpha), rad * avgPx);
    ctx.arcTo(wx(rightX), wz(zAlpha), wx(rightX), wz(zEnd), rad * avgPx);
    ctx.lineTo(wx(rightX), wz(zEnd));
  };
  ctx.lineWidth = 10.2 * avgPx;
  traceMainU(-104, 104, -21.0, -39.5, 9.5);
  ctx.stroke();

  // Fill exact straight Taxiway Alpha horizontal width (10.4m: Z ∈ [-26.2, -15.8])
  ctx.fillStyle = '#282c34';
  rect(-96, -26.2, 96, -15.8);
  // Fill exact A1/A4 vertical connector width (9.0m: X = ±104 ± 4.5)
  for (const side of [-1, 1] as const) {
    rect(side * 104 - 4.5, -39.5, side * 104 + 4.5, -26.0);
  }

  // Smooth ~35° Rapid Exit Taxiways B1 (west) & B2 (east)
  const traceRapid = (side: -1 | 1) => {
    ctx.beginPath();
    ctx.moveTo(wx(side * 18.0), wz(-40.5));
    ctx.lineTo(wx(side * 37.5), wz(-27.6));
    ctx.quadraticCurveTo(wx(side * 46.5), wz(-21.0), wx(side * 58.0), wz(-21.0));
  };
  ctx.lineWidth = 8.4 * avgPx;
  traceRapid(-1);
  ctx.stroke();
  traceRapid(1);
  ctx.stroke();

  // 5 Broad Apron Connector Throats: S1 (-32), G1 (-14), G2 (0), G3 (+14), S2 (+32)
  const stands = [-32, -14, 0, 14, 32] as const;
  for (const sx of stands) {
    rect(sx - 6.75, -16.2, sx + 6.75, -12.0);
  }
  ctx.restore();

  // Subtle asphalt mineral speckle over pavement zone
  for (let i = 0; i < 4500; i++) {
    const px = wx(-115) + ((i * 193) % Math.round(230 * pxX));
    const py = wz(-38) + ((i * 97) % Math.round(26 * pxZ));
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(px, py, 2, 2);
  }

  // -------------------------------------------------------------------------
  // 3. Clean Outer Yellow Shoulder Edge Stripes (Broken cleanly at all junctions!)
  // -------------------------------------------------------------------------
  const drawEdgeLine = (x0: number, z0: number, x1: number, z1: number, widthM = 0.28) => {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = widthM * avgPx;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(wx(x0), wz(z0));
    ctx.lineTo(wx(x1), wz(z1));
    ctx.stroke();
  };

  // South outer edge of Taxiway Alpha (Z = -16.25), cleanly broken across all 5 apron throats
  const southRuns: Array<[number, number]> = [
    [-95.0, -38.75],
    [-25.25, -20.75],
    [-7.25, -6.75],
    [6.75, 7.25],
    [20.75, 25.25],
    [38.75, 95.0],
  ];
  for (const [x0, x1] of southRuns) drawEdgeLine(x0, -16.25, x1, -16.25);

  // Side edges of all 5 apron throats
  for (const sx of stands) {
    drawEdgeLine(sx - 6.3, -16.25, sx - 6.3, -12.0);
    drawEdgeLine(sx + 6.3, -16.25, sx + 6.3, -12.0);
  }

  // North outer edge of Taxiway Alpha (Z = -25.75), cleanly broken across A1, B1, B2, A4
  const northRuns: Array<[number, number]> = [
    [-95.0, -52.5],
    [-33.5, 33.5],
    [52.5, 95.0],
  ];
  for (const [x0, x1] of northRuns) drawEdgeLine(x0, -25.75, x1, -25.75);

  // A1 & A4 rounded corner outer & inner yellow shoulders (strictly clear of runway Z = -36.5)
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 0.28 * avgPx;
  ctx.lineCap = 'butt';
  for (const side of [-1, 1] as const) {
    // Outer edge sweeping smoothly up to Z = -36.5
    ctx.beginPath();
    ctx.moveTo(wx(side * 108.1), wz(-36.5));
    ctx.arcTo(wx(side * 108.1), wz(-16.25), wx(side * 95.0), wz(-16.25), 12.2 * avgPx);
    ctx.lineTo(wx(side * 95.0), wz(-16.25));
    ctx.stroke();

    // Inner edge sweeping smoothly up to Z = -36.5
    ctx.beginPath();
    ctx.moveTo(wx(side * 99.9), wz(-36.5));
    ctx.arcTo(wx(side * 99.9), wz(-25.75), wx(side * 93.0), wz(-25.75), 5.6 * avgPx);
    ctx.lineTo(wx(side * 93.0), wz(-25.75));
    ctx.stroke();
  }

  // B1 & B2 parallel flank yellow shoulders strictly between runway (-36.5) & Taxiway Alpha (-25.75)
  for (const side of [-1, 1] as const) {
    const dx = side * 19.5;
    const dz = 12.9;
    const len = Math.hypot(dx, dz);
    const nx = (-dz / len) * 3.75;
    const nz = (dx / len) * 3.75;
    for (const s of [-1, 1] as const) {
      drawEdgeLine(
        side * 18.0 + s * nx,
        -40.5 + s * nz,
        side * 37.5 + s * nx,
        -27.6 + s * nz,
        0.26,
      );
    }
  }

  // Re-clip grass cleanly inside the tiny outer shoulders of B1/B2 south of -25.75 (ensures zero overlap!)
  ctx.fillStyle = '#282c34';
  rect(-96, -25.4, 96, -16.6);

  // -------------------------------------------------------------------------
  // 4. Smooth Continuous Yellow Centerlines (Dark Contrast Border + Yellow Core)
  // -------------------------------------------------------------------------
  const strokeTaxiCenter = (drawPath: () => void) => {
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#14171c';
    ctx.lineWidth = 0.72 * avgPx;
    drawPath();
    ctx.stroke();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 0.34 * avgPx;
    drawPath();
    ctx.stroke();
  };

  // Main rounded U-centerline: A1 -> Taxiway Alpha -> A4
  strokeTaxiCenter(() => traceMainU(-104, 104, -21.0, -36.5, 9.5));
  // Rapid exit centerlines: B1 & B2
  strokeTaxiCenter(() => traceRapid(-1));
  strokeTaxiCenter(() => traceRapid(1));
  // Curved dual apron lead-in arcs into S1, G1, G2, G3, S2
  for (const sx of stands) {
    for (const dir of [-1, 1] as const) {
      strokeTaxiCenter(() => {
        ctx.beginPath();
        ctx.moveTo(wx(sx + dir * 8.0), wz(-21.0));
        ctx.quadraticCurveTo(wx(sx), wz(-21.0), wx(sx), wz(-12.0));
      });
    }
  }

  // -------------------------------------------------------------------------
  // 5. Four Baked ICAO Hold-Short Bars (Yellow Solid/Dashed + Red/White Warning)
  // -------------------------------------------------------------------------
  const drawHoldBar = (x: number, z: number, angleRad: number, widthM: number) => {
    ctx.save();
    ctx.translate(wx(x), wz(z));
    ctx.scale(pxX / avgPx, pxZ / avgPx);
    ctx.rotate(angleRad);
    const w = widthM * avgPx;
    const h = 1.9 * avgPx;
    ctx.fillStyle = '#181a1f';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    // Red-and-white warning edge (runway side = top)
    const segs = 8;
    const sw = w / segs;
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(-w * 0.5 + i * sw, -h * 0.5, sw, h * 0.14);
    }
    // Two dashed yellow lines (runway side) + two solid yellow lines (taxiway side)
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-w * 0.5, h * 0.14, w, h * 0.12);
    ctx.fillRect(-w * 0.5, h * 0.34, w, h * 0.12);
    for (let i = 0; i < 6; i++) {
      const dx = -w * 0.5 + (i + 0.12) * (w / 6);
      const dw = (w / 6) * 0.64;
      ctx.fillRect(dx, -h * 0.28, dw, h * 0.12);
      ctx.fillRect(dx, -h * 0.08, dw, h * 0.12);
    }
    ctx.restore();
  };

  drawHoldBar(-104, -33.2, 0, 8.2);
  drawHoldBar(104, -33.2, 0, 8.2);
  // B1 / B2 perpendicular to diagonal tangent (-21.5, 15.1)
  drawHoldBar(-32.2, -31.1, Math.atan2(12.9, 19.5) + Math.PI * 0.5, 8.0);
  drawHoldBar(32.2, -31.1, -Math.atan2(12.9, 19.5) - Math.PI * 0.5, 8.0);

  // -------------------------------------------------------------------------
  // 6. Full-Scale Runway 09/27 + Chevron Blast Pads (Clips connectors razor-flush!)
  // -------------------------------------------------------------------------
  const rwyZ0 = -56.5;
  const rwyZ1 = -36.5;
  const rwyZMid = -46.5;

  // Blast pads (X ∈ [-126, -110] and [+110, +126])
  ctx.fillStyle = '#23272f';
  rect(-126, rwyZ0, 126, rwyZ1);
  // Main Runway asphalt
  ctx.fillStyle = '#262930';
  rect(-110, rwyZ0, 110, rwyZ1);
  // Subtle grooving/speckle on runway
  for (let i = 0; i < 4200; i++) {
    const gx = wx(-126) + ((i * 197) % Math.round(252 * pxX));
    const gy = wz(rwyZ0) + ((i * 89) % Math.round(20 * pxZ));
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(gx, gy, 3, 2);
  }

  // Yellow ICAO overrun chevrons pointing toward each threshold
  const drawChevrons = (edgeX: number, dir: 1 | -1) => {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 0.72 * avgPx;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    for (const off of [4.0, 9.8]) {
      const cx = edgeX + dir * off;
      ctx.beginPath();
      ctx.moveTo(wx(cx - dir * 2.2), wz(rwyZ0 + 2.0));
      ctx.lineTo(wx(cx + dir * 3.1), wz(rwyZMid));
      ctx.lineTo(wx(cx - dir * 2.2), wz(rwyZ1 - 2.0));
      ctx.stroke();
    }
  };
  drawChevrons(-126, 1);
  drawChevrons(126, -1);

  // Solid white outer runway edge stripes & threshold end bars
  ctx.fillStyle = '#f4f1ea';
  rect(-108.8, rwyZ0 + 0.75, 108.8, rwyZ0 + 1.25);
  rect(-108.8, rwyZ1 - 1.25, 108.8, rwyZ1 - 0.75);
  rect(-108.8, rwyZ0 + 0.75, -107.7, rwyZ1 - 0.75);
  rect(107.7, rwyZ0 + 0.75, 108.8, rwyZ1 - 0.75);

  // Piano-key threshold zebra stripes (8 bars per end)
  for (const xStart of [-106.5, 96.3]) {
    for (let k = 0; k < 8; k++) {
      if (k === 4) continue;
      const bz = rwyZ0 + 1.65 + k * 2.18;
      rect(xStart, bz, xStart + 10.2, bz + 1.05);
    }
  }

  // Opposing Magnetic Designators: "09" (+PI/2 -> upright heading east!) & "27" (-PI/2 -> upright heading west!)
  ctx.fillStyle = '#f4f1ea';
  ctx.font = `bold ${Math.round(5.4 * avgPx)}px Inter, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  ctx.translate(wx(-88.0), wz(rwyZMid));
  ctx.scale(pxX / avgPx, pxZ / avgPx);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('09', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(wx(88.0), wz(rwyZMid));
  ctx.scale(pxX / avgPx, pxZ / avgPx);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('27', 0, 0);
  ctx.restore();

  // Aiming Point Blocks & Touchdown Zone (TDZ) paired bars
  const drawTdz = (startX: number, dir: 1 | -1) => {
    for (let p = 0; p < 3; p++) {
      const px = startX + dir * p * 12.2;
      if (p === 1) {
        rect(Math.min(px - 3.2, px + 9.4), rwyZ0 + 3.8, Math.max(px - 3.2, px + 9.4), rwyZ0 + 5.9);
        rect(Math.min(px - 3.2, px + 9.4), rwyZ1 - 5.9, Math.max(px - 3.2, px + 9.4), rwyZ1 - 3.8);
      } else {
        for (let b = 0; b < 2; b++) {
          rect(Math.min(px, px + dir * 6.2), rwyZ0 + 4.0 + b * 0.95, Math.max(px, px + dir * 6.2), rwyZ0 + 4.6 + b * 0.95);
          rect(Math.min(px, px + dir * 6.2), rwyZ1 - 4.6 - b * 0.95, Math.max(px, px + dir * 6.2), rwyZ1 - 4.0 - b * 0.95);
        }
      }
    }
  };
  drawTdz(-73.0, 1);
  drawTdz(73.0, -1);

  // Dashed white runway centerline
  for (let x = -78; x <= 72; x += 10.6) {
    rect(x, rwyZMid - 0.34, x + 6.4, rwyZMid + 0.34);
  }

  // Translucent dark rubber tire skid marks in both touchdown zones
  const paintSkids = (centerX: number) => {
    for (let i = 0; i < 34; i++) {
      const t = i / 34 - 0.5;
      const oz = Math.sin(i * 1.7) * 2.8;
      const sw = 18 + ((i * 7) % 21);
      ctx.fillStyle = `rgba(10,12,16,${0.14 + (i % 4) * 0.045})`;
      rect(centerX + t * 26 - sw * 0.5, rwyZMid + oz - 0.14, centerX + t * 26 + sw * 0.5, rwyZMid + oz + 0.14);
    }
  };
  paintSkids(-58.0);
  paintSkids(58.0);

  cachedAirfieldTex = new THREE.CanvasTexture(c);
  cachedAirfieldTex.colorSpace = THREE.SRGBColorSpace;
  cachedAirfieldTex.anisotropy = 4;
  return cachedAirfieldTex;
}

function getHoldShortSignTexture(label: string): THREE.CanvasTexture {
  const existing = cachedHoldSignTex.get(label);
  if (existing) return existing;
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#c81e1e';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 58px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHoldSignTex.set(label, tex);
  return tex;
}

/**
 * Ultra-fast, zero-Z-fighting commercial airfield (~7 draw calls excluding ATC tower & windsock):
 * 1. ONE single `PlaneGeometry(304, 56)` textured by a unified `3072×768` painter's-order canvas
 *    (grass + Runway 09/27 + blast pads + Taxiway Alpha + A1/A4 + B1/B2 + 5 throats + stripes + hold bars)
 * 2. Two `THREE.InstancedMesh` light batches (all runway/threshold/PAPI/ALS + all taxiway blue/green)
 * 3. Merged `09-27` signs, posts, PAPI/ALS hardware, ATC tower & windsock
 */
export function createAirportAirfield(): AirportAirfieldInstance {
  const group = new THREE.Group();
  group.name = 'AirportAirfieldComplex';
  const staticGroup = new THREE.Group();

  const airfieldTex = getUnifiedAirfieldTexture();
  const holdSignTex = getHoldShortSignTexture('09-27');

  const airfieldMat = new THREE.MeshLambertMaterial({ map: airfieldTex });
  const holdSignMat = new THREE.MeshStandardMaterial({
    map: holdSignTex,
    emissiveMap: holdSignTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.75,
    roughness: 0.35,
  });
  const yellowPostMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.7, metalness: 0.02 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262c34, metalness: 0.55, roughness: 0.4 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.65, metalness: 0.04 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.62, metalness: 0.04 });
  const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, metalness: 0.75, roughness: 0.28 });

  // =========================================================================
  // 1. SINGLE UNIFIED ZERO-Z-FIGHTING AIRFIELD PLANE (1 draw call!)
  // =========================================================================
  const airfieldPlane = new THREE.Mesh(new THREE.PlaneGeometry(FIELD_W, FIELD_D), airfieldMat);
  airfieldPlane.rotation.x = -Math.PI / 2;
  airfieldPlane.position.set(0, 0.214, -40.0);
  airfieldPlane.castShadow = false;
  airfieldPlane.receiveShadow = true;
  airfieldPlane.userData['dynamic'] = true;
  group.add(airfieldPlane);

  // Flanking Red/White "09-27" Mandatory Instruction Signs (merged via staticGroup)
  const holdSigns: Array<{ x: number; z: number; rotY: number; signOff: number }> = [
    { x: -104, z: -33.2, rotY: 0, signOff: 5.4 },
    { x: 104, z: -33.2, rotY: 0, signOff: 5.4 },
    { x: -32.2, z: -31.1, rotY: Math.atan2(19.5, 12.9) - Math.PI * 0.5, signOff: 5.1 },
    { x: 32.2, z: -31.1, rotY: -Math.atan2(19.5, 12.9) + Math.PI * 0.5, signOff: 5.1 },
  ];
  for (const hp of holdSigns) {
    const cosR = Math.cos(hp.rotY);
    const sinR = Math.sin(hp.rotY);
    for (const sSide of [-1, 1] as const) {
      const sgX = hp.x + sSide * hp.signOff * cosR;
      const sgZ = hp.z - sSide * hp.signOff * sinR;
      const signBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.82, 0.22), holdSignMat);
      signBox.position.set(sgX, 0.84, sgZ);
      signBox.rotation.y = hp.rotY;
      signBox.castShadow = false;
      staticGroup.add(signBox);
      for (const lx of [-0.65, 0.65]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6), yellowPostMat);
        leg.position.set(sgX + lx * cosR, 0.4, sgZ - lx * sinR);
        leg.castShadow = false;
        staticGroup.add(leg);
      }
    }
  }

  // PAPI housings & ALS support crossbars (batched in staticGroup)
  for (const [px, pz] of [[-82, -34.6], [82, -58.4]] as const) {
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.36, 0.55), darkMetalMat);
      box.position.set(px + (i - 1.5) * 1.15, 0.42, pz);
      box.castShadow = false;
      staticGroup.add(box);
    }
  }
  for (const side of [-1, 1] as const) {
    for (let k = 0; k < 6; k++) {
      const tx = side * (129 + k * 5.8);
      const th = 0.65 + k * 0.28;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, k === 2 ? 7.2 : 3.4), orangeMat);
      bar.position.set(tx, th, -46.5);
      bar.castShadow = false;
      staticGroup.add(bar);
      for (const lz of [-1.2, 1.2]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, th, 6), whitePaintMat);
        leg.position.set(tx, th * 0.5, -46.5 + lz);
        leg.castShadow = false;
        staticGroup.add(leg);
      }
    }
  }

  // =========================================================================
  // 2. TWO `THREE.InstancedMesh` LIGHT BATCHES (Zero PointLights, Zero CastShadow!)
  // =========================================================================
  const dummy = new THREE.Object3D();
  const rwyLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const twyLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

  type LightEntry = { x: number; y: number; z: number; sx?: number; sy?: number; sz?: number; col: THREE.Color };
  const colWhite = new THREE.Color(0xfff5dd);
  const colAmber = new THREE.Color(0xffc83d);
  const colGreen = new THREE.Color(0x38ef7d);
  const colRed = new THREE.Color(0xff453a);
  const colBlue = new THREE.Color(0x38bdf8);
  const alsDimDay = new THREE.Color(0x666d75);
  const alsPeakDay = new THREE.Color(0xffffff);
  const alsDimEve = new THREE.Color(0x3a4048);
  const alsPeakEve = new THREE.Color(0xfffbe8);

  const rwyLights: LightEntry[] = [];
  for (let x = -108; x <= 108; x += 9.0) {
    const col = Math.abs(x) >= 78 ? colAmber : colWhite;
    rwyLights.push({ x, y: 0.3, z: -36.05, col }, { x, y: 0.3, z: -56.95, col });
  }
  for (let z = -54.8; z <= -38.2; z += 2.1) {
    rwyLights.push(
      { x: -110.2, y: 0.29, z, col: colGreen },
      { x: 110.2, y: 0.29, z, col: colGreen },
      { x: -110.6, y: 0.29, z, col: colRed },
      { x: 110.6, y: 0.29, z, col: colRed },
    );
  }
  for (const [px, pz] of [[-82, -34.6], [82, -58.4]] as const) {
    for (let i = 0; i < 4; i++) {
      rwyLights.push({
        x: px + (i - 1.5) * 1.15,
        y: 0.42,
        z: pz + (pz < -46.5 ? -0.26 : 0.26),
        col: i < 2 ? colWhite : colRed,
      });
    }
  }
  const alsStepIndices: number[][] = [[], [], [], [], [], []];
  for (const side of [-1, 1] as const) {
    for (let k = 0; k < 6; k++) {
      const idx = rwyLights.length;
      rwyLights.push({
        x: side * (129 + k * 5.8),
        y: 0.65 + k * 0.28 + 0.16,
        z: -46.5,
        sx: 1.35,
        sy: 1.35,
        sz: 1.35,
        col: alsDimDay,
      });
      alsStepIndices[5 - k]!.push(idx);
    }
  }

  const runwayLightsInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.15, 6, 6),
    rwyLightMat,
    rwyLights.length,
  );
  runwayLightsInst.castShadow = false;
  runwayLightsInst.receiveShadow = false;
  for (let i = 0; i < rwyLights.length; i++) {
    const l = rwyLights[i]!;
    dummy.position.set(l.x, l.y, l.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(l.sx ?? 1, l.sy ?? 1, l.sz ?? 1);
    dummy.updateMatrix();
    runwayLightsInst.setMatrixAt(i, dummy.matrix);
    runwayLightsInst.setColorAt(i, l.col);
  }
  runwayLightsInst.instanceMatrix.needsUpdate = true;
  if (runwayLightsInst.instanceColor) runwayLightsInst.instanceColor.needsUpdate = true;
  group.add(runwayLightsInst);

  // Batch 2: Blue taxiway edge lights strictly OUTSIDE asphalt junctions + flush green centerline reflectors
  const stands = [-32, -14, 0, 14, 32] as const;
  const inSouthThroat = (x: number) =>
    stands.some((sx) => Math.abs(x - sx) < 7.8) ||
    (x >= 53.5 && x <= 63.5) ||
    (x >= -82.0 && x <= -68.0);
  const inNorthRapid = (x: number) => Math.abs(Math.abs(x) - 43.0) < 11.0;

  const twyLights: LightEntry[] = [];
  const bluePostPos: [number, number][] = [];
  for (let x = -92; x <= 92; x += 8.0) {
    if (!inSouthThroat(x)) {
      twyLights.push({ x, y: 0.44, z: -15.4, col: colBlue });
      bluePostPos.push([x, -15.4]);
    }
    if (!inNorthRapid(x)) {
      twyLights.push({ x, y: 0.44, z: -26.6, col: colBlue });
      bluePostPos.push([x, -26.6]);
    }
  }
  for (const x of [-109.1, -98.9, 98.9, 109.1]) {
    for (let z = -35.2; z <= -26.8; z += 2.8) {
      twyLights.push({ x, y: 0.44, z, col: colBlue });
      bluePostPos.push([x, z]);
    }
  }
  for (let x = -94; x <= 94; x += 7.0) {
    twyLights.push({ x, y: 0.228, z: -21.0, sx: 0.85, sy: 0.25, sz: 0.85, col: colGreen });
  }

  const taxiLightsInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.13, 6, 6),
    twyLightMat,
    twyLights.length,
  );
  taxiLightsInst.castShadow = false;
  taxiLightsInst.receiveShadow = false;
  for (let i = 0; i < twyLights.length; i++) {
    const l = twyLights[i]!;
    dummy.position.set(l.x, l.y, l.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(l.sx ?? 1, l.sy ?? 1, l.sz ?? 1);
    dummy.updateMatrix();
    taxiLightsInst.setMatrixAt(i, dummy.matrix);
    taxiLightsInst.setColorAt(i, l.col);
  }
  taxiLightsInst.instanceMatrix.needsUpdate = true;
  if (taxiLightsInst.instanceColor) taxiLightsInst.instanceColor.needsUpdate = true;
  group.add(taxiLightsInst);

  const bluePostInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.035, 0.04, 0.35, 5),
    darkMetalMat,
    bluePostPos.length,
  );
  bluePostInst.castShadow = false;
  bluePostInst.receiveShadow = false;
  for (let i = 0; i < bluePostPos.length; i++) {
    const [px, pz] = bluePostPos[i]!;
    dummy.position.set(px, 0.3, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bluePostInst.setMatrixAt(i, dummy.matrix);
  }
  bluePostInst.instanceMatrix.needsUpdate = true;
  group.add(bluePostInst);

  // =========================================================================
  // 3. ULTRA-REALISTIC ATC CONTROL TOWER & ANIMATED WINDSOCK
  // =========================================================================
  const atcTower = createAirportAtcTower();
  atcTower.group.position.set(-116.0, 0, -11.0);
  group.add(atcTower.group);

  const wsX = -64.0;
  const wsZ = -31.2;
  const wsCircle = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.85, 24), whitePaintMat);
  wsCircle.rotation.x = -Math.PI / 2;
  wsCircle.position.set(wsX, 0.228, wsZ);
  wsCircle.castShadow = false;
  const wsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 4.4, 8), aluminumMat);
  wsPole.position.set(wsX, 2.4, wsZ);
  staticGroup.add(wsCircle, wsPole);

  const wsPivot = new THREE.Group();
  wsPivot.userData['dynamic'] = true;
  wsPivot.position.set(wsX, 4.5, wsZ);
  for (let s = 0; s < 5; s++) {
    const r0 = 0.28 - s * 0.036;
    const r1 = 0.28 - (s + 1) * 0.036;
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(r1, r0, 0.48, 10, 1, true),
      s % 2 === 0 ? orangeMat : whitePaintMat,
    );
    cone.rotation.z = -Math.PI / 2;
    cone.position.x = 0.28 + s * 0.47;
    wsPivot.add(cone);
  }
  optimizeStaticGroup(wsPivot);
  group.add(wsPivot);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  let isEvening = false;
  let lastStepIdx = -1;

  return {
    group,
    setEveningMode(eve: boolean) {
      isEvening = eve;
      holdSignMat.emissiveIntensity = eve ? 1.45 : 0.75;
      lastStepIdx = -1;
      atcTower.setEveningMode(eve);
    },
    update(dt: number, elapsed: number) {
      atcTower.update(dt, elapsed);

      wsPivot.rotation.y = 0.35 + Math.sin(elapsed * 0.9) * 0.22;
      wsPivot.rotation.z = -0.18 + Math.sin(elapsed * 4.2) * 0.08;

      const stepIdx = Math.floor(elapsed * 7.5) % 6;
      if (stepIdx !== lastStepIdx) {
        const dim = isEvening ? alsDimEve : alsDimDay;
        const peak = isEvening ? alsPeakEve : alsPeakDay;
        for (let s = 0; s < 6; s++) {
          const list = alsStepIndices[s]!;
          const c = s === stepIdx ? peak : dim;
          for (let j = 0; j < list.length; j++) {
            runwayLightsInst.setColorAt(list[j]!, c);
          }
        }
        if (runwayLightsInst.instanceColor) runwayLightsInst.instanceColor.needsUpdate = true;
        lastStepIdx = stepIdx;
      }
    },
  };
}
