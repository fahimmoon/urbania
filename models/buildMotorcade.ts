// @ts-nocheck
import * as THREE from 'three';
import type { MarineOneMaterials } from './materials';
import type { ProceduralTextureSet } from './textures';
import { buildVehicleInteriorCabin } from './buildVehicleInteriors';
import { createEscortMotorcycleFactory } from './buildEscortMotorcycle';

export interface PresidentialMotorcade {
  group: THREE.Group;
  fenderFlags: THREE.Object3D[];
  dispose: () => void;
}

type TrackGeo = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMat = <T extends THREE.Material>(m: T) => T;

interface LowerBodySculptConfig {
  coreWidth: number;
  bevelThickness: number;
  bevelSize: number;
  noseStartZ: number;
  noseTipZ: number;
  noseWrap: number;
  nosePinch: number;
  tailStartZ: number;
  tailTipZ: number;
  tailWrap: number;
  tailPinch: number;
  deckCrownStartY: number;
  hoodCrown: number;
  cowlZ: number;
  powerDomeStrength: number;
  sillTuckY: number;
  sillTuckAmount: number;
  wheelAxles: { z: number; y: number; r: number }[];
  cabinCutout?: {
    minZ: number;
    maxZ: number;
    minY: number;
    halfWidth: number;
  };
}

interface GreenhouseStation {
  z: number;
  beltY: number;
  beltW: number;
  roofY: number;
  roofW: number;
  crownY: number;
}

interface GreenhouseCutouts {
  wsMinZ: number;
  wsMaxZ: number;
  rwMinZ: number;
  rwMaxZ: number;
  sideBays: Array<[number, number, number, number]>;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Builds a museum-grade armored vehicle wheel:
 * - Bump-mapped Kevlar run-flat tire carcass + protective sidewall rim-guard ridge
 * - Cross-drilled & slotted steel brake rotor with radial brushed texture
 * - Sculpted 6-piston armored caliper with metallic bleed/mounting bolts
 * - Vehicle-specific forged alloy spokes, chrome valve stem, 6 lug nuts & center cap
 * Ground contact sits at exact y = -wheelRadius; mount at y = wheelRadius.
 */
function buildArmoredWheel(
  wheelRadius: number,
  tireWidth: number,
  style: 'cadillac' | 'suburban-machined' | 'suburban-blackout',
  materials: MarineOneMaterials,
  trackGeo: TrackGeo,
  isLeftSide: boolean
): THREE.Group {
  const wheel = new THREE.Group();
  wheel.name = 'ArmoredWheel';
  const sign = isLeftSide ? 1 : -1;
  const rimR = wheelRadius * (style === 'cadillac' ? 0.65 : 0.61);
  const hw = tireWidth * 0.5;

  // Sculpted high-resolution Kevlar run-flat tire carcass with rim-protector bead
  const tirePts: THREE.Vector2[] = [
    new THREE.Vector2(rimR * 0.96, -hw * 0.84),
    new THREE.Vector2(rimR * 1.05, -hw * 0.96), // Rim protector lip
    new THREE.Vector2(wheelRadius * 0.84, -hw * 1.03),
    new THREE.Vector2(wheelRadius * 0.955, -hw * 0.93),
    new THREE.Vector2(wheelRadius, -hw * 0.76),
    new THREE.Vector2(wheelRadius, 0),
    new THREE.Vector2(wheelRadius, hw * 0.76),
    new THREE.Vector2(wheelRadius * 0.955, hw * 0.93),
    new THREE.Vector2(wheelRadius * 0.84, hw * 1.03),
    new THREE.Vector2(rimR * 1.05, hw * 0.96),
    new THREE.Vector2(rimR * 0.96, hw * 0.84),
  ];
  const tireGeo = trackGeo(new THREE.LatheGeometry(tirePts, 40));
  tireGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(tireGeo, materials.armoredTireMat));

  // Inner dark wheel barrel
  const barrelGeo = trackGeo(
    new THREE.CylinderGeometry(rimR * 0.99, rimR * 0.99, tireWidth * 0.78, 30)
  );
  barrelGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(barrelGeo, materials.intakeDark));

  // Outer machined/satin rim lip torus + inner stepped bead ring + chrome valve stem
  const lipMat =
    style === 'suburban-blackout' ? materials.tacticalRimMat : materials.alloyRim;
  const spokeMat = style === 'cadillac' ? materials.alloyRim : materials.tacticalRimMat;

  const lipGeo = trackGeo(new THREE.TorusGeometry(rimR * 0.96, 0.022, 12, 34));
  lipGeo.rotateY(Math.PI / 2);
  const lip = new THREE.Mesh(lipGeo, lipMat);
  lip.position.x = sign * (hw * 0.8);
  wheel.add(lip);

  const innerRingGeo = trackGeo(new THREE.TorusGeometry(rimR * 0.88, 0.013, 10, 30));
  innerRingGeo.rotateY(Math.PI / 2);
  const innerRing = new THREE.Mesh(innerRingGeo, spokeMat);
  innerRing.position.x = sign * (hw * 0.69);
  wheel.add(innerRing);

  // Tiny authentic valve stem on outer rim barrel
  const valveGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.006, 0.026, 8));
  const valve = new THREE.Mesh(valveGeo, materials.chrome);
  valve.position.set(sign * (hw * 0.76), rimR * 0.87, 0);
  wheel.add(valve);

  // Cross-drilled & slotted metallic brake rotor disc (proper circular planar UV face!)
  const rotorDiscGeo = trackGeo(new THREE.CircleGeometry(rimR * 0.76, 30));
  rotorDiscGeo.rotateY(sideRotation(sign));
  const rotorFace = new THREE.Mesh(rotorDiscGeo, materials.brakeRotorMat);
  rotorFace.position.x = sign * (hw * 0.28);
  wheel.add(rotorFace);

  const rotorThicknessGeo = trackGeo(
    new THREE.CylinderGeometry(rimR * 0.76, rimR * 0.76, 0.024, 28)
  );
  rotorThicknessGeo.rotateZ(Math.PI / 2);
  const rotorBody = new THREE.Mesh(rotorThicknessGeo, materials.brushedTitanium);
  rotorBody.position.x = sign * (hw * 0.24);
  wheel.add(rotorBody);

  // Rotor center hat bell
  const hatGeo = trackGeo(new THREE.CylinderGeometry(rimR * 0.34, rimR * 0.39, 0.052, 20));
  hatGeo.rotateZ(Math.PI / 2);
  const hat = new THREE.Mesh(hatGeo, materials.darkAnodized);
  hat.position.x = sign * (hw * 0.33);
  wheel.add(hat);

  // Multi-part heavy-duty 6-piston armored brake caliper + silver mounting bolt accents
  const caliperGroup = new THREE.Group();
  caliperGroup.position.set(sign * (hw * 0.32), 0.05, -rimR * 0.56);
  caliperGroup.rotation.x = 0.22;

  const calMain = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.072, rimR * 0.44, rimR * 0.24)),
    style === 'cadillac' ? materials.obsidianPaint : materials.darkAnodized
  );
  caliperGroup.add(calMain);

  const calBoltGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8));
  calBoltGeo.rotateZ(Math.PI / 2);
  for (const by of [-0.04, 0, 0.04]) {
    const bolt = new THREE.Mesh(calBoltGeo, materials.brushedTitanium);
    bolt.position.set(sign * 0.038, by, 0.012);
    caliperGroup.add(bolt);
  }
  wheel.add(caliperGroup);

  // Vehicle-Specific Forged Alloy Spokes
  if (style === 'cadillac') {
    // Cadillac Presidential 7-split-spoke luxury forged wheel (14 angled slender Y-spokes)
    const spokeLen = rimR * 0.85;
    const spokeGeo = trackGeo(new THREE.BoxGeometry(0.026, spokeLen, 0.022));
    for (let i = 0; i < 7; i++) {
      const baseAngle = (i / 7) * Math.PI * 2;
      for (const spread of [-0.145, 0.145]) {
        const a = baseAngle + spread;
        const spoke = new THREE.Mesh(spokeGeo, materials.alloyRim);
        spoke.position.set(
          sign * (hw * 0.7),
          Math.cos(a) * (spokeLen * 0.52),
          Math.sin(a) * (spokeLen * 0.52)
        );
        spoke.rotation.x = -a - spread * 0.65;
        wheel.add(spoke);
      }
    }
  } else {
    // Suburban Heavy-Duty 6-twin-spoke tactical armored rim
    const spokeLen = rimR * 0.84;
    const mainSpokeGeo = trackGeo(new THREE.BoxGeometry(0.032, spokeLen, 0.046));
    const accentGeo = trackGeo(new THREE.BoxGeometry(0.012, spokeLen * 0.88, 0.015));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(mainSpokeGeo, spokeMat);
      spoke.position.set(
        sign * (hw * 0.68),
        Math.cos(a) * (spokeLen * 0.5),
        Math.sin(a) * (spokeLen * 0.5)
      );
      spoke.rotation.x = -a;
      wheel.add(spoke);

      if (style === 'suburban-machined') {
        const accent = new THREE.Mesh(accentGeo, materials.alloyRim);
        accent.position.set(
          sign * (hw * 0.755),
          Math.cos(a) * (spokeLen * 0.5),
          Math.sin(a) * (spokeLen * 0.5)
        );
        accent.rotation.x = -a;
        wheel.add(accent);
      }
    }
  }

  // Sculpted center hub cap + 6 lug nuts ring + center crest disc on Cadillac
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.084, 0.048, 22));
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(
    hubGeo,
    style === 'suburban-blackout' ? materials.darkAnodized : materials.chrome
  );
  hub.position.x = sign * (hw * 0.73);
  wheel.add(hub);

  if (style === 'cadillac') {
    const capCrest = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.075, 0.038)),
      materials.cadillacCrestMat
    );
    capCrest.rotation.y = sideRotation(sign);
    capCrest.position.x = sign * (hw * 0.73 + 0.026);
    wheel.add(capCrest);
  }

  const lugGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 8));
  lugGeo.rotateZ(Math.PI / 2);
  const lugMat = style === 'suburban-blackout' ? materials.brushedTitanium : materials.chrome;
  for (let l = 0; l < 6; l++) {
    const la = (l / 6) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, lugMat);
    lug.position.set(sign * (hw * 0.755), Math.cos(la) * 0.056, Math.sin(la) * 0.056);
    wheel.add(lug);
  }

  return wheel;
}

function sideRotation(sign: number): number {
  return sign > 0 ? Math.PI / 2 : -Math.PI / 2;
}

/**
 * Appends a mathematically exact wheel-arch cutout along y = sillY with ZERO stair-step.
 */
function addExactWheelArch(
  shape: THREE.Shape,
  axleZ: number,
  wheelR: number,
  archOpeningR: number,
  bevelSize: number,
  sillY: number
): void {
  const archR = archOpeningR + bevelSize;
  const dY = clamp(wheelR - sillY, -archR * 0.9, archR * 0.9);
  const alpha = Math.asin(dY / archR);
  const halfChord = Math.sqrt(Math.max(0.0001, archR * archR - dY * dY));
  shape.lineTo(axleZ - halfChord, sillY);
  shape.absarc(axleZ, wheelR, archR, Math.PI + alpha, -alpha, true);
}

/**
 * Sculpted 3D lower automotive body with wraparound nose/tail, crowned power-dome hood,
 * and subtle lower rocker sill tuck.
 */
