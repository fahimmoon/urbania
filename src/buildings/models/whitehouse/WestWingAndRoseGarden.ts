import * as THREE from 'three';
import {
  addBox,
  addClassicalColumn,
  addGeorgianWindow,
  type WhiteHouseMaterialSet,
} from './WhiteHouseMaterials';

function createWestWingHipRoof(mat: THREE.Material): THREE.Mesh {
  // Base: x: 21.5..30.3, z: -5.5..+2.9, y = 5.78
  // Top:  x: 22.6..29.2, z: -4.4..+1.8, y = 6.72
  const A: [number, number, number] = [21.5, 5.78, -5.5];
  const B: [number, number, number] = [30.3, 5.78, -5.5];
  const C: [number, number, number] = [30.3, 5.78, 2.9];
  const D: [number, number, number] = [21.5, 5.78, 2.9];

  const E: [number, number, number] = [22.6, 6.72, -4.4];
  const F: [number, number, number] = [29.2, 6.72, -4.4];
  const G: [number, number, number] = [29.2, 6.72, 1.8];
  const H: [number, number, number] = [22.6, 6.72, 1.8];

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

function addArchedColonnadeWindow(
  group: THREE.Group,
  cx: number,
  cy: number,
  wallFaceZ: number,
  mats: WhiteHouseMaterialSet,
): void {
  const wg = new THREE.Group();
  wg.position.set(cx, cy, wallFaceZ);
  addBox(wg, -0.36, 0.36, -0.58, 0.38, 0.015, 0.032, mats.glass, false, false, false);
  addBox(wg, -0.42, 0.42, -0.62, -0.54, 0, 0.12, mats.rusticated, false, true, true);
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
  // Projecting white stone keystone at crown of arch
  addBox(wg, -0.06, 0.06, 0.72, 0.86, 0.02, 0.11, mats.limestone);

  group.add(wg);
}

function addOrnamentalCornerTree(
  group: THREE.Group,
  x: number,
  z: number,
  mats: WhiteHouseMaterialSet,
): void {
  // Neat square soil/mulch tree pit inset beside the garden corner
  addBox(group, x - 0.34, x + 0.34, 0.0, 0.04, z - 0.34, z + 0.34, mats.walnut, false, true, true);
  addBox(group, x - 0.38, x + 0.38, 0.0, 0.06, z - 0.38, z - 0.32, mats.curbCream, false, false, true);
  addBox(group, x - 0.38, x + 0.38, 0.0, 0.06, z + 0.32, z + 0.38, mats.curbCream, false, false, true);
  addBox(group, x - 0.38, x - 0.32, 0.0, 0.06, z - 0.32, z + 0.32, mats.curbCream, false, false, true);
  addBox(group, x + 0.32, x + 0.38, 0.0, 0.06, z - 0.32, z + 0.32, mats.curbCream, false, false, true);

  // Slender dark-brown trunk (h = 1.55m)
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 1.55, 7), mats.walnut);
  trunk.position.set(x, 0.775, z);
  trunk.castShadow = true;
  trunk.userData['outline'] = true;
  group.add(trunk);

  // 4 overlapping green canopy puffs (#4b733e, #5c864b)
  for (const [ox, oy, oz, r, mat] of [
    [0, 1.92, 0, 0.62, mats.boxwoodMid],
    [0.32, 1.74, 0.22, 0.44, mats.foliageSage],
    [-0.3, 1.78, 0.2, 0.42, mats.boxwoodMid],
    [0.04, 1.72, -0.3, 0.46, mats.foliageSage],
  ] as [number, number, number, number, THREE.Material][]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    c.position.set(x + ox, oy, z + oz);
    c.castShadow = true;
    c.receiveShadow = true;
    group.add(c);
  }

  // 10 small soft pink and white Saucer Magnolia blossom clusters
  const blossomOffsets: [number, number, number][] = [
    [0.36, 2.02, 0.3],
    [-0.34, 2.04, 0.24],
    [0.12, 2.28, -0.18],
    [-0.18, 2.22, 0.28],
    [0.44, 1.78, -0.16],
    [-0.42, 1.82, -0.22],
    [0.02, 1.96, 0.48],
    [0.24, 1.66, 0.4],
    [-0.22, 1.68, -0.38],
    [0.18, 2.18, 0.34],
  ];
  for (let i = 0; i < blossomOffsets.length; i++) {
    const [bx, by, bz] = blossomOffsets[i]!;
    const fl = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.14, 0),
      i % 2 === 0 ? mats.blushPink : mats.limestone,
    );
    fl.position.set(x + bx, by, z + bz);
    group.add(fl);
  }
}

