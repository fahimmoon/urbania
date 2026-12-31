import * as THREE from 'three';
import type { MarineOneMaterials } from './materials';

type TrackGeo = <T extends THREE.BufferGeometry>(g: T) => T;

interface ErgonomicSeatOptions {
  width: number;
  floorY: number;
  cushionHeight: number;
  backHeight: number;
  leatherMat: THREE.Material;
  bolsterMat: THREE.Material;
  materials: MarineOneMaterials;
  trackGeo: TrackGeo;
  innerArmrestSide?: 1 | -1;
  facingRear?: boolean;
  compact?: boolean;
}

/**
 * Builds a museum-grade sculpted ergonomic automotive seat:
 * - Contoured beveled thigh cushion + raised side thigh bolsters
 * - Ergonomic S-curved lumbar backrest with quilted center insert & raised torso bolsters
 * - Hard dark-anodized seatback shell & floor-mounted rail pedestal (zero floating!)
 * - Dual polished chrome headrest guide rods + smoothly contoured rounded headrest
 */
function buildErgonomicSeat(opts: ErgonomicSeatOptions): THREE.Group {
  const {
    width,
    floorY,
    cushionHeight,
    backHeight,
    leatherMat,
    bolsterMat,
    materials,
    trackGeo,
    innerArmrestSide,
    facingRear = false,
    compact = false,
  } = opts;

  const seat = new THREE.Group();
  const seatDepth = compact ? 0.34 : 0.44;
  const hw = width * 0.5;
  const centerW = width * 0.62;
  const bolsterW = width * 0.21;

  // 1. Floor-mounted steel seat slide rails & pedestal risers
  const railGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.024, seatDepth * 0.92));
  const riserGeo = trackGeo(new THREE.BoxGeometry(0.038, cushionHeight + 0.02, 0.045));
  for (const sx of [-hw * 0.64, hw * 0.64]) {
    const rail = new THREE.Mesh(railGeo, materials.darkAnodized);
    rail.position.set(sx, floorY + 0.012, 0.02);
    seat.add(rail);

    for (const rz of [-seatDepth * 0.28, seatDepth * 0.26]) {
      const riser = new THREE.Mesh(riserGeo, materials.darkAnodized);
      riser.position.set(sx, floorY + cushionHeight * 0.5 + 0.01, rz);
      seat.add(riser);
    }
  }

  const panY = floorY + cushionHeight;

  // 2. Sculpted beveled seat cushion base (side profile extruded across width)
  const cushionShape = new THREE.Shape();
  cushionShape.moveTo(-seatDepth * 0.46, 0.0);
  cushionShape.lineTo(seatDepth * 0.42, 0.012);
  cushionShape.quadraticCurveTo(seatDepth * 0.52, 0.024, seatDepth * 0.5, 0.068);
  cushionShape.quadraticCurveTo(seatDepth * 0.46, 0.1, seatDepth * 0.28, 0.098);
  cushionShape.lineTo(-seatDepth * 0.38, 0.078);
  cushionShape.quadraticCurveTo(-seatDepth * 0.48, 0.065, -seatDepth * 0.46, 0.0);
  cushionShape.closePath();

  const centerCushionGeo = trackGeo(
    new THREE.ExtrudeGeometry(cushionShape, {
      depth: centerW,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    })
  );
  centerCushionGeo.translate(0, 0, -centerW * 0.5);
  centerCushionGeo.rotateY(-Math.PI / 2);

  const centerCushion = new THREE.Mesh(centerCushionGeo, leatherMat);
  centerCushion.position.set(0, panY, 0.04);
  seat.add(centerCushion);

  // Raised contoured thigh side bolsters flanking cushion center
  const thighBolsterGeo = trackGeo(
    new THREE.ExtrudeGeometry(cushionShape, {
      depth: bolsterW,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
    })
  );
  thighBolsterGeo.translate(0, 0, -bolsterW * 0.5);
  thighBolsterGeo.rotateY(-Math.PI / 2);

  for (const side of [-1, 1]) {
    const tb = new THREE.Mesh(thighBolsterGeo, bolsterMat);
    tb.scale.set(1.0, 1.18, 1.02);
    tb.position.set(side * (centerW * 0.5 + bolsterW * 0.42), panY + 0.004, 0.04);
    seat.add(tb);
  }

  // 3. Ergonomic S-curved reclining backrest group
  const backGroup = new THREE.Group();
  backGroup.position.set(0, panY + 0.065, -seatDepth * 0.34);
  backGroup.rotation.x = compact ? -0.14 : -0.19;
  seat.add(backGroup);

  const backShape = new THREE.Shape();
  backShape.moveTo(-0.048, 0.0);
  backShape.lineTo(0.042, 0.0);
  backShape.quadraticCurveTo(0.068, backHeight * 0.28, 0.052, backHeight * 0.58);
  backShape.quadraticCurveTo(0.042, backHeight * 0.88, 0.016, backHeight);
  backShape.lineTo(-0.036, backHeight);
  backShape.quadraticCurveTo(-0.056, backHeight * 0.72, -0.054, backHeight * 0.32);
  backShape.closePath();

  const centerBackGeo = trackGeo(
    new THREE.ExtrudeGeometry(backShape, {
      depth: centerW,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    })
  );
  centerBackGeo.translate(0, 0, -centerW * 0.5);
  centerBackGeo.rotateY(-Math.PI / 2);
  backGroup.add(new THREE.Mesh(centerBackGeo, leatherMat));

  // Sculpted side torso/shoulder bolsters cradling occupant
  const sideBackGeo = trackGeo(
    new THREE.ExtrudeGeometry(backShape, {
      depth: bolsterW,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
    })
  );
  sideBackGeo.translate(0, 0, -bolsterW * 0.5);
  sideBackGeo.rotateY(-Math.PI / 2);

  for (const side of [-1, 1]) {
    const sb = new THREE.Mesh(sideBackGeo, bolsterMat);
    sb.scale.set(1.0, 0.96, 1.24);
    sb.position.set(side * (centerW * 0.5 + bolsterW * 0.38), 0.01, 0.014);
    backGroup.add(sb);
  }

  // Dark anodized hard shell trim on back of backrest
  const rearShell = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width * 0.84, backHeight * 0.78, 0.018)),
    materials.darkAnodized
  );
  rearShell.position.set(0, backHeight * 0.46, -0.062);
  backGroup.add(rearShell);

  // 4. Dual polished chrome headrest guide rods + smoothly contoured rounded headrest
  if (!compact) {
    const rodGeo = trackGeo(new THREE.CylinderGeometry(0.0075, 0.0075, 0.09, 10));
    for (const rx of [-0.056, 0.056]) {
      const rod = new THREE.Mesh(rodGeo, materials.chrome);
      rod.position.set(rx, backHeight + 0.032, -0.006);
      backGroup.add(rod);
    }

    const hrShape = new THREE.Shape();
    hrShape.moveTo(-0.036, 0.0);
    hrShape.lineTo(0.034, 0.0);
    hrShape.quadraticCurveTo(0.054, 0.035, 0.044, 0.095);
    hrShape.quadraticCurveTo(0.032, 0.128, -0.006, 0.126);
    hrShape.quadraticCurveTo(-0.044, 0.118, -0.044, 0.06);
    hrShape.closePath();

    const hrW = Math.min(0.21, width * 0.46);
    const hrGeo = trackGeo(
      new THREE.ExtrudeGeometry(hrShape, {
        depth: hrW,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.016,
        bevelSegments: 4,
      })
    );
    hrGeo.translate(0, 0, -hrW * 0.5);
    hrGeo.rotateY(-Math.PI / 2);

    const headrest = new THREE.Mesh(hrGeo, bolsterMat);
    headrest.position.set(0, backHeight + 0.042, 0.008);
    headrest.rotation.x = 0.12;
    backGroup.add(headrest);
  }

  // 5. Optional folding captain-chair inner padded armrest
  if (innerArmrestSide) {
    const armShape = new THREE.Shape();
    armShape.moveTo(0, -0.028);
    armShape.lineTo(0.28, -0.024);
    armShape.quadraticCurveTo(0.31, 0.0, 0.28, 0.028);
    armShape.lineTo(0, 0.028);
    armShape.closePath();

    const armGeo = trackGeo(
      new THREE.ExtrudeGeometry(armShape, {
        depth: 0.058,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.01,
        bevelSegments: 2,
      })
    );
    armGeo.translate(0, 0, -0.029);
    armGeo.rotateY(-Math.PI / 2);

    const arm = new THREE.Mesh(armGeo, bolsterMat);
    arm.position.set(innerArmrestSide * (hw + 0.032), panY + 0.21, -seatDepth * 0.24);
    seat.add(arm);
  }

  if (facingRear) {
    seat.rotation.y = Math.PI;
  }

  return seat;
}

