import * as THREE from 'three';
import {
  addBox,
  addCivicFlagpole,
  addClassicalColumn,
  addGeorgianWindow,
  type WhiteHouseMaterialSet,
} from './WhiteHouseMaterials';

function createFlatToppedHipRoofMesh(mat: THREE.Material): THREE.Mesh {
  // Base: y = 8.52, x: ±8.10, z: ±3.55; Flat ridge-deck: y = 10.55, x: ±5.60, z: ±1.80
  const A: [number, number, number] = [-8.1, 8.52, -3.55];
  const B: [number, number, number] = [8.1, 8.52, -3.55];
  const C: [number, number, number] = [8.1, 8.52, 3.55];
  const D: [number, number, number] = [-8.1, 8.52, 3.55];

  const E: [number, number, number] = [-5.6, 10.55, -1.8];
  const F: [number, number, number] = [5.6, 10.55, -1.8];
  const G: [number, number, number] = [5.6, 10.55, 1.8];
  const H: [number, number, number] = [-5.6, 10.55, 1.8];

  const positions: number[] = [];
  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
  ) => {
    positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    positions.push(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
  };

  pushQuad(D, C, G, H); // Front (+Z) slope
  pushQuad(B, A, E, F); // Rear (-Z) slope
  pushQuad(A, D, H, E); // Left (-X) slope
  pushQuad(C, B, F, G); // Right (+X) slope
  pushQuad(H, G, F, E); // Flat top (+Y)

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData['outline'] = true;
  return mesh;
}

function addCurvedSweepStaircase(
  group: THREE.Group,
  side: -1 | 1,
  centerZ: number,
  mats: WhiteHouseMaterialSet,
): void {
  const steps = 12;
  const rInner = 4.39;
  const rOuter = 5.95;
  const angStart = (88 * Math.PI) / 180;
  const angEnd = (46 * Math.PI) / 180;

  for (let s = 0; s < steps; s++) {
    const t = s / (steps - 1);
    const t0 = s / steps;
    const t1 = Math.min(1.0, (s + 1.12) / steps);
    const a0 = angStart + t0 * (angEnd - angStart);
    const a1 = angStart + t1 * (angEnd - angStart);
    const stepTopY = Math.max(0.175, 2.1 * (1 - t));

    const shape = new THREE.Shape();
    shape.moveTo(side * Math.sin(a0) * rInner, centerZ - Math.cos(a0) * rInner);
    shape.lineTo(side * Math.sin(a0) * rOuter, centerZ - Math.cos(a0) * rOuter);
    shape.lineTo(side * Math.sin(a1) * rOuter, centerZ - Math.cos(a1) * rOuter);
    shape.lineTo(side * Math.sin(a1) * rInner, centerZ - Math.cos(a1) * rInner);
    shape.closePath();

    // Solid under-stair spandrel masonry down to y = 0 in warm pale cream-white limestone
    const treadGeo = new THREE.ExtrudeGeometry(shape, { depth: stepTopY, bevelEnabled: false });
    treadGeo.rotateX(Math.PI / 2);
    const tread = new THREE.Mesh(treadGeo, mats.curbCream);
    tread.position.y = stepTopY;
    tread.castShadow = true;
    tread.receiveShadow = true;
    tread.userData['outline'] = true;
    group.add(tread);
  }

  // Smooth sloped curved white alabaster outer parapet cheek wall (t = 0.24m, +0.92m above slope)
  const segs = 24;
  const rIn = 5.83;
  const rOut = 6.07;
  const botY = 0.03;
  const wallPositions: number[] = [];
  const capPositions: number[] = [];
  const flip = side === -1;

  const pushTri = (arr: number[], a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    if (flip) {
      arr.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
    } else {
      arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    }
  };
  const pushQuad = (
    arr: number[],
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    pushTri(arr, a, b, c);
    pushTri(arr, a, c, d);
  };

  for (let i = 0; i < segs; i++) {
    const f = i / segs;
    const fNext = (i + 1) / segs;
    const th = angStart + f * (angEnd - angStart);
    const thNext = angStart + fNext * (angEnd - angStart);
    const topY = 3.02 - f * (3.02 - 0.92);
    const topYNext = 3.02 - fNext * (3.02 - 0.92);

    const s0 = side * Math.sin(th);
    const c0 = Math.cos(th);
    const s1 = side * Math.sin(thNext);
    const c1 = Math.cos(thNext);

    const o0b: [number, number, number] = [s0 * rOut, botY, centerZ - c0 * rOut];
    const o1b: [number, number, number] = [s1 * rOut, botY, centerZ - c1 * rOut];
    const o1t: [number, number, number] = [s1 * rOut, topYNext, centerZ - c1 * rOut];
    const o0t: [number, number, number] = [s0 * rOut, topY, centerZ - c0 * rOut];

    const i0b: [number, number, number] = [s0 * rIn, botY, centerZ - c0 * rIn];
    const i1b: [number, number, number] = [s1 * rIn, botY, centerZ - c1 * rIn];
    const i1t: [number, number, number] = [s1 * rIn, topYNext, centerZ - c1 * rIn];
    const i0t: [number, number, number] = [s0 * rIn, topY, centerZ - c0 * rIn];

    pushQuad(wallPositions, o0b, o1b, o1t, o0t);
    pushQuad(wallPositions, i1b, i0b, i0t, i1t);
    pushQuad(wallPositions, o0t, o1t, i1t, i0t);
    if (i === 0) pushQuad(wallPositions, i0b, o0b, o0t, i0t);
    if (i === segs - 1) pushQuad(wallPositions, o1b, i1b, i1t, o1t);

    // Smooth beveled white stone handrail cap (width 0.30m, height 0.09m)
    const crIn = 5.8;
    const crOut = 6.1;
    const co0b: [number, number, number] = [s0 * crOut, topY, centerZ - c0 * crOut];
    const co1b: [number, number, number] = [s1 * crOut, topYNext, centerZ - c1 * crOut];
    const co1t: [number, number, number] = [s1 * crOut, topYNext + 0.09, centerZ - c1 * crOut];
    const co0t: [number, number, number] = [s0 * crOut, topY + 0.09, centerZ - c0 * crOut];
    const ci0b: [number, number, number] = [s0 * crIn, topY, centerZ - c0 * crIn];
    const ci1b: [number, number, number] = [s1 * crIn, topYNext, centerZ - c1 * crIn];
    const ci1t: [number, number, number] = [s1 * crIn, topYNext + 0.09, centerZ - c1 * crIn];
    const ci0t: [number, number, number] = [s0 * crIn, topY + 0.09, centerZ - c0 * crIn];
    pushQuad(capPositions, co0b, co1b, co1t, co0t);
    pushQuad(capPositions, ci1b, ci0b, ci0t, ci1t);
    pushQuad(capPositions, co0t, co1t, ci1t, ci0t);
  }

  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPositions, 3));
  wallGeo.computeVertexNormals();
  const wallMesh = new THREE.Mesh(wallGeo, mats.limestone);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  wallMesh.userData['outline'] = true;
  group.add(wallMesh);

  const capGeo = new THREE.BufferGeometry();
  capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPositions, 3));
  capGeo.computeVertexNormals();
  const capMesh = new THREE.Mesh(capGeo, mats.curbCream);
  capMesh.castShadow = true;
  capMesh.receiveShadow = true;
  capMesh.userData['outline'] = true;
  group.add(capMesh);

  // Top (±88 deg) & Bottom (±46 deg) Square White Newel Piers (0.46x0.46m) + Ball Finials
  for (const [ang, yBot, yTop] of [
    [angEnd, 0.03, 1.12],
    [angStart, 2.1, 3.16],
  ] as [number, number, number][]) {
    const nx = side * Math.sin(ang) * 5.95;
    const nz = centerZ - Math.cos(ang) * 5.95;
    addBox(group, nx - 0.23, nx + 0.23, yBot, yTop, nz - 0.23, nz + 0.23, mats.limestone);
    addBox(group, nx - 0.26, nx + 0.26, yTop, yTop + 0.07, nz - 0.26, nz + 0.26, mats.curbCream);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.limestone);
    finial.position.set(nx, yTop + 0.22, nz);
    finial.castShadow = true;
    finial.userData['outline'] = true;
    group.add(finial);
  }
}

