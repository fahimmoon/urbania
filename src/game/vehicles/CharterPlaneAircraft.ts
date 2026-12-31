import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import {
  addAircraftInk,
  buildAirfoilWingGeometry,
  buildContactShadowPlane,
  buildHorizontalVisorPatch,
  buildLandingGearStrut,
  buildLoftedFuselage,
  buildSweptPropBladeGeometry,
  buildVerticalFinGeometry,
  createAircraftNavRig,
  evaluateFuselageStations,
  getSharedAircraftMaterials,
  type AircraftAnimState,
  type AircraftInstance,
  type FuselageStation,
} from './AircraftShared';

/**
 * Builds the Small Charter Utility Turboprop (`prop_aircraft_charter_01`):
 * Length 8.2m (z in [-4.1, +4.1]), Wingspan 9.6m (x in [-4.8, +4.8]),
 * Cambered airfoil high wings, swept 4-blade prop, lofted wheel pants, and contoured glass.
 */
export function createCharterPlaneAircraft(): AircraftInstance {
  const group = new THREE.Group();
  group.name = 'CharterPlaneAircraft';
  const staticGroup = new THREE.Group();
  const mats = getSharedAircraftMaterials();

  // Soft ground contact shadow underneath
  staticGroup.add(buildContactShadowPlane(3.6, 7.6));

  // 1. Utilitarian Tapered Cabin (width ~1.18m, Y: 0.68..2.02)
  const charterRawStations: FuselageStation[] = [
    { z: 4.05, rx: 0.16, yBot: 1.04, yTop: 1.32, power: 2.2 },
    { z: 3.15, rx: 0.44, yBot: 0.82, yTop: 1.54, power: 2.4 },
    { z: 2.15, rx: 0.59, yBot: 0.68, yTop: 1.98, power: 2.5 },
    { z: -0.65, rx: 0.59, yBot: 0.68, yTop: 1.98, power: 2.5 },
    { z: -2.4, rx: 0.36, yBot: 0.92, yTop: 1.88, power: 2.3 },
    { z: -4.05, rx: 0.1, yBot: 1.25, yTop: 1.72, power: 2.1 },
  ];
  const charterEvalStations = evaluateFuselageStations(charterRawStations, 6);
  const hullGeo = buildLoftedFuselage(charterRawStations, 48, 6);
  const hull = new THREE.Mesh(hullGeo, mats.white);
  hull.castShadow = true;
  hull.receiveShadow = true;
  addAircraftInk(hull, 58);
  staticGroup.add(hull);

  // Clean Verdigris Teal Nose Cowling
  const noseHood = new THREE.Mesh(
    buildLoftedFuselage(
      [
        { z: 4.08, rx: 0.18, yBot: 1.02, yTop: 1.34, power: 2.2 },
        { z: 3.25, rx: 0.45, yBot: 0.8, yTop: 1.54, power: 2.4 },
        { z: 2.75, rx: 0.53, yBot: 0.72, yTop: 1.56, power: 2.4 },
      ],
      20,
    ),
    mats.verdigris,
  );
  staticGroup.add(noseHood);

  // Terracotta Accent Pinstripes strictly along flat cabin sides
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.08, 3.1), mats.terracotta);
    stripe.position.set(side * 0.6, 1.12, 0.55);
    staticGroup.add(stripe);
  }

  // Sleek Rounded Underbelly Cargo Pod
  const podGeo = buildLoftedFuselage(
    [
      { z: 2.0, rx: 0.18, yBot: 0.44, yTop: 0.72, power: 2.4 },
      { z: 1.2, rx: 0.42, yBot: 0.34, yTop: 0.74, power: 2.6 },
      { z: -0.9, rx: 0.42, yBot: 0.34, yTop: 0.74, power: 2.6 },
      { z: -1.8, rx: 0.16, yBot: 0.46, yTop: 0.72, power: 2.4 },
    ],
    16,
  );
  const pod = new THREE.Mesh(podGeo, mats.white);
  pod.castShadow = true;
  staticGroup.add(pod);

  // Horizontal Wrap-Around Cockpit Visor (black mask surround + 4 wide glass panes)
  for (const side of [-1, 1] as const) {
    staticGroup.add(
      new THREE.Mesh(
        buildHorizontalVisorPatch({
          stations: charterEvalStations,
          side,
          uStart: 0.0,
          uEnd: 1.0,
          zRear: 1.98,
          yBotFront: 1.53,
          yTopFront: 1.77,
          yBotSide: 1.52,
          yTopSide: 1.76,
          rearTaper: 0.03,
          offset: 0.012,
          uSegs: 14,
          vSegs: 4,
        }),
        mats.cockpitMask,
      ),
    );
    for (const [u0, u1] of [
      [0.05, 0.48],
      [0.53, 0.94],
    ] as const) {
      staticGroup.add(
        new THREE.Mesh(
          buildHorizontalVisorPatch({
            stations: charterEvalStations,
            side,
            uStart: u0,
            uEnd: u1,
            zRear: 2.0,
            yBotFront: 1.552,
            yTopFront: 1.748,
            yBotSide: 1.542,
            yTopSide: 1.738,
            rearTaper: 0.026,
            offset: 0.019,
            uSegs: 7,
            vSegs: 4,
          }),
          mats.glass,
        ),
      );
    }
  }

  // 4 Wide Commuter Windows per side
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.46), mats.glass);
      win.position.set(side * 0.595, 1.48, 1.45 - i * 0.64);
      staticGroup.add(win);
    }
  }

  // 2. Cambered NACA Airfoil High Strut-Braced Wings (Wingspan 9.6m, X in [-4.8, +4.8])
  for (const side of [-1, 1]) {
    const wingGeo = buildAirfoilWingGeometry([
      { x: 0, y: 2.02, zLE: 1.18, zTE: -0.28, thickness: 0.14, camber: 0.022 },
      { x: side * 2.35, y: 2.06, zLE: 1.12, zTE: -0.24, thickness: 0.13, camber: 0.02 },
      { x: side * 4.65, y: 2.12, zLE: 0.92, zTE: -0.08, thickness: 0.08, camber: 0.014 },
      { x: side * 4.82, y: 2.13, zLE: 0.78, zTE: 0.02, thickness: 0.035, camber: 0.008 },
    ]);
    const wing = new THREE.Mesh(wingGeo, mats.wingWhite);
    wing.castShadow = true;
    wing.receiveShadow = true;
    staticGroup.add(wing);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.74), mats.terracotta);
    tip.position.set(side * 4.72, 2.13, 0.42);
    staticGroup.add(tip);

    // Exact Connected Diagonal Wing Strut from lower fuselage (0.52, 0.78) to wing underside (2.35, 2.02)
    const x0 = side * 0.52;
    const y0 = 0.78;
    const x1 = side * 2.35;
    const y1 = 2.02;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const strutLen = Math.hypot(dx, dy);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, strutLen, 0.09), mats.white);
    strut.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0.55);
    strut.rotation.z = -Math.atan2(dx, dy);
    strut.castShadow = true;
    staticGroup.add(strut);
  }

  // 3. Nose-Mounted 4-Blade Swept Turboprop + Intake Scoop + Exhaust Stacks
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.45), mats.darkCharcoal);
  scoop.position.set(0, 0.94, 3.65);
  staticGroup.add(scoop);
  for (const side of [-1, 1]) {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.25, 8), mats.silver);
    ex.rotation.z = side * 0.8;
    ex.position.set(side * 0.36, 0.98, 3.25);
    staticGroup.add(ex);
  }

  const propGroup = new THREE.Group();
  propGroup.userData['dynamic'] = true;
  propGroup.position.set(0, 1.18, 4.14);

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 16), mats.silver);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.16;
  propGroup.add(spinner);

  const bladeGeo = buildSweptPropBladeGeometry(0.8, 0.14);
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.z = ang;
    const blade = new THREE.Mesh(bladeGeo, mats.darkCharcoal);
    blade.rotation.y = 0.32;
    holder.add(blade);
    propGroup.add(holder);
  }

  const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(0.84, 22), mats.propBlur);
  blurDisc.position.z = 0.03;
  blurDisc.visible = false;
  propGroup.add(blurDisc);
  group.add(propGroup);

  // 4. Airfoil Conventional Tail Fin + Horizontal Stabilizer (Verdigris Teal Trim)
  const vFinGeo = buildVerticalFinGeometry([
    { y: 1.58, zLE: -2.35, zTE: -3.75, halfThick: 0.07 },
    { y: 2.35, zLE: -2.95, zTE: -3.95, halfThick: 0.055 },
    { y: 3.04, zLE: -3.45, zTE: -4.15, halfThick: 0.04 },
  ]);
  const vFin = new THREE.Mesh(vFinGeo, mats.white);
  vFin.castShadow = true;
  staticGroup.add(vFin);

  const finCap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.65), mats.verdigris);
  finCap.position.set(0, 2.88, -3.82);
  staticGroup.add(finCap);

  for (const side of [-1, 1]) {
    const hTailGeo = buildAirfoilWingGeometry([
      { x: 0, y: 1.62, zLE: -3.38, zTE: -4.08, thickness: 0.07, camber: 0.0 },
      { x: side * 1.55, y: 1.62, zLE: -3.52, zTE: -4.04, thickness: 0.04, camber: 0.0 },
      { x: side * 1.62, y: 1.62, zLE: -3.58, zTE: -4.0, thickness: 0.02, camber: 0.0 },
    ]);
    const hTail = new THREE.Mesh(hTailGeo, mats.wingWhite);
    hTail.castShadow = true;
    staticGroup.add(hTail);
  }

  // 5. Connected Fixed Tricycle Landing Gear with Sleek Lofted Wheel Pants (Y = 0.0)
  buildLandingGearStrut(staticGroup, mats, 0, 0.88, 2.85, 0.16, 0.1, false);

  for (const side of [-1, 1]) {
    const gx0 = side * 0.52;
    const gy0 = 0.76;
    const gx1 = side * 1.05;
    const gy1 = 0.2;
    const gLen = Math.hypot(gx1 - gx0, gy1 - gy0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, gLen, 0.11), mats.silver);
    leg.position.set((gx0 + gx1) * 0.5, (gy0 + gy1) * 0.5, -0.25);
    leg.rotation.z = -Math.atan2(gx1 - gx0, gy1 - gy0);
    leg.castShadow = true;
    staticGroup.add(leg);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 16), mats.tire);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(gx1, 0.19, -0.25);
    tire.castShadow = true;
    staticGroup.add(tire);
  }

  for (const [wx, wr, wz] of [
    [0, 0.16, 2.85],
    [-1.05, 0.19, -0.25],
    [1.05, 0.19, -0.25],
  ] as const) {
    const pantGeo = buildLoftedFuselage(
      [
        { z: wr * 1.75, rx: 0.04, yBot: wr * 0.85, yTop: wr * 1.25 },
        { z: wr * 0.2, rx: 0.11, yBot: wr * 0.65, yTop: wr * 1.95 },
        { z: -wr * 1.85, rx: 0.03, yBot: wr * 0.85, yTop: wr * 1.25 },
      ],
      14,
    );
    const pant = new THREE.Mesh(pantGeo, mats.white);
    pant.position.set(wx, 0, wz);
    staticGroup.add(pant);
  }

  // 6. Animated Rear Port-Side Cabin Step Door (-X, Z = -1.25)
  const doorPivot = new THREE.Group();
  doorPivot.userData['dynamic'] = true;
  doorPivot.position.set(-0.56, 0.82, -1.25);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.62), mats.white);
  doorPanel.position.y = 0.39;
  const doorStep = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.54), mats.terracotta);
  doorStep.position.set(-0.06, 0.16, 0);
  doorPivot.add(doorPanel, doorStep);
  group.add(doorPivot);

  // 7. Nav & Strobe Lights
  const navRig = createAircraftNavRig(
    [-4.8, 2.13, 0.42],
    [4.8, 2.13, 0.42],
    [0, 1.64, -4.05],
    [0, 3.05, -3.82],
  );
  group.add(navRig.group);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  let propSpeed = 0;
  let doorAngle = 0;

  return {
    group,
    update(dt: number, elapsed: number, state: AircraftAnimState) {
      const targetSpeed = state.enginesOn ? 26.0 : 0.0;
      propSpeed += (targetSpeed - propSpeed) * (1 - Math.exp(-3.8 * dt));
      if (propSpeed > 0.02) {
        propGroup.rotation.z += propSpeed * dt;
      }
      const blurOn = propSpeed > 6.5;
      mats.propBlur.opacity = Math.min(0.28, Math.max(0, (propSpeed - 6.5) / 19.5) * 0.28);
      blurDisc.visible = blurOn;

      const targetDoor = state.boardingOpen ? 1.85 : 0.0;
      doorAngle += (targetDoor - doorAngle) * (1 - Math.exp(-6.0 * dt));
      doorPivot.rotation.z = doorAngle;

      navRig.update(elapsed, state.navLightsOn);
    },
  };
}
