import * as THREE from 'three';
import {
  buildArmedTacticalGuard,
  buildSeatedBoothOfficer,
} from '../characters/TacticalGuardFactory';
import { optimizeStaticGroup } from '../utils/StaticBatcher';

export interface EisenhowerBuildingInstance {
  group: THREE.Group;
  update?(elapsed: number): void;
}

/**
 * Builds the Eisenhower Executive Office Building (`civic_eeob_01`) on a
 * 62.0m W x 46.0m D lot (X in [-31, +31], Z in [-23, +23], front = +Z).
 */
export function createEisenhowerBuilding(): EisenhowerBuildingInstance {
  const group = new THREE.Group();
  group.name = 'civic_eeob_01';
  const staticRaw = new THREE.Group();

  // 1. Upgraded Sunlit Urbania Palette (Low-Metalness, Non-EnvMap Safe)
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0xe4e0d8, roughness: 0.82, metalness: 0.02 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xd5d0c6, roughness: 0.86, metalness: 0.02 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.74, metalness: 0.03 });
  const mansardMat = new THREE.MeshStandardMaterial({ color: 0x4a5664, roughness: 0.68, metalness: 0.06 });
  const zincRibMat = new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.5, metalness: 0.12 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x6ea89b, roughness: 0.46, metalness: 0.08 });
  const copperSeamMat = new THREE.MeshStandardMaterial({ color: 0x5b9487, roughness: 0.48, metalness: 0.08 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x3a556a, roughness: 0.18, metalness: 0.08 });
  const mullionMat = new THREE.MeshStandardMaterial({ color: 0xebe7df, roughness: 0.65, metalness: 0.04 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.18 });
  const hollowGlassMat = new THREE.MeshStandardMaterial({
    color: 0x3a556a,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.FrontSide,
    roughness: 0.15,
  });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x76a65a, roughness: 0.92, metalness: 0.0 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x4e7c3e, roughness: 0.88, metalness: 0.0 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xebe5d8, roughness: 0.85, metalness: 0.02 });
  const courtyardMat = new THREE.MeshStandardMaterial({
    color: 0xe5dfd3,
    roughness: 0.85,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const courtyardLawnMat = new THREE.MeshStandardMaterial({ color: 0x7eb060, roughness: 0.9, metalness: 0.0 });
  const atriumGlassMat = new THREE.MeshStandardMaterial({ color: 0x4a6b84, roughness: 0.16, metalness: 0.08 });
  const fountainWaterMat = new THREE.MeshStandardMaterial({ color: 0x5ba3b8, roughness: 0.18, metalness: 0.06 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.86, metalness: 0.04 });
  const moatMat = new THREE.MeshStandardMaterial({
    color: 0x3a4048,
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const darkTunnelMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.85, metalness: 0.02 });
  const bronzeDoorMat = new THREE.MeshStandardMaterial({ color: 0x2a231e, roughness: 0.52, metalness: 0.12 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.55, metalness: 0.1 });
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xfff3d1,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const tunnelLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xfff0c8,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });
  const floralMat = new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.78, metalness: 0.0 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.82, metalness: 0.02 });
  const scanBlueMat = new THREE.MeshStandardMaterial({
    color: 0x5caee6,
    emissive: 0x5caee6,
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });
  const readyGreenMat = new THREE.MeshStandardMaterial({
    color: 0x2ee86c,
    emissive: 0x2ee86c,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });
  const beaconRedMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff3b30,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });
  const navyGuardMat = new THREE.MeshStandardMaterial({ color: 0x1b263b, roughness: 0.78 });
  const doorSteelMat = new THREE.MeshStandardMaterial({ color: 0x323a45, roughness: 0.52, metalness: 0.12 });
  const skinGuardMat = new THREE.MeshStandardMaterial({ color: 0xe2b898, roughness: 0.75 });
  const safetyYellowMat = new THREE.MeshStandardMaterial({ color: 0xe8b838, roughness: 0.45, metalness: 0.06 });
  const boomRedMat = new THREE.MeshStandardMaterial({ color: 0xc84238, roughness: 0.48, metalness: 0.05 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, roughness: 0.34, metalness: 0.14 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.9, metalness: 0.0 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x5d8c4a, roughness: 0.88, metalness: 0.0 });
  const inkMat = new THREE.LineBasicMaterial({
    color: 0x2c2824,
    opacity: 0.62,
    transparent: true,
    depthWrite: false,
  });

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    outline = true,
    castShadow = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    m.userData['outline'] = outline;
    staticRaw.add(m);
    return m;
  };

  // =========================================================================
  // 1. GROUNDS, DRY MOAT, PERIMETER SIDEWALKS, COURTYARDS & CARRIAGE DRIVES
  // =========================================================================
  addBox(62.0, 0.04, 46.0, 0, 0.02, 0, lawnMat, false, false);
  // Perimeter sidewalks (front & rear split cleanly around x = +-13.5m carriage driveways)
  addBox(15.2, 0.045, 2.2, -23.4, 0.0225, 21.9, sidewalkMat, true, false);
  addBox(22.4, 0.045, 2.2, 0, 0.0225, 21.9, sidewalkMat, true, false);
  addBox(15.2, 0.045, 2.2, 23.4, 0.0225, 21.9, sidewalkMat, true, false);
  addBox(15.2, 0.045, 2.2, -23.4, 0.0225, -21.9, sidewalkMat, true, false);
  addBox(22.4, 0.045, 2.2, 0, 0.0225, -21.9, sidewalkMat, true, false);
  addBox(15.2, 0.045, 2.2, 23.4, 0.0225, -21.9, sidewalkMat, true, false);
  addBox(2.2, 0.045, 41.6, -29.9, 0.0225, 0, sidewalkMat, true, false);
  addBox(2.2, 0.045, 41.6, 29.9, 0.0225, 0, sidewalkMat, true, false);

  // Sunken dark-slate dry moat restricted strictly to 4 OUTER perimeter strips (never spanning interior!)
  addBox(55.4, 0.02, 2.7, 0, 0.045, 18.35, moatMat, false, false);
  addBox(55.4, 0.02, 2.7, 0, 0.045, -18.35, moatMat, false, false);
  addBox(2.7, 0.02, 34.0, -26.35, 0.045, 0, moatMat, false, false);
  addBox(2.7, 0.02, 34.0, 26.35, 0.045, 0, moatMat, false, false);
  for (const [mx, mz, mw, md] of [
    [-21.8, 19.7, 11.8, 0.28],
    [-8.0, 19.7, 6.4, 0.28],
    [8.0, 19.7, 6.4, 0.28],
    [21.8, 19.7, 11.8, 0.28],
    [-21.8, -19.7, 11.8, 0.28],
    [-8.0, -19.7, 6.4, 0.28],
    [8.0, -19.7, 6.4, 0.28],
    [21.8, -19.7, 11.8, 0.28],
    [-27.7, 13.5, 0.28, 12.6],
    [-27.7, -13.5, 0.28, 12.6],
    [27.7, 13.5, 0.28, 12.6],
    [27.7, -13.5, 0.28, 12.6],
  ] as [number, number, number, number][]) {
    addBox(mw, 0.42, md, mx, 0.21, mz, limestoneMat, true, false);
  }

  // Detailed Inner Courtyards (West & East): elevated limestone base (top Y = 0.09m), lawns, trees, benches & centerpieces
  for (const cx of [-11.05, 11.05]) {
    addBox(15.5, 0.05, 21.6, cx, 0.065, 0, courtyardMat, false, false);
    addBox(2.4, 0.04, 20.8, cx, 0.085, 0, sidewalkMat, false, false);
    addBox(14.8, 0.04, 2.4, cx, 0.085, 0, sidewalkMat, false, false);

    // 4 manicured bright meadow-green lawn quadrants (top Y = 0.11m) framed by low limestone curbs + ornamental trees
    for (const qx of [-4.2, 4.2]) {
      for (const qz of [-6.0, 6.0]) {
        const lx = cx + qx;
        addBox(5.2, 0.14, 7.2, lx, 0.07, qz, limestoneMat, false, false);
        addBox(4.8, 0.04, 6.8, lx, 0.125, qz, courtyardLawnMat, false, false);
        // Compact multi-cluster courtyard ornamental tree (castShadow = false, no outlines)
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 1.1, 6), trunkMat);
        tr.position.set(lx, 0.65, qz);
        tr.castShadow = false;
        staticRaw.add(tr);
        for (const [ox, oy, oz, r] of [
          [0, 1.55, 0, 0.78],
          [0.36, 1.38, 0.22, 0.56],
          [-0.32, 1.4, -0.2, 0.58],
        ] as [number, number, number, number][]) {
          const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), canopyMat);
          c.position.set(lx + ox, oy, qz + oz);
          c.castShadow = false;
          staticRaw.add(c);
        }
      }
    }

    // 4 teak-and-iron courtyard benches & 4 classic globe lamps flanking central walkways
    for (const bSide of [-1, 1]) {
      addBox(0.48, 0.07, 1.5, cx + bSide * 1.65, 0.48, -3.0, teakMat, false, false);
      addBox(0.07, 0.38, 1.5, cx + bSide * 1.85, 0.7, -3.0, teakMat, false, false);
      addBox(0.48, 0.07, 1.5, cx + bSide * 1.65, 0.48, 3.0, teakMat, false, false);
      addBox(0.07, 0.38, 1.5, cx + bSide * 1.85, 0.7, 3.0, teakMat, false, false);
      for (const lz of [-8.2, 8.2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.065, 2.0, 7), ironMat);
        post.position.set(cx + bSide * 1.55, 1.09, lz);
        staticRaw.add(post);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), globeMat);
        globe.position.set(cx + bSide * 1.55, 2.18, lz);
        staticRaw.add(globe);
      }
    }
  }

  // West Courtyard Centerpiece (-11.05): Glazed Pyramid/Hip Skylight Atrium + Louvered Mechanical Enclosure
  addBox(4.4, 0.55, 4.4, -11.05, 0.36, 0, limestoneMat, true, false);
  const atriumGeo = new THREE.ConeGeometry(2.85, 1.55, 4);
  atriumGeo.rotateY(Math.PI / 4);
  const atriumMesh = new THREE.Mesh(atriumGeo, atriumGlassMat);
  atriumMesh.position.set(-11.05, 1.4, 0);
  atriumMesh.castShadow = false;
  staticRaw.add(atriumMesh);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mRib = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.45, 0.07), limestoneMat);
      mRib.position.set(-11.05 + sx * 0.98, 1.4, sz * 0.98);
      mRib.rotation.z = sx * 0.72;
      mRib.rotation.x = -sz * 0.72;
      staticRaw.add(mRib);
    }
  }
  addBox(2.4, 0.85, 1.6, -11.05, 0.52, -7.8, plinthMat, true, false);
  addBox(2.0, 0.16, 1.2, -11.05, 1.02, -7.8, ironMat, false, false);

  // East Courtyard Centerpiece (+11.05): Neoclassical Limestone Reflecting Fountain with Turquoise Water
  const rimCyl = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.45, 0.42, 8), limestoneMat);
  rimCyl.position.set(11.05, 0.3, 0);
  rimCyl.castShadow = false;
  rimCyl.userData['outline'] = true;
  staticRaw.add(rimCyl);
  const waterCyl = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.02, 0.08, 8), fountainWaterMat);
  waterCyl.position.set(11.05, 0.46, 0);
  staticRaw.add(waterCyl);
  const fPed = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 0.85, 8), limestoneMat);
  fPed.position.set(11.05, 0.78, 0);
  staticRaw.add(fPed);
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.35, 0.24, 8), limestoneMat);
  fBowl.position.set(11.05, 1.24, 0);
  staticRaw.add(fBowl);
  const fFinial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), limestoneMat);
  fFinial.position.set(11.05, 1.54, 0);
  staticRaw.add(fFinial);

  // Twin front & rear carriage driveways aligned with x = +-13.5m
  for (const dx of [-13.5, 13.5]) {
    addBox(4.2, 0.06, 6.2, dx, 0.03, 19.9, asphaltMat, true, false);
    addBox(0.24, 0.08, 6.0, dx - 2.22, 0.04, 19.9, sidewalkMat, true, false);
    addBox(0.24, 0.08, 6.0, dx + 2.22, 0.04, 19.9, sidewalkMat, true, false);
  }

  // =========================================================================
  // 2. FIGURE-8 DOUBLE-COURTYARD MASSING (Y = 0..2.4m PLINTH + 4 STORIES 2.4..12.8m)
  // =========================================================================
  const addWingBlock = (x0: number, x1: number, z0: number, z1: number, topY = 12.8) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    // Rusticated granite ground/basement plinth (Y = 0..2.4m, +0.18m proud)
    addBox(w + 0.36, 2.4, d + 0.36, cx, 1.2, cz, plinthMat, true, true);
    addBox(w + 0.5, 0.16, d + 0.5, cx, 2.4, cz, limestoneMat, false, false);
    // Four full main stories (Y = 2.4..topY)
    addBox(w, topY - 2.4, d, cx, 2.4 + (topY - 2.4) * 0.5, cz, graniteMat, true, true);
    // Projecting stone belt courses between every floor (Y = 5.0, 7.6, 10.2)
    for (const by of [5.0, 7.6, 10.2]) {
      addBox(w + 0.32, 0.18, d + 0.32, cx, by, cz, limestoneMat, false, false);
    }
    // Deep projecting main roof cornice (+0.55m overhang) at topY
    addBox(w + 1.1, 0.34, d + 1.1, cx, topY - 0.12, cz, limestoneMat, true, false);
  };

  // Outer Perimeter Wings & Central Cross-Spine Wing
  addWingBlock(-25.0, 25.0, 10.8, 17.0, 12.8); // Front Wing
  addWingBlock(-25.0, 25.0, -17.0, -10.8, 12.8); // Rear Wing
  addWingBlock(-25.0, -18.8, -10.8, 10.8, 12.8); // West Wing
  addWingBlock(18.8, 25.0, -10.8, 10.8, 12.8); // East Wing
  addWingBlock(-3.3, 3.3, -10.8, 10.8, 12.8); // Central Cross-Spine Wing

  // 4 Projecting Corner Pavilions (8.4m x 8.4m, rising to y = 13.6m)
  const cornerCenters: [number, number][] = [
    [-21.9, 13.9],
    [21.9, 13.9],
    [-21.9, -13.9],
    [21.9, -13.9],
  ];
  for (const [px, pz] of cornerCenters) {
    addWingBlock(px - 4.2, px + 4.2, pz - 4.2, pz + 4.2, 13.6);
    // Stone parapet rail atop corner pavilion cornice
    addBox(8.7, 0.45, 8.7, px, 13.82, pz, limestoneMat, true, false);
  }

  // 4 Grand Central Entrance Pavilions (10.2m wide, rising to y = 14.0m)
  addWingBlock(-5.1, 5.1, 10.8, 18.6, 14.0); // North (+Z)
  addWingBlock(-5.1, 5.1, -18.6, -10.8, 14.0); // South (-Z)
  addWingBlock(-26.6, -18.8, -5.1, 5.1, 14.0); // West (-X)
  addWingBlock(18.8, 26.6, -5.1, 5.1, 14.0); // East (+X)

  // Sculpted Multi-Layer Triangular Pediments on all 4 Central Pavilions (ExtrudeGeometry + Acroterion Finial)
  const addSculptedPediment = (cx: number, cy: number, cz: number, span: number, height: number, rotY: number) => {
    const outer = new THREE.Shape();
    outer.moveTo(-span * 0.5, 0);
    outer.lineTo(span * 0.5, 0);
    outer.lineTo(0, height);
    outer.closePath();
    const outerGeo = new THREE.ExtrudeGeometry(outer, { depth: 0.72, bevelEnabled: false });
    outerGeo.translate(0, 0, -0.36);
    const outerMesh = new THREE.Mesh(outerGeo, limestoneMat);
    outerMesh.position.set(cx, cy, cz);
    outerMesh.rotation.y = rotY;
    outerMesh.castShadow = true;
    outerMesh.userData['outline'] = true;
    staticRaw.add(outerMesh);

    // Recessed tympanum inset
    const inner = new THREE.Shape();
    inner.moveTo(-span * 0.4, 0.16);
    inner.lineTo(span * 0.4, 0.16);
    inner.lineTo(0, height * 0.76);
    inner.closePath();
    const innerGeo = new THREE.ExtrudeGeometry(inner, { depth: 0.8, bevelEnabled: false });
    innerGeo.translate(0, 0, -0.4);
    const innerMesh = new THREE.Mesh(innerGeo, plinthMat);
    innerMesh.position.set(cx, cy, cz);
    innerMesh.rotation.y = rotY;
    staticRaw.add(innerMesh);

    // Stone acroterion finial at peak + upper entablature beam connecting columns beneath pediment
    addBox(0.55, 0.55, 0.55, cx, cy + height + 0.25, cz, limestoneMat, true, false);
    const entabBeam = addBox(9.6, 0.45, 1.0, cx, cy - 0.95, cz, limestoneMat, true, false);
    entabBeam.rotation.y = rotY;
    // Larger ornate centerpiece pavilion dormer centered directly behind pediment
    const dCenterX = cx - Math.sin(rotY) * 1.9;
    const dCenterZ = cz - Math.cos(rotY) * 1.9;
    const cDormer = addBox(1.8, 1.65, 1.2, dCenterX, cy + 1.95, dCenterZ, limestoneMat, true, false);
    cDormer.rotation.y = rotY;
    const cDormerCap = addBox(1.96, 0.28, 1.32, dCenterX, cy + 2.9, dCenterZ, copperMat, true, false);
    cDormerCap.rotation.y = rotY;
    const cDormerGlass = addBox(1.3, 1.2, 1.26, dCenterX, cy + 1.95, dCenterZ, glassMat, false, false);
    cDormerGlass.rotation.y = rotY;
  };
  addSculptedPediment(0, 14.0, 18.68, 9.2, 2.25, 0);
  addSculptedPediment(0, 14.0, -18.68, 9.2, 2.25, Math.PI);
  addSculptedPediment(-26.68, 14.0, 0, 9.2, 2.25, -Math.PI / 2);
  addSculptedPediment(26.68, 14.0, 0, 9.2, 2.25, Math.PI / 2);

  // =========================================================================
  // 3. MANSARD ROOFS, COPPER CUPOLAS & SCULPTED TWIN-FLUE CHIMNEYS
  // =========================================================================
  const addMansardAndCopper = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    yBot: number,
    yTop: number,
    inset: number,
  ) => {
    const hw0 = w * 0.5;
    const hd0 = d * 0.5;
    const hw1 = Math.max(0.6, hw0 - inset);
    const hd1 = Math.max(0.6, hd0 - inset);

    const p: [number, number, number][] = [
      [cx - hw0, yBot, cz + hd0],
      [cx + hw0, yBot, cz + hd0],
      [cx + hw0, yBot, cz - hd0],
      [cx - hw0, yBot, cz - hd0],
      [cx - hw1, yTop, cz + hd1],
      [cx + hw1, yTop, cz + hd1],
      [cx + hw1, yTop, cz - hd1],
      [cx - hw1, yTop, cz - hd1],
    ];
    const verts: number[] = [];
    const quad = (a: number, b: number, c: number, dIdx: number) => {
      const pa = p[a]!, pb = p[b]!, pc = p[c]!, pd = p[dIdx]!;
      verts.push(
        pa[0], pa[1], pa[2], pb[0], pb[1], pb[2], pc[0], pc[1], pc[2],
        pa[0], pa[1], pa[2], pc[0], pc[1], pc[2], pd[0], pd[1], pd[2],
      );
    };
    quad(0, 1, 5, 4);
    quad(2, 3, 7, 6);
    quad(3, 0, 4, 7);
    quad(1, 2, 6, 5);

    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    mGeo.computeVertexNormals();
    const mMesh = new THREE.Mesh(mGeo, mansardMat);
    mMesh.castShadow = true;
    mMesh.receiveShadow = true;
    mMesh.userData['outline'] = true;
    staticRaw.add(mMesh);

    // Pale zinc/stone corner hip ridges
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, yTop - yBot + 0.25, 0.16), zincRibMat);
        rib.position.set(cx + sx * (hw0 + hw1) * 0.5, (yBot + yTop) * 0.5, cz + sz * (hd0 + hd1) * 0.5);
        rib.rotation.z = sx * Math.atan2(inset, yTop - yBot);
        rib.rotation.x = -sz * Math.atan2(inset, yTop - yBot);
        staticRaw.add(rib);
      }
    }

    // Verdigris copper cresting trim rail + upper roof deck
    const cw = hw1 * 2;
    const cd = hd1 * 2;
    addBox(cw + 0.28, 0.24, cd + 0.28, cx, yTop + 0.12, cz, copperMat, true, false);
    addBox(cw + 0.36, 0.14, cd + 0.36, cx, yTop + 0.26, cz, copperSeamMat, false, false);

    // Standing-seam copper ridges
    const ribCount = Math.max(2, Math.floor(Math.max(cw, cd) / 2.0));
    for (let r = 1; r < ribCount; r++) {
      if (cw >= cd) {
        const rx = cx - hw1 + (r / ribCount) * cw;
        addBox(0.08, 0.06, cd, rx, yTop + 0.34, cz, copperSeamMat, false, false);
      } else {
        const rz = cz - hd1 + (r / ribCount) * cd;
        addBox(cw, 0.06, 0.08, cx, yTop + 0.34, rz, copperSeamMat, false, false);
      }
    }
  };

  addMansardAndCopper(0, 13.9, 50.2, 6.4, 12.8, 16.0, 1.45);
  addMansardAndCopper(0, -13.9, 50.2, 6.4, 12.8, 16.0, 1.45);
  addMansardAndCopper(-21.9, 0, 6.4, 21.8, 12.8, 16.0, 1.45);
  addMansardAndCopper(21.9, 0, 6.4, 21.8, 12.8, 16.0, 1.45);
  addMansardAndCopper(0, 0, 6.8, 21.8, 12.8, 16.0, 1.45);

  // 4 Corner Pavilions mansards + low domed octagonal verdigris copper cupolas
  for (const [px, pz] of cornerCenters) {
    addMansardAndCopper(px, pz, 8.6, 8.6, 13.6, 16.8, 1.65);
    const louverBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.42, 8), darkTunnelMat);
    louverBase.position.set(px, 17.25, pz);
    staticRaw.add(louverBase);
    const cupolaDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      copperMat,
    );
    cupolaDome.scale.set(1, 0.58, 1);
    cupolaDome.position.set(px, 17.44, pz);
    staticRaw.add(cupolaDome);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.9, 6), zincRibMat);
    finial.position.set(px, 18.75, pz);
    staticRaw.add(finial);
  }

  // 4 Center Pavilions mansards
  addMansardAndCopper(0, 14.7, 10.4, 8.0, 14.0, 17.6, 1.75);
  addMansardAndCopper(0, -14.7, 10.4, 8.0, 14.0, 17.6, 1.75);
  addMansardAndCopper(-22.7, 0, 8.0, 10.4, 14.0, 17.6, 1.75);
  addMansardAndCopper(22.7, 0, 8.0, 10.4, 14.0, 17.6, 1.75);

  // Raised glazed skylight monitors & rooftop HVAC penthouses on central spine
  for (const sz of [-6.0, 0, 6.0]) {
    addBox(2.2, 0.55, 3.2, 0, 16.55, sz, limestoneMat, true, false);
    addBox(1.9, 0.28, 2.9, 0, 16.92, sz, glassMat, false, false);
  }

  // 16 Sculpted Monumental Twin-Flue Stone Chimneys
  const chimneyCoords: [number, number, number][] = [
    [-23.6, 15.6, 17.0], [-20.2, 15.6, 17.0], [20.2, 15.6, 17.0], [23.6, 15.6, 17.0],
    [-23.6, -15.6, 17.0], [-20.2, -15.6, 17.0], [20.2, -15.6, 17.0], [23.6, -15.6, 17.0],
    [-2.0, 12.6, 17.8], [2.0, 12.6, 17.8], [-2.0, -12.6, 17.8], [2.0, -12.6, 17.8],
    [-2.0, 4.5, 16.2], [2.0, 4.5, 16.2], [-2.0, -4.5, 16.2], [2.0, -4.5, 16.2],
  ];
  for (const [cx, cz, baseY] of chimneyCoords) {
    addBox(1.1, 0.45, 0.82, cx, baseY + 0.22, cz, plinthMat, true, true);
    addBox(0.92, 2.0, 0.66, cx, baseY + 1.4, cz, limestoneMat, true, true);
    addBox(0.68, 1.5, 0.72, cx, baseY + 1.4, cz, plinthMat, false, false);
    addBox(1.18, 0.24, 0.9, cx, baseY + 2.52, cz, limestoneMat, true, false);
    addBox(0.28, 0.1, 0.28, cx - 0.22, baseY + 2.68, cz, darkTunnelMat, false, false);
    addBox(0.28, 0.1, 0.28, cx + 0.22, baseY + 2.68, cz, darkTunnelMat, false, false);
  }

  // =========================================================================
  // 4. GRAND MULTI-TIER CENTER PORTICOS, CORNER LOGGIAS & DIAMOND PLAZAS
  // =========================================================================
  const columnTransforms: THREE.Matrix4[] = [];
  const colCapTransforms: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const pushColumn = (x: number, y: number, z: number) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    columnTransforms.push(dummy.matrix.clone());

    dummy.position.set(x, y + 1.15, z);
    dummy.updateMatrix();
    colCapTransforms.push(dummy.matrix.clone());
    dummy.position.set(x, y - 1.15, z);
    dummy.updateMatrix();
    colCapTransforms.push(dummy.matrix.clone());
  };

  const balusterMatrices: THREE.Matrix4[] = [];
  const pushBaluster = (x: number, y: number, z: number) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balusterMatrices.push(dummy.matrix.clone());
  };

  const addGrandCenterPortico = (
    cx: number,
    cz: number,
    dirX: number,
    dirZ: number,
  ) => {
    const rightX = -dirZ;
    const rightZ = dirX;
    const pt = (fwd: number, side: number): [number, number] => [
      cx + dirX * fwd + rightX * side,
      cz + dirZ * fwd + rightZ * side,
    ];
    const rotY = Math.atan2(dirX, dirZ);

    // Lower 2-story projecting colonnaded portico (Y = 2.4..7.6m, +2.6m forward)
    const [pX, pZ] = pt(1.3, 0);
    const deck = addBox(8.2, 2.4, 2.6, pX, 1.2, pZ, plinthMat, true, true);
    deck.rotation.y = rotY;
    // Thick molded stone entablature (0.65m tall) + open 3-sided balustrade with instanced balusters
    const entab = addBox(8.4, 0.65, 2.75, pX, 7.28, pZ, limestoneMat, true, true);
    entab.rotation.y = rotY;
    const [railFX, railFZ] = pt(2.5, 0);
    const railFront = addBox(8.2, 0.14, 0.22, railFX, 8.08, railFZ, limestoneMat, true, false);
    railFront.rotation.y = rotY;
    for (let bSide = -3.8; bSide <= 3.81; bSide += 0.38) {
      const [bx, bz] = pt(2.5, bSide);
      pushBaluster(bx, 7.82, bz);
    }
    for (const side of [-4.0, 0, 4.0]) {
      const [bx, bz] = pt(2.5, side);
      const pier = addBox(0.32, 0.56, 0.32, bx, 7.86, bz, limestoneMat, false, false);
      pier.rotation.y = rotY;
    }
    for (const side of [-4.0, 4.0]) {
      const [rx, rz] = pt(1.3, side);
      const sideRail = addBox(0.22, 0.14, 2.4, rx, 8.08, rz, limestoneMat, true, false);
      sideRail.rotation.y = rotY;
      for (let f = 0.4; f <= 2.2; f += 0.45) {
        const [bx, bz] = pt(f, side);
        pushBaluster(bx, 7.82, bz);
      }
    }

    // Framed Grand Entrance Doorway (zero coplanar flicker: doors +0.04m proud, handles & bars +0.03m proud)
    const [fX, fZ] = pt(0.06, 0);
    const dFrame = addBox(3.3, 4.95, 0.12, fX, 4.88, fZ, limestoneMat, true, false);
    dFrame.rotation.y = rotY;
    const [dX, dZ] = pt(0.14, 0);
    const door = addBox(2.75, 3.6, 0.08, dX, 4.2, dZ, bronzeDoorMat, false, false);
    door.rotation.y = rotY;
    const [sX, sZ] = pt(0.19, 0);
    const centerStile = addBox(0.14, 3.6, 0.05, sX, 4.2, sZ, limestoneMat, false, false);
    centerStile.rotation.y = rotY;
    for (const hSide of [-0.22, 0.22]) {
      const [hx, hz] = pt(0.22, hSide);
      const handle = addBox(0.06, 0.42, 0.05, hx, 3.85, hz, brassMat, false, false);
      handle.rotation.y = rotY;
    }
    const transom = addBox(2.75, 0.95, 0.08, dX, 6.55, dZ, glassMat, false, false);
    transom.rotation.y = rotY;
    const transBar = addBox(2.75, 0.08, 0.06, sX, 6.55, sZ, mullionMat, false, false);
    transBar.rotation.y = rotY;

    // Lower portico columns + Upper loggia columns strictly aligned BETWEEN window bays (-3.4, -1.6, 1.6, 3.4)
    for (const side of [-3.45, -2.75, -1.45, 1.45, 2.75, 3.45]) {
      const [colX, colZ] = pt(2.25, side);
      pushColumn(colX, 3.7, colZ);
      pushColumn(colX, 6.3, colZ);
    }
    for (const side of [-4.45, -2.5, -0.55, 0.55, 2.5, 4.45]) {
      const [colX, colZ] = pt(0.55, side);
      pushColumn(colX, 8.9, colZ);
      pushColumn(colX, 11.5, colZ);
    }

    // Wide monumental 7.6m limestone staircase (strictly inside lot perimeter)
    for (let s = 0; s < 7; s++) {
      const t = s / 7;
      const stepH = 2.4 * (1 - t);
      const [sx, sz] = pt(2.7 + s * 0.22, 0);
      const step = addBox(7.6, stepH, 0.24, sx, stepH * 0.5, sz, limestoneMat, true, false);
      step.rotation.y = rotY;
    }

    // Tapered stepped stone cheek walls + lamp pedestals & Victorian globe lamps
    for (const side of [-4.05, 4.05]) {
      const [wx, wz] = pt(3.1, side);
      const cheek = addBox(0.55, 1.35, 1.2, wx, 0.675, wz, limestoneMat, true, false);
      cheek.rotation.y = rotY;
      const [px2, pz2] = pt(3.95, side);
      const ped = addBox(0.62, 0.92, 0.62, px2, 0.46, pz2, limestoneMat, true, false);
      ped.rotation.y = rotY;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.05, 8), ironMat);
      post.position.set(px2, 1.44, pz2);
      staticRaw.add(post);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), globeMat);
      globe.position.set(px2, 2.08, pz2);
      staticRaw.add(globe);
    }

    // Clean warm cream-limestone entrance plaza landing (zero terracotta tiles)
    const [lX, lZ] = pt(3.4, 0);
    const landing = addBox(9.4, 0.045, 1.8, lX, 0.0225, lZ, sidewalkMat, true, false);
    landing.rotation.y = rotY;
  };

  addGrandCenterPortico(0, 18.6, 0, 1);
  addGrandCenterPortico(0, -18.6, 0, -1);
  addGrandCenterPortico(-26.6, 0, -1, 0);
  addGrandCenterPortico(26.6, 0, 1, 0);

  // Corner Pavilion Projecting Ground Loggias (1.6m deep along lower level + instanced balusters)
  for (const [px, pz] of cornerCenters) {
    const sx = Math.sign(px);
    const sz = Math.sign(pz);
    addBox(5.2, 2.4, 1.6, px, 1.2, pz + sz * 4.9, plinthMat, true, true);
    addBox(5.4, 0.35, 1.75, px, 5.0, pz + sz * 4.9, limestoneMat, true, false);
    addBox(5.2, 0.14, 0.2, px, 5.64, pz + sz * 5.6, limestoneMat, true, false);
    for (let b = -2.4; b <= 2.41; b += 0.4) {
      pushBaluster(px + b, 5.38, pz + sz * 5.6);
    }
    for (const colOff of [-2.0, -1.3, 1.3, 2.0]) {
      pushColumn(px + colOff, 3.7, pz + sz * 5.4);
    }
    addBox(1.6, 2.4, 5.2, px + sx * 4.9, 1.2, pz, plinthMat, true, true);
    addBox(1.75, 0.35, 5.4, px + sx * 4.9, 5.0, pz, limestoneMat, true, false);
    addBox(0.2, 0.14, 5.2, px + sx * 5.6, 5.64, pz, limestoneMat, true, false);
    for (let b = -2.4; b <= 2.41; b += 0.4) {
      pushBaluster(px + sx * 5.6, 5.38, pz + b);
    }
    for (const colOff of [-2.0, -1.3, 1.3, 2.0]) {
      pushColumn(px + sx * 5.4, 3.7, pz + colOff);
    }
  }

  // True Deep Recessed Sally-Port Vehicle Tunnel Portals on North & South wings (x = +-13.5m)
  for (const ax of [-13.5, 13.5]) {
    for (const azSign of [1, -1]) {
      const plinthFaceZ = azSign * 17.18;
      const archZ = plinthFaceZ + azSign * 0.36; // +0.36m outward projection
      const tunnelZ = plinthFaceZ + azSign * 0.18; // +0.04m..+0.34m strictly proud of plinth wall
      // Ribbed satin-charcoal armored steel roll-up shutter raised partway over recessed dark tunnel shadow
      addBox(3.4, 2.38, 0.24, ax, 1.19, tunnelZ - azSign * 0.04, darkTunnelMat, false, false);
      addBox(3.32, 0.44, 0.26, ax, 2.26, tunnelZ + azSign * 0.02, doorSteelMat, false, false);
      for (const ry of [2.12, 2.24, 2.36]) {
        addBox(3.26, 0.03, 0.28, ax, ry, tunnelZ + azSign * 0.03, ironMat, false, false);
      }
      // Warm LED strip light bar visibly mounted under the stone portal lintel + asphalt threshold pad
      addBox(2.2, 0.07, 0.16, ax, 2.4, archZ - azSign * 0.04, tunnelLightMat, false, false);
      addBox(3.4, 0.062, 0.48, ax, 0.031, tunnelZ, asphaltMat, false, false);
      // Heavy molded limestone arch surround + projecting stepped keystone + twin PTZ dome cameras
      addBox(0.45, 2.48, 0.42, ax - 1.9, 1.24, archZ, limestoneMat, true, false);
      addBox(0.45, 2.48, 0.42, ax + 1.9, 1.24, archZ, limestoneMat, true, false);
      addBox(4.28, 0.44, 0.46, ax, 2.5, archZ, limestoneMat, true, false);
      addBox(0.55, 0.52, 0.54, ax, 2.6, archZ + azSign * 0.06, limestoneMat, true, false);
      for (const camOff of [-0.9, 0.9]) {
        const cam = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), ironMat);
        cam.position.set(ax + camOff, 2.42, archZ + azSign * 0.24);
        staticRaw.add(cam);
      }
    }
  }

  // =========================================================================
  // 5. GUARD BOOTHS, SCREENING PAVILION, ARMED GUARDS, ROOFTOP COMMS & TERRACES
  // =========================================================================
  // Modernized Front-Left Glass Security Screening Pavilion (x = -19.2, z = +19.5)
  addBox(5.4, 0.08, 3.6, -19.2, 0.04, 19.5, limestoneMat, true, false);
  addBox(5.0, 0.85, 0.14, -19.2, 0.5, 21.05, limestoneMat, true, true);
  addBox(5.0, 0.85, 0.14, -19.2, 0.5, 17.95, limestoneMat, true, true);
  addBox(0.14, 0.85, 3.0, -21.65, 0.5, 19.5, limestoneMat, true, true);
  addBox(0.14, 0.85, 3.0, -16.75, 0.5, 19.5, limestoneMat, true, true);
  for (const sx of [-21.6, -16.8]) {
    for (const sz of [18.0, 21.0]) {
      addBox(0.18, 2.7, 0.18, sx, 1.4, sz, ironMat, true, true);
    }
  }
  addBox(5.4, 0.24, 3.6, -19.2, 2.82, 19.5, limestoneMat, true, true);
  // Modern Federal Visitor Screening Interior: Conveyor Tunnel Arch X-Ray Scanner, Magnetometer, Check-In Desk & Officer
  addBox(1.4, 0.68, 0.72, -20.1, 0.42, 19.5, zincRibMat, false, false); // X-Ray base
  addBox(0.95, 0.54, 0.76, -20.1, 1.0, 19.5, zincRibMat, false, false); // X-Ray tunnel arch housing
  addBox(2.15, 0.08, 0.56, -20.1, 0.74, 19.5, ironMat, false, false); // Conveyor belt extending both sides
  addBox(0.05, 0.42, 0.54, -20.58, 0.96, 19.5, darkTunnelMat, false, false); // Lead curtain left
  addBox(0.05, 0.42, 0.54, -19.62, 0.96, 19.5, darkTunnelMat, false, false); // Lead curtain right
  addBox(0.32, 0.22, 0.04, -20.1, 1.14, 19.92, scanBlueMat, false, false); // X-Ray monitor
  // Walk-through magnetometer metal detector arch
  addBox(0.1, 2.05, 0.55, -18.85, 1.1, 19.5, ironMat, false, false);
  addBox(0.1, 2.05, 0.55, -17.95, 1.1, 19.5, ironMat, false, false);
  addBox(1.0, 0.16, 0.55, -18.4, 2.15, 19.5, ironMat, false, false);
  addBox(0.7, 0.05, 0.08, -18.4, 2.24, 19.75, readyGreenMat, false, false);
  // Check-in desk + dual monitors + seated screening officer
  addBox(1.1, 0.88, 0.48, -17.5, 0.52, 18.8, limestoneMat, false, false);
  addBox(0.28, 0.2, 0.04, -17.7, 1.08, 18.8, scanBlueMat, false, false);
  addBox(0.28, 0.2, 0.04, -17.3, 1.08, 18.8, scanBlueMat, false, false);
  const pavOfficer = buildSeatedBoothOfficer();
  pavOfficer.position.set(-17.5, 0.08, 18.3);
  group.add(pavOfficer);

  const addPavGlass = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), hollowGlassMat);
    p.position.set(x, y, z);
    p.rotation.y = ry;
    group.add(p);
  };
  addPavGlass(4.65, 1.75, -19.2, 1.82, 21.08, 0);
  addPavGlass(4.65, 1.75, -19.2, 1.82, 17.92, Math.PI);
  addPavGlass(2.85, 1.75, -21.68, 1.82, 19.5, -Math.PI / 2);
  addPavGlass(2.85, 1.75, -16.72, 1.82, 19.5, Math.PI / 2);

  // Symmetrical limestone floral urn planters flanking staircase, guard booths & screening pavilion
  for (const [ux, uz] of [
    [-4.8, 21.2], [4.8, 21.2],
    [-8.8, 19.2], [8.8, 19.2],
    [-22.3, 20.6], [-16.1, 20.6],
  ] as [number, number][]) {
    addBox(0.55, 0.52, 0.55, ux, 0.26, uz, limestoneMat, true, false);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), hedgeMat);
    bush.position.set(ux, 0.68, uz);
    staticRaw.add(bush);
    const bloom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), floralMat);
    bloom.position.set(ux, 0.85, uz);
    staticRaw.add(bloom);
  }

  // Symmetrical teak-and-iron park benches placed STRICTLY IN FRONT of boxwood hedges facing sidewalk (z = 21.15m)
  for (const side of [-1, 1]) {
    const bx = side * 7.2;
    addBox(1.6, 0.08, 0.52, bx, 0.45, 21.15, teakMat, false, false);
    addBox(1.6, 0.42, 0.08, bx, 0.72, 20.91, teakMat, false, false);
    addBox(0.08, 0.45, 0.5, bx - 0.7, 0.225, 21.15, ironMat, false, false);
    addBox(0.08, 0.45, 0.5, bx + 0.7, 0.225, 21.15, ironMat, false, false);
  }
  for (const lx of [-25.5, -17.0, -5.8, 5.8, 17.0, 25.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 2.35, 8), ironMat);
    post.position.set(lx, 1.18, 21.25);
    staticRaw.add(post);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), globeMat);
    globe.position.set(lx, 2.45, 21.25);
    staticRaw.add(globe);
  }

  // Hollow White Neoclassical Guard Booths (x = +-10.2, z = 19.2) + Driveway Boom Arms & Badge Readers
  for (const gx of [-10.2, 10.2]) {
    addBox(1.85, 0.08, 1.85, gx, 0.04, 19.2, limestoneMat, true, false);
    addBox(1.75, 0.9, 0.12, gx, 0.5, 20.02, limestoneMat, true, true);
    addBox(1.75, 0.9, 0.12, gx, 0.5, 18.38, limestoneMat, true, true);
    addBox(0.12, 0.9, 1.52, gx - 0.82, 0.5, 19.2, limestoneMat, true, true);
    addBox(0.12, 0.9, 1.52, gx + 0.82, 0.5, 19.2, limestoneMat, true, true);
    for (const sx of [-0.82, 0.82]) {
      for (const sz of [-0.82, 0.82]) {
        addBox(0.14, 1.35, 0.14, gx + sx, 1.6, 19.2 + sz, limestoneMat, false, false);
      }
    }
    // Hollow interior: desk, blue monitor & seated Secret Service officer on swivel chair
    addBox(0.95, 0.06, 0.38, gx, 0.92, 19.52, ironMat, false, false);
    addBox(0.32, 0.22, 0.04, gx, 1.08, 19.62, scanBlueMat, false, false);
    const boothOfficer = buildSeatedBoothOfficer();
    boothOfficer.position.set(gx, 0.08, 19.05);
    group.add(boothOfficer);
    addPavGlass(1.5, 1.25, gx, 1.6, 20.04, 0);
    addPavGlass(1.5, 1.25, gx, 1.6, 18.36, Math.PI);
    addPavGlass(1.5, 1.25, gx - 0.84, 1.6, 19.2, -Math.PI / 2);
    addPavGlass(1.5, 1.25, gx + 0.84, 1.6, 19.2, Math.PI / 2);

    addBox(2.05, 0.18, 2.05, gx, 2.32, 19.2, limestoneMat, true, false);
    const hip = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.65, 4), mansardMat);
    hip.rotation.y = Math.PI / 4;
    hip.position.set(gx, 2.72, 19.2);
    staticRaw.add(hip);

    // Compact motorized boom barrier arm + biometric badge reader beside driveway
    const dirToDrive = gx < 0 ? -1 : 1;
    const pedX = gx + dirToDrive * 1.15;
    addBox(0.28, 0.96, 0.28, pedX, 0.48, 19.6, ironMat, false, false);
    addBox(0.32, 0.08, 0.32, pedX, 1.0, 19.6, safetyYellowMat, false, false);
    for (let s = 0; s < 6; s++) {
      addBox(0.55, 0.07, 0.05, pedX + dirToDrive * (0.45 + s * 0.55), 0.88, 19.6, s % 2 === 0 ? boomRedMat : limestoneMat, false, false);
    }
    addBox(0.06, 1.05, 0.06, pedX, 0.525, 20.15, ironMat, false, false);
    addBox(0.14, 0.16, 0.1, pedX, 1.06, 20.15, safetyYellowMat, false, false);
  }

  // Modern Federal Rooftop Security & Comms Suite (2 geodesic radomes, 2 encrypted masts, 4 corner PTZ cameras)
  for (const rx of [-11.0, 11.0]) {
    addBox(2.0, 0.24, 2.0, rx, 16.45, -13.9, plinthMat, false, false);
    const radome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), limestoneMat);
    radome.position.set(rx, 17.25, -13.9);
    radome.castShadow = false;
    staticRaw.add(radome);

    addBox(0.5, 0.3, 0.5, rx, 16.45, 13.9, plinthMat, false, false);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 2.6, 8), steelMat);
    mast.position.set(rx, 17.85, 13.9);
    staticRaw.add(mast);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), beaconRedMat);
    beacon.position.set(rx, 19.2, 13.9);
    staticRaw.add(beacon);
  }
  for (const [cx, cz] of [
    [-25.6, 17.6], [25.6, 17.6], [-25.6, -17.6], [25.6, -17.6],
  ] as [number, number][]) {
    addBox(0.14, 0.12, 0.28, cx, 13.2, cz, ironMat, false, false);
    const ptz = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), limestoneMat);
    ptz.position.set(cx, 13.1, cz);
    staticRaw.add(ptz);
  }

  // 4 Articulated Secret Service Guards (2 Tactical Rifle Sentries + 2 Uniformed Stair Officers)
  const guardPivots: { pivot: THREE.Group; phase: number }[] = [];
  const addSentryGuard = (x: number, y: number, z: number, yaw: number, tactical: boolean, phase: number) => {
    if (tactical) {
      const built = buildArmedTacticalGuard();
      built.group.position.set(x, y, z);
      built.group.rotation.y = yaw;
      group.add(built.group);
      guardPivots.push({ pivot: built.upperBody, phase });
      return;
    }
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    g.userData['dynamic'] = true;

    for (const lx of [-0.09, 0.09]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.76, 0.15), navyGuardMat);
      leg.position.set(lx, 0.38, 0);
      g.add(leg);
    }
    const upper = new THREE.Group();
    upper.position.set(0, 0.78, 0);
    upper.userData['dynamic'] = true;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.5, 0.22), navyGuardMat);
    torso.position.set(0, 0.25, 0);
    upper.add(torso);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.19, 0.18), skinGuardMat);
    head.position.set(0, 0.6, 0);
    upper.add(head);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.22), limestoneMat);
    cap.position.set(0, 0.71, 0);
    upper.add(cap);
    g.add(upper);
    group.add(g);
    guardPivots.push({ pivot: upper, phase });
  };
  addSentryGuard(-10.2, 0.04, 21.05, 0, true, 0);
  addSentryGuard(10.2, 0.04, 21.05, 0, true, 1.8);
  addSentryGuard(-3.6, 2.4, 20.8, 0, false, 0.9);
  addSentryGuard(3.6, 2.4, 20.8, 0, false, 2.7);

  // Multi-cluster lush shade trees (2-3 spheres per tree, castShadow = false, zero outlines)
  for (const [tx, tz, sc] of [
    [-28.2, 19.5, 1.15], [28.2, 19.5, 1.15],
    [-28.2, -19.5, 1.2], [28.2, -19.5, 1.2],
    [-28.4, 8.8, 1.05], [28.4, 8.8, 1.05],
    [-28.4, -8.8, 1.05], [28.4, -8.8, 1.05],
  ] as [number, number, number][]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.24 * sc, 1.6 * sc, 7), trunkMat);
    trunk.position.set(tx, 0.8 * sc, tz);
    trunk.castShadow = false;
    staticRaw.add(trunk);
    for (const [ox, oy, oz, r] of [
      [0, 2.35, 0, 1.15],
      [0.55, 2.05, 0.35, 0.82],
      [-0.5, 2.1, -0.3, 0.86],
    ] as [number, number, number, number][]) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * sc, 1), canopyMat);
      c.position.set(tx + ox * sc, oy * sc, tz + oz * sc);
      c.castShadow = false;
      c.receiveShadow = true;
      staticRaw.add(c);
    }
  }

  // =========================================================================
  // 6. INSTANCED WINDOWS, PEDIMENTS, COLUMNS, MODILLIONS, RIBS, DORMERS & FENCE
  // =========================================================================
  const windowMatrices: THREE.Matrix4[] = [];
  const baseWinMatrices: THREE.Matrix4[] = [];
  const triPedMatrices: THREE.Matrix4[] = [];
  const segLintMatrices: THREE.Matrix4[] = [];
  const dormerMatrices: THREE.Matrix4[] = [];
  const modillionMatrices: THREE.Matrix4[] = [];
  const ribMatrices: THREE.Matrix4[] = [];
  const picketMatrices: THREE.Matrix4[] = [];
  const bollardMatrices: THREE.Matrix4[] = [];
  const hedgeMatrices: THREE.Matrix4[] = [];

  const pushM = (arr: THREE.Matrix4[], x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    arr.push(dummy.matrix.clone());
  };

  const storyYs = [3.7, 6.3, 8.9, 11.5];
  const northSouthXs = [-23.4, -21.9, -20.4, -16.8, -14.8, -12.2, -10.2, -8.0, -3.4, -1.6, 1.6, 3.4, 8.0, 10.2, 12.2, 14.8, 16.8, 20.4, 21.9, 23.4];

  for (const wx of northSouthXs) {
    const isCenter = Math.abs(wx) < 4.5;
    const isCorner = Math.abs(wx) > 18.0;
    const zF = isCenter ? 18.64 : isCorner ? 18.14 : 17.04;
    const zB = -zF;

    // Basement window (Y = 1.25m)
    if (Math.abs(Math.abs(wx) - 13.5) > 1.8) {
      pushM(baseWinMatrices, wx, 1.25, zF + 0.18, 0, 0, 0);
      pushM(baseWinMatrices, wx, 1.25, zB - 0.18, 0, Math.PI, 0);
    }

    // 4 main stories + alternating triangular pediments (floors 2 & 4) / segmental lintels (floors 1 & 3)
    for (let sIdx = 0; sIdx < storyYs.length; sIdx++) {
      const sy = storyYs[sIdx]!;
      pushM(windowMatrices, wx, sy, zF, 0, 0, 0);
      pushM(windowMatrices, wx, sy, zB, 0, Math.PI, 0);
      if (sIdx === 1 || sIdx === 3) {
        pushM(triPedMatrices, wx, sy + 0.96, zF + 0.04, 0, 0, 0);
        pushM(triPedMatrices, wx, sy + 0.96, zB - 0.04, 0, Math.PI, 0);
      } else {
        pushM(segLintMatrices, wx, sy + 0.94, zF + 0.04, 0, 0, 0);
        pushM(segLintMatrices, wx, sy + 0.94, zB - 0.04, 0, Math.PI, 0);
      }
      // Engaged stacked pilasters between EVERY window bay on wings & corner flanks
      if (!isCenter && wx < 23.0) {
        pushColumn(wx + 0.95, sy, zF + 0.1);
        pushColumn(wx + 0.95, sy, zB - 0.1);
      }
    }

    // Dormer & mansard rib
    const dY = isCenter ? 15.6 : isCorner ? 15.0 : 14.2;
    const tilt = Math.atan2(1.45, 3.2);
    pushM(dormerMatrices, wx, dY, zF - 0.65, 0, 0, 0);
    pushM(dormerMatrices, wx, dY, zB + 0.65, 0, Math.PI, 0);
    pushM(ribMatrices, wx + 0.9, dY, zF - 0.72, -tilt, 0, 0);
    pushM(ribMatrices, wx + 0.9, dY, zB + 0.72, tilt, 0, 0);
    pushM(modillionMatrices, wx, 12.6, zF + 0.35, 0, 0, 0);
    pushM(modillionMatrices, wx, 12.6, zB - 0.35, 0, Math.PI, 0);
  }

  // East/West outer facades
  const eastWestZs = [-15.4, -13.9, -12.4, -8.6, -6.6, -3.4, -1.6, 1.6, 3.4, 6.6, 8.6, 12.4, 13.9, 15.4];
  for (const wz of eastWestZs) {
    const isCenter = Math.abs(wz) < 4.5;
    const isCorner = Math.abs(wz) > 10.5;
    const xE = isCenter ? 26.64 : isCorner ? 26.14 : 25.04;
    const xW = -xE;

    pushM(baseWinMatrices, xE + 0.18, 1.25, wz, 0, Math.PI / 2, 0);
    pushM(baseWinMatrices, xW - 0.18, 1.25, wz, 0, -Math.PI / 2, 0);

    for (let sIdx = 0; sIdx < storyYs.length; sIdx++) {
      const sy = storyYs[sIdx]!;
      pushM(windowMatrices, xE, sy, wz, 0, Math.PI / 2, 0);
      pushM(windowMatrices, xW, sy, wz, 0, -Math.PI / 2, 0);
      if (sIdx === 1 || sIdx === 3) {
        pushM(triPedMatrices, xE + 0.04, sy + 0.96, wz, 0, Math.PI / 2, 0);
        pushM(triPedMatrices, xW - 0.04, sy + 0.96, wz, 0, -Math.PI / 2, 0);
      } else {
        pushM(segLintMatrices, xE + 0.04, sy + 0.94, wz, 0, Math.PI / 2, 0);
        pushM(segLintMatrices, xW - 0.04, sy + 0.94, wz, 0, -Math.PI / 2, 0);
      }
      if (!isCenter && wz < 15.0) {
        pushColumn(xE + 0.1, sy, wz + 0.95);
        pushColumn(xW - 0.1, sy, wz + 0.95);
      }
    }

    const dY = isCenter ? 15.6 : isCorner ? 15.0 : 14.2;
    const tilt = Math.atan2(1.45, 3.2);
    pushM(dormerMatrices, xE - 0.65, dY, wz, 0, Math.PI / 2, 0);
    pushM(dormerMatrices, xW + 0.65, dY, wz, 0, -Math.PI / 2, 0);
    pushM(ribMatrices, xE - 0.72, dY, wz + 0.9, 0, 0, tilt);
    pushM(ribMatrices, xW + 0.72, dY, wz + 0.9, 0, 0, -tilt);
    pushM(modillionMatrices, xE + 0.35, 12.6, wz, 0, Math.PI / 2, 0);
    pushM(modillionMatrices, xW - 0.35, 12.6, wz, 0, -Math.PI / 2, 0);
  }

  // Interior Courtyard 4-story windows
  for (const cxSign of [-1, 1]) {
    const innerSpineX = cxSign * 3.34;
    const outerWingX = cxSign * 18.76;
    const rotSpine = cxSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    const rotWing = -rotSpine;
    for (const wz of [-8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4]) {
      for (const sy of storyYs) {
        pushM(windowMatrices, innerSpineX, sy, wz, 0, rotSpine, 0);
        pushM(windowMatrices, outerWingX, sy, wz, 0, rotWing, 0);
      }
    }
    for (const wx of [6.0, 9.2, 12.4, 15.6]) {
      for (const sy of storyYs) {
        pushM(windowMatrices, cxSign * wx, sy, 10.76, 0, Math.PI, 0);
        pushM(windowMatrices, cxSign * wx, sy, -10.76, 0, 0, 0);
      }
    }
  }

  // Iron perimeter fence pickets & continuous boxwood hedges (cleared around screening pavilion & urn planters)
  for (let px = -27.2; px <= 27.2; px += 0.45) {
    if (Math.abs(px) < 4.4 || (Math.abs(px) > 11.3 && Math.abs(px) < 15.7)) continue;
    const inPavilion = px >= -22.3 && px <= -16.1;
    const nearUrn = Math.abs(Math.abs(px) - 8.8) < 0.55;
    if (!inPavilion && !nearUrn) {
      pushM(picketMatrices, px, 0.72, 19.7);
    }
    pushM(picketMatrices, px, 0.72, -19.7);
  }
  for (let hx = -27.0; hx <= 27.0; hx += 0.72) {
    if (Math.abs(hx) < 4.6 || (Math.abs(hx) > 11.1 && Math.abs(hx) < 15.9)) continue;
    const inPavilion = hx >= -22.4 && hx <= -16.0;
    if (!inPavilion) {
      pushM(hedgeMatrices, hx, 0.36, 20.25);
    }
    pushM(hedgeMatrices, hx, 0.36, -20.25);
  }
  for (const bx of [-15.8, -11.2, 11.2, 15.8]) {
    for (const bz of [17.8, 19.0, 20.2, 21.4]) {
      pushM(bollardMatrices, bx, 0.42, bz);
    }
  }

  const makeInst = (geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[]) => {
    const inst = new THREE.InstancedMesh(geo, mat, list.length);
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      inst.setMatrixAt(i, list[i]!);
    }
    group.add(inst);
    return inst;
  };

  makeInst(new THREE.BoxGeometry(0.98, 1.72, 0.08), limestoneMat, windowMatrices);
  makeInst(new THREE.BoxGeometry(0.76, 1.5, 0.1), glassMat, windowMatrices);
  makeInst(new THREE.BoxGeometry(0.06, 1.48, 0.115), mullionMat, windowMatrices);
  makeInst(new THREE.BoxGeometry(0.76, 0.06, 0.115), mullionMat, windowMatrices);
  makeInst(new THREE.BoxGeometry(1.12, 0.14, 0.18), limestoneMat, baseWinMatrices);
  makeInst(new THREE.BoxGeometry(0.95, 0.95, 0.1), limestoneMat, baseWinMatrices);
  makeInst(new THREE.BoxGeometry(0.72, 0.72, 0.12), glassMat, baseWinMatrices);

  // Alternating triangular pediments & segmental lintels
  const triShape = new THREE.Shape();
  triShape.moveTo(-0.56, 0);
  triShape.lineTo(0.56, 0);
  triShape.lineTo(0, 0.34);
  triShape.closePath();
  const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.18, bevelEnabled: false });
  triGeo.translate(0, 0, -0.09);
  makeInst(triGeo, limestoneMat, triPedMatrices);
  makeInst(new THREE.BoxGeometry(1.12, 0.22, 0.18), limestoneMat, segLintMatrices);

  // Columns + caps/plinths + balusters
  makeInst(new THREE.CylinderGeometry(0.14, 0.16, 2.35, 8), limestoneMat, columnTransforms);
  makeInst(new THREE.BoxGeometry(0.38, 0.22, 0.38), limestoneMat, colCapTransforms);
  makeInst(new THREE.CylinderGeometry(0.055, 0.065, 0.44, 6), limestoneMat, balusterMatrices);

  // 3D Sculpted Mansard Dormers (copper cap translated to VERY TOP of frame so glass is 100% clear)
  const dormerCapGeo = new THREE.BoxGeometry(1.06, 0.22, 0.84);
  dormerCapGeo.translate(0, 0.77, 0);
  makeInst(new THREE.BoxGeometry(0.96, 1.32, 0.74), limestoneMat, dormerMatrices);
  makeInst(dormerCapGeo, copperMat, dormerMatrices);
  makeInst(new THREE.BoxGeometry(0.64, 0.96, 0.78), glassMat, dormerMatrices);

  // Modillion cornice brackets, standing-seam ribs, pickets, bollards & hedges
  makeInst(new THREE.BoxGeometry(0.18, 0.24, 0.36), limestoneMat, modillionMatrices);
  makeInst(new THREE.BoxGeometry(0.08, 3.25, 0.08), zincRibMat, ribMatrices);
  makeInst(new THREE.BoxGeometry(0.04, 0.65, 0.04), ironMat, picketMatrices);
  makeInst(new THREE.CylinderGeometry(0.1, 0.12, 0.84, 8), ironMat, bollardMatrices);
  makeInst(new THREE.BoxGeometry(0.75, 0.65, 0.75), hedgeMat, hedgeMatrices);

  // =========================================================================
  // 7. BATCH STATIC ARCHITECTURE + INK OUTLINES (thresholdAngle = 30)
  // =========================================================================
  const inkPositions: number[] = [];
  const tempV = new THREE.Vector3();
  staticRaw.updateMatrixWorld(true);
  staticRaw.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.userData['outline'] === true) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 30);
      const pos = edges.getAttribute('position');
      if (pos) {
        for (let i = 0; i < pos.count; i++) {
          tempV.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
          inkPositions.push(tempV.x, tempV.y, tempV.z);
        }
      }
      edges.dispose();
    }
  });

  const optimized = optimizeStaticGroup(staticRaw);
  staticRaw.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.geometry.dispose();
  });
  group.add(optimized);

  if (inkPositions.length > 0) {
    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
    const inkLines = new THREE.LineSegments(inkGeo, inkMat);
    inkLines.castShadow = false;
    group.add(inkLines);
  }

  let eeobElapsed = 0;
  group.userData['securityController'] = {
    update(dt: number) {
      eeobElapsed += dt;
      for (let i = 0; i < guardPivots.length; i++) {
        const gp = guardPivots[i]!;
        gp.pivot.rotation.y = Math.sin(eeobElapsed * 0.85 + gp.phase) * 0.25;
      }
      beaconRedMat.emissiveIntensity = 0.6 + 0.6 * Math.sin(eeobElapsed * 3.5);
    },
  };

  return { group };
}