function buildSculptedLowerBody(
  shape: THREE.Shape,
  cfg: LowerBodySculptConfig,
  trackGeo: TrackGeo
): THREE.BufferGeometry {
  const rawGeo = new THREE.ExtrudeGeometry(shape, {
    depth: cfg.coreWidth,
    steps: 20,
    bevelEnabled: true,
    bevelThickness: cfg.bevelThickness,
    bevelSize: cfg.bevelSize,
    bevelSegments: 8,
    curveSegments: 28,
  });
  const geo = cfg.cabinCutout ? rawGeo : trackGeo(rawGeo);
  geo.translate(0, 0, -cfg.coreWidth * 0.5);
  geo.rotateY(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfMaxW = cfg.coreWidth * 0.5 + cfg.bevelThickness;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = clamp(Math.abs(x) / halfMaxW, 0, 1);

    // 1. Plan-view wraparound front nose curvature
    if (z > cfg.noseStartZ) {
      const t = clamp((z - cfg.noseStartZ) / (cfg.noseTipZ - cfg.noseStartZ), 0, 1);
      const t2 = t * t;
      z -= cfg.noseWrap * t2 * (nx * nx);
      x *= 1 - cfg.nosePinch * t2;
    }

    // 2. Plan-view wraparound rear tail curvature
    if (z < cfg.tailStartZ) {
      const t = clamp((cfg.tailStartZ - z) / (cfg.tailStartZ - cfg.tailTipZ), 0, 1);
      const t2 = t * t;
      z += cfg.tailWrap * t2 * (nx * nx);
      x *= 1 - cfg.tailPinch * t2;
    }

    // 3. Lateral hood & decklid crown + sculpted twin power-dome creases
    if (y > cfg.deckCrownStartY) {
      const crownBlend = clamp((y - cfg.deckCrownStartY) / 0.14, 0, 1);
      y += cfg.hoodCrown * crownBlend * (1 - nx * nx);

      if (z > cfg.cowlZ && z < cfg.noseTipZ - 0.18 && cfg.powerDomeStrength > 0) {
        const hoodBlend =
          clamp((z - cfg.cowlZ) / 0.3, 0, 1) * clamp((cfg.noseTipZ - 0.18 - z) / 0.35, 0, 1);
        const ridge = Math.exp(-Math.pow((Math.abs(x) - 0.38) / 0.13, 2));
        y += cfg.powerDomeStrength * crownBlend * hoodBlend * ridge;
      }
    }

    // 4. Sculpted lower rocker tuck masked cleanly around wheel arches
    if (y < cfg.sillTuckY) {
      let archMask = 1.0;
      for (const axle of cfg.wheelAxles) {
        const dist = Math.hypot(z - axle.z, y - axle.y);
        if (dist < axle.r + 0.14) {
          archMask *= clamp((dist - axle.r) / 0.14, 0, 1);
        }
      }
      const tuckT = clamp((cfg.sillTuckY - y) / 0.28, 0, 1);
      x *= 1 - cfg.sillTuckAmount * Math.pow(tuckT, 1.35) * archMask;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;

  // Carve out top-deck slab inside the passenger cabin footprint so the lower body never blocks the interior!
  if (cfg.cabinCutout) {
    const { minZ, maxZ, minY, halfWidth } = cfg.cabinCutout;
    const uvAttr = geo.attributes.uv as THREE.BufferAttribute | undefined;
    const keptPos: number[] = [];
    const keptUv: number[] = [];
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const faceN = new THREE.Vector3();

    for (let i = 0; i < pos.count; i += 3) {
      vA.fromBufferAttribute(pos, i);
      vB.fromBufferAttribute(pos, i + 1);
      vC.fromBufferAttribute(pos, i + 2);

      const cx = (vA.x + vB.x + vC.x) / 3;
      const cy = (vA.y + vB.y + vC.y) / 3;
      const cz = (vA.z + vB.z + vC.z) / 3;

      ab.subVectors(vB, vA);
      ac.subVectors(vC, vA);
      faceN.crossVectors(ab, ac).normalize();

      const isCabinTopSlab =
        faceN.y > 0.35 && cy > minY && cz > minZ && cz < maxZ && Math.abs(cx) < halfWidth;

      if (!isCabinTopSlab) {
        keptPos.push(vA.x, vA.y, vA.z, vB.x, vB.y, vB.z, vC.x, vC.y, vC.z);
        if (uvAttr) {
          keptUv.push(
            uvAttr.getX(i),
            uvAttr.getY(i),
            uvAttr.getX(i + 1),
            uvAttr.getY(i + 1),
            uvAttr.getX(i + 2),
            uvAttr.getY(i + 2)
          );
        }
      }
    }

    geo.dispose();
    const carved = trackGeo(new THREE.BufferGeometry());
    carved.setAttribute('position', new THREE.Float32BufferAttribute(keptPos, 3));
    if (keptUv.length > 0) {
      carved.setAttribute('uv', new THREE.Float32BufferAttribute(keptUv, 2));
    }
    carved.computeVertexNormals();
    return carved;
  }

  geo.computeVertexNormals();
  return geo;
}

function sampleGreenhouseStation(stations: GreenhouseStation[], z: number): GreenhouseStation {
  if (z >= stations[0].z) return stations[0];
  const last = stations[stations.length - 1];
  if (z <= last.z) return last;

  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    if (z <= a.z && z >= b.z) {
      const t = (a.z - z) / Math.max(0.0001, a.z - b.z);
      return {
        z,
        beltY: THREE.MathUtils.lerp(a.beltY, b.beltY, t),
        beltW: THREE.MathUtils.lerp(a.beltW, b.beltW, t),
        roofY: THREE.MathUtils.lerp(a.roofY, b.roofY, t),
        roofW: THREE.MathUtils.lerp(a.roofW, b.roofW, t),
        crownY: THREE.MathUtils.lerp(a.crownY, b.crownY, t),
      };
    }
  }
  return last;
}

function evalGreenhouseSidePoint(
  stations: GreenhouseStation[],
  z: number,
  side: 1 | -1,
  v: number,
  outwardOffset = 0,
  frontBulge = 0,
  rearBulge = 0
): THREE.Vector3 {
  const st = sampleGreenhouseStation(stations, z);
  const barrel = Math.sin(v * Math.PI) * 0.024;
  const xMag = THREE.MathUtils.lerp(st.beltW, st.roofW, v) + barrel;
  const y = THREE.MathUtils.lerp(st.beltY, st.roofY, v);

  const zFirst = stations[0].z;
  const zLast = stations[stations.length - 1].z;
  const xNorm = clamp(xMag / Math.max(0.01, st.beltW), 0, 1);
  const frontFactor = clamp(1 - (zFirst - z) / 0.85, 0, 1);
  const rearFactor = clamp(1 - (z - zLast) / 0.75, 0, 1);
  const zOut =
    z +
    frontBulge * frontFactor * (1 - xNorm * xNorm) -
    rearBulge * rearFactor * (1 - xNorm * xNorm);

  const dy = st.roofY - st.beltY;
  const dx = st.beltW - st.roofW;
  const len = Math.hypot(dy, dx) || 1;
  const nx = (dy / len) * side;
  const ny = dx / len;

  return new THREE.Vector3(side * xMag + nx * outwardOffset, y + ny * outwardOffset, zOut);
}

/**
 * Builds a continuous 3D lofted tumblehome automotive greenhouse WITH REAL WINDOW CUTOUTS
 * so translucent ballistic smoked glazing reveals the sculpted executive/tactical interior!
 */
function buildLoftedGreenhouse(
  stations: GreenhouseStation[],
  frontBulge: number,
  rearBulge: number,
  cutouts: GreenhouseCutouts,
  trackGeo: TrackGeo
): THREE.BufferGeometry {
  const uSegs = 40;
  const zSamples: number[] = [];
  for (let i = 0; i < stations.length - 1; i++) {
    const sub = i === 0 || i === stations.length - 2 ? 10 : 12;
    for (let s = 0; s < sub; s++) {
      zSamples.push(THREE.MathUtils.lerp(stations[i].z, stations[i + 1].z, s / sub));
    }
  }
  zSamples.push(stations[stations.length - 1].z);

  const zFirst = stations[0].z;
  const zLast = stations[stations.length - 1].z;

  const evalRing = (st: GreenhouseStation, u: number): [number, number, number] => {
    let x = 0;
    let y = 0;
    let xNorm = 0;

    if (u <= 0.32) {
      const v = u / 0.32;
      const barrel = Math.sin(v * Math.PI) * 0.024;
      x = THREE.MathUtils.lerp(st.beltW, st.roofW, v) + barrel;
      y = THREE.MathUtils.lerp(st.beltY, st.roofY, v);
      xNorm = x / Math.max(0.01, st.beltW);
    } else if (u <= 0.68) {
      const t = (u - 0.32) / 0.36;
      const ang = (t - 0.5) * Math.PI;
      x = -Math.sin(ang) * st.roofW;
      y = st.roofY + Math.cos(ang) * (st.crownY - st.roofY);
      xNorm = Math.abs(x) / Math.max(0.01, st.beltW);
    } else {
      const v = (1 - u) / 0.32;
      const barrel = Math.sin(v * Math.PI) * 0.024;
      x = -(THREE.MathUtils.lerp(st.beltW, st.roofW, v) + barrel);
      y = THREE.MathUtils.lerp(st.beltY, st.roofY, v);
      xNorm = Math.abs(x) / Math.max(0.01, st.beltW);
    }

    let zOut = st.z;
    const frontFactor = clamp(1 - (zFirst - st.z) / 0.85, 0, 1);
    const rearFactor = clamp(1 - (st.z - zLast) / 0.75, 0, 1);
    zOut += frontBulge * frontFactor * (1 - xNorm * xNorm);
    zOut -= rearBulge * rearFactor * (1 - xNorm * xNorm);

    return [x, y, zOut];
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = uSegs + 1;

  for (let zi = 0; zi < zSamples.length; zi++) {
    const st = sampleGreenhouseStation(stations, zSamples[zi]);
    const vCoord = zi / (zSamples.length - 1);
    for (let ui = 0; ui <= uSegs; ui++) {
      const uCoord = ui / uSegs;
      const [x, y, z] = evalRing(st, uCoord);
      positions.push(x, y, z);
      uvs.push(uCoord, vCoord);
    }
  }

  const isInWindowCutout = (zMid: number, uMid: number): boolean => {
    // Front windshield opening (between A-pillars)
    if (zMid > cutouts.wsMinZ && zMid < cutouts.wsMaxZ && uMid > 0.35 && uMid < 0.65) {
      return true;
    }
    // Rear window opening (between C/D-pillars)
    if (zMid > cutouts.rwMinZ && zMid < cutouts.rwMaxZ && uMid > 0.35 && uMid < 0.65) {
      return true;
    }
    // Exact trapezoidal side window openings matching sloped A/C/D pillars
    const onPort = uMid > 0.055 && uMid < 0.265;
    const onStbd = uMid > 0.735 && uMid < 0.945;
    if (onPort || onStbd) {
      const vSide = onPort ? uMid / 0.32 : (1 - uMid) / 0.32;
      for (const [zFB, zRB, zFT, zRT] of cutouts.sideBays) {
        const zF = THREE.MathUtils.lerp(zFB, zFT, vSide) - 0.025;
        const zR = THREE.MathUtils.lerp(zRB, zRT, vSide) + 0.025;
        if (zMid < zF && zMid > zR) {
          return true;
        }
      }
    }
    return false;
  };

  for (let zi = 0; zi < zSamples.length - 1; zi++) {
    const zMid = 0.5 * (zSamples[zi] + zSamples[zi + 1]);
    for (let ui = 0; ui < uSegs; ui++) {
      const uMid = (ui + 0.5) / uSegs;
      if (isInWindowCutout(zMid, uMid)) continue;
      const a = zi * stride + ui;
      const b = a + 1;
      const c = (zi + 1) * stride + ui;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a curved 3D glass patch OR hollow perimeter border frame conforming 100% flush
 * to the sloped tumblehome side wall of a lofted greenhouse.
 */
function buildConformedSidePatch(
  stations: GreenhouseStation[],
  side: 1 | -1,
  zFrontBot: number,
  zRearBot: number,
  zFrontTop: number,
  zRearTop: number,
  vBot: number,
  vTop: number,
  outwardOffset: number,
  trackGeo: TrackGeo,
  frontBulge = 0,
  rearBulge = 0,
  frameOnly = false
): THREE.BufferGeometry {
  const zParams = frameOnly
    ? [0, 0.032, 0.16, 0.32, 0.5, 0.68, 0.84, 0.968, 1]
    : Array.from({ length: 11 }, (_, i) => i / 10);
  const vParams = frameOnly
    ? [0, 0.055, 0.28, 0.5, 0.72, 0.945, 1]
    : Array.from({ length: 7 }, (_, i) => i / 6);

  const segsZ = zParams.length - 1;
  const segsV = vParams.length - 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const fv = vParams[iv];
    const v = THREE.MathUtils.lerp(vBot, vTop, fv);
    const zF = THREE.MathUtils.lerp(zFrontBot, zFrontTop, fv);
    const zR = THREE.MathUtils.lerp(zRearBot, zRearTop, fv);

    for (let iz = 0; iz <= segsZ; iz++) {
      const fz = zParams[iz];
      const z = THREE.MathUtils.lerp(zF, zR, fz);
      const p = evalGreenhouseSidePoint(
        stations,
        z,
        side,
        v,
        outwardOffset,
        frontBulge,
        rearBulge
      );
      positions.push(p.x, p.y, p.z);
      uvs.push(fz, fv);
    }
  }

  const stride = segsZ + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iz = 0; iz < segsZ; iz++) {
      if (frameOnly && iv > 0 && iv < segsV - 1 && iz > 0 && iz < segsZ - 1) {
        continue;
      }
      const a = iv * stride + iz;
      const b = a + 1;
      const c = (iv + 1) * stride + iz;
      const d = c + 1;
      if (side > 0) {
        indices.push(a, b, c);
        indices.push(b, d, c);
      } else {
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a curved wraparound windshield/rear-window glass patch OR hollow perimeter gasket ring.
 */
function buildConformedEndGlass(
  zBot: number,
  yBot: number,
  wBot: number,
  zTop: number,
  yTop: number,
  wTop: number,
  bulge: number,
  outwardNormalOffset: number,
  facingFront: boolean,
  trackGeo: TrackGeo,
  frameOnly = false
): THREE.BufferGeometry {
  const xParams = frameOnly
    ? [0, 0.028, 0.14, 0.28, 0.42, 0.5, 0.58, 0.72, 0.86, 0.972, 1]
    : Array.from({ length: 17 }, (_, i) => i / 16);
  const vParams = frameOnly
    ? [0, 0.045, 0.28, 0.5, 0.72, 0.955, 1]
    : Array.from({ length: 7 }, (_, i) => i / 6);

  const segsX = xParams.length - 1;
  const segsV = vParams.length - 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const dz = zTop - zBot;
  const dy = yTop - yBot;
  const len = Math.hypot(dz, dy) || 1;
  const nz = facingFront ? dy / len : -dy / len;
  const ny = facingFront ? -dz / len : dz / len;

  for (let iv = 0; iv <= segsV; iv++) {
    const fv = vParams[iv];
    const zBase = THREE.MathUtils.lerp(zBot, zTop, fv);
    const yBase = THREE.MathUtils.lerp(yBot, yTop, fv);
    const wHalf = THREE.MathUtils.lerp(wBot, wTop, fv);

    for (let ix = 0; ix <= segsX; ix++) {
      const fx = xParams[ix];
      const s = fx * 2 - 1;
      const x = s * wHalf;
      const archCurve = 1 - s * s;
      const zCurve = (facingFront ? 1 : -1) * bulge * archCurve;
      const yCurve = 0.028 * archCurve * fv;

      positions.push(
        x,
        yBase + yCurve + ny * outwardNormalOffset,
        zBase + zCurve + nz * outwardNormalOffset
      );
      uvs.push(fx, fv);
    }
  }

  const stride = segsX + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let ix = 0; ix < segsX; ix++) {
      if (frameOnly && iv > 0 && iv < segsV - 1 && ix > 0 && ix < segsX - 1) {
        continue;
      }
      const a = iv * stride + ix;
      const b = a + 1;
      const c = (iv + 1) * stride + ix;
      const d = c + 1;
      if (facingFront) {
        indices.push(a, b, c);
        indices.push(b, d, c);
      } else {
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a recessed dark wheel-well liner drum, sculpted fender flare molding, and protective mudflap.
 */
function buildWheelWellAssembly(
  archOpeningR: number,
  tireW: number,
  flankX: number,
  side: 1 | -1,
  flareMat: THREE.Material,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const well = new THREE.Group();

  // Inner matte-black cylindrical wheel-well liner arching UP over the tire (+Y)
  const linerGeo = trackGeo(
    new THREE.CylinderGeometry(
      archOpeningR + 0.02,
      archOpeningR + 0.02,
      tireW + 0.16,
      24,
      1,
      true,
      0,
      Math.PI
    )
  );
  linerGeo.rotateZ(Math.PI / 2);
  const linerIdx = linerGeo.getIndex();
  if (linerIdx) {
    for (let i = 0; i < linerIdx.count; i += 3) {
      const b = linerIdx.getX(i + 1);
      const c = linerIdx.getX(i + 2);
      linerIdx.setX(i + 1, c);
      linerIdx.setX(i + 2, b);
    }
    linerIdx.needsUpdate = true;
    linerGeo.computeVertexNormals();
  }
  const liner = new THREE.Mesh(linerGeo, materials.intakeDark);
  liner.position.x = side * (flankX - tireW * 0.56);
  well.add(liner);

  const backGeo = trackGeo(new THREE.CircleGeometry(archOpeningR + 0.015, 22, 0, Math.PI));
  backGeo.rotateY(sideRotation(side));
  const back = new THREE.Mesh(backGeo, materials.intakeDark);
  back.position.x = side * (flankX - tireW - 0.08);
  well.add(back);

  // Sculpted half-arch fender flare molding
  const flareGeo = trackGeo(
    new THREE.TorusGeometry(archOpeningR + 0.014, 0.028, 10, 30, Math.PI)
  );
  flareGeo.rotateY(Math.PI / 2);
  const flare = new THREE.Mesh(flareGeo, flareMat);
  flare.position.x = side * (flankX - 0.008);
  well.add(flare);

  // Subtle molded matte-black protective mudflap tucked neatly behind tire
  const flapGeo = trackGeo(new THREE.BoxGeometry(tireW * 0.92, 0.14, 0.022));
  const flap = new THREE.Mesh(flapGeo, materials.darkAnodized);
  flap.position.set(side * (flankX - tireW * 0.52), -archOpeningR * 0.52, -archOpeningR * 0.88);
  well.add(flap);

  return well;
}

/**
 * Builds a realistic aerodynamic multi-piece automotive wing mirror with stalk, sculpted cap,
 * reflective glass, amber LED turn signal, and lower puddle lamp.
 */
function buildWingMirror(
  side: 1 | -1,
  scale: number,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo,
  withChromeAccent: boolean
): THREE.Group {
  const mirror = new THREE.Group();

  const base = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.05 * scale, 0.095 * scale, 0.125 * scale)),
    materials.darkAnodized
  );
  mirror.add(base);

  const arm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.135 * scale, 0.036 * scale, 0.055 * scale)),
    materials.obsidianPaint
  );
  arm.position.set(side * 0.072 * scale, 0.01 * scale, -0.02 * scale);
  arm.rotation.y = side * -0.18;
  mirror.add(arm);

  const capGeo = trackGeo(new THREE.SphereGeometry(0.088 * scale, 16, 12));
  capGeo.scale(1.18, 0.68, 0.78);
  const cap = new THREE.Mesh(capGeo, materials.obsidianPaint);
  cap.position.set(side * 0.15 * scale, 0.032 * scale, -0.04 * scale);
  mirror.add(cap);

  const glass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.15 * scale, 0.092 * scale)),
    materials.chrome
  );
  glass.position.set(side * 0.152 * scale, 0.032 * scale, -0.104 * scale);
  glass.rotation.y = Math.PI;
  mirror.add(glass);

  const turn = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.13 * scale, 0.012 * scale, 0.014 * scale)),
    materials.amberTurnLED
  );
  turn.position.set(side * 0.155 * scale, 0.03 * scale, 0.025 * scale);
  mirror.add(turn);

  // Subtle puddle-lamp lens on underside of mirror cap
  const puddle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014 * scale, 0.014 * scale, 0.008 * scale, 10)),
    materials.headlightLED
  );
  puddle.position.set(side * 0.145 * scale, -0.022 * scale, -0.04 * scale);
  mirror.add(puddle);

  if (withChromeAccent) {
    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14 * scale, 0.014 * scale, 0.05 * scale)),
      materials.chrome
    );
    trim.position.set(side * 0.15 * scale, -0.012 * scale, -0.03 * scale);
    mirror.add(trim);
  }

  return mirror;
}

