import * as THREE from 'three';
import type { MarineOneMaterials } from './materials';
import type { ProceduralTextureSet } from './textures';

type TrackGeo = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMat = <T extends THREE.Material>(m: T) => T;

export interface EscortMotorcycleOptions {
  steerAngle?: number;
  leanAngle?: number;
  name?: string;
}

export interface EscortMotorcycleFactory {
  spawn: (options?: EscortMotorcycleOptions) => THREE.Group;
}

/**
 * Builds a high-detail cast-aluminum touring motorcycle wheel with rounded rubber tire profile,
 * 9 split machined alloy spokes, cross-drilled stainless brake discs, hub, and optional belt pulley.
 */
function createMotorcycleWheelParts(
  wheelR: number,
  tireW: number,
  dualRotor: boolean,
  withBeltPulley: boolean,
  trackGeo: TrackGeo
) {
  const rimR = wheelR * 0.66;
  const hw = tireW * 0.5;

  // Rounded touring motorcycle tire profile (crowned center tread for lean angle)
  const tirePts: THREE.Vector2[] = [
    new THREE.Vector2(rimR * 0.96, -hw * 0.8),
    new THREE.Vector2(rimR * 1.08, -hw * 0.95),
    new THREE.Vector2(wheelR * 0.82, -hw * 1.04),
    new THREE.Vector2(wheelR * 0.925, -hw * 0.88),
    new THREE.Vector2(wheelR * 0.978, -hw * 0.54),
    new THREE.Vector2(wheelR, 0),
    new THREE.Vector2(wheelR * 0.978, hw * 0.54),
    new THREE.Vector2(wheelR * 0.925, hw * 0.88),
    new THREE.Vector2(wheelR * 0.82, hw * 1.04),
    new THREE.Vector2(rimR * 1.08, hw * 0.95),
    new THREE.Vector2(rimR * 0.96, hw * 0.8),
  ];
  const tireGeo = trackGeo(new THREE.LatheGeometry(tirePts, 32));
  tireGeo.rotateZ(Math.PI / 2);

  const rimBarrelGeo = trackGeo(new THREE.CylinderGeometry(rimR, rimR, tireW * 0.72, 26));
  rimBarrelGeo.rotateZ(Math.PI / 2);

  const rimLipGeo = trackGeo(new THREE.TorusGeometry(rimR * 0.96, 0.014, 10, 28));
  rimLipGeo.rotateY(Math.PI / 2);

  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.048, tireW * 0.94, 16));
  hubGeo.rotateZ(Math.PI / 2);

  const spokeLen = rimR * 0.86;
  const spokeGeo = trackGeo(new THREE.BoxGeometry(0.022, spokeLen, 0.018));

  const rotorFaceGeo = trackGeo(new THREE.CircleGeometry(rimR * 0.78, 24));
  const rotorRimGeo = trackGeo(new THREE.CylinderGeometry(rimR * 0.78, rimR * 0.78, 0.008, 24));
  rotorRimGeo.rotateZ(Math.PI / 2);

  const pulleyGeo = withBeltPulley
    ? trackGeo(new THREE.CylinderGeometry(rimR * 0.74, rimR * 0.74, 0.028, 24))
    : null;
  if (pulleyGeo) pulleyGeo.rotateZ(Math.PI / 2);

  return {
    hw,
    rimR,
    dualRotor,
    withBeltPulley,
    tireGeo,
    rimBarrelGeo,
    rimLipGeo,
    hubGeo,
    spokeLen,
    spokeGeo,
    rotorFaceGeo,
    rotorRimGeo,
    pulleyGeo,
  };
}

function instantiateMotorcycleWheel(
  parts: ReturnType<typeof createMotorcycleWheelParts>,
  materials: MarineOneMaterials
): THREE.Group {
  const wheel = new THREE.Group();

  wheel.add(new THREE.Mesh(parts.tireGeo, materials.armoredTireMat));
  wheel.add(new THREE.Mesh(parts.rimBarrelGeo, materials.tacticalRimMat));
  wheel.add(new THREE.Mesh(parts.hubGeo, materials.chrome));

  for (const side of [-1, 1] as const) {
    const lip = new THREE.Mesh(parts.rimLipGeo, materials.alloyRim);
    lip.position.x = side * (parts.hw * 0.7);
    wheel.add(lip);
  }

  // 9 cast-aluminum touring spokes
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const spoke = new THREE.Mesh(parts.spokeGeo, materials.alloyRim);
    spoke.position.set(0, Math.cos(a) * (parts.spokeLen * 0.5), Math.sin(a) * (parts.spokeLen * 0.5));
    spoke.rotation.x = -a;
    wheel.add(spoke);
  }

  // Cross-drilled stainless brake discs
  const rotorSides: Array<1 | -1> = parts.dualRotor ? [-1, 1] : [-1];
  for (const side of rotorSides) {
    const xPos = side * (parts.hw * 0.56);
    const body = new THREE.Mesh(parts.rotorRimGeo, materials.brushedTitanium);
    body.position.x = xPos;
    wheel.add(body);

    const outerFace = new THREE.Mesh(parts.rotorFaceGeo, materials.brakeRotorMat);
    outerFace.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    outerFace.position.x = xPos + side * 0.005;
    wheel.add(outerFace);
  }

  // Rear toothed Kevlar belt-drive pulley on left (+X) side
  if (parts.pulleyGeo) {
    const pulley = new THREE.Mesh(parts.pulleyGeo, materials.darkAnodized);
    pulley.position.x = parts.hw * 0.72;
    wheel.add(pulley);
  }

  return wheel;
}

