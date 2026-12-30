import * as THREE from 'three';
import {
  createSecretServiceSuburban,
  type SecretServiceSuburbanInstance,
} from '../game/vehicles/SecretServiceSuburban';
import {
  createPresidentialLimousine,
  type PresidentialLimousineInstance,
} from '../game/vehicles/TheBeastLimousine';

export interface TrailerHelicopterInstance {
  group: THREE.Group;
  /** Deterministic update strictly from trailer elapsedSec (supports scrubbing). */
  update(elapsedSec: number): { rotorGain: number };
}

export type TrailerLimoInstance = PresidentialLimousineInstance;
export type TrailerSuvInstance = SecretServiceSuburbanInstance;

export function createTrailerLimo(): TrailerLimoInstance {
  return createPresidentialLimousine();
}

export function createTrailerSuv(enableEcmRoof: boolean): TrailerSuvInstance {
  return createSecretServiceSuburban({ enableEcmRoof, enableStrobes: true });
}

interface LoftStation {
  z: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

function evalSuperellipse(
  st: LoftStation,
  theta: number,
  power = 0.78,
): [number, number, number] {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const sx = Math.sign(cos) * Math.pow(Math.abs(cos), power);
  const sy = Math.sign(sin) * Math.pow(Math.abs(sin), power);
  return [st.cx + sx * st.rx, st.cy + sy * st.ry, st.z];
}

function buildLoftedSurface(
  stations: LoftStation[],
  thetaStart: number,
  thetaEnd: number,
  radialSegs: number,
  mat: THREE.Material,
  power = 0.78,
): THREE.Mesh {
  const positions: number[] = [];
  const rings: Array<Array<[number, number, number]>> = [];

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s]!;
    const ring: Array<[number, number, number]> = [];
    for (let i = 0; i <= radialSegs; i++) {
      const a = thetaStart + ((thetaEnd - thetaStart) * i) / radialSegs;
      ring.push(evalSuperellipse(st, a, power));
    }
    rings.push(ring);
  }

  for (let s = 0; s < stations.length - 1; s++) {
    const r0 = rings[s]!;
    const r1 = rings[s + 1]!;
    for (let i = 0; i < radialSegs; i++) {
      const a = r0[i]!;
      const b = r0[i + 1]!;
      const c = r1[i]!;
      const d = r1[i + 1]!;
      positions.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
      positions.push(b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildGoldCheatline(
  stations: LoftStation[],
  thetaCenter: number,
  halfBandRad: number,
  mat: THREE.Material,
): THREE.Mesh {
  // Slightly proud (+1.5%) thin band hugging both flanks along the white/green seam
  const proudStations = stations.map((st) => ({
    ...st,
    rx: st.rx * 1.015 + 0.008,
    ry: st.ry * 1.015 + 0.004,
  }));
  const mesh = buildLoftedSurface(
    proudStations,
    thetaCenter - halfBandRad,
    thetaCenter + halfBandRad,
    2,
    mat,
  );
  mesh.castShadow = false;
  return mesh;
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Builds the detailed trailer-only presidential helicopter:
 * - ~9.0m fuselage, 10.0m rotor diameter, ~4.5m total height
 * - +Z = nose, -Z = tail, +X = port (left, fold-down stairs), y = 0 = wheels ground contact
 * - < 20,000 triangles, zero external textures, MeshStandardMaterial PBR
 */
export function createTrailerHelicopter(): TrailerHelicopterInstance {
  const group = new THREE.Group();
  group.name = 'trailer-marine-one';

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Materials
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x10291f,
    roughness: 0.34,
    metalness: 0.08,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xe9ecea,
    roughness: 0.38,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe2b842,
    roughness: 0.28,
    metalness: 0.24,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1a3448,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcfd6dc,
    roughness: 0.32,
    metalness: 0.35,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1f242b,
    roughness: 0.58,
    metalness: 0.14,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1c2026,
    roughness: 0.86,
    metalness: 0.02,
  });
  const tipYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf2c94c,
    roughness: 0.4,
    metalness: 0.06,
  });
  const redNavMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff2b2b,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });
  const greenNavMat = new THREE.MeshStandardMaterial({
    color: 0x22e568,
    emissive: 0x22e568,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b22,
    emissive: 0xff3b22,
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });

  // 1. Continuous 14-station lofted fuselage (~9.0 units long: z = -5.15 .. +3.85)
  const hullStations: LoftStation[] = [
    { z: 3.85, cx: 0, cy: 1.02, rx: 0.05, ry: 0.05 },
    { z: 3.65, cx: 0, cy: 1.05, rx: 0.36, ry: 0.32 },
    { z: 3.2, cx: 0, cy: 1.12, rx: 0.72, ry: 0.58 },
    { z: 2.45, cx: 0, cy: 1.32, rx: 0.96, ry: 0.82 },
    { z: 1.5, cx: 0, cy: 1.48, rx: 1.08, ry: 0.98 },
    { z: 0.1, cx: 0, cy: 1.48, rx: 1.08, ry: 0.98 },
    { z: -1.1, cx: 0, cy: 1.5, rx: 0.96, ry: 0.9 },
    { z: -2.15, cx: 0, cy: 1.6, rx: 0.64, ry: 0.64 },
    { z: -3.2, cx: 0, cy: 1.78, rx: 0.38, ry: 0.38 },
    { z: -4.25, cx: 0, cy: 1.96, rx: 0.25, ry: 0.27 },
    { z: -5.15, cx: 0, cy: 2.08, rx: 0.12, ry: 0.16 },
  ];

  // White upper crown & deep glossy green lower fuselage
  bodyPivot.add(buildLoftedSurface(hullStations, 0.04 * Math.PI, 0.96 * Math.PI, 14, whiteMat));
  bodyPivot.add(buildLoftedSurface(hullStations, 0.96 * Math.PI, 2.04 * Math.PI, 16, greenMat));

  // Thin gold stripe along both flanks between white top and green body (cabin & forward boom)
  const stripeStations = hullStations.slice(2, 9);
  bodyPivot.add(buildGoldCheatline(stripeStations, 0.04 * Math.PI, 0.022 * Math.PI, goldMat));
  bodyPivot.add(buildGoldCheatline(stripeStations, 0.96 * Math.PI, 0.022 * Math.PI, goldMat));

  // 2. Curved cockpit windscreen with thin frames
  const windscreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 18, 12, -0.52 * Math.PI, 1.04 * Math.PI, 0.14 * Math.PI, 0.38 * Math.PI),
    glassMat,
  );
  windscreen.scale.set(1.06, 0.86, 1.18);
  windscreen.position.set(0, 1.44, 2.26);
  windscreen.rotation.x = 0.22;
  bodyPivot.add(windscreen);

  // Thin windscreen center mullion & side A-pillars
  const centerPost = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.72, 0.04), darkMat);
  centerPost.position.set(0, 1.78, 3.16);
  centerPost.rotation.x = -0.62;
  bodyPivot.add(centerPost);

  for (const side of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.74, 0.04), darkMat);
    aPillar.position.set(side * 0.56, 1.76, 3.0);
    aPillar.rotation.set(-0.56, side * 0.28, side * 0.14);
    bodyPivot.add(aPillar);
  }

  // 3. Five cabin windows per side (dark blue-tinted glass + brushed metal frames)
  const winZPositions = [1.32, 0.68, 0.04, -0.6, -1.22];
  const winFrameGeo = new THREE.BoxGeometry(0.035, 0.42, 0.52);
  const winGlassGeo = new THREE.BoxGeometry(0.045, 0.35, 0.45);
  for (const side of [-1, 1]) {
    for (let i = 0; i < winZPositions.length; i++) {
      const wz = winZPositions[i]!;
      const wx = side * (i === 4 ? 0.99 : 1.07);
      const frame = new THREE.Mesh(winFrameGeo, metalMat);
      frame.position.set(wx, 1.62, wz);
      bodyPivot.add(frame);
      const pane = new THREE.Mesh(winGlassGeo, glassMat);
      pane.position.set(wx + side * 0.008, 1.62, wz);
      bodyPivot.add(pane);
    }
  }

  // 4. Two streamlined lofted engine housings on roof with recessed intakes & brushed exhausts
  const engStations: LoftStation[] = [
    { z: 1.55, cx: 0, cy: 0, rx: 0.06, ry: 0.06 },
    { z: 1.25, cx: 0, cy: 0, rx: 0.26, ry: 0.24 },
    { z: 0.2, cx: 0, cy: 0, rx: 0.32, ry: 0.29 },
    { z: -0.95, cx: 0, cy: 0, rx: 0.26, ry: 0.24 },
    { z: -1.45, cx: 0, cy: 0, rx: 0.14, ry: 0.14 },
  ];
  for (const side of [-1, 1]) {
    const engGroup = new THREE.Group();
    engGroup.position.set(side * 0.38, 2.46, 0);
    engGroup.add(buildLoftedSurface(engStations, 0, Math.PI * 2, 16, whiteMat, 0.85));

    const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 16), metalMat);
    intakeRing.position.set(0, 0, 1.32);
    engGroup.add(intakeRing);

    const intakeHole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 14), darkMat);
    intakeHole.rotation.x = Math.PI / 2;
    intakeHole.position.set(0, 0, 1.28);
    engGroup.add(intakeHole);

    const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.34, 14), metalMat);
    exhaustPipe.rotation.x = Math.PI / 2 + 0.15;
    exhaustPipe.position.set(0, -0.02, -1.48);
    engGroup.add(exhaustPipe);

    bodyPivot.add(engGroup);
  }

  // 5. Streamlined side sponsons holding rear wheels + red/green navigation lights
  const sponsonStations: LoftStation[] = [
    { z: 0.65, cx: 0, cy: 0, rx: 0.08, ry: 0.08 },
    { z: 0.25, cx: 0, cy: 0, rx: 0.32, ry: 0.22 },
    { z: -0.65, cx: 0, cy: 0, rx: 0.34, ry: 0.23 },
    { z: -1.45, cx: 0, cy: 0, rx: 0.22, ry: 0.16 },
    { z: -1.85, cx: 0, cy: 0, rx: 0.06, ry: 0.05 },
  ];
  for (const side of [-1, 1]) {
    const sp = buildLoftedSurface(sponsonStations, 0, Math.PI * 2, 12, greenMat, 0.8);
    sp.position.set(side * 1.16, 0.72, 0);
    bodyPivot.add(sp);

    // Port (+X) = Red nav light, Starboard (-X) = Green nav light
    const navLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      side > 0 ? redNavMat : greenNavMat,
    );
    navLight.position.set(side * 1.48, 0.74, -0.2);
    bodyPivot.add(navLight);
  }

  // 6. Upswept swept vertical tail fin, US flag, horizontal stabilizer & beacons
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(1.08, 0);
  finShape.lineTo(0.54, 1.56);
  finShape.lineTo(-0.14, 1.56);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  finGeo.rotateY(Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, greenMat);
  fin.position.set(-0.06, 1.98, -4.45);
  fin.castShadow = true;
  bodyPivot.add(fin);

  // Geometric US flag on both sides of the tail fin (zero external textures)
  const cantonMat = new THREE.MeshStandardMaterial({ color: 0x1e3866, roughness: 0.5 });
  const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xb5332a, roughness: 0.5 });
  for (const side of [-1, 1]) {
    const flagGroup = new THREE.Group();
    flagGroup.position.set(side * 0.088, 2.86, -4.98);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.32, 0.54), whiteMat);
    flagGroup.add(base);
    for (let s = -2; s <= 2; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.032, 0.54), redStripeMat);
      st.position.y = s * 0.06;
      flagGroup.add(st);
    }
    const canton = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.24), cantonMat);
    canton.position.set(0, 0.07, 0.14);
    flagGroup.add(canton);
    bodyPivot.add(flagGroup);
  }

  // Horizontal stabilizer
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.075, 0.48), greenMat);
  hStab.position.set(0, 2.12, -5.05);
  hStab.castShadow = true;
  bodyPivot.add(hStab);

  // Dorsal & tail anti-collision blinking beacons + antennas
  const tailBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), beaconMat);
  tailBeacon.position.set(0, 3.6, -4.86);
  bodyPivot.add(tailBeacon);

  const bellyBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), beaconMat);
  bellyBeacon.position.set(0, 0.48, -0.35);
  bodyPivot.add(bellyBeacon);

  const dorsalWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.52, 6), darkMat);
  dorsalWhip.position.set(0, 2.66, -2.5);
  dorsalWhip.rotation.x = -0.25;
  bodyPivot.add(dorsalWhip);

  const ventralBlade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.16), darkMat);
  ventralBlade.position.set(0, 0.44, 0.85);
  bodyPivot.add(ventralBlade);

  // 7. Landing gear with struts, tyres and brushed-metal hubs (resting flush at y = 0)
  const addGear = (x: number, r: number, z: number, strutH: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, r, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.195, 14), metalMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);
    bodyPivot.add(wg);

    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, strutH, 8), metalMat);
    strut.position.set(x, r + strutH * 0.5, z);
    bodyPivot.add(strut);
  };
  addGear(0, 0.18, 2.75, 0.58);
  addGear(-1.18, 0.22, -0.45, 0.54);
  addGear(1.18, 0.22, -0.45, 0.54);

  // 8. Port cabin door (+X) with fold-down stairs and handrails
  const stairsPivot = new THREE.Group();
  stairsPivot.position.set(1.04, 0.58, 1.56);
  const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.18, 0.72), whiteMat);
  doorSlab.position.set(0.03, 0.59, 0);
  stairsPivot.add(doorSlab);
  for (let s = 0; s < 4; s++) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.62), darkMat);
    tread.position.set(0.14, 0.18 + s * 0.25, 0);
    stairsPivot.add(tread);
  }
  for (const hz of [-0.31, 0.31]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), metalMat);
    rail.position.set(0.22, 0.58, hz);
    stairsPivot.add(rail);
  }
  bodyPivot.add(stairsPivot);

  // 9. Main Rotor (10.0m diameter = 5.0m radius, mast + hub + 5 tapered blades with yellow tips + blur disc)
  const mainRotorGroup = new THREE.Group();
  mainRotorGroup.position.set(0, 2.98, 0.12);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.55, 12), metalMat);
  mast.position.y = -0.24;
  mainRotorGroup.add(mast);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.22, 14), darkMat);
  mainRotorGroup.add(hub);

  const bladeRootGeo = new THREE.BoxGeometry(0.24, 0.028, 4.65);
  const bladeTipGeo = new THREE.BoxGeometry(0.2, 0.028, 0.35);
  for (let i = 0; i < 5; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 5) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeRootGeo, darkMat);
    blade.position.z = 2.48;
    blade.castShadow = true;
    arm.add(blade);
    const tip = new THREE.Mesh(bladeTipGeo, tipYellowMat);
    tip.position.z = 4.82;
    arm.add(tip);
    mainRotorGroup.add(arm);
  }

  const blurDiscMat = new THREE.MeshBasicMaterial({
    color: 0xd9e0e6,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(4.95, 36), blurDiscMat);
  blurDisc.rotation.x = -Math.PI / 2;
  blurDisc.position.y = -0.02;
  mainRotorGroup.add(blurDisc);
  bodyPivot.add(mainRotorGroup);

  // 10. Tail Rotor (4 blades on the side of the tail fin)
  const tailRotorGroup = new THREE.Group();
  tailRotorGroup.position.set(0.18, 3.25, -4.96);
  const tailHub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), metalMat);
  tailHub.rotation.z = Math.PI / 2;
  tailRotorGroup.add(tailHub);

  const tailBladeGeo = new THREE.BoxGeometry(0.02, 0.1, 0.82);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.x = (i / 4) * Math.PI * 2;
    const b = new THREE.Mesh(tailBladeGeo, darkMat);
    b.position.z = 0.44;
    arm.add(b);
    tailRotorGroup.add(arm);
  }
  bodyPivot.add(tailRotorGroup);

  const PAD_X = 0;
  const PAD_Y = 0.056;
  const PAD_Z = -18.5;

  const flightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-96, 36.0, -58),
    new THREE.Vector3(-56, 24.0, -40),
    new THREE.Vector3(-22, 11.5, -25),
    new THREE.Vector3(-4, 4.2, -19.5),
    new THREE.Vector3(PAD_X, 2.2, PAD_Z),
  ]);
  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  return {
    group,
    update(elapsedSec: number) {
      // 19.5 - 26.0s: approach on CatmullRomCurve3, banking gently & facing travel
      // 26.0 - 27.2s: level out, brief hover, then descend smoothly onto H pad
      // 27.2 - 27.7s: wheels touch down with small suspension settle
      // 27.7 - 30.5s: rotors slow down & stairs unfold
      if (elapsedSec < 19.5) {
        flightCurve.getPointAt(0, tmpPos);
        flightCurve.getTangentAt(0, tmpTan);
        group.position.copy(tmpPos);
        group.rotation.set(0.08, Math.atan2(tmpTan.x, tmpTan.z), -0.1);
        bodyPivot.position.y = 0;
        stairsPivot.rotation.z = 0;
      } else if (elapsedSec < 26.0) {
        const t = (elapsedSec - 19.5) / 6.5;
        const e = easeInOutCubic(t);
        flightCurve.getPointAt(e, tmpPos);
        flightCurve.getTangentAt(e, tmpTan);
        group.position.copy(tmpPos);

        const targetYaw = Math.atan2(tmpTan.x, tmpTan.z);
        const yawBlend = easeInOutCubic(Math.max(0, (t - 0.7) / 0.3));
        const yaw = THREE.MathUtils.lerp(targetYaw, -Math.PI / 2, yawBlend);
        const bank = Math.sin(t * Math.PI) * -0.14;
        const pitch = (1 - t) * 0.1 - Math.max(0, (t - 0.75) / 0.25) * 0.05;
        group.rotation.set(pitch, yaw, bank);
        bodyPivot.position.y = 0;
        stairsPivot.rotation.z = 0;
      } else if (elapsedSec < 27.2) {
        const t = (elapsedSec - 26.0) / 1.2;
        const descend = t < 0.3 ? 0 : easeInOutCubic((t - 0.3) / 0.7);
        group.position.set(PAD_X, THREE.MathUtils.lerp(2.2, PAD_Y, descend), PAD_Z);
        group.rotation.set(0, -Math.PI / 2, 0);
        bodyPivot.position.y = 0;
        stairsPivot.rotation.z = 0;
      } else if (elapsedSec < 27.7) {
        const st = (elapsedSec - 27.2) / 0.5;
        group.position.set(PAD_X, PAD_Y, PAD_Z);
        group.rotation.set(0, -Math.PI / 2, 0);
        bodyPivot.position.y = -Math.sin(st * Math.PI) * 0.08 * (1 - st * 0.5);
        stairsPivot.rotation.z = 0;
      } else {
        const dtPost = Math.min(1, (elapsedSec - 27.7) / 2.4);
        group.position.set(PAD_X, PAD_Y, PAD_Z);
        group.rotation.set(0, -Math.PI / 2, 0);
        bodyPivot.position.y = 0;
        stairsPivot.rotation.z = -easeInOutCubic(dtPost) * 1.32;
      }

      // Deterministic rotor rotation & blur disc fade
      const fullSpeed = 24.0;
      let rotorSpeedFactor = 1.0;
      let rotorAngle = elapsedSec * fullSpeed;
      if (elapsedSec >= 27.7) {
        const slowT = Math.min(1, (elapsedSec - 27.7) / 2.8);
        rotorSpeedFactor = Math.max(0.08, 1.0 - easeOutCubic(slowT) * 0.92);
        const u = Math.min(2.8, elapsedSec - 27.7);
        const postAngle =
          fullSpeed * (u - 0.46 * ((u * u) / 2.8)) +
          Math.max(0, elapsedSec - 30.5) * fullSpeed * 0.08;
        rotorAngle = 27.7 * fullSpeed + postAngle;
      }

      mainRotorGroup.rotation.y = rotorAngle;
      tailRotorGroup.rotation.x = rotorAngle * 1.4;
      blurDiscMat.opacity = 0.2 * rotorSpeedFactor;

      // Blinking anti-collision beacon
      const blinkOn = (elapsedSec % 1.1) < 0.14;
      beaconMat.emissiveIntensity = blinkOn ? 2.6 : 0.2;

      return { rotorGain: rotorSpeedFactor };
    },
  };
}
