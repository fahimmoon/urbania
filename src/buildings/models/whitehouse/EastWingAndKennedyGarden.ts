import * as THREE from 'three';
import {
  addBox,
  addClassicalColumn,
  addGeorgianWindow,
  addHeritageLamp,
  addStoneBench,
  type WhiteHouseMaterialSet,
} from './WhiteHouseMaterials';

function createEastWingHipRoof(mat: THREE.Material): THREE.Mesh {
  const A: [number, number, number] = [-29.1, 5.68, -6.1];
  const B: [number, number, number] = [-21.5, 5.68, -6.1];
  const C: [number, number, number] = [-21.5, 5.68, 3.3];
  const D: [number, number, number] = [-29.1, 5.68, 3.3];

  const E: [number, number, number] = [-28.0, 6.62, -5.0];
  const F: [number, number, number] = [-22.6, 6.62, -5.0];
  const G: [number, number, number] = [-22.6, 6.62, 2.2];
  const H: [number, number, number] = [-28.0, 6.62, 2.2];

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

  pushQuad(D, C, G, H);
  pushQuad(B, A, E, F);
  pushQuad(A, D, H, E);
  pushQuad(C, B, F, G);
  pushQuad(H, G, F, E);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData['outline'] = true;
  return mesh;
}

function addArchedNorthWindow(
  group: THREE.Group,
  cx: number,
  cy: number,
  wallFaceZ: number,
  mats: WhiteHouseMaterialSet,
): void {
  const wg = new THREE.Group();
  wg.position.set(cx, cy, wallFaceZ);
  addBox(wg, -0.36, 0.36, -0.58, 0.38, 0.015, 0.032, mats.glass, false, false, false);
  addBox(wg, -0.42, 0.42, -0.62, -0.54, 0, 0.12, mats.limestone, false, true, true);
  addBox(wg, -0.42, -0.35, -0.58, 0.38, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, 0.35, 0.42, -0.58, 0.38, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, -0.02, 0.02, -0.58, 0.38, 0.02, 0.065, mats.limestone, false, false, false);
  addBox(wg, -0.36, 0.36, -0.1, -0.06, 0.02, 0.065, mats.limestone, false, false, false);

  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.03, 12, 1, false, 0, Math.PI), mats.glass);
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.38, 0.025);
  wg.add(arch);

  const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 6, 14, Math.PI), mats.limestone);
  archRing.position.set(0, 0.38, 0.05);
  archRing.userData['outline'] = true;
  wg.add(archRing);
  addBox(wg, -0.06, 0.06, 0.72, 0.86, 0.02, 0.11, mats.limestone);

  group.add(wg);
}

function addFloweringGardenTree(
  group: THREE.Group,
  x: number,
  z: number,
  mats: WhiteHouseMaterialSet,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.55, 7), mats.walnut);
  trunk.position.set(x, 0.775, z);
  trunk.userData['outline'] = true;
  group.add(trunk);

  for (const [ox, oy, oz, r, mat] of [
    [0, 1.9, 0, 0.72, mats.boxwoodMid],
    [0.32, 1.72, 0.22, 0.48, mats.blushPink],
    [-0.28, 1.78, -0.2, 0.46, mats.limestone],
  ] as [number, number, number, number, THREE.Material][]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    c.position.set(x + ox, oy, z + oz);
    c.castShadow = true;
    c.receiveShadow = true;
    group.add(c);
  }
}

/**
 * Builds Part 3: Symmetrical East Wing (x: -29.8..-20.8), Visitors' Portico,
 * East Colonnade South Gallery (x: -20.8..-9.0), Garden Vestibule Portal,
 * and Jacqueline Kennedy Garden (x: -19.6..-10.0).
 */
