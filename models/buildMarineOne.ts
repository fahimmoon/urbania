// @ts-nocheck
import * as THREE from 'three';
import type { MarineOneMaterials } from './materials';

export interface MarineOneRig {
  root: THREE.Group;
  dispose: () => void;
}

interface FuselageStation {
  z: number;
  yBot: number;
  yMid: number; // Waistline height — shared continuously from nose through cabin (zero seam!)
  yTop: number;
  ySplit: number; // White Top boundary height
  halfW: number;
  chine: number;
  power: number;
}

/**
 * Unified fuselage stations from nose tip (z = 5.32) seamlessly back to tail boom join (z = -5.35).
 * Stations 0..5 form the forward green nose/cockpit tub (yTop <= 2.04);
 * Station 6 (z = 2.98) is the exact cabin start where lower boat-hull continues unbroken
 * while the upper cabin green flank & White Top crown rise cleanly with C1 vertical tangency.
 */
const HULL_STATIONS: FuselageStation[] = [
  // 0..5: Forward nose & lower cockpit tub (indices 0..6 form the nose deck; 0..14 form ONE continuous lower hull!)
  { z: 5.32, yBot: 1.44, yMid: 1.50, yTop: 1.56, ySplit: 1.56, halfW: 0.05, chine: 0.08, power: 2.0 },
  { z: 5.16, yBot: 1.22, yMid: 1.54, yTop: 1.78, ySplit: 1.78, halfW: 0.44, chine: 0.22, power: 2.2 },
  { z: 4.86, yBot: 1.0,  yMid: 1.66, yTop: 1.94, ySplit: 1.94, halfW: 0.78, chine: 0.36, power: 2.5 },
  { z: 4.48, yBot: 0.84, yMid: 1.84, yTop: 2.02, ySplit: 2.02, halfW: 0.98, chine: 0.46, power: 2.9 },
  { z: 4.10, yBot: 0.75, yMid: 1.98, yTop: 2.04, ySplit: 2.04, halfW: 1.08, chine: 0.50, power: 3.3 },
  { z: 3.55, yBot: 0.72, yMid: 2.02, yTop: 2.04, ySplit: 2.04, halfW: 1.12, chine: 0.52, power: 3.5 },
  // 6..14: Main executive cabin & rear boat-hull taper (exact shared lower hull at z = 2.98!)
  { z: 2.98, yBot: 0.72, yMid: 2.02, yTop: 2.99, ySplit: 2.48, halfW: 1.13, chine: 0.52, power: 3.6 },
  { z: 2.40, yBot: 0.72, yMid: 2.02, yTop: 2.99, ySplit: 2.48, halfW: 1.13, chine: 0.52, power: 3.6 },
  { z: 1.30, yBot: 0.72, yMid: 2.02, yTop: 2.99, ySplit: 2.48, halfW: 1.13, chine: 0.52, power: 3.6 },
  { z: 0.00, yBot: 0.72, yMid: 2.02, yTop: 2.99, ySplit: 2.48, halfW: 1.13, chine: 0.52, power: 3.6 },
  { z: -1.75, yBot: 0.74, yMid: 2.02, yTop: 2.97, ySplit: 2.48, halfW: 1.12, chine: 0.50, power: 3.4 },
  { z: -2.95, yBot: 0.84, yMid: 2.04, yTop: 2.93, ySplit: 2.48, halfW: 1.06, chine: 0.46, power: 3.1 },
  { z: -3.95, yBot: 1.10, yMid: 2.08, yTop: 2.86, ySplit: 2.48, halfW: 0.90, chine: 0.38, power: 2.7 },
  { z: -4.75, yBot: 1.52, yMid: 2.16, yTop: 2.78, ySplit: 2.48, halfW: 0.68, chine: 0.28, power: 2.3 },
  { z: -5.35, yBot: 1.88, yMid: 2.26, yTop: 2.72, ySplit: 2.49, halfW: 0.52, chine: 0.18, power: 2.1 },
];

const CABIN_START_IDX = 6; // z = 2.98

function sampleHullPoint(st: FuselageStation, phi: number): [number, number] {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const exp = 2 / st.power;

  const sx = Math.sign(c) * Math.pow(Math.abs(c), exp);
  const sy = Math.sign(s) * Math.pow(Math.abs(s), exp);

  const halfH = s >= 0 ? st.yTop - st.yMid : st.yMid - st.yBot;
  let x = sx * st.halfW;
  let y = st.yMid + sy * halfH;

  if (s < 0) {
    const bellyFactor = Math.abs(s);
    const chinePull = st.chine * 0.16 * bellyFactor * bellyFactor;
    x *= 1 - chinePull;
    y -= st.chine * 0.04 * Math.pow(bellyFactor, 4);
  }

  return [x, y];
}

function getSplitPhi(st: FuselageStation): number {
  const upperH = Math.max(0.001, st.yTop - st.yMid);
  const norm = THREE.MathUtils.clamp((st.ySplit - st.yMid) / upperH, 0.02, 0.96);
  const sy = Math.pow(norm, st.power * 0.5);
  return Math.asin(THREE.MathUtils.clamp(sy, 0.02, 0.97));
}

function buildArcLoft(
  stations: FuselageStation[],
  phiStartFn: (idx: number) => number,
  phiEndFn: (idx: number) => number,
  radialSteps: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    const u = i / Math.max(1, stations.length - 1);
    const pStart = phiStartFn(i);
    const pEnd = phiEndFn(i);
    for (let j = 0; j <= radialSteps; j++) {
      const t = j / radialSteps;
      const phi = THREE.MathUtils.lerp(pStart, pEnd, t);
      const [x, y] = sampleHullPoint(st, phi);
      positions.push(x, y, st.z);
      uvs.push(u, t);
    }
  }

  const stride = radialSteps + 1;
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < radialSteps; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildFuselageShells(segmentsPerSide = 28): {
  lowerHullGeo: THREE.BufferGeometry;
  noseDeckGeo: THREE.BufferGeometry;
  cabinGreenPortGeo: THREE.BufferGeometry;
  cabinGreenStbdGeo: THREE.BufferGeometry;
  upperWhiteGeo: THREE.BufferGeometry;
  portSplitCurve: THREE.Vector3[];
  starboardSplitCurve: THREE.Vector3[];
} {
  // 1. ONE single unbroken green lower boat-hull from nose tip (z = 5.32) to tail join (z = -5.35)!
  // Runs from Starboard waist (phi = PI) under the keel (3*PI/2) to Port waist (phi = 2*PI).
  // Eliminates any step, shading crease, or gap at z = 2.98!
  const lowerHullGeo = buildArcLoft(
    HULL_STATIONS,
    () => Math.PI,
    () => Math.PI * 2,
    segmentsPerSide * 2
  );

  // 2. Smooth green rounded upper nose deck from tip (z = 5.32) back to cockpit sill (z = 3.55)
  const noseDeckStations = HULL_STATIONS.slice(0, CABIN_START_IDX); // indices 0..5
  const noseDeckGeo = buildArcLoft(
    noseDeckStations,
    () => 0,
    () => Math.PI,
    segmentsPerSide * 2
  );

  // 3. Cabin upper green walls (yMid -> ySplit) & crisp White Top crown (ySplit -> yTop) from z = 2.98 back
  const cabinStations = HULL_STATIONS.slice(CABIN_START_IDX);
  const splitPhis = cabinStations.map(getSplitPhi);

  const cabinGreenPortGeo = buildArcLoft(
    cabinStations,
    () => 0,
    (i) => splitPhis[i],
    12
  );

  const cabinGreenStbdGeo = buildArcLoft(
    cabinStations,
    (i) => Math.PI - splitPhis[i],
    () => Math.PI,
    12
  );

  const upperWhiteGeo = buildArcLoft(
    cabinStations,
    (i) => splitPhis[i],
    (i) => Math.PI - splitPhis[i],
    segmentsPerSide * 2
  );

  // Gold cheatline molding precisely along the White Top / HMX-1 Green split from z = 2.98 aft
  const portSplitCurve: THREE.Vector3[] = [];
  const starboardSplitCurve: THREE.Vector3[] = [];
  cabinStations.forEach((st, idx) => {
    const phi = splitPhis[idx];
    const [px, py] = sampleHullPoint(st, phi);
    portSplitCurve.push(new THREE.Vector3(px + 0.011, py, st.z));
    starboardSplitCurve.push(new THREE.Vector3(-px - 0.011, py, st.z));
  });

  return {
    lowerHullGeo,
    noseDeckGeo,
    cabinGreenPortGeo,
    cabinGreenStbdGeo,
    upperWhiteGeo,
    portSplitCurve,
    starboardSplitCurve,
  };
}