function buildDoorHandle(
  side: 1 | -1,
  handleMat: THREE.Material,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.012, 0.056, 0.17)),
    materials.panelSeamMat
  );
  g.add(cup);

  const grip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.028, 0.168)), handleMat);
  grip.position.x = side * 0.016;
  g.add(grip);

  return g;
}

function buildWindshieldWipers(
  cowlY: number,
  cowlZ: number,
  widthScale: number,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const wipers = new THREE.Group();
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.58 * widthScale, 0.014, 0.02));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.32 * widthScale, 0.014, 0.014));

  for (const offsetX of [-0.34 * widthScale, 0.28 * widthScale]) {
    const blade = new THREE.Mesh(bladeGeo, materials.darkAnodized);
    blade.position.set(offsetX, cowlY + 0.026, cowlZ - 0.02);
    blade.rotation.z = 0.06;
    blade.rotation.y = -0.05;
    wipers.add(blade);

    const arm = new THREE.Mesh(armGeo, materials.darkAnodized);
    arm.position.set(offsetX - 0.16 * widthScale, cowlY + 0.015, cowlZ + 0.02);
    arm.rotation.z = 0.09;
    wipers.add(arm);
  }
  return wipers;
}

function buildCurvedFlagMesh(
  width: number,
  height: number,
  mat: THREE.Material,
  trackGeo: TrackGeo
): THREE.Mesh {
  const geo = trackGeo(new THREE.PlaneGeometry(width, height, 18, 4));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = (x + width * 0.5) / width;
    const wave = Math.sin(u * Math.PI * 2.15) * 0.017 * u;
    const droop = -0.012 * u * u;
    pos.setZ(i, wave);
    pos.setY(i, pos.getY(i) + droop);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/**
 * Builds an iconic Secret Service Unity A-pillar tactical LED spotlight with chrome swivel stalk,
 * sculpted bullet matte-black housing, rear adjustment grip, and realistic optical reflector lens.
 */
function buildTacticalSpotlight(
  side: 1 | -1,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const spot = new THREE.Group();

  const mountCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 0.032, 12)),
    materials.chrome
  );
  mountCollar.rotation.z = side * -1.05;
  spot.add(mountCollar);

  const stalk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.009, 0.011, 0.11, 10)),
    materials.chrome
  );
  stalk.position.set(side * 0.044, 0.022, 0.01);
  stalk.rotation.z = side * -1.05;
  spot.add(stalk);

  // Tapered aerodynamic matte-black bullet lamp shell
  const housing = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.056, 18, 14)),
    materials.darkAnodized
  );
  housing.scale.set(0.96, 0.96, 1.25);
  housing.position.set(side * 0.098, 0.048, 0.018);
  spot.add(housing);

  const bezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.051, 0.0055, 8, 22)),
    materials.chrome
  );
  bezel.position.set(side * 0.098, 0.048, 0.072);
  spot.add(bezel);

  // Deep parabolic chrome reflector + small central LED emitter + clear optical glass lens
  const reflector = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.048, 18)),
    materials.brushedTitanium
  );
  reflector.position.set(side * 0.098, 0.048, 0.068);
  spot.add(reflector);

  const ledCore = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.018, 14)),
    materials.headlightLED
  );
  ledCore.position.set(side * 0.098, 0.048, 0.071);
  spot.add(ledCore);

  const lensGlass = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.05, 18)),
    materials.headlightGlass
  );
  lensGlass.position.set(side * 0.098, 0.048, 0.076);
  spot.add(lensGlass);

  return spot;
}

/**
 * Adds subtle front headlight & rear taillight light pools on the brushed asphalt beneath a vehicle.
 */
function buildGroundLightPools(
  frontPoolZ: number,
  rearPoolZ: number,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const pools = new THREE.Group();

  const fPoolGeo = trackGeo(new THREE.PlaneGeometry(2.5, 2.4));
  fPoolGeo.rotateX(-Math.PI / 2);
  const fPool = new THREE.Mesh(fPoolGeo, materials.headlightPoolMat);
  fPool.position.set(0, 0.015, frontPoolZ);
  pools.add(fPool);

  const rPoolGeo = trackGeo(new THREE.PlaneGeometry(2.2, 1.45));
  rPoolGeo.rotateX(-Math.PI / 2);
  const rPool = new THREE.Mesh(rPoolGeo, materials.taillightPoolMat);
  rPool.position.set(0, 0.015, rearPoolZ);
  pools.add(rPool);

  return pools;
}

/**
 * ============================================================================
 * 1. THE BEAST — PRESIDENTIAL STATE CAR (Cadillac One Armored Limousine)
 * ============================================================================
 */
