import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import {
  buildAirfoilLeadingEdgeGeometry,
  buildAirfoilWingGeometry,
  buildAirfoilWingletDecalGeometry,
  buildContactShadowPlane,
  buildFuselageCurvedDecalPatch,
  buildHairlineRadomeRing,
  buildHorizontalVisorPatch,
  buildLandingGearStrut,
  buildLoftedFuselage,
  buildSweepingCheatlineGeometry,
  buildVerticalFinDecalGeometry,
  buildVerticalFinGeometry,
  createAircraftNavRig,
  createWingtipNavLens,
  evaluateFuselageStations,
  getAirlinerDoorMaterial,
  getDarkDuctMaterial,
  getGulfstreamOvalWindowMaterial,
  getSharedAircraftMaterials,
  getTailLiveryMaterial,
  getTurbofanFaceMaterial,
  getWingletLiveryMaterial,
  type AircraftAnimState,
  type AircraftInstance,
  type CheatlinePoint,
  type FinStation,
  type FuselageStation,
  type WingStation,
} from './AircraftShared';

/**
 * Builds the Gulfstream G650ER (`N650LX`, `prop_aircraft_private_jet_01`):
 * Length 12.6m (z in [-6.3, +6.3]), Wingspan 12.24m (x in [-6.12, +6.12]),
 * 5-view accurate belly fairing, sweeping navy/silver cheatlines, 7 horizontal oval windows,
 * blended canted winglets, prominent twin rear BR725 turbofans, and bullet-fairing T-tail.
 */