/**
 * Builds a seamless 32-segment CAD-lofted wrap-around cockpit greenhouse:
 * - Zero hairline crack into cabin White Top (exact 32-segment match + 2cm clean overlap)
 * - Flush side pillars mating directly into the cabin wall & gold cheatline at z = 2.98
 * - Conformed curved eyebrow skylight panes hugging the white cockpit roof
 * - Slender anodized mullions & flush wipers
 */
function buildCockpitGreenhouse(
  materials: MarineOneMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const greenhouse = new THREE.Group();

  const cabinFront = HULL_STATIONS[CABIN_START_IDX]; // z = 2.98
  const splitPhi = getSplitPhi(cabinFront);
  const [splitX, splitY] = sampleHullPoint(cabinFront, splitPhi);

  const SEGMENTS = 32;

  // Control knots around front 180° arc (Starboard aft -> Front center -> Port aft)
  const sillControlPts = [
    new THREE.Vector3(-cabinFront.halfW, cabinFront.yMid, 2.98), // exact Starboard cabin waist!
    new THREE.Vector3(-1.11, 2.02, 3.56),
    new THREE.Vector3(-0.92, 2.02, 3.98),
    new THREE.Vector3(-0.56, 2.03, 4.22),
    new THREE.Vector3(0.0, 2.04, 4.32),
    new THREE.Vector3(0.56, 2.03, 4.22),
    new THREE.Vector3(0.92, 2.02, 3.98),
    new THREE.Vector3(1.11, 2.02, 3.56),
    new THREE.Vector3(cabinFront.halfW, cabinFront.yMid, 2.98),  // exact Port cabin waist!
  ];

  const browControlPts = [
    new THREE.Vector3(-splitX, splitY, 2.98), // exact Starboard White Top / gold trim corner!
    new THREE.Vector3(-1.02, 2.58, 3.34),
    new THREE.Vector3(-0.83, 2.66, 3.55),
    new THREE.Vector3(-0.52, 2.71, 3.68),
    new THREE.Vector3(0.0, 2.74, 3.74),
    new THREE.Vector3(0.52, 2.71, 3.68),
    new THREE.Vector3(0.83, 2.66, 3.55),
    new THREE.Vector3(1.02, 2.58, 3.34),
    new THREE.Vector3(splitX, splitY, 2.98),  // exact Port White Top / gold trim corner!
  ];

  const sillCurve = new THREE.CatmullRomCurve3(sillControlPts, false, 'centripetal', 0.45);
  const browCurve = new THREE.CatmullRomCurve3(browControlPts, false, 'centripetal', 0.45);

  // Sample 33 evenly spaced points matching the 32-segment cabin roof arch!
  const sillPts = sillCurve.getPoints(SEGMENTS);
  const browPts = browCurve.getPoints(SEGMENTS);

  // Exact cabin White Top arch at z = 2.96 (2cm overlap into cabin roof eliminates any hairline crack!)
  const roofBackPts: THREE.Vector3[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const phi = THREE.MathUtils.lerp(Math.PI - splitPhi, splitPhi, t);
    const [x, y] = sampleHullPoint(cabinFront, phi);
    roofBackPts.push(new THREE.Vector3(x, y, cabinFront.z - 0.02));
  }

  // Smooth aerodynamic curved roof intermediate rows between browPts and roofBackPts
  const makeRoofRow = (v: number): THREE.Vector3[] =>
    browPts.map((b, i) => {
      const r = roofBackPts[i];
      const p = new THREE.Vector3().lerpVectors(b, r, v);
      const archWeight = Math.sin((i / SEGMENTS) * Math.PI);
      const domeWeight = Math.sin(v * Math.PI);
      p.y += 0.052 * archWeight * domeWeight;
      p.z += 0.032 * archWeight * domeWeight;
      return p;
    });

  const roofRow1 = makeRoofRow(0.34);
  const roofRow2 = makeRoofRow(0.68);

  // Helper to build a smooth lofted mesh strip across a grid of Vector3 rows
  const buildGridSurface = (rows: THREE.Vector3[][], mat: THREE.Material, renderOrder = 0) => {
    const rowCount = rows.length;
    const colCount = rows[0].length;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let r = 0; r < rowCount; r++) {
      for (let c = 0; c < colCount; c++) {
        const p = rows[r][c];
        positions.push(p.x, p.y, p.z);
        uvs.push(c / (colCount - 1), r / (rowCount - 1));
      }
    }

    for (let r = 0; r < rowCount - 1; r++) {
      for (let c = 0; c < colCount - 1; c++) {
        const a = r * colCount + c;
        const b = a + 1;
        const d = (r + 1) * colCount + c;
        const e = d + 1;
        indices.push(a, b, e);
        indices.push(a, e, d);
      }
    }

    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = renderOrder;
    return mesh;
  };

  // Helper to build a slender flush structural mullion between two exact 3D points
  const makeStrut = (a: THREE.Vector3, b: THREE.Vector3, radius: number, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const geo = trackGeo(new THREE.CylinderGeometry(radius, radius, len, 10));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  };

  // 1) Seamless 32-segment curved wrap-around cockpit glazing (zero faceted reflection bands!)
  const glassMesh = buildGridSurface([sillPts, browPts], materials.cockpitGlass, 4);
  glassMesh.castShadow = false;
  glassMesh.receiveShadow = false;
  greenhouse.add(glassMesh);

  // 2) Seamless 4-row x 32-col White Top cockpit roof fairing merging cleanly into cabin roof
  const roofRows = [browPts, roofRow1, roofRow2, roofBackPts];
  const roofShell = buildGridSurface(roofRows, materials.whiteTop);
  greenhouse.add(roofShell);

  // 3) Flush curved eyebrow skylights conformed directly to the exact roof dome surface
  const sampleRoofPoint = (uFrac: number, vFrac: number): THREE.Vector3 => {
    const uIdx = THREE.MathUtils.clamp(uFrac * SEGMENTS, 0, SEGMENTS);
    const c0 = Math.floor(uIdx);
    const c1 = Math.min(SEGMENTS, c0 + 1);
    const cu = uIdx - c0;

    const vIdx = THREE.MathUtils.clamp(vFrac * (roofRows.length - 1), 0, roofRows.length - 1);
    const r0 = Math.floor(vIdx);
    const r1 = Math.min(roofRows.length - 1, r0 + 1);
    const rv = vIdx - r0;

    const p00 = roofRows[r0][c0];
    const p10 = roofRows[r0][c1];
    const p01 = roofRows[r1][c0];
    const p11 = roofRows[r1][c1];

    const top = new THREE.Vector3().lerpVectors(p00, p10, cu);
    const bot = new THREE.Vector3().lerpVectors(p01, p11, cu);
    return top.lerp(bot, rv);
  };

  const addConformedEyebrow = (uMin: number, uMax: number) => {
    const vMin = 0.08;
    const vMax = 0.36;
    const subU = 5;
    const subV = 3;
    const grid: THREE.Vector3[][] = [];

    for (let iv = 0; iv <= subV; iv++) {
      const row: THREE.Vector3[] = [];
      const vf = THREE.MathUtils.lerp(vMin, vMax, iv / subV);
      for (let iu = 0; iu <= subU; iu++) {
        const uf = THREE.MathUtils.lerp(uMin, uMax, iu / subU);
        const p = sampleRoofPoint(uf, vf);
        // Subtle 5mm lift outward along roof normal so pane hugs curve with zero Z-fighting
        p.y += 0.005;
        p.z += 0.005;
        row.push(p);
      }
      grid.push(row);
    }

    const pane = buildGridSurface(grid, materials.cabinWindowGlass, 3);
    pane.castShadow = false;
    greenhouse.add(pane);

    // Hairline dark gasket frame around each conformed eyebrow skylight
    const borderPts = [
      ...grid[0],
      ...grid.slice(1).map((r) => r[subU]),
      ...grid[subV].slice(0, -1).reverse(),
      ...grid.slice(0, -1).reverse().map((r) => r[0]),
    ];
    const borderCurve = new THREE.CatmullRomCurve3(borderPts, true);
    greenhouse.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(borderCurve, 28, 0.006, 6, true)),
        materials.darkAnodized
      )
    );
  };

  addConformedEyebrow(0.36, 0.48);
  addConformedEyebrow(0.52, 0.64);

  // 4) Slender flush dark anodized structural mullions on authentic VH-3D post angles
  const postFractions = [0.0, 0.14, 0.36, 0.5, 0.64, 0.86, 1.0];
  for (const frac of postFractions) {
    const a = sillCurve.getPoint(frac);
    const b = browCurve.getPoint(frac);
    const r = frac === 0.5 ? 0.017 : frac === 0 || frac === 1 ? 0.016 : 0.014;
    greenhouse.add(makeStrut(a, b, r, materials.darkAnodized));
  }

  // Sleek hairline dark anodized sill & brow rubber window seals
  greenhouse.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(sillCurve, 48, 0.013, 8, false)), materials.darkAnodized),
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(browCurve, 48, 0.014, 8, false)), materials.darkAnodized)
  );

  // 5) Delicate flush windshield wipers lying flat on the two main front windshields
  const addFlushWiper = (uLeft: number, uRight: number, flip: boolean) => {
    const bL = sillCurve.getPoint(uLeft);
    const bR = sillCurve.getPoint(uRight);
    const tL = browCurve.getPoint(uLeft);
    const tR = browCurve.getPoint(uRight);
    const pivot = new THREE.Vector3().lerpVectors(bL, bR, flip ? 0.18 : 0.82);
    const tipBot = new THREE.Vector3().lerpVectors(bL, bR, flip ? 0.72 : 0.28);
    const tipTop = new THREE.Vector3().lerpVectors(tL, tR, flip ? 0.72 : 0.28);
    const tip = new THREE.Vector3().lerpVectors(tipBot, tipTop, 0.42);
    const offset = new THREE.Vector3(0, 0.01, 0.014);
    pivot.add(offset);
    tip.add(offset);
    greenhouse.add(makeStrut(pivot, tip, 0.0065, materials.darkAnodized));
  };
  addFlushWiper(0.36, 0.5, false);
  addFlushWiper(0.5, 0.64, true);

  return greenhouse;
}

