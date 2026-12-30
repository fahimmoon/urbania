import * as THREE from 'three';
import { optimizeStaticGroup } from '../../assets/GeometryOptimizer';

export interface SecretServiceSuburbanOptions {
  enableEcmRoof?: boolean;
  enableStrobes?: boolean;
}

export interface SecretServiceSuburbanInstance {
  group: THREE.Group;
  update(elapsed: number, lockdown?: boolean, distanceMeters?: number): void;
}

/**
 * Builds an Armored US Secret Service Chevrolet Suburban in clean local coordinates:
 * +Z = front, -Z = rear, y = 0 = tire ground contact plane.
 * Dimensions: 4.15m L x 1.74m W (1.96m w/ mirrors) x 1.58m roof H; wheelbase 2.65m.
 */
export function createSecretServiceSuburban(
  options: SecretServiceSuburbanOptions = {},
): SecretServiceSuburbanInstance {
  const enableEcmRoof = options.enableEcmRoof ?? true;
  const enableStrobes = options.enableStrobes ?? true;

  const group = new THREE.Group();
  const staticRaw = new THREE.Group();

  // Sunlit Urbania Material Palette (low metalness for bright non-envMap readability)
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2e3642, roughness: 0.44, metalness: 0.06 });
  const claddingMat = new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.62, metalness: 0.05 });
  const tacticalMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.58, metalness: 0.08 });
  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x171b21, roughness: 0.68, metalness: 0.05 });
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.42, metalness: 0.14 });
  const radomeMat = new THREE.MeshStandardMaterial({ color: 0x242a33, roughness: 0.52, metalness: 0.08 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe8eef5, roughness: 0.25, metalness: 0.14 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe4ebf2, roughness: 0.26, metalness: 0.14 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c550, roughness: 0.3, metalness: 0.14 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x466780, roughness: 0.16, metalness: 0.06 });
  const glassHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x8eb7d4,
    roughness: 0.12,
    metalness: 0.04,
  });
  const flirLensMat = new THREE.MeshStandardMaterial({
    color: 0x4db6e5,
    emissive: 0x26799e,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.12,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.85, metalness: 0.02 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xb83232, roughness: 0.48, metalness: 0.08 });
  const ledHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfff9e8,
    emissive: 0xfff9e8,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const amberLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const telemetryGreenMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x34d399,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  const tailLedMat = new THREE.MeshStandardMaterial({
    color: 0xe02828,
    emissive: 0xe02828,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.72, metalness: 0.02 });
  const plateBlueMat = new THREE.MeshStandardMaterial({ color: 0x1a2b4c, roughness: 0.7, metalness: 0.02 });
  const smokedLensMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.22, metalness: 0.1 });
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
  // 1. LOWER BODY CHASSIS (width 1.74m, y = 0.36..0.96m, z = -1.97..+2.02m)
  // =========================================================================
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-1.97, 0.36);
  lowerShape.lineTo(2.02, 0.36);
  lowerShape.lineTo(2.02, 0.87); // Front fascia top
  lowerShape.lineTo(0.9, 0.96); // Cowl base (1.12m commanding SUV hood)
  lowerShape.lineTo(-1.93, 0.96); // Full-length SUV beltline
  lowerShape.lineTo(-1.97, 0.88);
  lowerShape.closePath();

  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, { depth: 1.74, bevelEnabled: false });
  lowerGeo.translate(0, 0, -0.87);
  lowerGeo.rotateY(-Math.PI / 2);
  const lowerBody = new THREE.Mesh(lowerGeo, bodyMat);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  lowerBody.userData['outline'] = true;
  staticRaw.add(lowerBody);

  // Twin sculpted longitudinal hood power-dome ribs & subtle chamfered front fender corners
  for (const side of [-1, 1]) {
    const rib = addBox(0.18, 0.026, 0.98, side * 0.32, 0.928, 1.46, bodyMat, true);
    rib.rotation.x = 0.075;
    const crest = addBox(0.14, 0.02, 1.0, side * 0.72, 0.924, 1.46, bodyMat, false);
    crest.rotation.x = 0.075;
    // Subtle chamfered front fender corner & amber side-marker strip
    const chamfer = addBox(0.1, 0.44, 0.1, side * 0.84, 0.65, 1.98, bodyMat, false);
    chamfer.rotation.y = Math.PI / 4;
    addBox(0.014, 0.028, 0.11, side * 0.875, 0.6, 1.82, amberLedMat, false, false);
  }
  // Dark slatted windshield cowl vent
  addBox(1.26, 0.016, 0.08, 0, 0.96, 0.94, cavityMat, false, false);

  // Contoured front & rear bumpers + matte lower cladding + recovery shackles
  addBox(1.76, 0.16, 0.1, 0, 0.41, 2.02, claddingMat, true);
  addBox(1.7, 0.07, 0.12, 0, 0.295, 2.01, tacticalMat, true);
  for (const side of [-1, 1]) {
    addBox(0.06, 0.055, 0.07, side * 0.46, 0.25, 2.04, caliperMat, true, false);
    addBox(0.035, 0.035, 0.035, side * 0.46, 0.25, 2.06, cavityMat, false, false);
  }
  addBox(1.74, 0.17, 0.1, 0, 0.415, -1.98, claddingMat, true);
  addBox(1.66, 0.07, 0.12, 0, 0.295, -1.97, tacticalMat, true);

  // Side running boards with dark tread top, bright aluminum outer rail & mounting brackets
  for (const side of [-1, 1]) {
    addBox(0.14, 0.042, 1.72, side * 0.91, 0.34, -0.07, claddingMat, true);
    addBox(0.11, 0.01, 1.66, side * 0.91, 0.364, -0.07, tacticalMat, false, false);
    addBox(0.02, 0.024, 1.72, side * 0.985, 0.34, -0.07, chromeMat, false, false);
    for (const bz of [-0.65, -0.07, 0.52]) {
      addBox(0.12, 0.035, 0.06, side * 0.86, 0.31, bz, tacticalMat, false, false);
    }
    // Lower door cladding strip
    addBox(0.02, 0.12, 1.78, side * 0.872, 0.43, -0.07, claddingMat, false, false);
  }

  // Sculpted wheel-arch fender flares, recessed wheel wells & compact matte-black mud flaps
  for (const wz of [1.25, -1.4]) {
    for (const side of [-1, 1]) {
      addBox(0.32, 0.46, 0.84, side * 0.72, 0.46, wz, cavityMat, false, false);
      const flare = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.04, 6, 16, Math.PI), claddingMat);
      flare.rotation.y = Math.PI / 2;
      flare.position.set(side * 0.865, 0.38, wz);
      flare.userData['outline'] = true;
      staticRaw.add(flare);
      // Mud flap behind wheel arch
      addBox(0.24, 0.22, 0.025, side * 0.76, 0.25, wz - 0.38, tacticalMat, true, false);
    }
  }

  // =========================================================================
  // 2. TAPERED UPPER SUV GREENHOUSE (bottom 1.58m -> roof 1.42m, y = 0.96..1.58m)
  // =========================================================================
  const bHW = 0.79;
  const tHW = 0.71;
  const y0 = 0.96;
  const y1 = 1.58;
  const zFB = 0.9;
  const zFT = 0.48;
  const zRT = -1.78;
  const zRB = -1.93;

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

  // Integrated upper roof lip spoiler overhanging the rear liftgate
  addBox(1.4, 0.055, 0.16, 0, 1.565, -1.84, bodyMat, true);

  // =========================================================================
  // 3. EXACT INSET TRAPEZOIDAL WINDSHIELD, 3-BAY SIDE WINDOWS & DOOR DETAILS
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

  // Front Windshield (~34 deg SUV rake, trapezoidal inset) + wipers
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.06, 0.94, 0.07, 0.93, 0.008, chromeMat);
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.072, 0.928, 0.085, 0.915, 0.01, cavityMat);
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.085, 0.915, 0.1, 0.9, 0.012, glassMat);
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.24, 0.3, 0.14, 0.86, 0.015, glassHighlightMat, 0.07);
  addFaceQuad(cabinV.frb, cabinV.flb, cabinV.flt, cabinV.frt, 0.56, 0.6, 0.14, 0.86, 0.015, glassHighlightMat, 0.07);

  for (const wx of [-0.28, 0.24]) {
    const wiper = addBox(0.38, 0.016, 0.018, wx, 0.975, 0.89, tacticalMat, false, false);
    wiper.rotation.y = 0.08;
  }

  // 3-Bay Side Windows + character creases, Secret Service crests, turn-signal mirrors & fuel door
  for (const side of [-1, 1]) {
    const pBL = side > 0 ? cabinV.flb : cabinV.rrb;
    const pBR = side > 0 ? cabinV.rlb : cabinV.frb;
    const pTR = side > 0 ? cabinV.rlt : cabinV.frt;
    const pTL = side > 0 ? cabinV.flt : cabinV.rrt;

    addFaceQuad(pBL, pBR, pTR, pTL, 0.06, 0.94, 0.08, 0.92, 0.008, chromeMat);
    for (const [u0, u1] of [
      [0.08, 0.33],
      [0.37, 0.63],
      [0.67, 0.92],
    ] as [number, number][]) {
      addFaceQuad(pBL, pBR, pTR, pTL, u0, u1, 0.11, 0.89, 0.012, glassMat);
      const uMid = (u0 + u1) * 0.5;
      addFaceQuad(pBL, pBR, pTR, pTL, uMid - 0.015, uMid + 0.015, 0.15, 0.85, 0.015, glassHighlightMat, 0.022);
    }
    for (const [u0, u1] of [
      [0.33, 0.37],
      [0.63, 0.67],
    ] as [number, number][]) {
      addFaceQuad(pBL, pBR, pTR, pTL, u0, u1, 0.09, 0.91, 0.013, cavityMat);
    }

    // Mid-door horizontal character crease + vertical door-seam lines + chrome handles
    addBox(0.012, 0.018, 2.24, side * 0.873, 0.72, -0.08, cavityMat, false, false);
    for (const sz of [0.56, -0.18, -0.96]) {
      addBox(0.008, 0.56, 0.012, side * 0.872, 0.66, sz, cavityMat, false, false);
    }
    for (const hz of [0.02, -0.78]) {
      addBox(0.026, 0.032, 0.14, side * 0.884, 0.84, hz, chromeMat, true, false);
    }

    // Tiny Secret Service Star/Shield Crest on front doors below side mirrors (+0.014m proud)
    const badgeBack = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 6), chromeMat);
    badgeBack.rotation.z = Math.PI / 2;
    badgeBack.position.set(side * 0.876, 0.8, 0.56);
    staticRaw.add(badgeBack);
    const badgeStar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 5), goldMat);
    badgeStar.rotation.z = Math.PI / 2;
    badgeStar.position.set(side * 0.879, 0.8, 0.56);
    staticRaw.add(badgeStar);

    // Sculpted side-view mirror with glowing amber turn-signal strip
    addBox(0.11, 0.048, 0.065, side * 0.91, 0.99, 0.62, bodyMat, true);
    addBox(0.14, 0.095, 0.1, side * 0.97, 1.0, 0.62, bodyMat, true);
    addBox(0.13, 0.022, 0.102, side * 0.97, 0.96, 0.62, chromeMat, false, false);
    addBox(0.016, 0.024, 0.08, side * 1.042, 1.0, 0.62, amberLedMat, false, false);
    addBox(0.1, 0.068, 0.012, side * 0.97, 1.0, 0.568, glassMat, false, false);
  }
  // Fuel-filler door outline on left rear quarter (+X)
  addBox(0.01, 0.16, 0.18, 0.872, 0.74, -1.28, cavityMat, true, false);

  // =========================================================================
  // 4. SCULPTED FRONT FASCIA, UNOBSTRUCTED BOWTIE, PUSH BUMPER & SPOTLIGHTS
  // =========================================================================
  // Chevrolet Horizontal Grille (z = +2.02m) + Unobstructed Gold Bowtie on Upper Bar (y = 0.76m)
  addBox(0.96, 0.32, 0.038, 0, 0.68, 2.025, chromeMat, true);
  addBox(0.88, 0.27, 0.042, 0, 0.68, 2.03, cavityMat, false, false);
  for (const gy of [0.6, 0.68, 0.76]) {
    addBox(0.86, 0.018, 0.026, 0, gy, 2.044, gy >= 0.68 ? chromeMat : tacticalMat, false, false);
  }
  // Gold Bowtie Emblem centered cleanly on upper chrome bar (above push bumper crossbar)
  addBox(0.13, 0.044, 0.028, 0, 0.76, 2.056, goldMat, true, false);
  addBox(0.06, 0.068, 0.028, 0, 0.76, 2.056, goldMat, false, false);

  // C-Shaped LED Headlights + Recessed Lower Bumper Fog-Light Pods + Front Plate
  for (const side of [-1, 1]) {
    addBox(0.32, 0.2, 0.035, side * 0.68, 0.68, 2.02, cavityMat, false, false);
    addBox(0.085, 0.065, 0.022, side * 0.62, 0.68, 2.032, ledHeadMat, false, false);
    addBox(0.085, 0.065, 0.022, side * 0.73, 0.68, 2.032, ledHeadMat, false, false);
    addBox(0.032, 0.18, 0.028, side * 0.82, 0.68, 2.03, ledHeadMat, false, false);
    addBox(0.24, 0.026, 0.028, side * 0.71, 0.76, 2.03, ledHeadMat, false, false);
    addBox(0.24, 0.026, 0.028, side * 0.71, 0.6, 2.03, ledHeadMat, false, false);

    // Lower bumper fog-light pod
    addBox(0.18, 0.075, 0.03, side * 0.65, 0.4, 2.065, cavityMat, false, false);
    addBox(0.13, 0.042, 0.02, side * 0.65, 0.4, 2.078, ledHeadMat, false, false);
  }
  // Front tactical license plate
  addBox(0.3, 0.13, 0.02, 0, 0.41, 2.072, plateMat, true, false);
  addBox(0.28, 0.024, 0.024, 0, 0.456, 2.074, plateBlueMat, false, false);

  // Heavy-Duty Black Steel Push Bumper (Bull Bar) + Twin Tactical LED Auxiliary Spotlights
  for (const side of [-1, 1]) {
    addBox(0.065, 0.42, 0.11, side * 0.36, 0.55, 2.095, tacticalMat, true);
    addBox(0.072, 0.32, 0.032, side * 0.36, 0.56, 2.15, cavityMat, false, false);
    // Angled lower skid bar
    const skidBar = addBox(0.036, 0.18, 0.036, side * 0.36, 0.33, 2.05, tacticalMat, true);
    skidBar.rotation.x = 0.45;
    // Wrap-around corner headlight brush-guard bars
    addBox(0.46, 0.035, 0.035, side * 0.62, 0.72, 2.09, tacticalMat, true);
    addBox(0.46, 0.035, 0.035, side * 0.62, 0.54, 2.09, tacticalMat, true);
    addBox(0.035, 0.21, 0.06, side * 0.84, 0.63, 2.075, tacticalMat, true);

    // Compact round tactical LED auxiliary spotlight on top crossbar
    const spotHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.055, 14), tacticalMat);
    spotHousing.rotation.x = Math.PI / 2;
    spotHousing.position.set(side * 0.24, 0.735, 2.115);
    spotHousing.userData['outline'] = true;
    staticRaw.add(spotHousing);
    const spotLens = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.015, 14), ledHeadMat);
    spotLens.rotation.x = Math.PI / 2;
    spotLens.position.set(side * 0.24, 0.735, 2.142);
    staticRaw.add(spotLens);
  }
  addBox(0.76, 0.038, 0.04, 0, 0.67, 2.11, tacticalMat, true);
  addBox(0.76, 0.038, 0.04, 0, 0.52, 2.11, tacticalMat, true);

  // =========================================================================
  // 5. ELECTRONIC COUNTERMEASURES (ECM) & TACTICAL ROOF SUITE
  // =========================================================================
  for (const side of [-1, 1]) {
    addBox(0.045, 0.045, 2.05, side * 0.58, 1.6, -0.68, tacticalMat, true);
  }
  for (const cz of [0.05, -1.25]) {
    addBox(1.16, 0.032, 0.055, 0, 1.615, cz, tacticalMat, true);
  }

  let flirGimbalGroup: THREE.Group | null = null;
  let lightbarRedMat: THREE.MeshStandardMaterial | null = null;
  let lightbarBlueMat: THREE.MeshStandardMaterial | null = null;
  let lightbarWhiteMat: THREE.MeshStandardMaterial | null = null;

  if (enableEcmRoof) {
    // Twin 3-Piece Domed Satcom / ECM Radome Pods (gunmetal collar + charcoal housing + curved dome + LED)
    for (const pz of [-0.28, -0.95]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.25, 0.032, 18), gunmetalMat);
      collar.position.set(0, 1.596, pz);
      collar.userData['outline'] = true;
      staticRaw.add(collar);

      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.235, 0.06, 18), radomeMat);
      housing.position.set(0, 1.64, pz);
      housing.castShadow = true;
      housing.userData['outline'] = true;
      staticRaw.add(housing);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.23, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        radomeMat,
      );
      dome.scale.set(1, 0.34, 1);
      dome.position.set(0, 1.668, pz);
      dome.castShadow = true;
      staticRaw.add(dome);

      // Tiny glowing green telemetry LED on rear edge
      addBox(0.025, 0.018, 0.016, 0, 1.635, pz - 0.236, telemetryGreenMat, false, false);
    }

    // Animated Roof FLIR Thermal / 360 Sensor Gimbal centered near front roof header
    const flirPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.04, 12), gunmetalMat);
    flirPedestal.position.set(0, 1.6, 0.32);
    staticRaw.add(flirPedestal);

    flirGimbalGroup = new THREE.Group();
    flirGimbalGroup.position.set(0, 1.665, 0.32);
    flirGimbalGroup.userData['dynamic'] = true;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.095, 14), tacticalMat);
    flirGimbalGroup.add(turret);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), flirLensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.005, 0.078);
    flirGimbalGroup.add(lens);
    const laserDot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.014), tailLedMat);
    laserDot.position.set(0.038, -0.015, 0.075);
    flirGimbalGroup.add(laserDot);
    group.add(flirGimbalGroup);

    // Slim Smoked Roof Tactical Lightbar along front crossbar (z = 0.05)
    addBox(0.98, 0.04, 0.11, 0, 1.645, 0.05, smokedLensMat, true, false);
    lightbarRedMat = new THREE.MeshStandardMaterial({
      color: 0xff2b2b,
      emissive: 0xff2b2b,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    lightbarBlueMat = new THREE.MeshStandardMaterial({
      color: 0x2b82ff,
      emissive: 0x2b82ff,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    lightbarWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 1.2,
      roughness: 0.15,
    });
    const lbRed = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.026, 0.116), lightbarRedMat);
    lbRed.position.set(0.32, 1.645, 0.05);
    lbRed.userData['dynamic'] = true;
    group.add(lbRed);
    const lbBlue = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.026, 0.116), lightbarBlueMat);
    lbBlue.position.set(-0.32, 1.645, 0.05);
    lbBlue.userData['dynamic'] = true;
    group.add(lbBlue);
    const lbWhite = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 0.116), lightbarWhiteMat);
    lbWhite.position.set(0, 1.645, 0.05);
    lbWhite.userData['dynamic'] = true;
    group.add(lbWhite);

    // 4 Coiled-Base Jamming Whip Antennas (spring-coil base + tapered mast + tip bead)
    for (const [ax, az, h] of [
      [-0.58, 0.24, 0.42],
      [0.58, 0.24, 0.42],
      [-0.58, -1.56, 0.48],
      [0.58, -1.56, 0.46],
    ] as [number, number, number][]) {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 8), gunmetalMat);
      coil.position.set(ax, 1.63, az);
      staticRaw.add(coil);
      const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.01, h, 6), tacticalMat);
      whip.position.set(ax, 1.66 + h * 0.5, az - 0.02);
      whip.rotation.x = -0.07;
      staticRaw.add(whip);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), tacticalMat);
      bead.position.set(ax, 1.66 + h, az - 0.02 - Math.sin(0.07) * h * 0.5);
      staticRaw.add(bead);
    }
  }

  // =========================================================================
  // 6. HEAVY-DUTY 8-SPOKE WHEELS WITH BRAKE CALIPERS & DETAILED REAR LIFTGATE
  // =========================================================================
  const wheelGroups: THREE.Group[] = [];
  for (const wz of [1.25, -1.4]) {
    for (const side of [-1, 1]) {
      const wx = side * 0.77;
      const wy = 0.38;

      // Compact heavy-duty crimson brake caliper remains stationary behind spokes
      addBox(0.25, 0.11, 0.07, side * 0.79, wy + 0.06, wz - 0.12, caliperMat, false, false);

      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, wy, wz);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 20), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheelGroup.add(tire);

      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.266, 16), cavityMat);
      rotor.rotation.z = Math.PI / 2;
      wheelGroup.add(rotor);

      const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.022, 6, 20), rimMat);
      rimRing.rotation.y = Math.PI / 2;
      rimRing.position.set(side * 0.125, 0, 0);
      wheelGroup.add(rimRing);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.282, 12), rimMat);
      hub.rotation.z = Math.PI / 2;
      wheelGroup.add(hub);

      for (let s = 0; s < 4; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.274, 0.43, 0.032), rimMat);
        spoke.rotation.x = (s / 4) * Math.PI;
        wheelGroup.add(spoke);
      }

      group.add(wheelGroup);
      wheelGroups.push(wheelGroup);
    }
  }

  // Rear Liftgate Glass (~14 deg tilt, trapezoidal inset) + rear wiper + Class-IV tow hitch + step pad
  addFaceQuad(cabinV.rlb, cabinV.rrb, cabinV.rrt, cabinV.rlt, 0.06, 0.94, 0.07, 0.93, 0.008, chromeMat);
  addFaceQuad(cabinV.rlb, cabinV.rrb, cabinV.rrt, cabinV.rlt, 0.085, 0.915, 0.1, 0.9, 0.012, glassMat);
  addFaceQuad(cabinV.rlb, cabinV.rrb, cabinV.rrt, cabinV.rlt, 0.32, 0.38, 0.14, 0.84, 0.015, glassHighlightMat, 0.07);

  // Rear windshield wiper blade resting at bottom of rear glass
  const rearWiper = addBox(0.36, 0.018, 0.022, 0.08, 1.03, -1.925, tacticalMat, false, false);
  rearWiper.rotation.z = 0.06;

  for (const side of [-1, 1]) {
    addBox(0.11, 0.38, 0.045, side * 0.78, 0.74, -1.965, cavityMat, true, false);
    addBox(0.07, 0.33, 0.022, side * 0.78, 0.74, -1.985, tailLedMat, false, false);
    // Chrome exhaust tip with dark recessed inner bore
    addBox(0.14, 0.058, 0.045, side * 0.56, 0.28, -2.01, chromeMat, true, false);
    addBox(0.1, 0.036, 0.02, side * 0.56, 0.28, -2.028, cavityMat, false, false);
  }
  addBox(1.32, 0.035, 0.025, 0, 0.85, -1.975, chromeMat, false, false);
  addBox(0.32, 0.14, 0.02, 0, 0.64, -1.975, plateMat, true, false);
  addBox(0.3, 0.026, 0.024, 0, 0.692, -1.977, plateBlueMat, false, false);
  // Miniature silver tactical badge left of rear plate
  addBox(0.06, 0.06, 0.02, 0.25, 0.64, -1.978, chromeMat, true, false);
  // Textured bumper step pad & Class-IV tow hitch receiver
  addBox(0.92, 0.018, 0.09, 0, 0.502, -1.99, tacticalMat, false, false);
  addBox(0.12, 0.09, 0.08, 0, 0.275, -2.01, tacticalMat, true, false);
  addBox(0.07, 0.05, 0.03, 0, 0.275, -2.042, cavityMat, false, false);

  // =========================================================================
  // 7. ANIMATED EMERGENCY STROBES (GRILLE, VISOR & REAR LIFTGATE GLASS)
  // =========================================================================
  let strobeRedMat: THREE.MeshStandardMaterial | null = null;
  let strobeBlueMat: THREE.MeshStandardMaterial | null = null;

  if (enableStrobes) {
    strobeRedMat = new THREE.MeshStandardMaterial({
      color: 0xff2b2b,
      emissive: 0xff2b2b,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    });
    strobeBlueMat = new THREE.MeshStandardMaterial({
      color: 0x2b82ff,
      emissive: 0x2b82ff,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    });

    // Front grille strobe pods (flanking auxiliary spotlights)
    const gRed = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.02), strobeRedMat);
    gRed.position.set(0.1, 0.62, 2.048);
    gRed.userData['dynamic'] = true;
    group.add(gRed);

    const gBlue = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.02), strobeBlueMat);
    gBlue.position.set(-0.1, 0.62, 2.048);
    gBlue.userData['dynamic'] = true;
    group.add(gBlue);

    // Upper windshield visor strobe strip
    const vRed = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.018), strobeRedMat);
    vRed.position.set(0.2, 1.48, 0.54);
    vRed.userData['dynamic'] = true;
    group.add(vRed);

    const vBlue = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.018), strobeBlueMat);
    vBlue.position.set(-0.2, 1.48, 0.54);
    vBlue.userData['dynamic'] = true;
    group.add(vBlue);

    // Bright visible interior LED strobe bar along top edge of rear liftgate glass
    const rRed = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.034, 0.02), strobeRedMat);
    rRed.position.set(0.2, 1.47, -1.825);
    rRed.userData['dynamic'] = true;
    group.add(rRed);

    const rBlue = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.034, 0.02), strobeBlueMat);
    rBlue.position.set(-0.2, 1.47, -1.825);
    rBlue.userData['dynamic'] = true;
    group.add(rBlue);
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
    update(elapsed: number, lockdown = false, distanceMeters?: number) {
      if (flirGimbalGroup) {
        flirGimbalGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.65;
      }
      if (distanceMeters !== undefined) {
        const wheelAngle = distanceMeters / 0.38;
        for (let i = 0; i < wheelGroups.length; i++) {
          wheelGroups[i]!.rotation.x = wheelAngle;
        }
      }
      const period = lockdown ? 0.56 : 0.84;
      const phase = (elapsed % period) / period;
      const redOn = (phase >= 0.0 && phase < 0.11) || (phase >= 0.2 && phase < 0.31);
      const blueOn = (phase >= 0.5 && phase < 0.61) || (phase >= 0.7 && phase < 0.81);
      const whiteOn = phase >= 0.32 && phase < 0.42;

      if (strobeRedMat && strobeBlueMat) {
        strobeRedMat.emissiveIntensity = redOn ? 2.5 : 0.25;
        strobeBlueMat.emissiveIntensity = blueOn ? 2.5 : 0.25;
      }
      if (lightbarRedMat && lightbarBlueMat && lightbarWhiteMat) {
        lightbarRedMat.emissiveIntensity = redOn ? 2.4 : 0.25;
        lightbarBlueMat.emissiveIntensity = blueOn ? 2.4 : 0.25;
        lightbarWhiteMat.emissiveIntensity = whiteOn ? 2.2 : 0.2;
      }
    },
  };
}
