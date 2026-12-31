import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import { evaluateFuselageStations, type FuselageStation } from './AircraftShared';

interface InteriorResources {
  mipTex: THREE.CanvasTexture;
  overheadTex: THREE.CanvasTexture;
  pedestalTex: THREE.CanvasTexture;
  carpetTex: THREE.CanvasTexture;
  leatherBumpTex: THREE.CanvasTexture;
  leatherRoughTex: THREE.CanvasTexture;
  sheepskinTex: THREE.CanvasTexture;
  galleyTex: THREE.CanvasTexture;
  cockpitDoorTex: THREE.CanvasTexture;
  glareshieldMat: THREE.MeshStandardMaterial;
  panelMetalMat: THREE.MeshStandardMaterial;
  mipMat: THREE.MeshStandardMaterial;
  overheadMat: THREE.MeshStandardMaterial;
  pedestalMat: THREE.MeshStandardMaterial;
  efbScreenMat: THREE.MeshStandardMaterial;
  carpetMat: THREE.MeshStandardMaterial;
  pilotSeatFrameMat: THREE.MeshStandardMaterial;
  sheepskinMat: THREE.MeshStandardMaterial;
  harnessMat: THREE.MeshStandardMaterial;
  cabinLinerMat: THREE.MeshStandardMaterial;
  cabinLinerDoubleMat: THREE.MeshStandardMaterial;
  binMat: THREE.MeshStandardMaterial;
  paxLeatherMat: THREE.MeshStandardMaterial;
  headrestClothMat: THREE.MeshStandardMaterial;
  seatBeltMat: THREE.MeshStandardMaterial;
  aluminumTrimMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  galleyMat: THREE.MeshStandardMaterial;
  cockpitDoorMat: THREE.MeshStandardMaterial;
  lavWallMat: THREE.MeshStandardMaterial;
  porcelainMat: THREE.MeshStandardMaterial;
  mirrorMat: THREE.MeshStandardMaterial;
  windowRevealMat: THREE.MeshStandardMaterial;
  windowGlassMat: THREE.MeshPhysicalMaterial;
  windowSkyMat: THREE.MeshBasicMaterial;
  ledWarmMat: THREE.MeshStandardMaterial;
  ledAisleMat: THREE.MeshBasicMaterial;
  ledGreenMat: THREE.MeshBasicMaterial;
  accentRedMat: THREE.MeshStandardMaterial;
  accentAmberMat: THREE.MeshStandardMaterial;
  darkVentMat: THREE.MeshStandardMaterial;
  mirrorFrameMat: THREE.MeshStandardMaterial;
}

let cachedRes: InteriorResources | null = null;

// Exact ATR 72-600 hull station table (mirrors ATR72Aircraft.ts read-only for zero-clipping bounds)
const ATR_HULL_RAW: FuselageStation[] = [
  { z: 7.35, rx: 0.2, yBot: 0.92, yTop: 1.12, power: 2.0 },
  { z: 7.05, rx: 0.46, yBot: 0.77, yTop: 1.34, power: 2.1 },
  { z: 6.62, rx: 0.67, yBot: 0.65, yTop: 1.58, power: 2.2 },
  { z: 6.02, rx: 0.81, yBot: 0.6, yTop: 1.94, power: 2.2 },
  { z: 5.3, rx: 0.91, yBot: 0.57, yTop: 2.34, power: 2.2 },
  { z: 4.3, rx: 0.95, yBot: 0.56, yTop: 2.48, power: 2.2 },
  { z: 2.0, rx: 0.95, yBot: 0.56, yTop: 2.48, power: 2.2 },
  { z: -0.5, rx: 0.95, yBot: 0.56, yTop: 2.48, power: 2.2 },
  { z: -2.9, rx: 0.95, yBot: 0.56, yTop: 2.48, power: 2.2 },
  { z: -4.8, rx: 0.72, yBot: 0.82, yTop: 2.42, power: 2.1 },
  { z: -6.5, rx: 0.34, yBot: 1.28, yTop: 2.32, power: 2.0 },
  { z: -7.35, rx: 0.1, yBot: 1.64, yTop: 2.18, power: 2.0 },
];

const ATR_EVAL_STATIONS = evaluateFuselageStations(ATR_HULL_RAW, 8);
const CABIN_FLOOR_Y = 0.94;

function sampleStationAt(z: number): FuselageStation {
  const s = ATR_EVAL_STATIONS;
  if (z >= s[0]!.z) return s[0]!;
  if (z <= s[s.length - 1]!.z) return s[s.length - 1]!;
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i]!;
    const b = s[i + 1]!;
    if (z <= a.z && z >= b.z) {
      const t = (a.z - z) / Math.max(1e-5, a.z - b.z);
      return {
        z,
        rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
        yBot: THREE.MathUtils.lerp(a.yBot, b.yBot, t),
        yTop: THREE.MathUtils.lerp(a.yTop, b.yTop, t),
        power: THREE.MathUtils.lerp(a.power ?? 2.2, b.power ?? 2.2, t),
      };
    }
  }
  return s[0]!;
}

/** Safe inner half-width of the hull superellipse at `(z, y)` minus radial margin. */
function innerHalfWidthAt(z: number, y: number, margin = 0.05): number {
  const st = sampleStationAt(z);
  const cy = (st.yBot + st.yTop) * 0.5;
  const ry = Math.max(0.05, (st.yTop - st.yBot) * 0.5 - margin);
  const rx = Math.max(0.05, st.rx - margin);
  const p = st.power ?? 2.2;
  const ny = Math.abs(y - cy) / ry;
  if (ny >= 0.98) return 0;
  return rx * Math.pow(Math.max(0, 1 - Math.pow(ny, p)), 1 / p);
}

/** Builds a clean superellipse bulkhead `Shape` matching the hull inner skin at `z`. */
function createBulkheadShape(z: number, floorY: number, margin = 0.045, segs = 40): THREE.Shape {
  const st = sampleStationAt(z);
  const cy = (st.yBot + st.yTop) * 0.5;
  const ry = Math.max(0.1, (st.yTop - st.yBot) * 0.5 - margin);
  const rx = Math.max(0.1, st.rx - margin);
  const p = st.power ?? 2.2;

  // Sweep monotonically from left floor edge (angle > PI if floorY < cy) over top (PI/2) to right floor edge
  const hwFloor = innerHalfWidthAt(z, floorY, margin);
  const clampedSin = THREE.MathUtils.clamp((floorY - cy) / ry, -0.99, 0.99);
  const rightTheta = Math.asin(clampedSin); // in (-PI/2, +PI/2)
  const leftTheta = Math.PI - rightTheta; // in (+PI/2, +3PI/2)

  const shape = new THREE.Shape();
  shape.moveTo(-hwFloor, floorY);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const theta = THREE.MathUtils.lerp(leftTheta, rightTheta, t);
    const ct = Math.cos(theta);
    const stt = Math.sin(theta);
    const x = Math.sign(ct) * rx * Math.pow(Math.abs(ct), 2 / p);
    const y = cy + Math.sign(stt) * ry * Math.pow(Math.abs(stt), 2 / p);
    shape.lineTo(x, y);
  }
  shape.lineTo(hwFloor, floorY);
  shape.closePath();
  return shape;
}

/** Exact inverse of the superellipse `y = cy + sign(sin) * ry * |sin|^(2/p)`. */
function superellipseThetaForY(yTarget: number, cy: number, ry: number, p: number): number {
  const normY = THREE.MathUtils.clamp((yTarget - cy) / Math.max(1e-4, ry), -0.999, 0.999);
  const sinTheta = Math.sign(normY) * Math.pow(Math.abs(normY), p * 0.5);
  return Math.asin(THREE.MathUtils.clamp(sinTheta, -0.999, 0.999));
}

