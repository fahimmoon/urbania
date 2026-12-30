import * as THREE from 'three';
import {
  addAutumnMapleTree,
  addBox,
  addCivicFlagpole,
  addClassicalColumn,
  addCypressTree,
  addFloweringMagnoliaTree,
  addHeritageLamp,
  addPineCypressCluster,
  addShadeTree,
  addStoneBench,
  type WhiteHouseMaterialSet,
} from './WhiteHouseMaterials';

export const COMPLEX_FOUNTAIN_Z = 18.6;

let guardhouseGlassMat: THREE.MeshStandardMaterial | null = null;
let guardhouseMonitorMat: THREE.MeshStandardMaterial | null = null;
let guardhouseNavyMat: THREE.MeshStandardMaterial | null = null;
let guardhouseSkinMat: THREE.MeshStandardMaterial | null = null;

function addSecurityGuardhouse(
  group: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  mats: WhiteHouseMaterialSet,
): void {
  const glassMat =
    guardhouseGlassMat ??
    (guardhouseGlassMat = new THREE.MeshStandardMaterial({
      color: 0x6d96b0,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      roughness: 0.15,
      metalness: 0.2,
    }));
  const monitorMat =
    guardhouseMonitorMat ??
    (guardhouseMonitorMat = new THREE.MeshStandardMaterial({
      color: 0x8cd4ff,
      emissive: 0x8cd4ff,
      emissiveIntensity: 0.78,
      roughness: 0.25,
    }));
  const navyMat =
    guardhouseNavyMat ?? (guardhouseNavyMat = new THREE.MeshStandardMaterial({ color: 0x222e3e, roughness: 0.85 }));
  const skinMat =
    guardhouseSkinMat ?? (guardhouseSkinMat = new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.78 }));

  const gg = new THREE.Group();
  gg.position.set(x, 0, z);
  gg.rotation.y = rotY;

  // 2.65m x 2.65m pale stone pad & recessed dark slate-gray interior tile floor (y = 0.08m)
  addBox(gg, -1.325, 1.325, 0.0, 0.042, -1.325, 1.325, mats.travertine, false, true, true);
  addBox(gg, -0.92, 0.92, 0.042, 0.08, -0.92, 0.92, mats.asphalt, false, true, false);

  // 4 separate thin perimeter lower half-walls (thickness = 0.14m, y = 0.04..0.96m) with 0.86m rear doorway cutout
  addBox(gg, -0.98, 0.98, 0.04, 0.96, 0.84, 0.98, mats.limestone);
  addBox(gg, -0.98, -0.84, 0.04, 0.96, -0.84, 0.84, mats.limestone);
  addBox(gg, 0.84, 0.98, 0.04, 0.96, -0.84, 0.84, mats.limestone);
  addBox(gg, -0.98, -0.43, 0.04, 0.96, -0.98, -0.84, mats.limestone);
  addBox(gg, 0.43, 0.98, 0.04, 0.96, -0.98, -0.84, mats.limestone);
  addBox(gg, -0.98, 0.98, 2.08, 2.22, -0.98, -0.84, mats.limestone);

  // Projecting base plinth (y = 0.04..0.22m) & windowsill molding (y = 0.92..0.98m) on 3 glazed sides
  addBox(gg, -1.02, 1.02, 0.04, 0.22, 0.98, 1.02, mats.limestone);
  addBox(gg, -1.02, -0.98, 0.04, 0.22, -0.98, 1.02, mats.limestone);
  addBox(gg, 0.98, 1.02, 0.04, 0.22, -0.98, 1.02, mats.limestone);
  addBox(gg, -1.03, 1.03, 0.92, 0.98, 0.82, 1.03, mats.limestone);
  addBox(gg, -1.03, -0.82, 0.92, 0.98, -0.98, 1.03, mats.limestone);
  addBox(gg, 0.82, 1.03, 0.92, 0.98, -0.98, 1.03, mats.limestone);

  // 4 continuous full-height white alabaster corner pilasters (0.22m x 0.22m, y = 0.04..2.22m)
  for (const cx of [-0.94, 0.94]) {
    for (const cz of [-0.94, 0.94]) {
      addBox(gg, cx - 0.11, cx + 0.11, 0.04, 2.22, cz - 0.11, cz + 0.11, mats.limestone);
    }
  }

  // 3 open viewing sides (y = 0.98..2.14m): matte-charcoal mullions & anti-flicker glazing
  for (const [fx, fz, ry] of [
    [0, 0.91, 0],
    [0.91, 0, Math.PI / 2],
    [-0.91, 0, -Math.PI / 2],
  ] as [number, number, number][]) {
    const wg = new THREE.Group();
    wg.position.set(fx, 1.56, fz);
    wg.rotation.y = ry;
    addBox(wg, -0.8, 0.8, -0.54, 0.54, -0.012, 0.012, glassMat, false, false, false);
    addBox(wg, -0.83, 0.83, 0.52, 0.58, -0.03, 0.03, mats.wroughtIron, false, false, true);
    addBox(wg, -0.83, 0.83, -0.58, -0.52, -0.03, 0.03, mats.wroughtIron, false, false, true);
    addBox(wg, -0.83, -0.77, -0.54, 0.54, -0.03, 0.03, mats.wroughtIron, false, false, true);
    addBox(wg, 0.77, 0.83, -0.54, 0.54, -0.03, 0.03, mats.wroughtIron, false, false, true);
    gg.add(wg);
  }

  // Real estate-facing security entry door on rear wall (-Z, 0.84m W x 2.02m H)
  addBox(gg, -0.43, 0.43, 0.08, 1.02, -0.94, -0.88, mats.curbCream);
  addBox(gg, -0.36, 0.36, 1.02, 2.02, -0.92, -0.9, glassMat, false, false, false);
  addBox(gg, -0.43, -0.36, 1.02, 2.08, -0.94, -0.88, mats.limestone);
  addBox(gg, 0.36, 0.43, 1.02, 2.08, -0.94, -0.88, mats.limestone);
  addBox(gg, -0.43, 0.43, 2.02, 2.1, -0.94, -0.88, mats.limestone);
  addBox(gg, 0.28, 0.32, 0.92, 1.14, -0.98, -0.94, mats.areawayStone, false, false, false);

  // L-shaped walnut security desk (desk top y = 0.78m) + 2 angled CCTV monitors + switchbox + radio
  addBox(gg, -0.78, 0.78, 0.08, 0.78, 0.32, 0.8, mats.walnut, false, false, false);
  addBox(gg, 0.32, 0.78, 0.08, 0.78, -0.35, 0.32, mats.walnut, false, false, false);
  for (const mx of [-0.26, 0.26]) {
    addBox(gg, mx - 0.04, mx + 0.04, 0.78, 0.9, 0.54, 0.58, mats.wroughtIron, false, false, false);
    addBox(gg, mx - 0.19, mx + 0.19, 0.9, 1.14, 0.53, 0.58, mats.wroughtIron, false, false, false);
    addBox(gg, mx - 0.16, mx + 0.16, 0.92, 1.12, 0.51, 0.54, monitorMat, false, false, false);
  }
  addBox(gg, 0.42, 0.64, 0.78, 0.85, 0.0, 0.22, mats.wroughtIron, false, false, false);
  addBox(gg, 0.44, 0.49, 0.85, 0.88, 0.05, 0.1, mats.crimsonFlower, false, false, false);
  addBox(gg, 0.52, 0.57, 0.85, 0.88, 0.05, 0.1, mats.foliageSage, false, false, false);
  addBox(gg, -0.18, 0.18, 0.78, 0.83, 0.36, 0.46, mats.wroughtIron, false, false, false);
  addBox(gg, -0.22, 0.22, 2.15, 2.18, -0.22, 0.22, mats.lampGlow, false, false, false);

  // High-back swivel chair & seated 3D uniformed security officer (cap top y = 1.62m -> 0.56m headroom)
  addBox(gg, -0.2, 0.2, 0.4, 0.46, -0.24, 0.06, mats.wroughtIron, false, false, false);
  addBox(gg, -0.18, 0.18, 0.46, 1.12, -0.26, -0.18, mats.wroughtIron, false, false, false);
  addBox(gg, -0.2, 0.2, 0.82, 1.24, -0.18, 0.04, navyMat, false, false, false);
  addBox(gg, -0.07, 0.07, 1.12, 1.24, 0.03, 0.06, mats.limestone, false, false, false);
  addBox(gg, -0.1, 0.1, 1.26, 1.5, -0.16, 0.04, skinMat, false, false, false);
  addBox(gg, -0.115, 0.115, 1.5, 1.62, -0.17, 0.06, navyMat, false, false, false);

  // Stepped white alabaster roof cornice (y = 2.18..2.32m, overhang +0.16m)
  addBox(gg, -1.12, 1.12, 2.18, 2.25, -1.12, 1.12, mats.limestone);
  addBox(gg, -1.21, 1.21, 2.25, 2.32, -1.21, 1.21, mats.limestone);

  // Exact 8-vertex matte slate hip roof (y = 2.32..2.98m, flat ridge cap 0.42m x 0.42m)
  {
    const A: [number, number, number] = [-1.18, 2.32, -1.18];
    const B: [number, number, number] = [1.18, 2.32, -1.18];
    const C: [number, number, number] = [1.18, 2.32, 1.18];
    const D: [number, number, number] = [-1.18, 2.32, 1.18];
    const E: [number, number, number] = [-0.21, 2.98, -0.21];
    const F: [number, number, number] = [0.21, 2.98, -0.21];
    const G: [number, number, number] = [0.21, 2.98, 0.21];
    const H: [number, number, number] = [-0.21, 2.98, 0.21];
    const rp: number[] = [];
    const pq = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
    ) => {
      rp.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      rp.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
    };
    pq(D, C, G, H);
    pq(B, A, E, F);
    pq(A, D, H, E);
    pq(C, B, F, G);
    pq(H, G, F, E);
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rGeo.computeVertexNormals();
    const roof = new THREE.Mesh(rGeo, mats.slateRoof);
    roof.castShadow = true;
    roof.receiveShadow = true;
    roof.userData['outline'] = true;
    gg.add(roof);
  }

  // Under-eave PTZ Dome Security Camera on 0.18m L-bracket + rooftop climate unit & antenna mast
  addBox(gg, 0.96, 1.16, 2.12, 2.18, 0.96, 1.16, mats.wroughtIron);
  const ptz = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mats.wroughtIron);
  ptz.position.set(1.12, 2.04, 1.12);
  gg.add(ptz);
  const ptzLed = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), mats.beaconAmber);
  ptzLed.position.set(1.17, 2.06, 1.17);
  gg.add(ptzLed);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.85, 6), mats.areawayStone);
  mast.position.set(-0.55, 2.85, -0.55);
  gg.add(mast);
  addBox(gg, 0.25, 0.61, 2.38, 2.54, -0.68, -0.4, mats.areawayStone);

  group.add(gg);
}

/**
 * Builds a watertight mitered offset curb ribbon from `pts` using left-hand normal (-dz, dx).
 * Positive `offsetStart..offsetEnd` offsets to the left of the polyline direction.
 */
function addOffsetCurbRibbon(
  group: THREE.Group,
  pts: THREE.Vector2[],
  offsetStart: number,
  offsetEnd: number,
  height: number,
  yBase: number,
  mat: THREE.Material,
): void {
  if (pts.length < 2) return;
  const normals: THREE.Vector2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)]!;
    const next = pts[Math.min(pts.length - 1, i + 1)]!;
    const dx = next.x - prev.x;
    const dz = next.y - prev.y;
    const len = Math.hypot(dx, dz) || 1;
    normals.push(new THREE.Vector2(-dz / len, dx / len));
  }

  const flip = offsetEnd < offsetStart;
  const o0 = Math.min(offsetStart, offsetEnd);
  const o1 = Math.max(offsetStart, offsetEnd);
  const yTop = yBase + height;
  const positions: number[] = [];

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
  ) => {
    if (flip) {
      positions.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p1[0], p1[1], p1[2]);
      positions.push(p0[0], p0[1], p0[2], p3[0], p3[1], p3[2], p2[0], p2[1], p2[2]);
    } else {
      positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      positions.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
    }
  };

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const na = normals[i]!;
    const nb = normals[i + 1]!;

    const a0B: [number, number, number] = [a.x + na.x * o0, yBase, a.y + na.y * o0];
    const a1B: [number, number, number] = [a.x + na.x * o1, yBase, a.y + na.y * o1];
    const b0B: [number, number, number] = [b.x + nb.x * o0, yBase, b.y + nb.y * o0];
    const b1B: [number, number, number] = [b.x + nb.x * o1, yBase, b.y + nb.y * o1];

    const a0T: [number, number, number] = [a0B[0], yTop, a0B[2]];
    const a1T: [number, number, number] = [a1B[0], yTop, a1B[2]];
    const b0T: [number, number, number] = [b0B[0], yTop, b0B[2]];
    const b1T: [number, number, number] = [b1B[0], yTop, b1B[2]];

    pushQuad(a0T, a1T, b1T, b0T);
    pushQuad(a0B, a0T, b0T, b0B);
    pushQuad(a1T, a1B, b1B, b1T);
  }

  // Neat closed vertical end caps at start and end of clipped curb ribbon
  if (pts.length >= 2) {
    const nStart = normals[0]!;
    const s0B: [number, number, number] = [pts[0]!.x + nStart.x * o0, yBase, pts[0]!.y + nStart.y * o0];
    const s1B: [number, number, number] = [pts[0]!.x + nStart.x * o1, yBase, pts[0]!.y + nStart.y * o1];
    const s0T: [number, number, number] = [s0B[0], yTop, s0B[2]];
    const s1T: [number, number, number] = [s1B[0], yTop, s1B[2]];
    pushQuad(s0B, s1B, s1T, s0T);

    const last = pts.length - 1;
    const nEnd = normals[last]!;
    const e0B: [number, number, number] = [pts[last]!.x + nEnd.x * o0, yBase, pts[last]!.y + nEnd.y * o0];
    const e1B: [number, number, number] = [pts[last]!.x + nEnd.x * o1, yBase, pts[last]!.y + nEnd.y * o1];
    const e0T: [number, number, number] = [e0B[0], yTop, e0B[2]];
    const e1T: [number, number, number] = [e1B[0], yTop, e1B[2]];
    pushQuad(e1B, e0B, e0T, e1T);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData['outline'] = true;
  group.add(mesh);
}

function resamplePolyline(pts: THREE.Vector2[], maxStep = 0.22): THREE.Vector2[] {
  const out: THREE.Vector2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (i === 0) {
      out.push(p.clone());
      continue;
    }
    const prev = pts[i - 1]!;
    const dist = prev.distanceTo(p);
    const steps = Math.max(1, Math.ceil(dist / maxStep));
    for (let s = 1; s <= steps; s++) {
      out.push(new THREE.Vector2().lerpVectors(prev, p, s / steps));
    }
  }
  return out;
}

function clipPolylineOutsidePaths(
  curbPts: THREE.Vector2[],
  pathPolylines: { pts: THREE.Vector2[]; halfWidth: number }[],
): THREE.Vector2[][] {
  const sampled = resamplePolyline(curbPts, 0.22);
  const segments: THREE.Vector2[][] = [];
  let current: THREE.Vector2[] = [];

  for (const pt of sampled) {
    let inside = false;
    for (const path of pathPolylines) {
      const thresh = path.halfWidth + 0.08;
      if (distToPolylineSq(pt.x, pt.y, path.pts) <= thresh * thresh) {
        inside = true;
        break;
      }
    }
    if (inside) {
      if (current.length >= 4) segments.push(current);
      current = [];
    } else {
      current.push(pt);
    }
  }
  if (current.length >= 4) segments.push(current);
  return segments;
}

function addSmoothSplinePath(
  group: THREE.Group,
  waypoints: THREE.Vector2[],
  width: number,
  y: number,
  mat: THREE.Material,
  inkMat?: THREE.LineBasicMaterial,
  skipEdge?: (x: number, z: number) => boolean,
): THREE.Vector2[] {
  const spline = new THREE.SplineCurve(waypoints);
  const pts = spline.getPoints(56);
  const halfW = width * 0.5;

  const leftPts: THREE.Vector2[] = [];
  const rightPts: THREE.Vector2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)]!;
    const next = pts[Math.min(pts.length - 1, i + 1)]!;
    const dx = next.x - prev.x;
    const dz = next.y - prev.y;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const p = pts[i]!;
    leftPts.push(new THREE.Vector2(p.x - nx * halfW, -(p.y - nz * halfW)));
    rightPts.push(new THREE.Vector2(p.x + nx * halfW, -(p.y + nz * halfW)));
  }

  const shape = new THREE.Shape();
  shape.moveTo(leftPts[0]!.x, leftPts[0]!.y);
  for (let i = 1; i < leftPts.length; i++) {
    shape.lineTo(leftPts[i]!.x, leftPts[i]!.y);
  }
  for (let i = rightPts.length - 1; i >= 0; i--) {
    shape.lineTo(rightPts[i]!.x, rightPts[i]!.y);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.userData['outline'] = false;
  group.add(mesh);

  if (inkMat) {
    const linePos: number[] = [];
    const pushSide = (sidePts: THREE.Vector2[]) => {
      for (let i = 0; i < sidePts.length - 1; i++) {
        const a = sidePts[i]!;
        const b = sidePts[i + 1]!;
        const mx = (a.x + b.x) * 0.5;
        const mz = -(a.y + b.y) * 0.5;
        if (skipEdge && skipEdge(mx, mz)) continue;
        linePos.push(a.x, y + 0.004, -a.y, b.x, y + 0.004, -b.y);
      }
    };
    pushSide(leftPts);
    pushSide(rightPts);
    if (linePos.length > 0) {
      const lGeo = new THREE.BufferGeometry();
      lGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
      const lines = new THREE.LineSegments(lGeo, inkMat);
      lines.castShadow = false;
      group.add(lines);
    }
  }
  return pts;
}