function buildLoftedTube(
  stations: Array<{ z: number; cy: number; rx: number; ry: number }>,
  radialSegments = 24,
  splitTopFraction?: number
): { lower: THREE.BufferGeometry; upper?: THREE.BufferGeometry } {
  const buildArc = (phiStart: number, phiEnd: number, steps: number) => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      const u = i / (stations.length - 1);
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const phi = THREE.MathUtils.lerp(phiStart, phiEnd, t);
        const x = Math.cos(phi) * st.rx;
        const y = st.cy + Math.sin(phi) * st.ry;
        positions.push(x, y, st.z);
        uvs.push(u, t);
      }
    }

    const stride = steps + 1;
    for (let i = 0; i < stations.length - 1; i++) {
      for (let j = 0; j < steps; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = (i + 1) * stride + j;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  if (splitTopFraction !== undefined) {
    const sp = Math.asin(THREE.MathUtils.clamp(splitTopFraction, -0.95, 0.95));
    return {
      upper: buildArc(sp, Math.PI - sp, Math.round(radialSegments * 0.45)),
      lower: buildArc(Math.PI - sp, Math.PI * 2 + sp, Math.round(radialSegments * 0.65)),
    };
  }

  return { lower: buildArc(0, Math.PI * 2, radialSegments) };
}

/**
 * Builds a smooth tangent-continuous aerodynamic stabilizing float sponson using LatheGeometry
 * (eliminates vertex pinch artifacts at the nose/tail cones).
 */
function buildSmoothSponsonGeometry(length: number, radiusX: number, radiusY: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const samples = 24;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples; // 0 = rear tip, 1 = front nose
    const y = (t - 0.5) * length;
    // Smooth cosine-tapered aerodynamic fuselage/float profile
    const r = Math.sin(Math.pow(t, 0.88) * Math.PI);
    // Flatten mid-body nicely
    const profile = Math.pow(Math.max(0, r), 0.55);
    pts.push(new THREE.Vector2(Math.max(0.002, profile), y));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.rotateX(Math.PI / 2); // align along Z
  geo.scale(radiusX, radiusY, 1.0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a realistic grooved aviation tire carcass using LatheGeometry with exact outer radius
 * so ground contact sits cleanly at y = 0.000.
 */
function buildSculptedAircraftTire(
  outerR: number,
  rimR: number,
  width: number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(rimR * 0.96, -hw * 0.78),
    new THREE.Vector2(rimR * 1.08, -hw * 0.92),
    new THREE.Vector2(outerR * 0.84, -hw * 1.0),
    new THREE.Vector2(outerR * 0.96, -hw * 0.86),
    new THREE.Vector2(outerR, -hw * 0.58),
    new THREE.Vector2(outerR * 0.992, -hw * 0.28),
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(outerR * 0.992, hw * 0.28),
    new THREE.Vector2(outerR, hw * 0.58),
    new THREE.Vector2(outerR * 0.96, hw * 0.86),
    new THREE.Vector2(outerR * 0.84, hw * 1.0),
    new THREE.Vector2(rimR * 1.08, hw * 0.92),
    new THREE.Vector2(rimR * 0.96, hw * 0.78),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createAirfoilBladeGeometry(length: number, chord: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-chord * 0.28, 0);
  shape.quadraticCurveTo(-chord * 0.22, thickness * 0.55, chord * 0.12, thickness * 0.44);
  shape.quadraticCurveTo(chord * 0.48, thickness * 0.22, chord * 0.72, 0);
  shape.quadraticCurveTo(chord * 0.48, -thickness * 0.22, chord * 0.12, -thickness * 0.44);
  shape.quadraticCurveTo(-chord * 0.22, -thickness * 0.55, -chord * 0.28, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.01,
    bevelSegments: 2,
    steps: 1,
  });
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createRoundedWindowFrame(w: number, h: number, r: number, depth: number): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  outer.moveTo(-hw + r, -hh);
  outer.lineTo(hw - r, -hh);
  outer.quadraticCurveTo(hw, -hh, hw, -hh + r);
  outer.lineTo(hw, hh - r);
  outer.quadraticCurveTo(hw, hh, hw - r, hh);
  outer.lineTo(-hw + r, hh);
  outer.quadraticCurveTo(-hw, hh, -hw, hh - r);
  outer.lineTo(-hw, -hh + r);
  outer.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);
  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return shape;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
    }
  });
}