/**
 * Builds Part 2: West Colonnade (x: +9.0..+20.8), Oval Office Pavilion (x = +20.4, z = -3.8),
 * West Wing Office Building (x: +20.8..+31.0), North Executive Portico, and White House Rose Garden.
 */
export function buildWestWingAndRoseGarden(raw: THREE.Group, mats: WhiteHouseMaterialSet): void {
  // =========================================================================
  // 1. WEST COLONNADE (x: +9.0..+20.8, z: -1.6..+2.0, height 3.65m)
  // =========================================================================
  // White alabaster base plinth & water-table ledge + smooth wall behind south arcade (z: -0.3..+2.0)
  addBox(raw, 9.0, 20.8, 0.0, 0.72, 1.98, 2.04, mats.limestone);
  addBox(raw, 9.0, 20.8, 0.7, 0.78, 1.98, 2.08, mats.limestone);
  addBox(raw, 9.0, 20.8, 0.0, 3.45, -0.3, 2.0, mats.limestone);

  // North Elevation (+Z = +2.0): 6 arched windows with pilasters between + Press Briefing Archway Portal (x = +14.9)
  for (const px of [11.15, 12.65, 14.15, 15.65, 17.15, 18.65]) {
    addBox(raw, px - 0.08, px + 0.08, 0.78, 3.4, 1.99, 2.07, mats.limestone);
  }
  for (const wx of [10.4, 11.9, 13.4, 16.4, 17.9, 19.4]) {
    addArchedColonnadeWindow(raw, wx, 1.85, 2.0, mats);
  }

  // Authentic Press Briefing / Colonnade Archway Portal at x = +14.9, z = +2.0
  {
    const px = 14.9;
    // 2-step white limestone threshold stoop (y = 0..0.32m)
    addBox(raw, px - 0.95, px + 0.95, 0.0, 0.16, 2.0, 2.65, mats.curbCream);
    addBox(raw, px - 0.85, px + 0.85, 0.16, 0.32, 2.0, 2.38, mats.curbCream);
    // Paired fluted white limestone side pilasters & molded surround
    addBox(raw, px - 0.74, px - 0.56, 0.32, 2.42, 1.99, 2.12, mats.limestone);
    addBox(raw, px + 0.56, px + 0.74, 0.32, 2.42, 1.99, 2.12, mats.limestone);
    addBox(raw, px - 0.76, px + 0.76, 2.05, 2.15, 1.99, 2.12, mats.limestone);
    // Paneled mahogany double doors + brass handles & kickplates
    addBox(raw, px - 0.55, px + 0.55, 0.32, 2.05, 2.0, 2.07, mats.walnut);
    addBox(raw, px - 0.025, px + 0.025, 0.32, 2.05, 2.06, 2.09, mats.limestone, false, false, false);
    addBox(raw, px - 0.5, px - 0.06, 0.32, 0.48, 2.07, 2.09, mats.bannerGold, false, false, false);
    addBox(raw, px + 0.06, px + 0.5, 0.32, 0.48, 2.07, 2.09, mats.bannerGold, false, false, false);
    addBox(raw, px - 0.09, px - 0.05, 1.1, 1.3, 2.07, 2.1, mats.bannerGold, false, false, false);
    addBox(raw, px + 0.05, px + 0.09, 1.1, 1.3, 2.07, 2.1, mats.bannerGold, false, false, false);
    // Radial-spoked semicircular Georgian fanlight under barrel-vault canopy
    const pfGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.03, 14, 1, false, 0, Math.PI), mats.glass);
    pfGlass.rotation.z = Math.PI / 2;
    pfGlass.rotation.y = Math.PI / 2;
    pfGlass.position.set(px, 2.15, 2.03);
    raw.add(pfGlass);
    for (const deg of [45, 90, 135]) {
      const rad = (deg * Math.PI) / 180;
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.52, 0.02), mats.limestone);
      sp.position.set(px + Math.cos(rad) * 0.26, 2.15 + Math.sin(rad) * 0.26, 2.05);
      sp.rotation.z = rad - Math.PI / 2;
      raw.add(sp);
    }
    // Curved white barrel-vault canopy + downlight + twin black-iron carriage wall lanterns
    const hood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.58, 16, 1, false, 0, Math.PI),
      mats.limestone,
    );
    hood.rotation.z = Math.PI / 2;
    hood.rotation.y = Math.PI / 2;
    hood.position.set(px, 2.42, 2.29);
    hood.castShadow = true;
    hood.userData['outline'] = true;
    raw.add(hood);
    const downlight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), mats.lampGlow);
    downlight.position.set(px, 2.6, 2.3);
    raw.add(downlight);
    for (const lx of [px - 0.92, px + 0.92]) {
      addBox(raw, lx - 0.03, lx + 0.03, 1.56, 1.62, 2.0, 2.16, mats.wroughtIron);
      const lg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), mats.lampGlow);
      lg.position.set(lx, 1.66, 2.14);
      raw.add(lg);
    }
    // 2 sculpted white urn planters flanking Press Briefing stoop
    for (const ux of [px - 1.28, px + 1.28]) {
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.3, 10), mats.limestone);
      urn.position.set(ux, 0.19, 2.42);
      urn.userData['outline'] = true;
      raw.add(urn);
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mats.boxwoodDark);
      top.position.set(ux, 0.44, 2.42);
      raw.add(top);
    }
  }

  // South Elevation (-Z = -1.6): Level Limestone Promenade (y = 0.08m) + 8 16-flute columns + 7 French glass doors
  addBox(raw, 9.0, 20.8, 0.0, 0.08, -1.6, -0.3, mats.curbCream, false, true, true);
  for (const cx of [9.8, 11.2, 12.6, 14.0, 15.4, 16.8, 18.2, 19.6]) {
    addClassicalColumn(raw, cx, -1.45, 0.08, 3.35, 0.12, mats, 0, true);
  }
  addBox(raw, 9.0, 20.8, 3.32, 3.46, -1.6, -1.3, mats.limestone);

  // 3 delicate black-iron carriage lanterns with warm cream globes hung from Colonnade soffit
  for (const lx of [11.9, 14.9, 17.9]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 6), mats.wroughtIron);
    stem.position.set(lx, 3.18, -0.88);
    raw.add(stem);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 6), mats.wroughtIron);
    cap.position.set(lx, 3.04, -0.88);
    raw.add(cap);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mats.lampGlow);
    globe.position.set(lx, 2.94, -0.88);
    raw.add(globe);
  }

  for (const dx of [10.4, 11.9, 13.4, 14.9, 16.4, 17.9, 19.4]) {
    addBox(raw, dx - 0.48, dx + 0.48, 0.08, 2.38, -0.32, -0.27, mats.glass, false, false, false);
    addBox(raw, dx - 0.54, dx - 0.48, 0.08, 2.42, -0.34, -0.25, mats.limestone, false, false, true);
    addBox(raw, dx + 0.48, dx + 0.54, 0.08, 2.42, -0.34, -0.25, mats.limestone, false, false, true);
    addBox(raw, dx - 0.56, dx + 0.56, 2.38, 2.52, -0.35, -0.24, mats.limestone, false, false, true);
    addBox(raw, dx - 0.02, dx + 0.02, 0.08, 2.38, -0.33, -0.26, mats.limestone, false, false, false);
  }

  // White Georgian French Garden Doorway on Executive Residence West wall (x = +9.0) at end of Colonnade
  addBox(raw, 9.01, 9.04, 0.08, 2.52, -1.4, -0.5, mats.glass, false, false, false);
  addBox(raw, 9.0, 9.09, 0.08, 2.56, -1.48, -1.39, mats.limestone, false, false, true);
  addBox(raw, 9.0, 9.09, 0.08, 2.56, -0.51, -0.42, mats.limestone, false, false, true);
  addBox(raw, 9.0, 9.12, 2.52, 2.66, -1.52, -0.38, mats.limestone, false, false, true);
  addBox(raw, 9.02, 9.06, 0.08, 2.52, -0.97, -0.93, mats.limestone, false, false, false);

  // Colonnade Rooftop: terracotta-orange deck (y = 3.48m) + parapet coping + L-return wing
  addBox(raw, 9.0, 20.8, 3.45, 3.52, -1.6, 2.0, mats.limestone);
  addBox(raw, 9.15, 20.65, 3.48, 3.54, -1.45, 1.85, mats.terracottaDeck, false, true, false);
  addBox(raw, 9.0, 20.8, 3.52, 3.8, -1.6, -1.45, mats.limestone);
  addBox(raw, 9.0, 20.8, 3.52, 3.8, 1.85, 2.0, mats.limestone);

  // Terracotta-roofed L-return wing (x: +18.8..+20.8, z: -4.2..-1.6, y = 3.48m)
  addBox(raw, 18.8, 20.8, 0.0, 3.46, -4.2, -1.6, mats.limestone);
  addBox(raw, 18.95, 20.65, 3.46, 3.54, -4.05, -1.6, mats.terracottaDeck, false, true, false);
  addBox(raw, 18.8, 18.95, 3.5, 3.8, -4.2, -1.6, mats.limestone);
  addBox(raw, 18.8, 20.8, 3.5, 3.8, -4.2, -4.05, mats.limestone);

  // =========================================================================
  // 2. THE ICONIC OVAL OFFICE PAVILION (center x = +20.4, z = -3.8)
  // =========================================================================
  const ovalX = 20.4;
  const ovalZ = -3.8;
  const rx = 2.45;
  const rz = 2.95;

  // Warm white alabaster limestone plinth + projecting water-table ledge
  const ovalPlinth = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.72, 36), mats.limestone);
  ovalPlinth.scale.set(rx + 0.05, 1, rz + 0.05);
  ovalPlinth.position.set(ovalX, 0.36, ovalZ);
  ovalPlinth.castShadow = true;
  ovalPlinth.receiveShadow = true;
  ovalPlinth.userData['outline'] = true;
  raw.add(ovalPlinth);

  const ovalWaterTable = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 36), mats.limestone);
  ovalWaterTable.scale.set(rx + 0.11, 1, rz + 0.11);
  ovalWaterTable.position.set(ovalX, 0.77, ovalZ);
  ovalWaterTable.userData['outline'] = true;
  raw.add(ovalWaterTable);

  const ovalBody = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4.45, 36), mats.limestone);
  ovalBody.scale.set(rx, 1, rz);
  ovalBody.position.set(ovalX, 2.225, ovalZ);
  ovalBody.castShadow = true;
  ovalBody.receiveShadow = true;
  ovalBody.userData['outline'] = true;
  raw.add(ovalBody);

  // Stepped classical cornice + neat low parapet balustrade trim (h = 0.42m)
  const ovalCornice1 = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 36), mats.limestone);
  ovalCornice1.scale.set(rx + 0.1, 1, rz + 0.1);
  ovalCornice1.position.set(ovalX, 4.36, ovalZ);
  ovalCornice1.userData['outline'] = true;
  raw.add(ovalCornice1);

  const ovalCornice2 = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.14, 36), mats.limestone);
  ovalCornice2.scale.set(rx + 0.18, 1, rz + 0.18);
  ovalCornice2.position.set(ovalX, 4.52, ovalZ);
  ovalCornice2.userData['outline'] = true;
  raw.add(ovalCornice2);

  const ovalRoofParapet = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 6, 36), mats.limestone);
  ovalRoofParapet.rotation.x = Math.PI / 2;
  ovalRoofParapet.scale.set(rx + 0.02, rz + 0.02, 1);
  ovalRoofParapet.position.set(ovalX, 4.95, ovalZ);
  ovalRoofParapet.userData['outline'] = true;
  raw.add(ovalRoofParapet);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.36, 6), mats.limestone);
    bal.position.set(ovalX + Math.sin(a) * (rx + 0.02), 4.74, ovalZ - Math.cos(a) * (rz + 0.02));
    raw.add(bal);
  }

  // 3 tall arched Oval Office windows/French doors strictly symmetrical at -34, 0, +34 deg
  for (const deg of [-34, 0, 34]) {
    const rad = (deg * Math.PI) / 180;
    const px = ovalX + rx * Math.sin(rad);
    const pz = ovalZ - rz * Math.cos(rad);
    const nxRaw = Math.sin(rad) / rx;
    const nzRaw = -Math.cos(rad) / rz;
    const nLen = Math.hypot(nxRaw, nzRaw) || 1;
    const nx = nxRaw / nLen;
    const nz = nzRaw / nLen;
    const yaw = Math.atan2(nx, nz);

    const ow = new THREE.Group();
    ow.position.set(px + nx * 0.01, 1.35, pz + nz * 0.01);
    ow.rotation.y = yaw;
    addBox(ow, -0.44, 0.44, -1.05, 0.72, 0.015, 0.035, mats.glass, false, false, false);
    addBox(ow, -0.5, -0.42, -1.05, 0.72, 0, 0.085, mats.limestone, false, false, true);
    addBox(ow, 0.42, 0.5, -1.05, 0.72, 0, 0.085, mats.limestone, false, false, true);
    addBox(ow, -0.54, 0.54, -1.14, -1.05, 0, 0.12, mats.limestone, false, true, true);
    addBox(ow, -0.02, 0.02, -1.05, 0.72, 0.02, 0.06, mats.limestone, false, false, false);
    addBox(ow, -0.44, 0.44, -0.25, -0.21, 0.02, 0.06, mats.limestone, false, false, false);
    const oArch = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.03, 12, 1, false, 0, Math.PI), mats.glass);
    oArch.rotation.z = Math.PI / 2;
    oArch.rotation.y = Math.PI / 2;
    oArch.position.set(0, 0.72, 0.025);
    ow.add(oArch);
    const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.045, 6, 14, Math.PI), mats.limestone);
    oRing.position.set(0, 0.72, 0.05);
    oRing.userData['outline'] = true;
    ow.add(oRing);
    addBox(ow, -0.07, 0.07, 1.12, 1.28, 0.02, 0.11, mats.limestone);
    raw.add(ow);
  }

  // Proportional Curved Oval Office Limestone Terrace (angle -78deg..+62deg -> theta 118deg..258deg)
  const terraceThetaStart = (118 * Math.PI) / 180;
  const terraceThetaLen = (140 * Math.PI) / 180;

  const ovalTerrace = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.23, 32, 1, false, terraceThetaStart, terraceThetaLen),
    mats.curbCream,
  );
  ovalTerrace.scale.set(rx + 1.05, 1, rz + 1.05);
  ovalTerrace.position.set(ovalX, 0.165, ovalZ);
  ovalTerrace.receiveShadow = true;
  ovalTerrace.userData['outline'] = true;
  raw.add(ovalTerrace);

  const ovalStep1 = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.13, 32, 1, false, terraceThetaStart, terraceThetaLen),
    mats.curbCream,
  );
  ovalStep1.scale.set(rx + 1.35, 1, rz + 1.35);
  ovalStep1.position.set(ovalX, 0.115, ovalZ);
  ovalStep1.receiveShadow = true;
  ovalStep1.userData['outline'] = true;
  raw.add(ovalStep1);

  const ovalStep2 = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 0.06, 32, 1, false, terraceThetaStart, terraceThetaLen),
    mats.curbCream,
  );
  ovalStep2.scale.set(rx + 1.65, 1, rz + 1.65);
  ovalStep2.position.set(ovalX, 0.07, ovalZ);
  ovalStep2.receiveShadow = true;
  ovalStep2.userData['outline'] = true;
  raw.add(ovalStep2);

  // =========================================================================
  // 3. WEST WING OFFICE BUILDING (x: +20.8..+31.0, z: -6.2..+3.6, height 5.75m)
  // =========================================================================
  addBox(raw, 20.8, 31.0, 0.0, 5.75, -6.2, 3.6, mats.limestone);
  // Continuous white alabaster base + projecting water-table molding (y = 0.78..0.88m)
  addBox(raw, 20.75, 24.0, 0.78, 0.88, 3.58, 3.66, mats.limestone);
  addBox(raw, 27.8, 31.05, 0.78, 0.88, 3.58, 3.66, mats.limestone);
  addBox(raw, 30.98, 31.06, 0.78, 0.88, -6.25, 3.65, mats.limestone);
  addBox(raw, 20.75, 31.05, 0.78, 0.88, -6.26, -6.18, mats.limestone);

  // Projecting cornice + continuous white rooftop parapet + recessed terracotta gutter
  addBox(raw, 20.68, 31.12, 5.55, 5.78, -6.32, 3.72, mats.limestone);
  addBox(raw, 20.8, 31.0, 5.75, 6.18, -6.2, -5.95, mats.limestone);
  addBox(raw, 20.8, 31.0, 5.75, 6.18, 3.35, 3.6, mats.limestone);
  addBox(raw, 20.8, 21.05, 5.75, 6.18, -5.95, 3.35, mats.limestone);
  addBox(raw, 30.75, 31.0, 5.75, 6.18, -5.95, 3.35, mats.limestone);
  addBox(raw, 21.05, 30.75, 5.74, 5.8, -5.95, 3.35, mats.terracottaDeck, false, true, false);

  // 8-vertex flat-topped slate-grey hipped roof + 5 skylights + 2 louvered mechanical penthouses
  raw.add(createWestWingHipRoof(mats.slateRoof));
  for (const [sx, sz] of [
    [23.8, -2.6],
    [26.2, -2.8],
    [28.2, -2.4],
    [24.2, 0.6],
    [27.8, 0.6],
  ] as [number, number][]) {
    addBox(raw, sx - 0.48, sx + 0.48, 6.7, 7.12, sz - 0.42, sz + 0.42, mats.limestone);
    addBox(raw, sx - 0.4, sx + 0.4, 7.12, 7.16, sz - 0.34, sz + 0.34, mats.glass, false, false, false);
  }
  for (const mx of [23.2, 28.6]) {
    addBox(raw, mx - 0.65, mx + 0.65, 5.78, 6.45, -4.75, -3.75, mats.areawayStone);
    addBox(raw, mx - 0.7, mx + 0.7, 6.45, 6.54, -4.8, -3.7, mats.limestone);
  }

  // North (+Z = +3.6) Windows
  for (const wx of [21.8, 23.0, 28.8, 29.9]) {
    addGeorgianWindow(raw, wx, 2.15, 3.6, 0.95, 1.35, '+Z', 'flat', mats);
    addGeorgianWindow(raw, wx, 4.35, 3.6, 0.95, 1.35, '+Z', 'flat', mats);
  }
  for (const wx of [24.6, 25.9, 27.2]) {
    addGeorgianWindow(raw, wx, 4.35, 3.6, 0.95, 1.35, '+Z', 'flat', mats);
  }

  // West Outer (+X = +31.0) Windows
  for (const wz of [-4.6, -2.8, -1.0, 0.8, 2.4]) {
    addGeorgianWindow(raw, wz, 2.15, 31.0, 0.95, 1.35, '+X', 'flat', mats);
    addGeorgianWindow(raw, wz, 4.35, 31.0, 0.95, 1.35, '+X', 'flat', mats);
  }

  // South (-Z = -6.2) Windows & low clipped shrubs
  for (const wx of [24.0, 25.8, 27.6, 29.4]) {
    addGeorgianWindow(raw, wx, 2.15, -6.2, 0.95, 1.35, '-Z', 'flat', mats);
    addGeorgianWindow(raw, wx, 4.35, -6.2, 0.95, 1.35, '-Z', 'flat', mats);
  }
  addBox(raw, 24.8, 30.2, 0.02, 0.45, -6.85, -6.35, mats.foliageOlive);

  // East Inner (-X = +20.8) 3 upper-story clerestory Georgian windows above colonnade roof
  for (const wz of [-1.2, 0.2, 1.6]) {
    addGeorgianWindow(raw, wz, 4.55, 20.8, 0.9, 1.25, '-X', 'flat', mats);
  }

  // West Wing North Executive Portico (x: +24.0..+27.8, z: +3.6..+6.0, height 3.85m)
  // Raised white limestone landing (y = 0..0.38m) + 2 broad front arrival steps
  addBox(raw, 24.0, 27.8, 0.0, 0.38, 3.6, 6.0, mats.curbCream, false, true, true);
  addBox(raw, 24.15, 27.65, 0.0, 0.19, 6.0, 6.34, mats.curbCream);
  addBox(raw, 24.15, 27.65, 0.0, 0.04, 6.34, 6.68, mats.curbCream);
  // 3-tier stepped entablature + white rooftop parapet balustrade
  addBox(raw, 23.95, 27.85, 3.45, 3.62, 3.6, 6.02, mats.limestone);
  addBox(raw, 23.95, 27.85, 3.62, 3.78, 3.6, 6.02, mats.limestone);
  addBox(raw, 23.88, 27.92, 3.78, 3.92, 3.6, 6.1, mats.limestone);
  addBox(raw, 24.0, 27.8, 3.92, 4.35, 5.88, 6.04, mats.limestone);
  addBox(raw, 23.95, 24.1, 3.92, 4.35, 3.6, 5.88, mats.limestone);
  addBox(raw, 27.7, 27.85, 3.92, 4.35, 3.6, 5.88, mats.limestone);
  // 4 fluted classical columns
  for (const cx of [24.25, 25.35, 26.45, 27.55]) {
    addClassicalColumn(raw, cx, 5.8, 0.38, 3.45, 0.14, mats, 0, true);
  }
  // Authentic West Wing Reception Entrance (mahogany-and-glass double doors, transom, wall lanterns, urns)
  addBox(raw, 25.0, 25.16, 0.38, 3.15, 3.6, 3.72, mats.limestone);
  addBox(raw, 26.64, 26.8, 0.38, 3.15, 3.6, 3.72, mats.limestone);
  addBox(raw, 24.96, 26.84, 3.12, 3.26, 3.6, 3.74, mats.limestone);
  addBox(raw, 25.16, 26.64, 0.38, 2.55, 3.61, 3.67, mats.walnut);
  addBox(raw, 25.24, 25.84, 1.15, 2.45, 3.65, 3.69, mats.glass, false, false, false);
  addBox(raw, 25.96, 26.56, 1.15, 2.45, 3.65, 3.69, mats.glass, false, false, false);
  addBox(raw, 25.16, 26.64, 2.55, 3.12, 3.63, 3.67, mats.glass, false, false, false);
  addBox(raw, 25.88, 25.92, 0.38, 3.12, 3.66, 3.7, mats.limestone, false, false, false);
  addBox(raw, 25.78, 25.84, 1.38, 1.44, 3.67, 3.72, mats.bannerGold, false, false, false);
  addBox(raw, 25.96, 26.02, 1.38, 1.44, 3.67, 3.72, mats.bannerGold, false, false, false);
  for (const lx of [24.8, 27.0]) {
    addBox(raw, lx - 0.03, lx + 0.03, 1.85, 1.91, 3.6, 3.76, mats.wroughtIron);
    const lg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), mats.lampGlow);
    lg.position.set(lx, 1.95, 3.74);
    raw.add(lg);
  }
  for (const ux of [23.65, 28.15]) {
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.32, 10), mats.limestone);
    urn.position.set(ux, 0.2, 5.65);
    urn.userData['outline'] = true;
    raw.add(urn);
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), mats.boxwoodDark);
    top.position.set(ux, 0.48, 5.65);
    raw.add(top);
  }

  // Symmetrical West Wing Oval Turnaround Island (x = +25.9, z = +10.45, leaving 2.63m portico drop-off lane)
  const islandCurb = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 6, 28), mats.curbCream);
  islandCurb.rotation.x = Math.PI / 2;
  islandCurb.scale.set(2.15, 1.05, 1);
  islandCurb.position.set(25.9, 0.09, 10.45);
  islandCurb.userData['outline'] = true;
  raw.add(islandCurb);
  const islandLawn = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 28), mats.lawn);
  islandLawn.scale.set(2.07, 1, 0.97);
  islandLawn.position.set(25.9, 0.04, 10.45);
  islandLawn.receiveShadow = true;
  raw.add(islandLawn);
  // Full symmetrical evergreen boxwood border inset 0.28m from oval curb + central floral bed
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const bx = 25.9 + Math.cos(a) * 1.78;
    const bz = 10.45 + Math.sin(a) * 0.72;
    const bMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), i % 2 === 0 ? mats.boxwoodMid : mats.boxwoodDark);
    bMesh.scale.set(1.1, 0.9, 1.1);
    bMesh.position.set(bx, 0.22, bz);
    raw.add(bMesh);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 6, 5),
      i % 2 === 0 ? mats.crimsonFlower : mats.limestone,
    );
    fl.position.set(25.9 + Math.cos(a) * 0.62, 0.14, 10.45 + Math.sin(a) * 0.28);
    raw.add(fl);
  }

  // =========================================================================
  // 4. WHITE HOUSE ROSE GARDEN (x: +9.0..+19.6, z: -8.85..-1.60)
  // =========================================================================
  // Continuous 4-side pale cream-limestone promenade (width = 1.65m, y = 0.045m)
  addBox(raw, 9.0, 19.6, 0.0, 0.045, -3.25, -1.6, mats.curbCream, false, true, true);
  addBox(raw, 9.0, 19.6, 0.0, 0.045, -8.85, -7.2, mats.curbCream, false, true, true);
  addBox(raw, 9.0, 10.65, 0.0, 0.045, -7.2, -3.25, mats.curbCream, false, true, true);
  addBox(raw, 17.95, 19.6, 0.0, 0.045, -7.2, -3.25, mats.curbCream, false, true, true);

  // Central emerald lawn
  addBox(raw, 10.65, 17.95, 0.0, 0.032, -7.2, -3.25, mats.lawn, false, true, false);

  // Low trimmed dark-green boxwood hedges (h = 0.42m), with 2.4m South Gateway & 2.6m West Speaking Terrace opening
  addBox(raw, 10.65, 17.95, 0.03, 0.42, -3.52, -3.25, mats.boxwoodDark);
  addBox(raw, 10.65, 13.1, 0.03, 0.42, -7.2, -6.93, mats.boxwoodDark);
  addBox(raw, 15.5, 17.95, 0.03, 0.42, -7.2, -6.93, mats.boxwoodDark);
  addBox(raw, 10.65, 10.92, 0.03, 0.42, -6.93, -3.52, mats.boxwoodDark);
  addBox(raw, 17.68, 17.95, 0.03, 0.42, -3.92, -3.52, mats.boxwoodDark);
  addBox(raw, 17.68, 17.95, 0.03, 0.42, -6.93, -6.52, mats.boxwoodDark);

  // 2 classical white limestone urn pedestals with flared bowls & layered floral clusters flanking South Gateway
  const urnFloralPalette = [mats.crimsonFlower, mats.blushPink, mats.limestone];
  for (const ux of [12.95, 15.65]) {
    addBox(raw, ux - 0.22, ux + 0.22, 0.04, 0.56, -7.28, -6.84, mats.limestone);
    addBox(raw, ux - 0.26, ux + 0.26, 0.56, 0.64, -7.32, -6.8, mats.limestone);
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.11, 0.24, 14), mats.limestone);
    urn.position.set(ux, 0.76, -7.06);
    urn.userData['outline'] = true;
    raw.add(urn);
    const urnRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 6, 14), mats.limestone);
    urnRim.rotation.x = Math.PI / 2;
    urnRim.position.set(ux, 0.88, -7.06);
    urnRim.userData['outline'] = true;
    raw.add(urnRim);
    const mound = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mats.boxwoodDark);
    mound.position.set(ux, 0.94, -7.06);
    raw.add(mound);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const r = k === 0 ? 0.0 : 0.14;
      const tuft = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 6, 5),
        urnFloralPalette[k % urnFloralPalette.length] ?? mats.crimsonFlower,
      );
      tuft.position.set(ux + Math.cos(a) * r, k === 0 ? 1.12 : 1.04, -7.06 + Math.sin(a) * r);
      raw.add(tuft);
    }
  }

  // Formal pale-limestone Presidential speaking terrace (2.60m W) connected flush to Oval Office terrace & West promenade
  addBox(raw, 16.4, 19.6, 0.03, 0.05, -6.52, -3.92, mats.curbCream, false, true, false);
  addBox(raw, 16.4, 17.8, 0.05, 0.085, -6.52, -3.92, mats.curbCream, false, true, true);
  addBox(raw, 16.22, 16.4, 0.03, 0.055, -6.32, -4.12, mats.curbCream);

  // Lush multi-color rose borders lining the inside of the boxwood hedges (~130 tufts + blossoms)
  const rosePalette = [mats.crimsonFlower, mats.blushPink, mats.limestone, mats.softPeach];
  let roseIdx = 0;
  const addRoseTuft = (rx: number, rz: number) => {
    const scale = 0.85 + ((roseIdx * 37) % 5) * 0.08;
    const tuft = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.22 * scale, 1),
      roseIdx % 3 === 0 ? mats.boxwoodDark : roseIdx % 3 === 1 ? mats.boxwoodMid : mats.foliageSage,
    );
    tuft.position.set(rx, 0.16, rz);
    raw.add(tuft);
    const bloomA = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 6, 5),
      rosePalette[roseIdx % rosePalette.length] ?? mats.crimsonFlower,
    );
    bloomA.position.set(rx + 0.06, 0.3, rz + 0.04);
    raw.add(bloomA);
    const bloomB = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 6, 5),
      rosePalette[(roseIdx + 2) % rosePalette.length] ?? mats.blushPink,
    );
    bloomB.position.set(rx - 0.06, 0.27, rz - 0.05);
    raw.add(bloomB);
    roseIdx++;
  };

  // North rose border (2 staggered rows)
  for (let i = 0; i < 20; i++) {
    const rx = 11.4 + i * 0.31;
    addRoseTuft(rx, -3.72);
    if (i % 2 === 0) addRoseTuft(rx + 0.12, -4.02);
  }
  // South rose border (split around 2.4m South Gateway x: 13.1..15.5)
  for (let i = 0; i < 6; i++) {
    addRoseTuft(11.4 + i * 0.29, -6.72);
    if (i % 2 === 0) addRoseTuft(11.5 + i * 0.29, -6.44);
  }
  for (let i = 0; i < 6; i++) {
    addRoseTuft(15.7 + i * 0.28, -6.72);
    if (i % 2 === 0) addRoseTuft(15.8 + i * 0.28, -6.44);
  }
  // East rose border (along Residence side)
  for (let i = 0; i < 9; i++) {
    addRoseTuft(11.15, -6.4 + i * 0.3);
    if (i % 2 === 1) addRoseTuft(11.42, -6.28 + i * 0.3);
  }

  // 4 Saucer Magnolia / Crabapple corner trees seated in neat soil/mulch pits clear of hedges & terrace
  for (const [tx, tz] of [
    [11.15, -3.82],
    [16.92, -3.78],
    [11.15, -6.62],
    [16.92, -6.66],
  ] as [number, number][]) {
    addOrnamentalCornerTree(raw, tx, tz, mats);
  }
}