/** Builds an inward-facing superellipse liner arc band over `[zFront, zBack]` clipped exactly to `[yMin, yMax]`. */
function buildLinerArcBandGeometry(
  zFront: number,
  zBack: number,
  side: -1 | 1 | 0, // -1 left wall, +1 right wall, 0 full upper arch
  yMin: number,
  yMax: number,
  margin = 0.036,
  sliceCount = 8,
  arcSegs = 20,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();
  const toIn = new THREE.Vector3();

  for (let s = 0; s <= sliceCount; s++) {
    const v = s / sliceCount;
    const z = THREE.MathUtils.lerp(zFront, zBack, v);
    const st = sampleStationAt(z);
    const cy = (st.yBot + st.yTop) * 0.5;
    const ry = Math.max(0.1, (st.yTop - st.yBot) * 0.5 - margin);
    const rx = Math.max(0.1, st.rx - margin);
    const p = st.power ?? 2.2;

    const aLo = superellipseThetaForY(yMin, cy, ry, p);
    const aHi = superellipseThetaForY(yMax, cy, ry, p);

    let startTheta = aLo;
    let endTheta = aHi;
    if (side === -1) {
      startTheta = Math.PI - aLo;
      endTheta = Math.PI - aHi;
    } else if (side === 0) {
      startTheta = Math.PI - aLo;
      endTheta = aLo;
    }

    for (let r = 0; r <= arcSegs; r++) {
      const u = r / arcSegs;
      const theta = THREE.MathUtils.lerp(startTheta, endTheta, u);
      const ct = Math.cos(theta);
      const stt = Math.sin(theta);
      const x = Math.sign(ct) * rx * Math.pow(Math.abs(ct), 2 / p);
      const y = THREE.MathUtils.clamp(
        cy + Math.sign(stt) * ry * Math.pow(Math.abs(stt), 2 / p),
        yMin,
        yMax,
      );
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = arcSegs + 1;
  for (let s = 0; s < sliceCount; s++) {
    for (let r = 0; r < arcSegs; r++) {
      const a = s * stride + r;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;

      va.fromArray(positions, a * 3);
      vb.fromArray(positions, b * 3);
      vc.fromArray(positions, c * 3);
      e1.subVectors(vb, va);
      e2.subVectors(vc, va);
      fn.crossVectors(e1, e2);

      const stMid = sampleStationAt(va.z);
      const cyMid = (stMid.yBot + stMid.yTop) * 0.5;
      toIn.set(-va.x, cyMid - va.y, 0);
      if (fn.dot(toIn) >= 0) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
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
 * Builds a single curved inner-hull window bay panel (`dz ∈ [-0.215, +0.215]`, `y ∈ [1.44, 1.84]`)
 * with a TRUE oval cutout (`rx = 0.072, ry = 0.112`) projected directly onto the superellipse wall.
 */
function buildCurvedWindowBayWall(
  wz: number,
  side: -1 | 1,
  margin = 0.036,
): THREE.BufferGeometry {
  const halfZ = 0.215;
  const yBot = 1.44;
  const yTop = 1.84;
  const winCenterY = 1.64;
  const winRx = 0.072;
  const winRy = 0.112;

  const shape = new THREE.Shape();
  shape.moveTo(-halfZ, yBot);
  shape.lineTo(halfZ, yBot);
  shape.lineTo(halfZ, yTop);
  shape.lineTo(-halfZ, yTop);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absellipse(0, winCenterY, winRx, winRy, 0, Math.PI * 2, true, 0);
  shape.holes.push(hole);

  const flat = new THREE.ShapeGeometry(shape, 18);
  const pos = flat.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const dz = pos.getX(i);
    const y = pos.getY(i);
    const z = wz + dz;
    const x = side * innerHalfWidthAt(z, y, margin);
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;

  // Verify inward-facing winding for every triangle (side=+1 faces -X, side=-1 faces +X)
  const idx = flat.getIndex();
  if (idx) {
    const va = new THREE.Vector3();
    const vb = new THREE.Vector3();
    const vc = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const fn = new THREE.Vector3();
    for (let t = 0; t < idx.count; t += 3) {
      const i0 = idx.getX(t);
      const i1 = idx.getX(t + 1);
      const i2 = idx.getX(t + 2);
      va.fromBufferAttribute(pos, i0);
      vb.fromBufferAttribute(pos, i1);
      vc.fromBufferAttribute(pos, i2);
      e1.subVectors(vb, va);
      e2.subVectors(vc, va);
      fn.crossVectors(e1, e2);
      if (fn.x * -side < 0) {
        idx.setX(t + 1, i2);
        idx.setX(t + 2, i1);
      }
    }
    idx.needsUpdate = true;
  }

  flat.computeVertexNormals();
  return flat;
}

/** Builds a beveled rounded ergonomic aviation passenger seat (`ExtrudeGeometry`). */
function buildSculptedSeatGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Local profile in (z, y): +z is forward (toward nose)
  s.moveTo(-0.12, 0.21);
  s.lineTo(0.095, 0.205);
  s.quadraticCurveTo(0.145, 0.215, 0.142, 0.258); // rounded thigh bolster
  s.quadraticCurveTo(0.132, 0.292, 0.085, 0.285);
  s.quadraticCurveTo(-0.01, 0.268, -0.06, 0.295); // scooped seat pan
  s.quadraticCurveTo(-0.088, 0.34, -0.096, 0.43); // lumbar curve
  s.lineTo(-0.142, 0.655); // reclined backrest front
  s.quadraticCurveTo(-0.148, 0.725, -0.175, 0.728); // rounded headrest crown
  s.quadraticCurveTo(-0.202, 0.725, -0.198, 0.655);
  s.lineTo(-0.145, 0.33); // sculpted rear shell
  s.quadraticCurveTo(-0.138, 0.23, -0.12, 0.21);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.225,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 10,
  });
  // Center along X (extrusion axis is Z in ExtrudeGeometry) then rotate so profile Z faces +Z
  geo.translate(0, 0, -0.1125);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a draped white antimacassar cloth cap hugging the curved seat headrest. */
function buildAntimacassarGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.135, 0.6);
  s.lineTo(-0.148, 0.675);
  s.quadraticCurveTo(-0.154, 0.742, -0.175, 0.746);
  s.quadraticCurveTo(-0.198, 0.742, -0.208, 0.68);
  s.lineTo(-0.198, 0.625);
  s.lineTo(-0.186, 0.628);
  s.lineTo(-0.196, 0.682);
  s.quadraticCurveTo(-0.19, 0.728, -0.175, 0.731);
  s.quadraticCurveTo(-0.16, 0.728, -0.158, 0.678);
  s.lineTo(-0.146, 0.6);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.19,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.095);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a flush beveled oval window bezel ring (`ExtrudeGeometry`, zero floating torus gap). */
function buildOvalBezelGeometry(): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  outer.absellipse(0, 0, 0.094, 0.134, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, 0.068, 0.108, 0, Math.PI * 2, true, 0);
  outer.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.translate(0, 0, -0.012);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a solid inward-facing full-height cabin liner tube over `[zFront, zBack]`. */
function buildCabinLinerGeometry(zFront: number, zBack: number, margin = 0.036): THREE.BufferGeometry {
  return buildLinerArcBandGeometry(zFront, zBack, 0, CABIN_FLOOR_Y - 0.01, 2.55, margin, 8, 36);
}

/** Builds a hull-conforming flat cabin floor slab from `zFront` down to `zBack`. */
function buildTaperedFloorGeometry(zFront: number, zBack: number, y: number, margin = 0.055): THREE.BufferGeometry {
  const segs = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const v = i / segs;
    const z = THREE.MathUtils.lerp(zFront, zBack, v);
    const hw = innerHalfWidthAt(z, y, margin);
    positions.push(-hw, y, z);
    uvs.push(0, v * 8);
    positions.push(hw, y, z);
    uvs.push(1, v * 8);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // Normal points +Y
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function drawPFD(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  // Bezel
  ctx.fillStyle = '#0e1116';
  ctx.fillRect(x, y, w, h);
  const px = x + 5;
  const py = y + 5;
  const pw = w - 10;
  const ph = h - 10;
  ctx.fillStyle = '#05080d';
  ctx.fillRect(px, py, pw, ph);

  // Attitude indicator (sky + earth)
  const ax = px + pw * 0.2;
  const ay = py + ph * 0.14;
  const aw = pw * 0.6;
  const ah = ph * 0.56;
  ctx.fillStyle = '#1b6eb5';
  ctx.fillRect(ax, ay, aw, ah * 0.52);
  ctx.fillStyle = '#7c4c26';
  ctx.fillRect(ax, ay + ah * 0.52, aw, ah * 0.48);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ax, ay + ah * 0.52);
  ctx.lineTo(ax + aw, ay + ah * 0.52);
  ctx.stroke();

  // Magenta flight director crosshairs
  ctx.strokeStyle = '#e84cd8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax + aw * 0.22, ay + ah * 0.46);
  ctx.lineTo(ax + aw * 0.78, ay + ah * 0.46);
  ctx.moveTo(ax + aw * 0.5, ay + ah * 0.2);
  ctx.lineTo(ax + aw * 0.5, ay + ah * 0.76);
  ctx.stroke();

  // Airspeed & Altitude tapes
  ctx.fillStyle = '#1c2430';
  ctx.fillRect(px + 2, ay, pw * 0.16, ah);
  ctx.fillRect(px + pw * 0.82, ay, pw * 0.16, ah);
  ctx.fillStyle = '#60e682';
  ctx.fillRect(px + 3, ay + ah * 0.45, pw * 0.14, 9);
  ctx.fillRect(px + pw * 0.83, ay + ah * 0.45, pw * 0.14, 9);
  ctx.fillStyle = '#e6f2ff';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(px + 4, ay + 12 + i * 18, pw * 0.1, 2);
    ctx.fillRect(px + pw * 0.85, ay + 12 + i * 18, pw * 0.1, 2);
  }

  // Heading arc strip
  ctx.strokeStyle = '#73c7ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px + pw * 0.5, py + ph * 0.92, pw * 0.28, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
}