export function buildPresidentialLimousine(
  materials: MarineOneMaterials,
  textures: ProceduralTextureSet,
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  fenderFlags: THREE.Object3D[]
): THREE.Group {
  const car = new THREE.Group();
  car.name = 'PresidentialStateCar_TheBeast';

  const wheelR = 0.395;
  const tireW = 0.285;
  const lowerBevel = 0.075;
  const archOpeningR = wheelR + 0.058;
  const frontZ = 1.84;
  const rearZ = -1.92;
  const wheelX = 0.895;
  const sillY = 0.28;

  // --- A. Sculpted 3D Lower Armored Body ---
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-2.78, sillY + 0.05);
  addExactWheelArch(lowerShape, rearZ, wheelR, archOpeningR, lowerBevel, sillY);
  addExactWheelArch(lowerShape, frontZ, wheelR, archOpeningR, lowerBevel, sillY);
  lowerShape.lineTo(2.74, sillY);
  lowerShape.quadraticCurveTo(2.87, 0.34, 2.89, 0.64);
  lowerShape.quadraticCurveTo(2.88, 0.94, 2.71, 1.0);
  lowerShape.quadraticCurveTo(1.94, 1.045, 1.16, 1.075);
  lowerShape.lineTo(-1.92, 1.115);
  lowerShape.quadraticCurveTo(-2.46, 1.09, -2.74, 1.03);
  lowerShape.quadraticCurveTo(-2.88, 0.96, -2.89, 0.66);
  lowerShape.quadraticCurveTo(-2.87, 0.38, -2.78, sillY + 0.05);
  lowerShape.closePath();

  const lowerGeo = buildSculptedLowerBody(
    lowerShape,
    {
      coreWidth: 1.8,
      bevelThickness: 0.14,
      bevelSize: lowerBevel,
      noseStartZ: 2.08,
      noseTipZ: 2.96,
      noseWrap: 0.16,
      nosePinch: 0.065,
      tailStartZ: -2.14,
      tailTipZ: -2.96,
      tailWrap: 0.14,
      tailPinch: 0.06,
      deckCrownStartY: 0.98,
      hoodCrown: 0.048,
      cowlZ: 1.16,
      powerDomeStrength: 0.022,
      sillTuckY: 0.56,
      sillTuckAmount: 0.048,
      wheelAxles: [
        { z: frontZ, y: wheelR, r: archOpeningR },
        { z: rearZ, y: wheelR, r: archOpeningR },
      ],
      cabinCutout: {
        minZ: -1.9,
        maxZ: 1.14,
        minY: 1.02,
        halfWidth: 0.915,
      },
    },
    trackGeo
  );
  car.add(new THREE.Mesh(lowerGeo, materials.obsidianPaint));

  // Armored underbody tub tucked cleanly below deepened cabin floor (top at y = 0.70)
  const tubMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.42, 5.18)),
    materials.intakeDark
  );
  tubMesh.position.set(0, 0.49, -0.04);
  car.add(tubMesh);

  // Rocker chrome trim, flush panel cut-lines, curved hood/trunk shut-lines, fender side spears & fuel door
  const rockerTrimGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.032, 2.66));
  const doorSeamVertGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.62, 0.01));
  const fenderVentGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.22, 0.044));

  for (const side of [-1, 1] as const) {
    // Rocker trim tucked flush against lower sill tuck (x ≈ 0.996 at y = 0.312)
    const rocker = new THREE.Mesh(rockerTrimGeo, materials.chrome);
    rocker.position.set(side * 0.994, sillY + 0.038, -0.04);
    car.add(rocker);

    // Door shut-lines kept flush on flat vertical flank above sill tuck (y = 0.50..1.12)
    for (const sz of [1.04, 0.05, -1.24]) {
      const seam = new THREE.Mesh(doorSeamVertGeo, materials.panelSeamMat);
      seam.position.set(side * 1.041, 0.81, sz);
      car.add(seam);
    }

    // Surface-conforming curved hood shut-line & rear trunk shut-line
    const hoodPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const z = THREE.MathUtils.lerp(1.22, 2.66, t);
      const yShape = THREE.MathUtils.lerp(1.074, 1.003, t) + 0.008 * Math.sin(t * Math.PI);
      const nx = 0.78 / 1.04;
      const ySurf = yShape + lowerBevel + 0.048 * (1 - nx * nx) + 0.004;
      hoodPts.push(new THREE.Vector3(side * 0.78, ySurf, z));
    }
    const hoodLineGeo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoodPts), 14, 0.0045, 6, false)
    );
    car.add(new THREE.Mesh(hoodLineGeo, materials.panelSeamMat));

    const trunkPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const z = THREE.MathUtils.lerp(-2.06, -2.7, t);
      const yShape = THREE.MathUtils.lerp(1.11, 1.036, t);
      const nx = 0.76 / 1.04;
      const ySurf = yShape + lowerBevel + 0.048 * (1 - nx * nx) + 0.004;
      trunkPts.push(new THREE.Vector3(side * 0.76, ySurf, z));
    }
    const trunkLineGeo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 10, 0.0045, 6, false)
    );
    car.add(new THREE.Mesh(trunkLineGeo, materials.panelSeamMat));

    // Sculpted chrome Cadillac front-fender accent vent spear behind front wheel arch
    const ventBezel = new THREE.Mesh(fenderVentGeo, materials.chrome);
    ventBezel.position.set(side * 1.038, 0.8, 1.24);
    car.add(ventBezel);

    // Front amber & rear red flush side-marker reflectors conforming to nose/tail taper
    const fSideMarker = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.03, 0.12)),
      materials.amberTurnLED
    );
    fSideMarker.position.set(side * 1.024, 0.58, 2.48);
    fSideMarker.rotation.y = side * -0.07;
    car.add(fSideMarker);

    const rSideMarker = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.03, 0.12)),
      materials.taillightLED
    );
    rSideMarker.position.set(side * 1.024, 0.58, -2.52);
    rSideMarker.rotation.y = side * 0.07;
    car.add(rSideMarker);
  }

  // Recessed fuel filler door cleanly positioned behind rear wheel arch on port quarter (+X)
  const fuelDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.01, 0.13, 0.16)),
    materials.panelSeamMat
  );
  fuelDoor.position.set(1.038, 0.91, -2.3);
  car.add(fuelDoor);

  // Signature Cadillac center hood spine crease conforming cleanly along the crowned hood centerline
  const hoodSpinePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const z = THREE.MathUtils.lerp(1.32, 2.66, t);
    const yShape = THREE.MathUtils.lerp(1.07, 1.004, t) + 0.008 * Math.sin(t * Math.PI);
    const ySurf = yShape + lowerBevel + 0.048 + 0.004;
    hoodSpinePts.push(new THREE.Vector3(0, ySurf, z));
  }
  car.add(
    new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoodSpinePts), 14, 0.006, 6, false)),
      materials.obsidianPaint
    )
  );

  // --- B. Continuous Tumblehome Limousine Greenhouse with Exact Trapezoidal Cutouts + Interior ---
  const limoStations: GreenhouseStation[] = [
    { z: 1.18, beltY: 1.12, beltW: 0.945, roofY: 1.175, roofW: 0.89, crownY: 1.205 },
    { z: 0.54, beltY: 1.12, beltW: 0.955, roofY: 1.565, roofW: 0.735, crownY: 1.625 },
    { z: -0.45, beltY: 1.125, beltW: 0.955, roofY: 1.595, roofW: 0.735, crownY: 1.655 },
    { z: -1.42, beltY: 1.13, beltW: 0.945, roofY: 1.56, roofW: 0.725, crownY: 1.615 },
    { z: -2.06, beltY: 1.12, beltW: 0.92, roofY: 1.17, roofW: 0.86, crownY: 1.2 },
  ];

  const limoWindowBays: Array<[number, number, number, number]> = [
    [0.92, 0.12, 0.54, 0.12],
    [-0.04, -0.88, -0.04, -0.88],
    [-1.08, -1.66, -1.08, -1.44],
  ];

  const limoCutouts: GreenhouseCutouts = {
    wsMinZ: 0.59,
    wsMaxZ: 1.13,
    rwMinZ: -2.01,
    rwMaxZ: -1.47,
    sideBays: limoWindowBays,
  };

  const greenhouseGeo = buildLoftedGreenhouse(limoStations, 0.095, 0.075, limoCutouts, trackGeo);
  car.add(new THREE.Mesh(greenhouseGeo, materials.obsidianPaint));

  // Bespoke sculpted Presidential Executive Limousine cabin interior!
  car.add(buildVehicleInteriorCabin('limo', materials, trackGeo));

  // Twin recessed roof rain-channel molding strips conforming to exact roof crown curvature (y ≈ 1.623)
  const roofChannelGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.01, 1.84));
  for (const side of [-1, 1] as const) {
    const ch = new THREE.Mesh(roofChannelGeo, materials.darkAnodized);
    ch.position.set(side * 0.635, 1.623, -0.44);
    ch.rotation.z = side * -0.15;
    car.add(ch);
  }

  // --- C. 100% Flush Conformed Ballistic Glazing + Razor-Crisp Chrome DLO Perimeter Trim ---
  const wsGasket = buildConformedEndGlass(
    1.18,
    1.175,
    0.855,
    0.54,
    1.565,
    0.705,
    0.095,
    0.005,
    true,
    trackGeo,
    true
  );
  car.add(new THREE.Mesh(wsGasket, materials.panelSeamMat));

  const wsGlass = buildConformedEndGlass(
    1.16,
    1.19,
    0.835,
    0.56,
    1.545,
    0.685,
    0.095,
    0.01,
    true,
    trackGeo,
    false
  );
  car.add(new THREE.Mesh(wsGlass, materials.autoTintedGlass));

  // Concealed upper-windshield red/blue Secret Service visor flashers tucked cleanly inside glass
  const visorLedGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.034, 0.018));
  const limoVisorBlue = new THREE.Mesh(visorLedGeo, materials.strobeBlue);
  limoVisorBlue.position.set(0.24, 1.475, 0.645);
  limoVisorBlue.rotation.x = -0.62;
  const limoVisorRed = new THREE.Mesh(visorLedGeo, materials.strobeRed);
  limoVisorRed.position.set(-0.24, 1.475, 0.645);
  limoVisorRed.rotation.x = -0.62;
  car.add(limoVisorBlue, limoVisorRed);

  // Windshield cowl vent + dual wiper blades resting cleanly atop exact hood cowl surface (y ≈ 1.188)
  const cowlVent = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.56, 0.032, 0.14)),
    materials.darkAnodized
  );
  cowlVent.position.set(0, 1.185, 1.24);
  car.add(cowlVent);
  car.add(buildWindshieldWipers(1.195, 1.22, 1.0, materials, trackGeo));

  // Curved rear window hollow gasket + glass + high-mount LED 3rd brake light tucked behind upper glass
  const rwGasket = buildConformedEndGlass(
    -2.05,
    1.17,
    0.82,
    -1.42,
    1.56,
    0.69,
    0.075,
    0.005,
    false,
    trackGeo,
    true
  );
  car.add(new THREE.Mesh(rwGasket, materials.panelSeamMat));

  const rwGlass = buildConformedEndGlass(
    -2.03,
    1.185,
    0.8,
    -1.44,
    1.54,
    0.67,
    0.075,
    0.01,
    false,
    trackGeo,
    false
  );
  car.add(new THREE.Mesh(rwGlass, materials.autoTintedGlass));

  const limoChmsl = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.022, 0.018)),
    materials.taillightLED
  );
  limoChmsl.position.set(0, 1.485, -1.5);
  limoChmsl.rotation.x = 0.62;
  car.add(limoChmsl);

  // 3-Bay Conformed Side Windows + Razor-Thin Hollow Chrome DLO Perimeter Trim Ring

  for (const side of [-1, 1] as const) {
    // Hollow continuous chrome daylight-opening (DLO) border frame
    const dloFrame = buildConformedSidePatch(
      limoStations,
      side,
      0.98,
      -1.72,
      0.56,
      -1.47,
      0.08,
      0.91,
      0.006,
      trackGeo,
      0.095,
      0.075,
      true
    );
    car.add(new THREE.Mesh(dloFrame, materials.chrome));

    // Individual hollow rubber gaskets + translucent conformed smoked panes
    for (const [zFB, zRB, zFT, zRT] of limoWindowBays) {
      const gasket = buildConformedSidePatch(
        limoStations,
        side,
        zFB + 0.02,
        zRB - 0.02,
        zFT + 0.02,
        zRT - 0.02,
        0.12,
        0.87,
        0.008,
        trackGeo,
        0.095,
        0.075,
        true
      );
      car.add(new THREE.Mesh(gasket, materials.panelSeamMat));

      const paneGeo = buildConformedSidePatch(
        limoStations,
        side,
        zFB,
        zRB,
        zFT,
        zRT,
        0.15,
        0.84,
        0.012,
        trackGeo,
        0.095,
        0.075,
        false
      );
      car.add(new THREE.Mesh(paneGeo, materials.autoTintedGlass));
    }

    // Gloss piano-black B-pillar and C-pillar vertical coachwork appliques between side window bays
    for (const [pFront, pRear] of [
      [0.105, -0.025],
      [-0.895, -1.065],
    ]) {
      const pillarPatch = buildConformedSidePatch(
        limoStations,
        side,
        pFront,
        pRear,
        pFront,
        pRear,
        0.11,
        0.88,
        0.007,
        trackGeo,
        0.095,
        0.075,
        false
      );
      car.add(new THREE.Mesh(pillarPatch, materials.obsidianPaint));
    }
  }

  // --- D. Signature Cadillac Front Fascia (Shield Grille, Mesh, Crest, Radar Plate & Stacked LEDs) ---
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, -0.22);
  shieldShape.lineTo(0.46, -0.15);
  shieldShape.lineTo(0.56, 0.16);
  shieldShape.lineTo(0, 0.22);
  shieldShape.lineTo(-0.56, 0.16);
  shieldShape.lineTo(-0.46, -0.15);
  shieldShape.closePath();

  const shieldOuterGeo = trackGeo(
    new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.088,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 4,
    })
  );
  const grilleSurround = new THREE.Mesh(shieldOuterGeo, materials.chrome);
  grilleSurround.position.set(0, 0.72, 2.862);
  car.add(grilleSurround);

  const shieldInnerShape = new THREE.Shape();
  shieldInnerShape.moveTo(0, -0.19);
  shieldInnerShape.lineTo(0.42, -0.125);
  shieldInnerShape.lineTo(0.515, 0.135);
  shieldInnerShape.lineTo(0, 0.19);
  shieldInnerShape.lineTo(-0.515, 0.135);
  shieldInnerShape.lineTo(-0.42, -0.125);
  shieldInnerShape.closePath();

  const grilleMesh = new THREE.Mesh(
    trackGeo(new THREE.ShapeGeometry(shieldInnerShape)),
    materials.grilleMeshMat
  );
  grilleMesh.position.set(0, 0.72, 2.97);
  car.add(grilleMesh);

  for (let i = -2; i <= 2; i++) {
    const halfSpan = 0.44 + i * 0.015;
    const slat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(halfSpan * 1.9, 0.013, 0.016)),
      materials.chrome
    );
    slat.position.set(0, 0.72 + i * 0.064, 2.968);
    car.add(slat);
  }

  // 3D beveled chrome crest housing + enamel Cadillac Crest emblem + gloss adaptive-cruise radar plate
  const frontCrestBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.212, 0.112, 0.016)),
    materials.chrome
  );
  frontCrestBacking.position.set(0, 0.745, 2.97);
  car.add(frontCrestBacking);

  const frontCrest = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.195, 0.098)),
    materials.cadillacCrestMat
  );
  frontCrest.position.set(0, 0.745, 2.981);
  car.add(frontCrest);

  const radarPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.1, 0.025)),
    materials.obsidianPaint
  );
  radarPlate.position.set(0, 0.37, 2.885);
  car.add(radarPlate);

  // Concealed Secret Service red/blue grille strobes
  const grilleStrobeGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.036, 0.016));
  const gStrobeBlue = new THREE.Mesh(grilleStrobeGeo, materials.strobeBlue);
  gStrobeBlue.position.set(0.28, 0.81, 2.974);
  const gStrobeRed = new THREE.Mesh(grilleStrobeGeo, materials.strobeRed);
  gStrobeRed.position.set(-0.28, 0.81, 2.974);
  car.add(gStrobeBlue, gStrobeRed);

  // Lower front bumper mesh splitter + chrome chin lip + side air-curtain chrome L-bezels + parking sensors
  const lowerGrille = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.48, 0.13, 0.06)),
    materials.grilleMeshMat
  );
  lowerGrille.position.set(0, 0.37, 2.852);
  car.add(lowerGrille);

  const chinTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.48, 0.022, 0.044)),
    materials.chrome
  );
  chinTrim.position.set(0, 0.305, 2.838);
  car.add(chinTrim);

  for (const side of [-1, 1] as const) {
    const airCurtain = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.02, 0.024)),
      materials.chrome
    );
    airCurtain.position.set(side * 0.78, 0.42, 2.845);
    airCurtain.rotation.y = side * -0.22;
    car.add(airCurtain);
  }

  const sensorGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10));
  sensorGeo.rotateX(Math.PI / 2);
  for (const sx of [-0.62, -0.32, 0.32, 0.62]) {
    const fSensor = new THREE.Mesh(sensorGeo, materials.darkAnodized);
    fSensor.position.set(sx, 0.49, 2.936 - sx * sx * 0.14);
    car.add(fSensor);
  }

  // Sculpted Cadillac LED Headlight Assemblies (3 Optical Micro-Cubes + Chrome Reflectors + Vertical DRL)
  const microCubeGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.052, 0.024));
  const cubeRimGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.064, 0.014));

  for (const side of [-1, 1] as const) {
    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 0.76, 0.865, 2.848);
    hlGroup.rotation.y = side * -0.22;

    hlGroup.add(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.37, 0.134, 0.06)), materials.intakeDark)
    );

    // 3 precision Cadillac crystal LED projector cubes with chrome reflector frames
    for (const px of [-0.095, 0.0, 0.095]) {
      const rim = new THREE.Mesh(cubeRimGeo, materials.chrome);
      rim.position.set(px, -0.008, 0.022);
      hlGroup.add(rim);

      const cube = new THREE.Mesh(microCubeGeo, materials.headlightLED);
      cube.position.set(px, -0.008, 0.028);
      hlGroup.add(cube);
    }

    const brow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.35, 0.02, 0.02)),
      materials.headlightLED
    );
    brow.position.set(0, 0.05, 0.03);
    hlGroup.add(brow);

    const marker = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.032, 0.085, 0.02)),
      materials.amberTurnLED
    );
    marker.position.set(side * 0.165, 0, 0.028);
    hlGroup.add(marker);

    const lensCover = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.378, 0.142, 0.018)),
      materials.headlightGlass
    );
    lensCover.position.set(0, 0, 0.038);
    hlGroup.add(lensCover);

    car.add(hlGroup);

    // Signature vertical Cadillac LED daytime running light waterfall blade
    const drlGroup = new THREE.Group();
    drlGroup.position.set(side * 0.89, 0.635, 2.832);
    drlGroup.rotation.y = side * -0.28;

    drlGroup.add(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, 0.43, 0.044)), materials.darkAnodized)
    );
    const drlChrome = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.052, 0.415, 0.02)),
      materials.chrome
    );
    drlChrome.position.z = 0.014;
    drlGroup.add(drlChrome);

    const drlBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.032, 0.395, 0.024)),
      materials.headlightLED
    );
    drlBar.position.z = 0.02;
    drlGroup.add(drlBar);

    const drlCover = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, 0.42, 0.014)),
      materials.headlightGlass
    );
    drlCover.position.z = 0.03;
    drlGroup.add(drlCover);

    car.add(drlGroup);
  }

  // --- E. Signature Cadillac Rear Fascia ---
  for (const side of [-1, 1] as const) {
    const tlGroup = new THREE.Group();
    tlGroup.position.set(side * 0.87, 0.82, -2.845);
    tlGroup.rotation.y = side * 0.22;

    tlGroup.add(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.115, 0.48, 0.06)), materials.intakeDark)
    );
    const tlGlowVert = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.048, 0.44, 0.026)),
      materials.taillightLED
    );
    tlGlowVert.position.z = -0.024;
    tlGroup.add(tlGlowVert);

    const tlTopWing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.062, 0.045)),
      materials.taillightLED
    );
    tlTopWing.position.set(side * -0.095, 0.21, -0.018);
    tlGroup.add(tlTopWing);

    const tlGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.49, 0.016)),
      materials.tailLensGlass
    );
    tlGlass.position.z = -0.036;
    tlGroup.add(tlGlass);

    car.add(tlGroup);

    // Lower rear bumper red safety reflector bar flush to curved bumper fascia
    const rearRefl = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.024, 0.018)),
      materials.taillightLED
    );
    rearRefl.position.set(side * 0.66, 0.44, -2.852);
    rearRefl.rotation.y = side * 0.15;
    car.add(rearRefl);
  }

  // Full-width chrome trunk accent spear + Rear Cadillac Crest + Flush USA 1 Plate + Plate Lamps
  // (Actual sculpted rear bumper center surface reaches z = -2.965 at y = 0.66, tapering to -2.925 at y = 0.92)
  const rearSpear = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.44, 0.028, 0.028)),
    materials.chrome
  );
  rearSpear.position.set(0, 0.92, -2.932);
  car.add(rearSpear);

  const rearCrestBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.084, 0.014)),
    materials.chrome
  );
  rearCrestBacking.position.set(0, 0.985, -2.898);
  car.add(rearCrestBacking);

  const rearCrest = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.145, 0.072)),
    materials.cadillacCrestMat
  );
  rearCrest.position.set(0, 0.985, -2.907);
  rearCrest.rotation.y = Math.PI;
  car.add(rearCrest);

  const platePocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.22, 0.026)),
    materials.darkAnodized
  );
  platePocket.position.set(0, 0.67, -2.968);
  car.add(platePocket);

  const plateMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.36, 0.18)),
    materials.licensePlateMat
  );
  plateMesh.position.set(0, 0.67, -2.984);
  plateMesh.rotation.y = Math.PI;
  car.add(plateMesh);

  // Twin micro warm-white license plate lamps seated cleanly above USA 1 plate
  const plateLampGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.012, 0.016));
  for (const lx of [-0.1, 0.1]) {
    const lamp = new THREE.Mesh(plateLampGeo, materials.landingLens);
    lamp.position.set(lx, 0.775, -2.976);
    car.add(lamp);
  }

  // Rear diffuser + quad beveled chrome exhaust finishers inside sculpted bezels
  const rearDiffuser = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.64, 0.125, 0.085)),
    materials.darkAnodized
  );
  rearDiffuser.position.set(0, 0.34, -2.86);
  car.add(rearDiffuser);

  const exhaustOuterGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.115, 16));
  exhaustOuterGeo.rotateX(Math.PI / 2);
  const exhaustBoreGeo = trackGeo(new THREE.CylinderGeometry(0.027, 0.027, 0.04, 14));
  exhaustBoreGeo.rotateX(Math.PI / 2);

  for (const xPos of [-0.66, -0.55, 0.55, 0.66]) {
    const tip = new THREE.Mesh(exhaustOuterGeo, materials.chrome);
    tip.position.set(xPos, 0.335, -2.888);
    car.add(tip);

    const bore = new THREE.Mesh(exhaustBoreGeo, materials.intakeDark);
    bore.position.set(xPos, 0.335, -2.93);
    car.add(bore);
  }

  // --- F. Ceremonial Waving Hood Fender Flags seated flush atop exact fender top (y = 1.108) ---
  const escutcheonGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.044, 0.014, 16));
  const socketGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.028, 0.044, 14));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.011, 0.44, 12));
  const finialGeo = trackGeo(new THREE.SphereGeometry(0.017, 12, 10));
  const flagLightGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.017, 0.026, 10));

  for (const side of [-1, 1] as const) {
    const flagGroup = new THREE.Group();
    flagGroup.position.set(side * 0.82, 1.108, 2.28);

    flagGroup.add(new THREE.Mesh(escutcheonGeo, materials.chrome));

    const socket = new THREE.Mesh(socketGeo, materials.chrome);
    socket.position.y = 0.024;
    flagGroup.add(socket);

    const ledPod = new THREE.Mesh(flagLightGeo, materials.darkAnodized);
    ledPod.position.set(0, 0.024, -0.056);
    ledPod.rotation.x = 0.52;
    flagGroup.add(ledPod);

    const ledSpot = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.01, 10)),
      materials.landingLens
    );
    ledSpot.position.set(0, 0.034, -0.05);
    ledSpot.rotation.x = -Math.PI / 2 + 0.52;
    flagGroup.add(ledSpot);

    const pole = new THREE.Mesh(poleGeo, materials.chrome);
    pole.position.set(0, 0.23, -0.025);
    pole.rotation.x = -0.11;
    flagGroup.add(pole);

    const finial = new THREE.Mesh(finialGeo, materials.goldTrim);
    finial.position.set(0, 0.455, -0.05);
    flagGroup.add(finial);

    const flagMat = side > 0 ? materials.presidentialFlagMat : materials.usFenderFlagMat;
    // Hoist-edge pivot right on the chrome flagpole so gentle South Lawn breeze sway stays anchored!
    const bannerPivot = new THREE.Group();
    bannerPivot.position.set(0, 0.315, -0.035);
    const banner = buildCurvedFlagMesh(0.36, 0.22, flagMat, trackGeo);
    banner.position.set(0, 0, -0.18);
    banner.rotation.y = sideRotation(side);
    bannerPivot.add(banner);
    flagGroup.add(bannerPivot);
    fenderFlags.push(bannerPivot);

    car.add(flagGroup);
  }

  // Golden Presidential Seal crests flush on both rear armored doors
  const doorSealGeo = trackGeo(new THREE.CircleGeometry(0.165, 32));
  for (const side of [-1, 1] as const) {
    const seal = new THREE.Mesh(doorSealGeo, materials.sealDecal);
    seal.position.set(side * 1.043, 0.77, -0.58);
    seal.rotation.y = sideRotation(side);
    car.add(seal);
  }

  // Wing mirrors mounted cleanly at A-pillar shoulder corner + recessed chrome exterior door handles
  for (const side of [-1, 1] as const) {
    const mirror = buildWingMirror(side, 1.0, materials, trackGeo, true);
    mirror.position.set(side * 0.945, 1.195, 0.78);
    car.add(mirror);

    for (const hz of [0.22, -0.84]) {
      const handle = buildDoorHandle(side, materials.chrome, materials, trackGeo);
      handle.position.set(side * 1.036, 0.955, hz);
      car.add(handle);
    }
  }

  // Dual stealth roof antennas (forward compact encrypted GPS fin + rear shark-fin)
  const sharkFin = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.042, 0.13, 6)),
    materials.obsidianPaint
  );
  sharkFin.scale.set(0.5, 1.0, 2.3);
  sharkFin.position.set(0, 1.665, -1.16);
  sharkFin.rotation.x = -0.34;
  car.add(sharkFin);

  const fwdFin = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.028, 0.08, 6)),
    materials.obsidianPaint
  );
  fwdFin.scale.set(0.55, 1.0, 2.0);
  fwdFin.position.set(0, 1.66, 0.24);
  fwdFin.rotation.x = -0.3;
  car.add(fwdFin);

  // --- G. Four Forged Cadillac Armored Wheels + Wheel Wells + Mudflaps ---
  for (const wz of [frontZ, rearZ]) {
    for (const side of [-1, 1] as const) {
      const wheel = buildArmoredWheel(wheelR, tireW, 'cadillac', materials, trackGeo, side > 0);
      wheel.position.set(side * wheelX, wheelR, wz);
      car.add(wheel);

      const well = buildWheelWellAssembly(
        archOpeningR,
        tireW,
        1.035,
        side,
        materials.obsidianPaint,
        materials,
        trackGeo
      );
      well.position.set(0, wheelR, wz);
      car.add(well);
    }
  }

  return car;
}