/**
 * Builds a complete sculpted 3-spoke automotive steering wheel with steering column,
 * signal/wiper stalks, brushed-titanium spokes, leather hub boss, and center emblem.
 */
function buildSteeringAssembly(
  isCadillac: boolean,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const steer = new THREE.Group();

  // Tilted steering column barrel anchoring cleanly into dashboard binnacle
  const column = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 0.28, 14)),
    materials.darkAnodized
  );
  column.rotation.x = Math.PI / 2 + 0.28;
  column.position.set(0, -0.03, 0.13);
  steer.add(column);

  // Left turn-signal & right wiper/column-shifter stalks
  const stalkGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.009, 0.11, 8));
  stalkGeo.rotateZ(Math.PI / 2);
  for (const sSide of [-1, 1]) {
    const stalk = new THREE.Mesh(stalkGeo, materials.darkAnodized);
    stalk.position.set(sSide * 0.075, -0.01, 0.055);
    stalk.rotation.z = sSide * 0.16;
    steer.add(stalk);
  }

  // Wheel plane group angled ergonomically toward driver
  const wheelPlane = new THREE.Group();
  wheelPlane.rotation.x = 0.28;
  steer.add(wheelPlane);

  const rimR = 0.155;
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(rimR, 0.016, 12, 30)),
    materials.darkAnodized
  );
  wheelPlane.add(rim);

  // Wood or satin-metallic upper rim inlay accent
  if (isCadillac) {
    const woodArc = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(rimR, 0.0172, 10, 18, Math.PI * 0.62)),
      materials.autoWoodTrimMat
    );
    woodArc.rotation.z = Math.PI * 0.19;
    wheelPlane.add(woodArc);
  }

  // Brushed-titanium 3-spoke structural arms
  const spokeH = trackGeo(new THREE.BoxGeometry(rimR * 1.88, 0.024, 0.016));
  const spokeHoriz = new THREE.Mesh(spokeH, materials.brushedTitanium);
  spokeHoriz.position.set(0, -0.01, 0);
  wheelPlane.add(spokeHoriz);

  const spokeV = trackGeo(new THREE.BoxGeometry(0.032, rimR * 0.94, 0.016));
  const spokeVert = new THREE.Mesh(spokeV, materials.brushedTitanium);
  spokeVert.position.set(0, -rimR * 0.48, 0);
  wheelPlane.add(spokeVert);

  // Sculpted airbag center hub boss
  const hubBoss = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.052, 0.058, 0.038, 18)),
    materials.autoInteriorMat
  );
  hubBoss.rotation.x = Math.PI / 2;
  hubBoss.position.z = -0.008;
  wheelPlane.add(hubBoss);

  const hubRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.044, 0.004, 8, 18)),
    materials.chrome
  );
  hubRing.position.z = -0.026;
  wheelPlane.add(hubRing);

  if (isCadillac) {
    const badge = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.048, 0.024)),
      materials.cadillacCrestMat
    );
    badge.position.z = -0.029;
    badge.rotation.y = Math.PI;
    wheelPlane.add(badge);
  } else {
    const bowtie = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.036, 0.012, 0.006)),
      materials.chrome
    );
    bowtie.position.z = -0.028;
    wheelPlane.add(bowtie);
  }

  return steer;
}