export function createPrivateJetAircraft(): AircraftInstance {
  const group = new THREE.Group();
  group.name = 'PrivateJetAircraft';
  const staticGroup = new THREE.Group();
  const mats = getSharedAircraftMaterials();

  // 1. Soft Ground Contact AO
  staticGroup.add(buildContactShadowPlane(4.8, 11.4));

  // 2. Smooth Lofted Fuselage (64 radial segs x 8x Catmull-Rom axial subdivs)
  const jetRawStations: FuselageStation[] = [
    { z: 6.3, rx: 0.07, yBot: 1.02, yTop: 1.18, power: 2.0 },
    { z: 6.02, rx: 0.28, yBot: 0.88, yTop: 1.32, power: 2.05 },
    { z: 5.5, rx: 0.48, yBot: 0.74, yTop: 1.54, power: 2.15 },
    { z: 4.65, rx: 0.68, yBot: 0.64, yTop: 1.94, power: 2.2 },
    { z: 3.6, rx: 0.74, yBot: 0.62, yTop: 2.1, power: 2.2 },
    { z: 1.5, rx: 0.74, yBot: 0.62, yTop: 2.1, power: 2.2 },
    { z: -1.8, rx: 0.74, yBot: 0.62, yTop: 2.1, power: 2.2 },
    { z: -3.6, rx: 0.58, yBot: 0.84, yTop: 2.06, power: 2.15 },
    { z: -5.2, rx: 0.34, yBot: 1.18, yTop: 1.96, power: 2.05 },
    { z: -6.3, rx: 0.1, yBot: 1.48, yTop: 1.84, power: 2.0 },
  ];
  const jetEvalStations = evaluateFuselageStations(jetRawStations, 8);
  const hullGeo = buildLoftedFuselage(jetRawStations, 64, 8);
  const hull = new THREE.Mesh(hullGeo, mats.white);
  hull.castShadow = true;
  hull.receiveShadow = true;
  staticGroup.add(hull);

  // Recessed dark APU exhaust port & thin silver bezel on tailcone tip
  const apuPort = new THREE.Mesh(
    new THREE.CircleGeometry(0.068, 16),
    mats.darkCharcoal,
  );
  apuPort.rotation.y = Math.PI;
  apuPort.position.set(0, 1.66, -6.31);
  const apuBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.01, 8, 16),
    mats.silver,
  );
  apuBezel.position.set(0, 1.66, -6.305);
  staticGroup.add(apuPort, apuBezel);

  // Smooth Bulbous Wing-Root Belly Fairing
  const bellyFairingGeo = buildLoftedFuselage(
    [
      { z: 2.35, rx: 0.2, yBot: 0.6, yTop: 0.88 },
      { z: 1.15, rx: 0.8, yBot: 0.46, yTop: 1.08 },
      { z: -0.6, rx: 0.84, yBot: 0.45, yTop: 1.08 },
      { z: -2.25, rx: 0.62, yBot: 0.54, yTop: 0.98 },
      { z: -3.1, rx: 0.16, yBot: 0.76, yTop: 0.92 },
    ],
    32,
    4,
  );
  const bellyFairing = new THREE.Mesh(bellyFairingGeo, mats.white);
  bellyFairing.castShadow = true;
  bellyFairing.receiveShadow = true;
  staticGroup.add(bellyFairing);

  // Hairline Radome Seam
  staticGroup.add(
    new THREE.Mesh(buildHairlineRadomeRing(jetEvalStations, 5.65, 0.004), mats.darkCharcoal),
  );

  // 3. Sweeping Executive Deep-Navy & Lower Champagne-Gold Dual Cheatlines
  const navyCurvePts: CheatlinePoint[] = [
    { z: 5.65, yCenter: 1.0, halfHeight: 0.014 },
    { z: 3.4, yCenter: 1.16, halfHeight: 0.032 },
    { z: 0.5, yCenter: 1.18, halfHeight: 0.038 },
    { z: -2.2, yCenter: 1.24, halfHeight: 0.048 },
    { z: -4.2, yCenter: 1.48, halfHeight: 0.068 },
    { z: -5.4, yCenter: 1.62, halfHeight: 0.062 },
    { z: -6.22, yCenter: 1.68, halfHeight: 0.025 },
  ];
  const goldCurvePts: CheatlinePoint[] = [
    { z: 5.55, yCenter: 0.96, halfHeight: 0.013 },
    { z: 3.4, yCenter: 1.112, halfHeight: 0.014 },
    { z: 0.5, yCenter: 1.132, halfHeight: 0.016 },
    { z: -2.2, yCenter: 1.188, halfHeight: 0.018 },
    { z: -4.2, yCenter: 1.41, halfHeight: 0.02 },
    { z: -5.4, yCenter: 1.552, halfHeight: 0.018 },
    { z: -6.18, yCenter: 1.64, halfHeight: 0.012 },
  ];
  for (const side of [-1, 1] as const) {
    staticGroup.add(
      new THREE.Mesh(
        buildSweepingCheatlineGeometry(jetEvalStations, side, navyCurvePts, 0.009, 46),
        mats.navy,
      ),
      new THREE.Mesh(
        buildSweepingCheatlineGeometry(jetEvalStations, side, goldCurvePts, 0.01, 46),
        mats.piaGold,
      ),
    );
  }

  // 4. Gulfstream 4-Pane Panoramic Wrap-Around Cockpit Windshield
  for (const side of [-1, 1] as const) {
    staticGroup.add(
      new THREE.Mesh(
        buildHorizontalVisorPatch({
          stations: jetEvalStations,
          side,
          uStart: 0.0,
          uEnd: 1.0,
          zRear: 3.92,
          yBotFront: 1.48,
          yTopFront: 1.78,
          yBotSide: 1.46,
          yTopSide: 1.77,
          rearTaper: 0.03,
          offset: 0.012,
          uSegs: 16,
          vSegs: 4,
        }),
        mats.cockpitMask,
      ),
    );
    for (const [u0, u1] of [
      [0.04, 0.49],
      [0.54, 0.95],
    ] as const) {
      staticGroup.add(
        new THREE.Mesh(
          buildHorizontalVisorPatch({
            stations: jetEvalStations,
            side,
            uStart: u0,
            uEnd: u1,
            zRear: 3.95,
            yBotFront: 1.505,
            yTopFront: 1.755,
            yBotSide: 1.485,
            yTopSide: 1.745,
            rearTaper: 0.025,
            offset: 0.019,
            uSegs: 8,
            vSegs: 4,
          }),
          mats.glass,
        ),
      );
    }
  }

  // 5. Seven Large Horizontal Oval Panoramic Cabin Windows Per Side
  const ovalWinMat = getGulfstreamOvalWindowMaterial();
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 7; i++) {
      const wz = 2.62 - i * 0.66;
      staticGroup.add(
        new THREE.Mesh(
          buildFuselageCurvedDecalPatch(
            jetEvalStations,
            side,
            wz,
            0.44,
            1.48,
            0.3,
            0.009,
            5,
            6,
          ),
          ovalWinMat,
        ),
      );
    }
  }

  // Asymmetric Doors: Port Forward Main Entry Door + Starboard Forward Service Door (clear of all 7 windows!)
  const doorMat = getAirlinerDoorMaterial();
  staticGroup.add(
    new THREE.Mesh(
      buildFuselageCurvedDecalPatch(jetEvalStations, -1, 3.42, 0.64, 1.38, 1.18, 0.009, 6, 8),
      doorMat,
    ),
    new THREE.Mesh(
      buildFuselageCurvedDecalPatch(jetEvalStations, 1, 3.42, 0.56, 1.38, 1.06, 0.009, 5, 6),
      doorMat,
    ),
  );

  // 6. High-Sweep Airfoil Wings + Blended Canted Winglets + Metallic Leading Edges
  for (const side of [-1, 1] as const) {
    const wingStations: WingStation[] = [
      { x: 0, y: 0.66, zLE: 2.08, zTE: -1.18, thickness: 0.17, camber: 0.022 },
      { x: side * 1.45, y: 0.72, zLE: 1.05, zTE: -1.32, thickness: 0.14, camber: 0.02 },
      { x: side * 3.55, y: 0.88, zLE: -0.45, zTE: -1.85, thickness: 0.105, camber: 0.016 },
      { x: side * 5.55, y: 1.04, zLE: -1.78, zTE: -2.42, thickness: 0.072, camber: 0.012 },
      { x: side * 5.82, y: 1.24, zLE: -2.02, zTE: -2.54, thickness: 0.056, camber: 0.006 },
      { x: side * 6.12, y: 1.98, zLE: -2.54, zTE: -2.86, thickness: 0.036, camber: 0.0 },
    ];
    const wing = new THREE.Mesh(buildAirfoilWingGeometry(wingStations), mats.wingWhite);
    wing.castShadow = true;
    wing.receiveShadow = false;
    staticGroup.add(wing);

    // Polished Silver Leading-Edge Boots (main wing + canted winglet)
    staticGroup.add(
      new THREE.Mesh(
        buildAirfoilLeadingEdgeGeometry(wingStations.slice(0, 4), 0.15, 0.006),
        mats.silver,
      ),
      new THREE.Mesh(
        buildAirfoilLeadingEdgeGeometry(wingStations.slice(3, 6), 0.16, 0.005),
        mats.silver,
      ),
    );

    // Flush Skin-Tight Navy & Champagne-Gold Winglet Swooshes (exact NACA airfoil conform!)
    const wingletStations = wingStations.slice(3, 6);
    const wingletMat = getWingletLiveryMaterial();
    staticGroup.add(
      new THREE.Mesh(
        buildAirfoilWingletDecalGeometry(wingletStations, 'upper', 0.005, 10),
        wingletMat,
      ),
      new THREE.Mesh(
        buildAirfoilWingletDecalGeometry(wingletStations, 'lower', 0.005, 10),
        wingletMat,
      ),
    );

    // Sleek Aerodynamic Teardrop Wingtip Nav Lens (port ruby red, starboard emerald green)
    const navLens = createWingtipNavLens(side < 0);
    navLens.position.set(side * 5.66, 1.08, -1.86);
    staticGroup.add(navLens);

    // 3 Tucked Canoe-Shaped Flap-Track Fairings per wing
    const fairingGeo = buildLoftedFuselage(
      [
        { z: 0.24, rx: 0.018, yBot: -0.018, yTop: 0.024 },
        { z: 0.08, rx: 0.044, yBot: -0.04, yTop: 0.032 },
        { z: -0.14, rx: 0.036, yBot: -0.034, yTop: 0.028 },
        { z: -0.24, rx: 0.016, yBot: -0.015, yTop: 0.02 },
      ],
      10,
    );
    for (const fx of [1.65, 2.95, 4.25]) {
      const targetX = Math.abs(fx);
      let yWing = 0.72;
      let zTE = -1.32;
      for (let i = 0; i < wingStations.length - 1; i++) {
        const a = wingStations[i]!;
        const b = wingStations[i + 1]!;
        const ax = Math.abs(a.x);
        const bx = Math.abs(b.x);
        if (targetX >= ax && targetX <= bx) {
          const t = (targetX - ax) / Math.max(1e-5, bx - ax);
          yWing = THREE.MathUtils.lerp(a.y, b.y, t);
          zTE = THREE.MathUtils.lerp(a.zTE, b.zTE, t);
          break;
        }
      }
      const ftf = new THREE.Mesh(fairingGeo, mats.white);
      ftf.position.set(side * fx, yWing - 0.055, zTE + 0.18);
      staticGroup.add(ftf);
    }
  }

  // 7. Prominent Twin Rear Rolls-Royce BR725 Turbofans (true hollow intakes & open nozzles)
  const fanFaceMat = getTurbofanFaceMaterial();
  const darkDuctMat = getDarkDuctMaterial();
  const coreGlowMat = new THREE.MeshBasicMaterial({ color: 0xff9a2e });
  const coreGlows: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const ex = side * 1.26;
    const ey = 1.74;
    const ez = -2.92;

    // Horizontal airfoil engine pylon
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 1.15), mats.white);
    pylon.position.set(side * 0.85, ey - 0.04, ez);
    staticGroup.add(pylon);

    // Smooth Open-Ended BR725 Nacelle Cowl (36 segs x 4 subdivs)
    const engGeo = buildLoftedFuselage(
      [
        { z: 1.28, rx: 0.4, yBot: -0.4, yTop: 0.4 },
        { z: 0.55, rx: 0.46, yBot: -0.46, yTop: 0.46 },
        { z: -0.75, rx: 0.42, yBot: -0.42, yTop: 0.42 },
        { z: -1.35, rx: 0.3, yBot: -0.3, yTop: 0.3 },
      ],
      36,
      4,
      true,
    );
    const eng = new THREE.Mesh(engGeo, mats.white);
    eng.position.set(ex, ey, ez);
    eng.castShadow = true;
    staticGroup.add(eng);

    // Thick Chrome Intake Lip + Dark Hollow Intake Barrel + Recessed Fan Blades + Spinner
    const intakeLip = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.052, 14, 32), mats.silver);
    intakeLip.position.set(ex, ey, ez + 1.28);
    const intakeLiner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.36, 0.44, 32, 1, true),
      darkDuctMat,
    );
    intakeLiner.rotation.x = Math.PI / 2;
    intakeLiner.position.set(ex, ey, ez + 1.06);
    const fanFace = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), fanFaceMat);
    fanFace.position.set(ex, ey, ez + 0.92);
    const bullet = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 16), mats.silver);
    bullet.rotation.x = Math.PI / 2;
    bullet.position.set(ex, ey, ez + 1.01);

    // Open Tapered Metallic Exhaust Shroud + Dark Liner + Recessed Turbine Disc + Plug Cone
    const nozzleShroud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.24, 0.46, 28, 1, true),
      mats.silver,
    );
    nozzleShroud.rotation.x = Math.PI / 2;
    nozzleShroud.position.set(ex, ey, ez - 1.44);
    const nozzleLiner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.295, 0.23, 0.46, 24, 1, true),
      darkDuctMat,
    );
    nozzleLiner.rotation.x = Math.PI / 2;
    nozzleLiner.position.set(ex, ey, ez - 1.44);
    const turbineCore = new THREE.Mesh(new THREE.CircleGeometry(0.23, 24), darkDuctMat);
    turbineCore.rotation.y = Math.PI;
    turbineCore.position.set(ex, ey, ez - 1.48);
    const exhaustCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.115, 0.42, 20),
      mats.darkCharcoal,
    );
    exhaustCone.rotation.x = -Math.PI / 2;
    exhaustCone.position.set(ex, ey, ez - 1.56);

    staticGroup.add(
      intakeLip,
      intakeLiner,
      fanFace,
      bullet,
      nozzleShroud,
      nozzleLiner,
      turbineCore,
      exhaustCone,
    );

    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), coreGlowMat);
    glow.userData['dynamic'] = true;
    glow.rotation.y = Math.PI;
    glow.position.set(ex, ey, ez - 1.64);
    glow.visible = false;
    coreGlows.push(glow);
    group.add(glow);
  }

  // 8. Deep-Navy Bullet-Fairing Swept T-Tail Empennage & N650LX Registration
  const dorsalGeo = buildVerticalFinGeometry([
    { y: 1.98, zLE: -1.6, zTE: -3.8, halfThick: 0.06 },
    { y: 2.32, zLE: -3.1, zTE: -4.15, halfThick: 0.05 },
  ]);
  staticGroup.add(new THREE.Mesh(dorsalGeo, mats.navy));

  const vFinStations: FinStation[] = [
    { y: 1.78, zLE: -3.55, zTE: -5.45, halfThick: 0.1 },
    { y: 2.9, zLE: -4.45, zTE: -5.85, halfThick: 0.085 },
    { y: 3.92, zLE: -5.25, zTE: -6.22, halfThick: 0.072 },
  ];
  const vFin = new THREE.Mesh(buildVerticalFinGeometry(vFinStations), mats.navy);
  vFin.castShadow = true;
  vFin.receiveShadow = false;
  staticGroup.add(vFin);

  // Skin-tight NACA-conforming N650LX + Gold/White Swoosh decals (zero floating edges!)
  for (const side of [-1, 1] as const) {
    staticGroup.add(
      new THREE.Mesh(
        buildVerticalFinDecalGeometry(vFinStations, side, 1.98, 3.82, 0.006, 12, 4),
        getTailLiveryMaterial('N650LX', side === 1),
      ),
    );
  }

  // Signature Gulfstream Bullet Fairing at T-Tail Junction (Deep Navy)
  const bulletFairingGeo = buildLoftedFuselage(
    [
      { z: -4.45, rx: 0.04, yBot: 3.86, yTop: 4.0 },
      { z: -5.05, rx: 0.15, yBot: 3.79, yTop: 4.09 },
      { z: -6.0, rx: 0.14, yBot: 3.8, yTop: 4.08 },
      { z: -6.55, rx: 0.03, yBot: 3.89, yTop: 3.99 },
    ],
    24,
    3,
  );
  const bulletFairing = new THREE.Mesh(bulletFairingGeo, mats.navy);
  bulletFairing.castShadow = true;
  staticGroup.add(bulletFairing);

  // Swept Horizontal T-Tailplane (wingspan 4.6m) + Silver Leading-Edge Boots
  for (const side of [-1, 1] as const) {
    const hTailStations: WingStation[] = [
      { x: 0, y: 3.92, zLE: -5.15, zTE: -6.18, thickness: 0.095, camber: 0.0 },
      { x: side * 2.22, y: 3.9, zLE: -5.85, zTE: -6.48, thickness: 0.055, camber: 0.0 },
      { x: side * 2.3, y: 3.9, zLE: -5.94, zTE: -6.44, thickness: 0.025, camber: 0.0 },
    ];
    const hTail = new THREE.Mesh(buildAirfoilWingGeometry(hTailStations), mats.wingWhite);
    hTail.castShadow = true;
    staticGroup.add(hTail);
    staticGroup.add(
      new THREE.Mesh(
        buildAirfoilLeadingEdgeGeometry(hTailStations.slice(0, 2), 0.16, 0.005),
        mats.silver,
      ),
    );
  }

  // 9. Multi-Part Twin-Wheel Tricycle Landing Gear + Open Wheel-Well Doors
  buildLandingGearStrut(staticGroup, mats, 0, 0.72, 4.55, 0.16, 0.11, true);
  for (const side of [-1, 1] as const) {
    const noseBayDoor = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.56), mats.white);
    noseBayDoor.position.set(side * 0.24, 0.56, 4.55);
    staticGroup.add(noseBayDoor);
  }
  buildLandingGearStrut(staticGroup, mats, -1.18, 0.68, -0.35, 0.22, 0.14, true);
  buildLandingGearStrut(staticGroup, mats, 1.18, 0.68, -0.35, 0.22, 0.14, true);
  for (const side of [-1, 1] as const) {
    const mainBayDoor = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.72), mats.white);
    mainBayDoor.position.set(side * 0.88, 0.42, -0.35);
    mainBayDoor.rotation.z = side * 0.32;
    staticGroup.add(mainBayDoor);
  }

  // 10. Animated Forward Port-Side VIP Airstair Door (-X, Z = 3.42, hidden when closed)
  const entrywayGlow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.62), mats.cabinGlow);
  entrywayGlow.userData['dynamic'] = true;
  entrywayGlow.position.set(-0.7, 1.32, 3.42);
  entrywayGlow.visible = false;
  group.add(entrywayGlow);

  const stairPivot = new THREE.Group();
  stairPivot.userData['dynamic'] = true;
  stairPivot.position.set(-0.72, 0.72, 3.42);
  stairPivot.visible = false;
  const stairDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.98, 0.6), mats.white);
  stairDoor.position.y = 0.49;
  stairPivot.add(stairDoor);
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.52), mats.silver);
    step.position.set(0.08, 0.14 + s * 0.22, 0);
    stairPivot.add(step);
  }
  for (const rz of [-0.25, 0.25]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.86, 0.03), mats.silver);
    rail.position.set(0.2, 0.48, rz);
    stairPivot.add(rail);
  }
  group.add(stairPivot);

  // 11. Nav & Strobe Lights
  const navRig = createAircraftNavRig(
    [-5.95, 1.65, -2.35],
    [5.95, 1.65, -2.35],
    [0, 3.96, -6.52],
    [0, 2.15, 0.4],
  );
  group.add(navRig.group);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  let doorAngle = 0;

  return {
    group,
    update(dt: number, elapsed: number, state: AircraftAnimState) {
      for (let i = 0; i < coreGlows.length; i++) {
        coreGlows[i]!.visible = state.enginesOn;
      }
      const targetDoor = state.boardingOpen ? 2.15 : 0.0;
      doorAngle += (targetDoor - doorAngle) * (1 - Math.exp(-6.0 * dt));
      stairPivot.rotation.z = doorAngle;
      stairPivot.visible = doorAngle > 0.06;
      entrywayGlow.visible = doorAngle > 0.25;

      navRig.update(elapsed, state.navLightsOn);
    },
  };
}