/**
 * ============================================================================
 * 2 & 3. SECRET SERVICE ARMORED ESCORT SUVs (Chevrolet Suburban Platform)
 * ============================================================================
 */
export function buildEscortSUV(
  variant: 'lead' | 'countermeasures',
  materials: MarineOneMaterials,
  textures: ProceduralTextureSet,
  trackGeo: TrackGeo,
  trackMat: TrackMat
): THREE.Group {
  const suv = new THREE.Group();
  suv.name = variant === 'lead' ? 'SecretServiceLeadSUV' : 'SecretServiceCountermeasuresSUV';

  const wheelR = 0.435;
  const tireW = 0.305;
  const lowerBevel = 0.075;
  const archOpeningR = wheelR + 0.068;
  const frontZ = 1.7;
  const rearZ = -1.72;
  const wheelX = 0.915;
  const sillY = 0.36;

  // --- A. Sculpted 3D Lower Armored Suburban Body ---
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-2.68, sillY + 0.06);
  addExactWheelArch(lowerShape, rearZ, wheelR, archOpeningR, lowerBevel, sillY);
  addExactWheelArch(lowerShape, frontZ, wheelR, archOpeningR, lowerBevel, sillY);
  lowerShape.lineTo(2.64, sillY);
  lowerShape.quadraticCurveTo(2.77, 0.46, 2.79, 0.88);
  lowerShape.quadraticCurveTo(2.77, 1.15, 2.6, 1.21);
  lowerShape.lineTo(1.08, 1.255);
  lowerShape.lineTo(-2.68, 1.255);
  lowerShape.quadraticCurveTo(-2.78, 1.17, -2.78, 0.78);
  lowerShape.quadraticCurveTo(-2.76, 0.46, -2.68, sillY + 0.06);
  lowerShape.closePath();

  const lowerGeo = buildSculptedLowerBody(
    lowerShape,
    {
      coreWidth: 1.82,
      bevelThickness: 0.14,
      bevelSize: lowerBevel,
      noseStartZ: 2.02,
      noseTipZ: 2.86,
      noseWrap: 0.125,
      nosePinch: 0.045,
      tailStartZ: -2.14,
      tailTipZ: -2.85,
      tailWrap: 0.095,
      tailPinch: 0.035,
      deckCrownStartY: 1.14,
      hoodCrown: 0.036,
      cowlZ: 1.08,
      powerDomeStrength: 0.026,
      sillTuckY: 0.62,
      sillTuckAmount: 0.042,
      wheelAxles: [
        { z: frontZ, y: wheelR, r: archOpeningR },
        { z: rearZ, y: wheelR, r: archOpeningR },
      ],
      cabinCutout: {
        minZ: -2.66,
        maxZ: 1.06,
        minY: 1.15,
        halfWidth: 0.925,
      },
    },
    trackGeo
  );
  suv.add(new THREE.Mesh(lowerGeo, materials.obsidianPaint));

  // Armored underbody chassis tub tucked cleanly below deepened Suburban floor (top at y = 0.85)
  const tubMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.48, 5.02)),
    materials.intakeDark
  );
  tubMesh.position.set(0, 0.61, -0.02);
  suv.add(tubMesh);

  // Heavy-duty ribbed side running boards, flush door seams, curved hood seams, nameplate & markers
  const stepBoardGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.046, 2.34));
  const stepTrimGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.034, 2.32));
  const stepGripGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.01, 2.18));
  const suvSeamGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.66, 0.01));

  for (const side of [-1, 1] as const) {
    const board = new THREE.Mesh(stepBoardGeo, materials.darkAnodized);
    board.position.set(side * 1.055, sillY - 0.02, -0.01);
    suv.add(board);

    const grip = new THREE.Mesh(stepGripGeo, materials.rubberTire);
    grip.position.set(side * 1.065, sillY + 0.005, -0.01);
    suv.add(grip);

    const trim = new THREE.Mesh(
      stepTrimGeo,
      variant === 'lead' ? materials.brushedTitanium : materials.tacticalRimMat
    );
    trim.position.set(side * 1.136, sillY - 0.02, -0.01);
    suv.add(trim);

    // Door shut-lines flush along vertical body side above lower sill tuck (y = 0.61..1.27)
    for (const sz of [0.96, -0.05, -1.16]) {
      const seam = new THREE.Mesh(suvSeamGeo, materials.panelSeamMat);
      seam.position.set(side * 1.051, 0.94, sz);
      suv.add(seam);
    }

    // Surface-conforming curved hood shut-line along Suburban upper fender crown
    const suvHoodPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const z = THREE.MathUtils.lerp(1.14, 2.56, t);
      const yShape = THREE.MathUtils.lerp(1.254, 1.212, t);
      const nx = 0.8 / 1.05;
      const ySurf = yShape + lowerBevel + 0.036 * (1 - nx * nx) + 0.004;
      suvHoodPts.push(new THREE.Vector3(side * 0.8, ySurf, z));
    }
    const suvHoodGeo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(suvHoodPts), 12, 0.0045, 6, false)
    );
    suv.add(new THREE.Mesh(suvHoodGeo, materials.panelSeamMat));

    // Subtle "SUBURBAN" front-door emblem trim bar
    const badgeBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.014, 0.024, 0.24)),
      variant === 'lead' ? materials.chrome : materials.tacticalRimMat
    );
    badgeBar.position.set(side * 1.05, 0.68, 0.66);
    suv.add(badgeBar);

    // Front amber & rear red side markers flush with subtle corner taper
    const fMark = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.034, 0.11)),
      materials.amberTurnLED
    );
    fMark.position.set(side * 1.038, 0.68, 2.38);
    fMark.rotation.y = side * -0.05;
    suv.add(fMark);

    const rMark = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.034, 0.11)),
      materials.taillightLED
    );
    rMark.position.set(side * 1.038, 0.68, -2.42);
    rMark.rotation.y = side * 0.05;
    suv.add(rMark);
  }

  // Fuel filler door cleanly positioned behind rear wheel arch on port quarter (+X)
  const suvFuelDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.01, 0.15, 0.16)),
    materials.panelSeamMat
  );
  suvFuelDoor.position.set(1.05, 1.0, -2.32);
  suv.add(suvFuelDoor);

  // --- B. Continuous Tumblehome 3-Row Suburban Greenhouse with Exact Trapezoidal Cutouts ---
  const suvStations: GreenhouseStation[] = [
    { z: 1.1, beltY: 1.29, beltW: 0.955, roofY: 1.345, roofW: 0.91, crownY: 1.375 },
    { z: 0.58, beltY: 1.295, beltW: 0.965, roofY: 1.855, roofW: 0.775, crownY: 1.91 },
    { z: -1.0, beltY: 1.3, beltW: 0.965, roofY: 1.875, roofW: 0.775, crownY: 1.93 },
    { z: -2.44, beltY: 1.3, beltW: 0.955, roofY: 1.85, roofW: 0.765, crownY: 1.9 },
    { z: -2.68, beltY: 1.29, beltW: 0.935, roofY: 1.345, roofW: 0.895, crownY: 1.37 },
  ];

  const suvWindowBays: Array<[number, number, number, number]> = [
    [0.88, 0.02, 0.56, 0.02],
    [-0.12, -1.08, -0.12, -1.08],
    [-1.22, -2.44, -1.22, -2.35],
  ];

  const suvCutouts: GreenhouseCutouts = {
    wsMinZ: 0.63,
    wsMaxZ: 1.05,
    rwMinZ: -2.64,
    rwMaxZ: -2.47,
    sideBays: suvWindowBays,
  };

  const suvGreenhouseGeo = buildLoftedGreenhouse(suvStations, 0.085, 0.055, suvCutouts, trackGeo);
  suv.add(new THREE.Mesh(suvGreenhouseGeo, materials.obsidianPaint));

  // Bespoke sculpted Tactical Suburban cabin interior (with MDT console & 19-inch WHCA/EW rack on CAT SUV!)
  suv.add(buildVehicleInteriorCabin(variant === 'lead' ? 'lead-suv' : 'cat-suv', materials, trackGeo));

  // Integrated tailgate roof spoiler + red high-mount 3rd brake light
  const spoiler = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.56, 0.075, 0.24)),
    materials.obsidianPaint
  );
  spoiler.position.set(0, 1.885, -2.56);
  spoiler.rotation.x = 0.06;
  suv.add(spoiler);

  const chmsl = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.48, 0.022, 0.022)),
    materials.taillightLED
  );
  chmsl.position.set(0, 1.892, -2.682);
  suv.add(chmsl);

  // --- C. Flush Conformed Suburban Ballistic Glazing ---
  const wsGasket = buildConformedEndGlass(
    1.1,
    1.345,
    0.88,
    0.58,
    1.855,
    0.745,
    0.085,
    0.005,
    true,
    trackGeo,
    true
  );
  suv.add(new THREE.Mesh(wsGasket, materials.panelSeamMat));

  const wsGlass = buildConformedEndGlass(
    1.08,
    1.36,
    0.855,
    0.6,
    1.835,
    0.72,
    0.085,
    0.01,
    true,
    trackGeo,
    false
  );
  suv.add(new THREE.Mesh(wsGlass, materials.autoTintedGlass));

  // Cowl vent + wipers resting cleanly atop actual Suburban hood cowl (y ≈ 1.355)
  const suvCowl = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.62, 0.032, 0.14)),
    materials.darkAnodized
  );
  suvCowl.position.set(0, 1.355, 1.15);
  suv.add(suvCowl);
  suv.add(buildWindshieldWipers(1.365, 1.13, 1.05, materials, trackGeo));

  // Full-width interior top-of-windshield Secret Service red/blue visor strobe bar tucked inside glass
  const visorBarGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.038, 0.018));
  const visorBlue = new THREE.Mesh(visorBarGeo, materials.strobeBlue);
  visorBlue.position.set(0.26, 1.76, 0.65);
  visorBlue.rotation.x = -0.66;
  const visorRed = new THREE.Mesh(visorBarGeo, materials.strobeRed);
  visorRed.position.set(-0.26, 1.76, 0.65);
  visorRed.rotation.x = -0.66;
  suv.add(visorBlue, visorRed);

  // Rear tailgate hollow gasket + curved glass + rear wiper arm + pivot boss
  const rearGasket = buildConformedEndGlass(
    -2.68,
    1.345,
    0.85,
    -2.44,
    1.845,
    0.735,
    0.055,
    0.005,
    false,
    trackGeo,
    true
  );
  suv.add(new THREE.Mesh(rearGasket, materials.panelSeamMat));

  const rearGlass = buildConformedEndGlass(
    -2.665,
    1.36,
    0.825,
    -2.455,
    1.825,
    0.71,
    0.055,
    0.01,
    false,
    trackGeo,
    false
  );
  suv.add(new THREE.Mesh(rearGlass, materials.autoTintedGlass));

  const rearWiperPivot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.026, 10)),
    materials.darkAnodized
  );
  rearWiperPivot.rotation.x = Math.PI / 2;
  rearWiperPivot.position.set(0.0, 1.368, -2.732);
  suv.add(rearWiperPivot);

  const rearWiper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.016, 0.02)),
    materials.darkAnodized
  );
  rearWiper.position.set(0.18, 1.372, -2.742);
  suv.add(rearWiper);

  // Conformed 3-Row Suburban Side Windows
  const suvTrimMat = variant === 'lead' ? materials.chrome : materials.darkAnodized;
  for (const side of [-1, 1] as const) {
    const beltSpear = buildConformedSidePatch(
      suvStations,
      side,
      0.92,
      -2.48,
      0.9,
      -2.46,
      0.06,
      0.11,
      0.008,
      trackGeo,
      0.085,
      0.055,
      false
    );
    suv.add(new THREE.Mesh(beltSpear, suvTrimMat));

    for (const [zFB, zRB, zFT, zRT] of suvWindowBays) {
      const gasket = buildConformedSidePatch(
        suvStations,
        side,
        zFB + 0.02,
        zRB - 0.02,
        zFT + 0.02,
        zRT - 0.02,
        0.1,
        0.88,
        0.006,
        trackGeo,
        0.085,
        0.055,
        true
      );
      suv.add(new THREE.Mesh(gasket, materials.panelSeamMat));

      const pane = buildConformedSidePatch(
        suvStations,
        side,
        zFB,
        zRB,
        zFT,
        zRT,
        0.13,
        0.85,
        0.011,
        trackGeo,
        0.085,
        0.055,
        false
      );
      suv.add(new THREE.Mesh(pane, materials.autoTintedGlass));
    }

    // Rear quarter interior strobe tilted to match exact glass tumblehome angle
    const sideStrobe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.036, 0.18)),
      side > 0 ? materials.strobeBlue : materials.strobeRed
    );
    sideStrobe.position.set(side * 0.84, 1.66, -1.78);
    sideStrobe.rotation.z = side * 0.28;
    suv.add(sideStrobe);
  }

  // Low-profile roof rails
  const roofRailGeo = trackGeo(new THREE.BoxGeometry(0.052, 0.045, 2.86));
  for (const side of [-1, 1] as const) {
    const rail = new THREE.Mesh(roofRailGeo, materials.darkAnodized);
    rail.position.set(side * 0.68, 1.925, -0.94);
    suv.add(rail);
  }

  // --- D. Bold Chevrolet Suburban Split Grille, Tow Hooks, C-Clamp LEDs & Variant Front Gear ---
  const grilleRecess = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.32, 0.52, 0.055)),
    materials.grilleMeshMat
  );
  grilleRecess.position.set(0, 0.89, 2.852);
  suv.add(grilleRecess);

  const gTopBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.44, 0.042, 0.042)),
    variant === 'lead' ? materials.chrome : materials.darkAnodized
  );
  gTopBar.position.set(0, 1.155, 2.868);
  const gMidBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.36, 0.048, 0.048)),
    materials.obsidianPaint
  );
  gMidBar.position.set(0, 0.92, 2.878);
  const gMidTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.34, 0.016, 0.02)),
    variant === 'lead' ? materials.chrome : materials.brushedTitanium
  );
  gMidTrim.position.set(0, 0.945, 2.898);
  suv.add(gTopBar, gMidBar, gMidTrim);

  // Blacked-out Chevrolet Bowtie center emblem
  const bowtieCenter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.058, 0.025)),
    materials.darkAnodized
  );
  bowtieCenter.position.set(0, 0.92, 2.905);
  const bowtieRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.196, 0.072, 0.018)),
    variant === 'lead' ? materials.chrome : materials.brushedTitanium
  );
  bowtieRim.position.set(0, 0.92, 2.896);
  suv.add(bowtieRim, bowtieCenter);

  // Lower front air dam + forged steel front recovery tow hooks seated flush to lower bumper
  const airDam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.44, 0.14, 0.05)),
    materials.intakeDark
  );
  airDam.position.set(0, 0.44, 2.785);
  suv.add(airDam);

  const towHookGeo = trackGeo(new THREE.TorusGeometry(0.036, 0.012, 8, 16));
  towHookGeo.rotateX(Math.PI / 2);
  for (const tx of [-0.46, 0.46]) {
    const hook = new THREE.Mesh(
      towHookGeo,
      variant === 'lead' ? materials.chrome : materials.darkAnodized
    );
    hook.position.set(tx, 0.43, 2.815);
    suv.add(hook);
  }

  // Signature Suburban Dual Projectors + C-Clamp LED DRLs + Fog Lamps flush with curved fender
  const suvProjGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 14));
  suvProjGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1] as const) {
    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 0.8, 1.03, 2.785);
    hlGroup.rotation.y = side * -0.18;

    hlGroup.add(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.13, 0.055)), materials.intakeDark)
    );
    for (const px of [-0.07, 0.065]) {
      const p = new THREE.Mesh(suvProjGeo, materials.headlightLED);
      p.position.set(px, 0, 0.024);
      hlGroup.add(p);
    }

    const cTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.33, 0.022, 0.022)),
      materials.headlightLED
    );
    cTop.position.set(0, 0.054, 0.028);
    hlGroup.add(cTop);

    const amb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.032, 0.075, 0.022)),
      materials.amberTurnLED
    );
    amb.position.set(side * 0.15, -0.01, 0.026);
    hlGroup.add(amb);

    const cover = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.35, 0.136, 0.016)),
      materials.headlightGlass
    );
    cover.position.z = 0.034;
    hlGroup.add(cover);

    suv.add(hlGroup);

    // Sculpted C-clamp vertical DRL bezel + glowing LED blade
    const cBezel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.056, 0.36, 0.036)),
      materials.darkAnodized
    );
    cBezel.position.set(side * 0.935, 0.87, 2.755);
    cBezel.rotation.y = side * -0.22;
    suv.add(cBezel);

    const cVert = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.335, 0.024)),
      materials.headlightLED
    );
    cVert.position.set(side * 0.938, 0.87, 2.77);
    cVert.rotation.y = side * -0.22;
    suv.add(cVert);

    const fogBezel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.11, 0.044)),
      materials.darkAnodized
    );
    fogBezel.position.set(side * 0.78, 0.56, 2.752);
    fogBezel.rotation.y = side * -0.18;
    suv.add(fogBezel);

    const fogLamp = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.042, 0.022)),
      materials.headlightLED
    );
    fogLamp.position.set(side * 0.78, 0.56, 2.772);
    fogLamp.rotation.y = side * -0.18;
    suv.add(fogLamp);
  }

  // Variant-Specific Front Tactical Hardware
  const grilleFlashGeo = trackGeo(new THREE.BoxGeometry(0.165, 0.044, 0.022));
  if (variant === 'lead') {
    // LEAD COMMAND SUV: Heavy-duty Setina PB400 push bumper with contoured rubber impact strips,
    // bolted chassis gusset mounts, dual siren speaker cones & 6 red/blue emergency LED heads!
    const pushGroup = new THREE.Group();

    const uprightShape = new THREE.Shape();
    uprightShape.moveTo(0, 0);
    uprightShape.lineTo(0.145, 0.02);
    uprightShape.lineTo(0.175, 0.24);
    uprightShape.lineTo(0.125, 0.58);
    uprightShape.lineTo(0.02, 0.58);
    uprightShape.lineTo(0, 0.2);
    uprightShape.closePath();

    const uprightGeo = trackGeo(
      new THREE.ExtrudeGeometry(uprightShape, {
        depth: 0.048,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    );
    uprightGeo.translate(0, 0, -0.024);
    uprightGeo.rotateY(-Math.PI / 2);

    // Contoured front rubber impact strip following exact upright front profile (zero overhang!)
    const padShape = new THREE.Shape();
    padShape.moveTo(0.142, 0.025);
    padShape.lineTo(0.172, 0.025);
    padShape.lineTo(0.204, 0.24);
    padShape.lineTo(0.154, 0.575);
    padShape.lineTo(0.122, 0.575);
    padShape.lineTo(0.172, 0.24);
    padShape.closePath();

    const rubPadGeo = trackGeo(
      new THREE.ExtrudeGeometry(padShape, {
        depth: 0.056,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      })
    );
    rubPadGeo.translate(0, 0, -0.028);
    rubPadGeo.rotateY(-Math.PI / 2);

    const mountBracketGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.08, 0.14));
    const sirenGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.045, 0.08, 16));
    sirenGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1] as const) {
      const up = new THREE.Mesh(uprightGeo, materials.darkAnodized);
      up.position.set(side * 0.44, 0.46, 2.86);
      pushGroup.add(up);

      const pad = new THREE.Mesh(rubPadGeo, materials.rubberTire);
      pad.position.set(side * 0.44, 0.46, 2.86);
      pushGroup.add(pad);

      // Chassis frame mounting bracket tying push-bar upright cleanly into lower bumper
      const bracket = new THREE.Mesh(mountBracketGeo, materials.darkAnodized);
      bracket.position.set(side * 0.44, 0.51, 2.81);
      pushGroup.add(bracket);

      // Recessed siren speaker cone mounted neatly between push-bar uprights
      const siren = new THREE.Mesh(sirenGeo, materials.darkAnodized);
      siren.position.set(side * 0.22, 0.74, 2.915);
      pushGroup.add(siren);

      // Side-facing intersection LED strobe module
      const sideLed = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.018, 0.042, 0.115)),
        side > 0 ? materials.strobeBlue : materials.strobeRed
      );
      sideLed.position.set(side * 0.484, 0.89, 2.95);
      pushGroup.add(sideLed);
    }

    // Twin tubular crossbars + mid-bar LED mounting shelf
    const crossGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.94, 14));
    crossGeo.rotateZ(Math.PI / 2);
    for (const cy of [0.6, 0.95]) {
      const bar = new THREE.Mesh(crossGeo, materials.darkAnodized);
      bar.position.set(0, cy, 2.98);
      pushGroup.add(bar);
    }

    // 4 front-facing push-bumper red/blue LED modules (top bar + lower bar)
    const pTopBlue = new THREE.Mesh(grilleFlashGeo, materials.strobeBlue);
    pTopBlue.position.set(0.22, 0.992, 2.99);
    const pTopRed = new THREE.Mesh(grilleFlashGeo, materials.strobeRed);
    pTopRed.position.set(-0.22, 0.992, 2.99);
    const pBotRed = new THREE.Mesh(grilleFlashGeo, materials.strobeRed);
    pBotRed.position.set(0.22, 0.642, 2.99);
    const pBotBlue = new THREE.Mesh(grilleFlashGeo, materials.strobeBlue);
    pBotBlue.position.set(-0.22, 0.642, 2.99);
    pushGroup.add(pTopBlue, pTopRed, pBotRed, pBotBlue);

    suv.add(pushGroup);

    // Smoked low-profile aerodynamic hood deflector hugging front hood leading edge
    const bugDeflector = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.48, 0.028, 0.095)),
      materials.autoTintedGlass
    );
    bugDeflector.position.set(0, 1.305, 2.66);
    bugDeflector.rotation.x = 0.24;
    suv.add(bugDeflector);
  } else {
    // REAR CAT / COUNTERMEASURES SUV: Quad concealed grille strobes + bolted skid plate + gimbaled FLIR turret
    const quadSpecs: Array<[number, THREE.Material]> = [
      [0.42, materials.strobeBlue],
      [0.2, materials.strobeRed],
      [-0.2, materials.strobeBlue],
      [-0.42, materials.strobeRed],
    ];
    for (const [qx, qMat] of quadSpecs) {
      const mod = new THREE.Mesh(grilleFlashGeo, qMat);
      mod.position.set(qx, 1.03, 2.89);
      suv.add(mod);
    }

    // Heavy ribbed armored steel skid plate with hex mounting bolts
    const skidGroup = new THREE.Group();
    skidGroup.position.set(0, 0.36, 2.755);
    skidGroup.rotation.x = 0.42;

    skidGroup.add(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.145, 0.24)), materials.brushedTitanium)
    );
    const skidBoltGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 6));
    skidBoltGeo.rotateX(Math.PI / 2);
    for (const bx of [-0.46, -0.22, 0.22, 0.46]) {
      const bolt = new THREE.Mesh(skidBoltGeo, materials.darkAnodized);
      bolt.position.set(bx, 0, 0.125);
      skidGroup.add(bolt);
    }
    suv.add(skidGroup);

    // Gimbaled dual-lens FLIR / thermal night-vision camera turret bolted to lower bumper yoke
    const flirTurret = new THREE.Group();
    flirTurret.position.set(0, 0.56, 2.85);

    const flirYoke = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.15, 0.045, 0.095)),
      materials.tacticalRimMat
    );
    flirYoke.position.set(0, 0.045, -0.04);
    flirTurret.add(flirYoke);

    const turretSphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.062, 16, 12)),
      materials.darkAnodized
    );
    flirTurret.add(turretSphere);

    for (const lx of [-0.022, 0.022]) {
      const lens = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.017, 12)),
        materials.autoTintedGlass
      );
      lens.position.set(lx, 0, 0.058);
      flirTurret.add(lens);
    }
    suv.add(flirTurret);
  }

  // --- E. Rear Suburban Fascia ---
  for (const side of [-1, 1] as const) {
    const tlGroup = new THREE.Group();
    tlGroup.position.set(side * 0.89, 0.99, -2.796);
    tlGroup.rotation.y = side * 0.16;

    tlGroup.add(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.48, 0.07)), materials.intakeDark)
    );
    const tlCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.095, 0.42, 0.028)),
      materials.taillightLED
    );
    tlCore.position.z = -0.028;
    tlGroup.add(tlCore);

    const tlRev = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.055, 0.028)),
      materials.headlightLED
    );
    tlRev.position.set(0, -0.1, -0.03);
    tlGroup.add(tlRev);

    const tlLens = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.156, 0.49, 0.016)),
      materials.tailLensGlass
    );
    tlLens.position.z = -0.04;
    tlGroup.add(tlLens);

    suv.add(tlGroup);
  }

  const rearBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.36, 0.045, 0.028)),
    variant === 'lead' ? materials.chrome : materials.darkAnodized
  );
  rearBar.position.set(0, 1.07, -2.866);
  suv.add(rearBar);

  const platePocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.4, 0.21, 0.022)),
    materials.darkAnodized
  );
  platePocket.position.set(0, 0.84, -2.868);
  suv.add(platePocket);

  const govPlate = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.35, 0.175)),
    materials.govLicensePlateMat
  );
  govPlate.position.set(0, 0.84, -2.882);
  govPlate.rotation.y = Math.PI;
  suv.add(govPlate);

  // Warm license plate lamps above U.S. Government plate
  const suvPlateLampGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.012, 0.014));
  for (const lx of [-0.1, 0.1]) {
    const lamp = new THREE.Mesh(suvPlateLampGeo, materials.landingLens);
    lamp.position.set(lx, 0.935, -2.878);
    suv.add(lamp);
  }

  // Rear bumper step pad, hitch receiver & dual hollow-bore exhaust finishers
  const stepPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.54, 0.036, 0.12)),
    materials.darkAnodized
  );
  stepPad.position.set(0, 0.56, -2.828);
  suv.add(stepPad);

  const hitch = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.09, 0.1)),
    materials.darkAnodized
  );
  hitch.position.set(0, 0.4, -2.825);
  suv.add(hitch);

  const suvExGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.12, 14));
  suvExGeo.rotateX(Math.PI / 2);
  const suvExBoreGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.036, 12));
  suvExBoreGeo.rotateX(Math.PI / 2);
  for (const exX of [-0.66, 0.66]) {
    const tip = new THREE.Mesh(
      suvExGeo,
      variant === 'lead' ? materials.chrome : materials.exhaustMetal
    );
    tip.position.set(exX, 0.41, -2.825);
    suv.add(tip);

    const bore = new THREE.Mesh(suvExBoreGeo, materials.intakeDark);
    bore.position.set(exX, 0.41, -2.872);
    suv.add(bore);
  }

  // Rear emergency LED strobe bars tucked cleanly inside upper rear tailgate glass
  if (variant === 'lead') {
    const leadRearSpecs: Array<[number, THREE.Material]> = [
      [-0.42, materials.strobeRed],
      [-0.18, materials.strobeBlue],
      [0.18, materials.strobeRed],
      [0.42, materials.strobeBlue],
    ];
    for (const [rx, rMat] of leadRearSpecs) {
      const m = new THREE.Mesh(grilleFlashGeo, rMat);
      m.position.set(rx, 1.74, -2.475);
      suv.add(m);
    }
  } else {
    // Full-width 6-module CAT/WHCA Rear Traffic-Advisor LED Bar
    const advisorSpecs: Array<[number, THREE.Material]> = [
      [-0.5, materials.strobeRed],
      [-0.3, materials.amberTurnLED],
      [-0.1, materials.amberTurnLED],
      [0.1, materials.amberTurnLED],
      [0.3, materials.amberTurnLED],
      [0.5, materials.strobeBlue],
    ];
    const advGeo = trackGeo(new THREE.BoxGeometry(0.155, 0.042, 0.02));
    for (const [ax, aMat] of advisorSpecs) {
      const m = new THREE.Mesh(advGeo, aMat);
      m.position.set(ax, 1.74, -2.475);
      suv.add(m);
    }
  }

  // --- F. Variant-Specific Tactical Roof Communications & WHCA Countermeasures Suite ---
  const springBaseGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.055, 10));
  const nmoFlangeGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.036, 0.016, 12));
  const whipGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.009, 0.84, 8));
  const puckGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.105, 0.055, 18));

  if (variant === 'lead') {
    // LEAD COMMAND SUV: Twin aero crossbars + encrypted comms dome + shark-fin + NMO whips + 800MHz stubby
    const leadBarGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.032, 0.068));
    for (const bz of [-0.36, -1.52]) {
      const bar = new THREE.Mesh(leadBarGeo, materials.darkAnodized);
      bar.position.set(0, 1.945, bz);
      suv.add(bar);
    }

    const puck = new THREE.Mesh(puckGeo, materials.darkAnodized);
    puck.position.set(0, 1.96, -0.36);
    suv.add(puck);

    const stubbyFlange = new THREE.Mesh(nmoFlangeGeo, materials.chrome);
    stubbyFlange.position.set(0, 1.932, -1.04);
    suv.add(stubbyFlange);

    const stubby = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.012, 0.016, 0.24, 10)),
      materials.darkAnodized
    );
    stubby.position.set(0, 2.05, -1.04);
    suv.add(stubby);

    const leadFin = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.04, 0.12, 6)),
      materials.obsidianPaint
    );
    leadFin.scale.set(0.5, 1.0, 2.2);
    leadFin.position.set(0, 1.96, -1.96);
    leadFin.rotation.x = -0.3;
    suv.add(leadFin);

    for (const side of [-1, 1] as const) {
      const flange = new THREE.Mesh(nmoFlangeGeo, materials.chrome);
      flange.position.set(side * 0.44, 1.912, -1.68);
      suv.add(flange);

      const spring = new THREE.Mesh(springBaseGeo, materials.chrome);
      spring.position.set(side * 0.44, 1.942, -1.68);
      suv.add(spring);

      const whip = new THREE.Mesh(whipGeo, materials.darkAnodized);
      whip.position.set(side * 0.44, 2.355, -1.68);
      suv.add(whip);
    }
  } else {
    // REAR CAT / WHCA "ROADRUNNER" SUV:
    // Full tactical roof rack platform + billet clamp feet + wind fairing + side/rear LED floodlights +
    // Twin sculpted SATCOM radomes with bolted collars + armored cable conduit + 6-antenna EW/ECM array!
    const rackDeck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.36, 0.036, 2.52)),
      materials.darkAnodized
    );
    rackDeck.position.set(0, 1.955, -1.04);
    suv.add(rackDeck);

    // 6 machined billet stanchion clamp feet bolting the tactical rack to the roof rails
    const rackFootGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.045, 0.095));
    for (const side of [-1, 1] as const) {
      for (const fz of [-0.08, -0.96, -1.94]) {
        const foot = new THREE.Mesh(rackFootGeo, materials.tacticalRimMat);
        foot.position.set(side * 0.675, 1.932, fz);
        suv.add(foot);
      }
    }

    // Front aerodynamic rack wind fairing
    const windFairing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.34, 0.085, 0.18)),
      materials.obsidianPaint
    );
    windFairing.position.set(0, 1.965, 0.24);
    windFairing.rotation.x = -0.45;
    suv.add(windFairing);

    const rackBarGeo = trackGeo(new THREE.BoxGeometry(1.42, 0.044, 0.07));
    for (const rz of [-0.08, -0.96, -1.94]) {
      const bar = new THREE.Mesh(rackBarGeo, materials.tacticalRimMat);
      bar.position.set(0, 1.96, rz);
      suv.add(bar);
    }

    // Side tactical LED alley / perimeter scene floodlight pods + dual rear takedown pods
    const scenePodGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.042, 0.22));
    const sceneLensGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.026, 0.19));
    for (const side of [-1, 1] as const) {
      const pod = new THREE.Mesh(scenePodGeo, materials.tacticalRimMat);
      pod.position.set(side * 0.71, 1.97, -0.96);
      suv.add(pod);

      const lens = new THREE.Mesh(sceneLensGeo, materials.headlightLED);
      lens.position.set(side * 0.728, 1.97, -0.96);
      suv.add(lens);

      const rearWorkPod = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, 0.045, 0.04)),
        materials.tacticalRimMat
      );
      rearWorkPod.position.set(side * 0.42, 1.975, -2.31);
      suv.add(rearWorkPod);

      const rearWorkLens = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.13, 0.024, 0.014)),
        materials.headlightLED
      );
      rearWorkLens.position.set(side * 0.42, 1.975, -2.332);
      suv.add(rearWorkLens);
    }

    // Forward circular-oval Ku-band SATCOM dome
    const fwdFlange = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.31, 0.045, 24)),
      materials.tacticalRimMat
    );
    fwdFlange.position.set(0, 1.99, -0.48);
    suv.add(fwdFlange);

    const fwdDomeGeo = trackGeo(
      new THREE.SphereGeometry(0.27, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.54)
    );
    fwdDomeGeo.scale(1.04, 0.62, 1.18);
    const fwdDome = new THREE.Mesh(fwdDomeGeo, materials.obsidianPaint);
    fwdDome.position.set(0, 2.0, -0.48);
    suv.add(fwdDome);

    // Rear oversized WHCA multiband "Roadrunner" SATCOM radome
    const rearFlange = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.052, 24)),
      materials.tacticalRimMat
    );
    rearFlange.scale.set(1.0, 1.0, 1.28);
    rearFlange.position.set(0, 1.99, -1.48);
    suv.add(rearFlange);

    const rearDomeGeo = trackGeo(
      new THREE.SphereGeometry(0.31, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.54)
    );
    rearDomeGeo.scale(1.02, 0.68, 1.38);
    const rearDome = new THREE.Mesh(rearDomeGeo, materials.obsidianPaint);
    rearDome.position.set(0, 2.005, -1.48);
    suv.add(rearDome);

    // Armored cable conduit linking both radomes + metallic gland collars
    const conduit = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.042, 0.55)),
      materials.darkAnodized
    );
    conduit.position.set(0, 1.99, -0.96);
    suv.add(conduit);

    // Twin strapped Pelican-style rugged waterproof tactical equipment cases flanking the radomes
    const pelicanBodyGeo = trackGeo(new THREE.BoxGeometry(0.25, 0.125, 0.56));
    const pelicanLidGeo = trackGeo(new THREE.BoxGeometry(0.256, 0.028, 0.566));
    const pelicanLatchGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.046, 0.036));
    const pelicanStrapGeo = trackGeo(new THREE.BoxGeometry(0.264, 0.132, 0.028));
    for (const side of [-1, 1] as const) {
      const pCase = new THREE.Group();
      pCase.position.set(side * 0.455, 2.036, -0.98);

      pCase.add(new THREE.Mesh(pelicanBodyGeo, materials.tacticalPolymer));
      const pLid = new THREE.Mesh(pelicanLidGeo, materials.tacticalPolymer);
      pLid.position.y = 0.056;
      pCase.add(pLid);

      for (const lz of [-0.15, 0.15]) {
        const latch = new THREE.Mesh(pelicanLatchGeo, materials.brushedTitanium);
        latch.position.set(side * 0.128, 0.025, lz);
        pCase.add(latch);

        const strap = new THREE.Mesh(pelicanStrapGeo, materials.darkAnodized);
        strap.position.set(0, 0.004, lz);
        pCase.add(strap);
      }
      suv.add(pCase);
    }

    // Perimeter tubular rack tie-down guard rails along outer left/right rack edges
    const guardTubeGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 2.36, 10));
    guardTubeGeo.rotateX(Math.PI / 2);
    const guardPostGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.068, 8));
    for (const side of [-1, 1] as const) {
      const guardRail = new THREE.Mesh(guardTubeGeo, materials.darkAnodized);
      guardRail.position.set(side * 0.665, 2.032, -1.04);
      suv.add(guardRail);

      for (const gz of [-0.08, -0.96, -1.94]) {
        const post = new THREE.Mesh(guardPostGeo, materials.darkAnodized);
        post.position.set(side * 0.665, 1.998, gz);
        suv.add(post);
      }
    }

    // Rear-corner thick ribbed ECM / IED-countermeasure jammer poles + mid-roof whips
    const ecmPoleGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.96, 14));
    const ecmRingGeo = trackGeo(new THREE.TorusGeometry(0.026, 0.005, 8, 14));
    ecmRingGeo.rotateX(Math.PI / 2);
    const ecmCapGeo = trackGeo(new THREE.SphereGeometry(0.024, 10, 8));

    for (const side of [-1, 1] as const) {
      const ecmBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.05, 0.068, 14)),
        materials.tacticalRimMat
      );
      ecmBase.position.set(side * 0.54, 1.99, -2.08);
      suv.add(ecmBase);

      const ecmPole = new THREE.Mesh(ecmPoleGeo, materials.darkAnodized);
      ecmPole.position.set(side * 0.54, 2.48, -2.08);
      suv.add(ecmPole);

      for (const ry of [2.22, 2.48, 2.74]) {
        const ring = new THREE.Mesh(ecmRingGeo, materials.brushedTitanium);
        ring.position.set(side * 0.54, ry, -2.08);
        suv.add(ring);
      }

      const ecmCap = new THREE.Mesh(ecmCapGeo, materials.darkAnodized);
      ecmCap.position.set(side * 0.54, 2.96, -2.08);
      suv.add(ecmCap);

      const spring = new THREE.Mesh(springBaseGeo, materials.chrome);
      spring.position.set(side * 0.54, 1.99, -0.14);
      suv.add(spring);

      const whip = new THREE.Mesh(whipGeo, materials.darkAnodized);
      whip.position.set(side * 0.54, 2.41, -0.14);
      suv.add(whip);
    }

    // Forward twin directional GPS/cellular domes cleanly positioned ahead of wind fairing
    for (const px of [-0.26, 0.26]) {
      const gps = new THREE.Mesh(puckGeo, materials.darkAnodized);
      gps.scale.setScalar(0.66);
      gps.position.set(px, 1.922, 0.44);
      suv.add(gps);
    }
  }

  // Wing mirrors mounted cleanly at A-pillar corner + Unity tactical A-pillar spotlights + flush handles
  for (const side of [-1, 1] as const) {
    const mirror = buildWingMirror(side, 1.15, materials, trackGeo, false);
    mirror.position.set(side * 0.96, 1.365, 0.74);
    suv.add(mirror);

    // Lead SUV gets driver-side (+X) Unity spotlight; CAT SUV gets dual port & starboard spotlights
    if (variant === 'countermeasures' || side === 1) {
      const spotlight = buildTacticalSpotlight(side, materials, trackGeo);
      spotlight.position.set(side * 0.935, 1.49, 0.84);
      suv.add(spotlight);
    }

    for (const hz of [0.16, -0.92]) {
      const handle = buildDoorHandle(
        side,
        variant === 'lead' ? materials.obsidianPaint : materials.darkAnodized,
        materials,
        trackGeo
      );
      handle.position.set(side * 1.045, 1.09, hz);
      suv.add(handle);
    }
  }

  // --- G. Four Grounded Heavy-Duty Armored SUV Wheels + Wheel Wells + Mudflaps ---
  const wheelStyle = variant === 'lead' ? 'suburban-machined' : 'suburban-blackout';
  const flareMat = variant === 'lead' ? materials.obsidianPaint : materials.darkAnodized;

  for (const wz of [frontZ, rearZ]) {
    for (const side of [-1, 1] as const) {
      const wheel = buildArmoredWheel(wheelR, tireW, wheelStyle, materials, trackGeo, side > 0);
      wheel.position.set(side * wheelX, wheelR, wz);
      suv.add(wheel);

      const well = buildWheelWellAssembly(
        archOpeningR,
        tireW,
        1.042,
        side,
        flareMat,
        materials,
        trackGeo
      );
      well.position.set(0, wheelR, wz);
      suv.add(well);
    }
  }

  return suv;
}