function drawND(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = '#0e1116';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#04070c';
  ctx.fillRect(x + 5, y + 5, w - 10, h - 10);

  const cx = x + w * 0.5;
  const cy = y + h * 0.76;
  ctx.strokeStyle = '#48d685';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.24, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#3399ff';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.4, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cyan flight plan route & magenta waypoints
  ctx.strokeStyle = '#3ef0d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 10, y + h * 0.48);
  ctx.lineTo(cx + 12, y + h * 0.24);
  ctx.stroke();
  ctx.fillStyle = '#ff57e8';
  ctx.fillRect(cx - 12, y + h * 0.46, 5, 5);
  ctx.fillRect(cx + 10, y + h * 0.22, 5, 5);
  // Top data row
  ctx.fillStyle = '#5ee69c';
  ctx.fillRect(x + 10, y + 12, 26, 4);
  ctx.fillStyle = '#6ec3ff';
  ctx.fillRect(x + w - 34, y + 12, 24, 4);
}

function drawEICAS(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = '#0e1116';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#05080d';
  ctx.fillRect(x + 5, y + 5, w - 10, h - 10);

  // 4 twin-engine dial arcs (TQ / ITT / NP / NH)
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const gx = x + w * (0.3 + col * 0.4);
      const gy = y + h * (0.32 + row * 0.34);
      ctx.strokeStyle = '#3c4959';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(gx, gy, 15, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();
      ctx.strokeStyle = row === 0 ? '#4be384' : '#f2b84b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(gx, gy, 15, Math.PI * 0.75, Math.PI * (1.7 + col * 0.1));
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx - 6, gy + 4, 12, 4);
    }
  }
  ctx.fillStyle = '#73c7ff';
  ctx.fillRect(x + 12, y + h - 22, w - 24, 5);
  ctx.fillStyle = '#4be384';
  ctx.fillRect(x + 12, y + h - 14, (w - 24) * 0.72, 4);
}