function addSouthOvalDriveWithCurbs(
  group: THREE.Group,
  cx: number,
  cz: number,
  rxIn: number,
  rzIn: number,
  rxOut: number,
  rzOut: number,
  y: number,
  segments: number,
  mats: WhiteHouseMaterialSet,
): void {
  // Upward-facing THREE.Shape (outer ellipse minus inner ellipse hole)
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, rxOut, rzOut, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, rxIn, rzIn, 0, Math.PI * 2, true, 0);
  shape.holes.push(hole);

  const geo = new THREE.ShapeGeometry(shape, segments);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mats.asphalt);
  mesh.position.set(cx, y, cz);
  mesh.receiveShadow = true;
  mesh.userData['outline'] = true;
  group.add(mesh);

  // Raised white limestone curbs (h = 0.14m, w = 0.22m) clipped outside South Portico patio & path openings
  const buildCurbArcs = (
    rx: number,
    rz: number,
    isInner: boolean,
    gaps: [number, number][],
  ) => {
    const positions: number[] = [];
    const normals: number[] = [];
    const halfW = 0.11;
    const y0 = 0.0;
    const y1 = 0.14;
    const rSign = isInner ? -1 : 1;

    const inGap = (ang: number) => {
      for (const [g0, g1] of gaps) {
        if (ang >= g0 && ang <= g1) return true;
      }
      return false;
    };

    const pushQuad = (
      ax: number, ay: number, az: number,
      bx: number, by: number, bz: number,
      cxp: number, cyp: number, czp: number,
      dx: number, dy: number, dz: number,
      nx: number, ny: number, nz: number,
    ) => {
      positions.push(ax, ay, az, bx, by, bz, cxp, cyp, czp);
      positions.push(ax, ay, az, cxp, cyp, czp, dx, dy, dz);
      for (let k = 0; k < 6; k++) normals.push(nx, ny, nz);
    };

    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2 - Math.PI;
      const a1 = ((i + 1) / segments) * Math.PI * 2 - Math.PI;
      const aMid = (a0 + a1) * 0.5;
      if (inGap(aMid)) continue;

      const midX = cx + Math.cos(aMid) * rx;
      const midZ = cz + Math.sin(aMid) * rz;
      // Clip cleanly outside South Portico semicircular terrace (center (0, -5.30), r = 6.65m)
      if (Math.hypot(midX, midZ + 5.3) <= 6.65) continue;

      const pt = (a: number, dr: number): [number, number] => [
        cx + Math.cos(a) * (rx + dr),
        cz + Math.sin(a) * (rz + dr),
      ];
      const [i0x, i0z] = pt(a0, rSign > 0 ? 0 : -halfW * 2);
      const [o0x, o0z] = pt(a0, rSign > 0 ? halfW * 2 : 0);
      const [i1x, i1z] = pt(a1, rSign > 0 ? 0 : -halfW * 2);
      const [o1x, o1z] = pt(a1, rSign > 0 ? halfW * 2 : 0);

      // Top face (+Y)
      pushQuad(i0x, y1, i0z, i1x, y1, i1z, o1x, y1, o1z, o0x, y1, o0z, 0, 1, 0);
      const nx = Math.cos(aMid);
      const nz = Math.sin(aMid);
      // Outer side
      pushQuad(o0x, y0, o0z, o0x, y1, o0z, o1x, y1, o1z, o1x, y0, o1z, nx, 0, nz);
      // Inner side
      pushQuad(i1x, y0, i1z, i1x, y1, i1z, i0x, y1, i0z, i0x, y0, i0z, -nx, 0, -nz);
    }

    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    cGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    const cMesh = new THREE.Mesh(cGeo, mats.curbCream);
    cMesh.castShadow = true;
    cMesh.receiveShadow = true;
    cMesh.userData['outline'] = true;
    group.add(cMesh);
  };

  buildCurbArcs(rxIn, rzIn, true, [
    [Math.PI * 0.5 - 0.09, Math.PI * 0.5 + 0.09],
  ]);
  buildCurbArcs(rxOut, rzOut, false, [
    [Math.PI * 0.5 - 0.075, Math.PI * 0.5 + 0.075],
    [0.76, 0.86], // Exact SW Presidential Walkway width (da = 0.050 rad)
    [2.294, 2.386], // Exact SE Garden Walk Oval Branch width (da = 0.046 rad)
  ]);
}

function distToPolylineSq(x: number, z: number, pts: THREE.Vector2[]): number {
  let minSq = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const abx = b.x - a.x;
    const abz = b.y - a.y;
    const lenSq = abx * abx + abz * abz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.y) * abz) / lenSq));
    const px = a.x + t * abx;
    const pz = a.y + t * abz;
    const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (dSq < minSq) minSq = dSq;
  }
  return minSq;
}

function isPointInPolygon(x: number, z: number, poly: THREE.Vector2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i]!.x;
    const zi = poly[i]!.y;
    const xj = poly[j]!.x;
    const zj = poly[j]!.y;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Modular builder for Part 4: Single-Source-of-Truth North Driveway Forecourt & Curbs,
 * Seamless Filleted West/East Wing Spurs, Off-Road Curved Footpaths, Prop Clearance Guard,
 * Crimson-Ringed Fountain, Sculpted Boxwoods, South Lawn Oval Park, Helipad & Guardhouses.
 */