function carLightPools(
  target: THREE.Group,
  frontZ: number,
  rearZ: number,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): void {
  target.add(buildGroundLightPools(frontZ, rearZ, materials, trackGeo));
}

/**
 * Builds 4 ceremonial brass stanchion posts with draped crimson velvet ropes flanking
 * the red carpet walkway between Marine One's helipad and The Beast.
 */
function buildCeremonialStanchions(
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const g = new THREE.Group();
  const baseGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.04, 18));
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.024, 0.86, 14));
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.032, 0.008, 8, 16));
  collarGeo.rotateX(Math.PI / 2);
  const finialGeo = trackGeo(new THREE.SphereGeometry(0.038, 14, 10));

  for (const zOff of [-0.84, 0.84]) {
    const zPos = 0.67 + zOff;
    const xPositions = [10.35, 12.65];

    for (const xPos of xPositions) {
      const postGroup = new THREE.Group();
      postGroup.position.set(xPos, 0.012, zPos);

      const base = new THREE.Mesh(baseGeo, materials.goldTrim);
      base.position.y = 0.02;
      postGroup.add(base);

      const post = new THREE.Mesh(postGeo, materials.goldTrim);
      post.position.y = 0.45;
      postGroup.add(post);

      const collar = new THREE.Mesh(collarGeo, materials.goldTrim);
      collar.position.y = 0.82;
      postGroup.add(collar);

      const finial = new THREE.Mesh(finialGeo, materials.goldTrim);
      finial.position.y = 0.9;
      postGroup.add(finial);

      g.add(postGroup);
    }

    // Draped catenary crimson velvet cord + brushed-gold snap clasps at each brass stanchion
    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xPositions[0], 0.83, zPos),
      new THREE.Vector3((xPositions[0] + xPositions[1]) * 0.5, 0.62, zPos),
      new THREE.Vector3(xPositions[1], 0.83, zPos),
    ]);
    const ropeGeo = trackGeo(new THREE.TubeGeometry(ropeCurve, 20, 0.018, 10, false));
    g.add(new THREE.Mesh(ropeGeo, materials.interiorCarpet));

    const claspGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.022, 0.068, 12));
    for (let ci = 0; ci < 2; ci++) {
      const clasp = new THREE.Mesh(claspGeo, materials.goldTrim);
      clasp.position.set(xPositions[ci] + (ci === 0 ? 0.045 : -0.045), 0.822, zPos);
      clasp.rotation.z = ci === 0 ? 1.25 : -1.25;
      g.add(clasp);
    }
  }

  return g;
}

