import * as THREE from 'three';
import { optimizeStaticGroup } from '../../assets/GeometryOptimizer';

export interface PresidentialLimousineInstance {
  group: THREE.Group;
  update(elapsed: number, distanceMeters?: number): void;
}

/**
 * Builds the US Presidential State Car ("The Beast" / Cadillac One) in clean local coordinates:
 * +Z = front, -Z = rear, y = 0 = ground contact plane.
 * Dimensions: 4.60m L x 1.72m W (lower body) x 1.42m H; wheelbase 3.10m.
 * Uses low-metalness sunlit Urbania materials so obsidian paint, chrome, gold, and glass read crisply without an envMap.
 */
export function createPresidentialLimousine(): PresidentialLimousineInstance {
  const group = new THREE.Group();
  const staticRaw = new THREE.Group();

  // Sunlit Urbania Material Palette (low metalness for bright non-envMap readability)
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2a313c, roughness: 0.45, metalness: 0.06 });
  const valanceMat = new THREE.MeshStandardMaterial({ color: 0x171b21, roughness: 0.72, metalness: 0.04 });
  const grilleCavityMat = new THREE.MeshStandardMaterial({ color: 0x171b21, roughness: 0.65, metalness: 0.06 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe8eef5, roughness: 0.25, metalness: 0.14 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe4ebf2, roughness: 0.26, metalness: 0.14 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c550, roughness: 0.3, metalness: 0.14 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x466780, roughness: 0.16, metalness: 0.06 });
  const glassHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x8eb7d4,
    roughness: 0.12,
    metalness: 0.04,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.85, metalness: 0.02 });
  const navySealMat = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.5, metalness: 0.04 });
  const ledHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfff9e8,
    emissive: 0xfff9e8,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const drlBladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 1.0,
    roughness: 0.18,
  });
  const tailLedMat = new THREE.MeshStandardMaterial({
    color: 0xe02828,
    emissive: 0xe02828,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const brakeLedMat = new THREE.MeshStandardMaterial({
    color: 0xe03131,
    emissive: 0xe03131,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.72, metalness: 0.02 });
  const flagRedMat = new THREE.MeshStandardMaterial({ color: 0xc8342d, roughness: 0.7, metalness: 0.02 });
  const flagBlueMat = new THREE.MeshStandardMaterial({ color: 0x1a2b4c, roughness: 0.7, metalness: 0.02 });
  const inkMat = new THREE.LineBasicMaterial({
    color: 0x2c2824,
    opacity: 0.65,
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
    outline = false,
    castShadow = true,
    parent: THREE.Group = staticRaw,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    m.userData['outline'] = outline;
    parent.add(m);
    return m;
  };

  // =========================================================================
  // 1. LOWER BODY CHASSIS (width 1.72m, y = 0.30..0.86m, length 4.54m)
  // =========================================================================
  // Side profile in XY (Shape X = Z, Shape Y = Y), extruded 1.72m along X then centered
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-2.26, 0.3);
  lowerShape.lineTo(2.28, 0.3);
  lowerShape.lineTo(2.28, 0.75); // Front fascia top
  lowerShape.lineTo(1.02, 0.86); // Cowl base (1.26m sculpted hood)
  lowerShape.lineTo(-1.3, 0.86); // Beltline (2.32m extended cabin)
  lowerShape.lineTo(-2.26, 0.81); // Rear trunk deck (0.96m long)
  lowerShape.closePath();

  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: 1.72,
    bevelEnabled: false,
  });
  lowerGeo.translate(0, 0, -0.86);
  lowerGeo.rotateY(-Math.PI / 2); // Shape X -> +Z (front), Extrude Z -> X
  const lowerBody = new THREE.Mesh(lowerGeo, bodyMat);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  lowerBody.userData['outline'] = true;
  staticRaw.add(lowerBody);

  // Subtle raised hood power-dome crease & integrated rear trunk lip spoiler
  const hoodDome = addBox(0.76, 0.032, 1.12, 0, 0.822, 1.62, bodyMat, true);
  hoodDome.rotation.x = 0.088;
  addBox(1.56, 0.045, 0.1, 0, 0.835, -2.21, bodyMat, true);

  // Protruding contoured front & rear bumpers (+0.06m proud) + dark valances
  addBox(1.74, 0.17, 0.12, 0, 0.37, 2.29, bodyMat, true);
  addBox(1.7, 0.075, 0.14, 0, 0.255, 2.28, valanceMat, true);
  addBox(1.72, 0.024, 0.03, 0, 0.285, 2.355, chromeMat, false, false);
  // Recessed lower air intake slot + corner LED fog-light strips
  addBox(0.96, 0.065, 0.03, 0, 0.35, 2.34, grilleCavityMat, false, false);
  for (const side of [-1, 1]) {
    addBox(0.18, 0.03, 0.03, side * 0.68, 0.35, 2.345, drlBladeMat, false, false);
  }

  addBox(1.72, 0.18, 0.12, 0, 0.375, -2.28, bodyMat, true);
  addBox(1.66, 0.075, 0.14, 0, 0.255, -2.27, valanceMat, true);

  // Proud horizontal chrome beltline & lower chrome rocker-panel trim strips
  for (const side of [-1, 1]) {
    addBox(0.022, 0.028, 2.34, side * 0.865, 0.848, -0.14, chromeMat, false, false);
    addBox(0.024, 0.034, 2.2, side * 0.868, 0.325, 0.0, chromeMat, false, false);
  }

  // Sculpted protruding wheel-arch fender flares & dark recessed wheel-well backing boxes
  for (const wz of [1.55, -1.55]) {
    for (const side of [-1, 1]) {
      addBox(0.32, 0.4, 0.78, side * 0.71, 0.42, wz, valanceMat, false, false);
      const flare = new THREE.Mesh(
        new THREE.TorusGeometry(0.39, 0.038, 6, 16, Math.PI),
        bodyMat,
      );
      flare.rotation.y = Math.PI / 2;
      flare.position.set(side * 0.855, 0.34, wz);
      flare.userData['outline'] = true;
      staticRaw.add(flare);
    }
  }

  // =========================================================================
  // 2. TAPERED UPPER GREENHOUSE CABIN (Tumblehome: 1.54m base -> 1.38m roof)
  // =========================================================================
  const bHW = 0.77; // bottom half-width (1.54m)
  const tHW = 0.69; // roof half-width (1.38m)
  const y0 = 0.86;
  const y1 = 1.4;
  const zFB = 1.02; // front windshield base
  const zFT = 0.58; // front windshield top
  const zRT = -0.94; // rear glass top
  const zRB = -1.3; // rear glass base

  const cabinV = {
    flb: [bHW, y0, zFB] as [number, number, number],
    frb: [-bHW, y0, zFB] as [number, number, number],
    flt: [tHW, y1, zFT] as [number, number, number],
    frt: [-tHW, y1, zFT] as [number, number, number],
    rlt: [tHW, y1, zRT] as [number, number, number],
    rrt: [-tHW, y1, zRT] as [number, number, number],
    rlb: [bHW, y0, zRB] as [number, number, number],
    rrb: [-bHW, y0, zRB] as [number, number, number],
  };

  {
    const pos: number[] = [];
    const pushQuad = (a: number[], b: number[], c: number[], d: number[]) => {
      pos.push(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, c[0]!, c[1]!, c[2]!);
      pos.push(a[0]!, a[1]!, a[2]!, c[0]!, c[1]!, c[2]!, d[0]!, d[1]!, d[2]!);
    };

    // Roof (+Y), Front windshield (+Z), Rear glass (-Z), Left (+X), Right (-X), Bottom (-Y)
    pushQuad(cabinV.flt, cabinV.rlt, cabinV.rrt, cabinV.frt);
    pushQuad(cabinV.flb, cabinV.frb, cabinV.frt, cabinV.flt);
    pushQuad(cabinV.rrb, cabinV.rlb, cabinV.rlt, cabinV.rrt);
    pushQuad(cabinV.rlb, cabinV.flb, cabinV.flt, cabinV.rlt);
    pushQuad(cabinV.frb, cabinV.rrb, cabinV.rrt, cabinV.frt);
    pushQuad(cabinV.rlb, cabinV.rrb, cabinV.frb, cabinV.flb);

    const cabinGeo = new THREE.BufferGeometry();
    cabinGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    cabinGeo.computeVertexNormals();
    const cabinMesh = new THREE.Mesh(cabinGeo, bodyMat);
    cabinMesh.castShadow = true;
    cabinMesh.receiveShadow = true;
    cabinMesh.userData['outline'] = true;
    staticRaw.add(cabinMesh);
  }

  // Subtle sculpted roof crown, twin longitudinal roof rails & rear shark-fin satcom dome
  addBox(1.24, 0.025, 1.42, 0, 1.412, -0.18, bodyMat, true);
  for (const side of [-1, 1]) {
    addBox(0.032, 0.02, 1.38, side * 0.56, 1.425, -0.18, chromeMat, false, false);
  }
  const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.11, 4), bodyMat);
  sharkFin.scale.set(0.55, 1, 1.55);
  sharkFin.position.set(0, 1.47, -0.78);
  sharkFin.userData['outline'] = true;
  staticRaw.add(sharkFin);

  // =========================================================================
  // 3. EXACT INSET TRAPEZOIDAL WINDSHIELD, REAR GLASS, 3-BAY SIDE WINDOWS & DOORS
  // =========================================================================
  const addFaceQuad = (
    pBL: [number, number, number],
    pBR: [number, number, number],
    pTR: [number, number, number],
    pTL: [number, number, number],
    u0: number,
    u1: number,
    v0: number,
    v1: number,
    normalOffset: number,
    mat: THREE.Material,
    skewTopU = 0,
  ) => {
    const ux = pBR[0] - pBL[0];
    const uy = pBR[1] - pBL[1];
    const uz = pBR[2] - pBL[2];
    const vx = pTL[0] - pBL[0];
    const vy = pTL[1] - pBL[1];
    const vz = pTL[2] - pBL[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx = (nx / nLen) * normalOffset;
    ny = (ny / nLen) * normalOffset;
    nz = (nz / nLen) * normalOffset;

    const bilerp = (u: number, v: number): [number, number, number] => {
      const bx = pBL[0] + (pBR[0] - pBL[0]) * u;
      const by = pBL[1] + (pBR[1] - pBL[1]) * u;
      const bz = pBL[2] + (pBR[2] - pBL[2]) * u;
      const tx = pTL[0] + (pTR[0] - pTL[0]) * u;
      const ty = pTL[1] + (pTR[1] - pTL[1]) * u;
      const tz = pTL[2] + (pTR[2] - pTL[2]) * u;
      return [
        bx + (tx - bx) * v + nx,
        by + (ty - by) * v + ny,
        bz + (tz - bz) * v + nz,
      ];
    };

    const q0 = bilerp(u0, v0);
    const q1 = bilerp(u1, v0);
    const q2 = bilerp(u1 + skewTopU, v1);
    const q3 = bilerp(u0 + skewTopU, v1);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          q0[0], q0[1], q0[2], q1[0], q1[1], q1[2], q2[0], q2[1], q2[2],
          q0[0], q0[1], q0[2], q2[0], q2[1], q2[2], q3[0], q3[1], q3[2],
        ],
        3,
      ),
    );
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    staticRaw.add(mesh);
  };

  // Front Windshield (trapezoidal inset inside A-pillars & roofline)
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.06, 0.94, 0.07, 0.93, 0.008, chromeMat);
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.072, 0.928, 0.085, 0.915, 0.01, valanceMat);
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.085, 0.915, 0.1, 0.9, 0.012, glassMat);
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.24, 0.3, 0.14, 0.86, 0.015, glassHighlightMat, 0.07);
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.56, 0.6, 0.14, 0.86, 0.015, glassHighlightMat, 0.07);

  // Twin windshield wipers resting on lower cowl
  for (const wx of [-0.26, 0.22]) {
    const wiper = addBox(0.36, 0.014, 0.018, wx, 0.88, 1.01, valanceMat, false, false);
    wiper.rotation.y = 0.08;
  }

  // Rear Window (trapezoidal inset inside C-pillars & roofline) + third brake light
  addFaceQuad(cabinV.rlb, cabinV.rrb, cabinV.rrt, cabinV.rlt, 0.06, 0.94, 0.07, 0.93, 0.008, chromeMat);
  addFaceQuad(cabinV.rlb, cabinV.rrb, cabinV.rrt, cabinV.rlt, 0.085, 0.915, 0.1, 0.9, 0.012, glassMat);
  addFaceQuad(cabinV.rlb, cabinV.rrb, cabinV.rrt, cabinV.rlt, 0.32, 0.38, 0.14, 0.84, 0.015, glassHighlightMat, 0.07);
  addFaceQuad(cabinV.rlb, cabinV.rrb, cabinV.rrt, cabinV.rlt, 0.38, 0.62, 0.82, 0.88, 0.016, brakeLedMat);

  // Left & Right 3-Bay Side Windows (exact trapezoidal inset matching A/C-pillar slant)
  for (const side of [-1, 1]) {
    const pBL = side > 0 ? cabinV.flb : cabinV.rrb;
    const pBR = side > 0 ? cabinV.rlb : cabinV.frb;
    const pTR = side > 0 ? cabinV.rlt : cabinV.frt;
    const pTL = side > 0 ? cabinV.flt : cabinV.rrt;

    // Continuous bright chrome surround frame
    addFaceQuad(pBL, pBR, pTR, pTL, 0.06, 0.94, 0.08, 0.92, 0.008, chromeMat);
    // 3 glass bays (front door, rear passenger door, rear quarter opera window)
    const bayRanges: [number, number][] = side > 0
      ? [[0.08, 0.36], [0.4, 0.78], [0.82, 0.92]]
      : [[0.08, 0.18], [0.22, 0.6], [0.64, 0.92]];
    for (const [u0, u1] of bayRanges) {
      addFaceQuad(pBL, pBR, pTR, pTL, u0, u1, 0.11, 0.89, 0.012, glassMat);
      const uMid = (u0 + u1) * 0.5;
      addFaceQuad(pBL, pBR, pTR, pTL, uMid - 0.016, uMid + 0.016, 0.15, 0.85, 0.015, glassHighlightMat, 0.025);
    }
    // Slim dark B- & C-pillar dividers along the exact sloped face
    const pillarRanges: [number, number][] = side > 0
      ? [[0.36, 0.4], [0.78, 0.82]]
      : [[0.18, 0.22], [0.6, 0.64]];
    for (const [u0, u1] of pillarRanges) {
      addFaceQuad(pBL, pBR, pTR, pTL, u0, u1, 0.09, 0.91, 0.013, valanceMat);
    }

    // Subtle vertical door-seam lines, 2 chrome door handles, sculpted mirror & Gold Presidential Seal
    for (const sz of [0.64, -0.02, -0.18, -1.14]) {
      addBox(0.008, 0.5, 0.012, side * 0.862, 0.59, sz, valanceMat, false, false);
    }
    for (const hz of [0.1, -0.96]) {
      addBox(0.026, 0.032, 0.14, side * 0.874, 0.76, hz, chromeMat, true, false);
    }

    // Sleek sculpted side mirror (obsidian cap + chrome trim + glass)
    addBox(0.11, 0.045, 0.06, side * 0.91, 0.89, 0.76, bodyMat, true);
    addBox(0.15, 0.085, 0.095, side * 0.98, 0.9, 0.76, bodyMat, true);
    addBox(0.14, 0.022, 0.098, side * 0.98, 0.86, 0.76, chromeMat, false, false);
    addBox(0.11, 0.062, 0.012, side * 0.98, 0.9, 0.71, glassMat, false, false);

    // Bright Gold Presidential Seal on rear passenger door (r = 0.14m, proud +0.015m)
    const sealOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.016, 18), goldMat);
    sealOuter.rotation.z = Math.PI / 2;
    sealOuter.position.set(side * 0.868, 0.62, -0.62);
    staticRaw.add(sealOuter);

    const sealNavy = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.02, 18), navySealMat);
    sealNavy.rotation.z = Math.PI / 2;
    sealNavy.position.set(side * 0.87, 0.62, -0.62);
    staticRaw.add(sealNavy);

    const sealCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.024, 12), goldMat);
    sealCrest.rotation.z = Math.PI / 2;
    sealCrest.position.set(side * 0.872, 0.62, -0.62);
    staticRaw.add(sealCrest);
  }

  // =========================================================================
  // 4. MODERN SCULPTED CADILLAC FRONT FASCIA & ANIMATED GRILLE STROBES
  // =========================================================================
  // Trapezoidal sculpted chrome outer frame + dark recessed cavity + 4 chrome slats + Cadillac shield
  addBox(0.76, 0.28, 0.04, 0, 0.61, 2.295, chromeMat, true);
  addBox(0.68, 0.23, 0.045, 0, 0.61, 2.3, grilleCavityMat, false, false);
  for (const gy of [0.54, 0.585, 0.635, 0.68]) {
    addBox(0.66, 0.014, 0.024, 0, gy, 2.318, chromeMat, false, false);
  }
  // Centered Cadillac Shield Crest
  addBox(0.1, 0.085, 0.022, 0, 0.615, 2.326, chromeMat, true, false);
  addBox(0.072, 0.06, 0.024, 0, 0.615, 2.329, goldMat, false, false);
  addBox(0.032, 0.03, 0.026, -0.016, 0.628, 2.331, flagRedMat, false, false);
  addBox(0.032, 0.03, 0.026, 0.016, 0.602, 2.331, flagBlueMat, false, false);

  // Dynamic Alternating Red & Blue Grille Strobes
  const strobeRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff2b2b,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });
  const strobeBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2b82ff,
    emissive: 0x2b82ff,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });
  const strobeRed = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.02), strobeRedMat);
  strobeRed.position.set(0.19, 0.615, 2.314);
  strobeRed.userData['dynamic'] = true;
  group.add(strobeRed);

  const strobeBlue = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.02), strobeBlueMat);
  strobeBlue.position.set(-0.19, 0.615, 2.314);
  strobeBlue.userData['dynamic'] = true;
  group.add(strobeBlue);

  // Sculpted Dark Headlight Buckets + Twin LED Projector Pods + L-Shaped Cadillac DRL Blades
  for (const side of [-1, 1]) {
    addBox(0.32, 0.14, 0.035, side * 0.62, 0.65, 2.285, grilleCavityMat, false, false);
    addBox(0.085, 0.065, 0.022, side * 0.56, 0.66, 2.298, ledHeadMat, false, false);
    addBox(0.085, 0.065, 0.022, side * 0.67, 0.66, 2.298, ledHeadMat, false, false);
    // Vertical + horizontal L-shaped LED DRL blade
    addBox(0.036, 0.24, 0.035, side * 0.81, 0.6, 2.288, drlBladeMat, false, false);
    addBox(0.24, 0.028, 0.035, side * 0.69, 0.71, 2.288, drlBladeMat, false, false);
  }

  // =========================================================================
  // 5. TWIN FRONT-FENDER FLAGS, DETAILED REAR END & 8-SPOKE WHEELS
  // =========================================================================
  const addFenderFlag = (side: -1 | 1, isUS: boolean) => {
    const fg = new THREE.Group();
    fg.position.set(side * 0.78, 0.82, 1.98);
    fg.rotation.z = -side * 0.14;
    fg.rotation.x = -0.1;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.42, 8), chromeMat);
    pole.position.y = 0.21;
    fg.add(pole);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), goldMat);
    finial.position.y = 0.43;
    fg.add(finial);

    if (isUS) {
      addBox(0.012, 0.15, 0.24, 0, 0.32, -0.13, plateMat, true, false, fg);
      for (let s = 0; s < 4; s++) {
        addBox(0.014, 0.02, 0.24, 0, 0.265 + s * 0.036, -0.13, flagRedMat, false, false, fg);
      }
      addBox(0.016, 0.08, 0.1, 0, 0.355, -0.06, flagBlueMat, false, false, fg);
    } else {
      addBox(0.012, 0.15, 0.24, 0, 0.32, -0.13, flagBlueMat, true, false, fg);
      const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.016, 12), goldMat);
      emblem.rotation.z = Math.PI / 2;
      emblem.position.set(0, 0.32, -0.13);
      fg.add(emblem);
    }
    staticRaw.add(fg);
  };
  addFenderFlag(-1, true); // Passenger/right: US Flag
  addFenderFlag(1, false); // Driver/left: Presidential Standard

  // Detailed Rear End: vertical taillights, chrome trunk bar, license plate, Cadillac crest, dual exhausts, antennas
  for (const side of [-1, 1]) {
    addBox(0.11, 0.31, 0.045, side * 0.77, 0.65, -2.265, grilleCavityMat, true, false);
    addBox(0.068, 0.27, 0.022, side * 0.77, 0.65, -2.285, tailLedMat, false, false);
    addBox(0.17, 0.065, 0.032, side * 0.54, 0.255, -2.33, chromeMat, true, false);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.38, 6), valanceMat);
    ant.position.set(side * 0.7, 1.0, -2.08);
    staticRaw.add(ant);
  }
  addBox(1.36, 0.032, 0.025, 0, 0.685, -2.275, chromeMat, false, false);
  addBox(0.32, 0.14, 0.02, 0, 0.56, -2.275, plateMat, true, false);
  addBox(0.3, 0.026, 0.024, 0, 0.612, -2.277, flagBlueMat, false, false);
  addBox(0.07, 0.06, 0.024, 0, 0.685, -2.286, goldMat, true, false);

  // 4 Heavy-Duty 8-Spoke Alloy Wheels (r = 0.34m, seated flush at y = 0, excluded from static merge)
  const wheelGroups: THREE.Group[] = [];
  for (const wz of [1.55, -1.55]) {
    for (const side of [-1, 1]) {
      const wx = side * 0.76;
      const wy = 0.34;
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, wy, wz);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.23, 20), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheelGroup.add(tire);

      // Dark brake rotor disc behind spokes
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.236, 16), valanceMat);
      rotor.rotation.z = Math.PI / 2;
      wheelGroup.add(rotor);

      // Bright satin silver 8-spoke rim ring + center cap
      const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.02, 6, 20), rimMat);
      rimRing.rotation.y = Math.PI / 2;
      rimRing.position.set(side * 0.11, 0, 0);
      wheelGroup.add(rimRing);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.248, 12), rimMat);
      hub.rotation.z = Math.PI / 2;
      wheelGroup.add(hub);

      for (let s = 0; s < 4; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.244, 0.39, 0.028), rimMat);
        spoke.rotation.x = (s / 4) * Math.PI;
        wheelGroup.add(spoke);
      }

      group.add(wheelGroup);
      wheelGroups.push(wheelGroup);
    }
  }

  // Merge static meshes by material + 1 batched #2c2824 ink outline
  const inkPositions: number[] = [];
  const tempV = new THREE.Vector3();
  staticRaw.updateMatrixWorld(true);
  staticRaw.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.userData['outline'] === true) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 26);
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

  return {
    group,
    update(elapsed: number, distanceMeters?: number) {
      // Alternating double-flash emergency LED grille strobes (zero allocations)
      const cycle = elapsed % 0.8;
      const redOn = (cycle >= 0.0 && cycle < 0.09) || (cycle >= 0.16 && cycle < 0.25);
      const blueOn = (cycle >= 0.4 && cycle < 0.49) || (cycle >= 0.56 && cycle < 0.65);
      strobeRedMat.emissiveIntensity = redOn ? 2.4 : 0.25;
      strobeBlueMat.emissiveIntensity = blueOn ? 2.4 : 0.25;

      if (distanceMeters !== undefined) {
        const wheelAngle = distanceMeters / 0.34;
        for (let i = 0; i < wheelGroups.length; i++) {
          wheelGroups[i]!.rotation.x = wheelAngle;
        }
      }
    },
  };
}
