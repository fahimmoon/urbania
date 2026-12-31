import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import { createATR72Interior } from './AircraftInteriorBuilder';
import {
  buildAirfoilLeadingEdgeGeometry,
  buildAirfoilWingGeometry,
  buildContactShadowPlane,
  buildFuselageCurvedDecalPatch,
  buildHairlineRadomeRing,
  buildHorizontalVisorPatch,
  buildLandingGearStrut,
  buildLoftedFuselage,
  buildSweepingCheatlineGeometry,
  buildSweptPropBladeGeometry,
  buildVerticalFinDecalGeometry,
  buildVerticalFinGeometry,
  createAircraftNavRig,
  createWingtipNavLens,
  evaluateFuselageStations,
  getAirlinerDoorMaterial,
  getCabinWindowMaterial,
  getCargoDoorMaterial,
  getDarkDuctMaterial,
  getPakistanFlagMaterial,
  getPiaRegMaterial,
  getPiaSubtitleMaterial,
  getPiaTailMarkhorMaterial,
  getPiaTitleMaterial,
  getPiaUrduEmblemMaterial,
  getSharedAircraftMaterials,
  type AircraftAnimState,
  type AircraftInstance,
  type CheatlinePoint,
  type FinStation,
  type FuselageStation,
  type WingStation,
} from './AircraftShared';

/**
 * Builds the ATR 72-600 Regional Turboprop (`prop_aircraft_atr72_01`):
 * Length 14.7m (z in [-7.35, +7.35]), Wingspan 15.7m (x in [-7.85, +7.85]),
 * 5-view accurate blunt parabolic radome, top wing-to-body fairing, sponson ram-air scoops,
 * S-wave navy/silver cheatlines, 16 oval windows per side, black de-icing boots,
 * PW127M nacelles with dark chin intakes, 6-blade black scimitar props with gold tips,
 * and clean white bullet-fairing T-tail.
 */