/**
 * Builds the complete White House South Lawn Presidential Motorcade staging.
 */
export function buildPresidentialMotorcade(
  materials: MarineOneMaterials,
  textures: ProceduralTextureSet
): PresidentialMotorcade {
  const group = new THREE.Group();
  group.name = 'PresidentialMotorcadeStage';

  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];

  const trackGeo: TrackGeo = (g) => {
    disposablesGeo.push(g);
    return g;
  };
  const trackMat: TrackMat = (m) => {
    disposablesMat.push(m);
    return m;
  };

  // --- 1. Ceremonial Brushed-Asphalt South Lawn Driveway + Lane Stripes + Split Limestone Curbs ---
  const roadCenterX = 15.2;
  const roadWidth = 6.2;
  const roadLength = 40.0;
  const roadCenterZ = 4.0; // Spans z = -16.0 to +24.0 for full motorcade + escort bikes!

  const roadGeo = trackGeo(new THREE.PlaneGeometry(roadWidth, roadLength));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltAlbedo,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.025,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(roadCenterX, 0.002, roadCenterZ);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Crisp subtle white painted driveway edge striping (broken cleanly across ceremonial walkway)
  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8dcd4,
      roughness: 0.78,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const rightStripeGeo = trackGeo(new THREE.PlaneGeometry(0.11, roadLength - 1.2));
  rightStripeGeo.rotateX(-Math.PI / 2);
  const rightStripe = new THREE.Mesh(rightStripeGeo, stripeMat);
  rightStripe.position.set(roadCenterX + (roadWidth * 0.5 - 0.34), 0.005, roadCenterZ);
  rightStripe.receiveShadow = true;
  group.add(rightStripe);

  for (const [zStart, zEnd] of [
    [-15.4, -0.95],
    [2.3, 23.4],
  ]) {
    const segLen = zEnd - zStart;
    const segGeo = trackGeo(new THREE.PlaneGeometry(0.11, segLen));
    segGeo.rotateX(-Math.PI / 2);
    const seg = new THREE.Mesh(segGeo, stripeMat);
    seg.position.set(roadCenterX - (roadWidth * 0.5 - 0.34), 0.005, (zStart + zEnd) * 0.5);
    seg.receiveShadow = true;
    group.add(seg);
  }

  // Pale limestone architectural curbs with proper recessed pedestrian cutout for the red carpet
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbabdb6,
      roughness: 0.74,
      metalness: 0.05,
    })
  );
  const rightCurbGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.1, roadLength));
  const rightCurb = new THREE.Mesh(rightCurbGeo, curbMat);
  rightCurb.position.set(roadCenterX + (roadWidth * 0.5 + 0.1), 0.03, roadCenterZ);
  rightCurb.receiveShadow = true;
  rightCurb.castShadow = true;
  group.add(rightCurb);

  for (const [zStart, zEnd] of [
    [-16.0, -0.88],
    [2.22, 24.0],
  ]) {
    const segLen = zEnd - zStart;
    const curbSeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.1, segLen)), curbMat);
    curbSeg.position.set(roadCenterX - (roadWidth * 0.5 + 0.1), 0.03, (zStart + zEnd) * 0.5);
    curbSeg.receiveShadow = true;
    curbSeg.castShadow = true;
    group.add(curbSeg);
  }

  // Flush granite ceremonial connecting walkway + crimson red carpet arriving directly at The Beast's rear door (z = 0.67, x = 13.80)
  const walkwayGeo = trackGeo(new THREE.BoxGeometry(2.65, 0.022, 3.1));
  const walkwayMesh = new THREE.Mesh(walkwayGeo, curbMat);
  walkwayMesh.position.set(11.62, 0.004, 0.67);
  walkwayMesh.receiveShadow = true;
  group.add(walkwayMesh);

  const carpetGeo = trackGeo(new THREE.BoxGeometry(3.96, 0.014, 1.38));
  const carpetMesh = new THREE.Mesh(carpetGeo, materials.interiorCarpet);
  carpetMesh.position.set(11.82, 0.018, 0.67);
  carpetMesh.receiveShadow = true;
  group.add(carpetMesh);

  const pipingGeo = trackGeo(new THREE.BoxGeometry(3.96, 0.016, 0.055));
  for (const zOff of [-0.66, 0.66]) {
    const pipe = new THREE.Mesh(pipingGeo, materials.goldTrim);
    pipe.position.set(11.82, 0.019, 0.67 + zOff);
    group.add(pipe);
  }

  // Brushed-gold ceremonial threshold bars anchoring both ends of the red carpet
  const thresholdBarGeo = trackGeo(new THREE.BoxGeometry(0.065, 0.018, 1.42));
  for (const tx of [9.85, 13.79]) {
    const bar = new THREE.Mesh(thresholdBarGeo, materials.goldTrim);
    bar.position.set(tx, 0.019, 0.67);
    group.add(bar);
  }

  const stanchions = buildCeremonialStanchions(materials, trackGeo);
  stanchions.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  group.add(stanchions);

  // --- 2. Stage Presidential Motorcade in Dignified Formation (Vehicles + 6 Police Escort Motorcycles) ---
  const fenderFlags: THREE.Object3D[] = [];
  const theBeast = buildPresidentialLimousine(materials, textures, trackGeo, trackMat, fenderFlags);
  theBeast.position.set(roadCenterX - 0.35, 0.0, 1.25);
  group.add(theBeast);

  const leadSUV = buildEscortSUV('lead', materials, textures, trackGeo, trackMat);
  leadSUV.position.set(roadCenterX - 0.35, 0.0, 9.25);
  group.add(leadSUV);

  const rearSUV = buildEscortSUV('countermeasures', materials, textures, trackGeo, trackMat);
  rearSUV.position.set(roadCenterX - 0.35, 0.0, -6.75);
  group.add(rearSUV);

  // 6 Harley-Davidson FLHTP Police Escort Motorcycles in authentic Presidential Motorcade formation:
  // 4-bike forward V-wedge spearhead ahead of Lead SUV + 2-bike rear perimeter tail escort behind CAT SUV!
  const bikeFactory = createEscortMotorcycleFactory(materials, textures, trackGeo, trackMat);
  const escortBikeSpecs: Array<{
    name: string;
    x: number;
    z: number;
    steerAngle: number;
  }> = [
    // Forward Spearhead Point Pair (tight leading chevron)
    { name: 'EscortBike_PointPort', x: 13.92, z: 18.6, steerAngle: 0.22 },
    { name: 'EscortBike_PointStbd', x: 15.78, z: 18.6, steerAngle: 0.2 },
    // Forward Wing Echelon Pair (wider flanking wedge ahead of Lead SUV)
    { name: 'EscortBike_WingPort', x: 13.12, z: 15.2, steerAngle: 0.24 },
    { name: 'EscortBike_WingStbd', x: 16.58, z: 15.2, steerAngle: 0.18 },
    // Rear Perimeter Sweeper Pair (guarding rear behind CAT SUV)
    { name: 'EscortBike_RearPort', x: 13.45, z: -12.6, steerAngle: 0.21 },
    { name: 'EscortBike_RearStbd', x: 16.25, z: -12.6, steerAngle: 0.19 },
  ];

  const escortBikes: THREE.Group[] = [];
  for (const spec of escortBikeSpecs) {
    const bike = bikeFactory.spawn({
      name: spec.name,
      steerAngle: spec.steerAngle,
      leanAngle: -0.074,
    });
    bike.position.set(spec.x, 0.0, spec.z);
    group.add(bike);
    escortBikes.push(bike);
  }

  for (const vehicle of [theBeast, leadSUV, rearSUV, ...escortBikes]) {
    vehicle.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        const isShadowOrPool = m.material instanceof THREE.MeshBasicMaterial;
        const isTransparentGlass =
          m.material === materials.headlightGlass ||
          m.material === materials.tailLensGlass ||
          m.material === materials.autoTintedGlass ||
          m.material === materials.windshieldClearGlass;
        m.castShadow = !isShadowOrPool && !isTransparentGlass;
        m.receiveShadow = !isShadowOrPool;
      }
    });
  }

  return {
    group,
    fenderFlags,
    dispose: () => {
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
    },
  };
}