/**
 * Builds an interior rear-view mirror on a roof stalk plus dual folding sun visors.
 */
function buildOverheadHeader(
  roofY: number,
  visorZ: number,
  mirrorZ: number,
  halfSpan: number,
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const g = new THREE.Group();

  // Rear-view mirror housing + subtle reflective mirror glass + roof stalk
  const rvHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.21, 0.052, 0.024)),
    materials.darkAnodized
  );
  rvHousing.position.set(0, roofY - 0.115, mirrorZ);
  g.add(rvHousing);

  const rvGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.194, 0.04)),
    materials.chrome
  );
  rvGlass.position.set(0, roofY - 0.115, mirrorZ - 0.013);
  rvGlass.rotation.y = Math.PI;
  g.add(rvGlass);

  const rvStalk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.009, 0.011, 0.095, 8)),
    materials.darkAnodized
  );
  rvStalk.position.set(0, roofY - 0.062, mirrorZ + 0.014);
  rvStalk.rotation.x = 0.28;
  g.add(rvStalk);

  // Twin upholstered folding sun visors tucked neatly along front roof header
  const visorGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.018, 0.13));
  for (const side of [-1, 1]) {
    const visor = new THREE.Mesh(visorGeo, materials.headlinerMat);
    visor.position.set(side * (halfSpan * 0.52), roofY - 0.042, visorZ);
    visor.rotation.x = 0.22;
    g.add(visor);
  }

  // Overhead front map-light console with twin warm dome lenses
  const mapConsole = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, 0.028, 0.22)),
    materials.darkAnodized
  );
  mapConsole.position.set(0, roofY - 0.016, visorZ - 0.1);
  g.add(mapConsole);

  const domeLensGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.008, 0.036));
  for (const lx of [-0.048, 0.048]) {
    const lens = new THREE.Mesh(domeLensGeo, materials.cabinGlow);
    lens.position.set(lx, roofY - 0.031, visorZ - 0.12);
    g.add(lens);
  }

  return g;
}

/**
 * ============================================================================
 * 1. THE BEAST — PRESIDENTIAL STATE CAR BESPOKE EXECUTIVE INTERIOR
 * ============================================================================
 */