export function createATR72Aircraft(): AircraftInstance {
  const group = new THREE.Group();
  group.name = 'ATR72Aircraft';
  const staticGroup = new THREE.Group();
  const exteriorDecalsGroup = new THREE.Group();
  exteriorDecalsGroup.userData['dynamic'] = true;
  const mats = getSharedAircraftMaterials();
  const darkDuctMat = getDarkDuctMaterial();
  const cutawayHullMat = new THREE.MeshPhysicalMaterial({
    color: 0xd2d8e0,
    roughness: 0.25,
    metalness: 0.08,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  // 1. Soft Ground Contact AO
  staticGroup.add(buildContactShadowPlane(5.4, 12.6));

  // 2. Smooth 64x88-Ring Fuselage with evenly spaced stations (zero forehead spline overshoot!)
  const atrRawStations: FuselageStation[] = [
    { z: 7.35, rx: 0.2, yBot: 0.92, yTop: 1.12, power: 2.0 },
    { z: 7.05, rx: 0.46, yBot: 0.77, yTop: 1.34, power: 2.1 },
    { z: 6.62, rx: 0.67, yBot: 0.65, yTop: 1.58, power: 2.2 },
    { z: 6.02, rx: 0.81, yBot: 0.6, yTop: 1.94, power: 2.2 },
    { z: 5.3, rx: 0.91, yBot: 0.57, yTop: 2.34, power: 2.2 },
    { z: 4.3, rx: 0.95, yBot: 0.56, yTop: 2.48, power: 2.2 },
    { z: 2.0, rx: 0.95, yBot: 0.56, yTop: 2.48, power: 2.2 },
    { z: -0.5, rx: 0.95, yBot: 0.56, yTop: 2.48, power: 2.2 },
    { z: -2.9, rx: 0.95, yBot: 0.56, yTop: 2.48, power: 2.2 },
    { z: -4.8, rx: 0.72, yBot: 0.82, yTop: 2.42, power: 2.1 },
    { z: -6.5, rx: 0.34, yBot: 1.28, yTop: 2.32, power: 2.0 },
    { z: -7.35, rx: 0.1, yBot: 1.64, yTop: 2.18, power: 2.0 },
  ];
  const atrEvalStations = evaluateFuselageStations(atrRawStations, 8);
  const hullGeo = buildLoftedFuselage(atrRawStations, 64, 8);
  const hull = new THREE.Mesh(hullGeo, mats.white);
  hull.userData['dynamic'] = true;
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Hairline Radome Seam + Recessed Tailcone APU Port
  exteriorDecalsGroup.add(
    new THREE.Mesh(buildHairlineRadomeRing(atrEvalStations, 6.72, 0.004), mats.darkCharcoal),
  );
  const apuPort = new THREE.Mesh(new THREE.CircleGeometry(0.068, 16), mats.darkCharcoal);
  apuPort.rotation.y = Math.PI;
  apuPort.position.set(0, 1.9, -7.36);
  const apuBezel = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.01, 8, 16), mats.silver);
  apuBezel.position.set(0, 1.9, -7.355);
  exteriorDecalsGroup.add(apuPort, apuBezel);

  // Tiny Metallic Pitot Probes on Lower Nose Cheeks
  const pitotGeo = new THREE.CylinderGeometry(0.008, 0.01, 0.14, 6);
  pitotGeo.rotateX(Math.PI / 2);
  const pitotBaseGeo = new THREE.BoxGeometry(0.022, 0.028, 0.045);
  for (const side of [-1, 1] as const) {
    for (const [py, pz, px] of [
      [1.16, 6.32, 0.65],
      [1.02, 6.26, 0.63],
    ] as const) {
      const probe = new THREE.Mesh(pitotGeo, mats.silver);
      probe.position.set(side * (px + 0.02), py, pz + 0.04);
      const base = new THREE.Mesh(pitotBaseGeo, mats.silver);
      base.position.set(side * px, py, pz);
      exteriorDecalsGroup.add(probe, base);
    }
  }

  // Top Wing-to-Body Aerodynamic Fairing Blister
  const wingFairingGeo = buildLoftedFuselage(
    [
      { z: 2.15, rx: 0.45, yBot: 2.25, yTop: 2.48 },
      { z: 1.1, rx: 0.94, yBot: 2.15, yTop: 2.66 },
      { z: -0.95, rx: 0.94, yBot: 2.15, yTop: 2.66 },
      { z: -1.95, rx: 0.42, yBot: 2.25, yTop: 2.48 },
    ],
    28,
    4,
  );
  const wingFairing = new THREE.Mesh(wingFairingGeo, mats.white);
  wingFairing.userData['dynamic'] = true;
  wingFairing.castShadow = true;
  group.add(wingFairing);

  // Sculpted Main Landing-Gear Belly Sponsons + Front Ram-Air Cooling Scoops
  const sponsonGeo = buildLoftedFuselage(
    [
      { z: 1.55, rx: 0.22, yBot: 0.56, yTop: 0.9 },
      { z: 0.65, rx: 1.18, yBot: 0.48, yTop: 1.14 },
      { z: -1.35, rx: 1.18, yBot: 0.48, yTop: 1.14 },
      { z: -2.45, rx: 0.2, yBot: 0.6, yTop: 0.96 },
    ],
    32,
    4,
  );
  const sponson = new THREE.Mesh(sponsonGeo, mats.white);
  sponson.castShadow = true;
  staticGroup.add(sponson);

  for (const side of [-1, 1] as const) {
    const cowlGeo = new THREE.CylinderGeometry(0.075, 0.105, 0.26, 16);
    cowlGeo.rotateX(Math.PI / 2);
    cowlGeo.scale(1.15, 0.85, 1);
    const scoopCowl = new THREE.Mesh(cowlGeo, mats.white);
    scoopCowl.position.set(side * 0.94, 0.8, 0.78);
    const scoopBore = new THREE.Mesh(new THREE.CircleGeometry(0.068, 16), darkDuctMat);
    scoopBore.scale.set(1.15, 0.85, 1);
    scoopBore.position.set(side * 0.94, 0.8, 0.912);
    staticGroup.add(scoopCowl, scoopBore);
  }

  // 3. Sweeping PIA Emerald-Green & Champagne-Gold Belly-to-Wing Ribbon Livery
  const piaRibbonPts: CheatlinePoint[] = [
    { z: 4.6, yCenter: 0.68, halfHeight: 0.02 },
    { z: 3.0, yCenter: 0.88, halfHeight: 0.055 },
    { z: 1.5, yCenter: 1.24, halfHeight: 0.085 },
    { z: 0.1, yCenter: 1.56, halfHeight: 0.075 },
    { z: -1.2, yCenter: 1.82, halfHeight: 0.045 },
    { z: -2.6, yCenter: 2.02, halfHeight: 0.02 },
  ];
  const piaGoldPts: CheatlinePoint[] = [
    { z: 4.6, yCenter: 0.72, halfHeight: 0.012 },
    { z: 3.0, yCenter: 0.955, halfHeight: 0.018 },
    { z: 1.5, yCenter: 1.325, halfHeight: 0.022 },
    { z: 0.1, yCenter: 1.64, halfHeight: 0.022 },
    { z: -1.2, yCenter: 1.88, halfHeight: 0.02 },
    { z: -2.6, yCenter: 2.0, halfHeight: 0.018 },
    { z: -4.2, yCenter: 2.04, halfHeight: 0.016 },
    { z: -5.6, yCenter: 2.1, halfHeight: 0.012 },
    { z: -6.5, yCenter: 2.14, halfHeight: 0.005 },
  ];
  for (const side of [-1, 1] as const) {
    exteriorDecalsGroup.add(
      new THREE.Mesh(
        buildSweepingCheatlineGeometry(atrEvalStations, side, piaRibbonPts, 0.009, 56),
        mats.piaGreen,
      ),
      new THREE.Mesh(
        buildSweepingCheatlineGeometry(atrEvalStations, side, piaGoldPts, 0.011, 64),
        mats.piaGold,
      ),
    );
  }

  // PIA Titles, Subtitles, Flags, Urdu Nose Emblems & AP-BKZ Registration
  const piaTitleMat = getPiaTitleMaterial();
  const piaSubtitleMat = getPiaSubtitleMaterial();
  const piaUrduMat = getPiaUrduEmblemMaterial();
  const piaRegMat = getPiaRegMaterial('AP-BKZ');
  for (const side of [-1, 1] as const) {
    exteriorDecalsGroup.add(
      // Bold PIA title above forward cabin windows
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(atrEvalStations, side, 2.35, 1.95, 2.04, 0.44, 0.011, 8, 6),
        piaTitleMat,
      ),
      // Pakistan International subtitle below forward cabin windows
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(atrEvalStations, side, 2.35, 1.75, 1.42, 0.16, 0.011, 6, 4),
        piaSubtitleMat,
      ),
      // Pakistani national flag cleanly between cockpit window and cargo door (hoist faces nose)
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(atrEvalStations, side, 5.02, 0.28, 1.84, 0.17, 0.012, 4, 4),
        getPakistanFlagMaterial(side === -1),
      ),
      // Flowing Urdu calligraphic nose emblem raised cleanly onto nose cheek above nose gear
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(atrEvalStations, side, 5.62, 0.54, 1.16, 0.36, 0.012, 5, 5),
        piaUrduMat,
      ),
      // Aft AP-BKZ registration
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(atrEvalStations, side, -4.65, 0.92, 1.48, 0.24, 0.011, 5, 4),
        piaRegMat,
      ),
    );
  }

  // 4. 6-Pane Horizontal Wrap-Around ATR Cockpit Visor
  for (const side of [-1, 1] as const) {
    exteriorDecalsGroup.add(
      new THREE.Mesh(
        buildHorizontalVisorPatch({
          stations: atrEvalStations,
          side,
          uStart: 0.0,
          uEnd: 1.0,
          zRear: 5.26,
          yBotFront: 1.66,
          yTopFront: 1.98,
          yBotSide: 1.64,
          yTopSide: 1.97,
          rearTaper: 0.045,
          offset: 0.012,
          uSegs: 16,
          vSegs: 5,
        }),
        mats.cockpitMask,
      ),
    );
    const paneBands: Array<[number, number, number]> = [
      [0.04, 0.43, 8],
      [0.48, 0.75, 6],
      [0.795, 0.955, 5],
    ];
    for (const [u0, u1, uSegs] of paneBands) {
      exteriorDecalsGroup.add(
        new THREE.Mesh(
          buildHorizontalVisorPatch({
            stations: atrEvalStations,
            side,
            uStart: u0,
            uEnd: u1,
            zRear: 5.29,
            yBotFront: 1.688,
            yTopFront: 1.952,
            yBotSide: 1.668,
            yTopSide: 1.942,
            rearTaper: 0.04,
            offset: 0.019,
            uSegs,
            vSegs: 4,
          }),
          mats.glass,
        ),
      );
    }
  }
  for (const side of [-1, 1] as const) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.012), mats.darkCharcoal);
    wiper.position.set(side * 0.16, 1.7, 6.42);
    wiper.rotation.set(-0.52, side * 0.25, 0);
    exteriorDecalsGroup.add(wiper);
  }

  // 5. 16 Compact Vertical-Oval Passenger Windows Per Side + Cargo & Boarding Doors
  const cabinWinMat = getCabinWindowMaterial();
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 16; i++) {
      const wz = 3.55 - i * 0.42;
      exteriorDecalsGroup.add(
        new THREE.Mesh(
          buildFuselageCurvedDecalPatch(
            atrEvalStations,
            side,
            wz,
            0.19,
            1.64,
            0.28,
            0.009,
            4,
            6,
          ),
          cabinWinMat,
        ),
      );
    }
  }

  const doorMat = getAirlinerDoorMaterial();
  const cargoDoorMat = getCargoDoorMaterial();
  exteriorDecalsGroup.add(
    // Port forward large cargo door (flush hairline hatch clear of Pakistani flag & cabin windows!)
    new THREE.Mesh(
      buildFuselageCurvedDecalPatch(atrEvalStations, -1, 4.32, 0.82, 1.48, 1.16, 0.009, 6, 8),
      cargoDoorMat,
    ),
    // Port rear passenger boarding door
    new THREE.Mesh(
      buildFuselageCurvedDecalPatch(atrEvalStations, -1, -3.65, 0.56, 1.48, 1.06, 0.009, 6, 8),
      doorMat,
    ),
    // Starboard rear service door
    new THREE.Mesh(
      buildFuselageCurvedDecalPatch(atrEvalStations, 1, -3.65, 0.52, 1.48, 1.02, 0.009, 5, 6),
      doorMat,
    ),
  );

  // Sleek Swept VHF Blade Antenna
  staticGroup.add(
    new THREE.Mesh(
      buildVerticalFinGeometry([
        { y: 2.46, zLE: 2.52, zTE: 2.32, halfThick: 0.009 },
        { y: 2.66, zLE: 2.4, zTE: 2.28, halfThick: 0.006 },
      ]),
      mats.white,
    ),
  );

  // 6. High-Aspect-Ratio High Wings + Matte Black Pneumatic De-Icing Boots (15.7m span)
  for (const side of [-1, 1] as const) {
    const wingStations: WingStation[] = [
      { x: 0, y: 2.48, zLE: 1.18, zTE: -0.86, thickness: 0.22, camber: 0.025 },
      { x: side * 2.45, y: 2.5, zLE: 1.16, zTE: -0.84, thickness: 0.2, camber: 0.022 },
      { x: side * 5.15, y: 2.52, zLE: 0.96, zTE: -0.48, thickness: 0.14, camber: 0.018 },
      { x: side * 7.65, y: 2.53, zLE: 0.76, zTE: -0.14, thickness: 0.09, camber: 0.014 },
      { x: side * 7.85, y: 2.53, zLE: 0.58, zTE: -0.04, thickness: 0.04, camber: 0.008 },
    ];
    const wing = new THREE.Mesh(buildAirfoilWingGeometry(wingStations), mats.wingWhite);
    wing.castShadow = true;
    wing.receiveShadow = false;
    staticGroup.add(wing);

    // Matte black pneumatic rubber de-icing boots
    staticGroup.add(
      new THREE.Mesh(
        buildAirfoilLeadingEdgeGeometry(wingStations.slice(0, 4), 0.15, 0.006),
        mats.tire,
      ),
    );

    // Sleek Aerodynamic Teardrop Wingtip Nav Lens (port ruby red, starboard emerald green)
    const navLens = createWingtipNavLens(side < 0);
    navLens.position.set(side * 7.82, 2.53, 0.44);
    staticGroup.add(navLens);

    // 3 Blunt Canoe-Shaped Flap-Track Fairings tucked under interpolated wing TE
    const fairingGeo = buildLoftedFuselage(
      [
        { z: 0.26, rx: 0.02, yBot: -0.02, yTop: 0.028 },
        { z: 0.09, rx: 0.048, yBot: -0.045, yTop: 0.036 },
        { z: -0.15, rx: 0.04, yBot: -0.036, yTop: 0.032 },
        { z: -0.26, rx: 0.016, yBot: -0.016, yTop: 0.022 },
      ],
      10,
    );
    for (const fx of [1.45, 3.85, 5.75]) {
      const targetX = Math.abs(fx);
      let yWing = 2.48;
      let zTE = -0.86;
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
      ftf.position.set(side * fx, yWing - 0.06, zTE + 0.16);
      staticGroup.add(ftf);
    }
  }

  // 7. PW127M Turboprop Nacelles + Smiling Chin Intakes + 6-Blade Black Scimitar Props
  const propGroups: THREE.Group[] = [];
  const blurDiscs: THREE.Mesh[] = [];
  const bladeGeo = buildSweptPropBladeGeometry(1.12, 0.17);
  const blurGeo = new THREE.CircleGeometry(1.15, 28);

  for (const side of [-1, 1] as const) {
    const nx = side * 2.38;
    const ny = 2.24;
    const nacGeo = buildLoftedFuselage(
      [
        { z: 2.38, rx: 0.26, yBot: -0.25, yTop: 0.25 },
        { z: 1.55, rx: 0.38, yBot: -0.37, yTop: 0.37 },
        { z: -0.55, rx: 0.34, yBot: -0.33, yTop: 0.33 },
        { z: -1.75, rx: 0.14, yBot: -0.14, yTop: 0.14 },
      ],
      32,
      4,
    );
    const nac = new THREE.Mesh(nacGeo, mats.white);
    nac.position.set(nx, ny, 0.45);
    nac.castShadow = true;
    staticGroup.add(nac);

    // Recessed dark smiling chin air intake + cowling rim
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.18), darkDuctMat);
    intake.position.set(nx, ny - 0.21, 2.56);
    const intakeRim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.04), mats.white);
    intakeRim.position.set(nx, ny - 0.21, 2.63);

    // Tucked dark-bore metallic aft exhaust duct
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.34, 10), mats.silver);
    exhaust.rotation.x = Math.PI / 2 - 0.1;
    exhaust.rotation.z = side * 0.16;
    exhaust.position.set(nx + side * 0.13, ny + 0.02, -0.95);
    const boreCap = new THREE.Mesh(new THREE.CircleGeometry(0.048, 10), darkDuctMat);
    boreCap.rotation.y = Math.PI;
    boreCap.position.set(nx + side * 0.155, ny, -1.115);

    // Outer nacelle PIA Urdu/gold emblem
    const nacEmblem = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), piaUrduMat);
    nacEmblem.position.set(nx + side * 0.382, ny, 1.45);
    nacEmblem.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
    staticGroup.add(intake, intakeRim, exhaust, boreCap, nacEmblem);

    const propGroup = new THREE.Group();
    propGroup.userData['dynamic'] = true;
    propGroup.position.set(nx, ny, 2.86);

    // Glossy Black Pointed Spinner Cone
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 24), mats.cockpitMask);
    spinner.rotation.x = Math.PI / 2;
    spinner.position.z = 0.21;
    propGroup.add(spinner);

    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2;
      const bladeHolder = new THREE.Group();
      bladeHolder.rotation.z = ang;
      const blade = new THREE.Mesh(bladeGeo, mats.darkCharcoal);
      blade.rotation.y = 0.34;
      blade.castShadow = false;
      const tipCap = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.11, 0.024), mats.gold);
      tipCap.position.set(0, 1.05, 0);
      tipCap.rotation.y = 0.34;
      bladeHolder.add(blade, tipCap);
      propGroup.add(bladeHolder);
    }

    const blur = new THREE.Mesh(blurGeo, mats.propBlur);
    blur.position.z = 0.04;
    blur.visible = false;
    propGroup.add(blur);

    propGroups.push(propGroup);
    blurDiscs.push(blur);
    group.add(propGroup);
  }

  // 8. PIA Emerald-Green T-Tail Empennage + Forward-Facing Markhor Emblem + Gold Collar
  staticGroup.add(
    new THREE.Mesh(
      buildVerticalFinGeometry([
        { y: 2.4, zLE: -2.2, zTE: -4.65, halfThick: 0.09 },
        { y: 3.05, zLE: -4.35, zTE: -5.3, halfThick: 0.075 },
      ]),
      mats.piaGreen,
    ),
  );

  const vFinStations: FinStation[] = [
    { y: 2.1, zLE: -4.25, zTE: -6.95, halfThick: 0.11 },
    { y: 3.65, zLE: -5.5, zTE: -7.35, halfThick: 0.09 },
    { y: 5.1, zLE: -6.48, zTE: -7.82, halfThick: 0.075 },
  ];
  const vFin = new THREE.Mesh(buildVerticalFinGeometry(vFinStations), mats.piaGreen);
  vFin.castShadow = true;
  vFin.receiveShadow = false;
  staticGroup.add(vFin);

  // Skin-tight NACA-conforming 2048px emerald PIA Markhor tail finish (zero 3D gold clipping!)
  for (const side of [-1, 1] as const) {
    staticGroup.add(
      new THREE.Mesh(
        buildVerticalFinDecalGeometry(vFinStations, side, 2.14, 5.06, 0.005, 16, 8),
        getPiaTailMarkhorMaterial(side === 1),
      ),
    );
  }

  // T-Tail Aerodynamic Bullet Fairing (Emerald Green)
  const bulletGeo = buildLoftedFuselage(
    [
      { z: -5.75, rx: 0.04, yBot: 5.04, yTop: 5.16 },
      { z: -6.35, rx: 0.15, yBot: 4.97, yTop: 5.23 },
      { z: -7.45, rx: 0.14, yBot: 4.98, yTop: 5.22 },
      { z: -7.95, rx: 0.03, yBot: 5.06, yTop: 5.14 },
    ],
    24,
    3,
  );
  const bulletFairing = new THREE.Mesh(bulletGeo, mats.piaGreen);
  bulletFairing.castShadow = true;
  staticGroup.add(bulletFairing);

  // Wide Horizontal T-Tailplane (5.2m span, Emerald Green) + Matte Black De-Icing Boots
  for (const side of [-1, 1] as const) {
    const hTailStations: WingStation[] = [
      { x: 0, y: 5.1, zLE: -6.42, zTE: -7.78, thickness: 0.11, camber: 0.0 },
      { x: side * 2.5, y: 5.1, zLE: -6.78, zTE: -7.58, thickness: 0.068, camber: 0.0 },
      { x: side * 2.6, y: 5.1, zLE: -6.86, zTE: -7.48, thickness: 0.03, camber: 0.0 },
    ];
    const hTail = new THREE.Mesh(buildAirfoilWingGeometry(hTailStations), mats.piaGreen);
    hTail.castShadow = true;
    hTail.receiveShadow = false;
    staticGroup.add(hTail);
    staticGroup.add(
      new THREE.Mesh(
        buildAirfoilLeadingEdgeGeometry(hTailStations.slice(0, 2), 0.16, 0.005),
        mats.tire,
      ),
    );
  }

  // 9. Grounded Twin-Wheel Tricycle Landing Gear + Sleek Wheel-Bay Doors
  buildLandingGearStrut(staticGroup, mats, 0, 0.7, 5.45, 0.22, 0.13, true);
  for (const side of [-1, 1] as const) {
    const noseBayDoor = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.48), mats.white);
    noseBayDoor.position.set(side * 0.24, 0.58, 5.45);
    staticGroup.add(noseBayDoor);
  }
  buildLandingGearStrut(staticGroup, mats, -1.06, 0.68, -0.55, 0.26, 0.16, true);
  buildLandingGearStrut(staticGroup, mats, 1.06, 0.68, -0.55, 0.26, 0.16, true);
  for (const side of [-1, 1] as const) {
    const mainBayDoor = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.78), mats.white);
    mainBayDoor.position.set(side * 0.78, 0.44, -0.55);
    mainBayDoor.rotation.z = side * 0.32;
    staticGroup.add(mainBayDoor);
  }

  // 10. Animated Rear Port-Side Boarding Airstair Door (-X side, Z = -3.65, hidden when closed)
  const doorPivot = new THREE.Group();
  doorPivot.userData['dynamic'] = true;
  doorPivot.position.set(-0.92, 0.78, -3.65);
  doorPivot.visible = false;
  const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.94, 0.56), mats.white);
  doorSlab.position.y = 0.47;
  doorPivot.add(doorSlab);
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.46), mats.silver);
    step.position.set(0.08, 0.2 + s * 0.28, 0);
    doorPivot.add(step);
  }
  group.add(doorPivot);

  // 11. Nav & Strobe Lights
  const navRig = createAircraftNavRig(
    [-7.84, 2.53, 0.42],
    [7.84, 2.53, 0.42],
    [0, 5.14, -7.92],
    [0, 2.68, 0.2],
  );
  group.add(navRig.group);

  // 12. Full Modular Interior (Flight Deck, Forward Galley, 56-Seat Cabin, Aft Lavatory)
  const interiorGroup = createATR72Interior();
  interiorGroup.visible = false;
  group.add(interiorGroup);

  optimizeStaticGroup(exteriorDecalsGroup);
  group.add(exteriorDecalsGroup);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  let propSpeed = 0;
  let doorAngle = 0;
  let lastInteriorView = false;
  let lastInteriorVisible = false;

  return {
    group,
    update(dt: number, elapsed: number, state: AircraftAnimState) {
      const wantCutaway = Boolean(state.interiorView);
      const wantVisible = wantCutaway || Boolean(state.insideCamera);
      if (wantVisible !== lastInteriorVisible) {
        lastInteriorVisible = wantVisible;
        interiorGroup.visible = wantVisible;
      }
      if (wantCutaway !== lastInteriorView) {
        lastInteriorView = wantCutaway;
        exteriorDecalsGroup.visible = !wantCutaway;
        hull.material = wantCutaway ? cutawayHullMat : mats.white;
        hull.castShadow = !wantCutaway;
        wingFairing.material = wantCutaway ? cutawayHullMat : mats.white;
        wingFairing.castShadow = !wantCutaway;
      }

      const targetSpeed = state.enginesOn ? 24.0 : 0.0;
      propSpeed += (targetSpeed - propSpeed) * (1 - Math.exp(-3.5 * dt));
      if (propSpeed > 0.02) {
        for (let i = 0; i < propGroups.length; i++) {
          propGroups[i]!.rotation.z += propSpeed * dt;
        }
      }
      const blurOn = propSpeed > 6.0;
      mats.propBlur.opacity = Math.min(0.28, Math.max(0, (propSpeed - 6.0) / 18.0) * 0.28);
      for (let i = 0; i < blurDiscs.length; i++) {
        blurDiscs[i]!.visible = blurOn;
      }

      const targetDoor = state.boardingOpen ? 2.05 : 0.0;
      doorAngle += (targetDoor - doorAngle) * (1 - Math.exp(-6.0 * dt));
      doorPivot.rotation.z = doorAngle;
      doorPivot.visible = doorAngle > 0.06;

      navRig.update(elapsed, state.navLightsOn);
    },
  };
}