/**
 * Creates a reusable factory for museum-grade Harley-Davidson FLHTP Electra Glide Police
 * Presidential Motorcade Escort Motorcycles (all geometries shared across spawned units).
 */
export function createEscortMotorcycleFactory(
  materials: MarineOneMaterials,
  textures: ProceduralTextureSet,
  trackGeo: TrackGeo,
  trackMat: TrackMat
): EscortMotorcycleFactory {
  // Primary dimensions (exact FLHTP Electra Glide Police ratios, meters)
  const wheelR = 0.335;
  const frontAxleZ = 0.815;
  const rearAxleZ = -0.785;
  const steerHeadY = 0.9;
  const steerHeadZ = 0.5;
  const rake = 0.45; // 25.8 deg touring rake

  // --- Shared Wheel Geometries ---
  const frontWheelParts = createMotorcycleWheelParts(wheelR, 0.142, true, false, trackGeo);
  const rearWheelParts = createMotorcycleWheelParts(wheelR, 0.185, false, true, trackGeo);

  // --- Shared Tubular Cradle Frame & Swingarm Geometries ---
  const makeTube = (pts: [number, number, number][], r: number, segs = 18) =>
    trackGeo(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))),
        segs,
        r,
        8,
        false
      )
    );

  const frameBackboneGeo = makeTube(
    [
      [0, 0.9, 0.49],
      [0, 0.8, 0.2],
      [0, 0.65, -0.18],
      [0, 0.58, -0.45],
    ],
    0.026,
    14
  );

  const frameLeftCradleGeo = makeTube(
    [
      [0.03, 0.87, 0.47],
      [0.11, 0.56, 0.42],
      [0.13, 0.22, 0.3],
      [0.13, 0.21, -0.28],
      [0.14, 0.36, -0.38],
      [0.13, 0.63, -0.45],
      [0.14, 0.68, -0.92],
    ],
    0.019,
    24
  );
  const frameRightCradleGeo = makeTube(
    [
      [-0.03, 0.87, 0.47],
      [-0.11, 0.56, 0.42],
      [-0.13, 0.22, 0.3],
      [-0.13, 0.21, -0.28],
      [-0.14, 0.36, -0.38],
      [-0.13, 0.63, -0.45],
      [-0.14, 0.68, -0.92],
    ],
    0.019,
    24
  );

  // Heavy-duty chrome Engine Guard (Crash Bar) hoop + Rear Saddlebag Guard Rails
  const engineGuardGeo = makeTube(
    [
      [0.13, 0.23, 0.34],
      [0.36, 0.26, 0.39],
      [0.39, 0.5, 0.43],
      [0.24, 0.66, 0.46],
      [0.0, 0.68, 0.47],
      [-0.24, 0.66, 0.46],
      [-0.39, 0.5, 0.43],
      [-0.36, 0.26, 0.39],
      [-0.13, 0.23, 0.34],
    ],
    0.017,
    28
  );

  const bagGuardLeftGeo = makeTube(
    [
      [0.16, 0.33, -0.42],
      [0.37, 0.34, -0.44],
      [0.38, 0.54, -0.46],
      [0.38, 0.53, -1.04],
      [0.24, 0.38, -1.06],
    ],
    0.013,
    20
  );
  const bagGuardRightGeo = makeTube(
    [
      [-0.16, 0.33, -0.42],
      [-0.37, 0.34, -0.44],
      [-0.38, 0.54, -0.46],
      [-0.38, 0.53, -1.04],
      [-0.24, 0.38, -1.06],
    ],
    0.013,
    20
  );

  // Rear swingarm arms
  const swingarmLeftGeo = makeTube(
    [
      [0.13, 0.35, -0.36],
      [0.145, 0.34, -0.58],
      [0.135, wheelR, rearAxleZ],
    ],
    0.022,
    10
  );
  const swingarmRightGeo = makeTube(
    [
      [-0.13, 0.35, -0.36],
      [-0.145, 0.34, -0.58],
      [-0.135, wheelR, rearAxleZ],
    ],
    0.022,
    10
  );

  // True Dual Swept Chrome Exhaust Headers + Twin Long Megaphone Mufflers
  const exhaustHeaderRightGeo = makeTube(
    [
      [-0.08, 0.52, 0.14],
      [-0.22, 0.44, 0.2],
      [-0.24, 0.26, 0.1],
      [-0.23, 0.24, -0.34],
    ],
    0.024,
    20
  );
  const exhaustHeaderLeftGeo = makeTube(
    [
      [-0.06, 0.52, -0.05],
      [0.15, 0.36, -0.18],
      [0.23, 0.25, -0.3],
      [0.23, 0.24, -0.38],
    ],
    0.024,
    20
  );
  const mufflerGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.036, 0.72, 16));
  mufflerGeo.rotateX(Math.PI / 2);
  const mufflerTipDarkGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 14));
  mufflerTipDarkGeo.rotateX(Math.PI / 2);

  // --- Shared V-Twin Engine Geometries ---
  const crankcaseGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.24, 18));
  crankcaseGeo.rotateZ(Math.PI / 2);
  const primaryCoverGeo = trackGeo(new THREE.CapsuleGeometry(0.082, 0.28, 8, 14));
  primaryCoverGeo.rotateX(Math.PI / 2);
  primaryCoverGeo.scale(0.55, 1.0, 1.0);
  const transmissionGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.2));
  const cylCoreGeo = trackGeo(new THREE.CylinderGeometry(0.064, 0.06, 0.2, 14));
  const coolingFinGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.006, 16));
  const rockerBoxGeo = trackGeo(new THREE.BoxGeometry(0.145, 0.052, 0.14));
  const pushrodGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 8));
  const airCleanerGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.085, 0.075, 20));
  airCleanerGeo.rotateZ(Math.PI / 2);
  airCleanerGeo.scale(1, 0.85, 1.18);

  // --- Shared Sculpted Teardrop Fuel Tank ---
  const tankShape = new THREE.Shape();
  tankShape.moveTo(-0.29, 0.0);
  tankShape.quadraticCurveTo(-0.18, 0.16, 0.04, 0.195);
  tankShape.quadraticCurveTo(0.24, 0.21, 0.3, 0.08);
  tankShape.quadraticCurveTo(0.31, -0.02, 0.22, -0.055);
  tankShape.lineTo(-0.24, -0.045);
  tankShape.quadraticCurveTo(-0.3, -0.035, -0.29, 0.0);

  const tankGeo = trackGeo(
    new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.26,
      steps: 8,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.035,
      bevelSegments: 5,
      curveSegments: 18,
    })
  );
  tankGeo.translate(0, 0, -0.13);
  tankGeo.rotateY(-Math.PI / 2);
  // Taper the rear of the teardrop fuel tank cleanly toward the solo saddle!
  {
    const pos = tankGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const tRear = THREE.MathUtils.clamp((0.15 - z) / 0.48, 0, 1);
      const widthScale = 1.0 - tRear * 0.44;
      pos.setXYZ(i, x * widthScale, y, z);
    }
    pos.needsUpdate = true;
    tankGeo.computeVertexNormals();
  }

  // --- Shared Police Solo Air-Ride Saddle ---
  const saddleShape = new THREE.Shape();
  saddleShape.moveTo(-0.24, 0.02);
  saddleShape.quadraticCurveTo(-0.26, 0.11, -0.16, 0.125);
  saddleShape.quadraticCurveTo(-0.02, 0.06, 0.12, 0.065);
  saddleShape.quadraticCurveTo(0.24, 0.07, 0.24, 0.015);
  saddleShape.lineTo(0.2, -0.02);
  saddleShape.lineTo(-0.2, -0.015);
  saddleShape.closePath();

  const saddleGeo = trackGeo(
    new THREE.ExtrudeGeometry(saddleShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.024,
      bevelSegments: 4,
      curveSegments: 16,
    })
  );
  saddleGeo.translate(0, 0, -0.12);
  saddleGeo.rotateY(-Math.PI / 2);
  // Narrow nose of solo saddle so it tucks gracefully behind the fuel tank
  {
    const pos = saddleGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const tFront = THREE.MathUtils.clamp((z + 0.04) / 0.3, 0, 1);
      pos.setXYZ(i, x * (1.0 - tFront * 0.42), y, z);
    }
    pos.needsUpdate = true;
    saddleGeo.computeVertexNormals();
  }

  // --- Shared Hard Police Saddlebags & Rear Radio Equipment Trunk Box ---
  const bagShape = new THREE.Shape();
  bagShape.moveTo(-0.28, -0.14);
  bagShape.lineTo(0.24, -0.12);
  bagShape.quadraticCurveTo(0.29, -0.04, 0.27, 0.12);
  bagShape.lineTo(-0.26, 0.14);
  bagShape.quadraticCurveTo(-0.31, 0.04, -0.28, -0.14);
  const bagBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(bagShape, {
      depth: 0.145,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 3,
      curveSegments: 12,
    })
  );
  bagBodyGeo.translate(0, 0, -0.0725);
  bagBodyGeo.rotateY(-Math.PI / 2);

  const bagLidGeo = trackGeo(new THREE.BoxGeometry(0.195, 0.052, 0.56));
  const radioBoxGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.24, 0.38));
  const radioLidGeo = trackGeo(new THREE.BoxGeometry(0.4, 0.048, 0.4));

  // --- Shared Curved Front & Rear Touring Fenders ---
  const frontFenderGeo = trackGeo(
    new THREE.CylinderGeometry(wheelR + 0.032, wheelR + 0.032, 0.175, 24, 1, true, -0.35, Math.PI * 0.78)
  );
  frontFenderGeo.rotateZ(Math.PI / 2);

  const rearFenderGeo = trackGeo(
    new THREE.CylinderGeometry(wheelR + 0.042, wheelR + 0.042, 0.22, 24, 1, true, -Math.PI * 0.72, Math.PI * 0.76)
  );
  rearFenderGeo.rotateZ(Math.PI / 2);

  // --- Shared Iconic "Batwing" Police Fairing + Curved Windscreen ---
  const batwingShape = new THREE.Shape();
  batwingShape.moveTo(0, -0.22);
  batwingShape.quadraticCurveTo(0.24, -0.21, 0.39, -0.11);
  batwingShape.quadraticCurveTo(0.46, -0.02, 0.45, 0.09);
  batwingShape.quadraticCurveTo(0.38, 0.17, 0.22, 0.185);
  batwingShape.quadraticCurveTo(0, 0.22, -0.22, 0.185);
  batwingShape.quadraticCurveTo(-0.38, 0.17, -0.45, 0.09);
  batwingShape.quadraticCurveTo(-0.46, -0.02, -0.39, -0.11);
  batwingShape.quadraticCurveTo(-0.24, -0.21, 0, -0.22);

  const batwingGeo = trackGeo(
    new THREE.ExtrudeGeometry(batwingShape, {
      depth: 0.12,
      steps: 4,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.026,
      bevelSegments: 4,
      curveSegments: 20,
    })
  );
  batwingGeo.translate(0, 0, -0.06);
  // Sweep outer batwing flanks gracefully rearward so it wraps around the hands & mirrors!
  {
    const pos = batwingGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = Math.min(1, Math.abs(x) / 0.47);
      const sweepZ = -0.17 * nx * nx + 0.03 * (1 - nx * nx);
      const rakeBack = -y * 0.22;
      pos.setXYZ(i, x, y, z + sweepZ + rakeBack);
    }
    pos.needsUpdate = true;
    batwingGeo.computeVertexNormals();
  }

  // Curved polycarbonate touring windscreen rising seamlessly from batwing top edge
  const windscreenGeo = trackGeo(
    new THREE.CylinderGeometry(0.42, 0.46, 0.34, 24, 1, true, -Math.PI * 0.27, Math.PI * 0.54)
  );

  // Swept Chrome Touring Handlebars (tube curve)
  const handlebarGeo = makeTube(
    [
      [0.44, 0.09, -0.22],
      [0.34, 0.12, -0.12],
      [0.16, 0.12, -0.04],
      [0.09, 0.06, -0.01],
      [-0.09, 0.06, -0.01],
      [-0.16, 0.12, -0.04],
      [-0.34, 0.12, -0.12],
      [-0.44, 0.09, -0.22],
    ],
    0.014,
    24
  );

  // Fork, Shock, Lighting, Mirror, Stand & Detail Geometries
  const forkLowerGeo = trackGeo(new THREE.CylinderGeometry(0.029, 0.027, 0.35, 14));
  const forkUpperGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.032, 0.36, 14));
  const tripleTreeGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.032, 0.088));
  const caliperGeo = trackGeo(new THREE.BoxGeometry(0.046, 0.085, 0.056));
  const shockShaftGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 10));
  const shockSpringGeo = trackGeo(new THREE.CylinderGeometry(0.027, 0.027, 0.21, 14));
  const headlampHousingGeo = trackGeo(new THREE.CylinderGeometry(0.096, 0.072, 0.09, 20));
  headlampHousingGeo.rotateX(Math.PI / 2);
  const headlampBezelGeo = trackGeo(new THREE.TorusGeometry(0.094, 0.011, 10, 24));
  const headlampLensGeo = trackGeo(new THREE.CircleGeometry(0.088, 20));
  const pursuitPodGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.042, 0.072, 16));
  pursuitPodGeo.rotateX(Math.PI / 2);
  const pursuitLensGeo = trackGeo(new THREE.CircleGeometry(0.048, 16));
  const pursuitBezelGeo = trackGeo(new THREE.TorusGeometry(0.05, 0.007, 8, 18));
  const floorboardGeo = trackGeo(new THREE.BoxGeometry(0.115, 0.022, 0.32));
  const gripGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 12));
  gripGeo.rotateZ(Math.PI / 2);
  const mirrorStalkGeo = trackGeo(new THREE.CylinderGeometry(0.0055, 0.0065, 0.14, 8));
  const mirrorHeadGeo = trackGeo(new THREE.BoxGeometry(0.115, 0.068, 0.024));
  const crashStrobeGeo = trackGeo(new THREE.BoxGeometry(0.082, 0.036, 0.028));
  const rearStrobeGeo = trackGeo(new THREE.BoxGeometry(0.115, 0.044, 0.024));
  const poleMastGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.012, 0.72, 10));
  const poleBeaconGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.03, 0.075, 14));
  const whipAntGeo = trackGeo(new THREE.CylinderGeometry(0.0028, 0.005, 0.68, 6));
  const sideBadgeGeo = trackGeo(new THREE.PlaneGeometry(0.36, 0.112));
  const tankBadgeGeo = trackGeo(new THREE.PlaneGeometry(0.24, 0.075));
  const speedoDashGeo = trackGeo(new THREE.PlaneGeometry(0.46, 0.2));
  const plateGeo = trackGeo(new THREE.PlaneGeometry(0.17, 0.106));
  const bikeShadowGeo = trackGeo(new THREE.PlaneGeometry(1.15, 2.75));
  bikeShadowGeo.rotateX(-Math.PI / 2);
  const bikeHeadPoolGeo = trackGeo(new THREE.PlaneGeometry(1.25, 1.85));
  bikeHeadPoolGeo.rotateX(-Math.PI / 2);
  const bikeTailPoolGeo = trackGeo(new THREE.PlaneGeometry(0.95, 1.1));
  bikeTailPoolGeo.rotateX(-Math.PI / 2);

  const bikeShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  // Deployed chrome jiffy-stand (kickstand) leg + flat footpad
  const kickstandLegGeo = makeTube(
    [
      [0.14, 0.21, -0.04],
      [0.24, 0.12, 0.01],
      [0.33, 0.034, 0.045],
    ],
    0.011,
    10
  );
  const kickstandFootGeo = trackGeo(new THREE.BoxGeometry(0.065, 0.012, 0.095));

  const spawn = (options: EscortMotorcycleOptions = {}): THREE.Group => {
    const steerAngle = options.steerAngle ?? 0.2;
    const leanAngle = options.leanAngle ?? -0.074;

    const root = new THREE.Group();
    root.name = options.name ?? 'PoliceEscortMotorcycle';

    // Grounded radial contact shadow + subtle headlight/taillight pools directly on asphalt (un-tilted)
    const shadow = new THREE.Mesh(bikeShadowGeo, bikeShadowMat);
    shadow.position.set(0.06, 0.008, 0.0);
    root.add(shadow);

    const hPool = new THREE.Mesh(bikeHeadPoolGeo, materials.headlightPoolMat);
    hPool.position.set(Math.sin(steerAngle) * 0.45, 0.013, 1.95);
    hPool.rotation.y = steerAngle;
    root.add(hPool);

    const tPool = new THREE.Mesh(bikeTailPoolGeo, materials.taillightPoolMat);
    tPool.position.set(0, 0.013, -1.62);
    root.add(tPool);

    // Main bike chassis leaning gently left (+X) onto its deployed chrome jiffy-stand
    const bike = new THREE.Group();
    bike.position.y = 0.006;
    bike.rotation.z = leanAngle;
    root.add(bike);

    // =========================================================================
    // 1. TUBULAR DOUBLE-CRADLE FRAME, SWINGARM, SHOCKS, CRASH BARS & KICKSTAND
    // =========================================================================
    bike.add(new THREE.Mesh(frameBackboneGeo, materials.darkAnodized));
    bike.add(new THREE.Mesh(frameLeftCradleGeo, materials.darkAnodized));
    bike.add(new THREE.Mesh(frameRightCradleGeo, materials.darkAnodized));
    bike.add(new THREE.Mesh(swingarmLeftGeo, materials.darkAnodized));
    bike.add(new THREE.Mesh(swingarmRightGeo, materials.darkAnodized));

    // Steering neck head tube
    const headTube = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 14)),
      materials.darkAnodized
    );
    headTube.position.set(0, steerHeadY - 0.02, steerHeadZ - 0.01);
    headTube.rotation.x = -rake;
    bike.add(headTube);

    // Chrome engine guard hoop + twin side-mounted red/blue LED emergency strobes + highway pegs
    bike.add(new THREE.Mesh(engineGuardGeo, materials.chrome));
    for (const side of [-1, 1] as const) {
      const podHousing = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.092, 0.044, 0.036)),
        materials.darkAnodized
      );
      podHousing.position.set(side * 0.365, 0.515, 0.43);
      podHousing.rotation.y = side * -0.18;
      bike.add(podHousing);

      const podLed = new THREE.Mesh(
        crashStrobeGeo,
        side > 0 ? materials.strobeBlue : materials.strobeRed
      );
      podLed.position.set(side * 0.365, 0.515, 0.448);
      podLed.rotation.y = side * -0.18;
      bike.add(podLed);

      // Rider touring floorboards + rubber traction pad
      const board = new THREE.Mesh(floorboardGeo, materials.chrome);
      board.position.set(side * 0.25, 0.245, 0.06);
      bike.add(board);

      const boardPad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.098, 0.01, 0.285)),
        materials.rubberTire
      );
      boardPad.position.set(side * 0.25, 0.26, 0.06);
      bike.add(boardPad);
    }

    // Rear chrome saddlebag guard rails
    bike.add(new THREE.Mesh(bagGuardLeftGeo, materials.chrome));
    bike.add(new THREE.Mesh(bagGuardRightGeo, materials.chrome));

    // Twin angled chrome coil-over rear air shocks
    for (const side of [-1, 1] as const) {
      const shock = new THREE.Group();
      shock.position.set(side * 0.145, 0.49, -0.68);
      shock.rotation.x = 0.46;
      shock.add(new THREE.Mesh(shockShaftGeo, materials.darkAnodized));
      const spring = new THREE.Mesh(shockSpringGeo, materials.chrome);
      spring.position.y = 0.02;
      shock.add(spring);
      bike.add(shock);
    }

    // Deployed chrome jiffy-stand (kickstand) resting flush on asphalt
    bike.add(new THREE.Mesh(kickstandLegGeo, materials.chrome));
    const standFoot = new THREE.Mesh(kickstandFootGeo, materials.chrome);
    standFoot.position.set(0.34, 0.026, 0.048);
    standFoot.rotation.z = -leanAngle; // counter-tilt so pad sits flat on asphalt!
    bike.add(standFoot);

    // =========================================================================
    // 2. AIR-COOLED 45° V-TWIN ENGINE, FINNED CYLINDERS & DUAL CHROME EXHAUST
    // =========================================================================
    const crank = new THREE.Mesh(crankcaseGeo, materials.brushedTitanium);
    crank.position.set(0, 0.34, 0.03);
    bike.add(crank);

    const primary = new THREE.Mesh(primaryCoverGeo, materials.chrome);
    primary.position.set(0.145, 0.33, -0.05);
    bike.add(primary);

    const trans = new THREE.Mesh(transmissionGeo, materials.darkAnodized);
    trans.position.set(0, 0.34, -0.18);
    bike.add(trans);

    // Front & rear 45° V-Twin finned cylinders + chrome rocker boxes + dual pushrod tubes
    for (const [zOff, tiltX] of [
      [0.095, 0.39],
      [-0.035, -0.39],
    ] as const) {
      const cylGroup = new THREE.Group();
      cylGroup.position.set(0, 0.49, zOff);
      cylGroup.rotation.x = tiltX;

      cylGroup.add(new THREE.Mesh(cylCoreGeo, materials.darkAnodized));
      for (let f = 0; f < 9; f++) {
        const fin = new THREE.Mesh(coolingFinGeo, materials.brushedTitanium);
        fin.position.y = -0.088 + f * 0.021;
        cylGroup.add(fin);
      }
      const rocker = new THREE.Mesh(rockerBoxGeo, materials.chrome);
      rocker.position.y = 0.125;
      cylGroup.add(rocker);

      // Twin chrome pushrod tubes on right (-X) cylinder flank
      for (const pz of [-0.024, 0.024]) {
        const rod = new THREE.Mesh(pushrodGeo, materials.chrome);
        rod.position.set(-0.082, 0.0, pz);
        cylGroup.add(rod);
      }
      bike.add(cylGroup);
    }

    // Chrome teardrop air-cleaner intake cover on right (-X) side
    const airCleaner = new THREE.Mesh(airCleanerGeo, materials.chrome);
    airCleaner.position.set(-0.145, 0.52, 0.03);
    bike.add(airCleaner);

    // True dual chrome headers + twin long megaphone mufflers under both saddlebags
    bike.add(new THREE.Mesh(exhaustHeaderRightGeo, materials.chrome));
    bike.add(new THREE.Mesh(exhaustHeaderLeftGeo, materials.chrome));
    for (const side of [-1, 1] as const) {
      const muf = new THREE.Mesh(mufflerGeo, materials.chrome);
      muf.position.set(side * 0.23, 0.24, -0.74);
      bike.add(muf);

      const mufTip = new THREE.Mesh(mufflerTipDarkGeo, materials.intakeDark);
      mufTip.position.set(side * 0.23, 0.24, -1.102);
      bike.add(mufTip);
    }

    // =========================================================================
    // 3. TWO-TONE TEARDROP FUEL TANK, SOLO POLICE SADDLE & SIDE COVERS
    // =========================================================================
    const tank = new THREE.Mesh(tankGeo, materials.policeWhitePaint);
    tank.position.set(0, 0.785, 0.16);
    bike.add(tank);

    // Gloss chrome center tank console strip + flush chrome fuel cap
    const tankConsole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.028, 0.48)),
      materials.chrome
    );
    tankConsole.position.set(0, 0.99, 0.16);
    tankConsole.rotation.x = 0.18;
    bike.add(tankConsole);

    const fuelCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.034, 0.036, 0.018, 16)),
      materials.chrome
    );
    fuelCap.position.set(0, 1.005, 0.24);
    bike.add(fuelCap);

    // Gold/Navy Police Escort flank badges on both sides of fuel tank
    for (const side of [-1, 1] as const) {
      const tBadge = new THREE.Mesh(tankBadgeGeo, materials.bikeBadgeMat);
      tBadge.position.set(side * 0.205, 0.855, 0.2);
      tBadge.rotation.y = side > 0 ? Math.PI / 2 - 0.1 : -Math.PI / 2 + 0.1;
      bike.add(tBadge);
    }

    // Sculpted quilted black leather Police Solo Air-Ride Saddle + chrome rear grab rail
    const saddle = new THREE.Mesh(saddleGeo, materials.tacticalLeatherMat);
    saddle.position.set(0, 0.72, -0.34);
    bike.add(saddle);

    const seatRail = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.155, 0.01, 8, 18, Math.PI)),
      materials.chrome
    );
    seatRail.rotation.x = Math.PI / 2;
    seatRail.rotation.z = Math.PI;
    seatRail.position.set(0, 0.81, -0.44);
    bike.add(seatRail);

    // Gloss black triangular battery/electrical side covers below saddle
    const sideCoverGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.22, 0.26));
    for (const side of [-1, 1] as const) {
      const cover = new THREE.Mesh(sideCoverGeo, materials.obsidianPaint);
      cover.position.set(side * 0.155, 0.54, -0.26);
      bike.add(cover);
    }

    // =========================================================================
    // 4. REAR WHEEL, FENDER, HARD SADDLEBAGS, RADIO TRUNK & PURSUIT POLE
    // =========================================================================
    const rearWheel = instantiateMotorcycleWheel(rearWheelParts, materials);
    rearWheel.position.set(0, wheelR, rearAxleZ);
    bike.add(rearWheel);

    const rearCaliper = new THREE.Mesh(caliperGeo, materials.darkAnodized);
    rearCaliper.position.set(-0.11, wheelR + 0.16, rearAxleZ + 0.08);
    bike.add(rearCaliper);

    const rearFender = new THREE.Mesh(rearFenderGeo, materials.obsidianPaint);
    rearFender.position.set(0, wheelR, rearAxleZ);
    bike.add(rearFender);

    // Rear crimson LED taillight + chrome license plate bracket + "U.S. POLICE M-01" plate
    const tailHousing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.135, 0.092, 0.065)),
      materials.chrome
    );
    tailHousing.position.set(0, 0.61, -1.14);
    tailHousing.rotation.x = 0.35;
    bike.add(tailHousing);

    const tailLens = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.118, 0.074, 0.02)),
      materials.taillightLED
    );
    tailLens.position.set(0, 0.61, -1.174);
    tailLens.rotation.x = 0.35;
    bike.add(tailLens);

    const plateBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.184, 0.12, 0.014)),
      materials.chrome
    );
    plateBack.position.set(0, 0.45, -1.16);
    plateBack.rotation.x = 0.22;
    bike.add(plateBack);

    const plateMesh = new THREE.Mesh(plateGeo, materials.bikePlateMat);
    plateMesh.position.set(0, 0.45, -1.169);
    plateMesh.rotation.y = Math.PI;
    plateMesh.rotation.x = -0.22;
    bike.add(plateMesh);

    // Twin Hard Police Saddlebags (black lower tubs + crisp gloss white lids + POLICE badges)
    for (const side of [-1, 1] as const) {
      const bag = new THREE.Group();
      bag.position.set(side * 0.265, 0.515, -0.76);

      bag.add(new THREE.Mesh(bagBodyGeo, materials.obsidianPaint));

      const lid = new THREE.Mesh(bagLidGeo, materials.policeWhitePaint);
      lid.position.set(0, 0.15, -0.01);
      bag.add(lid);

      // Chrome quick-release puck latch on outer lid
      const latch = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.018, 0.028, 0.095)),
        materials.chrome
      );
      latch.position.set(side * 0.096, 0.145, 0.02);
      bag.add(latch);

      // Authoritative "POLICE / PRESIDENTIAL ESCORT" side emblem on outer flank
      const badge = new THREE.Mesh(sideBadgeGeo, materials.bikeBadgeMat);
      badge.position.set(side * 0.098, 0.01, -0.01);
      badge.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      bag.add(badge);

      // Rear-facing red/blue LED saddlebag corner flashers
      const bagRearLed = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.085, 0.032, 0.016)),
        side > 0 ? materials.strobeBlue : materials.strobeRed
      );
      bagRearLed.position.set(0, 0.105, -0.295);
      bag.add(bagRearLed);

      bike.add(bag);
    }

    // Rear Police Electronic Siren / Radio Trunk Box mounted on chrome luggage rack
    const radioTrunk = new THREE.Group();
    radioTrunk.position.set(0, 0.85, -0.84);
    radioTrunk.add(new THREE.Mesh(radioBoxGeo, materials.policeWhitePaint));

    const rLid = new THREE.Mesh(radioLidGeo, materials.obsidianPaint);
    rLid.position.y = 0.135;
    radioTrunk.add(rLid);

    // Rear-facing twin high-intensity Blue/Red emergency LED pursuit flashers on radio box
    for (const side of [-1, 1] as const) {
      const rPod = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.13, 0.056, 0.032)),
        materials.darkAnodized
      );
      rPod.position.set(side * 0.1, 0.03, -0.195);
      radioTrunk.add(rPod);

      const rLed = new THREE.Mesh(
        rearStrobeGeo,
        side > 0 ? materials.strobeBlue : materials.strobeRed
      );
      rLed.position.set(side * 0.1, 0.03, -0.212);
      radioTrunk.add(rLed);
    }

    // Iconic Telescoping Chrome Police Pursuit Strobe Pole on left-rear (+X) corner of radio box
    const poleMast = new THREE.Mesh(poleMastGeo, materials.chrome);
    poleMast.position.set(0.17, 0.45, -0.14);
    radioTrunk.add(poleMast);

    const poleBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.034, 0.038, 0.03, 14)),
      materials.chrome
    );
    poleBase.position.set(0.17, 0.81, -0.14);
    radioTrunk.add(poleBase);

    const poleBeacon = new THREE.Mesh(poleBeaconGeo, materials.strobeBlue);
    poleBeacon.position.set(0.17, 0.858, -0.14);
    radioTrunk.add(poleBeacon);

    const poleCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.026, 0.03, 0.016, 14)),
      materials.chrome
    );
    poleCap.position.set(0.17, 0.902, -0.14);
    radioTrunk.add(poleCap);

    // Twin flexible VHF/UHF whip radio antennas flanking rear trunk
    for (const side of [-1, 1] as const) {
      const ant = new THREE.Mesh(whipAntGeo, materials.darkAnodized);
      ant.position.set(side * 0.185, 0.42, -0.02);
      ant.rotation.x = -0.12;
      ant.rotation.z = side * -0.05;
      radioTrunk.add(ant);
    }
    bike.add(radioTrunk);

    // =========================================================================
    // 5. STEERABLE FRONT END (FORKS, WHEEL, FENDER, BATWING FAIRING, BARS)
    // =========================================================================
    const steerPivot = new THREE.Group();
    steerPivot.position.set(0, steerHeadY, steerHeadZ);
    steerPivot.rotation.x = -rake;
    bike.add(steerPivot);

    const steerTurn = new THREE.Group();
    steerTurn.rotation.y = steerAngle;
    steerPivot.add(steerTurn);

    // Twin telescopic heavy chrome forks + upper shrouds + triple-tree clamps (aligned with rake)
    const forkOffsetZ = 0.038;
    for (const side of [-1, 1] as const) {
      const fx = side * 0.118;
      const upperTube = new THREE.Mesh(forkUpperGeo, materials.chrome);
      upperTube.position.set(fx, -0.16, forkOffsetZ);
      steerTurn.add(upperTube);

      const lowerSlider = new THREE.Mesh(forkLowerGeo, materials.brushedTitanium);
      lowerSlider.position.set(fx, -0.49, forkOffsetZ);
      steerTurn.add(lowerSlider);

      // Fork-mounted front Brembo brake calipers gripping dual cross-drilled discs
      const cal = new THREE.Mesh(caliperGeo, materials.darkAnodized);
      cal.position.set(side * 0.088, -0.57, forkOffsetZ - 0.095);
      steerTurn.add(cal);
    }

    const upperTree = new THREE.Mesh(tripleTreeGeo, materials.chrome);
    upperTree.position.set(0, 0.02, forkOffsetZ * 0.5);
    steerTurn.add(upperTree);

    const lowerTree = new THREE.Mesh(tripleTreeGeo, materials.darkAnodized);
    lowerTree.position.set(0, -0.18, forkOffsetZ * 0.5);
    steerTurn.add(lowerTree);

    // Counter-rotated level front assembly (pivots cleanly with steerTurn around true rake stem!)
    const levelFront = new THREE.Group();
    levelFront.rotation.x = rake;
    steerTurn.add(levelFront);

    const localFrontAxleY = wheelR - steerHeadY; // -0.565
    const localFrontAxleZ = frontAxleZ - steerHeadZ; // +0.315

    // Front touring wheel + chrome axle nut
    const frontWheel = instantiateMotorcycleWheel(frontWheelParts, materials);
    frontWheel.position.set(0, localFrontAxleY, localFrontAxleZ);
    levelFront.add(frontWheel);

    // Valanced two-tone touring front fender hugging front tire
    const frontFender = new THREE.Mesh(frontFenderGeo, materials.policeWhitePaint);
    frontFender.position.set(0, localFrontAxleY, localFrontAxleZ);
    levelFront.add(frontFender);

    // Subtle chrome front fender tip accent
    const fenderTip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.024, 0.06)),
      materials.chrome
    );
    fenderTip.position.set(0, localFrontAxleY + 0.34, localFrontAxleZ + 0.14);
    fenderTip.rotation.x = 0.42;
    levelFront.add(fenderTip);

    // Iconic Police "Batwing" Outer Fairing (gloss police white) + Black Inner Fairing Dash
    const batwingGroup = new THREE.Group();
    batwingGroup.position.set(0, 0.105, 0.155);
    levelFront.add(batwingGroup);

    const outerFairing = new THREE.Mesh(batwingGeo, materials.policeWhitePaint);
    batwingGroup.add(outerFairing);

    // Matte black inner fairing shroud + illuminated Harley Police 4-dial speedometer dash
    const innerFairing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 0.28, 0.085)),
      materials.darkAnodized
    );
    innerFairing.position.set(0, -0.01, -0.07);
    batwingGroup.add(innerFairing);

    const speedoFace = new THREE.Mesh(speedoDashGeo, materials.bikeSpeedoMat);
    speedoFace.position.set(0, 0.005, -0.116);
    speedoFace.rotation.y = Math.PI;
    speedoFace.rotation.x = 0.28;
    batwingGroup.add(speedoFace);

    // Curved crystal-clear polycarbonate windscreen rising from top batwing lip + chrome trim bar
    const windscreen = new THREE.Mesh(windscreenGeo, materials.windshieldClearGlass);
    windscreen.position.set(0, 0.33, -0.34);
    windscreen.rotation.x = -0.34;
    batwingGroup.add(windscreen);

    const screenTrim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.455, 0.458, 0.024, 20, 1, true, -Math.PI * 0.25, Math.PI * 0.5)),
      materials.chrome
    );
    screenTrim.position.set(0, 0.19, -0.39);
    screenTrim.rotation.x = -0.34;
    batwingGroup.add(screenTrim);

    // Central 7-inch Chrome-Bezeled LED Daymaker Headlamp
    const headlamp = new THREE.Group();
    headlamp.position.set(0, -0.03, 0.125);
    headlamp.add(new THREE.Mesh(headlampHousingGeo, materials.chrome));
    const hBezel = new THREE.Mesh(headlampBezelGeo, materials.chrome);
    hBezel.position.z = 0.045;
    headlamp.add(hBezel);
    const hLed = new THREE.Mesh(headlampLensGeo, materials.headlightLED);
    hLed.position.z = 0.038;
    headlamp.add(hLed);
    const hGlass = new THREE.Mesh(headlampLensGeo, materials.headlightGlass);
    hGlass.position.z = 0.05;
    headlamp.add(hGlass);
    batwingGroup.add(headlamp);

    // Swept Chrome Passing / Pursuit Lightbar + Iconic Twin Blue (Left) & Red (Right) Pursuit Lamps
    const lightBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.44, 0.024, 0.028)),
      materials.chrome
    );
    lightBar.position.set(0, -0.155, 0.085);
    batwingGroup.add(lightBar);

    for (const side of [-1, 1] as const) {
      const pod = new THREE.Group();
      pod.position.set(side * 0.2, -0.11, 0.105);
      pod.add(new THREE.Mesh(pursuitPodGeo, materials.chrome));
      const pBezel = new THREE.Mesh(pursuitBezelGeo, materials.chrome);
      pBezel.position.z = 0.036;
      pod.add(pBezel);
      const pLed = new THREE.Mesh(
        pursuitLensGeo,
        side > 0 ? materials.strobeBlue : materials.strobeRed
      );
      pLed.position.z = 0.03;
      pod.add(pLed);
      const pGlass = new THREE.Mesh(pursuitLensGeo, materials.headlightGlass);
      pGlass.position.z = 0.04;
      pod.add(pGlass);

      // Compact amber bullet front turn signal suspended cleanly beneath each pursuit pod
      const turnBulb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.022, 10, 8)),
        materials.amberTurnLED
      );
      turnBulb.position.set(0, -0.072, 0.01);
      pod.add(turnBulb);

      batwingGroup.add(pod);
    }

    // Swept Chrome Touring Handlebars, Knurled Grips, Switch Housings & Twin Chrome Mirrors
    const barsGroup = new THREE.Group();
    barsGroup.position.set(0, 0.055, -0.02);
    levelFront.add(barsGroup);

    barsGroup.add(new THREE.Mesh(handlebarGeo, materials.chrome));
    for (const side of [-1, 1] as const) {
      const grip = new THREE.Mesh(gripGeo, materials.rubberTire);
      grip.position.set(side * 0.415, 0.098, -0.2);
      grip.rotation.y = side * -0.45;
      barsGroup.add(grip);

      const switchBox = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.048, 0.048, 0.052)),
        materials.darkAnodized
      );
      switchBox.position.set(side * 0.34, 0.118, -0.13);
      barsGroup.add(switchBox);

      // Chrome brake / clutch hand lever
      const lever = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.115, 0.012, 0.016)),
        materials.chrome
      );
      lever.position.set(side * 0.4, 0.095, -0.155);
      lever.rotation.y = side * -0.35;
      barsGroup.add(lever);

      // Slender chrome rear-view mirror stalk + rectangular chrome mirror housing & glass
      const stalk = new THREE.Mesh(mirrorStalkGeo, materials.chrome);
      stalk.position.set(side * 0.355, 0.185, -0.115);
      stalk.rotation.z = side * -0.22;
      barsGroup.add(stalk);

      const mHead = new THREE.Mesh(mirrorHeadGeo, materials.chrome);
      mHead.position.set(side * 0.385, 0.255, -0.118);
      mHead.rotation.y = side * -0.16;
      barsGroup.add(mHead);
    }

    return root;
  };

  return { spawn };
}