function buildLimousineInterior(
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const cabin = new THREE.Group();
  cabin.name = 'TheBeast_ExecutiveInterior';

  const floorY = 0.72;
  const roofY = 1.56;

  // --- A. Sealed Full-Depth Carpeted Floor, Firewall, Rear Bulkhead, Inner Door Cards & Suede Headliner ---
  const floorDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.76, 0.045, 3.04)),
    materials.cabinCarpetMat
  );
  floorDeck.position.set(0, floorY - 0.015, -0.4);
  cabin.add(floorDeck);

  // Solid front firewall & rear trunk bulkhead sealing both ends of the hollowed lower body tub
  const firewall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.76, 0.48, 0.06)),
    materials.autoInteriorMat
  );
  firewall.position.set(0, 0.94, 1.09);
  cabin.add(firewall);

  const rearBulkhead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.76, 0.48, 0.06)),
    materials.autoInteriorMat
  );
  rearBulkhead.position.set(0, 0.94, -1.91);
  cabin.add(rearBulkhead);

  // Rear parcel shelf sealing smoothly under the rear sloped window
  const parcelShelf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.66, 0.04, 0.46)),
    materials.autoInteriorMat
  );
  parcelShelf.position.set(0, 1.14, -1.7);
  cabin.add(parcelShelf);

  // Alcantara suede roof headliner + rear overhead executive dome lamp
  const headliner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.32, 0.024, 1.84)),
    materials.headlinerMat
  );
  headliner.position.set(0, roofY, -0.44);
  cabin.add(headliner);

  const rearDome = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.016, 0.085)),
    materials.cabinGlow
  );
  rearDome.position.set(0, roofY - 0.015, -0.84);
  cabin.add(rearDome);

  cabin.add(buildOverheadHeader(roofY, 0.52, 0.6, 0.64, materials, trackGeo));

  // Full-height sculpted inner door cards (seals from floor all the way up to beltline sill!)
  for (const side of [-1, 1] as const) {
    const doorCard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.085, 0.46, 3.04)),
      materials.autoInteriorMat
    );
    doorCard.position.set(side * 0.875, 0.945, -0.4);
    cabin.add(doorCard);

    const doorWood = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.024, 0.052, 2.74)),
      materials.autoWoodTrimMat
    );
    doorWood.position.set(side * 0.825, 1.11, -0.36);
    cabin.add(doorWood);

    const doorArmrest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.082, 0.048, 2.62)),
      materials.executiveLeatherMat
    );
    doorArmrest.position.set(side * 0.805, 1.015, -0.36);
    cabin.add(doorArmrest);

    // Chrome interior door release pulls (front & rear bays)
    for (const pz of [0.56, -0.48]) {
      const pull = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.016, 0.022, 0.095)),
        materials.chrome
      );
      pull.position.set(side * 0.822, 1.095, pz);
      cabin.add(pull);
    }

    // Subtle warm executive indirect C-pillar reading sconce in rear lounge
    const sconce = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.02, 0.09, 0.032)),
      materials.cabinGlow
    );
    sconce.position.set(side * 0.72, 1.4, -1.04);
    cabin.add(sconce);
  }

  // --- B. Sculpted Multi-Tier Cadillac Dashboard & Chauffeur Cockpit ---
  const dashLower = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.6, 0.24, 0.34)),
    materials.autoInteriorMat
  );
  dashLower.position.set(0, 1.01, 0.92);
  cabin.add(dashLower);

  const dashUpperCowl = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.56, 0.065, 0.42)),
    materials.autoInteriorMat
  );
  dashUpperCowl.position.set(0, 1.145, 0.89);
  cabin.add(dashUpperCowl);

  // Full-width hand-rubbed burled walnut dash fascia
  const dashWood = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.52, 0.068, 0.032)),
    materials.autoWoodTrimMat
  );
  dashWood.position.set(0, 1.09, 0.742);
  cabin.add(dashWood);

  // Hooded driver digital instrument binnacle + glowing Cadillac gauge screen
  const binnacleHood = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.095, 0.16)),
    materials.autoInteriorMat
  );
  binnacleHood.position.set(0.39, 1.18, 0.78);
  cabin.add(binnacleHood);

  const gaugeScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.35, 0.09)),
    materials.cockpitScreen
  );
  gaugeScreen.position.set(0.39, 1.165, 0.715);
  gaugeScreen.rotation.y = Math.PI;
  gaugeScreen.rotation.x = 0.14;
  cabin.add(gaugeScreen);

  // Curved center infotainment & convoy camera display with chrome bezel
  const infoBezel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.3, 0.14, 0.028)),
    materials.chrome
  );
  infoBezel.position.set(0, 1.145, 0.732);
  infoBezel.rotation.x = -0.18;
  cabin.add(infoBezel);

  const infoScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.275, 0.118)),
    materials.mdtScreenMat
  );
  infoScreen.position.set(0, 1.145, 0.716);
  infoScreen.rotation.y = Math.PI;
  infoScreen.rotation.x = 0.18;
  cabin.add(infoScreen);

  // Chrome-ringed HVAC vents flanking center stack & outer dash corners
  const ventGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.044, 0.022));
  for (const vx of [-0.62, -0.22, 0.22, 0.64]) {
    const vent = new THREE.Mesh(ventGeo, materials.brushedTitanium);
    vent.position.set(vx, 1.1, 0.735);
    cabin.add(vent);
  }

  // Sculpted 3-spoke Cadillac steering wheel + column + stalks (left-hand drive +X)
  const steer = buildSteeringAssembly(true, materials, trackGeo);
  steer.position.set(0.39, 1.15, 0.56);
  cabin.add(steer);

  // Front burled-walnut center console + leather armrest + chrome shift selector + cup holders
  const frontConsole = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.36, 0.82)),
    materials.autoInteriorMat
  );
  frontConsole.position.set(0, 0.9, 0.42);
  cabin.add(frontConsole);

  const frontConsoleTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.024, 0.44)),
    materials.autoWoodTrimMat
  );
  frontConsoleTop.position.set(0, 1.09, 0.56);
  cabin.add(frontConsoleTop);

  const frontArmLid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.25, 0.048, 0.36)),
    materials.executiveLeatherMat
  );
  frontArmLid.position.set(0, 1.105, 0.18);
  cabin.add(frontArmLid);

  const shifter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.012, 0.095, 10)),
    materials.chrome
  );
  shifter.position.set(0.04, 1.14, 0.56);
  shifter.rotation.x = 0.16;
  cabin.add(shifter);

  const shiftKnob = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.042, 0.026, 0.036)),
    materials.darkAnodized
  );
  shiftKnob.position.set(0.04, 1.185, 0.57);
  cabin.add(shiftKnob);

  // Twin sculpted front Chauffeur & Protection Detail captain seats
  for (const sx of [-0.41, 0.41]) {
    const frontSeat = buildErgonomicSeat({
      width: 0.47,
      floorY,
      cushionHeight: 0.145,
      backHeight: 0.43,
      leatherMat: materials.executiveLeatherMat,
      bolsterMat: materials.interiorLeather,
      materials,
      trackGeo,
    });
    frontSeat.position.set(sx, 0, 0.34);
    cabin.add(frontSeat);
  }

  // --- C. Armored Presidential Privacy Partition Bulkhead + Electrochromic Glass Divider ---
  const partLower = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.7, 0.47, 0.085)),
    materials.autoInteriorMat
  );
  partLower.position.set(0, 0.955, -0.04);
  cabin.add(partLower);

  const partWood = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.56, 0.18, 0.022)),
    materials.autoWoodTrimMat
  );
  partWood.position.set(0, 1.09, -0.084);
  cabin.add(partWood);

  // Golden Presidential Seal crest mounted centrally on rear-facing partition cabinet
  const partSeal = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.072, 24)),
    materials.sealDecal
  );
  partSeal.position.set(0, 1.09, -0.098);
  partSeal.rotation.y = Math.PI;
  cabin.add(partSeal);

  // Framed electrochromic privacy divider glass rising to headliner
  const divTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.032, 0.044)),
    materials.darkAnodized
  );
  divTop.position.set(0, 1.54, -0.04);
  cabin.add(divTop);

  for (const dx of [-0.71, 0.71]) {
    const divPost = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.045, 0.36, 0.044)),
      materials.darkAnodized
    );
    divPost.position.set(dx, 1.36, -0.04);
    divPost.rotation.z = dx > 0 ? 0.24 : -0.24;
    cabin.add(divPost);
  }

  const divGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.34, 0.34)),
    materials.cabinWindowGlass
  );
  divGlass.position.set(0, 1.36, -0.04);
  cabin.add(divGlass);

  // --- D. Presidential Rear Executive Club Lounge (Jump Seats + Quilted Captain Chairs + Sat-Phone Console) ---
  // Twin rear-facing diplomatic folding jump seats tucked cleanly against partition
  for (const jx of [-0.4, 0.4]) {
    const jumpSeat = buildErgonomicSeat({
      width: 0.42,
      floorY,
      cushionHeight: 0.135,
      backHeight: 0.38,
      leatherMat: materials.executiveLeatherMat,
      bolsterMat: materials.interiorLeather,
      materials,
      trackGeo,
      facingRear: true,
      compact: true,
    });
    jumpSeat.position.set(jx, 0, -0.26);
    cabin.add(jumpSeat);
  }

  // Twin ultra-plush Presidential Rear Lounge Captain Chairs
  for (const rx of [-0.44, 0.44]) {
    const rearChair = buildErgonomicSeat({
      width: 0.49,
      floorY,
      cushionHeight: 0.155,
      backHeight: 0.45,
      leatherMat: materials.executiveLeatherMat,
      bolsterMat: materials.interiorLeather,
      materials,
      trackGeo,
    });
    rearChair.position.set(rx, 0, -1.16);
    cabin.add(rearChair);
  }

  // Presidential Rear Center Burled-Walnut Executive Console + Secure Satellite Telephone + Cup Holders
  const rearConsole = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.44, 0.56)),
    materials.autoInteriorMat
  );
  rearConsole.position.set(0, 0.94, -1.18);
  cabin.add(rearConsole);

  const rearConsoleWood = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.3, 0.026, 0.54)),
    materials.autoWoodTrimMat
  );
  rearConsoleWood.position.set(0, 1.168, -1.18);
  cabin.add(rearConsoleWood);

  // Sculpted secure Presidential satellite telephone handset resting on cradle
  const phoneCradle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.085, 0.022, 0.2)),
    materials.darkAnodized
  );
  phoneCradle.position.set(0, 1.188, -1.24);
  cabin.add(phoneCradle);

  const handsetBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.042, 0.026, 0.175)),
    materials.obsidianPaint
  );
  handsetBar.position.set(0, 1.212, -1.24);
  cabin.add(handsetBar);

  for (const ez of [-1.31, -1.17]) {
    const earpiece = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.026, 0.024, 0.022, 12)),
      materials.obsidianPaint
    );
    earpiece.position.set(0, 1.202, ez);
    cabin.add(earpiece);
  }

  // Dual brass-rimmed crystal cup holders on forward rear console deck
  const cupRingGeo = trackGeo(new THREE.TorusGeometry(0.036, 0.005, 8, 18));
  cupRingGeo.rotateX(Math.PI / 2);
  for (const cx of [-0.068, 0.068]) {
    const ring = new THREE.Mesh(cupRingGeo, materials.goldTrim);
    ring.position.set(cx, 1.184, -0.99);
    cabin.add(ring);

    const well = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.033, 0.033, 0.014, 14)),
      materials.intakeDark
    );
    well.position.set(cx, 1.176, -0.99);
    cabin.add(well);
  }

  return cabin;
}