function addBalustradeRun(
  group: THREE.Group,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  yBase: number,
  mats: WhiteHouseMaterialSet,
): void {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.3) return;
  const ang = Math.atan2(dx, dz);
  const bg = new THREE.Group();
  bg.position.set((x0 + x1) * 0.5, yBase, (z0 + z1) * 0.5);
  bg.rotation.y = ang;

  addBox(bg, -0.14, 0.14, 0, 0.12, -len * 0.5, len * 0.5, mats.limestone);
  addBox(bg, -0.16, 0.16, 0.72, 0.85, -len * 0.5, len * 0.5, mats.limestone);

  const count = Math.max(2, Math.floor(len / 0.32));
  const balGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.6, 6);
  for (let i = 1; i < count; i++) {
    const pz = -len * 0.5 + (i / count) * len;
    const bal = new THREE.Mesh(balGeo, mats.limestone);
    bal.position.set(0, 0.42, pz);
    bg.add(bal);
  }
  group.add(bg);
}

/**
 * Builds Part 1: The Executive Residence Core (x: -9.0..+9.0, z: -5.3..+5.3),
 * Drive-Through North Portico (Porte-cochere), Curved South Portico, Solid Truman Balcony,
 * Palladian Side Wings, Terracotta Roof Promenade, Flat-Topped Slate Hip Roof, and Solarium.
 */