export function buildMarineOne(materials: MarineOneMaterials): MarineOneRig {
  const disposables: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const root = new THREE.Group();
  root.name = 'MarineOneRoot';

  const airframe = new THREE.Group();
  airframe.name = 'Airframe';
  root.add(airframe);

  // =========================================================================
  // 1. PRIMARY FUSELAGE (SOLID GREEN NOSE & BOAT-HULL + CRISP WHITE TOP CROWN)
  // =========================================================================
  const fuselageGroup = new THREE.Group();
  fuselageGroup.name = 'FuselageGroup';
  airframe.add(fuselageGroup);

  const {
    lowerHullGeo,
    noseDeckGeo,
    cabinGreenPortGeo,
    cabinGreenStbdGeo,
    upperWhiteGeo,
    portSplitCurve,
    starboardSplitCurve,
  } = buildFuselageShells(28);
  trackGeo(lowerHullGeo);
  trackGeo(noseDeckGeo);
  trackGeo(cabinGreenPortGeo);
  trackGeo(cabinGreenStbdGeo);
  trackGeo(upperWhiteGeo);

  fuselageGroup.add(
    new THREE.Mesh(lowerHullGeo, materials.hmxGreen),
    new THREE.Mesh(noseDeckGeo, materials.hmxGreen),
    new THREE.Mesh(cabinGreenPortGeo, materials.hmxGreen),
    new THREE.Mesh(cabinGreenStbdGeo, materials.hmxGreen),
    new THREE.Mesh(upperWhiteGeo, materials.whiteTop)
  );

  // Authentic VH-3D Marine One continuous glossy HMX-1 green aerodynamic nose tip
  const noseDomeGeo = trackGeo(new THREE.SphereGeometry(0.41, 24, 18));
  noseDomeGeo.scale(0.95, 0.72, 0.88);
  const noseDome = new THREE.Mesh(noseDomeGeo, materials.hmxGreen);
  noseDome.position.set(0, 1.5, 5.05);
  fuselageGroup.add(noseDome);

  // Subtle recessed dark weather-radar seam ring around nose tip (authentic VH-3D detail)
  const radomeSeamGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.009, 8, 32));
  radomeSeamGeo.scale(1.06, 0.78, 1.0);
  const radomeSeam = new THREE.Mesh(radomeSeamGeo, materials.darkAnodized);
  radomeSeam.position.set(0, 1.5, 5.22);
  fuselageGroup.add(radomeSeam);

  // Precision metallic gold cheatline molding along exact White Top boundary (cabin aft of cockpit)
  if (portSplitCurve.length >= 2 && starboardSplitCurve.length >= 2) {
    const portCurve = new THREE.CatmullRomCurve3(portSplitCurve);
    const stbdCurve = new THREE.CatmullRomCurve3(starboardSplitCurve);
    const trimPortGeo = trackGeo(new THREE.TubeGeometry(portCurve, 44, 0.022, 8, false));
    const trimStbdGeo = trackGeo(new THREE.TubeGeometry(stbdCurve, 44, 0.022, 8, false));
    fuselageGroup.add(
      new THREE.Mesh(trimPortGeo, materials.goldTrim),
      new THREE.Mesh(trimStbdGeo, materials.goldTrim)
    );
  }

  // Sleek dual chrome pitot probes with aerodynamic brushed-titanium cheek mounting collars
  const pitotGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.013, 0.34, 10));
  pitotGeo.rotateX(Math.PI / 2);
  const pitotCollarGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.036, 0.13, 12));
  pitotCollarGeo.rotateX(Math.PI / 2);
  const latchGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.014, 0.012));

  for (const side of [-1, 1]) {
    const collar = new THREE.Mesh(pitotCollarGeo, materials.brushedTitanium);
    collar.position.set(side * 0.56, 1.72, 4.91);
    fuselageGroup.add(collar);

    const pitot = new THREE.Mesh(pitotGeo, materials.chrome);
    pitot.position.set(side * 0.56, 1.72, 5.06);
    fuselageGroup.add(pitot);

    // Nose weather-radar access latches
    const latch = new THREE.Mesh(latchGeo, materials.brushedTitanium);
    latch.position.set(side * 0.29, 1.5, 5.21);
    latch.rotation.y = side * 0.52;
    fuselageGroup.add(latch);
  }

  // Recessed twin chin landing searchlights with precision chrome reflector bezels
  const lightHousingGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 16));
  lightHousingGeo.rotateX(Math.PI / 2);
  const lightBezelGeo = trackGeo(new THREE.TorusGeometry(0.082, 0.01, 8, 20));
  const lensGeo = trackGeo(new THREE.CircleGeometry(0.074, 16));

  for (const side of [-1, 1]) {
    const lh = new THREE.Mesh(lightHousingGeo, materials.darkAnodized);
    lh.position.set(side * 0.34, 0.99, 4.74);
    lh.rotation.x = 0.26;
    fuselageGroup.add(lh);

    const bezel = new THREE.Mesh(lightBezelGeo, materials.chrome);
    bezel.position.set(side * 0.34, 0.972, 4.812);
    bezel.rotation.x = 0.26;
    fuselageGroup.add(bezel);

    const lens = new THREE.Mesh(lensGeo, materials.landingLens);
    lens.position.set(side * 0.34, 0.97, 4.816);
    lens.rotation.x = 0.26;
    fuselageGroup.add(lens);
  }

  // Symmetrical executive rounded cabin windows on both port and starboard flanks
  const winFrameGeo = trackGeo(createRoundedWindowFrame(0.66, 0.5, 0.09, 0.036));
  const winGlassGeo = trackGeo(createRoundedWindowFrame(0.56, 0.4, 0.07, 0.022));
  const winGlowGeo = trackGeo(new THREE.PlaneGeometry(0.5, 0.34));

  const cabinWinZ = [1.65, 0.55, -0.55, -1.65];

  const mountSideWindow = (xSide: number, zPos: number) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(xSide * 1.115, 1.76, zPos);
    winGroup.rotation.y = xSide > 0 ? Math.PI / 2 : -Math.PI / 2;

    const frame = new THREE.Mesh(winFrameGeo, materials.darkAnodized);
    const glass = new THREE.Mesh(winGlassGeo, materials.cabinWindowGlass);
    glass.position.z = 0.024;
    const glow = new THREE.Mesh(winGlowGeo, materials.cabinGlow);
    glow.position.z = 0.016;

    winGroup.add(frame, glow, glass);
    fuselageGroup.add(winGroup);
  };

  cabinWinZ.forEach((z) => {
    mountSideWindow(1, z);
    mountSideWindow(-1, z);
  });

  // Flush closed executive cabin door seam outline, rain drip gutter, lower hinges & chrome latch (Port +X)
  const doorSeamVertGeo = trackGeo(new THREE.BoxGeometry(0.008, 1.2, 0.009));
  const doorSeamHorizGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.009, 0.96));
  for (const dz of [1.16, 2.12]) {
    const vSeam = new THREE.Mesh(doorSeamVertGeo, materials.panelSeamMat);
    vSeam.position.set(1.132, 1.52, dz);
    fuselageGroup.add(vSeam);
  }
  for (const dy of [0.92, 2.12]) {
    const hSeam = new THREE.Mesh(doorSeamHorizGeo, materials.panelSeamMat);
    hSeam.position.set(1.132, dy, 1.64);
    fuselageGroup.add(hSeam);
  }
  const dripGutter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.022, 0.016, 1.02)),
    materials.darkAnodized
  );
  dripGutter.position.set(1.136, 2.14, 1.64);
  fuselageGroup.add(dripGutter);

  const doorLatchPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.01, 0.14, 0.065)),
    materials.darkAnodized
  );
  doorLatchPlate.position.set(1.133, 1.44, 2.02);
  fuselageGroup.add(doorLatchPlate);

  const doorLatchHandle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.018, 0.105, 0.022)),
    materials.chrome
  );
  doorLatchHandle.position.set(1.139, 1.44, 2.02);
  fuselageGroup.add(doorLatchHandle);

  const doorHingeGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 10));
  doorHingeGeo.rotateX(Math.PI / 2);
  for (const hz of [1.34, 1.94]) {
    const hinge = new THREE.Mesh(doorHingeGeo, materials.brushedTitanium);
    hinge.position.set(1.136, 0.92, hz);
    fuselageGroup.add(hinge);
  }

  // Iconic "UNITED STATES OF AMERICA" fuselage livery decals (Port & Starboard)
  const liveryPlaneGeo = trackGeo(new THREE.PlaneGeometry(3.85, 0.46));

  const liveryPortMesh = new THREE.Mesh(liveryPlaneGeo, materials.liveryPort);
  liveryPortMesh.position.set(1.132, 2.26, -0.15);
  liveryPortMesh.rotation.y = Math.PI / 2;
  fuselageGroup.add(liveryPortMesh);

  const liveryStbdMesh = new THREE.Mesh(liveryPlaneGeo, materials.liveryStarboard);
  liveryStbdMesh.position.set(-1.132, 2.26, -0.15);
  liveryStbdMesh.rotation.y = -Math.PI / 2;
  fuselageGroup.add(liveryStbdMesh);

  // Presidential Seal crests symmetrically mounted forward on both flanks
  const sealGeo = trackGeo(new THREE.CircleGeometry(0.24, 32));
  const sealPort = new THREE.Mesh(sealGeo, materials.sealDecal);
  sealPort.position.set(1.134, 1.68, 2.48);
  sealPort.rotation.y = Math.PI / 2;
  fuselageGroup.add(sealPort);

  const sealStbd = new THREE.Mesh(sealGeo, materials.sealDecal);
  sealStbd.position.set(-1.134, 1.68, 2.48);
  sealStbd.rotation.y = -Math.PI / 2;
  fuselageGroup.add(sealStbd);

  // American Flags on both flanks (canton stars always facing +Z forward)
  const flagGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.36));
  const flagPortMesh = new THREE.Mesh(flagGeo, materials.flagPort);
  flagPortMesh.position.set(1.125, 1.72, -2.52);
  flagPortMesh.rotation.y = Math.PI / 2;
  fuselageGroup.add(flagPortMesh);

  const flagStbdMesh = new THREE.Mesh(flagGeo, materials.flagStarboard);
  flagStbdMesh.position.set(-1.125, 1.72, -2.52);
  flagStbdMesh.rotation.y = -Math.PI / 2;
  fuselageGroup.add(flagStbdMesh);

  // Belly anti-collision beacon dome
  const beaconDomeGeo = trackGeo(new THREE.SphereGeometry(0.072, 14, 12));
  const bellyBeaconMesh = new THREE.Mesh(beaconDomeGeo, materials.beaconRed);
  bellyBeaconMesh.position.set(0, 0.68, -1.6);
  fuselageGroup.add(bellyBeaconMesh);

  // Rear Tail Wheel Assembly (flush with y = 0 ground plane!)
  const tailWheelPivot = new THREE.Group();
  tailWheelPivot.position.set(0, 1.65, -4.92);
  fuselageGroup.add(tailWheelPivot);

  const tailStrutGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.038, 1.38, 12));
  const tailStrut = new THREE.Mesh(tailStrutGeo, materials.chrome);
  tailStrut.position.set(0, -0.68, -0.18);
  tailStrut.rotation.x = 0.22;
  tailWheelPivot.add(tailStrut);

  const tailForkGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.28, 0.08));
  const tailFork = new THREE.Mesh(tailForkGeo, materials.darkAnodized);
  tailFork.position.set(0, -1.35, -0.34);
  tailWheelPivot.add(tailFork);

  const tailTireGeo = trackGeo(buildSculptedAircraftTire(0.24, 0.125, 0.145));
  const tailTire = new THREE.Mesh(tailTireGeo, materials.armoredTireMat);
  tailTire.position.set(0, -1.41, -0.34);
  tailWheelPivot.add(tailTire);

  const tailHubGeo = trackGeo(new THREE.CylinderGeometry(0.125, 0.125, 0.125, 20));
  tailHubGeo.rotateZ(Math.PI / 2);
  const tailHub = new THREE.Mesh(tailHubGeo, materials.brushedTitanium);
  tailHub.position.set(0, -1.41, -0.34);
  tailWheelPivot.add(tailHub);

  const tailWheelHubCapGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.145, 14));
  tailWheelHubCapGeo.rotateZ(Math.PI / 2);
  const tailWheelHubCap = new THREE.Mesh(tailWheelHubCapGeo, materials.darkAnodized);
  tailWheelHubCap.position.set(0, -1.41, -0.34);
  tailWheelPivot.add(tailWheelHubCap);

  // =========================================================================
  // 2. FLIGHT DECK INTERIOR & PRECISION WRAP-AROUND GREENHOUSE CANOPY
  // =========================================================================
  const cockpitGroup = new THREE.Group();
  cockpitGroup.name = 'CockpitGroup';
  airframe.add(cockpitGroup);

  // Dark acoustic rear cockpit bulkhead contoured strictly INSIDE the rounded cabin arch
  // (Prevents any upper corner from ever poking through the curved White Top roof!)
  const bulkheadShape = new THREE.Shape();
  bulkheadShape.moveTo(-0.98, -0.34);
  bulkheadShape.lineTo(0.98, -0.34);
  bulkheadShape.lineTo(0.98, 0.08);
  bulkheadShape.quadraticCurveTo(0.94, 0.44, 0.0, 0.48);
  bulkheadShape.quadraticCurveTo(-0.94, 0.44, -0.98, 0.08);
  bulkheadShape.closePath();
  const bulkheadGeo = trackGeo(
    new THREE.ExtrudeGeometry(bulkheadShape, { depth: 0.1, bevelEnabled: false })
  );
  const bulkhead = new THREE.Mesh(bulkheadGeo, materials.cockpitDashboard);
  bulkhead.position.set(0, 2.34, 2.82);
  cockpitGroup.add(bulkhead);

  // Dark glare shield & avionics console recessed cleanly behind the curved front windshield
  const glareShieldGeo = trackGeo(new THREE.BoxGeometry(1.32, 0.26, 0.56));
  const glareShield = new THREE.Mesh(glareShieldGeo, materials.cockpitDashboard);
  glareShield.position.set(0, 2.1, 3.68);
  cockpitGroup.add(glareShield);

  const screenGeo = trackGeo(new THREE.PlaneGeometry(1.22, 0.22));
  const screenMesh = new THREE.Mesh(screenGeo, materials.cockpitScreen);
  screenMesh.position.set(0, 2.16, 3.395);
  screenMesh.rotation.y = Math.PI;
  screenMesh.rotation.x = 0.22;
  cockpitGroup.add(screenMesh);

  // Overhead cockpit switch console
  const overheadGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.64));
  const overhead = new THREE.Mesh(overheadGeo, materials.cockpitDashboard);
  overhead.position.set(0, 2.74, 3.24);
  overhead.rotation.x = 0.24;
  cockpitGroup.add(overhead);

  // Dual armored pilot seats + sculpted headrests + cyclic & collective control sticks
  const seatBackGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.1));
  const headrestGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.085));
  const seatCushionGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.1, 0.4));
  const stickGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.017, 0.36, 8));
  const collectiveGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.014, 0.32, 8));

  for (const side of [-1, 1]) {
    const sb = new THREE.Mesh(seatBackGeo, materials.interiorLeather);
    sb.position.set(side * 0.44, 2.34, 3.06);
    sb.rotation.x = -0.12;
    cockpitGroup.add(sb);

    const hr = new THREE.Mesh(headrestGeo, materials.interiorLeather);
    hr.position.set(side * 0.44, 2.66, 3.02);
    cockpitGroup.add(hr);

    const sc = new THREE.Mesh(seatCushionGeo, materials.interiorLeather);
    sc.position.set(side * 0.44, 2.06, 3.24);
    cockpitGroup.add(sc);

    const stick = new THREE.Mesh(stickGeo, materials.darkAnodized);
    stick.position.set(side * 0.44, 2.2, 3.46);
    stick.rotation.x = 0.2;
    cockpitGroup.add(stick);

    const collective = new THREE.Mesh(collectiveGeo, materials.darkAnodized);
    collective.position.set(side * 0.68, 2.1, 3.28);
    collective.rotation.x = 0.72;
    cockpitGroup.add(collective);
  }

  // Dark cockpit deck floor & center avionics pedestal (seals cockpit interior cleanly)
  const cockpitFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.94, 0.08, 1.24)),
    materials.cockpitDashboard
  );
  cockpitFloor.position.set(0, 1.98, 3.48);
  cockpitGroup.add(cockpitFloor);

  const centerPedestal = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.24, 0.82)),
    materials.cockpitDashboard
  );
  centerPedestal.position.set(0, 2.08, 3.42);
  cockpitGroup.add(centerPedestal);

  // Seamless wrap-around greenhouse canopy + curved white brow roof + flush wipers
  const greenhouse = buildCockpitGreenhouse(materials, trackGeo);
  cockpitGroup.add(greenhouse);

  // =========================================================================
  // 3. SCULPTED WHITE TOP DORSAL ENGINE COWLING ("DOGHOUSE") & INTAKES
  // =========================================================================
  const engineCowlingGroup = new THREE.Group();
  engineCowlingGroup.name = 'EngineCowlingGroup';
  airframe.add(engineCowlingGroup);

  const cowlStations = [
    { z: 2.28, cy: 3.16, rx: 0.72, ry: 0.38 },
    { z: 1.95, cy: 3.24, rx: 0.82, ry: 0.46 },
    { z: 1.15, cy: 3.3, rx: 0.86, ry: 0.49 },
    { z: 0.15, cy: 3.32, rx: 0.84, ry: 0.5 },
    { z: -1.15, cy: 3.24, rx: 0.74, ry: 0.42 },
    { z: -2.25, cy: 3.08, rx: 0.52, ry: 0.3 },
    { z: -3.05, cy: 2.92, rx: 0.28, ry: 0.16 },
  ];
  const cowlLoft = buildLoftedTube(cowlStations, 26);
  trackGeo(cowlLoft.lower);
  const cowlMesh = new THREE.Mesh(cowlLoft.lower, materials.whiteTop);
  engineCowlingGroup.add(cowlMesh);

  // Flush sculpted aerodynamic intake hood + unified twin-duct FOD nacelle blending smoothly into roof
  const hoodShape = createRoundedRectShape(1.34, 0.5, 0.23);
  const hoodGeo = trackGeo(
    new THREE.ExtrudeGeometry(hoodShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.13,
      bevelSize: 0.085,
      bevelSegments: 5,
    })
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, materials.whiteTop);
  hoodMesh.position.set(0, 3.16, 1.9);
  engineCowlingGroup.add(hoodMesh);

  // Recessed dark intake plenum bezel sitting flush at hood front
  const plenumShape = createRoundedRectShape(1.2, 0.36, 0.16);
  const plenumGeo = trackGeo(
    new THREE.ExtrudeGeometry(plenumShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 2,
    })
  );
  const plenumMesh = new THREE.Mesh(plenumGeo, materials.darkAnodized);
  plenumMesh.position.set(0, 3.17, 2.41);
  engineCowlingGroup.add(plenumMesh);

  // Twin recessed D-shaped turbine compressor ducts with realistic horizontal FOD intake louvers
  const ductShape = createRoundedRectShape(0.51, 0.29, 0.12);
  const ductGeo = trackGeo(new THREE.ShapeGeometry(ductShape, 16));
  const vaneGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.013, 0.036));

  for (const side of [-1, 1]) {
    const duct = new THREE.Mesh(ductGeo, materials.intakeDark);
    duct.position.set(side * 0.295, 3.17, 2.472);
    engineCowlingGroup.add(duct);

    for (let v = -1; v <= 1; v++) {
      const vane = new THREE.Mesh(vaneGeo, materials.brushedTitanium);
      vane.position.set(side * 0.295, 3.17 + v * 0.072, 2.476);
      vane.rotation.x = 0.25;
      engineCowlingGroup.add(vane);
    }
  }

  // Central aerodynamic intake splitter fairing flush with plenum face
  const splitter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.38, 0.1)),
    materials.whiteTop
  );
  splitter.position.set(0, 3.17, 2.44);
  engineCowlingGroup.add(splitter);

  // Twin sleek angled dark-titanium side turbine exhaust nozzles emerging from flush cowling blisters
  const blisterGeo = trackGeo(new THREE.SphereGeometry(0.24, 18, 14));
  blisterGeo.scale(0.62, 0.88, 1.35);
  const exhaustOuterGeo = trackGeo(new THREE.CylinderGeometry(0.128, 0.155, 0.36, 20, 1, true));
  const exhaustInnerGeo = trackGeo(new THREE.CylinderGeometry(0.112, 0.136, 0.32, 18));

  for (const side of [-1, 1]) {
    const blister = new THREE.Mesh(blisterGeo, materials.whiteTop);
    blister.position.set(side * 0.72, 3.15, 0.92);
    engineCowlingGroup.add(blister);

    const exGroup = new THREE.Group();
    exGroup.position.set(side * 0.84, 3.16, 0.86);
    exGroup.rotation.z = -side * 1.18;
    exGroup.rotation.y = side * 0.48;

    exGroup.add(
      new THREE.Mesh(exhaustOuterGeo, materials.exhaustMetal),
      new THREE.Mesh(exhaustInnerGeo, materials.intakeDark)
    );
    engineCowlingGroup.add(exGroup);
  }

  // Twin recessed rear transmission oil-cooler louvered exhaust vents flush on dorsal cowling flanks
  const coolerFrameGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.19, 0.44));
  const coolerSlatGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.014, 0.38));
  for (const side of [-1, 1]) {
    const ventGroup = new THREE.Group();
    ventGroup.position.set(side * 0.555, 3.39, -1.42);
    ventGroup.rotation.z = side * 0.62;
    ventGroup.rotation.y = side * -0.18;

    ventGroup.add(new THREE.Mesh(coolerFrameGeo, materials.intakeDark));
    for (const sy of [-0.055, 0, 0.055]) {
      const slat = new THREE.Mesh(coolerSlatGeo, materials.brushedTitanium);
      slat.position.set(side * 0.008, sy, 0);
      ventGroup.add(slat);
    }
    engineCowlingGroup.add(ventGroup);
  }

  // =========================================================================
  // 5. 5-BLADE FULLY ARTICULATED MAIN ROTOR SYSTEM
  // =========================================================================
  const mainRotorAssembly = new THREE.Group();
  mainRotorAssembly.name = 'MainRotorAssembly';
  mainRotorAssembly.position.set(0, 3.55, 0.18);
  airframe.add(mainRotorAssembly);

  const mastBaseGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.34, 20));
  const mastBase = new THREE.Mesh(mastBaseGeo, materials.darkAnodized);
  mastBase.position.y = 0.16;
  mainRotorAssembly.add(mastBase);

  const mastShaftGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 20));
  const mastShaft = new THREE.Mesh(mastShaftGeo, materials.brushedTitanium);
  mastShaft.position.y = 0.52;
  mainRotorAssembly.add(mastShaft);

  const swashGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.065, 24));
  const swashLower = new THREE.Mesh(swashGeo, materials.brushedTitanium);
  swashLower.position.y = 0.46;
  mainRotorAssembly.add(swashLower);

  const mainRotorHub = new THREE.Group();
  mainRotorHub.name = 'MainRotorHub';
  mainRotorHub.position.y = 0.84;
  mainRotorAssembly.add(mainRotorHub);

  const swashUpper = new THREE.Mesh(swashGeo, materials.chrome);
  swashUpper.position.y = -0.3;
  mainRotorHub.add(swashUpper);

  const hubBodyGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.36, 0.22, 10));
  const hubBody = new THREE.Mesh(hubBodyGeo, materials.brushedTitanium);
  mainRotorHub.add(hubBody);

  const beanieGeo = trackGeo(new THREE.SphereGeometry(0.34, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55));
  beanieGeo.scale(1, 0.55, 1);
  const beanie = new THREE.Mesh(beanieGeo, materials.whiteTop);
  beanie.position.y = 0.09;
  mainRotorHub.add(beanie);

  const beanieNut = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.08, 12)),
    materials.goldTrim
  );
  beanieNut.position.y = 0.27;
  mainRotorHub.add(beanieNut);

  // Articulated swashplate scissor drive links
  const scissorLinkGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.2, 0.055));
  for (const sAng of [0.4, Math.PI + 0.4]) {
    const scLink = new THREE.Mesh(scissorLinkGeo, materials.brushedTitanium);
    scLink.position.set(Math.cos(sAng) * 0.36, -0.35, Math.sin(sAng) * 0.36);
    scLink.rotation.y = -sAng;
    scLink.rotation.z = 0.22;
    mainRotorHub.add(scLink);
  }

  const mainBladeLen = 7.9;
  const bladeBodyGeo = trackGeo(createAirfoilBladeGeometry(mainBladeLen, 0.46, 0.072));
  const bladeTipGeo = trackGeo(createAirfoilBladeGeometry(0.56, 0.45, 0.068));
  const bladeTipRedGeo = trackGeo(createAirfoilBladeGeometry(0.18, 0.452, 0.07));
  const bladeGripGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.11, 0.22));
  const foldPinGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.155, 10));
  const pitchRodGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8));
  const damperGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.36, 10));
  damperGeo.rotateZ(Math.PI / 2);

  // Rest main rotor at an attractive architectural angle with authentic static blade droop
  mainRotorHub.rotation.y = 0.28;

  for (let b = 0; b < 5; b++) {
    const angle = (b / 5) * Math.PI * 2;
    const armRoot = new THREE.Group();
    armRoot.rotation.y = angle;
    mainRotorHub.add(armRoot);

    const pitchRod = new THREE.Mesh(pitchRodGeo, materials.chrome);
    pitchRod.position.set(0.32, -0.15, 0.12);
    armRoot.add(pitchRod);

    const damper = new THREE.Mesh(damperGeo, materials.darkAnodized);
    damper.position.set(0.46, 0.04, -0.14);
    damper.rotation.y = 0.32;
    armRoot.add(damper);

    const flapPivot = new THREE.Group();
    flapPivot.position.set(0.38, 0.02, 0);
    flapPivot.rotation.z = -0.028;
    armRoot.add(flapPivot);

    const grip = new THREE.Mesh(bladeGripGeo, materials.brushedTitanium);
    grip.position.set(0.28, 0, 0);
    flapPivot.add(grip);

    // Dual titanium blade-fold knuckle pins on each articulated blade grip
    for (const pz of [-0.065, 0.065]) {
      const pin = new THREE.Mesh(foldPinGeo, materials.chrome);
      pin.position.set(0.48, 0, pz);
      flapPivot.add(pin);
    }

    const bladeMesh = new THREE.Mesh(bladeBodyGeo, materials.rotorBlade);
    bladeMesh.position.set(0.54, 0, 0);
    bladeMesh.rotation.x = 0.09;
    flapPivot.add(bladeMesh);

    const tipBand = new THREE.Mesh(bladeTipGeo, materials.bladeTipYellow);
    tipBand.position.set(0.54 + mainBladeLen - 0.54, 0.002, 0);
    tipBand.rotation.x = 0.09;
    flapPivot.add(tipBand);

    const tipAccent = new THREE.Mesh(bladeTipRedGeo, materials.bladeTipRed);
    tipAccent.position.set(0.54 + mainBladeLen - 0.72, 0.003, 0);
    tipAccent.rotation.x = 0.09;
    flapPivot.add(tipAccent);
  }

  // =========================================================================
  // 6. SMOOTH LATHE-SCULPTED SPONSONS & RETRACTABLE DUAL-WHEEL LANDING GEAR
  // =========================================================================
  const sharedSponsonGeo = trackGeo(buildSmoothSponsonGeometry(2.86, 0.39, 0.33));

  const buildSponsonAndGear = (side: 1 | -1) => {
    const group = new THREE.Group();
    group.name = side > 0 ? 'PortSponsonGroup' : 'StarboardSponsonGroup';
    airframe.add(group);

    // Sleek tangent-continuous float sponson (zero tip pinching)
    const spMesh = new THREE.Mesh(sharedSponsonGeo, materials.hmxGreen);
    spMesh.position.set(side * 1.94, 1.08, -0.96);
    group.add(spMesh);

    // Aerodynamic airfoil stub-wing fairing connecting lower boat-hull to sponson
    const stubShape = new THREE.Shape();
    stubShape.moveTo(-0.56, 0);
    stubShape.quadraticCurveTo(-0.18, 0.11, 0.56, 0.02);
    stubShape.lineTo(0.56, -0.02);
    stubShape.quadraticCurveTo(-0.18, -0.11, -0.56, 0);
    const wingGeo = trackGeo(
      new THREE.ExtrudeGeometry(stubShape, {
        depth: 0.96,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.022,
        bevelSegments: 2,
      })
    );
    wingGeo.translate(0, 0, -0.48);
    wingGeo.rotateY(Math.PI / 2);
    const wing = new THREE.Mesh(wingGeo, materials.hmxGreen);
    wing.position.set(side * 1.46, 1.08, -0.82);
    group.add(wing);

    // Diagonal structural brace strut anchored cleanly BELOW the cabin window line (zero window overlap!)
    const strutStart = new THREE.Vector3(side * 1.06, 1.44, -0.92);
    const strutEnd = new THREE.Vector3(side * 1.88, 1.16, -0.92);
    const strutDir = new THREE.Vector3().subVectors(strutEnd, strutStart);
    const braceGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, strutDir.length(), 10));
    const brace = new THREE.Mesh(braceGeo, materials.darkAnodized);
    brace.position.copy(strutStart).add(strutEnd).multiplyScalar(0.5);
    brace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), strutDir.normalize());
    group.add(brace);

    // Sponson tip navigation light (Port = Red, Starboard = Green)
    const navLamp = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.055, 14, 12)),
      side > 0 ? materials.navRed : materials.navGreen
    );
    navLamp.position.set(side * 2.31, 1.1, -0.34);
    group.add(navLamp);

    // Retractable Main Landing Gear Assembly
    const gearPivot = new THREE.Group();
    gearPivot.position.set(side * 1.94, 0.96, -0.78);
    group.add(gearPivot);

    const upperLeg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.058, 0.42, 14)),
      materials.darkAnodized
    );
    upperLeg.position.set(0, -0.22, 0);
    gearPivot.add(upperLeg);

    const oleoPiston = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.36, 14)),
      materials.chrome
    );
    oleoPiston.position.set(0, -0.44, 0);
    gearPivot.add(oleoPiston);

    const scissor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.24, 0.14)),
      materials.brushedTitanium
    );
    scissor.position.set(0, -0.36, -0.08);
    gearPivot.add(scissor);

    const axle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.44, 12)),
      materials.brushedTitanium
    );
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, -0.6, 0);
    gearPivot.add(axle);

    // Sculpted grooved aviation tires (exact outerR = 0.36 -> contact at y = 0.000) + multi-bolt rims + calipers
    const tireGeo = trackGeo(buildSculptedAircraftTire(0.36, 0.19, 0.21));
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 22));
    hubGeo.rotateZ(Math.PI / 2);
    const rimFlangeGeo = trackGeo(new THREE.TorusGeometry(0.175, 0.014, 8, 22));
    rimFlangeGeo.rotateY(Math.PI / 2);
    const hubBoltGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.185, 8));
    hubBoltGeo.rotateZ(Math.PI / 2);
    const brakePackGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 16));
    brakePackGeo.rotateZ(Math.PI / 2);

    for (const wSide of [-1, 1]) {
      const tire = new THREE.Mesh(tireGeo, materials.armoredTireMat);
      tire.position.set(wSide * 0.17, -0.6, 0);
      gearPivot.add(tire);

      const hub = new THREE.Mesh(hubGeo, materials.brushedTitanium);
      hub.position.set(wSide * 0.17, -0.6, 0);
      gearPivot.add(hub);

      const outerFlange = new THREE.Mesh(rimFlangeGeo, materials.chrome);
      outerFlange.position.set(wSide * (0.17 + wSide * 0.075), -0.6, 0);
      gearPivot.add(outerFlange);

      const brakePack = new THREE.Mesh(brakePackGeo, materials.darkAnodized);
      brakePack.position.set(wSide * 0.08, -0.6, 0);
      gearPivot.add(brakePack);

      for (let bi = 0; bi < 6; bi++) {
        const ba = (bi / 6) * Math.PI * 2;
        const bolt = new THREE.Mesh(hubBoltGeo, materials.darkAnodized);
        bolt.position.set(
          wSide * 0.17,
          -0.6 + Math.cos(ba) * 0.125,
          Math.sin(ba) * 0.125
        );
        gearPivot.add(bolt);
      }
    }

    return { group, gearPivot };
  };

  const portSponson = buildSponsonAndGear(1);
  const starboardSponson = buildSponsonAndGear(-1);

  // =========================================================================
  // 7. TAIL BOOM, VERTICAL PYLON, ASYMMETRIC STABILIZER & 5-BLADE TAIL ROTOR
  // =========================================================================
  const tailBoomGroup = new THREE.Group();
  tailBoomGroup.name = 'TailBoomGroup';
  airframe.add(tailBoomGroup);

  const boomStations = [
    { z: -4.85, cy: 2.34, rx: 0.56, ry: 0.48 },
    { z: -6.4, cy: 2.42, rx: 0.46, ry: 0.42 },
    { z: -8.2, cy: 2.5, rx: 0.36, ry: 0.35 },
    { z: -9.9, cy: 2.58, rx: 0.27, ry: 0.28 },
    { z: -11.05, cy: 2.66, rx: 0.21, ry: 0.23 },
  ];
  const boomLoft = buildLoftedTube(boomStations, 22, 0.46);
  trackGeo(boomLoft.lower);
  if (boomLoft.upper) trackGeo(boomLoft.upper);

  tailBoomGroup.add(new THREE.Mesh(boomLoft.lower, materials.hmxGreen));
  if (boomLoft.upper) {
    tailBoomGroup.add(new THREE.Mesh(boomLoft.upper, materials.whiteTop));
  }

  // Crisp "MARINES" stencil aligned exactly to the tapered tail boom surface on both flanks
  const marinesPlaneGeo = trackGeo(new THREE.PlaneGeometry(1.62, 0.38));
  const marinesPort = new THREE.Mesh(marinesPlaneGeo, materials.marinesDecal);
  marinesPort.position.set(0.438, 2.42, -7.25);
  marinesPort.rotation.y = Math.PI / 2 + 0.056;
  tailBoomGroup.add(marinesPort);

  const marinesStbd = new THREE.Mesh(marinesPlaneGeo, materials.marinesDecal);
  marinesStbd.position.set(-0.438, 2.42, -7.25);
  marinesStbd.rotation.y = -Math.PI / 2 - 0.056;
  tailBoomGroup.add(marinesStbd);

  const hfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.44, 2.32, -6.2),
    new THREE.Vector3(-0.62, 2.34, -6.55),
    new THREE.Vector3(-0.52, 2.42, -8.8),
    new THREE.Vector3(-0.34, 2.46, -9.1),
  ]);
  const hfMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(hfCurve, 24, 0.015, 8, false)),
    materials.darkAnodized
  );
  tailBoomGroup.add(hfMesh);

  const finShape = new THREE.Shape();
  finShape.moveTo(0.0, 0.0);
  finShape.lineTo(-1.35, 0.08);
  finShape.lineTo(-2.15, 2.28);
  finShape.lineTo(-1.32, 2.42);
  finShape.lineTo(-0.35, 0.92);
  finShape.closePath();

  const finGeo = trackGeo(
    new THREE.ExtrudeGeometry(finShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 3,
    })
  );
  finGeo.translate(0, 0, -0.13);
  finGeo.rotateY(-Math.PI / 2);

  const finMesh = new THREE.Mesh(finGeo, materials.hmxGreen);
  finMesh.position.set(0, 2.45, -9.85);
  tailBoomGroup.add(finMesh);

  // Stainless leading-edge erosion guard strip along swept vertical tail pylon
  const erosionStart = new THREE.Vector3(0, 3.38, -10.22);
  const erosionEnd = new THREE.Vector3(0, 4.82, -11.16);
  const erosionDir = new THREE.Vector3().subVectors(erosionEnd, erosionStart);
  const erosionStrip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.038, erosionDir.length(), 10)),
    materials.brushedTitanium
  );
  erosionStrip.position.copy(erosionStart).add(erosionEnd).multiplyScalar(0.5);
  erosionStrip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), erosionDir.normalize());
  tailBoomGroup.add(erosionStrip);

  const finCapGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.26, 0.96));
  const finCap = new THREE.Mesh(finCapGeo, materials.whiteTop);
  finCap.position.set(0, 4.82, -11.55);
  finCap.rotation.x = 0.14;
  tailBoomGroup.add(finCap);

  const topBeaconMesh = new THREE.Mesh(beaconDomeGeo, materials.beaconRed);
  topBeaconMesh.position.set(0, 4.98, -11.55);
  tailBoomGroup.add(topBeaconMesh);

  const tailNavLight = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.05, 12, 10)),
    materials.navWhite
  );
  tailNavLight.position.set(0, 4.46, -12.06);
  tailBoomGroup.add(tailNavLight);

  // Asymmetric Starboard Horizontal Stabilizer (-X side only)
  const stabShape = new THREE.Shape();
  stabShape.moveTo(-0.42, 0);
  stabShape.quadraticCurveTo(-0.15, 0.085, 0.45, 0.02);
  stabShape.lineTo(0.45, -0.02);
  stabShape.quadraticCurveTo(-0.15, -0.085, -0.42, 0);

  const stabGeo = trackGeo(
    new THREE.ExtrudeGeometry(stabShape, {
      depth: 2.05,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
  );
  stabGeo.rotateY(-Math.PI / 2);
  const stabMesh = new THREE.Mesh(stabGeo, materials.hmxGreen);
  stabMesh.position.set(-0.16, 4.22, -11.32);
  tailBoomGroup.add(stabMesh);

  const stabTip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.14, 0.72)),
    materials.whiteTop
  );
  stabTip.position.set(-2.22, 4.22, -11.32);
  tailBoomGroup.add(stabTip);

  // Port-Side 5-Blade Tail Rotor (+X side) with articulated pitch-change spider & links
  const tailGearbox = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 16)),
    materials.brushedTitanium
  );
  tailGearbox.rotation.z = Math.PI / 2;
  tailGearbox.position.set(0.24, 4.35, -11.42);
  tailBoomGroup.add(tailGearbox);

  const tailRotorHub = new THREE.Group();
  tailRotorHub.name = 'TailRotorHub';
  tailRotorHub.position.set(0.42, 4.35, -11.42);
  tailBoomGroup.add(tailRotorHub);

  const tailHubCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 16)),
    materials.darkAnodized
  );
  tailHubCap.rotation.z = Math.PI / 2;
  tailRotorHub.add(tailHubCap);

  const pitchSpiderCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.082, 0.075, 14)),
    materials.chrome
  );
  pitchSpiderCap.rotation.z = Math.PI / 2;
  pitchSpiderCap.position.x = 0.095;
  tailRotorHub.add(pitchSpiderCap);

  const tailBladeGeo = trackGeo(createAirfoilBladeGeometry(1.38, 0.19, 0.03));
  const tailBladeTipGeo = trackGeo(createAirfoilBladeGeometry(0.24, 0.185, 0.028));
  const tailPitchLinkGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8));

  for (let tb = 0; tb < 5; tb++) {
    const a = (tb / 5) * Math.PI * 2;
    const tbArm = new THREE.Group();
    tbArm.rotation.x = a;
    tailRotorHub.add(tbArm);

    const blade = new THREE.Mesh(tailBladeGeo, materials.rotorBlade);
    blade.rotation.z = Math.PI / 2;
    blade.position.set(0.02, 0.14, 0);
    tbArm.add(blade);

    const tip = new THREE.Mesh(tailBladeTipGeo, materials.bladeTipRed);
    tip.rotation.z = Math.PI / 2;
    tip.position.set(0.024, 1.28, 0);
    tbArm.add(tip);

    const pitchLink = new THREE.Mesh(tailPitchLinkGeo, materials.brushedTitanium);
    pitchLink.position.set(0.085, 0.125, 0.045);
    pitchLink.rotation.z = 0.25;
    tbArm.add(pitchLink);
  }

  // =========================================================================
  // 8. PRESIDENTIAL DEFENSIVE SUITE (ALQ-144 IR JAMMER, SATCOM, ANTENNAS)
  // =========================================================================
  const countermeasuresGroup = new THREE.Group();
  countermeasuresGroup.name = 'CountermeasuresGroup';
  airframe.add(countermeasuresGroup);

  const ircmPedestal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.24, 16)),
    materials.whiteTop
  );
  ircmPedestal.position.set(0, 3.04, -3.28);
  countermeasuresGroup.add(ircmPedestal);

  const discoBall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 12)),
    materials.discoBallIR
  );
  discoBall.position.set(0, 3.26, -3.28);
  countermeasuresGroup.add(discoBall);

  const discoCap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.16, 0.1, 12)),
    materials.darkAnodized
  );
  discoCap.position.set(0, 3.43, -3.28);
  countermeasuresGroup.add(discoCap);

  const satcomGeo = trackGeo(new THREE.SphereGeometry(0.32, 20, 14));
  satcomGeo.scale(0.85, 0.42, 1.55);
  const satcomMesh = new THREE.Mesh(satcomGeo, materials.whiteTop);
  satcomMesh.position.set(0, 2.98, -4.18);
  countermeasuresGroup.add(satcomMesh);

  const bladeAntShape = new THREE.Shape();
  bladeAntShape.moveTo(0, 0);
  bladeAntShape.lineTo(0.28, 0);
  bladeAntShape.lineTo(0.18, 0.36);
  bladeAntShape.lineTo(0.05, 0.36);
  bladeAntShape.closePath();
  const bladeAntGeo = trackGeo(
    new THREE.ExtrudeGeometry(bladeAntShape, { depth: 0.025, bevelEnabled: false })
  );
  bladeAntGeo.rotateY(Math.PI / 2);

  const topAnt = new THREE.Mesh(bladeAntGeo, materials.whiteTop);
  topAnt.position.set(-0.012, 2.74, -5.65);
  countermeasuresGroup.add(topAnt);

  const bellyAnt = new THREE.Mesh(bladeAntGeo, materials.darkAnodized);
  bellyAnt.rotation.x = Math.PI;
  bellyAnt.position.set(-0.012, 0.74, 0.9);
  countermeasuresGroup.add(bellyAnt);

  // Ventral UHF towel-bar presidential communications antenna beneath aft boat-hull belly
  const towelStandoffGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.015, 0.21, 8));
  for (const tz of [-2.42, -3.12]) {
    const standoff = new THREE.Mesh(towelStandoffGeo, materials.darkAnodized);
    standoff.position.set(0, 0.74, tz);
    countermeasuresGroup.add(standoff);
  }
  const towelBarGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.76, 10));
  towelBarGeo.rotateX(Math.PI / 2);
  const towelBar = new THREE.Mesh(towelBarGeo, materials.darkAnodized);
  towelBar.position.set(0, 0.64, -2.77);
  countermeasuresGroup.add(towelBar);

  enableShadows(fuselageGroup, true, true);
  enableShadows(cockpitGroup, true, true);
  enableShadows(engineCowlingGroup, true, true);
  enableShadows(mainRotorAssembly, true, false);
  enableShadows(portSponson.group, true, true);
  enableShadows(starboardSponson.group, true, true);
  enableShadows(tailBoomGroup, true, true);
  enableShadows(countermeasuresGroup, true, true);

  return {
    root,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
    },
  };
}