/**
 * ============================================================================
 * 2 & 3. SECRET SERVICE ARMORED SUBURBANS (LEAD COMMAND & CAT / WHCA ROADRUNNER)
 * ============================================================================
 */
function buildSuburbanInterior(
  variant: 'lead-suv' | 'cat-suv',
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  const cabin = new THREE.Group();
  cabin.name = variant === 'lead-suv' ? 'LeadSUV_CommandInterior' : 'CatSUV_TacticalInterior';

  const floorY = 0.87;
  const roofY = 1.835;

  // --- A. Sealed Full-Depth Heavy-Duty Cabin Floor, Firewall, Rear Tailgate Wall & Door Cards ---
  const floorDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.78, 0.045, 3.68)),
    materials.cabinCarpetMat
  );
  floorDeck.position.set(0, floorY - 0.015, -0.8);
  cabin.add(floorDeck);

  // Solid front firewall & rear inner tailgate bulkhead sealing the hollowed Suburban tub completely
  const firewall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.78, 0.5, 0.06)),
    materials.autoInteriorMat
  );
  firewall.position.set(0, 1.11, 1.02);
  cabin.add(firewall);

  const tailgateInner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.78, 0.5, 0.06)),
    materials.autoInteriorMat
  );
  tailgateInner.position.set(0, 1.11, -2.63);
  cabin.add(tailgateInner);

  const headliner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.024, 2.88)),
    materials.headlinerMat
  );
  headliner.position.set(0, roofY, -0.92);
  cabin.add(headliner);

  // Mid & rear overhead dome lights
  for (const dz of [-0.62, -1.68]) {
    const dome = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.016, 0.075)),
      materials.cabinGlow
    );
    dome.position.set(0, roofY - 0.015, dz);
    cabin.add(dome);
  }

  cabin.add(buildOverheadHeader(roofY, 0.56, 0.63, 0.68, materials, trackGeo));

  // Full-height sculpted inner door cards & cargo side walls (seals floor all the way to window sill!)
  for (const side of [-1, 1] as const) {
    const sideWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.085, 0.49, 3.68)),
      materials.autoInteriorMat
    );
    sideWall.position.set(side * 0.89, 1.11, -0.8);
    cabin.add(sideWall);

    const sideTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.02, 0.036, 2.45)),
      materials.brushedTitanium
    );
    sideTrim.position.set(side * 0.84, 1.29, -0.22);
    cabin.add(sideTrim);

    const armrest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.048, 2.25)),
      materials.tacticalLeatherMat
    );
    armrest.position.set(side * 0.818, 1.18, -0.2);
    cabin.add(armrest);

    for (const pz of [0.54, -0.46]) {
      const pull = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.016, 0.022, 0.095)),
        materials.chrome
      );
      pull.position.set(side * 0.835, 1.268, pz);
      cabin.add(pull);
    }
  }

  // --- B. Chevy Suburban Tactical Command Dashboard, Steering Assembly & MDT Swivel Console ---
  const dashBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.64, 0.27, 0.34)),
    materials.autoInteriorMat
  );
  dashBase.position.set(0, 1.19, 0.89);
  cabin.add(dashBase);

  const dashTopPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.6, 0.068, 0.4)),
    materials.tacticalLeatherMat
  );
  dashTopPad.position.set(0, 1.345, 0.86);
  cabin.add(dashTopPad);

  const dashTrimBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.56, 0.024, 0.024)),
    materials.brushedTitanium
  );
  dashTrimBar.position.set(0, 1.28, 0.715);
  cabin.add(dashTrimBar);

  // Hooded driver digital instrument cluster + glowing display
  const binnacle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.44, 0.11, 0.16)),
    materials.autoInteriorMat
  );
  binnacle.position.set(0.4, 1.39, 0.76);
  cabin.add(binnacle);

  const gaugeScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.36, 0.098)),
    materials.cockpitScreen
  );
  gaugeScreen.position.set(0.4, 1.375, 0.695);
  gaugeScreen.rotation.y = Math.PI;
  gaugeScreen.rotation.x = 0.14;
  cabin.add(gaugeScreen);

  // Factory Suburban center touchscreen above tactical console
  const centerScreenFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.15, 0.026)),
    materials.darkAnodized
  );
  centerScreenFrame.position.set(0, 1.355, 0.71);
  cabin.add(centerScreenFrame);

  const centerScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.255, 0.128)),
    materials.mdtScreenMat
  );
  centerScreen.position.set(0, 1.355, 0.695);
  centerScreen.rotation.y = Math.PI;
  cabin.add(centerScreen);

  // Sculpted 3-spoke Suburban steering wheel + column + stalks
  const steer = buildSteeringAssembly(false, materials, trackGeo);
  steer.position.set(0.4, 1.35, 0.56);
  cabin.add(steer);

  // Heavy-duty Secret Service steel tactical center console with radio stack + articulated MDT laptop!
  const tacConsole = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.43, 0.88)),
    materials.darkAnodized
  );
  tacConsole.position.set(0, 1.09, 0.36);
  cabin.add(tacConsole);

  // Illuminated VHF/UHF encrypted tactical radio head & siren controller panel
  const radioFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.22, 0.12)),
    materials.cockpitScreen
  );
  radioFace.position.set(0, 1.308, 0.54);
  radioFace.rotation.x = -Math.PI / 2 + 0.22;
  cabin.add(radioFace);

  const consoleArmrest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.27, 0.055, 0.34)),
    materials.tacticalLeatherMat
  );
  consoleArmrest.position.set(0, 1.32, 0.12);
  cabin.add(consoleArmrest);

  // Articulated billet-aluminum swivel pedestal holding ruggedized Secret Service MDT display
  const mdtPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.02, 0.22, 10)),
    materials.brushedTitanium
  );
  mdtPost.position.set(-0.08, 1.37, 0.54);
  cabin.add(mdtPost);

  const mdtGroup = new THREE.Group();
  mdtGroup.position.set(-0.06, 1.47, 0.52);
  mdtGroup.rotation.y = 0.24;
  mdtGroup.rotation.x = -0.18;
  cabin.add(mdtGroup);

  const mdtChassis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.3, 0.21, 0.028)),
    materials.tacticalPolymer
  );
  mdtGroup.add(mdtChassis);

  const mdtDisplay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.268, 0.176)),
    materials.mdtScreenMat
  );
  mdtDisplay.position.z = -0.016;
  mdtDisplay.rotation.y = Math.PI;
  mdtGroup.add(mdtDisplay);

  // Sculpted front tactical captain bucket seats (Driver & Command Officer)
  for (const side of [-1, 1] as const) {
    const frontSeat = buildErgonomicSeat({
      width: 0.48,
      floorY,
      cushionHeight: 0.165,
      backHeight: 0.5,
      leatherMat: materials.tacticalLeatherMat,
      bolsterMat: materials.autoInteriorMat,
      materials,
      trackGeo,
    });
    frontSeat.position.set(side * 0.43, 0, 0.3);
    cabin.add(frontSeat);
  }

  // --- C. Second-Row Secret Service Agent Captain Chairs + Rear Center Tactical Console ---
  for (const side of [-1, 1] as const) {
    const row2Seat = buildErgonomicSeat({
      width: 0.47,
      floorY,
      cushionHeight: 0.165,
      backHeight: 0.49,
      leatherMat: materials.tacticalLeatherMat,
      bolsterMat: materials.autoInteriorMat,
      materials,
      trackGeo,
      innerArmrestSide: (side > 0 ? -1 : 1) as 1 | -1,
    });
    row2Seat.position.set(side * 0.44, 0, -0.74);
    cabin.add(row2Seat);
  }

  const row2Console = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.39, 0.48)),
    materials.darkAnodized
  );
  row2Console.position.set(0, 1.065, -0.72);
  cabin.add(row2Console);

  // --- D. Variant-Specific Third Row & Rear Cargo Bay ---
  if (variant === 'lead-suv') {
    // LEAD COMMAND SUV: Sculpted 3-seat 3rd-row bench + armored rear tactical vault drawer + Pelican gear
    for (const bx of [-0.46, 0.0, 0.46]) {
      const benchUnit = buildErgonomicSeat({
        width: 0.44,
        floorY,
        cushionHeight: 0.16,
        backHeight: 0.47,
        leatherMat: materials.tacticalLeatherMat,
        bolsterMat: materials.autoInteriorMat,
        materials,
        trackGeo,
      });
      benchUnit.position.set(bx, 0, -1.62);
      cabin.add(benchUnit);
    }

    // Rear cargo armored steel equipment drawer vault with twin brushed-titanium T-handles
    const vault = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.42, 0.46, 0.62)),
      materials.darkAnodized
    );
    vault.position.set(0, floorY + 0.23, -2.26);
    cabin.add(vault);

    const vaultTopMat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.36, 0.018, 0.56)),
      materials.tacticalPolymer
    );
    vaultTopMat.position.set(0, floorY + 0.465, -2.26);
    cabin.add(vaultTopMat);

    for (const hx of [-0.34, 0.34]) {
      const drawerSeam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.62, 0.36, 0.014)),
        materials.tacticalRimMat
      );
      drawerSeam.position.set(hx, floorY + 0.23, -2.572);
      cabin.add(drawerSeam);

      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.022, 0.026)),
        materials.brushedTitanium
      );
      handle.position.set(hx, floorY + 0.28, -2.585);
      cabin.add(handle);
    }

    // Strapped tactical gear case atop cargo vault
    const cargoCase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.16, 0.34)),
      materials.tacticalPolymer
    );
    cargoCase.position.set(-0.3, floorY + 0.55, -2.24);
    cabin.add(cargoCase);
  } else {
    // REAR CAT / WHCA COUNTERMEASURES ("ROADRUNNER") SUV:
    // Full 19-inch Electronic Warfare / SATCOM Server Rack with dual-sided glowing telemetry blades,
    // billet rack rails, roof-feed RF coax conduit, top operator monitor, fire extinguisher & Pelican case!
    const rackGroup = new THREE.Group();
    rackGroup.position.set(0, floorY, -1.94);
    cabin.add(rackGroup);

    // Shock-isolated steel base plinth
    const rackPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.28, 0.055, 0.78)),
      materials.tacticalRimMat
    );
    rackPlinth.position.y = 0.028;
    rackGroup.add(rackPlinth);

    // Main 19-inch anodized server cabinet enclosure (full height on deepened floorY = 0.87)
    const rackBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.22, 0.78, 0.7)),
      materials.darkAnodized
    );
    rackBody.position.y = 0.445;
    rackGroup.add(rackBody);

    // Illuminated 6-blade EW / WHCA telemetry & oscilloscope server faces (rear + front operator faces)
    const rackFaceGeo = trackGeo(new THREE.PlaneGeometry(1.12, 0.7));
    const rearFace = new THREE.Mesh(rackFaceGeo, materials.serverRackMat);
    rearFace.position.set(0, 0.445, -0.354);
    rearFace.rotation.y = Math.PI;
    rackGroup.add(rearFace);

    const frontFace = new THREE.Mesh(rackFaceGeo, materials.serverRackMat);
    frontFace.position.set(0, 0.445, 0.354);
    rackGroup.add(frontFace);

    // Extruded brushed-titanium vertical rack rails & protective front/rear grab handles
    const rackPostGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.8, 0.036));
    const grabBarGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.66, 10));
    for (const sx of [-0.59, 0.59]) {
      for (const sz of [-0.34, 0.34]) {
        const post = new THREE.Mesh(rackPostGeo, materials.brushedTitanium);
        post.position.set(sx, 0.445, sz);
        rackGroup.add(post);
      }

      const rearGrab = new THREE.Mesh(grabBarGeo, materials.chrome);
      rearGrab.position.set(sx * 0.94, 0.445, -0.382);
      rackGroup.add(rearGrab);
    }

    // Thick vertical RF coaxial roof-feed trunk connecting server rack up to roof SATCOM domes
    for (const cx of [-0.14, 0.14]) {
      const coax = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.24, 12)),
        materials.darkAnodized
      );
      coax.position.set(cx, 0.86, 0.08);
      rackGroup.add(coax);
    }

    // Secondary tactical spectrum monitor mounted atop forward-left corner of EW rack
    const rearMonFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.34, 0.21, 0.028)),
      materials.tacticalPolymer
    );
    rearMonFrame.position.set(0.32, 0.88, 0.22);
    rearMonFrame.rotation.x = -0.14;
    rackGroup.add(rearMonFrame);

    const rearMonScreen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.3, 0.176)),
      materials.mdtScreenMat
    );
    rearMonScreen.position.set(0.32, 0.88, 0.236);
    rearMonScreen.rotation.x = -0.14;
    rackGroup.add(rearMonScreen);

    // Side-wall tactical red fire extinguisher bottle (+X cargo wall) & strapped Pelican kit (-X wall)
    const extCylinder = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.34, 14)),
      materials.bladeTipRed
    );
    extCylinder.position.set(0.72, floorY + 0.3, -1.46);
    cabin.add(extCylinder);

    const extValve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 0.06, 10)),
      materials.chrome
    );
    extValve.position.set(0.72, floorY + 0.49, -1.46);
    cabin.add(extValve);

    const sidePelican = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.26, 0.44)),
      materials.tacticalPolymer
    );
    sidePelican.position.set(-0.72, floorY + 0.18, -1.5);
    cabin.add(sidePelican);
  }

  return cabin;
}

/**
 * Entry point returning the complete sculpted 3D interior cabin for each Presidential Motorcade vehicle.
 */
export function buildVehicleInteriorCabin(
  kind: 'limo' | 'lead-suv' | 'cat-suv',
  materials: MarineOneMaterials,
  trackGeo: TrackGeo
): THREE.Group {
  if (kind === 'limo') {
    return buildLimousineInterior(materials, trackGeo);
  }
  return buildSuburbanInterior(kind, materials, trackGeo);
}
