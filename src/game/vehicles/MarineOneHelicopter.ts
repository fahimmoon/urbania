import * as THREE from 'three';
import { optimizeStaticGroup } from '../../assets/GeometryOptimizer';

export interface MarineOneOptions {
  includeMarineSentry?: boolean;
}

export interface MarineOneInstance {
  group: THREE.Group;
  update(elapsed: number): void;
}

/**
 * Builds the landed Marine One Presidential Helicopter in clean local coordinates:
 * +Z = nose/front, -Z = tail/rear, +X = port (left, VIP airstair door side), y = 0 = helipad surface.
 * Dimensions: ~8.4m L x 1.76m cabin W (~2.75m sponsons), 8.6m rotor diameter.
 */
export function createMarineOneHelicopter(options: MarineOneOptions = {}): MarineOneInstance {
  const includeMarineSentry = options.includeMarineSentry ?? true;

  const group = new THREE.Group();
  const staticRaw = new THREE.Group();

  // Sunlit Urbania Material Palette (low metalness for crisp non-envMap readability)
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x2d4a35, roughness: 0.42, metalness: 0.06 });
  const whiteTopMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.38, metalness: 0.04 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8be4a, roughness: 0.28, metalness: 0.14 });
  const charcoalMat = new THREE.MeshStandardMaterial({ color: 0x252a32, roughness: 0.55, metalness: 0.08 });
  const frameDarkMat = new THREE.MeshStandardMaterial({ color: 0x22272f, roughness: 0.55, metalness: 0.06 });
  const intakeBackMat = new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.65, metalness: 0.05 });
  const cabinDarkMat = new THREE.MeshStandardMaterial({ color: 0x1d242b, roughness: 0.8, metalness: 0.02 });
  const cabinSeatMat = new THREE.MeshStandardMaterial({ color: 0xd6c4a8, roughness: 0.72, metalness: 0.02 });
  const cabinHeadlinerMat = new THREE.MeshStandardMaterial({
    color: 0xf2e2be,
    emissive: 0xf2e2be,
    emissiveIntensity: 0.4,
    roughness: 0.7,
  });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x282e36, roughness: 0.5, metalness: 0.08 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.24, metalness: 0.15 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xd4d9df, roughness: 0.36, metalness: 0.12 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x466780, roughness: 0.16, metalness: 0.06 });
  const chinGlassMat = new THREE.MeshStandardMaterial({ color: 0x2f485c, roughness: 0.18, metalness: 0.06 });
  const glassShineMat = new THREE.MeshStandardMaterial({ color: 0x8eb7d4, roughness: 0.12, metalness: 0.04 });
  const yellowTipMat = new THREE.MeshStandardMaterial({ color: 0xf0c430, roughness: 0.45, metalness: 0.05 });
  const navySealMat = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.5, metalness: 0.04 });
  const usRedMat = new THREE.MeshStandardMaterial({ color: 0xc83232, roughness: 0.7 });
  const portRedNavMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff2b2b,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const stbdGreenNavMat = new THREE.MeshStandardMaterial({
    color: 0x2ecc71,
    emissive: 0x2ecc71,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const whiteNavMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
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
  // 1. TRUE SMOOTH LOFTED MULTI-STATION FUSELAGE (SUPERELLIPSE p = 2.6)
  // =========================================================================
  interface LoftStation {
    z: number;
    halfW: number;
    yBot: number;
    yTop: number;
  }

  const evalStationPoint = (st: LoftStation, theta: number): [number, number, number] => {
    const yc = 0.5 * (st.yBot + st.yTop);
    const b = 0.5 * (st.yTop - st.yBot);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const exp = 2 / 2.6;
    const x = Math.sign(cosT) * Math.pow(Math.abs(cosT), exp) * st.halfW;
    const y = yc + Math.sign(sinT) * Math.pow(Math.abs(sinT), exp) * b;
    return [x, y, st.z];
  };

  const pushTri = (
    buf: number[],
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
  ) => {
    buf.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  const lerpY = (
    p: [number, number, number],
    q: [number, number, number],
    splitY: number,
  ): [number, number, number] => {
    const t = (splitY - p[1]) / (q[1] - p[1] || 1e-6);
    return [p[0] + (q[0] - p[0]) * t, splitY, p[2] + (q[2] - p[2]) * t];
  };

  const clipTriAtY = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    splitY: number,
    belowBuf: number[],
    aboveBuf: number[],
  ) => {
    const aboveA = a[1] >= splitY;
    const aboveB = b[1] >= splitY;
    const aboveC = c[1] >= splitY;
    const count = (aboveA ? 1 : 0) + (aboveB ? 1 : 0) + (aboveC ? 1 : 0);
    if (count === 0) {
      pushTri(belowBuf, a, b, c);
      return;
    }
    if (count === 3) {
      pushTri(aboveBuf, a, b, c);
      return;
    }
    // Rotate vertices so v0 is the lone vertex on its side (preserves CCW winding)
    let v0 = a;
    let v1 = b;
    let v2 = c;
    let loneAbove = aboveA;
    if (count === 1) {
      if (aboveB) {
        v0 = b; v1 = c; v2 = a; loneAbove = true;
      } else if (aboveC) {
        v0 = c; v1 = a; v2 = b; loneAbove = true;
      }
    } else {
      loneAbove = false;
      if (!aboveB) {
        v0 = b; v1 = c; v2 = a;
      } else if (!aboveC) {
        v0 = c; v1 = a; v2 = b;
      }
    }
    const i01 = lerpY(v0, v1, splitY);
    const i02 = lerpY(v0, v2, splitY);
    const loneBuf = loneAbove ? aboveBuf : belowBuf;
    const pairBuf = loneAbove ? belowBuf : aboveBuf;
    pushTri(loneBuf, v0, i01, i02);
    pushTri(pairBuf, i01, v1, v2);
    pushTri(pairBuf, i01, v2, i02);
  };

  const makeLoftGeo = (positions: number[]): THREE.BufferGeometry => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  };

  const buildLoftedFuselage = (stations: LoftStation[], segs = 20) => {
    const rings: [number, number, number][][] = stations.map((st) => {
      const ring: [number, number, number][] = [];
      for (let j = 0; j < segs; j++) {
        ring.push(evalStationPoint(st, (j / segs) * Math.PI * 2));
      }
      return ring;
    });

    const radomePos: number[] = [];
    const olivePos: number[] = [];
    const whitePos: number[] = [];

    // Close front nose tip (Station 0)
    const st0 = stations[0]!;
    const r0 = rings[0]!;
    const noseTip: [number, number, number] = [0, 0.5 * (st0.yBot + st0.yTop), st0.z + 0.03];
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      pushTri(radomePos, noseTip, r0[j]!, r0[jn]!);
    }

    // Close rear tail cap (last station)
    const lastIdx = stations.length - 1;
    const stLast = stations[lastIdx]!;
    const rLast = rings[lastIdx]!;
    const tailCenter: [number, number, number] = [0, 0.5 * (stLast.yBot + stLast.yTop), stLast.z];
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      clipTriAtY(tailCenter, rLast[jn]!, rLast[j]!, 1.54, olivePos, whitePos);
    }

    for (let i = 0; i < stations.length - 1; i++) {
      const rA = rings[i]!;
      const rB = rings[i + 1]!;
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        const a0 = rA[j]!;
        const a1 = rA[jn]!;
        const b0 = rB[j]!;
        const b1 = rB[jn]!;
        if (i === 0) {
          // Stations 0 -> 1: integrated charcoal radome nose cone
          pushTri(radomePos, a0, b0, b1);
          pushTri(radomePos, a0, b1, a1);
        } else {
          // Stations 1 -> 5: Olive-Green (y <= 1.54) / White Top (y >= 1.54)
          clipTriAtY(a0, b0, b1, 1.54, olivePos, whitePos);
          clipTriAtY(a0, b1, a1, 1.54, olivePos, whitePos);
        }
      }
    }

    for (const [pos, mat] of [
      [radomePos, charcoalMat],
      [olivePos, oliveMat],
      [whitePos, whiteTopMat],
    ] as const) {
      if (pos.length === 0) continue;
      const mesh = new THREE.Mesh(makeLoftGeo(pos), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData['outline'] = true;
      staticRaw.add(mesh);
    }
  };

  const fuselageStations: LoftStation[] = [
    { z: 3.45, halfW: 0.06, yBot: 0.8, yTop: 0.94 }, // Station 0: rounded nose tip
    { z: 3.18, halfW: 0.42, yBot: 0.64, yTop: 1.14 }, // Station 1: radome base
    { z: 2.55, halfW: 0.74, yBot: 0.54, yTop: 1.32 }, // Station 2: cockpit nose / windshield bottom
    { z: 1.55, halfW: 0.88, yBot: 0.52, yTop: 1.98 }, // Station 3: cockpit top / windshield header
    { z: -1.25, halfW: 0.88, yBot: 0.52, yTop: 2.02 }, // Station 4: full rear main cabin
    { z: -1.95, halfW: 0.52, yBot: 0.82, yTop: 1.84 }, // Station 5: rear cabin taper into tail boom
  ];
  buildLoftedFuselage(fuselageStations, 20);

  // Twin slim chrome pitot tubes on nose + wire cutters above/below cockpit
  for (const px of [-0.22, 0.22]) {
    const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.28, 6), chromeMat);
    pitot.rotation.x = Math.PI / 2;
    pitot.position.set(px, 0.92, 3.36);
    staticRaw.add(pitot);
  }
  addBox(0.02, 0.16, 0.12, 0, 2.04, 1.66, charcoalMat, false, false);
  addBox(0.02, 0.15, 0.1, 0, 0.48, 2.48, charcoalMat, false, false);

  // =========================================================================
  // 2. WRAP-AROUND PANORAMIC WINDSHIELD, FLUSH WINDOWS & GOLD PINSTRIPE
  // =========================================================================
  // Helper: sample exact lofted surface between two stations and push outward along surface normal
  const addLoftSurfacePatch = (
    stStart: LoftStation,
    stEnd: LoftStation,
    theta0: number,
    theta1: number,
    uSegs: number,
    vSegs: number,
    normalOffset: number,
    mat: THREE.Material,
  ) => {
    const pos: number[] = [];
    const evalSurf = (u: number, v: number): [number, number, number] => {
      const th = theta0 + (theta1 - theta0) * u;
      const pA = evalStationPoint(stStart, th);
      const pB = evalStationPoint(stEnd, th);
      const px = pA[0] + (pB[0] - pA[0]) * v;
      const py = pA[1] + (pB[1] - pA[1]) * v;
      const pz = pA[2] + (pB[2] - pA[2]) * v;

      // Finite-difference surface tangent vectors for outward normal
      const eps = 0.01;
      const thE = th + eps;
      const pAe = evalStationPoint(stStart, thE);
      const pBe = evalStationPoint(stEnd, thE);
      const duX = pAe[0] + (pBe[0] - pAe[0]) * v - px;
      const duY = pAe[1] + (pBe[1] - pAe[1]) * v - py;
      const duZ = pAe[2] + (pBe[2] - pAe[2]) * v - pz;
      const dvX = pB[0] - pA[0];
      const dvY = pB[1] - pA[1];
      const dvZ = pB[2] - pA[2];
      // dv x du points strictly outward for our Station(front->rear) x Theta(CCW) grid
      let nx = dvY * duZ - dvZ * duY;
      let ny = dvZ * duX - dvX * duZ;
      let nz = dvX * duY - dvY * duX;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;
      return [px + nx * normalOffset, py + ny * normalOffset, pz + nz * normalOffset];
    };

    const grid: [number, number, number][][] = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const row: [number, number, number][] = [];
      for (let iu = 0; iu <= uSegs; iu++) {
        row.push(evalSurf(iu / uSegs, iv / vSegs));
      }
      grid.push(row);
    }

    for (let iv = 0; iv < vSegs; iv++) {
      const rowA = grid[iv]!;
      const rowB = grid[iv + 1]!;
      for (let iu = 0; iu < uSegs; iu++) {
        const q00 = rowA[iu]!;
        const q01 = rowA[iu + 1]!;
        const q10 = rowB[iu]!;
        const q11 = rowB[iu + 1]!;
        pushTri(pos, q00, q10, q11);
        pushTri(pos, q00, q11, q01);
      }
    }
    const mesh = new THREE.Mesh(makeLoftGeo(pos), mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    staticRaw.add(mesh);
  };

  // Sub-interpolate loft station along Z for exact partial spans
  const lerpStation = (a: LoftStation, b: LoftStation, t: number): LoftStation => ({
    z: a.z + (b.z - a.z) * t,
    halfW: a.halfW + (b.halfW - a.halfW) * t,
    yBot: a.yBot + (b.yBot - a.yBot) * t,
    yTop: a.yTop + (b.yTop - a.yTop) * t,
  });

  const st1 = fuselageStations[1]!;
  const st2 = fuselageStations[2]!;
  const st3 = fuselageStations[3]!;

  // Wrap-around Panoramic Cockpit Windshield on exact Station 2 -> Station 3 loft surface
  const wsSt0 = lerpStation(st2, st3, 0.05);
  const wsSt1 = lerpStation(st2, st3, 0.93);
  const wsFrameSt0 = lerpStation(st2, st3, 0.01);
  const wsFrameSt1 = lerpStation(st2, st3, 0.97);
  const halfArc = 0.96; // ~55 deg wrap-around each side from top center (PI/2)

  // Matte-charcoal outer frame (+0.025m) & center pillar (+0.038m)
  addLoftSurfacePatch(
    wsFrameSt0,
    wsFrameSt1,
    Math.PI / 2 - halfArc - 0.05,
    Math.PI / 2 + halfArc + 0.05,
    10,
    2,
    0.025,
    frameDarkMat,
  );
  addLoftSurfacePatch(
    wsFrameSt0,
    wsFrameSt1,
    Math.PI / 2 - 0.045,
    Math.PI / 2 + 0.045,
    1,
    1,
    0.038,
    frameDarkMat,
  );

  // Two large angled steel-blue windshield panes (+0.035m outward along face normal)
  addLoftSurfacePatch(wsSt0, wsSt1, Math.PI / 2 - halfArc, Math.PI / 2 - 0.055, 5, 2, 0.035, glassMat);
  addLoftSurfacePatch(wsSt0, wsSt1, Math.PI / 2 + 0.055, Math.PI / 2 + halfArc, 5, 2, 0.035, glassMat);

  // Crisp diagonal sky-shine reflection stripes (+0.039m)
  const shineSt0 = lerpStation(st2, st3, 0.14);
  const shineSt1 = lerpStation(st2, st3, 0.86);
  addLoftSurfacePatch(shineSt0, shineSt1, Math.PI / 2 - 0.68, Math.PI / 2 - 0.56, 1, 1, 0.039, glassShineMat);
  addLoftSurfacePatch(shineSt0, shineSt1, Math.PI / 2 + 0.34, Math.PI / 2 + 0.46, 1, 1, 0.039, glassShineMat);

  // Twin slim black windshield wipers at bottom glass frame (+0.045m proud)
  for (const wx of [-0.32, 0.32]) {
    const wiper = addBox(0.32, 0.018, 0.022, wx, 1.38, 2.52, frameDarkMat, false, false);
    wiper.rotation.x = -0.58;
    wiper.rotation.z = wx > 0 ? -0.22 : 0.22;
  }

  // 2 Small dark-tinted lower chin windows (z = +2.60m to +2.95m, +0.025m outward)
  const chinSt0 = lerpStation(st1, st2, 0.36); // z ~ 2.95m
  const chinSt1 = lerpStation(st1, st2, 0.92); // z ~ 2.60m
  for (const side of [-1, 1]) {
    const thC = side > 0 ? 0.58 : Math.PI - 0.58;
    const thA = thC - 0.24;
    const thB = thC + 0.24;
    addLoftSurfacePatch(chinSt0, chinSt1, thA - 0.05, thB + 0.05, 2, 1, 0.018, frameDarkMat);
    addLoftSurfacePatch(chinSt0, chinSt1, thA, thB, 2, 1, 0.025, chinGlassMat);
  }

  // 2 Flush Side Cockpit Windows (z = +1.55m to +2.30m, +0.025m outward)
  const sideCockpitSt0 = lerpStation(st2, st3, 0.25); // z = 2.30m
  const sideCockpitSt1 = st3; // z = 1.55m
  for (const side of [-1, 1]) {
    const thBase = side > 0 ? 0.26 : Math.PI - 0.26;
    addLoftSurfacePatch(
      sideCockpitSt0,
      sideCockpitSt1,
      thBase - 0.2,
      thBase + 0.2,
      2,
      1,
      0.018,
      frameDarkMat,
    );
    addLoftSurfacePatch(
      sideCockpitSt0,
      sideCockpitSt1,
      thBase - 0.16,
      thBase + 0.16,
      2,
      1,
      0.025,
      glassMat,
    );
  }

  // Continuous flush gold pinstripe along green flank at y = 1.06m, 3 cabin windows & Presidential Seals
  for (const side of [-1, 1]) {
    // Tapered gold pinstripe hugging the hull from z = +2.35 to -1.65 at y = 1.06m
    addBox(0.016, 0.036, 2.86, side * 0.876, 1.06, 0.15, goldMat, false, false);
    const noseStripe = addBox(0.016, 0.036, 0.82, side * 0.79, 1.03, 1.94, goldMat, false, false);
    noseStripe.rotation.y = side * -0.19;

    // 3 Rounded-Corner Cabin Windows (y = 1.24..1.52m; starboard 3, port 2 aft of VIP door)
    const winZs = side < 0 ? [0.55, -0.25, -1.05] : [-0.25, -1.05];
    for (const wz of winZs) {
      addBox(0.016, 0.34, 0.52, side * 0.878, 1.36, wz, frameDarkMat, false, false);
      addBox(0.02, 0.28, 0.44, side * 0.882, 1.36, wz, glassMat, false, false);
      const hi = addBox(0.012, 0.22, 0.06, side * 0.89, 1.36, wz, glassShineMat, false, false);
      hi.rotation.x = 0.35;
    }

    // Circular Gold Presidential Seal (r = 0.21m, flush x = +-0.885m)
    const sealOut = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.018, 18), goldMat);
    sealOut.rotation.z = Math.PI / 2;
    sealOut.position.set(side * 0.882, 1.06, 1.34);
    staticRaw.add(sealOut);
    const sealIn = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.022, 18), navySealMat);
    sealIn.rotation.z = Math.PI / 2;
    sealIn.position.set(side * 0.885, 1.06, 1.34);
    staticRaw.add(sealIn);
    const sealDot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.026, 12), goldMat);
    sealDot.rotation.z = Math.PI / 2;
    sealDot.position.set(side * 0.888, 1.06, 1.34);
    staticRaw.add(sealDot);
  }

  // =========================================================================
  // 3. REALISTIC RECESSED VIP CABIN DOORWAY INTERIOR & DEPLOYED STAIRS
  // =========================================================================
  // Outer matte-charcoal rubber door frame (+0.015m proud)
  addBox(0.04, 1.02, 0.78, 0.875, 1.12, 0.58, frameDarkMat, true);
  // Deep shadowed cabin interior backing (#1d242b)
  addBox(0.05, 0.92, 0.66, 0.882, 1.12, 0.58, cabinDarkMat, false, false);
  // Warm illuminated upper cabin headliner strip (#f2e2be)
  addBox(0.056, 0.1, 0.62, 0.886, 1.52, 0.58, cabinHeadlinerMat, false, false);
  // Subtle tan/cream VIP cabin seat silhouette (#d6c4a8) inside dark doorway
  addBox(0.054, 0.38, 0.24, 0.885, 0.95, 0.44, cabinSeatMat, false, false);
  addBox(0.054, 0.12, 0.28, 0.885, 0.8, 0.48, cabinSeatMat, false, false);
  // Navy threshold sill
  addBox(0.06, 0.06, 0.68, 0.886, 0.65, 0.58, navySealMat, false, false);

  // Fold-down integrated boarding stairs hinged at (0.88, 0.62, 0.58) down to (1.68, 0.0, 0.58)
  for (const sz of [0.24, 0.92]) {
    const cheek = addBox(0.98, 0.055, 0.05, 1.28, 0.31, sz, alumMat, true);
    cheek.rotation.z = -0.66;
    const rail = addBox(0.98, 0.028, 0.028, 1.34, 0.72, sz, chromeMat, true, false);
    rail.rotation.z = -0.66;
    addBox(0.028, 0.41, 0.028, 1.66, 0.22, sz, chromeMat, false, false);
    addBox(0.028, 0.41, 0.028, 0.92, 0.8, sz, chromeMat, false, false);
  }
  for (let st = 0; st < 5; st++) {
    const t = (st + 0.5) / 5;
    addBox(0.2, 0.028, 0.64, 1.62 - t * 0.7, 0.08 + t * 0.5, 0.58, alumMat, true);
  }

  // =========================================================================
  // 4. SLEEK AERODYNAMIC CONTOURED ENGINE COWLING & SIDE-CHEEK INTAKES
  // =========================================================================
  {
    const cowlStations: LoftStation[] = [
      { z: 1.26, halfW: 0.12, yBot: 1.94, yTop: 2.06 }, // Flows smoothly into cockpit roof
      { z: 0.82, halfW: 0.42, yBot: 1.94, yTop: 2.3 },
      { z: 0.35, halfW: 0.48, yBot: 1.95, yTop: 2.38 },
      { z: -0.55, halfW: 0.48, yBot: 1.95, yTop: 2.38 },
      { z: -1.09, halfW: 0.34, yBot: 1.94, yTop: 2.28 },
    ];
    const segs = 16;
    const rings = cowlStations.map((st) => {
      const ring: [number, number, number][] = [];
      for (let j = 0; j < segs; j++) {
        ring.push(evalStationPoint(st, (j / segs) * Math.PI * 2));
      }
      return ring;
    });
    const cowlPos: number[] = [];
    const cFront: [number, number, number] = [0, 2.0, 1.28];
    const cBack: [number, number, number] = [0, 2.11, -1.11];
    const rF = rings[0]!;
    const rB = rings[rings.length - 1]!;
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      pushTri(cowlPos, cFront, rF[j]!, rF[jn]!);
      pushTri(cowlPos, cBack, rB[jn]!, rB[j]!);
    }
    for (let i = 0; i < cowlStations.length - 1; i++) {
      const rA = rings[i]!;
      const rB2 = rings[i + 1]!;
      for (let j = 0; j < segs; j++) {
        const jn = (j + 1) % segs;
        pushTri(cowlPos, rA[j]!, rB2[j]!, rB2[jn]!);
        pushTri(cowlPos, rA[j]!, rB2[jn]!, rA[jn]!);
      }
    }
    const cowlMesh = new THREE.Mesh(makeLoftGeo(cowlPos), whiteTopMat);
    cowlMesh.castShadow = true;
    cowlMesh.receiveShadow = true;
    cowlMesh.userData['outline'] = true;
    staticRaw.add(cowlMesh);
  }

  // Two sleek recessed side-cheek turbine air intakes + angled rear turbine exhaust ducts
  for (const side of [-1, 1]) {
    // Elongated teardrop side-cheek intake blister integrated into fairing flank
    const blister = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), whiteTopMat);
    blister.scale.set(0.65, 0.85, 2.6);
    blister.position.set(side * 0.44, 2.17, 0.45);
    blister.rotation.y = side * 0.12;
    blister.castShadow = true;
    blister.userData['outline'] = true;
    staticRaw.add(blister);

    // Dark angled side-cheek intake grille facing forward-outward
    const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 10), intakeBackMat);
    grille.scale.set(0.55, 1.0, 0.95);
    grille.rotation.x = Math.PI / 2;
    grille.rotation.z = side * -0.24;
    grille.position.set(side * 0.49, 2.17, 0.78);
    staticRaw.add(grille);

    const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 12), charcoalMat);
    exh.rotation.x = Math.PI / 2 + 0.16;
    exh.rotation.z = -side * 0.18;
    exh.position.set(side * 0.32, 2.16, -1.16);
    exh.userData['outline'] = true;
    staticRaw.add(exh);
  }

  // =========================================================================
  // 5. 4-BLADE MAIN ROTOR HUB & GENTLY DROOPING LANDED BLADES (r = 4.30m)
  // =========================================================================
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.42, 12), charcoalMat);
  mast.position.set(0, 2.54, 0.08);
  mast.userData['outline'] = true;
  staticRaw.add(mast);
  const swash = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14), chromeMat);
  swash.position.set(0, 2.62, 0.08);
  staticRaw.add(swash);
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.16, 14), charcoalMat);
  hubCap.position.set(0, 2.8, 0.08);
  hubCap.userData['outline'] = true;
  staticRaw.add(hubCap);

  for (let b = 0; b < 4; b++) {
    const ang = (b * Math.PI) / 2 + Math.PI / 4;
    const bg = new THREE.Group();
    bg.position.set(0, 2.76, 0.08);
    bg.rotation.y = ang;
    bg.rotation.z = -0.044;

    addBox(0.45, 0.06, 0.1, 0.34, 0, 0, charcoalMat, false, false, bg);
    addBox(3.55, 0.036, 0.26, 2.28, 0, 0, bladeMat, false, true, bg);
    addBox(0.36, 0.038, 0.264, 4.12, 0, 0, yellowTipMat, false, false, bg);
    staticRaw.add(bg);
  }

  // =========================================================================
  // 6. SCULPTED SPONSONS, TRICYCLE LANDING GEAR & WHEEL CHOCKS (y = 0)
  // =========================================================================
  for (const side of [-1, 1]) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), oliveMat);
    sp.scale.set(0.85, 0.72, 2.25);
    sp.position.set(side * 1.12, 0.76, -0.85);
    sp.castShadow = true;
    sp.userData['outline'] = true;
    staticRaw.add(sp);
    addBox(0.02, 0.03, 0.9, side * 1.37, 0.76, -0.85, goldMat, false, false);
    const nav = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 6),
      side > 0 ? portRedNavMat : stbdGreenNavMat,
    );
    nav.position.set(side * 1.39, 0.76, -0.85);
    staticRaw.add(nav);

    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.56, 8), chromeMat);
    strut.position.set(side * 1.14, 0.48, -0.85);
    staticRaw.add(strut);
    for (const wx of [side * 1.0, side * 1.28]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 16), charcoalMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.26, -0.85);
      tire.castShadow = true;
      tire.userData['outline'] = true;
      staticRaw.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.148, 12), alumMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.26, -0.85);
      staticRaw.add(hub);
    }
    addBox(0.42, 0.08, 0.09, side * 1.14, 0.04, -0.56, yellowTipMat, true, false);
    addBox(0.42, 0.08, 0.09, side * 1.14, 0.04, -1.14, yellowTipMat, true, false);
  }

  const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.54, 8), chromeMat);
  noseStrut.position.set(0, 0.42, 2.35);
  staticRaw.add(noseStrut);
  for (const nx of [-0.11, 0.11]) {
    const nTire = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14), charcoalMat);
    nTire.rotation.z = Math.PI / 2;
    nTire.position.set(nx, 0.2, 2.35);
    nTire.castShadow = true;
    nTire.userData['outline'] = true;
    staticRaw.add(nTire);
    const nHub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.108, 10), alumMat);
    nHub.rotation.z = Math.PI / 2;
    nHub.position.set(nx, 0.2, 2.35);
    staticRaw.add(nHub);
  }

  // =========================================================================
  // 7. CORRECTLY TAPERED TAIL BOOM & SWEPT AERODYNAMIC TAIL FIN
  // =========================================================================
  // Wide end (r=0.54m) at z=-1.60m blending into fuselage, tapering to r=0.22m at z=-4.35m
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.22, 2.85, 14), oliveMat);
  tailBoom.rotation.x = Math.PI / 2 - 0.12;
  tailBoom.position.set(0, 1.38, -2.92);
  tailBoom.castShadow = true;
  tailBoom.userData['outline'] = true;
  staticRaw.add(tailBoom);

  // Swept Trapezoidal Aerodynamic Vertical Tail Pylon (ExtrudeGeometry ~32 deg backward sweep)
  {
    const finShape = new THREE.Shape();
    finShape.moveTo(-4.42, 1.48);
    finShape.lineTo(-3.72, 1.48);
    finShape.lineTo(-4.35, 3.12);
    finShape.lineTo(-4.82, 3.12);
    finShape.closePath();

    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    finGeo.translate(0, 0, -0.07);
    finGeo.rotateY(-Math.PI / 2);
    const finMesh = new THREE.Mesh(finGeo, oliveMat);
    finMesh.castShadow = true;
    finMesh.receiveShadow = true;
    finMesh.userData['outline'] = true;
    staticRaw.add(finMesh);
  }

  // Crisp US Flag flush on both sides of upper swept tail fin
  for (const side of [-1, 1]) {
    for (let s = 0; s < 5; s++) {
      addBox(
        0.012,
        0.068,
        0.52,
        side * 0.105,
        2.32 + s * 0.068,
        -4.44,
        s % 2 === 0 ? usRedMat : whiteTopMat,
        false,
        false,
      );
    }
    addBox(0.016, 0.18, 0.24, side * 0.107, 2.5, -4.3, navySealMat, false, false);
  }

  // Cantilevered horizontal tail stabilizer on starboard (-X) side
  addBox(1.12, 0.08, 0.44, -0.62, 1.65, -4.18, oliveMat, true);

  // Canted 4-Blade Tail Rotor on upper port (+X) side of swept tail fin
  const trHub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 10), charcoalMat);
  trHub.rotation.z = Math.PI / 2;
  trHub.position.set(0.18, 2.86, -4.58);
  staticRaw.add(trHub);
  for (let b = 0; b < 4; b++) {
    const tbg = new THREE.Group();
    tbg.position.set(0.22, 2.86, -4.58);
    tbg.rotation.x = (b * Math.PI) / 2 + Math.PI / 4;
    addBox(0.025, 0.68, 0.1, 0, 0.34, 0, bladeMat, false, false, tbg);
    addBox(0.028, 0.14, 0.104, 0, 0.64, 0, yellowTipMat, false, false, tbg);
    staticRaw.add(tbg);
  }

  const tailNav = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), whiteNavMat);
  tailNav.position.set(0, 1.68, -4.45);
  staticRaw.add(tailNav);
  for (const az of [0.8, -0.2, -2.5]) {
    addBox(0.02, 0.18, 0.08, 0, 0.46, az, charcoalMat, false, false);
  }

  const tailBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2e2e,
    emissive: 0xff2e2e,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const tailBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), tailBeaconMat);
  tailBeacon.position.set(0, 3.19, -4.64);
  tailBeacon.userData['dynamic'] = true;
  group.add(tailBeacon);

  // =========================================================================
  // 8. SALUTING US MARINE DRESS BLUES SENTRY (CLEAR OF STAIRS & HANDRAIL)
  // =========================================================================
  if (includeMarineSentry) {
    const marineNavyMat = new THREE.MeshStandardMaterial({ color: 0x1b263b, roughness: 0.78 });
    const marineBlueMat = new THREE.MeshStandardMaterial({ color: 0x2b5088, roughness: 0.78 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.75 });
    const mg = new THREE.Group();
    mg.position.set(1.75, 0.0, 1.33); // Cleanly clear of bottom step & handrail (z=0.58+0.75)
    mg.rotation.y = Math.PI * 0.5;

    for (const lx of [-0.09, 0.09]) {
      addBox(0.13, 0.78, 0.15, lx, 0.39, 0, marineBlueMat, false, true, mg);
      addBox(0.02, 0.76, 0.04, lx + (lx > 0 ? 0.065 : -0.065), 0.39, 0, usRedMat, false, false, mg);
      addBox(0.14, 0.08, 0.19, lx, 0.04, 0.02, charcoalMat, false, false, mg);
    }
    addBox(0.36, 0.5, 0.2, 0, 1.03, 0, marineNavyMat, true, true, mg);
    addBox(0.38, 0.07, 0.22, 0, 0.82, 0, whiteTopMat, false, false, mg);
    addBox(0.08, 0.075, 0.03, 0, 0.82, 0.115, goldMat, false, false, mg);
    addBox(0.18, 0.19, 0.18, 0, 1.38, 0, skinMat, false, true, mg);
    addBox(0.22, 0.08, 0.22, 0, 1.5, 0, whiteTopMat, true, true, mg);
    addBox(0.2, 0.03, 0.1, 0, 1.46, 0.11, charcoalMat, false, false, mg);
    addBox(0.09, 0.44, 0.09, 0.23, 1.04, 0, marineNavyMat, false, true, mg);
    addBox(0.08, 0.09, 0.08, 0.23, 0.79, 0, whiteTopMat, false, false, mg);

    const salUpper = addBox(0.09, 0.28, 0.09, -0.25, 1.24, 0.04, marineNavyMat, false, true, mg);
    salUpper.rotation.z = -0.65;
    const salFore = addBox(0.08, 0.26, 0.08, -0.24, 1.4, 0.12, marineNavyMat, false, true, mg);
    salFore.rotation.z = 0.85;
    addBox(0.07, 0.08, 0.07, -0.13, 1.47, 0.14, whiteTopMat, false, false, mg);

    staticRaw.add(mg);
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
    update(elapsed: number) {
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.2), 3);
      tailBeaconMat.emissiveIntensity = 0.25 + pulse * 2.1;
    },
  };
}