function getResources(): InteriorResources {
  if (cachedRes) return cachedRes;

  // 1. 6-Screen Glass Cockpit MIP LCD Texture (512x256)
  const [mipCanvas, mctx] = makeCanvas(512, 256);
  mctx.fillStyle = '#1b1f26';
  mctx.fillRect(0, 0, 512, 256);
  // Subtle panel bezel seams
  mctx.strokeStyle = '#2e3440';
  mctx.lineWidth = 2;
  mctx.strokeRect(2, 2, 508, 252);
  // 6 displays: Capt PFD, Capt ND, Upper EICAS, Lower EICAS, FO ND, FO PFD
  drawPFD(mctx, 10, 26, 78, 178);
  drawND(mctx, 94, 26, 78, 178);
  drawEICAS(mctx, 178, 26, 74, 114);
  drawEICAS(mctx, 178, 146, 74, 58);
  drawEICAS(mctx, 260, 26, 74, 114);
  drawND(mctx, 340, 26, 78, 178);
  drawPFD(mctx, 424, 26, 78, 178);
  // Status indicators along top strip
  for (let i = 0; i < 16; i++) {
    mctx.fillStyle = i % 5 === 0 ? '#ffaa33' : i % 3 === 0 ? '#3ee07c' : '#58a8ff';
    mctx.fillRect(16 + i * 30, 10, 14, 7);
  }
  const mipTex = new THREE.CanvasTexture(mipCanvas);
  mipTex.colorSpace = THREE.SRGBColorSpace;
  mipTex.anisotropy = 4;

  // 2. Overhead Switch & Circuit Breaker Panel (256x256)
  const [ovCanvas, octx] = makeCanvas(256, 256);
  octx.fillStyle = '#22262e';
  octx.fillRect(0, 0, 256, 256);
  octx.strokeStyle = '#404856';
  octx.lineWidth = 2;
  for (let c = 0; c < 4; c++) {
    octx.strokeRect(6 + c * 62, 8, 58, 240);
  }
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 12; c++) {
      const bx = 12 + c * 20;
      const by = 16 + r * 23;
      const hash = (r * 17 + c * 31) % 19;
      octx.fillStyle =
        hash === 0 ? '#f05248' : hash === 3 ? '#f5b842' : hash === 5 ? '#48df82' : hash % 4 === 0 ? '#cfd6de' : '#3a414d';
      octx.fillRect(bx, by, 10, 10);
      octx.fillStyle = '#14171c';
      octx.fillRect(bx + 12, by + 2, 4, 6);
    }
  }
  const overheadTex = new THREE.CanvasTexture(ovCanvas);
  overheadTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Center Pedestal FMS & Radio Stack (256x256)
  const [pedCanvas, pctx] = makeCanvas(256, 256);
  pctx.fillStyle = '#252a32';
  pctx.fillRect(0, 0, 256, 256);
  // Twin FMS MCDU screens
  pctx.fillStyle = '#070a0f';
  pctx.fillRect(14, 14, 104, 72);
  pctx.fillRect(138, 14, 104, 72);
  pctx.fillStyle = '#4ee094';
  for (let l = 0; l < 5; l++) {
    pctx.fillRect(22, 24 + l * 12, 68 - (l % 2) * 20, 4);
    pctx.fillRect(146, 24 + l * 12, 64 - (l % 2) * 18, 4);
  }
  // Alpha-numeric keypad buttons
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      pctx.fillStyle = '#3b424f';
      pctx.fillRect(16 + c * 17, 98 + r * 14, 12, 9);
      pctx.fillRect(140 + c * 17, 98 + r * 14, 12, 9);
    }
  }
  // Lower radio frequency LEDs
  pctx.fillStyle = '#080b10';
  pctx.fillRect(18, 198, 220, 42);
  pctx.fillStyle = '#ff9c33';
  pctx.fillRect(30, 208, 44, 10);
  pctx.fillRect(182, 208, 44, 10);
  pctx.fillStyle = '#5ee69c';
  pctx.fillRect(104, 208, 48, 10);
  pctx.fillStyle = '#cfd6de';
  for (let i = 0; i < 8; i++) pctx.fillRect(28 + i * 26, 226, 12, 8);
  const pedestalTex = new THREE.CanvasTexture(pedCanvas);
  pedestalTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Aviation Dark Slate-Blue Ribbed Carpet (256x256)
  const [capCanvas, cctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#252d3a';
  cctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 4) {
    cctx.fillStyle = x % 8 === 0 ? '#2b3544' : '#1f2733';
    cctx.fillRect(x, 0, 2, 256);
  }
  for (let i = 0; i < 1600; i++) {
    const px = (i * 83) % 256;
    const py = (i * 53) % 256;
    cctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    cctx.fillRect(px, py, 2, 2);
  }
  const carpetTex = new THREE.CanvasTexture(capCanvas);
  carpetTex.colorSpace = THREE.SRGBColorSpace;
  carpetTex.wrapS = THREE.RepeatWrapping;
  carpetTex.wrapT = THREE.RepeatWrapping;

  // 4b. Aviation Leather Grain & Stitch Bump + Roughness Maps (256x256)
  const [lbCanvas, lbctx] = makeCanvas(256, 256);
  const [lrCanvas, lrctx] = makeCanvas(256, 256);
  lbctx.fillStyle = '#808080';
  lbctx.fillRect(0, 0, 256, 256);
  lrctx.fillStyle = '#a8a8a8';
  lrctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const gx = (i * 67) % 256;
    const gy = (i * 43) % 256;
    const b = i % 2 === 0 ? '#969696' : '#6c6c6c';
    lbctx.fillStyle = b;
    lbctx.fillRect(gx, gy, 3, 2);
    lrctx.fillStyle = i % 3 === 0 ? '#909090' : '#bebebe';
    lrctx.fillRect(gx, gy, 3, 3);
  }
  // Subtle quilted center seam lines
  lbctx.strokeStyle = '#383838';
  lbctx.lineWidth = 2;
  for (const sx of [64, 128, 192]) {
    lbctx.beginPath(); lbctx.moveTo(sx, 0); lbctx.lineTo(sx, 256); lbctx.stroke();
  }
  const leatherBumpTex = new THREE.CanvasTexture(lbCanvas);
  leatherBumpTex.wrapS = THREE.RepeatWrapping;
  leatherBumpTex.wrapT = THREE.RepeatWrapping;
  const leatherRoughTex = new THREE.CanvasTexture(lrCanvas);
  leatherRoughTex.wrapS = THREE.RepeatWrapping;
  leatherRoughTex.wrapT = THREE.RepeatWrapping;

  // 5. Charcoal Sheepskin Pilot Seat Texture (128x128)
  const [shCanvas, sctx] = makeCanvas(128, 128);
  sctx.fillStyle = '#2b2e36';
  sctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const px = (i * 73) % 128;
    const py = (i * 41) % 128;
    const tone = i % 3 === 0 ? '#3c404a' : i % 3 === 1 ? '#23262d' : '#4a4f5b';
    sctx.fillStyle = tone;
    sctx.fillRect(px, py, 3, 3);
  }
  const sheepskinTex = new THREE.CanvasTexture(shCanvas);
  sheepskinTex.colorSpace = THREE.SRGBColorSpace;
  sheepskinTex.wrapS = THREE.RepeatWrapping;
  sheepskinTex.wrapT = THREE.RepeatWrapping;

  // 6. Forward Galley Brushed Aluminum Facade & Trolley Latches (256x256)
  const [galCanvas, gctx] = makeCanvas(256, 256);
  gctx.fillStyle = '#c8cdd4';
  gctx.fillRect(0, 0, 256, 256);
  gctx.strokeStyle = '#6c7480';
  gctx.lineWidth = 3;
  // Upper lockers
  for (let i = 0; i < 3; i++) {
    gctx.strokeRect(10 + i * 80, 12, 74, 60);
    gctx.fillStyle = '#3c424c';
    gctx.fillRect(42 + i * 80, 56, 12, 6);
  }
  // Mid coffee maker alcove
  gctx.fillStyle = '#282d36';
  gctx.fillRect(10, 82, 236, 56);
  gctx.fillStyle = '#9aa4b2';
  gctx.fillRect(24, 92, 54, 42);
  gctx.fillRect(92, 92, 54, 42);
  // Lower 3 catering trolley bays
  for (let i = 0; i < 3; i++) {
    const tx = 10 + i * 80;
    gctx.fillStyle = '#b4bcc6';
    gctx.fillRect(tx, 148, 72, 100);
    gctx.strokeStyle = '#555d68';
    gctx.strokeRect(tx, 148, 72, 100);
    gctx.fillStyle = '#2b303a';
    gctx.fillRect(tx + 22, 160, 28, 10);
    gctx.fillStyle = '#d9382e';
    gctx.fillRect(tx + 28, 178, 16, 6);
  }
  const galleyTex = new THREE.CanvasTexture(galCanvas);
  galleyTex.colorSpace = THREE.SRGBColorSpace;

  // 7. Armored Cockpit Security Door (256x256)
  const [drCanvas, dctx] = makeCanvas(256, 256);
  dctx.fillStyle = '#bcc2ca';
  dctx.fillRect(0, 0, 256, 256);
  dctx.strokeStyle = '#5c6470';
  dctx.lineWidth = 4;
  dctx.strokeRect(8, 8, 240, 240);
  // Peephole lens
  dctx.fillStyle = '#22262d';
  dctx.beginPath();
  dctx.arc(128, 66, 12, 0, Math.PI * 2);
  dctx.fill();
  dctx.fillStyle = '#486078';
  dctx.beginPath();
  dctx.arc(128, 66, 6, 0, Math.PI * 2);
  dctx.fill();
  // Keypad + green lock LED
  dctx.fillStyle = '#262b33';
  dctx.fillRect(58, 104, 30, 44);
  dctx.fillStyle = '#44e07c';
  dctx.fillRect(68, 110, 10, 5);
  // Handle plate
  dctx.fillStyle = '#6c7480';
  dctx.fillRect(184, 114, 34, 48);
  dctx.fillStyle = '#dce2e8';
  dctx.fillRect(172, 134, 36, 9);
  // Lower decompression louver grille
  dctx.fillStyle = '#737c88';
  for (let i = 0; i < 6; i++) {
    dctx.fillRect(46, 190 + i * 8, 164, 4);
  }
  const cockpitDoorTex = new THREE.CanvasTexture(drCanvas);
  cockpitDoorTex.colorSpace = THREE.SRGBColorSpace;

  cachedRes = {
    mipTex,
    overheadTex,
    pedestalTex,
    carpetTex,
    leatherBumpTex,
    leatherRoughTex,
    sheepskinTex,
    galleyTex,
    cockpitDoorTex,
    glareshieldMat: new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.85, metalness: 0.05 }),
    panelMetalMat: new THREE.MeshStandardMaterial({ color: 0x2c323c, roughness: 0.58, metalness: 0.28 }),
    mipMat: new THREE.MeshStandardMaterial({
      map: mipTex,
      emissiveMap: mipTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.82,
      roughness: 0.32,
      metalness: 0.1,
    }),
    overheadMat: new THREE.MeshStandardMaterial({
      map: overheadTex,
      emissiveMap: overheadTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.55,
      roughness: 0.52,
      metalness: 0.15,
    }),
    pedestalMat: new THREE.MeshStandardMaterial({
      map: pedestalTex,
      emissiveMap: pedestalTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.58,
      roughness: 0.45,
      metalness: 0.15,
    }),
    efbScreenMat: new THREE.MeshStandardMaterial({
      color: 0x0e1824,
      emissive: new THREE.Color(0x52a8e8),
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.1,
    }),
    carpetMat: new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.9, metalness: 0.02 }),
    pilotSeatFrameMat: new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.56, metalness: 0.24 }),
    sheepskinMat: new THREE.MeshStandardMaterial({ map: sheepskinTex, roughness: 0.96, metalness: 0.0 }),
    harnessMat: new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.8, metalness: 0.05 }),
    cabinLinerMat: new THREE.MeshStandardMaterial({
      color: 0xeae8e2,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    }),
    cabinLinerDoubleMat: new THREE.MeshStandardMaterial({
      color: 0xe8e6e0,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    binMat: new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.56, metalness: 0.04 }),
    paxLeatherMat: new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      bumpMap: leatherBumpTex,
      bumpScale: 0.012,
      roughnessMap: leatherRoughTex,
      roughness: 0.65,
      metalness: 0.06,
    }),
    headrestClothMat: new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.88, metalness: 0.0 }),
    seatBeltMat: new THREE.MeshStandardMaterial({ color: 0x8e96a2, roughness: 0.74, metalness: 0.15 }),
    aluminumTrimMat: new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 0.36, metalness: 0.55 }),
    chromeMat: new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.22, metalness: 0.72 }),
    galleyMat: new THREE.MeshStandardMaterial({ map: galleyTex, roughness: 0.48, metalness: 0.22 }),
    cockpitDoorMat: new THREE.MeshStandardMaterial({ map: cockpitDoorTex, roughness: 0.46, metalness: 0.25 }),
    lavWallMat: new THREE.MeshStandardMaterial({ color: 0xdfddd6, roughness: 0.65, metalness: 0.04 }),
    porcelainMat: new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.2, metalness: 0.04 }),
    mirrorMat: new THREE.MeshStandardMaterial({ color: 0x8fa8bc, roughness: 0.08, metalness: 0.78 }),
    windowRevealMat: new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.56, metalness: 0.04 }),
    windowGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0x6ea0c4,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    windowSkyMat: new THREE.MeshBasicMaterial({ color: 0xaed4f0 }),
    ledWarmMat: new THREE.MeshStandardMaterial({
      color: 0xfff5e0,
      emissive: new THREE.Color(0xfff2d6),
      emissiveIntensity: 1.2,
      roughness: 0.28,
    }),
    ledAisleMat: new THREE.MeshBasicMaterial({ color: 0xffe4a0 }),
    ledGreenMat: new THREE.MeshBasicMaterial({ color: 0x3ce07c }),
    accentRedMat: new THREE.MeshStandardMaterial({ color: 0xc8372d, roughness: 0.42, metalness: 0.08 }),
    accentAmberMat: new THREE.MeshStandardMaterial({ color: 0xe6a634, roughness: 0.42, metalness: 0.08 }),
    darkVentMat: new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.8, metalness: 0.1 }),
    mirrorFrameMat: new THREE.MeshStandardMaterial({ color: 0x58616e, roughness: 0.4, metalness: 0.4 }),
  };

  return cachedRes;
}