export function buildEastWingAndKennedyGarden(raw: THREE.Group, mats: WhiteHouseMaterialSet): void {
  // =========================================================================
  // 1. EAST COLONNADE & SOUTH GALLERY (x: -20.8..-9.0, z: -1.6..+2.0, H=3.65m)
  // =========================================================================
  // Unified white alabaster limestone base + water-table ledge (split cleanly around East Colonnade doorway at x = -10.55 ± 1.05)
  const doorCenterX = -10.55;
  addBox(raw, -20.8, doorCenterX - 1.05, 0.0, 0.72, 1.98, 2.04, mats.limestone);
  addBox(raw, doorCenterX + 1.05, -9.0, 0.0, 0.72, 1.98, 2.04, mats.limestone);
  addBox(raw, -20.8, doorCenterX - 1.05, 0.7, 0.82, 1.98, 2.08, mats.limestone);
  addBox(raw, doorCenterX + 1.05, -9.0, 0.7, 0.82, 1.98, 2.08, mats.limestone);
  addBox(raw, -20.8, -9.0, 0.0, 0.72, -1.64, -1.58, mats.limestone);
  addBox(raw, -20.8, -9.0, 0.7, 0.78, -1.68, -1.58, mats.limestone);
  addBox(raw, -20.8, -9.0, 0.0, 3.45, -1.6, 2.0, mats.limestone);

  // North facade (z = +2.0): ONLY 6 arched windows (explicitly skipping entrance bay) + wall pilasters
  for (const wx of [-19.4, -17.9, -16.4, -14.9, -13.4, -11.9]) {
    addArchedNorthWindow(raw, wx, 1.85, 2.0, mats);
  }
  for (const px of [-20.15, -18.65, -17.15, -15.65, -14.15, -12.65]) {
    addBox(raw, px - 0.11, px + 0.11, 0.82, 3.4, 2.0, 2.05, mats.limestone);
  }

  // Upgraded Neoclassical Georgian East Colonnade Entrance Portal (centered at x = -10.55, z = +2.0)
  {
    // 2-step pale cream-limestone threshold stoop (2.15m W x 0.75m D, y = 0..0.30m)
    addBox(raw, doorCenterX - 1.075, doorCenterX + 1.075, 0.0, 0.15, 2.0, 2.75, mats.curbCream);
    addBox(raw, doorCenterX - 1.02, doorCenterX + 1.02, 0.15, 0.3, 2.0, 2.45, mats.curbCream);
    // Paired fluted white alabaster pilasters (w = 0.20m)
    addBox(raw, doorCenterX - 0.92, doorCenterX - 0.72, 0.3, 3.1, 2.0, 2.12, mats.limestone);
    addBox(raw, doorCenterX + 0.72, doorCenterX + 0.92, 0.3, 3.1, 2.0, 2.12, mats.limestone);
    // Paneled dark mahogany double doors (1.45m W x 2.35m H) + astragal + brass handles & kickplates
    addBox(raw, doorCenterX - 0.725, doorCenterX + 0.725, 0.3, 2.65, 2.0, 2.06, mats.walnut);
    addBox(raw, doorCenterX - 0.025, doorCenterX + 0.025, 0.3, 2.65, 2.05, 2.09, mats.limestone, false, false, false);
    addBox(raw, doorCenterX - 0.68, doorCenterX - 0.06, 0.3, 0.48, 2.06, 2.08, mats.bannerGold, false, false, false);
    addBox(raw, doorCenterX + 0.06, doorCenterX + 0.68, 0.3, 0.48, 2.06, 2.08, mats.bannerGold, false, false, false);
    addBox(raw, doorCenterX - 0.1, doorCenterX - 0.06, 1.35, 1.55, 2.07, 2.1, mats.bannerGold, false, false, false);
    addBox(raw, doorCenterX + 0.06, doorCenterX + 0.1, 1.35, 1.55, 2.07, 2.1, mats.bannerGold, false, false, false);
    // Multi-pane glazed rectangular transom window (h = 0.42m)
    addBox(raw, doorCenterX - 0.72, doorCenterX + 0.72, 2.68, 3.1, 2.015, 2.04, mats.glass, false, false, false);
    addBox(raw, doorCenterX - 0.74, doorCenterX + 0.74, 2.64, 2.68, 2.0, 2.09, mats.limestone);
    addBox(raw, doorCenterX - 0.25, doorCenterX - 0.21, 2.68, 3.1, 2.03, 2.06, mats.limestone, false, false, false);
    addBox(raw, doorCenterX + 0.21, doorCenterX + 0.25, 2.68, 3.1, 2.03, 2.06, mats.limestone, false, false, false);
    // Stepped classical portico canopy (2.25m W x 0.95m D) + scroll corbels + twin carriage wall lanterns
    addBox(raw, doorCenterX - 1.125, doorCenterX + 1.125, 3.1, 3.24, 2.0, 2.9, mats.limestone);
    addBox(raw, doorCenterX - 1.18, doorCenterX + 1.18, 3.24, 3.36, 2.0, 2.95, mats.limestone);
    for (const cx of [doorCenterX - 0.85, doorCenterX + 0.85]) {
      addBox(raw, cx - 0.07, cx + 0.07, 2.75, 3.1, 2.0, 2.45, mats.limestone);
    }
    for (const lx of [doorCenterX - 1.12, doorCenterX + 1.12]) {
      addBox(raw, lx - 0.03, lx + 0.03, 1.85, 1.91, 2.0, 2.16, mats.wroughtIron);
      const lg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), mats.lampGlow);
      lg.position.set(lx, 1.95, 2.14);
      raw.add(lg);
    }
    // Twin classical white limestone urn planters flanking the 2-step stoop
    for (const ux of [doorCenterX - 1.38, doorCenterX + 1.38]) {
      addBox(raw, ux - 0.16, ux + 0.16, 0.04, 0.28, 2.3, 2.62, mats.limestone);
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.28, 10), mats.limestone);
      urn.position.set(ux, 0.42, 2.46);
      urn.userData['outline'] = true;
      raw.add(urn);
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), mats.boxwoodDark);
      top.position.set(ux, 0.68, 2.46);
      raw.add(top);
    }
  }

  // =========================================================================
  // 1B. CONNECTED EAST COLONNADE COURTYARD WALKWAYS & FORMAL LANDSCAPING
  // =========================================================================
  // Full-length Colonnade North walkway (2.20m W, y = 0.042m) + 0.14m curbing + East Wing North turn into Visitors' Plaza
  addBox(raw, -20.8, -9.0, 0.0, 0.042, 2.0, 4.2, mats.travertine, false, true, true);
  addBox(raw, -20.8, -9.0, 0.042, 0.14, 4.16, 4.3, mats.curbCream);
  addBox(raw, -10.6, -9.0, 0.0, 0.042, 4.2, 8.05, mats.travertine, false, true, false);
  // Turn 90 deg along East Wing North facade cleanly into East Wing Visitors' Plaza (x = -33.4)
  addBox(raw, -33.4, -20.8, 0.0, 0.042, 4.0, 6.2, mats.travertine, false, true, true);
  addBox(raw, -33.4, -20.8, 0.042, 0.14, 6.16, 6.3, mats.curbCream);

  // Low trimmed boxwood hedges (h = 0.48m, w = 0.50m) along courtyard lawn edges
  addBox(raw, -20.4, -11.75, 0.02, 0.48, 4.45, 4.95, mats.boxwoodDark);
  addBox(raw, -29.4, -21.2, 0.02, 0.48, 6.45, 6.95, mats.boxwoodDark);

  // 2 Classic white timber garden benches on flush pale stone pads + 2 courtyard lampposts
  for (const bx of [-14.5, -18.2]) {
    addBox(raw, bx - 0.75, bx + 0.75, 0.0, 0.04, 4.3, 5.3, mats.travertine, false, true, true);
    addStoneBench(raw, bx, 5.05, 0, mats);
  }
  addHeritageLamp(raw, -13.2, 0, 7.2, mats);
  addHeritageLamp(raw, -19.5, 0, 7.2, mats);

  // 2 Framed circular floral planter beds (r = 0.72m) with InstancedMesh blossom clusters
  const blossomMatrices: { mat: THREE.Matrix4; colorIdx: number }[] = [];
  const dummy = new THREE.Object3D();
  for (const [fx, fz] of [[-16.0, 6.6], [-25.2, 8.2]] as [number, number][]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 6, 24), mats.curbCream);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(fx, 0.06, fz);
    ring.userData['outline'] = true;
    raw.add(ring);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.05, 20), mats.walnut);
    soil.position.set(fx, 0.03, fz);
    raw.add(soil);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), mats.boxwoodDark);
      bush.position.set(fx + Math.cos(a) * 0.36, 0.14, fz + Math.sin(a) * 0.36);
      raw.add(bush);
    }
    const centerBush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), mats.boxwoodMid);
    centerBush.position.set(fx, 0.18, fz);
    raw.add(centerBush);
    for (let b = 0; b < 18; b++) {
      const a = (b / 18) * Math.PI * 2;
      const r = 0.14 + (b % 3) * 0.16;
      dummy.position.set(fx + Math.cos(a) * r, 0.25 + (b % 2) * 0.05, fz + Math.sin(a) * r);
      dummy.scale.setScalar(0.85 + (b % 3) * 0.15);
      dummy.updateMatrix();
      blossomMatrices.push({ mat: dummy.matrix.clone(), colorIdx: b % 3 });
    }
  }
  const blossomGeo = new THREE.SphereGeometry(0.07, 6, 5);
  const blossomMats = [mats.crimsonFlower, mats.blushPink, mats.limestone];
  for (let c = 0; c < 3; c++) {
    const list = blossomMatrices.filter((item) => item.colorIdx === c);
    if (list.length === 0) continue;
    const inst = new THREE.InstancedMesh(blossomGeo, blossomMats[c]!, list.length);
    for (let i = 0; i < list.length; i++) {
      inst.setMatrixAt(i, list[i]!.mat);
    }
    inst.instanceMatrix.needsUpdate = true;
    raw.add(inst);
  }

  // South facade (z = -1.6): 6 tall South Gallery glass windows + white stone pilasters between bays
  for (const px of [-19.0, -17.4, -15.8, -14.2, -12.6, -11.0, -9.4]) {
    addBox(raw, px - 0.1, px + 0.1, 0.78, 3.4, -1.68, -1.58, mats.limestone);
  }
  for (const wx of [-18.2, -16.6, -15.0, -13.4, -11.8, -10.2]) {
    addBox(raw, wx - 0.56, wx + 0.56, 0.78, 3.05, -1.635, -1.58, mats.glass, false, false, false);
    addBox(raw, wx - 0.64, wx - 0.56, 0.78, 3.1, -1.68, -1.58, mats.limestone);
    addBox(raw, wx + 0.56, wx + 0.64, 0.78, 3.1, -1.68, -1.58, mats.limestone);
    addBox(raw, wx - 0.66, wx + 0.66, 3.05, 3.18, -1.69, -1.56, mats.limestone);
    addBox(raw, wx - 0.025, wx + 0.025, 0.78, 3.05, -1.65, -1.57, mats.limestone, false, false, false);
    addBox(raw, wx - 0.56, wx + 0.56, 1.54, 1.58, -1.65, -1.57, mats.limestone, false, false, false);
    addBox(raw, wx - 0.56, wx + 0.56, 2.3, 2.34, -1.65, -1.57, mats.limestone, false, false, false);
  }

  // Stepped roofline cornice + terracotta roof deck (y = 3.48m) + parapet
  addBox(raw, -20.8, -9.0, 3.38, 3.52, -1.68, 2.04, mats.limestone);
  addBox(raw, -20.65, -9.15, 3.48, 3.54, -1.45, 1.85, mats.terracottaDeck, false, true, false);
  addBox(raw, -20.8, -9.0, 3.52, 3.8, -1.6, -1.45, mats.limestone);
  addBox(raw, -20.8, -9.0, 3.52, 3.8, 1.85, 2.0, mats.limestone);

  // L-return wing (x: -20.8..-18.8, z: -4.2..-1.6) + Upgraded Garden Vestibule French Doorway (z = -2.9)
  addBox(raw, -20.8, -18.8, 0.0, 3.46, -4.2, -1.6, mats.limestone);
  addBox(raw, -20.65, -18.95, 3.46, 3.54, -4.05, -1.6, mats.terracottaDeck, false, true, false);
  addBox(raw, -18.95, -18.8, 3.5, 3.8, -4.2, -1.6, mats.limestone);
  addBox(raw, -20.8, -18.8, 3.5, 3.8, -4.2, -4.05, mats.limestone);
  {
    const vz = -2.9;
    // 2-step pale limestone stoop (y = 0..0.30m)
    addBox(raw, -18.8, -18.12, 0.0, 0.15, vz - 1.0, vz + 1.0, mats.curbCream);
    addBox(raw, -18.8, -18.45, 0.15, 0.3, vz - 0.92, vz + 0.92, mats.curbCream);
    // White pilasters & molded cornice header
    addBox(raw, -18.82, -18.7, 0.3, 2.95, vz - 0.94, vz - 0.78, mats.limestone);
    addBox(raw, -18.82, -18.7, 0.3, 2.95, vz + 0.78, vz + 0.94, mats.limestone);
    addBox(raw, -18.84, -18.68, 2.92, 3.12, vz - 0.98, vz + 0.98, mats.limestone);
    // Multi-pane reflective sky-blue glass double doors + white muntins + brass handles
    addBox(raw, -18.81, -18.74, 0.3, 2.92, vz - 0.78, vz + 0.78, mats.glass, false, false, false);
    addBox(raw, -18.81, -18.72, 0.3, 2.92, vz - 0.03, vz + 0.03, mats.limestone, false, false, false);
    for (const my of [0.95, 1.6, 2.25]) {
      addBox(raw, -18.81, -18.72, my - 0.02, my + 0.02, vz - 0.78, vz + 0.78, mats.limestone, false, false, false);
    }
    addBox(raw, -18.74, -18.7, 1.28, 1.48, vz - 0.1, vz - 0.05, mats.bannerGold, false, false, false);
    addBox(raw, -18.74, -18.7, 1.28, 1.48, vz + 0.05, vz + 0.1, mats.bannerGold, false, false, false);
    // Twin black-iron carriage wall sconces
    for (const sz of [vz - 1.12, vz + 1.12]) {
      addBox(raw, -18.8, -18.64, 1.85, 1.91, sz - 0.03, sz + 0.03, mats.wroughtIron);
      const lg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), mats.lampGlow);
      lg.position.set(-18.66, 1.95, sz);
      raw.add(lg);
    }
  }

  // =========================================================================
  // 2. SYMMETRICAL EAST WING BUILDING (x: -29.8..-20.8, z: -6.8..+4.0, H=5.65m)
  // =========================================================================
  addBox(raw, -29.8, -20.8, 0.0, 5.65, -6.8, 4.0, mats.limestone);
  // Continuous white alabaster water-table molding (y = 0.78..0.88m)
  addBox(raw, -29.86, -29.78, 0.78, 0.88, -6.85, -3.2, mats.limestone);
  addBox(raw, -29.86, -29.78, 0.78, 0.88, 0.4, 4.05, mats.limestone);
  addBox(raw, -29.86, -20.75, 0.78, 0.88, 3.98, 4.06, mats.limestone);
  addBox(raw, -29.86, -20.75, 0.78, 0.88, -6.86, -6.78, mats.limestone);

  // Projecting cornice, continuous rooftop parapet (y = 5.65..6.08m) & terracotta gutter
  addBox(raw, -29.92, -20.68, 5.45, 5.68, -6.92, 4.12, mats.limestone);
  addBox(raw, -29.8, -20.8, 5.65, 6.08, -6.8, -6.55, mats.limestone);
  addBox(raw, -29.8, -20.8, 5.65, 6.08, 3.75, 4.0, mats.limestone);
  addBox(raw, -29.8, -29.55, 5.65, 6.08, -6.55, 3.75, mats.limestone);
  addBox(raw, -21.05, -20.8, 5.65, 6.08, -6.55, 3.75, mats.limestone);
  addBox(raw, -29.55, -21.05, 5.64, 5.7, -6.55, 3.75, mats.terracottaDeck, false, true, false);

  raw.add(createEastWingHipRoof(mats.slateRoof));
  for (const hz of [-2.4, 0.4]) {
    addBox(raw, -25.9, -24.7, 6.6, 6.86, hz - 0.4, hz + 0.4, mats.limestone);
    addBox(raw, -25.8, -24.8, 6.86, 6.9, hz - 0.34, hz + 0.34, mats.slateRoof);
  }

  // Symmetrical East Outer (-X = -29.8) Window Grid centered around portico axis (z = -1.4):
  // 2 left (z = -5.8, -4.3), 2 right (z = +1.5, +3.0) on both floors + 2 centered upper (z = -2.15, -0.65)
  for (const wz of [-5.8, -4.3, 1.5, 3.0]) {
    addGeorgianWindow(raw, wz, 2.15, -29.8, 1.05, 1.35, '-X', 'flat', mats);
    addGeorgianWindow(raw, wz, 4.3, -29.8, 1.05, 1.35, '-X', 'flat', mats);
  }
  for (const wz of [-2.15, -0.65]) {
    addGeorgianWindow(raw, wz, 4.3, -29.8, 1.05, 1.35, '-X', 'flat', mats);
  }

  // North (+Z = +4.0) & South (-Z = -6.8) Windows
  for (const wx of [-28.4, -26.4, -24.4, -22.4]) {
    addGeorgianWindow(raw, wx, 2.15, 4.0, 0.95, 1.35, '+Z', 'flat', mats);
    addGeorgianWindow(raw, wx, 4.3, 4.0, 0.95, 1.35, '+Z', 'flat', mats);
    addGeorgianWindow(raw, wx, 2.15, -6.8, 0.95, 1.35, '-Z', 'flat', mats);
    addGeorgianWindow(raw, wx, 4.3, -6.8, 0.95, 1.35, '-Z', 'flat', mats);
  }
  addBox(raw, -29.2, -21.4, 0.02, 0.44, -7.45, -6.95, mats.boxwoodDark);

  // West Inner (+X = -20.8): 4 upper clerestory + 2 aligned upper/lower garden windows (z = -6.0, -4.8)
  for (const wz of [-1.2, 0.2, 1.6, 2.9]) {
    addGeorgianWindow(raw, wz, 4.55, -20.8, 0.9, 1.25, '+X', 'flat', mats);
  }
  for (const wz of [-6.0, -4.8]) {
    addGeorgianWindow(raw, wz, 2.15, -20.8, 0.95, 1.35, '+X', 'flat', mats);
    addGeorgianWindow(raw, wz, 4.3, -20.8, 0.95, 1.35, '+X', 'flat', mats);
  }

  // Upgraded East Wing Visitors' Portico (x: -31.5..-29.8, z: -3.2..+0.4, centered at z = -1.4)
  {
    const pz = -1.4;
    addBox(raw, -31.5, -29.8, 0.0, 0.38, pz - 1.8, pz + 1.8, mats.curbCream, false, true, true);
    addBox(raw, -31.84, -31.5, 0.0, 0.19, pz - 1.6, pz + 1.6, mats.curbCream);
    addBox(raw, -32.18, -31.84, 0.0, 0.04, pz - 1.6, pz + 1.6, mats.curbCream);
    // 3-tier stepped entablature + white rooftop parapet molding
    addBox(raw, -31.52, -29.8, 3.45, 3.62, pz - 1.82, pz + 1.82, mats.limestone);
    addBox(raw, -31.52, -29.8, 3.62, 3.78, pz - 1.82, pz + 1.82, mats.limestone);
    addBox(raw, -31.6, -29.8, 3.78, 3.92, pz - 1.88, pz + 1.88, mats.limestone);
    addBox(raw, -31.55, -31.4, 3.92, 4.32, pz - 1.8, pz + 1.8, mats.limestone);
    addBox(raw, -31.4, -29.8, 3.92, 4.32, pz - 1.84, pz - 1.7, mats.limestone);
    addBox(raw, -31.4, -29.8, 3.92, 4.32, pz + 1.7, pz + 1.84, mats.limestone);

    for (const cz of [pz - 1.5, pz - 0.5, pz + 0.5, pz + 1.5]) {
      addClassicalColumn(raw, -31.3, cz, 0.38, 3.45, 0.14, mats, Math.PI / 2, true);
    }

    // Georgian Visitors' Reception Portal
    addBox(raw, -29.9, -29.78, 0.38, 3.15, pz - 0.9, pz - 0.74, mats.limestone);
    addBox(raw, -29.9, -29.78, 0.38, 3.15, pz + 0.74, pz + 0.9, mats.limestone);
    addBox(raw, -29.92, -29.78, 3.12, 3.26, pz - 0.94, pz + 0.94, mats.limestone);
    addBox(raw, -29.86, -29.78, 0.38, 2.55, pz - 0.74, pz + 0.74, mats.walnut);
    addBox(raw, -29.88, -29.83, 1.15, 2.45, pz - 0.66, pz - 0.06, mats.glass, false, false, false);
    addBox(raw, -29.88, -29.83, 1.15, 2.45, pz + 0.06, pz + 0.66, mats.glass, false, false, false);
    addBox(raw, -29.87, -29.83, 2.55, 3.12, pz - 0.74, pz + 0.74, mats.glass, false, false, false);
    addBox(raw, -29.89, -29.84, 0.38, 3.12, pz - 0.025, pz + 0.025, mats.limestone, false, false, false);
    addBox(raw, -29.9, -29.85, 1.38, 1.44, pz - 0.12, pz - 0.06, mats.bannerGold, false, false, false);
    addBox(raw, -29.9, -29.85, 1.38, 1.44, pz + 0.06, pz + 0.12, mats.bannerGold, false, false, false);

    for (const lz of [pz - 1.1, pz + 1.1]) {
      addBox(raw, -29.96, -29.8, 1.85, 1.91, lz - 0.03, lz + 0.03, mats.wroughtIron);
      const lg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), mats.lampGlow);
      lg.position.set(-29.94, 1.95, lz);
      raw.add(lg);
    }
    for (const uz of [pz - 2.1, pz + 2.1]) {
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.32, 10), mats.limestone);
      urn.position.set(-31.7, 0.2, uz);
      urn.userData['outline'] = true;
      raw.add(urn);
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), mats.boxwoodDark);
      top.position.set(-31.7, 0.48, uz);
      raw.add(top);
    }
  }

  // =========================================================================
  // 3. JACQUELINE KENNEDY GARDEN OVERHAUL (x: -19.6..-10.0, z: -7.8..-1.8)
  // =========================================================================
  // 4-side curbed terracotta-brick & cream-stone walkways (y = 0.04m)
  addBox(raw, -19.6, -10.0, 0.0, 0.04, -2.55, -1.8, mats.travertine, false, true, true);
  addBox(raw, -19.6, -10.0, 0.0, 0.04, -7.8, -7.05, mats.travertine, false, true, true);
  addBox(raw, -19.6, -18.8, 0.0, 0.04, -7.05, -2.55, mats.travertine, false, true, true);
  addBox(raw, -11.3, -9.8, 0.0, 0.04, -7.05, -2.55, mats.travertine, false, true, true);
  // Terracotta-brick edging bands
  addBox(raw, -18.8, -11.3, 0.0, 0.044, -2.65, -2.52, mats.terracottaDeck, false, true, false);
  addBox(raw, -18.8, -11.3, 0.0, 0.044, -7.08, -6.95, mats.terracottaDeck, false, true, false);
  addBox(raw, -18.82, -18.68, 0.0, 0.044, -6.95, -2.65, mats.terracottaDeck, false, true, false);
  addBox(raw, -11.42, -11.28, 0.0, 0.044, -6.95, -2.65, mats.terracottaDeck, false, true, false);

  addBox(raw, -18.65, -11.45, 0.0, 0.025, -6.95, -2.65, mats.lawn, false, true, false);

  // Low trimmed dark-green boxwood hedge rows (h = 0.44m) + lush tiered pastel floral borders (96 micro-tufts)
  addBox(raw, -18.0, -12.0, 0.02, 0.44, -2.95, -2.68, mats.boxwoodDark);
  addBox(raw, -18.0, -12.0, 0.02, 0.44, -6.92, -6.65, mats.boxwoodDark);

  const pastelMats = [
    mats.blushPink,
    mats.wisteriaLavender,
    mats.limestone,
    mats.butterYellow,
    mats.softCoral,
  ];
  for (let i = 0; i < 48; i++) {
    const fx = -17.9 + (i / 47) * 5.8;
    for (const fz of [-3.18, -6.42]) {
      const zJit = (i % 2 === 0 ? 0.08 : -0.06);
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), mats.boxwoodMid);
      leaf.position.set(fx, 0.14, fz + zJit);
      raw.add(leaf);
      const tuft = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.12 + (i % 2) * 0.03, 1),
        pastelMats[i % pastelMats.length] ?? mats.blushPink,
      );
      tuft.position.set(fx, 0.28, fz + zJit);
      raw.add(tuft);
    }
  }

  // 4 Ornamental Flowering Crabapple / Magnolia Trees symmetrically spaced along borders
  for (const [tx, tz] of [
    [-17.4, -3.55],
    [-12.6, -3.55],
    [-17.4, -6.05],
    [-12.6, -6.05],
  ] as [number, number][]) {
    addFloweringGardenTree(raw, tx, tz, mats);
  }

  // 2 Low black-iron garden path bollards (h = 0.65m) at garden corners
  for (const bz of [-3.6, -6.0]) {
    addBox(raw, -18.36, -18.24, 0.04, 0.58, bz - 0.06, bz + 0.06, mats.wroughtIron);
    const bg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), mats.lampGlow);
    bg.position.set(-18.3, 0.64, bz);
    raw.add(bg);
  }

  // Refined White Timber Garden Pergola (x: -11.2..-9.8, z: -6.6..-3.0) — ZERO green balls on top!
  for (const px of [-11.12, -9.88]) {
    for (const pz of [-6.5, -4.8, -3.1]) {
      addBox(raw, px - 0.11, px + 0.11, 0.04, 0.18, pz - 0.11, pz + 0.11, mats.curbCream);
      addBox(raw, px - 0.06, px + 0.06, 0.18, 2.45, pz - 0.06, pz + 0.06, mats.limestone);
    }
    addBox(raw, px - 0.075, px + 0.075, 2.42, 2.56, -6.65, -2.95, mats.limestone);
  }
  for (let r = 0; r < 10; r++) {
    const rz = -6.5 + r * 0.39;
    addBox(raw, -11.3, -9.7, 2.52, 2.62, rz - 0.045, rz + 0.045, mats.limestone);
  }
  // Delicate climbing vine / wisteria clusters draped gently along 3 overhead rafters
  for (const rz of [-6.11, -4.94, -3.38]) {
    for (let k = 0; k < 3; k++) {
      const vx = -11.0 + k * 0.5;
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), mats.boxwoodDark);
      leaf.position.set(vx, 2.46, rz);
      raw.add(leaf);
      const wisteria = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 6, 5),
        k % 2 === 0 ? mats.wisteriaLavender : mats.limestone,
      );
      wisteria.position.set(vx + 0.06, 2.34, rz);
      raw.add(wisteria);
    }
  }
  // 2 classic white wooden garden benches tucked underneath pergola facing the formal lawn
  addStoneBench(raw, -10.5, -5.6, -Math.PI / 2, mats);
  addStoneBench(raw, -10.5, -4.0, -Math.PI / 2, mats);
}