export function buildExecutiveResidence(raw: THREE.Group, mats: WhiteHouseMaterialSet): void {
  // =========================================================================
  // A. MAIN STRUCTURAL SHELL (18.0m W x 10.6m D, y = 0..8.50m)
  // =========================================================================
  addBox(raw, -9.0, 9.0, 0.0, 8.2, -5.3, 5.3, mats.limestone);

  // Split Rusticated Limestone Basement Plinth on Rear (-Z) & Sides (±X);
  // North Facade (+Z) wings use warm white alabaster limestone + water-table molding at y = 0.92m
  addBox(raw, -9.05, -3.9, 0.0, 0.92, 5.29, 5.34, mats.limestone);
  addBox(raw, 3.9, 9.05, 0.0, 0.92, 5.29, 5.34, mats.limestone);
  addBox(raw, -9.08, -3.88, 0.9, 0.98, 5.29, 5.38, mats.limestone);
  addBox(raw, 3.88, 9.08, 0.9, 0.98, 5.29, 5.38, mats.limestone);

  // South Facade wing plinths in warm white rusticated alabaster limestone (clear of South Portico drum)
  addBox(raw, -9.05, -4.35, 0.0, 2.02, -5.34, -5.29, mats.limestone);
  addBox(raw, 4.35, 9.05, 0.0, 2.02, -5.34, -5.29, mats.limestone);
  addBox(raw, -9.08, -4.35, 2.02, 2.12, -5.38, -5.29, mats.limestone);
  addBox(raw, 4.35, 9.08, 2.02, 2.12, -5.38, -5.29, mats.limestone);
  addBox(raw, -9.05, -8.99, 0.0, 1.05, -5.35, -1.6, mats.limestone); // left side rear
  addBox(raw, -9.05, -8.99, 0.0, 1.05, 2.0, 5.35, mats.limestone); // left side front
  addBox(raw, 8.99, 9.05, 0.0, 1.05, -5.35, -1.6, mats.limestone); // right side rear
  addBox(raw, 8.99, 9.05, 0.0, 1.05, 2.0, 5.35, mats.limestone); // right side front

  // Horizontal stringcourse belt (y = 4.58..4.72m): split cleanly around North Entrance fanlight (x: -1.35..+1.35)
  addBox(raw, -9.08, 9.08, 4.58, 4.72, -5.38, 5.28, mats.limestone);
  addBox(raw, -9.08, -1.35, 4.58, 4.72, 5.28, 5.38, mats.limestone);
  addBox(raw, 1.35, 9.08, 4.58, 4.72, 5.28, 5.38, mats.limestone);

  addBox(raw, -9.22, 9.22, 8.2, 8.5, -5.52, 5.52, mats.limestone);
  for (const [px, pz] of [[-8.76, -5.06], [8.76, -5.06], [-8.76, 5.06], [8.76, 5.06]] as [number, number][]) {
    addBox(raw, px - 0.28, px + 0.28, 1.05, 8.2, pz - 0.28, pz + 0.28, mats.limestone);
  }

  // =========================================================================
  // B. FRONT ELEVATION (+Z = +5.3, DRIVE-THROUGH NORTH PORTICO & FACADE)
  // =========================================================================
  // 1. Continuous Raised White Limestone Plinth Island under 4 Front Columns (x: -4.00..+4.00, z: +9.05..+9.95, y: 0..0.58m)
  addBox(raw, -4.0, 4.0, 0.0, 0.52, 9.05, 9.95, mats.limestone);
  addBox(raw, -4.06, 4.06, 0.52, 0.58, 8.99, 10.01, mats.limestone);
  // Subtle recessed white ashlar moldings along front plinth face
  for (const px of [-2.3, 0.0, 2.3]) {
    addBox(raw, px - 0.65, px + 0.65, 0.14, 0.42, 9.94, 9.97, mats.tympanum, false, true, true);
  }
  // 3 Rectangular White Limestone Planter Troughs ON TOP of plinth cap (y: 0.58..0.86m)
  for (const px of [-2.3, 0.0, 2.3]) {
    addBox(raw, px - 0.8, px + 0.8, 0.58, 0.86, 9.23, 9.77, mats.limestone);
    addBox(raw, px - 0.72, px + 0.72, 0.82, 0.88, 9.3, 9.7, mats.walnut, false, true, false);
    for (let k = -2; k <= 2; k++) {
      const gx = px + k * 0.28;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), mats.evergreen);
      bush.position.set(gx, 0.94, 9.5);
      raw.add(bush);
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 6, 5),
        k % 2 === 0 ? mats.crimsonFlower : mats.scarletFlower,
      );
      fl.position.set(gx, 1.06, 9.52);
      raw.add(fl);
    }
  }
  // 2 Black-iron bollard lanterns on small square white stone bases outside plinth corners (x = ±4.22, z = +9.65)
  for (const bx of [-4.22, 4.22]) {
    addBox(raw, bx - 0.14, bx + 0.14, 0.02, 0.1, 9.51, 9.79, mats.limestone);
    addBox(raw, bx - 0.06, bx + 0.06, 0.1, 0.58, 9.59, 9.71, mats.wroughtIron);
    const bGlow = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mats.lampGlow);
    bGlow.position.set(bx, 0.64, 9.65);
    raw.add(bGlow);
  }

  // 2. Inner Entry Terrace (x: -4.05..+4.05, z: +5.30..+6.95, y: 0..0.54m), 5 Front Steps & Crimson Runner
  addBox(raw, -4.05, 4.05, 0.0, 0.48, 5.3, 6.95, mats.limestone);
  addBox(raw, -4.08, 4.08, 0.48, 0.54, 5.3, 6.98, mats.travertine);
  for (let s = 0; s < 5; s++) {
    const sy1 = 0.54 - (s + 1) * 0.1;
    const sz0 = 6.95 + s * 0.12;
    addBox(raw, -2.2, 2.2, 0.0, Math.max(0.04, sy1), sz0, sz0 + 0.13, mats.travertine);
  }
  addBox(raw, -0.7, 0.7, 0.54, 0.555, 5.32, 6.96, mats.crimsonFlower, false, true, false);

  // 3. Authentic Georgian North Entrance Portal (x = 0.00, z = +5.30)
  // Paired fluted white limestone pilasters (x = ±1.20, y = 0.54..3.10), transom bar (y = 3.10..3.22)
  for (const px of [-1.2, 1.2]) {
    addBox(raw, px - 0.15, px + 0.15, 0.54, 3.1, 5.3, 5.42, mats.limestone);
  }
  addBox(raw, -1.34, 1.34, 3.1, 3.22, 5.3, 5.42, mats.limestone);
  // Paneled double walnut doors (x: -0.68..+0.68, y: 0.54..3.10) + astragal + brass handles/kickplates
  addBox(raw, -0.68, 0.68, 0.54, 3.1, 5.31, 5.38, mats.walnut);
  addBox(raw, -0.025, 0.025, 0.54, 3.1, 5.37, 5.41, mats.limestone, false, false, false);
  addBox(raw, -0.64, -0.06, 0.54, 0.72, 5.38, 5.4, mats.bannerGold, false, false, false);
  addBox(raw, 0.06, 0.64, 0.54, 0.72, 5.38, 5.4, mats.bannerGold, false, false, false);
  addBox(raw, -0.1, -0.06, 1.65, 1.85, 5.39, 5.42, mats.bannerGold, false, false, false);
  addBox(raw, 0.06, 0.1, 1.65, 1.85, 5.39, 5.42, mats.bannerGold, false, false, false);

  // Glazed sidelights (x: ±0.72..±1.06, y: 0.62..3.04) with reflective glass & white horizontal muntins
  for (const side of [-1, 1]) {
    const sx0 = side > 0 ? 0.72 : -1.06;
    const sx1 = side > 0 ? 1.06 : -0.72;
    addBox(raw, sx0, sx1, 0.62, 3.04, 5.315, 5.34, mats.glass, false, false, false);
    for (const my of [1.22, 1.82, 2.42]) {
      addBox(raw, sx0, sx1, my - 0.02, my + 0.02, 5.34, 5.37, mats.limestone, false, false, false);
    }
  }

  // Semicircular Georgian Fanlight (center (0, 3.22), R = 1.06m) with radiating muntin spokes & keystone
  const fanGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.03, 18, 1, false, 0, Math.PI), mats.glass);
  fanGlass.rotation.z = Math.PI / 2;
  fanGlass.rotation.y = Math.PI / 2;
  fanGlass.position.set(0, 3.22, 5.325);
  raw.add(fanGlass);
  const fanArchSurround = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.075, 8, 22, Math.PI), mats.limestone);
  fanArchSurround.position.set(0, 3.22, 5.36);
  fanArchSurround.userData['outline'] = true;
  raw.add(fanArchSurround);
  const fanInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.022, 6, 16, Math.PI), mats.limestone);
  fanInnerRing.position.set(0, 3.22, 5.355);
  raw.add(fanInnerRing);
  for (const deg of [30, 60, 90, 120, 150]) {
    const rad = (deg * Math.PI) / 180;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.02, 0.025), mats.limestone);
    spoke.position.set(Math.cos(rad) * 0.51, 3.22 + Math.sin(rad) * 0.51, 5.355);
    spoke.rotation.z = rad - Math.PI / 2;
    raw.add(spoke);
  }
  addBox(raw, -0.1, 0.1, 4.2, 4.44, 5.34, 5.44, mats.limestone);

  // 4. 5 Missing Windows Behind the Portico (z = +5.30)
  for (const wx of [-2.4, 2.4]) {
    addGeorgianWindow(raw, wx, 2.25, 5.3, 1.05, 2.0, '+Z', 'flat', mats);
    addGeorgianWindow(raw, wx, 5.9, 5.3, 1.05, 1.85, '+Z', 'flat', mats);
  }
  addGeorgianWindow(raw, 0.0, 5.9, 5.3, 1.35, 1.95, '+Z', 'flat', mats);
  // Bracketed cornice header over center upper window
  addBox(raw, -0.82, 0.82, 6.94, 7.06, 5.3, 5.46, mats.limestone);
  addBox(raw, -0.74, -0.62, 6.82, 6.94, 5.3, 5.42, mats.limestone);
  addBox(raw, 0.62, 0.74, 6.82, 6.94, 5.3, 5.42, mats.limestone);

  // 5. 4 Front Ionic Columns on plinth island (y = 0.58..7.55m) + 2 Side-Return Columns on pedestals
  for (const cx of [-3.45, -1.15, 1.15, 3.45]) {
    addClassicalColumn(raw, cx, 9.5, 0.58, 7.55, 0.25, mats);
  }
  for (const cx of [-3.45, 3.45]) {
    addBox(raw, cx - 0.41, cx + 0.41, 0.0, 1.05, 6.34, 7.16, mats.limestone);
    addClassicalColumn(raw, cx, 6.75, 1.05, 7.55, 0.25, mats);
  }

  // 6. Stepped 3-Tier Entablature (y = 7.55..8.22m), White Limestone Pediment Tympanum & Slate Gable Behind
  addBox(raw, -4.02, 4.02, 7.55, 7.75, 5.0, 9.88, mats.limestone); // lower architrave
  addBox(raw, -4.0, 4.0, 7.75, 8.04, 5.0, 9.86, mats.limestone); // smooth frieze
  addBox(raw, -4.16, 4.16, 8.04, 8.22, 5.0, 10.02, mats.limestone); // projecting cornice cap
  for (let dx = -3.85; dx <= 3.85; dx += 0.35) {
    addBox(raw, dx - 0.07, dx + 0.07, 7.98, 8.05, 9.86, 9.96, mats.limestone, false, false, false);
  }

  const northCord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), mats.wroughtIron);
  northCord.position.set(0, 7.19, 7.65);
  raw.add(northCord);
  const northLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mats.lampGlow);
  northLantern.position.set(0, 6.78, 7.65);
  raw.add(northLantern);
  const northLanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 8), mats.wroughtIron);
  northLanternCap.position.set(0, 6.95, 7.65);
  raw.add(northLanternCap);

  // Dark slate pitched roof slopes strictly BEHIND the white front gable (z: +5.30..+9.84)
  const roofGableShape = new THREE.Shape();
  roofGableShape.moveTo(-3.92, 0);
  roofGableShape.lineTo(3.92, 0);
  roofGableShape.lineTo(0, 1.78);
  roofGableShape.closePath();
  const gableRoof = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roofGableShape, { depth: 4.54, bevelEnabled: false }),
    mats.slateRoof,
  );
  gableRoof.position.set(0, 8.22, 5.3);
  gableRoof.castShadow = true;
  gableRoof.receiveShadow = true;
  gableRoof.userData['outline'] = true;
  raw.add(gableRoof);
  // White limestone eave trim along left & right edges (x = ±3.90) connecting back to main balustrade
  addBox(raw, -4.02, -3.84, 8.2, 8.34, 5.3, 9.85, mats.limestone);
  addBox(raw, 3.84, 4.02, 8.2, 8.34, 5.3, 9.85, mats.limestone);

  // White Limestone Pediment Tympanum (z = +9.85..+10.05, base y = 8.20, apex (0, 10.05))
  const frontGableShape = new THREE.Shape();
  frontGableShape.moveTo(-4.12, 0);
  frontGableShape.lineTo(4.12, 0);
  frontGableShape.lineTo(0, 1.85);
  frontGableShape.closePath();
  const pedCap = new THREE.Mesh(
    new THREE.ExtrudeGeometry(frontGableShape, { depth: 0.2, bevelEnabled: false }),
    mats.limestone,
  );
  pedCap.position.set(0, 8.2, 9.85);
  pedCap.castShadow = true;
  pedCap.receiveShadow = true;
  pedCap.userData['outline'] = true;
  raw.add(pedCap);

  // Slightly recessed inner triangular tympanum panel (#ece6da)
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-3.38, 0.14);
  tympShape.lineTo(3.38, 0.14);
  tympShape.lineTo(0, 1.52);
  tympShape.closePath();
  const tympMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(tympShape, { depth: 0.08, bevelEnabled: false }), mats.tympanum);
  tympMesh.position.set(0, 8.2, 10.02);
  tympMesh.userData['outline'] = true;
  raw.add(tympMesh);

  // Front Wing Symmetrical Georgian Windows (alternating triangular & segmental pediments on ground floor)
  for (const [wx, style] of [
    [-7.8, 'triangle'],
    [-6.4, 'segmental'],
    [-5.0, 'triangle'],
    [5.0, 'triangle'],
    [6.4, 'segmental'],
    [7.8, 'triangle'],
  ] as [number, 'flat' | 'triangle' | 'segmental'][]) {
    addGeorgianWindow(raw, wx, 2.75, 5.3, 1.05, 1.85, '+Z', style, mats);
    addGeorgianWindow(raw, wx, 6.35, 5.3, 1.05, 1.55, '+Z', 'flat', mats);
  }

  // =========================================================================
  // C. REAR ELEVATION (-Z = -5.3, CURVED SOUTH PORTICO, TRUMAN BALCONY & STAIRS)
  // =========================================================================
  // 1. White Rusticated Alabaster Ground Base (y = 0..2.10m, rBase = 4.35m)
  const rBase = 4.35;
  const southBase = new THREE.Mesh(
    new THREE.CylinderGeometry(rBase, rBase + 0.03, 2.02, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  southBase.position.set(0, 1.01, -5.3);
  southBase.castShadow = true;
  southBase.receiveShadow = true;
  southBase.userData['outline'] = true;
  raw.add(southBase);

  // Subtle horizontal recessed stone courses (0.32m height) & water-table cap molding (y = 2.02..2.12m)
  for (const cy of [0.34, 0.68, 1.02, 1.36, 1.7]) {
    const courseRing = new THREE.Mesh(new THREE.TorusGeometry(rBase + 0.01, 0.022, 4, 32, Math.PI), mats.tympanum);
    courseRing.rotation.x = -Math.PI / 2;
    courseRing.position.set(0, cy, -5.3);
    raw.add(courseRing);
  }
  const southDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(4.48, 4.48, 0.1, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.curbCream,
  );
  southDeck.position.set(0, 2.07, -5.3);
  southDeck.receiveShadow = true;
  southDeck.userData['outline'] = true;
  raw.add(southDeck);

  // 2. Three Arched Ground-Floor Openings (-26, 0, +26 deg) + 2 Classical Wall Sconces (±13 deg)
  const southPoint = (deg: number, r: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: Math.sin(rad) * r,
      z: -5.3 - Math.cos(rad) * r,
      rotY: Math.PI - rad,
      rad,
    };
  };

  for (const deg of [-26, 0, 26]) {
    const pt = southPoint(deg, rBase + 0.02);
    const isCenter = deg === 0;
    const h = isCenter ? 1.88 : 1.82;
    const hw = isCenter ? 0.52 : 0.46;
    const dg = new THREE.Group();
    dg.position.set(pt.x, 0.02, pt.z);
    dg.rotation.y = pt.rotY;

    addBox(dg, -hw, hw, 0.0, h - 0.36, 0.015, 0.04, mats.glass, false, false, false);
    addBox(dg, -hw - 0.08, -hw, 0.0, h - 0.36, 0.0, 0.085, mats.limestone, false, false, true);
    addBox(dg, hw, hw + 0.08, 0.0, h - 0.36, 0.0, 0.085, mats.limestone, false, false, true);
    addBox(dg, -0.025, 0.025, 0.0, h - 0.36, 0.02, 0.065, mats.wroughtIron, false, false, false);
    addBox(dg, -hw, hw, 0.55, 0.59, 0.02, 0.06, mats.limestone, false, false, false);
    addBox(dg, -hw, hw, 1.05, 1.09, 0.02, 0.06, mats.limestone, false, false, false);

    const archY = h - 0.36;
    const dArch = new THREE.Mesh(new THREE.CylinderGeometry(hw, hw, 0.035, 14, 1, false, 0, Math.PI), mats.glass);
    dArch.rotation.z = Math.PI / 2;
    dArch.rotation.y = Math.PI / 2;
    dArch.position.set(0, archY, 0.025);
    dg.add(dArch);
    const dArchRing = new THREE.Mesh(new THREE.TorusGeometry(hw + 0.045, 0.055, 6, 16, Math.PI), mats.limestone);
    dArchRing.position.set(0, archY, 0.05);
    dArchRing.userData['outline'] = true;
    dg.add(dArchRing);
    addBox(dg, -0.08, 0.08, archY + hw - 0.02, archY + hw + 0.14, 0.02, 0.12, mats.limestone);
    for (const sDeg of [45, 90, 135]) {
      const sRad = (sDeg * Math.PI) / 180;
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, hw * 0.95, 0.02), mats.limestone);
      sp.position.set(Math.cos(sRad) * hw * 0.48, archY + Math.sin(sRad) * hw * 0.48, 0.045);
      sp.rotation.z = sRad - Math.PI / 2;
      dg.add(sp);
    }
    raw.add(dg);
  }

  for (const deg of [-13, 13]) {
    const pt = southPoint(deg, rBase + 0.14);
    const bPt = southPoint(deg, rBase + 0.06);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.2), mats.wroughtIron);
    bracket.position.set(bPt.x, 1.48, bPt.z);
    bracket.rotation.y = -bPt.rad;
    raw.add(bracket);
    const sconceGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.lampGlow);
    sconceGlobe.position.set(pt.x, 1.56, pt.z);
    raw.add(sconceGlobe);
    const sconceCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.11, 7), mats.wroughtIron);
    sconceCap.position.set(pt.x, 1.69, pt.z);
    raw.add(sconceCap);
  }

  // 3. Curved Bay Walls Behind Portico (rWall = 2.45m, Blue Room & Yellow Oval Room at -36, 0, +36 deg)
  const rBay = 2.45;
  const curvedBay = new THREE.Mesh(
    new THREE.CylinderGeometry(rBay, rBay, 6.03, 24, 1, false, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  curvedBay.position.set(0, 5.135, -5.3);
  curvedBay.castShadow = true;
  curvedBay.receiveShadow = true;
  curvedBay.userData['outline'] = true;
  raw.add(curvedBay);

  for (const deg of [-36, 0, 36]) {
    const pt = southPoint(deg, rBay);
    for (const [cy, h] of [
      [3.5, 2.25],
      [6.6, 1.95],
    ] as [number, number][]) {
      const wg = new THREE.Group();
      wg.position.set(pt.x, cy, pt.z);
      wg.rotation.y = pt.rotY;
      addBox(wg, -0.44, 0.44, -h * 0.45, h * 0.45, 0.015, 0.032, mats.glass, false, false, false);
      addBox(wg, -0.5, -0.42, -h * 0.48, h * 0.48, 0, 0.085, mats.limestone, false, false, true);
      addBox(wg, 0.42, 0.5, -h * 0.48, h * 0.48, 0, 0.085, mats.limestone, false, false, true);
      addBox(wg, -0.54, 0.54, h * 0.45, h * 0.54, 0, 0.12, mats.limestone, false, true, true);
      addBox(wg, -0.54, 0.54, -h * 0.52, -h * 0.45, 0, 0.12, mats.limestone, false, true, true);
      addBox(wg, -0.02, 0.02, -h * 0.45, h * 0.45, 0.02, 0.06, mats.limestone, false, false, false);
      addBox(wg, -0.44, 0.44, 0.0, 0.04, 0.02, 0.06, mats.limestone, false, false, false);
      raw.add(wg);
    }
  }

  const pLanternCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), mats.wroughtIron);
  pLanternCord.position.set(0, 4.9, -6.4);
  raw.add(pLanternCord);
  const pLantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mats.lampGlow);
  pLantern.position.set(0, 4.68, -6.4);
  raw.add(pLantern);

  // 4. 6 Full-Height 16-Flute Ionic Columns at rCol = 4.02m + 2 Engaged Pilasters
  const rCol = 4.02;
  for (const deg of [-75, -45, -15, 15, 45, 75]) {
    const pt = southPoint(deg, rCol);
    addClassicalColumn(raw, pt.x, pt.z, 2.12, 8.15, 0.23, mats, -pt.rad, true);
  }
  for (const side of [-1, 1]) {
    addClassicalColumn(raw, side * rCol, -5.3, 2.12, 8.15, 0.23, mats, 0, true);
  }

  // 5. Anchored First-Floor Wrought-Iron Balustrade (exact column-to-column angles, zero floating gaps)
  const bayAngles: [number, number][] = [
    [-75, -45],
    [-45, -15],
    [-15, 15],
    [15, 45],
    [45, 75],
  ];
  const picketGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.78, 6);
  for (const [aStart, aEnd] of bayAngles) {
    const span = ((aEnd - aStart) * Math.PI) / 180;
    const yRot = ((90 - aEnd) * Math.PI) / 180;

    const topGeo = new THREE.TorusGeometry(rCol, 0.032, 6, 14, span);
    topGeo.rotateX(-Math.PI / 2);
    const topR = new THREE.Mesh(topGeo, mats.wroughtIron);
    topR.rotation.y = yRot;
    topR.position.set(0, 3.0, -5.3);
    raw.add(topR);

    const botGeo = new THREE.TorusGeometry(rCol, 0.028, 6, 14, span);
    botGeo.rotateX(-Math.PI / 2);
    const botR = new THREE.Mesh(botGeo, mats.wroughtIron);
    botR.rotation.y = yRot;
    botR.position.set(0, 2.22, -5.3);
    raw.add(botR);

    for (let d = aStart + 3; d <= aEnd - 3; d += 3) {
      const pt = southPoint(d, rCol);
      const pk = new THREE.Mesh(picketGeo, mats.wroughtIron);
      pk.position.set(pt.x, 2.61, pt.z);
      raw.add(pk);
    }
  }

  // Symmetrical Planter Troughs at -30, 0, +30 deg (r = rCol - 0.30m)
  for (const deg of [-30, 0, 30]) {
    const pt = southPoint(deg, rCol - 0.3);
    const pg = new THREE.Group();
    pg.position.set(pt.x, 2.12, pt.z);
    pg.rotation.y = -pt.rad;
    addBox(pg, -0.68, 0.68, 0.0, 0.38, -0.18, 0.18, mats.limestone);
    addBox(pg, -0.62, 0.62, 0.34, 0.4, -0.13, 0.13, mats.walnut, false, true, false);
    for (let k = -2; k <= 2; k++) {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), k % 2 === 0 ? mats.boxwoodDark : mats.boxwoodMid);
      bush.position.set(k * 0.24, 0.45, 0);
      pg.add(bush);
    }
    raw.add(pg);
  }

  // 6. Truman Balcony (y = 5.12..5.35m, Terracotta Deck + Flush-Anchored Balustrade + ±24 deg Urns)
  const trumanSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(4.28, 4.18, 0.16, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  trumanSlab.position.set(0, 5.2, -5.3);
  trumanSlab.castShadow = true;
  trumanSlab.receiveShadow = true;
  trumanSlab.userData['outline'] = true;
  raw.add(trumanSlab);

  const trumanDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(4.1, 4.1, 0.03, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.terracottaDeck,
  );
  trumanDeck.position.set(0, 5.295, -5.3);
  trumanDeck.receiveShadow = true;
  raw.add(trumanDeck);

  // Truman Balcony Balustrade locked seamlessly across -75..+75 deg into every column shaft
  const balSpan = (150 * Math.PI) / 180;
  const balYRot = (15 * Math.PI) / 180;
  const balPlinthGeo = new THREE.TorusGeometry(rCol, 0.06, 8, 36, balSpan);
  balPlinthGeo.rotateX(-Math.PI / 2);
  const balPlinth = new THREE.Mesh(balPlinthGeo, mats.limestone);
  balPlinth.rotation.y = balYRot;
  balPlinth.position.set(0, 5.33, -5.3);
  raw.add(balPlinth);

  const balTopGeo = new THREE.TorusGeometry(rCol, 0.075, 8, 36, balSpan);
  balTopGeo.rotateX(-Math.PI / 2);
  const balTopRail = new THREE.Mesh(balTopGeo, mats.limestone);
  balTopRail.rotation.y = balYRot;
  balTopRail.position.set(0, 6.16, -5.3);
  balTopRail.userData['outline'] = true;
  raw.add(balTopRail);

  const tBalGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.78, 6);
  for (let d = -72; d <= 72; d += 4) {
    const pt = southPoint(d, rCol);
    const bal = new THREE.Mesh(tBalGeo, mats.limestone);
    bal.position.set(pt.x, 5.74, pt.z);
    raw.add(bal);
  }

  for (const deg of [-24, 24]) {
    const pt = southPoint(deg, rCol - 0.55);
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.34, 10), mats.limestone);
    urn.position.set(pt.x, 5.47, pt.z);
    urn.userData['outline'] = true;
    raw.add(urn);
    const topiary = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), mats.boxwoodDark);
    topiary.position.set(pt.x, 5.76, pt.z);
    raw.add(topiary);
  }

  // 7. Twin Smooth Sweeping Curved Staircases (88 deg -> 46 deg)
  addCurvedSweepStaircase(raw, -1, -5.3, mats);
  addCurvedSweepStaircase(raw, 1, -5.3, mats);

  // Rear Wing Symmetrical Georgian Windows strictly clear of stairs (|x| >= 6.30m: ±6.85, ±8.20)
  for (const [wx, style] of [
    [-8.2, 'triangle'],
    [-6.85, 'flat'],
    [6.85, 'flat'],
    [8.2, 'triangle'],
  ] as [number, 'flat' | 'triangle'][]) {
    addGeorgianWindow(raw, wx, 2.75, -5.3, 1.05, 1.85, '-Z', style, mats);
    addGeorgianWindow(raw, wx, 6.35, -5.3, 1.05, 1.55, '-Z', 'flat', mats);
  }

  // =========================================================================
  // D. LEFT (-X = -9.0) & RIGHT (+X = +9.0) SYMMETRICAL SIDE ELEVATIONS
  // =========================================================================
  for (const side of [-1, 1]) {
    const wallX = side * 9.0;
    const facing = side > 0 ? '+X' : '-X';

    // Upper-story center focal point: Grand Arched Palladian Window (z = 0, y = 6.25m)
    const pal = new THREE.Group();
    pal.position.set(wallX, 6.25, 0);
    pal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    // Central tall arched glass pane (1.35m W x 1.95m H)
    addBox(pal, -0.62, 0.62, -0.92, 0.55, 0.015, 0.035, mats.glass, false, false, false);
    const pArch = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.035, 16, 1, false, 0, Math.PI), mats.glass);
    pArch.rotation.z = Math.PI / 2;
    pArch.rotation.y = Math.PI / 2;
    pArch.position.set(0, 0.55, 0.025);
    pal.add(pArch);
    // Projecting curved limestone architrave molding
    const pArchRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 8, 18, Math.PI), mats.limestone);
    pArchRing.position.set(0, 0.55, 0.06);
    pArchRing.userData['outline'] = true;
    pal.add(pArchRing);
    // Flanking narrow rectangular sidelights (0.48m W x 1.35m H) + slender Ionic pilasters + stone sill
    for (const sx of [-1.04, 1.04]) {
      addBox(pal, sx - 0.22, sx + 0.22, -0.66, 0.55, 0.015, 0.035, mats.glass, false, false, false);
      addBox(pal, sx - 0.26, sx + 0.26, 0.52, 0.62, 0, 0.09, mats.limestone, false, false, true);
    }
    for (const px of [-1.34, -0.72, 0.72, 1.34]) {
      addBox(pal, px - 0.06, px + 0.06, -0.92, 0.62, 0, 0.09, mats.limestone, false, false, true);
    }
    addBox(pal, -1.42, 1.42, -1.0, -0.9, 0, 0.13, mats.rusticated, false, true, true);
    raw.add(pal);

    // Lower-story Colonnade Connection Portal (z = +0.2, y = 1.05..3.35m)
    const portal = new THREE.Group();
    portal.position.set(wallX, 2.2, 0.2);
    portal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    addBox(portal, -0.88, -0.72, -1.15, 1.15, 0, 0.12, mats.limestone);
    addBox(portal, 0.72, 0.88, -1.15, 1.15, 0, 0.12, mats.limestone);
    addBox(portal, -0.95, 0.95, 1.15, 1.35, 0, 0.14, mats.limestone);
    addBox(portal, -0.7, 0.7, -1.15, 1.05, 0.015, 0.06, mats.walnut, false, false, true);
    addBox(portal, -0.025, 0.025, -1.15, 1.05, 0.04, 0.08, mats.limestone, false, false, false);
    raw.add(portal);

    for (let s = 0; s < 5; s++) {
      const sx0 = wallX + side * (s * 0.3);
      const sx1 = wallX + side * ((s + 1) * 0.3);
      addBox(raw, Math.min(sx0, sx1), Math.max(sx0, sx1), 0, 1.05 - s * 0.2, -0.8, 1.2, mats.travertine);
    }

    // Flanking Symmetrical Georgian Windows (z = -3.8, -2.5, +2.5, +3.8)
    for (const wz of [-3.8, -2.5, 2.5, 3.8]) {
      addGeorgianWindow(raw, wz, 2.75, wallX, 0.95, 1.75, facing, 'flat', mats);
      addGeorgianWindow(raw, wz, 6.35, wallX, 0.95, 1.5, facing, 'flat', mats);
    }
  }

  // =========================================================================
  // E. ROOFTOP (+Y, BALUSTRADE, TERRACOTTA DECK, SLATE HIP ROOF & SOLARIUM)
  // =========================================================================
  // Continuous rectangular balustrade (y = 8.50..9.35m) with corner piers + finials
  addBalustradeRun(raw, -9.0, -5.3, 9.0, -5.3, 8.5, mats);
  addBalustradeRun(raw, -9.0, 5.3, 9.0, 5.3, 8.5, mats);
  addBalustradeRun(raw, -9.0, -5.3, -9.0, 5.3, 8.5, mats);
  addBalustradeRun(raw, 9.0, -5.3, 9.0, 5.3, 8.5, mats);
  for (const [px, pz] of [[-9.0, -5.3], [9.0, -5.3], [-9.0, 5.3], [9.0, 5.3]] as [number, number][]) {
    addBox(raw, px - 0.22, px + 0.22, 8.5, 9.48, pz - 0.22, pz + 0.22, mats.limestone);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mats.limestone);
    fin.position.set(px, 9.58, pz);
    raw.add(fin);
  }

  // Signature Terracotta-Red Rooftop Promenade Deck (y = 8.52m)
  addBox(raw, -8.85, 8.85, 8.48, 8.53, -5.15, 5.15, mats.terracottaDeck, false, true, false);

  // Exact 8-Vertex Flat-Topped Slate-Grey Hipped Roof (y = 8.52..10.55m)
  raw.add(createFlatToppedHipRoofMesh(mats.slateRoof));

  // Central matte-grey equipment ridge strip (y = 10.56..10.85m)
  addBox(raw, -4.6, 4.6, 10.55, 10.85, -1.1, 1.1, mats.slateRoof);

  // Four paired white limestone chimney stacks (x = ±5.2, z = ±2.5)
  for (const [cx, cz] of [[-5.2, -2.5], [5.2, -2.5], [-5.2, 2.5], [5.2, 2.5]] as [number, number][]) {
    addBox(raw, cx - 0.36, cx + 0.36, 8.8, 10.95, cz - 0.36, cz + 0.36, mats.limestone);
    addBox(raw, cx - 0.44, cx + 0.44, 10.95, 11.1, cz - 0.44, cz + 0.44, mats.limestone);
    addBox(raw, cx - 0.32, cx + 0.32, 11.1, 11.24, cz - 0.32, cz + 0.32, mats.wroughtIron);
  }

  // South Portico Upper 3-Tier Curved Entablature (r = 4.35m, y = 8.15..8.52m), Terracotta Promenade & Balustrade
  const topArch = new THREE.Mesh(
    new THREE.CylinderGeometry(4.25, 4.25, 0.14, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  topArch.position.set(0, 8.22, -5.3);
  topArch.userData['outline'] = true;
  raw.add(topArch);
  const topFrieze = new THREE.Mesh(
    new THREE.CylinderGeometry(4.28, 4.28, 0.14, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  topFrieze.position.set(0, 8.36, -5.3);
  raw.add(topFrieze);
  const topCornice = new THREE.Mesh(
    new THREE.CylinderGeometry(4.42, 4.34, 0.12, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  topCornice.position.set(0, 8.48, -5.3);
  topCornice.castShadow = true;
  topCornice.receiveShadow = true;
  topCornice.userData['outline'] = true;
  raw.add(topCornice);

  const roofTerracotta = new THREE.Mesh(
    new THREE.CylinderGeometry(4.02, 4.02, 0.04, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.terracottaDeck,
  );
  roofTerracotta.position.set(0, 8.56, -5.3);
  roofTerracotta.receiveShadow = true;
  raw.add(roofTerracotta);

  const upperBalPlinth = new THREE.Mesh(new THREE.TorusGeometry(4.18, 0.07, 8, 32, Math.PI), mats.limestone);
  upperBalPlinth.rotation.x = -Math.PI / 2;
  upperBalPlinth.position.set(0, 8.58, -5.3);
  raw.add(upperBalPlinth);
  const upperBalCap = new THREE.Mesh(new THREE.TorusGeometry(4.18, 0.09, 8, 32, Math.PI), mats.limestone);
  upperBalCap.rotation.x = -Math.PI / 2;
  upperBalCap.position.set(0, 9.32, -5.3);
  upperBalCap.userData['outline'] = true;
  raw.add(upperBalCap);
  const uBalGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.68, 6);
  for (let i = 1; i <= 31; i++) {
    const ang = Math.PI + (i / 32) * Math.PI;
    const ub = new THREE.Mesh(uBalGeo, mats.limestone);
    ub.position.set(Math.cos(ang) * 4.18, 8.95, -5.3 + Math.sin(ang) * 4.18);
    raw.add(ub);
  }

  // Multi-Pane Georgian Windows on the Octagonal Solarium (x = 0, z = -5.5, y = 8.52..11.15m)
  const solZ = -5.5;
  const solBase = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.42, 8), mats.limestone);
  solBase.rotation.y = Math.PI / 8;
  solBase.position.set(0, 8.75, solZ);
  solBase.castShadow = true;
  solBase.receiveShadow = true;
  solBase.userData['outline'] = true;
  raw.add(solBase);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.38, 0.18), mats.limestone);
    mullion.position.set(Math.cos(ang) * 2.06, 9.65, solZ + Math.sin(ang) * 2.06);
    mullion.rotation.y = -ang;
    mullion.userData['outline'] = true;
    raw.add(mullion);

    // Outward-layered 3-bay Georgian window panel on each octagonal facet
    const faceAng = ang + Math.PI / 8;
    const fg = new THREE.Group();
    fg.position.set(Math.cos(faceAng) * 1.92, 9.65, solZ + Math.sin(faceAng) * 1.92);
    fg.rotation.y = Math.PI / 2 - faceAng;
    addBox(fg, -0.74, 0.74, -0.6, 0.6, 0.0, 0.03, mats.glass, false, false, false);
    // 3-bay vertical & horizontal Georgian mullions (+0.03m outward from glass)
    for (const mx of [-0.26, 0.26]) {
      addBox(fg, mx - 0.025, mx + 0.025, -0.6, 0.6, 0.025, 0.06, mats.limestone, false, false, false);
    }
    addBox(fg, -0.74, 0.74, 0.06, 0.1, 0.025, 0.06, mats.limestone, false, false, false);
    addBox(fg, -0.76, 0.76, -0.64, -0.58, 0.02, 0.07, mats.limestone, false, false, true);
    raw.add(fg);
  }

  const solEnt = new THREE.Mesh(new THREE.CylinderGeometry(2.24, 2.18, 0.18, 8), mats.limestone);
  solEnt.rotation.y = Math.PI / 8;
  solEnt.position.set(0, 10.42, solZ);
  solEnt.userData['outline'] = true;
  raw.add(solEnt);

  const solRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 2.28, 0.62, 8), mats.slateRoof);
  solRoof.rotation.y = Math.PI / 8;
  solRoof.position.set(0, 10.82, solZ);
  solRoof.castShadow = true;
  solRoof.receiveShadow = true;
  solRoof.userData['outline'] = true;
  raw.add(solRoof);

  // Central White Rooftop Flagpole (y = 10.85..15.2m)
  addCivicFlagpole(raw, 0, 10.85, 0, 4.35, mats);
}