/**
 * Builds the complete modular ATR 72-600 interior strictly inside the existing hull:
 * - Flight Deck (glareshield, 6-LCD MIP, EFBs, overhead panel, center pedestal, yokes, pedals, sheepskin seats)
 * - Armored cockpit bulkhead & door
 * - Forward galley with 3 latched catering trolleys + FA jumpseat
 * - 56 passenger seats (14 rows × 2-2) batched in 4 InstancedMeshes
 * - Hull-conforming cream cabin liner, overhead stowage bins, warm LED cove strips, window reveals
 * - Carpeted floor with twin emergency aisle LED guide strips
 * - Rear bulkhead, compact aircraft lavatory (sink, mirror, toilet), and aft jumpseat alcove
 */
export function createATR72Interior(): THREE.Group {
  const res = getResources();
  const interiorRoot = new THREE.Group();
  interiorRoot.name = 'ATR72Interior';
  interiorRoot.userData['dynamic'] = true;

  const staticGroup = new THREE.Group();

  // ---------------------------------------------------------------------------
  // 11. Carpeted Floor & Twin Emergency Aisle LED Strips (built first as datum)
  // ---------------------------------------------------------------------------
  const floorMesh = new THREE.Mesh(buildTaperedFloorGeometry(5.96, -3.9, CABIN_FLOOR_Y, 0.06), res.carpetMat);
  floorMesh.receiveShadow = false;
  floorMesh.castShadow = false;
  staticGroup.add(floorMesh);

  for (const side of [-1, 1] as const) {
    const aisleLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 6.2), res.ledAisleMat);
    aisleLed.position.set(side * 0.125, CABIN_FLOOR_Y + 0.005, 0.25);
    staticGroup.add(aisleLed);
  }

  // ---------------------------------------------------------------------------
  // 10. Watertight Full-Height Inner Cabin Hull (EXACT inverse-superellipse + oval cutouts!)
  // ---------------------------------------------------------------------------
  // Solid forward & aft sections overlapping generously with bulkhead & window bays
  const fwdLiner = new THREE.Mesh(buildCabinLinerGeometry(4.74, 3.62, 0.036), res.cabinLinerMat);
  const aftLiner = new THREE.Mesh(buildCabinLinerGeometry(-2.82, -3.96, 0.036), res.cabinLinerMat);
  // Continuous upper curved wall + ceiling arch overlapping down to y = 1.82
  const upperArchLiner = new THREE.Mesh(
    buildLinerArcBandGeometry(3.7, -2.9, 0, 1.82, 2.55, 0.036, 18, 32),
    res.cabinLinerMat,
  );
  fwdLiner.castShadow = false; fwdLiner.receiveShadow = false;
  aftLiner.castShadow = false; aftLiner.receiveShadow = false;
  upperArchLiner.castShadow = false; upperArchLiner.receiveShadow = false;
  staticGroup.add(fwdLiner, aftLiner, upperArchLiner);

  // Continuous lower curved sidewall overlapping up to y = 1.46 + TRUE oval window bay panels
  for (const side of [-1, 1] as const) {
    const lowerWall = new THREE.Mesh(
      buildLinerArcBandGeometry(3.7, -2.9, side, CABIN_FLOOR_Y - 0.04, 1.46, 0.036, 18, 12),
      res.cabinLinerMat,
    );
    lowerWall.castShadow = false;
    lowerWall.receiveShadow = false;
    staticGroup.add(lowerWall);

    // 16 curved wall bay panels per side, each punched with a TRUE oval cutout matching window wz
    for (let i = 0; i < 16; i++) {
      const wz = 3.55 - i * 0.42;
      const bayWall = new THREE.Mesh(
        buildCurvedWindowBayWall(wz, side, 0.036),
        res.cabinLinerMat,
      );
      bayWall.castShadow = false;
      bayWall.receiveShadow = false;
      staticGroup.add(bayWall);
    }

    // Small infill piers sealing end transitions between bay 0 (3.765) and fwdLiner / bay 15 (-2.965) and aftLiner
    const leadSeal = new THREE.Mesh(
      buildLinerArcBandGeometry(3.76, 3.62, side, 1.44, 1.84, 0.036, 1, 6),
      res.cabinLinerMat,
    );
    const tailSeal = new THREE.Mesh(
      buildLinerArcBandGeometry(-2.82, -2.96, side, 1.44, 1.84, 0.036, 1, 6),
      res.cabinLinerMat,
    );
    staticGroup.add(leadSeal, tailSeal);
  }

  // Cockpit Interior Shell (z ∈ [4.66, 6.08]) with open panoramic windshield (y ∈ [1.635, 1.975])
  const cockpitHeadliner = new THREE.Mesh(
    buildLinerArcBandGeometry(6.0, 4.66, 0, 1.975, 2.55, 0.04, 10, 22),
    res.binMat,
  );
  cockpitHeadliner.castShadow = false;
  cockpitHeadliner.receiveShadow = false;
  staticGroup.add(cockpitHeadliner);

  for (const side of [-1, 1] as const) {
    const ckLower = new THREE.Mesh(
      buildLinerArcBandGeometry(6.08, 4.66, side, CABIN_FLOOR_Y - 0.01, 1.635, 0.04, 10, 10),
      res.pilotSeatFrameMat,
    );
    ckLower.castShadow = false;
    ckLower.receiveShadow = false;
    staticGroup.add(ckLower);

    // Interior A-pillar framing front windshield from side quarter window
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.44, 0.038), res.glareshieldMat);
    aPillar.position.set(side * 0.56, 1.805, 5.84);
    aPillar.rotation.x = -0.68;
    aPillar.rotation.z = side * 0.16;
    staticGroup.add(aPillar);

    // Rear side-window post at z = 5.26 tying headliner to lower sidewall console
    const hwRear = innerHalfWidthAt(5.26, 1.8, 0.048);
    const rearPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.37, 0.048), res.glareshieldMat);
    rearPost.position.set(side * hwRear, 1.805, 5.26);
    staticGroup.add(rearPost);

    // Upper brow side bar above side cockpit window
    const browSide = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.56), res.glareshieldMat);
    browSide.position.set(side * 0.67, 1.97, 5.52);
    browSide.rotation.y = side * 0.24;
    staticGroup.add(browSide);
  }
  // Center windshield divider mullion & upper windshield brow arch
  const centerPost = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.52, 0.036), res.glareshieldMat);
  centerPost.position.set(0, 1.81, 6.12);
  centerPost.rotation.x = -0.82;
  const frontBrow = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.03, 0.04), res.glareshieldMat);
  frontBrow.position.set(0, 1.985, 5.88);
  staticGroup.add(centerPost, frontBrow);

  // Subtle sculpted overhead stowage bins + warm LED cove lighting (passenger cabin z ∈ [-2.95, 3.85])
  const binLen = 6.8;
  const binZ = 0.45;
  for (const side of [-1, 1] as const) {
    // Upper luggage bin body tucked strictly inside hull curve (y=1.94..2.22, |x| in [0.27..0.64])
    const binBox = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.26, binLen), res.binMat);
    binBox.position.set(side * 0.46, 2.09, binZ);
    binBox.rotation.z = side * 0.3;
    staticGroup.add(binBox);

    // Brushed aluminum latch trim strip along bin front face
    const latchBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, binLen - 0.12), res.aluminumTrimMat);
    latchBar.position.set(side * 0.305, 2.01, binZ);
    staticGroup.add(latchBar);

    // Overhead warm LED cove strip (indirect ceiling wash)
    const upperLed = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, binLen), res.ledWarmMat);
    upperLed.position.set(side * 0.23, 2.29, binZ);
    staticGroup.add(upperLed);

    // Under-bin PSU warm reading strip
    const lowerLed = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, binLen), res.ledWarmMat);
    lowerLed.position.set(side * 0.56, 1.94, binZ);
    staticGroup.add(lowerLed);

    // Cabin dado sidewall kick panel
    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 7.6), res.lavWallMat);
    dado.position.set(side * 0.78, 1.12, 0.5);
    dado.rotation.z = -side * 0.24;
    staticGroup.add(dado);
  }

  // Central ceiling soffit panel + warm center ceiling wash strip + metallic seat-track rails
  const ceilCenter = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 7.6), res.binMat);
  ceilCenter.position.set(0, 2.38, 0.6);
  const centerLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.016, 7.0), res.ledWarmMat);
  centerLed.position.set(0, 2.362, 0.45);
  staticGroup.add(ceilCenter, centerLed);
  for (const tx of [-0.66, -0.34, 0.34, 0.66]) {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 6.9), res.aluminumTrimMat);
    track.position.set(tx, CABIN_FLOOR_Y + 0.004, 0.35);
    staticGroup.add(track);
  }

  // ---------------------------------------------------------------------------
  // 1. Flight Deck: Glareshield, 6-LCD MIP, EFB Tablets & Sidewall Consoles
  // ---------------------------------------------------------------------------
  // Cockpit base console / nose footwell bulkhead
  const mipBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.56, 0.26), res.glareshieldMat);
  mipBase.position.set(0, 1.24, 5.75);
  staticGroup.add(mipBase);

  // Main Instrument Panel housing (strictly <= 1.08m wide at z=5.66, y<=1.62)
  const mipHousing = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.29, 0.14), res.panelMetalMat);
  mipHousing.position.set(0, 1.46, 5.66);
  mipHousing.rotation.x = -0.14;
  staticGroup.add(mipHousing);

  // Glowing 6-screen glass cockpit LCD display plane
  const mipScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.24), res.mipMat);
  mipScreen.position.set(0, 1.46, 5.586);
  mipScreen.rotation.y = Math.PI;
  mipScreen.rotation.x = 0.14;
  staticGroup.add(mipScreen);

  // Curved anti-glare glareshield hood overhanging the displays
  const glareHood = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.042, 0.24), res.glareshieldMat);
  glareHood.position.set(0, 1.615, 5.67);
  staticGroup.add(glareHood);

  // Side EFB tablets & angled sidewall armrest consoles
  for (const side of [-1, 1] as const) {
    const sideConsole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.86), res.panelMetalMat);
    sideConsole.position.set(side * 0.61, 1.18, 5.25);
    staticGroup.add(sideConsole);

    const efbMount = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.015), res.efbScreenMat);
    efbMount.position.set(side * 0.59, 1.54, 5.44);
    efbMount.rotation.y = side * -1.15;
    staticGroup.add(efbMount);
  }

  // ---------------------------------------------------------------------------
  // 2. Center Pedestal & Throttle Quadrant (z ∈ [4.95, 5.58])
  // ---------------------------------------------------------------------------
  const pedestalBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.66), res.panelMetalMat);
  pedestalBody.position.set(0, 1.11, 5.26);
  staticGroup.add(pedestalBody);

  const pedFace = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.42), res.pedestalMat);
  pedFace.position.set(0, 1.285, 5.23);
  pedFace.rotation.x = -Math.PI / 2;
  staticGroup.add(pedFace);

  // Dual Power (Throttle) Levers + Dual Condition Levers + Flap Lever + Trim Wheel
  for (const lx of [-0.045, -0.015] as const) {
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.12, 0.018), res.aluminumTrimMat);
    lever.position.set(lx, 1.34, 5.42);
    lever.rotation.x = -0.35;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.026, 8), res.glareshieldMat);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(lx, 1.39, 5.44);
    staticGroup.add(lever, knob);
  }
  for (const cx of [0.02, 0.048] as const) {
    const condLever = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.095, 0.014), res.panelMetalMat);
    condLever.position.set(cx, 1.33, 5.38);
    condLever.rotation.x = -0.22;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.02), res.accentRedMat);
    collar.position.set(cx, 1.375, 5.39);
    staticGroup.add(condLever, collar);
  }
  // White flap lever & fire handles
  const flapLever = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.016), res.headrestClothMat);
  flapLever.position.set(0.082, 1.32, 5.34);
  staticGroup.add(flapLever);
  const trimWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.016, 12), res.glareshieldMat);
  trimWheel.rotation.z = Math.PI / 2;
  trimWheel.position.set(-0.126, 1.21, 5.28);
  staticGroup.add(trimWheel);

  // ---------------------------------------------------------------------------
  // 3. Angled Overhead Switch & Circuit-Breaker Panel (y = 2.08, z = 5.30)
  // ---------------------------------------------------------------------------
  const ovBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), res.glareshieldMat);
  ovBox.position.set(0, 2.08, 5.3);
  ovBox.rotation.x = 0.28;
  staticGroup.add(ovBox);

  const ovFace = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.4), res.overheadMat);
  ovFace.position.set(0, 2.048, 5.29);
  ovFace.rotation.x = Math.PI / 2 + 0.28;
  staticGroup.add(ovFace);

  // ---------------------------------------------------------------------------
  // 4. Dual W-Shaped Control Yokes & Rudder Pedals
  // ---------------------------------------------------------------------------
  for (const side of [-1, 1] as const) {
    const px = side * 0.32;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 10), res.pilotSeatFrameMat);
    col.position.set(px, 1.15, 5.44);
    col.rotation.x = 0.14;
    staticGroup.add(col);

    // W-shaped yoke crossbar & twin grip horns
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.028), res.glareshieldMat);
    hub.position.set(px, 1.35, 5.41);
    staticGroup.add(hub);
    for (const hs of [-1, 1] as const) {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.11, 0.026), res.glareshieldMat);
      horn.position.set(px + hs * 0.085, 1.39, 5.41);
      horn.rotation.z = -hs * 0.18;
      staticGroup.add(horn);
    }

    // Twin metallic rudder pedals in footwell
    for (const rOff of [-0.055, 0.055] as const) {
      const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.015), res.aluminumTrimMat);
      pedal.position.set(px + rOff, 1.04, 5.66);
      pedal.rotation.x = -0.35;
      staticGroup.add(pedal);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Captain & First Officer Ergonomic Sheepskin Seats (x = ±0.32, z = 5.04)
  // ---------------------------------------------------------------------------
  for (const side of [-1, 1] as const) {
    const sx = side * 0.32;
    const sz = 5.04;

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.34), res.aluminumTrimMat);
    rail.position.set(sx, CABIN_FLOOR_Y + 0.02, sz);
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.19, 0.2), res.pilotSeatFrameMat);
    pedestal.position.set(sx, CABIN_FLOOR_Y + 0.13, sz);
    const panFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.31), res.pilotSeatFrameMat);
    panFrame.position.set(sx, 1.18, sz + 0.04);
    const panCushion = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.055, 0.28), res.sheepskinMat);
    panCushion.position.set(sx, 1.22, sz + 0.04);
    const backFrame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.44, 0.055), res.pilotSeatFrameMat);
    backFrame.position.set(sx, 1.44, sz - 0.11);
    backFrame.rotation.x = -0.14;
    const backCushion = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.4, 0.045), res.sheepskinMat);
    backCushion.position.set(sx, 1.44, sz - 0.075);
    backCushion.rotation.x = -0.14;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.065), res.pilotSeatFrameMat);
    headrest.position.set(sx, 1.72, sz - 0.13);

    staticGroup.add(rail, pedestal, panFrame, panCushion, backFrame, backCushion, headrest);

    // Folding armrests + 4-point harness straps + silver buckle
    for (const aSide of [-1, 1] as const) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.22), res.pilotSeatFrameMat);
      arm.position.set(sx + aSide * 0.168, 1.32, sz + 0.01);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.34, 0.01), res.harnessMat);
      strap.position.set(sx + aSide * 0.075, 1.42, sz - 0.046);
      strap.rotation.x = -0.14;
      staticGroup.add(arm, strap);
    }
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.016), res.chromeMat);
    buckle.position.set(sx, 1.255, sz - 0.01);
    staticGroup.add(buckle);
  }

  // ---------------------------------------------------------------------------
  // 6. Flush Watertight Cockpit Bulkhead & Armored Security Door (z = 4.66)
  // ---------------------------------------------------------------------------
  // Expanded margin=0.022 embeds rim 14mm behind the 0.036 inner cabin shell (ZERO grass gap!)
  const cockpitBulkheadGeo = new THREE.ShapeGeometry(createBulkheadShape(4.66, CABIN_FLOOR_Y - 0.04, 0.022, 64));
  const cockpitBulkhead = new THREE.Mesh(cockpitBulkheadGeo, res.cabinLinerDoubleMat);
  cockpitBulkhead.position.z = 4.66;
  staticGroup.add(cockpitBulkhead);

  const armoredDoor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.18, 0.045), res.cockpitDoorMat);
  armoredDoor.position.set(-0.04, CABIN_FLOOR_Y + 0.59, 4.645);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.22, 0.03), res.aluminumTrimMat);
  doorFrame.position.set(-0.04, CABIN_FLOOR_Y + 0.61, 4.65);
  staticGroup.add(doorFrame, armoredDoor);

  // ---------------------------------------------------------------------------
  // 7. Forward Starboard Galley, Metallic Coffee Makers & 3 Catering Trolleys
  // ---------------------------------------------------------------------------
  const galleyCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.06, 0.78), res.galleyMat);
  galleyCabinet.position.set(0.48, CABIN_FLOOR_Y + 0.53, 4.18);
  const galleyCounter = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.78), res.aluminumTrimMat);
  galleyCounter.position.set(0.47, CABIN_FLOOR_Y + 0.49, 4.18);
  const galleyLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.7), res.ledWarmMat);
  galleyLed.position.set(0.28, CABIN_FLOOR_Y + 0.98, 4.18);
  staticGroup.add(galleyCabinet, galleyCounter, galleyLed);

  // Dual 3D metallic coffee makers seated on galley alcove counter
  for (const cz of [4.04, 4.24] as const) {
    const brewer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.13), res.chromeMat);
    brewer.position.set(0.36, CABIN_FLOOR_Y + 0.6, cz);
    const carafe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.095, 10), res.darkVentMat);
    carafe.position.set(0.31, CABIN_FLOOR_Y + 0.555, cz);
    const pwrLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.025), res.accentAmberMat);
    pwrLed.position.set(0.288, CABIN_FLOOR_Y + 0.665, cz);
    staticGroup.add(brewer, carafe, pwrLed);
  }
  // 3D metallic upper locker latches
  for (const lz of [3.96, 4.18, 4.4] as const) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.025, 0.045), res.chromeMat);
    latch.position.set(0.295, CABIN_FLOOR_Y + 0.84, lz);
    staticGroup.add(latch);
  }

  // ---------------------------------------------------------------------------
  // 8. Detailed Folding Forward Port FA Jumpseat & Intercom Cradle
  // ---------------------------------------------------------------------------
  const jumpWallFrame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.035), res.aluminumTrimMat);
  jumpWallFrame.position.set(-0.56, CABIN_FLOOR_Y + 0.48, 4.61);
  const jumpBackGeo = new THREE.BoxGeometry(0.24, 0.44, 0.045);
  const jumpBack = new THREE.Mesh(jumpBackGeo, res.paxLeatherMat);
  jumpBack.position.set(-0.56, CABIN_FLOOR_Y + 0.52, 4.57);
  jumpBack.rotation.x = 0.05;
  const jumpPan = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.21), res.paxLeatherMat);
  jumpPan.position.set(-0.56, CABIN_FLOOR_Y + 0.285, 4.46);
  const jumpHead = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.055, 12), res.paxLeatherMat);
  jumpHead.rotation.x = Math.PI / 2;
  jumpHead.position.set(-0.56, CABIN_FLOOR_Y + 0.81, 4.57);
  const jumpAnti = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.018), res.headrestClothMat);
  jumpAnti.position.set(-0.56, CABIN_FLOOR_Y + 0.81, 4.535);
  staticGroup.add(jumpWallFrame, jumpBack, jumpPan, jumpHead, jumpAnti);

  // Twin 4-point FA harness shoulder straps + central chrome buckle
  for (const hs of [-1, 1] as const) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.38, 0.012), res.harnessMat);
    strap.position.set(-0.56 + hs * 0.065, CABIN_FLOOR_Y + 0.52, 4.54);
    strap.rotation.x = 0.05;
    staticGroup.add(strap);
  }
  const jumpBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.018), res.chromeMat);
  jumpBuckle.position.set(-0.56, CABIN_FLOOR_Y + 0.34, 4.53);
  // Sculpted intercom cradle & handset mounted beside door frame
  const icCradle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.15, 0.026), res.aluminumTrimMat);
  icCradle.position.set(-0.35, CABIN_FLOOR_Y + 0.66, 4.62);
  const icHandset = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.13, 0.022), res.darkVentMat);
  icHandset.position.set(-0.35, CABIN_FLOOR_Y + 0.66, 4.6);
  staticGroup.add(jumpBuckle, icCradle, icHandset);

  // ---------------------------------------------------------------------------
  // 12. Aft Bulkhead, Rear Compact Lavatory & Aft Crew Alcove (z ∈ [-3.9, -3.12])
  // ---------------------------------------------------------------------------
  // Aft divider bulkhead with left-offset doorway arch gap
  const aftWallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.04), res.lavWallMat);
  aftWallLeft.position.set(-0.54, CABIN_FLOOR_Y + 0.575, -3.12);
  const aftWallRight = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.15, 0.04), res.lavWallMat);
  aftWallRight.position.set(0.38, CABIN_FLOOR_Y + 0.575, -3.12);
  staticGroup.add(aftWallLeft, aftWallRight);

  // Compact Starboard Aircraft Lavatory (x ∈ [0.06, 0.68], z ∈ [-3.78, -3.16])
  const lavSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.08, 0.64), res.lavWallMat);
  lavSideWall.position.set(0.06, CABIN_FLOOR_Y + 0.54, -3.45);
  const lavVanity = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.34), res.lavWallMat);
  lavVanity.position.set(0.52, CABIN_FLOOR_Y + 0.25, -3.32);
  const lavSink = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.03, 12), res.aluminumTrimMat);
  lavSink.position.set(0.49, CABIN_FLOOR_Y + 0.51, -3.32);
  const lavFaucet = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.045), res.chromeMat);
  lavFaucet.position.set(0.56, CABIN_FLOOR_Y + 0.54, -3.32);
  const lavMirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.28, 0.28), res.mirrorFrameMat);
  lavMirrorFrame.position.set(0.635, CABIN_FLOOR_Y + 0.78, -3.32);
  const lavMirror = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), res.mirrorMat);
  lavMirror.position.set(0.625, CABIN_FLOOR_Y + 0.78, -3.32);
  lavMirror.rotation.y = -Math.PI / 2;
  const toiletBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.28, 12), res.porcelainMat);
  toiletBase.position.set(0.4, CABIN_FLOOR_Y + 0.14, -3.62);
  const toiletTank = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.1), res.porcelainMat);
  toiletTank.position.set(0.4, CABIN_FLOOR_Y + 0.34, -3.72);
  const toiletLid = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.025, 12), res.porcelainMat);
  toiletLid.position.set(0.4, CABIN_FLOOR_Y + 0.295, -3.62);
  const lavLed = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.014, 0.06), res.ledWarmMat);
  lavLed.position.set(0.36, CABIN_FLOOR_Y + 1.06, -3.45);
  staticGroup.add(
    lavSideWall,
    lavVanity,
    lavSink,
    lavFaucet,
    lavMirrorFrame,
    lavMirror,
    toiletBase,
    toiletTank,
    toiletLid,
    lavLed,
  );

  // Port Aft Crew Jumpseat & Beverage Cart Alcove
  const aftJumpBack = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.44, 0.045), res.paxLeatherMat);
  aftJumpBack.position.set(-0.34, CABIN_FLOOR_Y + 0.46, -3.74);
  const aftJumpPan = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.045, 0.2), res.paxLeatherMat);
  aftJumpPan.position.set(-0.34, CABIN_FLOOR_Y + 0.25, -3.63);
  const aftCart = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.32), res.galleyMat);
  aftCart.position.set(-0.46, CABIN_FLOOR_Y + 0.28, -3.38);
  staticGroup.add(aftJumpBack, aftJumpPan, aftCart);

  // Rear Pressure Bulkhead sealing the cabin flush behind liner at z = -3.90
  const rearBulkheadGeo = new THREE.ShapeGeometry(createBulkheadShape(-3.9, CABIN_FLOOR_Y - 0.04, 0.022, 64));
  const rearBulkhead = new THREE.Mesh(rearBulkheadGeo, res.cabinLinerDoubleMat);
  rearBulkhead.position.z = -3.9;
  staticGroup.add(rearBulkhead);

  // Subtle green exit placard above forward bulkhead door
  const exitSign = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.015), res.ledGreenMat);
  exitSign.position.set(-0.04, CABIN_FLOOR_Y + 1.28, 4.62);
  staticGroup.add(exitSign);

  // ---------------------------------------------------------------------------
  // 9. 56 Sculpted Ergonomic Passenger Seats (14 rows × 4, ExtrudeGeometry!)
  // ---------------------------------------------------------------------------
  const rows = 14;
  const cols = [-0.57, -0.25, 0.25, 0.57] as const;
  const seatCount = rows * cols.length;
  const seatPitch = 0.45;
  const firstRowZ = 3.22;

  const sculptedSeatGeo = buildSculptedSeatGeometry();
  const antiGeo = buildAntimacassarGeometry();
  const frameLegGeo = new THREE.BoxGeometry(0.21, 0.215, 0.032);
  const armrestGeo = new THREE.BoxGeometry(0.03, 0.028, 0.21);
  const trayGeo = new THREE.BoxGeometry(0.195, 0.138, 0.014);
  const beltGeo = new THREE.BoxGeometry(0.165, 0.014, 0.042);

  const paxSeatMesh = new THREE.InstancedMesh(sculptedSeatGeo, res.paxLeatherMat, seatCount);
  const paxHeadrestMesh = new THREE.InstancedMesh(antiGeo, res.headrestClothMat, seatCount);
  const paxFrameMesh = new THREE.InstancedMesh(frameLegGeo, res.aluminumTrimMat, seatCount);
  const paxArmMesh = new THREE.InstancedMesh(armrestGeo, res.pilotSeatFrameMat, seatCount);
  const paxTrayMesh = new THREE.InstancedMesh(trayGeo, res.binMat, seatCount);
  const paxBeltMesh = new THREE.InstancedMesh(beltGeo, res.seatBeltMat, seatCount);

  for (const im of [paxSeatMesh, paxHeadrestMesh, paxFrameMesh, paxArmMesh, paxTrayMesh, paxBeltMesh]) {
    im.castShadow = false;
    im.receiveShadow = false;
  }

  const dummy = new THREE.Object3D();
  let sIdx = 0;
  for (let r = 0; r < rows; r++) {
    const rz = firstRowZ - r * seatPitch;
    for (let c = 0; c < cols.length; c++) {
      const rx = cols[c]!;

      // Sculpted ergonomic seat shell (cushion + lumbar backrest + crown)
      dummy.position.set(rx, CABIN_FLOOR_Y, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      paxSeatMesh.setMatrixAt(sIdx, dummy.matrix);

      // Draped white antimacassar cloth cap
      paxHeadrestMesh.setMatrixAt(sIdx, dummy.matrix);

      // Brushed aluminum twin-leg pedestal frame
      dummy.position.set(rx, CABIN_FLOOR_Y + 0.108, rz - 0.025);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      paxFrameMesh.setMatrixAt(sIdx, dummy.matrix);

      // Rounded folding armrest on outer/aisle side
      const armSide = c === 0 || c === 2 ? -1 : 1;
      dummy.position.set(rx + armSide * 0.128, CABIN_FLOOR_Y + 0.36, rz - 0.01);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      paxArmMesh.setMatrixAt(sIdx, dummy.matrix);

      // Recessed rear seatback tray table (visible looking forward down cabin)
      dummy.position.set(rx, CABIN_FLOOR_Y + 0.44, rz - 0.172);
      dummy.rotation.set(-0.19, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      paxTrayMesh.setMatrixAt(sIdx, dummy.matrix);

      // Seatbelt strap resting across scooped cushion
      dummy.position.set(rx, CABIN_FLOOR_Y + 0.282, rz - 0.005);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      paxBeltMesh.setMatrixAt(sIdx, dummy.matrix);

      sIdx++;
    }
  }
  for (const im of [paxSeatMesh, paxHeadrestMesh, paxFrameMesh, paxArmMesh, paxTrayMesh, paxBeltMesh]) {
    im.instanceMatrix.needsUpdate = true;
  }

  // 16 Flush Embedded Beveled Oval Window Reveals + Semi-Transparent Tinted Glass Panes per side
  const ovalBezelGeo = buildOvalBezelGeometry();
  const ovalGlassShape = new THREE.Shape();
  ovalGlassShape.absellipse(0, 0, 0.072, 0.112, 0, Math.PI * 2, false, 0);
  const ovalGlassGeo = new THREE.ShapeGeometry(ovalGlassShape, 18);

  const winRevealMesh = new THREE.InstancedMesh(ovalBezelGeo, res.windowRevealMat, 32);
  const winGlassMesh = new THREE.InstancedMesh(ovalGlassGeo, res.windowGlassMat, 32);
  winRevealMesh.castShadow = false;
  winRevealMesh.receiveShadow = false;
  winGlassMesh.castShadow = false;
  winGlassMesh.receiveShadow = false;

  let wIdx = 0;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 16; i++) {
      const wz = 3.55 - i * 0.42;
      const hw = innerHalfWidthAt(wz, 1.64, 0.036);
      dummy.position.set(side * (hw - 0.004), 1.64, wz);
      dummy.rotation.set(0, side === 1 ? -Math.PI / 2 : Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      winRevealMesh.setMatrixAt(wIdx, dummy.matrix);

      dummy.position.set(side * (hw + 0.004), 1.64, wz);
      dummy.updateMatrix();
      winGlassMesh.setMatrixAt(wIdx, dummy.matrix);
      wIdx++;
    }
  }
  winRevealMesh.instanceMatrix.needsUpdate = true;
  winGlassMesh.instanceMatrix.needsUpdate = true;

  // 3 Low-Range Warm Interior PointLights (zero cost when interiorRoot.visible === false!)
  const cockpitLight = new THREE.PointLight(0xfff0d4, 0.8, 8, 2);
  cockpitLight.position.set(0, 1.98, 5.25);
  const fwdCabinLight = new THREE.PointLight(0xfff0d4, 0.8, 8, 2);
  fwdCabinLight.position.set(0, 2.18, 1.65);
  const aftCabinLight = new THREE.PointLight(0xfff0d4, 0.8, 8, 2);
  aftCabinLight.position.set(0, 2.18, -1.65);

  optimizeStaticGroup(staticGroup);
  interiorRoot.add(
    staticGroup,
    cockpitLight,
    fwdCabinLight,
    aftCabinLight,
    paxSeatMesh,
    paxHeadrestMesh,
    paxFrameMesh,
    paxArmMesh,
    paxTrayMesh,
    paxBeltMesh,
    winRevealMesh,
    winGlassMesh,
  );

  return interiorRoot;
}