export function buildNorthAndSouthGrounds(raw: THREE.Group, mats: WhiteHouseMaterialSet): void {
  addBox(raw, -39.0, 39.0, 0.0, 0.015, -28.0, 28.0, mats.lawn, false, true, false);

  const footpathObstacles: { pts: THREE.Vector2[]; halfWidth: number }[] = [];
  const addClippedCurb = (
    curbPts: THREE.Vector2[],
    offsetStart: number,
    offsetEnd: number,
    height: number,
    yBase: number,
  ) => {
    for (const seg of clipPolylineOutsidePaths(curbPts, footpathObstacles)) {
      addOffsetCurbRibbon(raw, seg, offsetStart, offsetEnd, height, yBase, mats.curbCream);
    }
  };

  // =========================================================================
  // 1. SINGLE-SOURCE-OF-TRUTH CURVE ARRAYS FOR NORTH DRIVEWAY & ZERO-BLEED CURBS
  // =========================================================================
  const innerCurve = new THREE.CurvePath<THREE.Vector2>();
  innerCurve.add(
    new THREE.CubicBezierCurve(
      new THREE.Vector2(-20.8, 27.4),
      new THREE.Vector2(-20.8, 19.2),
      new THREE.Vector2(-12.5, 13.6),
      new THREE.Vector2(0.0, 13.6),
    ),
  );
  innerCurve.add(
    new THREE.CubicBezierCurve(
      new THREE.Vector2(0.0, 13.6),
      new THREE.Vector2(12.5, 13.6),
      new THREE.Vector2(20.8, 19.2),
      new THREE.Vector2(20.8, 27.4),
    ),
  );
  const innerPts = innerCurve.getPoints(64);

  const outerEastCurve = new THREE.CubicBezierCurve(
    new THREE.Vector2(-24.2, 27.4),
    new THREE.Vector2(-24.2, 19.2),
    new THREE.Vector2(-19.5, 11.2),
    new THREE.Vector2(-9.6, 9.6),
  );
  const outerWestCurve = new THREE.CubicBezierCurve(
    new THREE.Vector2(9.6, 9.6),
    new THREE.Vector2(19.5, 11.2),
    new THREE.Vector2(24.2, 19.2),
    new THREE.Vector2(24.2, 27.4),
  );
  const outerEastPts = outerEastCurve.getPoints(36);
  const outerWestPts = outerWestCurve.getPoints(36);

  const outerPts: THREE.Vector2[] = [
    ...outerEastPts,
    new THREE.Vector2(-9.6, 6.85),
    new THREE.Vector2(9.6, 6.85),
    ...outerWestPts,
  ];

  // Unified asphalt road THREE.Shape directly from outerPts + reversed innerPts
  const driveShape = new THREE.Shape();
  driveShape.moveTo(outerPts[0]!.x, -outerPts[0]!.y);
  for (let i = 1; i < outerPts.length; i++) {
    driveShape.lineTo(outerPts[i]!.x, -outerPts[i]!.y);
  }
  for (let i = innerPts.length - 1; i >= 0; i--) {
    driveShape.lineTo(innerPts[i]!.x, -innerPts[i]!.y);
  }
  driveShape.closePath();

  const driveGeo = new THREE.ShapeGeometry(driveShape);
  driveGeo.rotateX(-Math.PI / 2);
  const driveMesh = new THREE.Mesh(driveGeo, mats.asphalt);
  driveMesh.position.y = 0.03;
  driveMesh.receiveShadow = true;
  raw.add(driveMesh);

  addBox(raw, -24.2, -20.8, 0.0, 0.03, 27.4, 28.0, mats.asphalt, false, true, false);
  addBox(raw, 20.8, 24.2, 0.0, 0.03, 27.4, 28.0, mats.asphalt, false, true, false);

  // Zero-bleed inner curb: offset innerPts INWARD (+0.00..+0.24m into grass), clipped cleanly around footpaths
  addClippedCurb(innerPts, 0.0, 0.24, 0.14, 0.02);

  // =========================================================================
  // 2. SEAMLESS CURVED T-JUNCTIONS FOR WEST WING & EAST WING ROAD SPURS
  // =========================================================================
  // Split outerEastPts & outerWestPts around spur mouths (indices 16..24) so outer curbs break cleanly
  const eastSpurIdx0 = 16;
  const eastSpurIdx1 = 24;
  const westSpurIdx0 = 12;
  const westSpurIdx1 = 20;

  addClippedCurb(outerEastPts.slice(0, eastSpurIdx0 + 1), -0.24, 0.0, 0.14, 0.02);
  addClippedCurb(outerEastPts.slice(eastSpurIdx1), -0.24, 0.0, 0.14, 0.02);
  addClippedCurb(outerWestPts.slice(0, westSpurIdx0 + 1), -0.24, 0.0, 0.14, 0.02);
  addClippedCurb(outerWestPts.slice(westSpurIdx1), -0.24, 0.0, 0.14, 0.02);

  // West Wing filleted T-junction spur, stadium turnaround (x=21.6..30.2, z=6.0..12.8) & gate apron
  const wA = outerWestPts[westSpurIdx0]!;
  const wB = outerWestPts[westSpurIdx1]!;
  const westSpurShape = new THREE.Shape();
  westSpurShape.moveTo(wA.x - 0.5, -wA.y);
  westSpurShape.quadraticCurveTo(20.2, -9.8, 22.0, -7.8);
  westSpurShape.quadraticCurveTo(22.4, -6.0, 24.4, -6.0);
  westSpurShape.lineTo(28.0, -6.0);
  westSpurShape.quadraticCurveTo(30.2, -6.0, 30.2, -8.2);
  westSpurShape.lineTo(30.2, -9.8);
  westSpurShape.lineTo(38.4, -9.8);
  westSpurShape.lineTo(38.4, -13.0);
  westSpurShape.lineTo(23.0, -13.0);
  westSpurShape.quadraticCurveTo(21.2, -13.2, wB.x - 0.5, -wB.y);
  westSpurShape.closePath();
  const westSpurGeo = new THREE.ShapeGeometry(westSpurShape, 24);
  westSpurGeo.rotateX(-Math.PI / 2);
  const westSpurMesh = new THREE.Mesh(westSpurGeo, mats.asphalt);
  westSpurMesh.position.y = 0.029;
  westSpurMesh.receiveShadow = true;
  raw.add(westSpurMesh);

  // Continuous West Wing turnaround & spur curbs (automatically clipped around footpaths)
  addClippedCurb(
    new THREE.QuadraticBezierCurve(wA, new THREE.Vector2(20.2, 9.8), new THREE.Vector2(21.0, 8.9)).getPoints(12),
    -0.22,
    0.0,
    0.14,
    0.02,
  );
  addClippedCurb(
    [
      ...new THREE.QuadraticBezierCurve(new THREE.Vector2(22.6, 13.0), new THREE.Vector2(21.2, 13.2), wB).getPoints(12),
    ],
    -0.22,
    0.0,
    0.14,
    0.02,
  );
  addClippedCurb([new THREE.Vector2(22.6, 13.0), new THREE.Vector2(28.7, 13.0)], -0.22, 0.0, 0.14, 0.02);
  addClippedCurb([new THREE.Vector2(35.5, 13.0), new THREE.Vector2(38.4, 13.0)], -0.22, 0.0, 0.14, 0.02);
  addClippedCurb([new THREE.Vector2(30.2, 9.7), new THREE.Vector2(38.4, 9.7)], 0.0, 0.22, 0.14, 0.02);

  // =========================================================================
  // 2A. NEOCLASSICAL COVERED EXECUTIVE PARKING PAVILION (x: 27.4..36.8, z: 13.0..23.8)
  // =========================================================================
  {
    const pkShape = new THREE.Shape();
    pkShape.moveTo(28.7, -13.0);
    pkShape.quadraticCurveTo(30.3, -13.4, 30.3, -15.4);
    pkShape.lineTo(27.4, -15.4);
    pkShape.lineTo(27.4, -23.8);
    pkShape.lineTo(36.8, -23.8);
    pkShape.lineTo(36.8, -15.4);
    pkShape.lineTo(33.9, -15.4);
    pkShape.quadraticCurveTo(33.9, -13.4, 35.5, -13.0);
    pkShape.closePath();
    const pkGeo = new THREE.ShapeGeometry(pkShape, 16);
    pkGeo.rotateX(-Math.PI / 2);
    const pkMesh = new THREE.Mesh(pkGeo, mats.asphalt);
    pkMesh.position.y = 0.03;
    pkMesh.receiveShadow = true;
    raw.add(pkMesh);

    // Continuous raised white limestone curbs around parking bay & 1.6m filleted throat
    addOffsetCurbRibbon(
      raw,
      [
        ...new THREE.QuadraticBezierCurve(
          new THREE.Vector2(28.7, 13.0),
          new THREE.Vector2(30.3, 13.4),
          new THREE.Vector2(30.3, 15.4),
        ).getPoints(10),
        new THREE.Vector2(27.4, 15.4),
        new THREE.Vector2(27.4, 16.4),
      ],
      0.0,
      0.22,
      0.14,
      0.02,
      mats.curbCream,
    );
    addOffsetCurbRibbon(
      raw,
      [
        new THREE.Vector2(27.4, 17.65),
        new THREE.Vector2(27.4, 23.8),
        new THREE.Vector2(36.8, 23.8),
        new THREE.Vector2(36.8, 15.4),
        new THREE.Vector2(33.9, 15.4),
        ...new THREE.QuadraticBezierCurve(
          new THREE.Vector2(33.9, 15.4),
          new THREE.Vector2(33.9, 13.4),
          new THREE.Vector2(35.5, 13.0),
        ).getPoints(10),
      ],
      0.0,
      0.22,
      0.14,
      0.02,
      mats.curbCream,
    );

    // 1.25m pale cream-stone pedestrian sidewalk link from parking bay to NW Guardhouse pad
    addBox(raw, 25.4, 27.4, 0.0, 0.042, 16.4, 17.65, mats.travertine, false, true, false);
    addBox(raw, 25.4, 26.65, 0.0, 0.042, 17.65, 24.4, mats.travertine, false, true, false);

    // 2 rows of 5 slim classical square white alabaster columns aligned on stall dividing lines
    const colXs = [27.5, 29.8, 32.1, 34.4, 36.7];
    for (const cx of colXs) {
      for (const cz of [18.45, 23.65]) {
        addBox(raw, cx - 0.18, cx + 0.18, 0.03, 0.21, cz - 0.18, cz + 0.18, mats.limestone);
        addBox(raw, cx - 0.12, cx + 0.12, 0.21, 2.75, cz - 0.12, cz + 0.12, mats.limestone);
        addBox(raw, cx - 0.16, cx + 0.16, 2.75, 2.85, cz - 0.16, cz + 0.16, mats.limestone);
      }
      // Crisp white stall divider lines (w = 0.08m, y = 0.036m)
      addBox(raw, cx - 0.04, cx + 0.04, 0.03, 0.036, 18.5, 23.6, mats.markingWhite, false, false, false);
    }

    // Stepped classical entablature (architrave + projecting cornice cap) & warm cream soffit + 4 LED panels
    addBox(raw, 27.3, 36.9, 2.85, 3.05, 18.25, 23.85, mats.limestone);
    addBox(raw, 27.14, 37.06, 3.05, 3.25, 18.09, 24.01, mats.limestone);
    addBox(raw, 27.4, 36.8, 2.82, 2.85, 18.35, 23.75, mats.curbCream, false, false, false);

    // Exact 8-vertex low-pitched matte slate hip roof (y = 3.25..4.10m)
    {
      const A: [number, number, number] = [27.2, 3.25, 18.15];
      const B: [number, number, number] = [37.0, 3.25, 18.15];
      const C: [number, number, number] = [37.0, 3.25, 23.95];
      const D: [number, number, number] = [27.2, 3.25, 23.95];
      const E: [number, number, number] = [28.8, 4.1, 19.8];
      const F: [number, number, number] = [35.4, 4.1, 19.8];
      const G: [number, number, number] = [35.4, 4.1, 22.3];
      const H: [number, number, number] = [28.8, 4.1, 22.3];
      const rp: number[] = [];
      const pq = (
        p0: [number, number, number],
        p1: [number, number, number],
        p2: [number, number, number],
        p3: [number, number, number],
      ) => {
        rp.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
        rp.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
      };
      pq(D, C, G, H);
      pq(B, A, E, F);
      pq(A, D, H, E);
      pq(C, B, F, G);
      pq(H, G, F, E);
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
      rGeo.computeVertexNormals();
      const roof = new THREE.Mesh(rGeo, mats.slateRoof);
      roof.castShadow = true;
      roof.receiveShadow = true;
      roof.userData['outline'] = true;
      raw.add(roof);
    }

    // 4 recessed LED downlight panels + 4 precast concrete wheel stops
    const stallXs = [28.65, 30.95, 33.25, 35.55];
    for (const sx of stallXs) {
      addBox(raw, sx - 0.35, sx + 0.35, 2.8, 2.825, 20.7, 21.4, mats.lampGlow, false, false, false);
      addBox(raw, sx - 0.72, sx + 0.72, 0.03, 0.16, 23.06, 23.24, mats.travertine);
    }

    // Outer low trimmed dark-green boxwood hedges clear of driveway mouth & walkway
    addBox(raw, 27.2, 37.0, 0.02, 0.46, 24.1, 24.55, mats.boxwoodDark);
    addBox(raw, 37.05, 37.5, 0.02, 0.46, 15.4, 24.1, mats.boxwoodDark);
    addBox(raw, 26.8, 27.25, 0.02, 0.46, 18.0, 24.1, mats.boxwoodDark);
  }

  // Connected West Colonnade Courtyard Promenade (width = 2.0m, y = 0.042m, zero road crossings)
  addBox(raw, 9.0, 24.0, 0.0, 0.042, 2.0, 4.0, mats.travertine, false, true, true);
  addBox(raw, 9.0, 24.0, 0.042, 0.14, 3.96, 4.1, mats.curbCream);
  addBox(raw, 9.0, 10.6, 0.0, 0.042, 4.0, 8.8, mats.travertine, false, true, false);
  addBox(raw, 22.2, 24.0, 0.0, 0.042, 3.6, 6.0, mats.travertine, false, true, true);
  // Link West Wing front promenade cleanly to West Pedestrian Security Gate (x = 38.4, z = 4.0..5.8)
  addBox(raw, 27.8, 38.4, 0.0, 0.042, 4.0, 5.8, mats.travertine, false, true, true);
  // Low trimmed boxwood hedges & framed circular white-stone curbed floral beds
  addBox(raw, 10.9, 13.8, 0.02, 0.48, 4.45, 4.95, mats.boxwoodMid);
  addBox(raw, 16.0, 20.5, 0.02, 0.48, 4.45, 4.95, mats.boxwoodMid);
  for (const [fx, fz] of [[11.2, 7.2], [19.8, 7.2]] as [number, number][]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 20), mats.curbCream);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(fx, 0.06, fz);
    ring.userData['outline'] = true;
    raw.add(ring);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 16), mats.walnut);
    soil.position.set(fx, 0.03, fz);
    raw.add(soil);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), mats.boxwoodDark);
      bush.position.set(fx + Math.cos(a) * 0.28, 0.14, fz + Math.sin(a) * 0.28);
      raw.add(bush);
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 6, 5),
        k % 2 === 0 ? mats.crimsonFlower : mats.limestone,
      );
      fl.position.set(fx + Math.cos(a) * 0.24, 0.26, fz + Math.sin(a) * 0.24);
      raw.add(fl);
    }
    const centerFl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), mats.crimsonFlower);
    centerFl.position.set(fx, 0.28, fz);
    raw.add(centerFl);
  }
  addHeritageLamp(raw, 12.6, 0, 7.4, mats);
  addHeritageLamp(raw, 17.6, 0, 7.4, mats);

  // =========================================================================
  // 2B. SPACIOUS EAST WING VISITORS' FORECOURT & DROP-OFF DRIVE (x: -38.4..-31.0)
  // =========================================================================
  // East Wing Visitors' Stone Arrival Plaza (2.4m wide, x: -33.4..-31.0, z: -6.8..+4.0)
  addBox(raw, -33.4, -31.0, 0.0, 0.042, -6.8, 4.0, mats.curbCream, false, true, true);
  addBox(raw, -33.58, -33.4, 0.02, 0.14, -6.8, -2.3, mats.limestone);
  addBox(raw, -33.58, -33.4, 0.02, 0.14, -0.5, 4.0, mats.limestone);

  // Unobstructed 3.6m Curbed East Executive Drop-Off Drive (x: -37.0..-33.4) sweeping into East Service Road (z: 9.8..13.0)
  const eA = outerEastPts[eastSpurIdx0]!;
  const eB = outerEastPts[eastSpurIdx1]!;
  const eastSpurShape = new THREE.Shape();
  eastSpurShape.moveTo(eA.x + 0.5, -eA.y);
  eastSpurShape.quadraticCurveTo(-21.2, -13.2, -23.5, -13.0);
  eastSpurShape.lineTo(-38.4, -13.0);
  eastSpurShape.lineTo(-38.4, -9.8);
  eastSpurShape.lineTo(-37.0, -9.8);
  eastSpurShape.lineTo(-37.0, 6.8);
  eastSpurShape.lineTo(-33.4, 6.8);
  eastSpurShape.lineTo(-33.4, -7.8);
  eastSpurShape.quadraticCurveTo(-33.4, -9.8, -31.4, -9.8);
  eastSpurShape.lineTo(-22.8, -9.8);
  eastSpurShape.quadraticCurveTo(-20.5, -10.0, eB.x + 0.5, -eB.y);
  eastSpurShape.closePath();
  const eastSpurGeo = new THREE.ShapeGeometry(eastSpurShape, 24);
  eastSpurGeo.rotateX(-Math.PI / 2);
  const eastSpurMesh = new THREE.Mesh(eastSpurGeo, mats.asphalt);
  eastSpurMesh.position.y = 0.03;
  eastSpurMesh.receiveShadow = true;
  raw.add(eastSpurMesh);

  addClippedCurb(
    new THREE.QuadraticBezierCurve(eA, new THREE.Vector2(-21.2, 13.2), new THREE.Vector2(-23.5, 13.0)).getPoints(12),
    -0.22,
    0.0,
    0.14,
    0.02,
  );
  addClippedCurb(
    new THREE.QuadraticBezierCurve(new THREE.Vector2(-22.8, 9.8), new THREE.Vector2(-20.5, 10.0), eB).getPoints(12),
    -0.22,
    0.0,
    0.14,
    0.02,
  );
  // Continuous raised white curbs along East drop-off drive & service connector (broken for ERV bay at x = -34.0..-30.0)
  addClippedCurb([new THREE.Vector2(-23.5, 13.0), new THREE.Vector2(-30.0, 13.0)], -0.22, 0.0, 0.14, 0.02);
  addClippedCurb([new THREE.Vector2(-34.0, 13.0), new THREE.Vector2(-38.4, 13.0)], -0.22, 0.0, 0.14, 0.02);

  // =========================================================================
  // 2C. NORTH-EAST SECURITY COMMAND PAVILION & 2-STALL ERV BAY
  // =========================================================================
  {
    // 2-Stall Secret Service Emergency Response Vehicle (ERV) Bay (x: -34.5..-29.5, z: 13.0..18.4)
    const ervShape = new THREE.Shape();
    ervShape.moveTo(-34.0, -13.0);
    ervShape.quadraticCurveTo(-33.4, -13.5, -34.5, -15.0);
    ervShape.lineTo(-34.5, -18.4);
    ervShape.lineTo(-29.5, -18.4);
    ervShape.lineTo(-29.5, -15.0);
    ervShape.quadraticCurveTo(-30.6, -13.5, -30.0, -13.0);
    ervShape.closePath();
    const ervGeo = new THREE.ShapeGeometry(ervShape, 14);
    ervGeo.rotateX(-Math.PI / 2);
    const ervMesh = new THREE.Mesh(ervGeo, mats.asphalt);
    ervMesh.position.y = 0.03;
    ervMesh.receiveShadow = true;
    raw.add(ervMesh);

    addOffsetCurbRibbon(
      raw,
      [
        ...new THREE.QuadraticBezierCurve(
          new THREE.Vector2(-34.0, 13.0),
          new THREE.Vector2(-33.4, 13.5),
          new THREE.Vector2(-34.5, 15.0),
        ).getPoints(8),
        new THREE.Vector2(-34.5, 18.4),
        new THREE.Vector2(-29.5, 18.4),
        new THREE.Vector2(-29.5, 15.0),
        ...new THREE.QuadraticBezierCurve(
          new THREE.Vector2(-29.5, 15.0),
          new THREE.Vector2(-30.6, 13.5),
          new THREE.Vector2(-30.0, 13.0),
        ).getPoints(8),
      ],
      0.0,
      0.22,
      0.14,
      0.02,
      mats.curbCream,
    );

    // Neoclassical Security Command & Visitor Check-In Pavilion (x: -34.9..-28.7, z: 19.6..24.0)
    addBox(raw, -35.2, -28.4, 0.0, 0.042, 19.3, 24.3, mats.travertine, false, true, true);
    addBox(raw, -36.0, -34.9, 0.0, 0.042, 18.0, 22.6, mats.travertine, false, true, false);
    // Raised cream-limestone entry threshold step
    addBox(raw, -35.48, -34.9, 0.042, 0.14, 20.95, 22.65, mats.curbCream);

    // Main alabaster limestone body (x: -34.9..-28.7, z: 19.6..24.0, y: 0.04..2.75m)
    addBox(raw, -34.9, -28.7, 0.04, 2.75, 19.6, 24.0, mats.limestone);

    // Limestone Water-Table Base Plinth (0.42m tall, +0.04m proud, split cleanly at side doorway z = 21.0..22.6)
    addBox(raw, -34.94, -28.66, 0.04, 0.46, 24.0, 24.04, mats.areawayStone);
    addBox(raw, -34.94, -28.66, 0.04, 0.46, 19.56, 19.6, mats.areawayStone);
    addBox(raw, -28.7, -28.66, 0.04, 0.46, 19.56, 24.04, mats.areawayStone);
    addBox(raw, -34.94, -34.9, 0.04, 0.46, 19.56, 21.02, mats.areawayStone);
    addBox(raw, -34.94, -34.9, 0.04, 0.46, 22.58, 24.04, mats.areawayStone);
    // Crisp beveled drip molding cap (y = 0.46..0.51m, +0.055m proud)
    addBox(raw, -34.955, -28.645, 0.46, 0.51, 24.0, 24.055, mats.curbCream);
    addBox(raw, -34.955, -28.645, 0.46, 0.51, 19.545, 19.6, mats.curbCream);
    addBox(raw, -28.7, -28.645, 0.46, 0.51, 19.545, 24.055, mats.curbCream);
    addBox(raw, -34.955, -34.9, 0.46, 0.51, 19.545, 21.02, mats.curbCream);
    addBox(raw, -34.955, -34.9, 0.46, 0.51, 22.58, 24.055, mats.curbCream);

    // 4 Vertical Neoclassical Corner Pilasters (0.36m wide, +0.05m proud) with base blocks & capitals
    for (const px of [-34.77, -28.83]) {
      for (const pz of [19.73, 23.87]) {
        addBox(raw, px - 0.18, px + 0.18, 0.04, 2.75, pz - 0.18, pz + 0.18, mats.limestone);
        addBox(raw, px - 0.21, px + 0.21, 0.04, 0.5, pz - 0.21, pz + 0.21, mats.areawayStone);
        addBox(raw, px - 0.21, px + 0.21, 2.6, 2.75, pz - 0.21, pz + 0.21, mats.limestone);
      }
    }

    // Layered 2-tier white cornice fascia (y = 2.75..2.98m)
    addBox(raw, -35.0, -28.6, 2.75, 2.86, 19.5, 24.1, mats.limestone);
    addBox(raw, -35.08, -28.52, 2.86, 2.98, 19.42, 24.18, mats.limestone);

    // Exterior CCTV dome cameras on opposite eaves corners + bronze Security Command plaque
    for (const [cx, cz] of [
      [-34.96, 19.54],
      [-28.64, 24.06],
    ] as [number, number][]) {
      addBox(raw, cx - 0.06, cx + 0.06, 2.68, 2.75, cz - 0.06, cz + 0.06, mats.wroughtIron);
      const cam = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mats.wroughtIron);
      cam.position.set(cx, 2.63, cz);
      raw.add(cam);
    }
    addBox(raw, -34.95, -34.9, 1.65, 1.92, 20.15, 20.65, mats.wroughtIron);
    addBox(raw, -34.96, -34.94, 1.71, 1.86, 20.22, 20.58, mats.bannerGold, false, false, false);

    // Outward-Layered Framed Neoclassical Windows (all 6 front +Z and rear -Z windows)
    const cmdGlassMat = new THREE.MeshStandardMaterial({ color: 0x466780, roughness: 0.16, metalness: 0.06 });
    const cmdShineMat = new THREE.MeshStandardMaterial({ color: 0x8eb7d4, roughness: 0.12, metalness: 0.04 });
    for (const wx of [-33.6, -31.8, -30.0]) {
      for (const dir of [-1, 1]) {
        const wf = dir > 0 ? 24.0 : 19.6;
        const zG0 = dir > 0 ? wf + 0.005 : wf - 0.022;
        const zG1 = dir > 0 ? wf + 0.022 : wf - 0.005;
        const zS0 = dir > 0 ? wf + 0.022 : wf - 0.026;
        const zS1 = dir > 0 ? wf + 0.026 : wf - 0.022;
        const zM0 = dir > 0 ? wf : wf - 0.038;
        const zM1 = dir > 0 ? wf + 0.038 : wf;
        const zSill0 = dir > 0 ? wf : wf - 0.085;
        const zSill1 = dir > 0 ? wf + 0.085 : wf;
        const zL0 = dir > 0 ? wf : wf - 0.095;
        const zL1 = dir > 0 ? wf + 0.095 : wf;

        // Steel-blue armored glass + diagonal sky-shine reflection stripe
        addBox(raw, wx - 0.42, wx + 0.42, 0.86, 2.04, zG0, zG1, cmdGlassMat, false, false, false);
        const shine = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.98, 0.006), cmdShineMat);
        shine.position.set(wx - 0.12, 1.45, (zS0 + zS1) * 0.5);
        shine.rotation.z = -0.32;
        raw.add(shine);
        // White outer casing frame + 2x3 colonial mullions
        addBox(raw, wx - 0.48, wx - 0.42, 0.86, 2.1, zM0, zM1, mats.limestone);
        addBox(raw, wx + 0.42, wx + 0.48, 0.86, 2.1, zM0, zM1, mats.limestone);
        addBox(raw, wx - 0.48, wx + 0.48, 2.04, 2.1, zM0, zM1, mats.limestone);
        addBox(raw, wx - 0.02, wx + 0.02, 0.86, 2.04, zM0, zM1, mats.limestone, false, false, false);
        addBox(raw, wx - 0.42, wx + 0.42, 1.24, 1.28, zM0, zM1, mats.limestone, false, false, false);
        addBox(raw, wx - 0.42, wx + 0.42, 1.64, 1.68, zM0, zM1, mats.limestone, false, false, false);
        // Projecting limestone sill + 2 tiny sill corbel blocks + neoclassical lintel hood
        addBox(raw, wx - 0.52, wx + 0.52, 0.79, 0.86, zSill0, zSill1, mats.curbCream);
        addBox(raw, wx - 0.44, wx - 0.34, 0.71, 0.79, zM0, zM1, mats.curbCream);
        addBox(raw, wx + 0.34, wx + 0.44, 0.71, 0.79, zM0, zM1, mats.curbCream);
        addBox(raw, wx - 0.54, wx + 0.54, 2.1, 2.24, zL0, zL1, mats.limestone);
      }
    }

    // Upgraded High-Security Neoclassical Side Entrance (x = -34.9, z = 21.8)
    const secDoorMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.48, metalness: 0.14 });
    const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe8, roughness: 0.28, metalness: 0.18 });
    const badgeLedMat = new THREE.MeshStandardMaterial({
      color: 0x2ecc71,
      emissive: 0x2ecc71,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    // Molded limestone door surround (+0.05m proud)
    addBox(raw, -34.95, -34.9, 0.14, 2.26, 21.02, 21.14, mats.limestone);
    addBox(raw, -34.95, -34.9, 0.14, 2.26, 22.46, 22.58, mats.limestone);
    addBox(raw, -34.96, -34.9, 2.16, 2.28, 21.02, 22.58, mats.limestone);
    // Reinforced dark charcoal-bronze security door + upper ballistic vision glass + steel push-bar + kickplate
    addBox(raw, -34.94, -34.89, 0.14, 2.16, 21.14, 22.46, secDoorMat);
    addBox(raw, -34.955, -34.935, 1.32, 2.02, 21.38, 22.22, cmdGlassMat, false, false, false);
    addBox(raw, -34.96, -34.935, 0.14, 0.38, 21.16, 22.44, brushedSteelMat, false, false, false);
    addBox(raw, -34.98, -34.94, 1.04, 1.1, 21.3, 22.3, brushedSteelMat, false, false, false);
    // Overhanging stone canopy + 2 sculpted limestone corbel brackets
    addBox(raw, -35.85, -34.9, 2.28, 2.46, 20.62, 22.98, mats.limestone);
    for (const bz of [20.82, 22.78]) {
      addBox(raw, -35.62, -34.9, 2.06, 2.28, bz - 0.08, bz + 0.08, mats.limestone);
      addBox(raw, -35.34, -34.9, 1.88, 2.06, bz - 0.07, bz + 0.07, mats.limestone);
    }
    // Biometric badge reader & PIN keypad with glowing green LED + 2 warm brass security wall sconces
    addBox(raw, -34.96, -34.9, 1.14, 1.34, 20.86, 20.98, mats.wroughtIron);
    addBox(raw, -34.965, -34.95, 1.28, 1.31, 20.9, 20.94, badgeLedMat, false, false, false);
    for (const sz of [20.84, 22.76]) {
      addBox(raw, -34.98, -34.9, 1.68, 1.76, sz - 0.05, sz + 0.05, mats.wroughtIron);
      const sconceGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mats.lampGlow);
      sconceGlobe.position.set(-35.0, 1.82, sz);
      raw.add(sconceGlobe);
    }

    // 8-vertex slate hip roof (y = 2.98..3.65m)
    {
      const A: [number, number, number] = [-35.0, 2.98, 19.5];
      const B: [number, number, number] = [-28.6, 2.98, 19.5];
      const C: [number, number, number] = [-28.6, 2.98, 24.1];
      const D: [number, number, number] = [-35.0, 2.98, 24.1];
      const E: [number, number, number] = [-33.8, 3.65, 20.8];
      const F: [number, number, number] = [-29.8, 3.65, 20.8];
      const G: [number, number, number] = [-29.8, 3.65, 22.8];
      const H: [number, number, number] = [-33.8, 3.65, 22.8];
      const rp: number[] = [];
      const pq = (
        p0: [number, number, number],
        p1: [number, number, number],
        p2: [number, number, number],
        p3: [number, number, number],
      ) => {
        rp.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
        rp.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
      };
      pq(D, C, G, H);
      pq(B, A, E, F);
      pq(A, D, H, E);
      pq(C, B, F, G);
      pq(H, G, F, E);
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
      rGeo.computeVertexNormals();
      const roof = new THREE.Mesh(rGeo, mats.slateRoof);
      roof.castShadow = true;
      roof.receiveShadow = true;
      roof.userData['outline'] = true;
      raw.add(roof);
    }

    // Rooftop Command Communications Deck: equipment parapet curb (0.18m tall)
    addBox(raw, -33.82, -29.78, 3.65, 3.83, 20.76, 20.88, mats.limestone);
    addBox(raw, -33.82, -29.78, 3.65, 3.83, 22.72, 22.84, mats.limestone);
    addBox(raw, -33.82, -33.7, 3.65, 3.83, 20.88, 22.72, mats.limestone);
    addBox(raw, -29.9, -29.78, 3.65, 3.83, 20.88, 22.72, mats.limestone);

    // Smooth Off-White Geodesic Satcom Radome Sphere (#f2efe9, zero stripes) on Brushed Gunmetal Pedestal
    const radomePedMat = new THREE.MeshStandardMaterial({ color: 0x46505c, roughness: 0.45, metalness: 0.14 });
    const radomeShellMat = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.55, metalness: 0.04 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.28, 16), radomePedMat);
    ped.position.set(-31.8, 3.79, 21.8);
    ped.userData['outline'] = true;
    raw.add(ped);
    addBox(raw, -31.94, -31.66, 3.72, 3.88, 22.21, 22.24, mats.wroughtIron, false, false, false);
    const radome = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 14), radomeShellMat);
    radome.position.set(-31.8, 4.38, 21.8);
    radome.castShadow = true;
    raw.add(radome);

    // 2 Tapered Dark-Steel UHF/VHF Cross-Arm Comms Masts with mounting bases
    for (const ax of [-33.3, -30.3]) {
      const mBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 8), radomePedMat);
      mBase.position.set(ax, 3.71, 21.8);
      mBase.userData['outline'] = true;
      raw.add(mBase);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.036, 1.25, 8), mats.wroughtIron);
      mast.position.set(ax, 4.34, 21.8);
      raw.add(mast);
      addBox(raw, ax - 0.28, ax + 0.28, 4.44, 4.47, 21.78, 21.82, mats.wroughtIron, false, false, false);
      addBox(raw, ax - 0.18, ax + 0.18, 4.74, 4.77, 21.78, 21.82, mats.wroughtIron, false, false, false);
    }

    // Compact Low-Profile Louvered Rooftop HVAC Unit on back-left corner
    const hvacMat = new THREE.MeshStandardMaterial({ color: 0x7b848e, roughness: 0.58, metalness: 0.1 });
    addBox(raw, -33.4, -32.45, 3.65, 4.05, 20.95, 21.55, hvacMat);
    addBox(raw, -33.2, -32.65, 4.05, 4.09, 21.05, 21.45, mats.wroughtIron, false, false, false);
  }
  addClippedCurb(
    [
      new THREE.Vector2(-37.0, -6.8),
      new THREE.Vector2(-37.0, 9.8),
      new THREE.Vector2(-38.4, 9.8),
    ],
    0.0,
    0.22,
    0.14,
    0.02,
  );
  addClippedCurb(
    [
      new THREE.Vector2(-33.4, -6.8),
      new THREE.Vector2(-33.4, 7.8),
      new THREE.Vector2(-32.8, 9.2),
      new THREE.Vector2(-31.4, 9.8),
      new THREE.Vector2(-22.8, 9.8),
    ],
    -0.22,
    0.0,
    0.14,
    0.02,
  );

  // Finished East Wing Driveway End (z = -6.8): single closed U-shaped curb + 0.45m seated bollard stone strip
  addBox(raw, -37.22, -33.18, 0.02, 0.14, -7.02, -6.8, mats.curbCream);
  addBox(raw, -37.22, -33.18, 0.0, 0.03, -7.47, -7.02, mats.travertine, false, true, true);
  for (const bx of [-36.3, -35.2, -34.1]) {
    const bMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.72, 10), mats.wroughtIron);
    bMesh.position.set(bx, 0.36, -7.245);
    bMesh.castShadow = true;
    bMesh.userData['outline'] = true;
    raw.add(bMesh);
    const bBand = new THREE.Mesh(new THREE.CylinderGeometry(0.089, 0.089, 0.065, 10), mats.markingWhite);
    bBand.position.set(bx, 0.59, -7.245);
    raw.add(bBand);
  }

  // Flush crosswalk connecting East Pedestrian Gate (z = -1.4) across drop-off drive onto Visitors' Plaza
  addBox(raw, -37.0, -33.4, 0.0, 0.038, -2.2, -0.6, mats.travertine, false, true, false);
  for (let cx = -36.6; cx <= -33.8; cx += 0.65) {
    addBox(raw, cx - 0.12, cx + 0.12, 0.038, 0.043, -2.05, -0.75, mats.markingWhite, false, false, false);
  }

  // Flanking White Limestone Areaway Retaining Walls, Wrought-Iron Security Railings, Sidewalk Aprons & Bollards
  const picketPositions: [number, number][] = [];
  const bollardPositions: [number, number][] = [];
  for (const side of [-1, 1]) {
    const xInner = side > 0 ? 4.05 : -9.6;
    const xOuter = side > 0 ? 9.6 : -4.05;
    addBox(raw, xInner, xOuter, 0.0, 0.04, 5.3, 7.9, mats.areawayStone, false, true, true);
    addBox(raw, xInner, xOuter, 0.04, 0.54, 7.78, 8.02, mats.limestone);
    addBox(raw, xInner, xOuter, 0.54, 0.62, 7.75, 8.05, mats.limestone);
    const pierX = side * 4.26;
    addBox(raw, pierX - 0.21, pierX + 0.21, 0.04, 0.72, 7.69, 8.11, mats.limestone);
    // Sidewalk apron + corner flare closing any grass sliver to curved footpath
    addBox(raw, xInner, xOuter, 0.0, 0.06, 7.9, 9.6, mats.travertine, false, true, true);
    const flareX0 = side > 0 ? 9.5 : -10.8;
    const flareX1 = side > 0 ? 10.8 : -9.5;
    addBox(raw, flareX0, flareX1, 0.0, 0.04, 8.05, 9.5, mats.travertine, false, true, false);

    // Classical black wrought-iron security railing atop retaining wall (y = 0.62..1.24m)
    const railX0 = side > 0 ? 4.48 : -9.5;
    const railX1 = side > 0 ? 9.5 : -4.48;
    addBox(raw, railX0, railX1, 0.66, 0.7, 7.88, 7.92, mats.wroughtIron, false, false, false);
    addBox(raw, railX0, railX1, 1.2, 1.24, 7.88, 7.92, mats.wroughtIron, false, false, false);
    for (let px = railX0; px <= railX1 + 0.01; px += 0.16) {
      picketPositions.push([px, 7.9]);
    }
    for (const bx of [4.4, 6.0, 7.6, 9.2]) {
      bollardPositions.push([side * bx, 9.5]);
    }
  }

  // Batched InstancedMesh vertical pickets for both retaining-wall railings (1 draw call)
  if (picketPositions.length > 0) {
    const picketGeo = new THREE.BoxGeometry(0.028, 0.62, 0.028);
    const picketInst = new THREE.InstancedMesh(picketGeo, mats.wroughtIron, picketPositions.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < picketPositions.length; i++) {
      const [px, pz] = picketPositions[i]!;
      dummy.position.set(px, 0.93, pz);
      dummy.updateMatrix();
      picketInst.setMatrixAt(i, dummy.matrix);
    }
    picketInst.instanceMatrix.needsUpdate = true;
    raw.add(picketInst);
  }

  // Add bollards framing East & West pedestrian security gates + Visitors' Plaza curb + Parking entrance
  bollardPositions.push(
    [38.0, 4.15],
    [38.0, 5.65],
    [-38.0, 17.2],
    [-38.0, 18.8],
    [-33.5, -5.8],
    [-33.5, -4.2],
    [-33.5, -2.6],
    [-33.5, -0.2],
    [-33.5, 1.4],
    [-33.5, 3.0],
    [29.8, 15.1],
    [34.4, 15.1],
  );
  if (bollardPositions.length > 0) {
    const bGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.82, 10);
    const bCapGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.06, 10);
    const bInst = new THREE.InstancedMesh(bGeo, mats.wroughtIron, bollardPositions.length);
    const bCapInst = new THREE.InstancedMesh(bCapGeo, mats.curbCream, bollardPositions.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bollardPositions.length; i++) {
      const [bx, bz] = bollardPositions[i]!;
      dummy.position.set(bx, 0.41, bz);
      dummy.updateMatrix();
      bInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(bx, 0.78, bz);
      dummy.updateMatrix();
      bCapInst.setMatrixAt(i, dummy.matrix);
    }
    bInst.instanceMatrix.needsUpdate = true;
    bCapInst.instanceMatrix.needsUpdate = true;
    bInst.castShadow = true;
    raw.add(bInst);
    raw.add(bCapInst);
  }

  // =========================================================================
  // 4. ICONIC NORTH LAWN FOUNTAIN WITH DENSE CRIMSON FLORAL RING (x = 0, z = +18.6)
  // =========================================================================
  const fZ = COMPLEX_FOUNTAIN_Z;
  const fOuterBorder = new THREE.Mesh(new THREE.CylinderGeometry(4.25, 4.28, 0.1, 40), mats.tympanum);
  fOuterBorder.position.set(0, 0.05, fZ);
  fOuterBorder.receiveShadow = true;
  raw.add(fOuterBorder);

  const fFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.86, 2.86, 0.08, 36), mats.basinFloorTeal);
  fFloor.position.set(0, 0.08, fZ);
  raw.add(fFloor);

  const copingShape = new THREE.Shape();
  copingShape.absarc(0, 0, 3.22, 0, Math.PI * 2, false);
  const copingHole = new THREE.Path();
  copingHole.absarc(0, 0, 2.85, 0, Math.PI * 2, true);
  copingShape.holes.push(copingHole);
  const copingGeo = new THREE.ExtrudeGeometry(copingShape, { depth: 0.42, bevelEnabled: false, curveSegments: 40 });
  copingGeo.rotateX(-Math.PI / 2);
  const copingMesh = new THREE.Mesh(copingGeo, mats.limestone);
  copingMesh.position.set(0, 0.02, fZ);
  copingMesh.castShadow = true;
  copingMesh.receiveShadow = true;
  copingMesh.userData['outline'] = true;
  raw.add(copingMesh);
  const copingLip = new THREE.Mesh(new THREE.TorusGeometry(3.04, 0.16, 10, 40), mats.limestone);
  copingLip.rotation.x = Math.PI / 2;
  copingLip.position.set(0, 0.42, fZ);
  copingLip.userData['outline'] = true;
  raw.add(copingLip);

  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.88, 2.88, 0.03, 36), mats.aquaWater);
  fWater.position.set(0, 0.34, fZ);
  raw.add(fWater);

  const fPed = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.65, 14), mats.limestone);
  fPed.position.set(0, 0.42, fZ);
  fPed.userData['outline'] = true;
  raw.add(fPed);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(ang) * 0.1, 0.76, fZ + Math.sin(ang) * 0.1);
    const p2 = new THREE.Vector3(Math.cos(ang) * 1.25, 0.35, fZ + Math.sin(ang) * 1.25);
    const p1 = new THREE.Vector3((p0.x + p2.x) * 0.5, 1.48, fZ + (p0.z - fZ + p2.z - fZ) * 0.5);
    raw.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 10, 0.038, 5, false), mats.waterJet));
  }

  const floralBase = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.46, 8, 44), mats.crimsonBase);
  floralBase.rotation.x = Math.PI / 2;
  floralBase.scale.set(1, 1, 0.38);
  floralBase.position.set(0, 0.14, fZ);
  raw.add(floralBase);

  for (let i = 0; i < 84; i++) {
    const ang = (i / 84) * Math.PI * 2;
    const r = 3.36 + (i % 3) * 0.32;
    const tuft = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.22 + (i % 2) * 0.05, 1),
      i % 3 === 0 ? mats.crimsonFlower : i % 3 === 1 ? mats.scarletFlower : mats.crimsonBase,
    );
    tuft.scale.set(1.2, 0.72, 1.2);
    tuft.position.set(Math.cos(ang) * r, 0.24, fZ + Math.sin(ang) * r);
    raw.add(tuft);
  }

  // =========================================================================
  // 5. CLEANLY INSET SCULPTED BOXWOOD SHRUB BORDER (z <= +22.8, >= 0.95m inward)
  // =========================================================================
  const boxMats = [mats.boxwoodDark, mats.boxwoodMid, mats.boxwoodLight];
  for (let i = 0; i < 40; i++) {
    const t = 0.14 + (i / 39) * 0.72;
    const pt = innerCurve.getPoint(t);
    if (pt.y > 22.8) continue;
    const tan = innerCurve.getTangent(t);
    const nx = -tan.y;
    const nz = tan.x;
    const offset = 0.98 + (i % 2 === 0 ? 0.12 : -0.04);
    const sx = pt.x + nx * offset;
    const sz = pt.y + nz * offset;
    const edgeFade = i < 3 || i > 36 ? 0.52 : 0.62 + (i % 3) * 0.08;
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(edgeFade, 1), boxMats[i % boxMats.length] ?? mats.boxwoodMid);
    shrub.scale.set(1.1, 0.85 + (i % 3) * 0.1, 1.1);
    shrub.position.set(sx, 0.36, sz);
    shrub.castShadow = true;
    shrub.receiveShadow = true;
    raw.add(shrub);
  }

  // =========================================================================
  // 6. PROP CLEARANCE GUARD & RELOCATED FLAGPOLES, TREES & LAMPPOSTS
  // =========================================================================
  const drivePoly: THREE.Vector2[] = [...outerPts, ...[...innerPts].reverse()];
  const isClearOfPavement = (x: number, z: number, minMargin: number): boolean => {
    const mSq = minMargin * minMargin;
    if (isPointInPolygon(x, z, drivePoly)) return false;
    if (distToPolylineSq(x, z, innerPts) < mSq) return false;
    if (distToPolylineSq(x, z, outerEastPts) < mSq) return false;
    if (distToPolylineSq(x, z, outerWestPts) < mSq) return false;
    // Spurs, forecourt, NW parking pavilion & NE Command/ERV clearance
    if (x >= 20.0 && x <= 38.4 && z >= 5.5 && z <= 13.5) return false;
    if (x >= 26.0 && x <= 38.4 && z >= 13.0 && z <= 26.5) return false;
    if (x <= -20.0 && x >= -38.4 && z >= -7.0 && z <= 13.5) return false;
    if (x <= -28.0 && x >= -36.5 && z >= 13.0 && z <= 24.5) return false;
    return true;
  };

  // Relocated Flagpoles on raised circular limestone plinth pads (r = 0.65m, h = 0.16m) cleanly on grass
  for (const fx of [-13.5, 13.5]) {
    const fz = 23.5;
    if (isClearOfPavement(fx, fz, 1.8)) {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.7, 0.16, 16), mats.limestone);
      plinth.position.set(fx, 0.08, fz);
      plinth.userData['outline'] = true;
      raw.add(plinth);
      addCivicFlagpole(raw, fx, 0.16, fz, 7.6, mats);
    }
  }

  // All North Lawn Trees (varied species) verified >= 1.8m clear of asphalt, curbs & footpaths
  const northTrees: [number, number, number, 'shade' | 'autumn' | 'magnolia' | 'pine'][] = [
    [-36.6, 25.8, 0.96, 'pine'],
    [-26.8, 25.6, 1.04, 'autumn'],
    [-30.2, 22.5, 1.32, 'shade'],
    [-29.8, 16.5, 1.28, 'magnolia'],
    [-27.8, 20.2, 1.08, 'pine'],
    [-19.2, 23.5, 1.12, 'shade'],
    [-15.2, 23.8, 1.08, 'autumn'],
    [-11.8, 22.2, 0.92, 'magnolia'],
    [-13.0, 17.5, 0.88, 'pine'],
    [-10.2, 25.3, 0.96, 'autumn'],
    [-6.8, 25.3, 0.94, 'magnolia'],
    [-3.8, 25.3, 0.9, 'pine'],
    [3.8, 25.3, 0.9, 'pine'],
    [6.8, 25.3, 0.94, 'magnolia'],
    [10.2, 25.3, 0.96, 'autumn'],
    [19.2, 23.5, 1.12, 'shade'],
    [15.2, 23.8, 1.08, 'autumn'],
    [11.8, 22.2, 0.92, 'magnolia'],
    [13.0, 17.5, 0.88, 'pine'],
  ];
  for (const [tx, tz, sc, kind] of northTrees) {
    if (isClearOfPavement(tx, tz, 1.6)) {
      if (kind === 'autumn') addAutumnMapleTree(raw, tx, tz, sc, mats);
      else if (kind === 'magnolia') addFloweringMagnoliaTree(raw, tx, tz, sc, mats);
      else if (kind === 'pine') addPineCypressCluster(raw, tx, tz, sc, mats);
      else addShadeTree(raw, tx, tz, sc, mats);
    }
  }

  // Pennsylvania Avenue front sidewalk (z = +27.40..+28.00)
  for (let i = 0; i < 39; i++) {
    const px0 = -39.0 + i * 2.0;
    addBox(
      raw,
      px0,
      px0 + 2.0,
      0.0,
      0.032,
      27.4,
      28.0,
      i % 2 === 0 ? mats.travertine : mats.areawayStone,
      false,
      true,
      false,
    );
  }

  // =========================================================================
  // 7. TANGENTIAL SOUTH PORTICO PATIO, OVAL DRIVE & UNBROKEN CEREMONIAL AXIS
  // =========================================================================
  const southPatio = new THREE.Mesh(
    new THREE.CylinderGeometry(6.6, 6.6, 0.042, 36, 1, false, Math.PI * 0.5, Math.PI),
    mats.travertine,
  );
  southPatio.position.set(0, 0.021, -5.3);
  southPatio.receiveShadow = true;
  southPatio.userData['outline'] = true;
  raw.add(southPatio);
  const southPatioCurb = new THREE.Mesh(new THREE.TorusGeometry(6.62, 0.09, 6, 36, Math.PI), mats.limestone);
  southPatioCurb.rotation.x = -Math.PI / 2;
  southPatioCurb.position.set(0, 0.06, -5.3);
  raw.add(southPatioCurb);
  addBox(raw, -10.0, -6.58, 0.0, 0.042, -7.8, -5.3, mats.travertine, false, true, true);
  addBox(raw, 6.58, 10.2, 0.0, 0.042, -7.6, -5.3, mats.travertine, false, true, true);

  // South Lawn Oval Drive (center (0, -18.5), rzOuter = 6.40 -> North edge -12.10, 0.20m clear of South Patio -11.90)
  addSouthOvalDriveWithCurbs(raw, 0, -18.5, 16.5, 3.8, 19.6, 6.4, 0.03, 96, mats);

  // Unified Smooth Southwest Presidential Promenade (y = 0.042m) terminating perpendicularly on South Oval Drive
  const presidentialPts = addSmoothSplinePath(
    raw,
    [
      new THREE.Vector2(14.3, -7.2),
      new THREE.Vector2(16.2, -9.8),
      new THREE.Vector2(15.2, -11.9),
      new THREE.Vector2(13.99, -12.34),
      new THREE.Vector2(13.515, -13.864),
    ],
    1.5,
    0.042,
    mats.curbCream,
    mats.inkLine,
  );
  addSmoothSplinePath(
    raw,
    [
      new THREE.Vector2(19.8, -7.85),
      new THREE.Vector2(17.8, -9.15),
      new THREE.Vector2(16.2, -9.8),
    ],
    1.35,
    0.042,
    mats.curbCream,
    mats.inkLine,
    (mx, mz) => distToPolylineSq(mx, mz, presidentialPts) < 0.78 * 0.78,
  );
  const swPathPts = addSmoothSplinePath(
    raw,
    [
      new THREE.Vector2(16.2, -9.8),
      new THREE.Vector2(20.6, -12.2),
      new THREE.Vector2(22.9, -15.4),
      new THREE.Vector2(23.45, -18.5),
      new THREE.Vector2(23.45, -19.18),
    ],
    1.35,
    0.042,
    mats.curbCream,
    mats.inkLine,
    (mx, mz) => distToPolylineSq(mx, mz, presidentialPts) < 0.78 * 0.78,
  );

  // =========================================================================
  // 7B. WHITE HOUSE TENNIS COURT & ALIGNED PAVILION (x: +21.5..+29.3, z: -23.6..-16.5)
  // =========================================================================
  const tcX = 25.4;
  const tcZ = -21.4;
  // Deep forest-green outer apron (7.8m x 4.4m) & inner playing court (6.4m x 3.4m)
  addBox(raw, tcX - 3.9, tcX + 3.9, 0.0, 0.04, tcZ - 2.2, tcZ + 2.2, mats.tennisApron, false, true, true);
  addBox(raw, tcX - 3.2, tcX + 3.2, 0.0, 0.043, tcZ - 1.7, tcZ + 1.7, mats.tennisCourt, false, true, false);

  // Crisp thin white court markings (y = 0.048m)
  addBox(raw, tcX - 3.2, tcX + 3.2, 0.043, 0.049, tcZ - 1.73, tcZ - 1.67, mats.markingWhite, false, false, false);
  addBox(raw, tcX - 3.2, tcX + 3.2, 0.043, 0.049, tcZ + 1.67, tcZ + 1.73, mats.markingWhite, false, false, false);
  addBox(raw, tcX - 3.23, tcX - 3.17, 0.043, 0.049, tcZ - 1.7, tcZ + 1.7, mats.markingWhite, false, false, false);
  addBox(raw, tcX + 3.17, tcX + 3.23, 0.043, 0.049, tcZ - 1.7, tcZ + 1.7, mats.markingWhite, false, false, false);
  addBox(raw, tcX - 3.2, tcX + 3.2, 0.043, 0.049, tcZ - 1.3, tcZ - 1.24, mats.markingWhite, false, false, false);
  addBox(raw, tcX - 3.2, tcX + 3.2, 0.043, 0.049, tcZ + 1.24, tcZ + 1.3, mats.markingWhite, false, false, false);
  addBox(raw, tcX - 1.83, tcX - 1.77, 0.043, 0.049, tcZ - 1.27, tcZ + 1.27, mats.markingWhite, false, false, false);
  addBox(raw, tcX + 1.77, tcX + 1.83, 0.043, 0.049, tcZ - 1.27, tcZ + 1.27, mats.markingWhite, false, false, false);
  addBox(raw, tcX - 1.8, tcX + 1.8, 0.043, 0.049, tcZ - 0.03, tcZ + 0.03, mats.markingWhite, false, false, false);

  // Centered slim mesh tennis net (opacity: 0.65, depthWrite: false) with bright white tape band & center strap
  const netMeshMat = new THREE.MeshStandardMaterial({
    color: 0x1a2b22,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    roughness: 0.8,
  });
  for (const nz of [tcZ - 1.78, tcZ + 1.78]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), mats.wroughtIron);
    post.position.set(tcX, 0.34, nz);
    raw.add(post);
  }
  addBox(raw, tcX - 0.012, tcX + 0.012, 0.08, 0.52, tcZ - 1.76, tcZ + 1.76, netMeshMat, false, false, false);
  addBox(raw, tcX - 0.022, tcX + 0.022, 0.52, 0.56, tcZ - 1.76, tcZ + 1.76, mats.markingWhite, false, false, false);
  addBox(raw, tcX - 0.026, tcX + 0.026, 0.08, 0.56, tcZ - 0.03, tcZ + 0.03, mats.markingWhite, false, false, false);

  // Authentic two-tier tennis fence: lower windscreen (0..1.15m) + semi-transparent upper mesh (1.15..2.35m)
  const fenceMeshMat = new THREE.MeshStandardMaterial({
    color: 0x1a2b22,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    roughness: 0.8,
  });
  const addTennisFenceSeg = (x0: number, z0: number, x1: number, z1: number) => {
    addBox(raw, x0, x1, 0.04, 1.15, z0, z1, mats.tennisApron);
    addBox(raw, x0, x1, 1.15, 2.35, z0, z1, fenceMeshMat, false, false, false);
    addBox(raw, x0, x1, 1.13, 1.18, z0, z1, mats.tennisApron, false, false, false);
    addBox(raw, x0, x1, 2.32, 2.38, z0, z1, mats.tennisApron);
  };
  addTennisFenceSeg(tcX - 3.9, tcZ - 2.22, tcX + 3.9, tcZ - 2.16);
  addTennisFenceSeg(tcX - 3.9, tcZ - 2.2, tcX - 3.84, tcZ + 2.2);
  addTennisFenceSeg(tcX + 3.84, tcZ - 2.2, tcX + 3.9, tcZ + 2.2);
  addTennisFenceSeg(tcX - 3.9, tcZ + 2.16, 22.7, tcZ + 2.22);
  addTennisFenceSeg(24.2, tcZ + 2.16, tcX + 3.9, tcZ + 2.22);
  for (const [fx, fz] of [
    [tcX - 3.87, tcZ - 2.19],
    [tcX, tcZ - 2.19],
    [tcX + 3.87, tcZ - 2.19],
    [tcX - 3.87, tcZ],
    [tcX + 3.87, tcZ],
    [tcX - 3.87, tcZ + 2.19],
    [22.7, tcZ + 2.19],
    [24.2, tcZ + 2.19],
    [tcX + 3.87, tcZ + 2.19],
  ] as [number, number][]) {
    addBox(raw, fx - 0.04, fx + 0.04, 0.04, 2.38, fz - 0.04, fz + 0.04, mats.tennisApron);
  }

  // White Neoclassical Tennis Pavilion (3.4m x 2.0m) with North-facing French doorway onto walkway
  const pvX = 25.4;
  const pvZ = -17.5;
  addBox(raw, pvX - 1.78, pvX + 1.78, 0.0, 0.18, pvZ - 1.08, pvZ + 1.08, mats.curbCream, false, true, true);
  addBox(raw, pvX - 1.68, pvX + 1.68, 0.18, 2.05, pvZ - 0.9, pvZ + 0.98, mats.limestone);
  addBox(raw, pvX - 1.78, pvX + 1.78, 1.98, 2.12, pvZ - 1.12, pvZ + 1.06, mats.limestone);
  {
    const A: [number, number, number] = [pvX - 1.78, 2.12, pvZ - 1.12];
    const B: [number, number, number] = [pvX + 1.78, 2.12, pvZ - 1.12];
    const C: [number, number, number] = [pvX + 1.78, 2.12, pvZ + 1.06];
    const D: [number, number, number] = [pvX - 1.78, 2.12, pvZ + 1.06];
    const E: [number, number, number] = [pvX - 1.0, 2.68, pvZ - 0.35];
    const F: [number, number, number] = [pvX + 1.0, 2.68, pvZ - 0.35];
    const G: [number, number, number] = [pvX + 1.0, 2.68, pvZ + 0.29];
    const H: [number, number, number] = [pvX - 1.0, 2.68, pvZ + 0.29];
    const rp: number[] = [];
    const pq = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
    ) => {
      rp.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      rp.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
    };
    pq(D, C, G, H);
    pq(B, A, E, F);
    pq(A, D, H, E);
    pq(C, B, F, G);
    pq(H, G, F, E);
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rGeo.computeVertexNormals();
    const pvRoof = new THREE.Mesh(rGeo, mats.slateRoof);
    pvRoof.castShadow = true;
    pvRoof.receiveShadow = true;
    pvRoof.userData['outline'] = true;
    raw.add(pvRoof);
  }
  for (const cx of [pvX - 1.1, pvX + 1.1]) {
    addClassicalColumn(raw, cx, pvZ + 1.02, 0.18, 1.84, 0.09, mats);
  }
  // Pavilion corner pilasters & 2 boxwood urn planters flanking the North (+Z) French doorway
  for (const px of [pvX - 1.66, pvX + 1.66]) {
    for (const pz of [pvZ - 0.88, pvZ + 0.96]) {
      addBox(raw, px - 0.08, px + 0.08, 0.18, 2.0, pz - 0.08, pz + 0.08, mats.limestone);
    }
  }
  for (const ux of [pvX - 0.95, pvX + 0.95]) {
    const uBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 10), mats.curbCream);
    uBase.position.set(ux, 0.32, pvZ + 1.24);
    uBase.userData['outline'] = true;
    raw.add(uBase);
    const uFol = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), mats.boxwoodDark);
    uFol.position.set(ux, 0.52, pvZ + 1.24);
    raw.add(uFol);
  }
  // Outward-layered North (+Z) French doorway with 6-pane mullions & molded lintel
  addBox(raw, pvX - 0.44, pvX + 0.44, 0.18, 1.68, pvZ + 0.98, pvZ + 1.02, mats.glass, false, false, false);
  addBox(raw, pvX - 0.5, pvX - 0.44, 0.18, 1.72, pvZ + 0.98, pvZ + 1.04, mats.limestone);
  addBox(raw, pvX + 0.44, pvX + 0.5, 0.18, 1.72, pvZ + 0.98, pvZ + 1.04, mats.limestone);
  addBox(raw, pvX - 0.02, pvX + 0.02, 0.18, 1.68, pvZ + 0.99, pvZ + 1.03, mats.limestone, false, false, false);
  addBox(raw, pvX - 0.44, pvX + 0.44, 0.92, 0.96, pvZ + 0.99, pvZ + 1.03, mats.limestone, false, false, false);
  addBox(raw, pvX - 0.56, pvX + 0.56, 1.72, 1.84, pvZ + 0.98, pvZ + 1.08, mats.limestone);

  // Tennis Court 4 corner floodlight poles mounted directly on the 4 corner fence posts
  for (const fx of [tcX - 3.87, tcX + 3.87]) {
    for (const fz of [tcZ - 2.19, tcZ + 2.19]) {
      const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 4.2, 8), mats.wroughtIron);
      fPole.position.set(fx, 2.1, fz);
      fPole.castShadow = true;
      fPole.userData['outline'] = true;
      raw.add(fPole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), mats.wroughtIron);
      head.position.set(fx + (fx > tcX ? -0.1 : 0.1), 4.18, fz + (fz > tcZ ? -0.1 : 0.1));
      head.rotation.x = fz > tcZ ? 0.35 : -0.35;
      raw.add(head);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.14), mats.lampGlow);
      lens.position.set(fx + (fx > tcX ? -0.1 : 0.1), 4.12, fz + (fz > tcZ ? -0.12 : 0.12));
      raw.add(lens);
    }
  }
  // Covered players' bench & dark-slate scoreboard mounted cleanly on SOLID South sideline fence
  addBox(raw, tcX + 1.4, tcX + 2.8, 0.04, 0.44, tcZ + 1.72, tcZ + 2.08, mats.tennisApron);
  addBox(raw, tcX + 1.35, tcX + 2.85, 1.55, 1.65, tcZ + 1.65, tcZ + 2.15, mats.tennisApron);
  addBox(raw, tcX + 1.4, tcX + 1.46, 0.44, 1.55, tcZ + 2.06, tcZ + 2.12, mats.wroughtIron, false, false, false);
  addBox(raw, tcX + 2.74, tcX + 2.8, 0.44, 1.55, tcZ + 2.06, tcZ + 2.12, mats.wroughtIron, false, false, false);
  addBox(raw, tcX - 0.55, tcX + 0.55, 0.95, 1.45, tcZ - 2.18, tcZ - 2.1, mats.wroughtIron);
  addBox(raw, tcX - 0.45, tcX - 0.08, 1.05, 1.35, tcZ - 2.11, tcZ - 2.08, mats.markingWhite, false, false, false);
  addBox(raw, tcX + 0.08, tcX + 0.45, 1.05, 1.35, tcZ - 2.11, tcZ - 2.08, mats.markingWhite, false, false, false);

  // =========================================================================
  // 7B-2. WHITE HOUSE CHILDREN'S GARDEN, POND PERGOLA & REROUTED WALKWAY
  // =========================================================================
  // Smooth curved walkway branching North of Tennis Pavilion (zero building collision) to Children's Garden
  const cgWalkPts = addSmoothSplinePath(
    raw,
    [
      new THREE.Vector2(22.9, -15.4),
      new THREE.Vector2(25.4, -15.45),
      new THREE.Vector2(28.6, -15.8),
      new THREE.Vector2(30.9, -16.8),
    ],
    1.35,
    0.036,
    mats.travertine,
    mats.inkLine,
    (mx, mz) => distToPolylineSq(mx, mz, swPathPts) < 0.72 * 0.72,
  );
  {
    const cgX = 33.4;
    const cgZ = -17.2;
    // Curved Cream-Limestone Patio Terrace (#ebe4d8, y = 0.03m)
    const patio = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.9, 0.035, 32), mats.curbCream);
    patio.scale.set(1.02, 1, 1.25);
    patio.position.set(cgX, 0.0175, cgZ);
    patio.receiveShadow = true;
    patio.userData['outline'] = true;
    raw.add(patio);

    // Neoclassical White Wooden Pergola (3.4m x 2.6m x 2.5m H)
    const pZ = -16.5;
    for (const cx of [cgX - 1.55, cgX + 1.55]) {
      for (const cz of [pZ - 1.15, pZ + 1.15]) {
        addClassicalColumn(raw, cx, cz, 0.035, 2.35, 0.09, mats);
      }
      addBox(raw, cx - 0.1, cx + 0.1, 2.38, 2.52, pZ - 1.35, pZ + 1.35, mats.limestone);
    }
    for (let r = 0; r < 5; r++) {
      const rz = pZ - 1.1 + r * 0.55;
      addBox(raw, cgX - 1.75, cgX + 1.75, 2.46, 2.56, rz - 0.06, rz + 0.06, mats.limestone);
    }
    for (const [vx, vz, bm] of [
      [cgX - 1.2, pZ - 0.8, mats.blushPink],
      [cgX - 0.4, pZ - 0.2, mats.limestone],
      [cgX + 0.6, pZ + 0.4, mats.blushPink],
      [cgX + 1.3, pZ + 0.9, mats.lavenderFlower],
    ] as [number, number, THREE.Material][]) {
      const vine = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), mats.boxwoodMid);
      vine.position.set(vx, 2.56, vz);
      raw.add(vine);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), bm);
      fl.position.set(vx + 0.1, 2.7, vz + 0.08);
      raw.add(fl);
    }

    for (const bx of [cgX - 1.0, cgX + 1.0]) {
      addBox(raw, bx - 0.2, bx + 0.2, 0.035, 0.36, pZ - 0.55, pZ + 0.55, mats.walnut);
      addBox(raw, bx - 0.22, bx + 0.22, 0.035, 0.38, pZ - 0.58, pZ - 0.52, mats.wroughtIron);
      addBox(raw, bx - 0.22, bx + 0.22, 0.035, 0.38, pZ + 0.52, pZ + 0.58, mats.wroughtIron);
    }

    // Tranquil Lily-Pad Garden Pond at (33.3, -19.8) (>= 1.5m clear of Tennis Court corner)
    const pondX = 33.3;
    const pondZ = -19.8;
    const pondRim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 8, 28), mats.travertine);
    pondRim.rotation.x = Math.PI / 2;
    pondRim.scale.set(1.62, 1.12, 1);
    pondRim.position.set(pondX, 0.07, pondZ);
    pondRim.userData['outline'] = true;
    raw.add(pondRim);
    const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.03, 28), mats.aquaWater);
    pondWater.scale.set(1.54, 1, 1.04);
    pondWater.position.set(pondX, 0.065, pondZ);
    raw.add(pondWater);

    const lilyMat = new THREE.MeshStandardMaterial({ color: 0x4e8a45, roughness: 0.78 });
    for (const [lx, lz, hasBloom] of [
      [pondX - 0.65, pondZ - 0.25, true],
      [pondX - 0.25, pondZ + 0.38, false],
      [pondX + 0.45, pondZ - 0.32, true],
      [pondX + 0.72, pondZ + 0.18, false],
      [pondX - 0.1, pondZ - 0.45, false],
    ] as [number, number, boolean][]) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.015, 12), lilyMat);
      pad.position.set(lx, 0.09, lz);
      raw.add(pad);
      if (hasBloom) {
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), mats.blushPink);
        bloom.position.set(lx, 0.13, lz);
        raw.add(bloom);
      }
    }

    for (let i = 0; i < 8; i++) {
      const a = -0.6 + (i / 7) * 2.2;
      const fx = cgX + Math.cos(a) * 2.95;
      const fz = cgZ + Math.sin(a) * 3.45;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), mats.boxwoodDark);
      bush.position.set(fx, 0.2, fz);
      raw.add(bush);
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 6, 5),
        i % 2 === 0 ? mats.blushPink : mats.lavenderFlower,
      );
      fl.position.set(fx, 0.38, fz);
      raw.add(fl);
    }
  }

  // =========================================================================
  // 7C. UPGRADED SOUTHEAST FOUNTAIN PLAZA, KITCHEN GARDEN & GLASS CONSERVATORY
  // =========================================================================
  const seX = -25.5;
  const seZ = -20.2;
  const sePlaza = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.042, 36), mats.curbCream);
  sePlaza.position.set(seX, 0.021, seZ);
  sePlaza.receiveShadow = true;
  sePlaza.userData['outline'] = true;
  raw.add(sePlaza);
  const sePlazaCurb = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.08, 6, 36), mats.limestone);
  sePlazaCurb.rotation.x = Math.PI / 2;
  sePlazaCurb.position.set(seX, 0.06, seZ);
  sePlazaCurb.userData['outline'] = true;
  raw.add(sePlazaCurb);

  // Upgraded 2-Tier Sculpted Limestone Fountain (lower basin + carved upper tier + spout finial)
  const seFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.06, 28), mats.basinFloorTeal);
  seFloor.position.set(seX, 0.09, seZ);
  raw.add(seFloor);
  const seRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.1, 8, 28), mats.limestone);
  seRim.rotation.x = Math.PI / 2;
  seRim.position.set(seX, 0.34, seZ);
  seRim.userData['outline'] = true;
  raw.add(seRim);
  const seWater = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.03, 28), mats.aquaWater);
  seWater.position.set(seX, 0.28, seZ);
  raw.add(seWater);
  const sePed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.45, 14), mats.limestone);
  sePed.position.set(seX, 0.38, seZ);
  sePed.userData['outline'] = true;
  raw.add(sePed);
  const seBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.22, 0.15, 18), mats.limestone);
  seBowl.position.set(seX, 0.66, seZ);
  seBowl.userData['outline'] = true;
  raw.add(seBowl);
  const seBowlWater = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.024, 18), mats.aquaWater);
  seBowlWater.position.set(seX, 0.74, seZ);
  raw.add(seBowlWater);
  const seUpperPed = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.28, 12), mats.limestone);
  seUpperPed.position.set(seX, 0.87, seZ);
  seUpperPed.userData['outline'] = true;
  raw.add(seUpperPed);
  const seUpperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.12, 0.1, 16), mats.limestone);
  seUpperBowl.position.set(seX, 1.04, seZ);
  seUpperBowl.userData['outline'] = true;
  raw.add(seUpperBowl);
  const seSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.14, 10), mats.limestone);
  seSpout.position.set(seX, 1.14, seZ);
  seSpout.userData['outline'] = true;
  raw.add(seSpout);

  // 4 Detailed Cedar & Wrought-Iron Park Benches (clear of incoming paths at 62deg & 128deg)
  const addCedarParkBench = (bx: number, bz: number, rotY: number) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0.042, bz);
    bg.rotation.y = rotY;
    // Scrolled wrought-iron side frames & armrests
    for (const sx of [-0.46, 0.46]) {
      addBox(bg, sx - 0.03, sx + 0.03, 0.0, 0.34, -0.22, 0.22, mats.wroughtIron);
      addBox(bg, sx - 0.025, sx + 0.025, 0.34, 0.52, -0.2, 0.16, mats.wroughtIron);
      addBox(bg, sx - 0.025, sx + 0.025, 0.34, 0.72, -0.22, -0.16, mats.wroughtIron);
    }
    // Warm cedar seat & backrest slats
    addBox(bg, -0.48, 0.48, 0.32, 0.37, -0.16, -0.02, mats.walnut);
    addBox(bg, -0.48, 0.48, 0.32, 0.37, 0.02, 0.18, mats.walnut);
    addBox(bg, -0.48, 0.48, 0.46, 0.55, -0.22, -0.17, mats.walnut);
    addBox(bg, -0.48, 0.48, 0.6, 0.69, -0.22, -0.17, mats.walnut);
    raw.add(bg);
  };
  for (const deg of [20, 170, 245, 315]) {
    const a = (deg * Math.PI) / 180;
    addCedarParkBench(seX + Math.cos(a) * 2.22, seZ + Math.sin(a) * 2.22, Math.atan2(-Math.cos(a), -Math.sin(a)));
  }

  // 4 Victorian Cast-Iron Globe Lampposts (2.6m tall) evenly spaced around plaza rim
  for (const deg of [95, 205, 280, 350]) {
    const a = (deg * Math.PI) / 180;
    const lx = seX + Math.cos(a) * 2.66;
    const lz = seZ + Math.sin(a) * 2.66;
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.35, 8), mats.wroughtIron);
    lBase.position.set(lx, 0.21, lz);
    lBase.userData['outline'] = true;
    raw.add(lBase);
    const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 2.05, 8), mats.wroughtIron);
    lPole.position.set(lx, 1.38, lz);
    lPole.castShadow = true;
    lPole.userData['outline'] = true;
    raw.add(lPole);
    const lGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mats.lampGlow);
    lGlobe.position.set(lx, 2.52, lz);
    raw.add(lGlobe);
  }

  // 4 Curved Manicured Boxwood & Pastel Flower Border Arcs hugging outer rim (clear of paths)
  for (const [startDeg, endDeg] of [
    [154, 186],
    [198, 232],
    [252, 290],
    [322, 356],
  ] as [number, number][]) {
    for (let s = 0; s < 5; s++) {
      const a = ((startDeg + ((endDeg - startDeg) * s) / 4) * Math.PI) / 180;
      const fx = seX + Math.cos(a) * 2.74;
      const fz = seZ + Math.sin(a) * 2.74;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), s % 2 === 0 ? mats.boxwoodDark : mats.boxwoodMid);
      bush.position.set(fx, 0.18, fz);
      raw.add(bush);
      const flMat = s % 3 === 0 ? mats.blushPink : s % 3 === 1 ? mats.limestone : mats.lavenderFlower;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), flMat);
      fl.position.set(fx, 0.36, fz);
      raw.add(fl);
    }
  }

  // Connected Cream-Stone Garden Walkway (1.5m wide, y = 0.036m) anchored perpendicularly at East Wing Plaza (-32.2, -6.8)
  const kgWalkPts = addSmoothSplinePath(
    raw,
    [
      new THREE.Vector2(-32.2, -6.8),
      new THREE.Vector2(-32.2, -7.45),
      new THREE.Vector2(-30.5, -8.35),
      new THREE.Vector2(-29.2, -9.4),
      new THREE.Vector2(-29.2, -16.2),
      new THREE.Vector2(-27.6, -17.8),
      new THREE.Vector2(-26.5, -18.9),
    ],
    1.5,
    0.036,
    mats.travertine,
    mats.inkLine,
    (mx, mz) => Math.hypot(mx - seX, mz - seZ) <= 3.0 || (mx >= -33.95 && mx <= -24.45 && mz >= -16.2 && mz <= -9.4),
  );

  // =========================================================================
  // 7D. NEOCLASSICAL PRESIDENTIAL MEMORIAL & REFLECTING POOL COURTYARD
  // =========================================================================
  {
    // Stepped cream-limestone terrace (#ebe4d8, y = 0.03m) + contrasting travertine border inlay (#d9d0c1, y = 0.034m)
    addBox(raw, -33.95, -24.45, 0.0, 0.03, -16.3, -9.3, mats.curbCream, false, true, true);
    addBox(raw, -33.45, -24.95, 0.03, 0.034, -15.8, -9.8, mats.travertine, false, true, false);

    // Mitered 90-degree trimmed boxwood hedges (0.42m tall) with wide North/South entry openings
    addBox(raw, -34.15, -30.3, 0.03, 0.45, -9.5, -9.1, mats.boxwoodDark);
    addBox(raw, -28.1, -24.25, 0.03, 0.45, -9.5, -9.1, mats.boxwoodDark);
    addBox(raw, -34.15, -30.3, 0.03, 0.45, -16.5, -16.1, mats.boxwoodDark);
    addBox(raw, -28.1, -24.25, 0.03, 0.45, -16.5, -16.1, mats.boxwoodDark);
    addBox(raw, -34.15, -33.75, 0.03, 0.45, -16.1, -9.5, mats.boxwoodDark);
    addBox(raw, -24.65, -24.25, 0.03, 0.45, -16.1, -9.5, mats.boxwoodDark);

    // Curved Marble Memorial Exedra on East side (center (-31.1, -12.8), concave colonnade opening +X toward Reflecting Pool)
    const exX = -31.1;
    const exZ = -12.8;
    const podium1 = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.4, 0.14, 28, 1, false, Math.PI, Math.PI),
      mats.curbCream,
    );
    podium1.position.set(exX, 0.1, exZ);
    podium1.userData['outline'] = true;
    raw.add(podium1);
    const podium2 = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.2, 0.14, 28, 1, false, Math.PI, Math.PI),
      mats.limestone,
    );
    podium2.position.set(exX, 0.24, exZ);
    podium2.userData['outline'] = true;
    raw.add(podium2);

    // Curved alabaster backdrop wall (2.2m tall, r = 1.95..2.20m) facing +X + molded cornice entablature
    const exShape = new THREE.Shape();
    exShape.absarc(0, 0, 2.2, Math.PI * 0.5, Math.PI * 1.5, false);
    exShape.absarc(0, 0, 1.95, Math.PI * 1.5, Math.PI * 0.5, true);
    exShape.closePath();
    const exWallGeo = new THREE.ExtrudeGeometry(exShape, { depth: 2.2, bevelEnabled: false, curveSegments: 24 });
    exWallGeo.rotateX(-Math.PI / 2);
    const exWall = new THREE.Mesh(exWallGeo, mats.limestone);
    exWall.position.set(exX, 0.31, exZ);
    exWall.castShadow = true;
    exWall.receiveShadow = true;
    exWall.userData['outline'] = true;
    raw.add(exWall);

    const exCornShape = new THREE.Shape();
    exCornShape.absarc(0, 0, 2.3, Math.PI * 0.5, Math.PI * 1.5, false);
    exCornShape.absarc(0, 0, 1.86, Math.PI * 1.5, Math.PI * 0.5, true);
    exCornShape.closePath();
    const exCornGeo = new THREE.ExtrudeGeometry(exCornShape, { depth: 0.2, bevelEnabled: false, curveSegments: 24 });
    exCornGeo.rotateX(-Math.PI / 2);
    const exCorn = new THREE.Mesh(exCornGeo, mats.limestone);
    exCorn.position.set(exX, 2.51, exZ);
    exCorn.castShadow = true;
    exCorn.userData['outline'] = true;
    raw.add(exCorn);

    // 4 Fluted Ionic Columns flush from podium top (y = 0.31) to cornice underside (y = 2.51)
    for (const deg of [132, 162, 198, 228]) {
      const a = (deg * Math.PI) / 180;
      addClassicalColumn(raw, exX + Math.cos(a) * 1.66, exZ + Math.sin(a) * 1.66, 0.31, 2.2, 0.11, mats);
    }

    // Readable Warm Antique-Bronze Dedication Plaque (#7a5a38) + Gold Border & Medallion on concave wall (x = -33.05, facing +X)
    const bronzeTabletMat = new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.45, metalness: 0.14 });
    const brazierBronzeMat = new THREE.MeshStandardMaterial({ color: 0x6b4e31, roughness: 0.46, metalness: 0.14 });
    const tabletGoldMat = new THREE.MeshStandardMaterial({ color: 0xebc14d, roughness: 0.3, metalness: 0.14 });
    addBox(raw, -33.04, -32.99, 1.06, 1.72, -13.26, -12.34, bronzeTabletMat, true, false, true);
    addBox(raw, -33.02, -32.97, 1.7, 1.74, -13.28, -12.32, tabletGoldMat, false, false, false);
    addBox(raw, -33.02, -32.97, 1.04, 1.08, -13.28, -12.32, tabletGoldMat, false, false, false);
    addBox(raw, -33.02, -32.97, 1.06, 1.72, -13.28, -13.24, tabletGoldMat, false, false, false);
    addBox(raw, -33.02, -32.97, 1.06, 1.72, -12.36, -12.32, tabletGoldMat, false, false, false);
    for (const ly of [1.54, 1.42, 1.3, 1.18]) {
      addBox(raw, -32.99, -32.97, ly - 0.018, ly + 0.018, -13.12, -12.48, tabletGoldMat, false, false, false);
    }
    const eagleCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), tabletGoldMat);
    eagleCrest.rotation.z = Math.PI / 2;
    eagleCrest.position.set(-32.99, 1.88, -12.8);
    raw.add(eagleCrest);

    // Central Eternal Flame Pedestal centered inside concave embrace (x = -31.1, z = -12.8, facing Reflecting Pool)
    const fX = -31.1;
    const fZ = -12.8;
    addBox(raw, fX - 0.56, fX + 0.56, 0.03, 0.23, fZ - 0.56, fZ + 0.56, mats.curbCream);
    addBox(raw, fX - 0.42, fX + 0.42, 0.23, 0.48, fZ - 0.42, fZ + 0.42, mats.limestone);
    addBox(raw, fX - 0.3, fX + 0.3, 0.48, 0.88, fZ - 0.3, fZ + 0.3, mats.limestone);
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.18, 16), brazierBronzeMat);
    brazier.position.set(fX, 0.97, fZ);
    brazier.userData['outline'] = true;
    raw.add(brazier);

    // Twin Ceremonial Flagpoles (4.2m tall) with crisp US Flag & Navy Presidential Standard
    const usRedMat = new THREE.MeshStandardMaterial({ color: 0xc83232, roughness: 0.72 });
    const usWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.72 });
    const usNavyMat = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.72 });
    const presNavyMat = new THREE.MeshStandardMaterial({ color: 0x1a2b4c, roughness: 0.72 });

    for (const [fpx, fpz, isUS] of [
      [-31.1, -15.4, true],
      [-31.1, -10.2, false],
    ] as [number, number, boolean][]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 4.2, 10), mats.limestone);
      pole.position.set(fpx, 2.13, fpz);
      pole.castShadow = true;
      pole.userData['outline'] = true;
      raw.add(pole);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), tabletGoldMat);
      finial.position.set(fpx, 4.26, fpz);
      raw.add(finial);

      if (isUS) {
        // 1.25m W x 0.72m H US Flag (7 alternating stripes + navy canton + star dots)
        for (let s = 0; s < 7; s++) {
          const sy = 3.42 + s * (0.72 / 7);
          addBox(
            raw,
            fpx + 0.04,
            fpx + 1.29,
            sy,
            sy + 0.72 / 7,
            fpz - 0.012,
            fpz + 0.012,
            s % 2 === 0 ? usRedMat : usWhiteMat,
            false,
            false,
            false,
          );
        }
        addBox(raw, fpx + 0.04, fpx + 0.54, 3.74, 4.14, fpz - 0.016, fpz + 0.016, usNavyMat, false, false, false);
        for (const sx of [0.16, 0.3, 0.44]) {
          for (const sy of [3.84, 3.96, 4.06]) {
            addBox(raw, fpx + sx - 0.018, fpx + sx + 0.018, sy - 0.018, sy + 0.018, fpz - 0.02, fpz + 0.02, usWhiteMat, false, false, false);
          }
        }
      } else {
        // 1.25m W x 0.72m H Presidential Standard (deep navy field + centered gold seal + corner stars)
        addBox(raw, fpx + 0.04, fpx + 1.29, 3.42, 4.14, fpz - 0.012, fpz + 0.012, presNavyMat, false, false, false);
        const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.032, 16), tabletGoldMat);
        seal.rotation.x = Math.PI / 2;
        seal.position.set(fpx + 0.66, 3.78, fpz);
        raw.add(seal);
        for (const [cx, cy] of [
          [0.16, 3.54],
          [0.16, 4.02],
          [1.16, 3.54],
          [1.16, 4.02],
        ] as [number, number][]) {
          addBox(raw, fpx + cx - 0.025, fpx + cx + 0.025, cy - 0.025, cy + 0.025, fpz - 0.018, fpz + 0.018, tabletGoldMat, false, false, false);
        }
      }
    }

    // Tranquil Rectangular Reflecting Pool (x: -29.35..-26.05, z: -13.80..-11.80, >= 1.6m walkways all around)
    addBox(raw, -29.35, -26.05, 0.03, 0.23, -13.8, -13.62, mats.limestone);
    addBox(raw, -29.35, -26.05, 0.03, 0.23, -11.98, -11.8, mats.limestone);
    addBox(raw, -29.35, -29.17, 0.03, 0.23, -13.62, -11.98, mats.limestone);
    addBox(raw, -26.23, -26.05, 0.03, 0.23, -13.62, -11.98, mats.limestone);
    const poolFloorMat = new THREE.MeshStandardMaterial({ color: 0x3a7f8a, roughness: 0.7 });
    addBox(raw, -29.17, -26.23, 0.03, 0.08, -13.62, -11.98, poolFloorMat, false, false, false);
    const poolWaterMat = new THREE.MeshStandardMaterial({ color: 0x63b7c4, roughness: 0.14, metalness: 0.08 });
    addBox(raw, -29.17, -26.23, 0.14, 0.16, -13.62, -11.98, poolWaterMat, false, false, false);

    // 4 Classical Marble Urn Planters at terrace corners filled with lush overflowing patriotic flowers
    const urnFolMat = new THREE.MeshStandardMaterial({ color: 0x3f6f3b, roughness: 0.85 });
    const royalBlueMat = new THREE.MeshStandardMaterial({ color: 0x3568a8, roughness: 0.72 });

    for (const [ux, uz] of [
      [-33.25, -15.55],
      [-33.25, -10.05],
      [-25.15, -15.55],
      [-25.15, -10.05],
    ] as [number, number][]) {
      addBox(raw, ux - 0.24, ux + 0.24, 0.03, 0.2, uz - 0.24, uz + 0.24, mats.curbCream);
      const uPed = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.36, 12), mats.limestone);
      uPed.position.set(ux, 0.38, uz);
      uPed.userData['outline'] = true;
      raw.add(uPed);
      const uBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.15, 0.26, 14), mats.limestone);
      uBowl.position.set(ux, 0.68, uz);
      uBowl.userData['outline'] = true;
      raw.add(uBowl);

      // Overflowing foliage mound + dense crimson, white, and royal blue floral clusters
      const mound = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), urnFolMat);
      mound.scale.set(1.1, 0.72, 1.1);
      mound.position.set(ux, 0.84, uz);
      raw.add(mound);

      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const r = k === 0 ? 0 : 0.16 + (k % 2) * 0.05;
        const fy = k === 0 ? 0.99 : 0.91 + (k % 2) * 0.04;
        const flMat = k % 3 === 0 ? mats.crimsonFlower : k % 3 === 1 ? usWhiteMat : royalBlueMat;
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), flMat);
        fl.position.set(ux + Math.cos(a) * r, fy, uz + Math.sin(a) * r);
        raw.add(fl);
      }
    }

    // 4 Carved Neoclassical Limestone Memorial Benches + central miniature boxwood globes
    const addMemorialBench = (bx: number, bz: number) => {
      for (const lx of [-0.44, 0.44]) {
        addBox(raw, bx + lx - 0.07, bx + lx + 0.07, 0.03, 0.36, bz - 0.18, bz + 0.18, mats.curbCream);
      }
      addBox(raw, bx - 0.61, bx + 0.61, 0.36, 0.44, bz - 0.22, bz + 0.22, mats.curbCream);
      for (const sx of [-0.62, 0.62]) {
        const med = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 10), bronzeTabletMat);
        med.rotation.z = Math.PI / 2;
        med.position.set(bx + sx, 0.4, bz);
        raw.add(med);
      }
    };
    for (const [bx, bz] of [
      [-28.5, -14.85],
      [-26.8, -14.85],
      [-28.5, -10.75],
      [-26.8, -10.75],
    ] as [number, number][]) {
      addMemorialBench(bx, bz);
    }
    for (const gz of [-14.85, -10.75]) {
      const gRing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 14), mats.curbCream);
      gRing.position.set(-27.65, 0.06, gz);
      raw.add(gRing);
      const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23, 1), mats.boxwoodDark);
      globe.position.set(-27.65, 0.28, gz);
      raw.add(globe);
    }

    // 4 Low Neoclassical Pathway Lanterns (0.85m tall) framing North & South entrances
    for (const [lx, lz] of [
      [-30.2, -9.45],
      [-28.2, -9.45],
      [-30.2, -16.15],
      [-28.2, -16.15],
    ] as [number, number][]) {
      const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.72, 8), mats.wroughtIron);
      lPost.position.set(lx, 0.39, lz);
      lPost.userData['outline'] = true;
      raw.add(lPost);
      const lCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), mats.lampGlow);
      lCap.position.set(lx, 0.8, lz);
      raw.add(lCap);
    }
  }

  // Smooth curved Southeast Garden Walk (w = 1.35m) with closed T-junction & perpendicular South Oval Drive termination
  const sePathPts = addSmoothSplinePath(
    raw,
    [
      new THREE.Vector2(-15.5, -8.0),
      new THREE.Vector2(-17.8, -10.4),
      new THREE.Vector2(-21.2, -13.6),
      new THREE.Vector2(-23.6, -16.8),
      new THREE.Vector2(-24.3, -17.9),
    ],
    1.35,
    0.042,
    mats.curbCream,
    mats.inkLine,
    (mx, mz) => Math.hypot(mx - seX, mz - seZ) <= 3.0,
  );
  const seOvalBranchPts = addSmoothSplinePath(
    raw,
    [
      new THREE.Vector2(-17.8, -10.4),
      new THREE.Vector2(-15.8, -11.6),
      new THREE.Vector2(-14.17, -12.19),
      new THREE.Vector2(-13.631, -13.903),
    ],
    1.35,
    0.042,
    mats.curbCream,
    mats.inkLine,
    (mx, mz) => distToPolylineSq(mx, mz, sePathPts) < 0.72 * 0.72,
  );

  // Upgraded Presidential Putting Green (x = 24.8, z = -10.8)
  {
    const pgX = 24.8;
    const pgZ = -10.8;
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x4c8c42, roughness: 0.9 });
    const turfMat = new THREE.MeshStandardMaterial({ color: 0x68ad53, roughness: 0.88 });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xece2c8, roughness: 0.92 });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 28), collarMat);
    collar.scale.set(2.65, 1, 1.65);
    collar.position.set(pgX, 0.012, pgZ);
    collar.receiveShadow = true;
    raw.add(collar);
    const turf = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.024, 28), turfMat);
    turf.scale.set(2.3, 1, 1.35);
    turf.position.set(pgX, 0.02, pgZ);
    turf.receiveShadow = true;
    raw.add(turf);
    const sandRimMat = new THREE.MeshStandardMaterial({ color: 0xd8cba8, roughness: 0.92 });
    const bunkerEdge = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 16), sandRimMat);
    bunkerEdge.scale.set(0.88, 1, 0.56);
    bunkerEdge.position.set(pgX + 1.88, 0.015, pgZ + 1.08);
    raw.add(bunkerEdge);
    const bunker = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.024, 16), sandMat);
    bunker.scale.set(0.76, 1, 0.46);
    bunker.position.set(pgX + 1.88, 0.022, pgZ + 1.08);
    raw.add(bunker);

    // 3 crisp hole cups + pin flag + 2 tiny white golf balls
    for (const [hx, hz, hasPin] of [
      [pgX - 0.65, pgZ - 0.15, true],
      [pgX + 0.85, pgZ - 0.45, false],
      [pgX - 0.15, pgZ + 0.55, false],
    ] as [number, number, boolean][]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.028, 12), mats.limestone);
      cup.position.set(hx, 0.022, hz);
      raw.add(cup);
      if (hasPin) {
        const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.4, 6), mats.limestone);
        flagPole.position.set(hx, 0.72, hz);
        raw.add(flagPole);
        addBox(raw, hx, hx + 0.42, 1.16, 1.38, hz - 0.02, hz + 0.02, mats.crimsonFlower, false, false, false);
      }
    }
    for (const [bx, bz] of [[pgX - 0.32, pgZ + 0.12], [pgX + 0.42, pgZ - 0.18]] as [number, number][]) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 5), mats.markingWhite);
      ball.position.set(bx, 0.045, bz);
      raw.add(ball);
    }
    // Cream-stone tee pad (1.4m x 1.0m) cleanly OUTSIDE green apron + 3 stepping stones to swPathPts
    addBox(raw, 20.5, 21.9, 0.0, 0.036, -11.3, -10.3, mats.travertine, false, true, true);
    addBox(raw, 20.65, 21.75, 0.036, 0.34, -11.18, -10.86, mats.walnut);
    const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.62, 8), mats.wroughtIron);
    bag.position.set(21.65, 0.35, -10.55);
    bag.rotation.z = 0.15;
    raw.add(bag);
    for (let s = 0; s < 3; s++) {
      const sx = 19.95 - s * 0.62;
      const sz = -10.88 - s * 0.16;
      addBox(raw, sx - 0.275, sx + 0.275, 0.0, 0.034, sz - 0.175, sz + 0.175, mats.travertine, false, true, true);
    }
  }

  // South-East Quiet Garden Seating Alcove (x = -20.5, z = -9.6)
  {
    const ax = -20.5;
    const az = -9.6;
    const alcove = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.042, 24), mats.curbCream);
    alcove.position.set(ax, 0.021, az);
    alcove.receiveShadow = true;
    raw.add(alcove);
    addBox(raw, ax - 1.8, ax + 1.8, 0.042, 0.52, az + 1.55, az + 2.0, mats.boxwoodDark);
    addStoneBench(raw, ax - 0.85, az + 0.95, 0.35, mats);
    addStoneBench(raw, ax + 0.85, az + 0.95, -0.35, mats);
    for (const ux of [ax - 1.65, ax + 1.65]) {
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.28, 10), mats.limestone);
      urn.position.set(ux, 0.18, az + 0.95);
      raw.add(urn);
      const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), mats.blushPink);
      fl.position.set(ux, 0.38, az + 0.95);
      raw.add(fl);
    }
  }

  // Ceremonial Stone Axis (x = 0.00, w = 2.40m, y = 0.042m) from South Portico Patio to Helipad
  addBox(raw, -1.2, 1.2, 0.0, 0.042, -14.95, -11.85, mats.travertine, false, true, false);
  for (const cz of [-14.2, -13.5, -12.8]) {
    addBox(raw, -0.95, 0.95, 0.042, 0.045, cz - 0.12, cz + 0.12, mats.markingWhite, false, false, false);
  }

  const hZ = -18.5;
  const heliCurb = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.6, 0.05, 36), mats.travertine);
  heliCurb.position.set(0, 0.025, hZ);
  heliCurb.userData['outline'] = true;
  raw.add(heliCurb);

  const heliPad = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.055, 36), mats.asphalt);
  heliPad.position.set(0, 0.0275, hZ);
  heliPad.receiveShadow = true;
  raw.add(heliPad);

  const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.93, 3.05, 36), mats.markingWhite);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.set(0, 0.068, hZ);
  raw.add(outerRing);

  const amberRing = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.35, 36), mats.markingAmber);
  amberRing.rotation.x = -Math.PI / 2;
  amberRing.position.set(0, 0.069, hZ);
  raw.add(amberRing);

  addBox(raw, -0.85, -0.49, 0.06, 0.072, hZ - 1.2, hZ + 1.2, mats.markingWhite, false, false, false);
  addBox(raw, 0.49, 0.85, 0.06, 0.072, hZ - 1.2, hZ + 1.2, mats.markingWhite, false, false, false);
  addBox(raw, -0.49, 0.49, 0.06, 0.072, hZ - 0.18, hZ + 0.18, mats.markingWhite, false, false, false);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const bx = Math.cos(ang) * 3.42;
    const bz = hZ + Math.sin(ang) * 3.42;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 8), mats.wroughtIron);
    base.position.set(bx, 0.055, bz);
    raw.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mats.beaconAmber);
    dome.position.set(bx, 0.09, bz);
    raw.add(dome);
  }

  addCypressTree(raw, -9.5, -8.2, 1.05, mats);
  addCypressTree(raw, 9.5, -8.2, 1.05, mats);

  // Strict clearance guard for South Lawn trees & lampposts (never on Oval Drive, paths, Tennis Court, or fences)
  const isClearOfSouthOvalAndPaths = (x: number, z: number, margin: number): boolean => {
    const dz = z - (-18.5);
    const eOut = Math.hypot(x / (19.6 + margin), dz / (6.4 + margin));
    const eIn = Math.hypot(x / Math.max(1, 16.5 - margin), dz / Math.max(1, 3.8 - margin));
    if (eOut <= 1.0 && eIn >= 1.0) return false;
    if (Math.abs(x) <= 1.2 + margin && z <= -11.8) return false;
    for (const p of [presidentialPts, swPathPts, sePathPts, seOvalBranchPts, kgWalkPts, cgWalkPts]) {
      if (distToPolylineSq(x, z, p) <= (0.85 + margin) * (0.85 + margin)) return false;
    }
    if (x >= -34.6 - margin && x <= -24.0 + margin && z >= -16.8 - margin && z <= -6.6 + margin) return false;
    if (x >= 29.5 - margin && x <= 35.8 + margin && z >= -21.2 - margin && z <= -13.6 + margin) return false;
    if (Math.hypot(Math.abs(x) - 35.75, z - -24.75) < 3.9 + margin) return false;
    if (Math.hypot(x - seX, z - seZ) <= 3.0 + margin) return false;
    if (Math.hypot(x - 24.8, z - -10.8) <= 3.2 + margin) return false;
    if (Math.hypot(x - -20.5, z - -9.6) <= 2.4 + margin) return false;
    if (x >= tcX - 3.9 - margin && x <= tcX + 3.9 + margin && z >= tcZ - 2.2 - margin && z <= tcZ + 2.2 + margin) {
      return false;
    }
    if (x >= pvX - 1.8 - margin && x <= pvX + 1.8 + margin && z >= pvZ - 1.1 - margin && z <= pvZ + 1.1 + margin) {
      return false;
    }
    return true;
  };

  // Lampposts strictly on grass (never on asphalt)
  for (const [lx, lz] of [
    [-9.2, 15.8],
    [9.2, 15.8],
    [-17.2, 24.5],
    [17.2, 24.5],
    [-5.8, -11.4],
    [5.8, -11.4],
    [-10.5, -16.8],
    [10.5, -16.8],
    [-5.2, -24.8],
    [5.2, -24.8],
    [-15.5, -24.8],
    [15.5, -24.8],
    [-21.2, -16.0],
    [20.4, -15.6],
    [21.6, -15.6],
    [28.5, -16.2],
    [34.6, -19.2],
  ] as [number, number][]) {
    if ((lz >= 0 && isClearOfPavement(lx, lz, 0.85)) || (lz < 0 && isClearOfSouthOvalAndPaths(lx, lz, 0.85))) {
      addHeritageLamp(raw, lx, 0, lz, mats);
    }
  }

  // Rich variety of trees (shade, autumn maple, flowering magnolia, pine/cypress) in all free South Lawn spaces
  const southTrees: [number, number, number, 'shade' | 'autumn' | 'magnolia' | 'pine'][] = [
    // Inside South Lawn Oval flanking Helipad
    [-8.6, -17.6, 0.92, 'magnolia'],
    [8.6, -17.6, 0.92, 'magnolia'],
    [-11.8, -19.6, 0.95, 'autumn'],
    [11.8, -19.6, 0.95, 'autumn'],
    [-12.6, -17.0, 0.9, 'pine'],
    [12.6, -17.0, 0.9, 'pine'],
    // South park strip inside South fence (z = -25.8..-24.8, clear of SW/SE corner towers)
    [-30.5, -25.4, 1.12, 'autumn'],
    [-25.5, -25.4, 1.15, 'pine'],
    [-19.5, -25.4, 1.1, 'magnolia'],
    [-13.5, -25.6, 1.08, 'shade'],
    [-7.5, -25.6, 1.02, 'autumn'],
    [7.5, -25.6, 1.02, 'autumn'],
    [13.5, -25.6, 1.08, 'shade'],
    [19.5, -25.4, 1.1, 'magnolia'],
    [25.5, -25.4, 1.15, 'pine'],
    [30.5, -25.4, 1.12, 'autumn'],
    // Southeast & Southwest perimeter park margins (clear of Kitchen Garden & Conservatory)
    [-36.2, -21.2, 1.18, 'pine'],
    [-36.2, -14.8, 1.15, 'magnolia'],
    [-36.2, -9.2, 1.12, 'autumn'],
    [-35.8, -18.0, 1.1, 'shade'],
    [-35.8, -12.0, 1.08, 'autumn'],
    [36.2, -20.0, 1.18, 'pine'],
    [36.2, -14.2, 1.15, 'magnolia'],
    [36.2, -9.2, 1.12, 'autumn'],
    [35.8, -17.0, 1.1, 'shade'],
    [30.5, -25.4, 1.12, 'autumn'],
    // Upper South Lawn flanks (near Residence South corners)
    [-8.8, -10.5, 0.96, 'magnolia'],
    [8.8, -10.5, 0.96, 'magnolia'],
  ];

  for (const [tx, tz, sc, kind] of southTrees) {
    if (Math.abs(tx) <= 36.2 && tz >= -25.8 && isClearOfSouthOvalAndPaths(tx, tz, 1.55)) {
      if (kind === 'autumn') addAutumnMapleTree(raw, tx, tz, sc, mats);
      else if (kind === 'magnolia') addFloweringMagnoliaTree(raw, tx, tz, sc, mats);
      else if (kind === 'pine') addPineCypressCluster(raw, tx, tz, sc, mats);
      else addShadeTree(raw, tx, tz, sc, mats);
    }
  }

  // =========================================================================
  // 8. FULL 4-SIDE MONUMENTAL ANTI-CLIMB SECURITY PERIMETER FENCE & HARDWARE
  // =========================================================================
  const fencePickets: [number, number][] = [];
  const fenceSensorLeds: [number, number, number][] = [];
  const placedPiers = new Set<string>();
  const gatePierSet = new Set<string>([
    '-38.4,9.4',
    '-38.4,13.6',
    '-38.4,17.0',
    '-38.4,18.8',
    '38.4,4.0',
    '38.4,5.8',
    '38.4,9.6',
    '38.4,13.8',
    '-24.2,27.4',
    '-20.8,27.4',
    '20.8,27.4',
    '24.2,27.4',
  ]);
  const irRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2e2e,
    emissive: 0xff2e2e,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  const addSculptedPier = (px: number, pz: number, index: number, hasCctv = false) => {
    const key = `${px.toFixed(1)},${pz.toFixed(1)}`;
    if (placedPiers.has(key) || gatePierSet.has(key)) return;
    placedPiers.add(key);

    // 3.25m tall sculpted neoclassical stone pier (0.56m shaft, 0.68m stepped base plinth)
    addBox(raw, px - 0.34, px + 0.34, 0.0, 0.45, pz - 0.34, pz + 0.34, mats.areawayStone);
    addBox(raw, px - 0.28, px + 0.28, 0.45, 2.92, pz - 0.28, pz + 0.28, mats.limestone);
    addBox(raw, px - 0.34, px + 0.34, 2.92, 3.08, pz - 0.34, pz + 0.34, mats.limestone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.2, 4), mats.limestone);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(px, 3.18, pz);
    cap.userData['outline'] = true;
    raw.add(cap);

    const isCorner = Math.abs(Math.abs(px) - 38.4) < 0.2 && Math.abs(Math.abs(pz) - 27.4) < 0.2;
    if (isCorner || index % 2 === 0) {
      addBox(raw, px - 0.09, px + 0.09, 3.24, 3.36, pz - 0.09, pz + 0.09, mats.wroughtIron, false, false, false);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.lampGlow);
      globe.position.set(px, 3.48, pz);
      raw.add(globe);
    }

    // Perimeter intrusion & vibration sensor node on inner face of every 2nd pier
    if (index % 2 === 1 && !isCorner) {
      const inX = Math.abs(px) > 37.5 ? (px > 0 ? -0.32 : 0.32) : 0;
      const inZ = Math.abs(pz) > 26.5 ? (pz > 0 ? -0.32 : 0.32) : 0;
      addBox(raw, px + inX - 0.09, px + inX + 0.09, 1.33, 1.57, pz + inZ - 0.09, pz + inZ + 0.09, mats.wroughtIron, false, false, false);
      fenceSensorLeds.push([px + inX * 1.18, 1.5, pz + inZ * 1.18]);
    }

    // Elevated dual-direction CCTV & IR bracket along fence midpoints
    if (hasCctv) {
      const alongX = Math.abs(pz) > 26.5;
      addBox(raw, px - 0.04, px + 0.04, 3.24, 4.1, pz - 0.04, pz + 0.04, mats.wroughtIron, false, false, false);
      for (const dir of [-1, 1]) {
        const cx = alongX ? px + dir * 0.18 : px;
        const cz = alongX ? pz : pz + dir * 0.18;
        addBox(raw, cx - 0.09, cx + 0.09, 4.02, 4.12, cz - 0.09, cz + 0.09, mats.wroughtIron, false, false, false);
        addBox(raw, cx - 0.03, cx + 0.03, 4.05, 4.09, cz - 0.03, cz + 0.03, irRedMat, false, false, false);
      }
    }
  };

  const addFenceRun = (x0: number, z0: number, x1: number, z1: number, cctvMid = false) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) return;
    const ang = Math.atan2(dx, dz);
    const fg = new THREE.Group();
    fg.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    fg.rotation.y = ang;

    // Reinforced limestone base wall (0.92m tall, 0.36m thick) + overhanging beveled coping cap
    addBox(fg, -0.18, 0.18, 0.0, 0.82, -len * 0.5, len * 0.5, mats.curbCream);
    addBox(fg, -0.23, 0.23, 0.82, 0.92, -len * 0.5, len * 0.5, mats.limestone);

    // 3 horizontal wrought-iron structural rails + inward-angled anti-climb top deterrence lip
    for (const ry of [1.05, 2.05, 2.92]) {
      addBox(fg, -0.028, 0.028, ry - 0.025, ry + 0.025, -len * 0.5, len * 0.5, mats.wroughtIron, false, false, false);
    }
    const inSign = Math.abs(x0) > 37.5 ? (x0 > 0 ? 1 : -1) : z0 > 0 ? 1 : -1;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, len), mats.wroughtIron);
    lip.position.set(inSign * 0.06, 2.96, 0);
    lip.rotation.z = inSign * 0.45;
    fg.add(lip);
    raw.add(fg);

    // Sculpted stone piers + closely spaced (~0.24m) open vertical pickets
    const count = Math.max(2, Math.floor(len / 4.2) + 1);
    const pierZs: number[] = [];
    const midIdx = Math.floor(count / 2);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const px = x0 + dx * t;
      const pz = z0 + dz * t;
      pierZs.push(t * len);
      addSculptedPier(px, pz, i, cctvMid && i === midIdx);
    }

    const ux = dx / len;
    const uz = dz / len;
    const steps = Math.floor(len / 0.24);
    for (let s = 1; s < steps; s++) {
      const d = (s / steps) * len;
      let nearPier = false;
      for (const pzLocal of pierZs) {
        if (Math.abs(d - pzLocal) < 0.36) {
          nearPier = true;
          break;
        }
      }
      if (!nearPier) {
        fencePickets.push([x0 + ux * d, z0 + uz * d]);
      }
    }
  };

  // East perimeter fence (x = -38.4) with Vehicle Gate (z: +9.4..+13.6) & Pedestrian Gate (z: +17.0..+18.8)
  addFenceRun(-38.4, -27.4, -38.4, 9.4, true);
  addFenceRun(-38.4, 13.6, -38.4, 17.0);
  addFenceRun(-38.4, 18.8, -38.4, 27.4);
  // West perimeter fence (x = +38.4) with Pedestrian Gate (z: +4.0..+5.8) & Vehicle Gate (z: +9.6..+13.8)
  addFenceRun(38.4, -27.4, 38.4, 4.0, true);
  addFenceRun(38.4, 5.8, 38.4, 9.6);
  addFenceRun(38.4, 13.8, 38.4, 27.4);
  // Continuous closed South perimeter fence (z = -27.4, x = -38.4..+38.4)
  addFenceRun(-38.4, -27.4, 38.4, -27.4, true);

  addFenceRun(-38.4, 27.4, -24.2, 27.4);
  addFenceRun(-20.8, 27.4, 20.8, 27.4, true);
  addFenceRun(24.2, 27.4, 38.4, 27.4);

  raw.userData['fencePickets'] = fencePickets;
  raw.userData['fenceSensorLeds'] = fenceSensorLeds;

  // Raised North Gate Piers (3.65m tall + pyramidal cap & globe lamp, cleanly taller than 3.10m fence)
  for (const [gx, gz] of [
    [-24.2, 27.4],
    [-20.8, 27.4],
    [20.8, 27.4],
    [24.2, 27.4],
  ] as [number, number][]) {
    addBox(raw, gx - 0.42, gx + 0.42, 0, 0.5, gz - 0.42, gz + 0.42, mats.areawayStone);
    addBox(raw, gx - 0.36, gx + 0.36, 0.5, 3.35, gz - 0.36, gz + 0.36, mats.limestone);
    addBox(raw, gx - 0.42, gx + 0.42, 3.35, 3.52, gz - 0.42, gz + 0.42, mats.limestone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.24, 4), mats.limestone);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(gx, 3.64, gz);
    cap.userData['outline'] = true;
    raw.add(cap);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), mats.lampGlow);
    lantern.position.set(gx, 3.92, gz);
    raw.add(lantern);
  }
  // Raised East & West Vehicle + Pedestrian Gate Piers (3.65m / 3.35m tall)
  for (const [gx, gz, sc] of [
    [-38.4, 9.4, 1.0],
    [-38.4, 13.6, 1.0],
    [-38.4, 17.0, 0.86],
    [-38.4, 18.8, 0.86],
    [38.4, 4.0, 0.86],
    [38.4, 5.8, 0.86],
    [38.4, 9.6, 1.0],
    [38.4, 13.8, 1.0],
  ] as [number, number, number][]) {
    const hw = 0.36 * sc;
    const h = 3.35 * (0.65 + 0.35 * sc);
    addBox(raw, gx - hw - 0.06, gx + hw + 0.06, 0, 0.48, gz - hw - 0.06, gz + hw + 0.06, mats.areawayStone);
    addBox(raw, gx - hw, gx + hw, 0.48, h, gz - hw, gz + hw, mats.limestone);
    addBox(raw, gx - hw - 0.06, gx + hw + 0.06, h, h + 0.18, gz - hw - 0.06, gz + hw + 0.06, mats.limestone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(hw * 1.55, 0.22, 4), mats.limestone);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(gx, h + 0.29, gz);
    cap.userData['outline'] = true;
    raw.add(cap);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18 * sc, 8, 6), mats.lampGlow);
    lantern.position.set(gx, h + 0.56, gz);
    raw.add(lantern);
  }

  // Dedicated pale-stone Security Island Pads (>= 1.8m clear of buildings & unobstructed road lanes) + Guardhouses
  addBox(raw, 35.0, 37.6, 0.0, 0.045, 6.2, 9.4, mats.travertine, false, true, true);
  addBox(raw, -38.0, -35.6, 0.0, 0.045, 13.8, 16.6, mats.travertine, false, true, true);
  addBox(raw, -38.0, -35.6, 0.0, 0.045, 16.6, 19.0, mats.travertine, false, true, true);
  // North Pennsylvania Avenue Guardhouses on neat 2.2m x 2.4m pads + 1.4m sidewalk spurs to z = +27.4
  addBox(raw, 24.6, 26.8, 0.0, 0.042, 24.4, 26.8, mats.travertine, false, true, true);
  addBox(raw, -26.8, -24.6, 0.0, 0.042, 24.4, 26.8, mats.travertine, false, true, true);
  addBox(raw, 25.0, 26.4, 0.0, 0.042, 26.8, 27.4, mats.travertine, false, true, false);
  addBox(raw, -26.4, -25.0, 0.0, 0.042, 26.8, 27.4, mats.travertine, false, true, false);

  // Low boxwood borders framing East guardhouse island + shade trees in expanded East lawn margin
  addBox(raw, -38.0, -35.6, 0.02, 0.44, 13.4, 13.75, mats.boxwoodDark);
  for (const [etx, etz, esc] of [
    [-36.2, -10.5, 1.15],
    [-36.0, -17.5, 1.2],
  ] as [number, number, number][]) {
    addShadeTree(raw, etx, etz, esc, mats);
  }

  // Pedestrian Security Portal pads (3.60m wide, extending inward 3.2m for glass screening canopies)
  addBox(raw, 35.2, 39.0, 0.0, 0.042, 2.8, 6.4, mats.travertine, false, true, true);
  addBox(raw, -39.0, -35.2, 0.0, 0.042, 16.4, 19.8, mats.travertine, false, true, true);

  // Flush pale-stone guard aprons beside vehicle barriers
  addBox(raw, 35.4, 37.6, 0.0, 0.042, 13.0, 14.9, mats.travertine, false, true, true);
  addBox(raw, -37.6, -35.4, 0.0, 0.042, 7.9, 9.8, mats.travertine, false, true, true);
  addBox(raw, 18.8, 20.8, 0.0, 0.042, 24.2, 26.6, mats.travertine, false, true, true);

  addSecurityGuardhouse(raw, 25.4, 25.6, 0, mats);
  addSecurityGuardhouse(raw, -25.4, 25.6, 0, mats);
  addSecurityGuardhouse(raw, 36.3, 7.8, Math.PI / 2, mats);
  addSecurityGuardhouse(raw, -36.8, 15.2, -Math.PI / 2, mats);
}
