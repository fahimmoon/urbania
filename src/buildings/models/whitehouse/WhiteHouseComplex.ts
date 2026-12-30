import * as THREE from 'three';
import { optimizeStaticGroup } from '../../../assets/GeometryOptimizer';
import { optimizeStaticGroup as batchStaticComplex } from '../../../game/utils/StaticBatcher';
import { createMarineOneHelicopter } from '../../../game/vehicles/MarineOneHelicopter';
import { createSecretServiceSuburban } from '../../../game/vehicles/SecretServiceSuburban';
import { createPresidentialLimousine } from '../../../game/vehicles/TheBeastLimousine';
import { URBANIA_THEME, type ThemePreset } from '../../../theme/UrbaniaTheme';
import { buildEastWingAndKennedyGarden } from './EastWingAndKennedyGarden';
import { buildExecutiveResidence } from './ExecutiveResidence';
import { COMPLEX_FOUNTAIN_Z, buildNorthAndSouthGrounds } from './NorthAndSouthGrounds';
import {
  WhiteHouseSecurityController,
  createCornerOverwatchTower,
  createPedestrianSecurityCheckpoint,
  createPerimeterCctvNetwork,
  createRooftopOverwatchPost,
  createSecurityGuard,
  createVehicleSecurityCheckpoint,
  getSecurityMaterials,
} from './SecurityCheckpoints';
import { buildWestWingAndRoseGarden } from './WestWingAndRoseGarden';
import { getWhiteHouseMaterials } from './WhiteHouseMaterials';

/**
 * Modular coordinator for `civic_town_hall_01`: Real White House Complex (78.0m W x 56.0m D).
 */
export function createWhiteHouseComplex(
  theme: ThemePreset = URBANIA_THEME,
  options?: { includeHelipadMarineOne?: boolean; includeParkedVehicles?: boolean },
): THREE.Group {
  const mats = getWhiteHouseMaterials(theme);
  const raw = new THREE.Group();
  raw.name = 'civic_town_hall_01_raw';

  buildNorthAndSouthGrounds(raw, mats);
  buildExecutiveResidence(raw, mats);
  buildWestWingAndRoseGarden(raw, mats);
  buildEastWingAndKennedyGarden(raw, mats);

  // Merge static meshes by shared material + 1 batched dark sepia-charcoal ink outline
  const inkPositions: number[] = [];
  const tempV = new THREE.Vector3();
  raw.updateMatrixWorld(true);
  raw.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.userData['outline'] === true) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 24);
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

  const optimized = optimizeStaticGroup(raw);
  optimized.name = 'civic_town_hall_01';

  raw.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
    }
  });

  if (inkPositions.length > 0) {
    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
    const inkLines = new THREE.LineSegments(inkGeo, mats.inkLine);
    inkLines.castShadow = false;
    inkLines.receiveShadow = false;
    optimized.add(inkLines);
  }

  // Dynamic animated meshes (added post-merge so they animate with zero allocations)
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xeef7fc,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.78, 28), rippleMat);
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.set(0, 0.348, COMPLEX_FOUNTAIN_Z);
  rippleRing.userData['dynamic'] = true;
  optimized.add(rippleRing);
  optimized.userData['rippleRing'] = rippleRing;

  // Southeast Fountain Plaza animated ripple rings & vertical water-plume shimmer
  const seRipples: THREE.Mesh[] = [];
  for (let r = 0; r < 2; r++) {
    const seRipMat = new THREE.MeshBasicMaterial({
      color: 0xeef7fc,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const seRip = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 24), seRipMat);
    seRip.rotation.x = -Math.PI / 2;
    seRip.position.set(-25.5, 0.305, -20.2);
    seRip.userData['dynamic'] = true;
    optimized.add(seRip);
    seRipples.push(seRip);
  }
  const sePlume = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 8), mats.waterJet);
  sePlume.position.set(-25.5, 1.24, -20.2);
  sePlume.userData['dynamic'] = true;
  optimized.add(sePlume);

  // Blinking red aviation warning beacon at apex of NE Security Command satcom radome
  const radomeBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff2e2e,
    emissive: 0xff2e2e,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const radomeBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), radomeBeaconMat);
  radomeBeacon.position.set(-31.8, 4.97, 21.8);
  radomeBeacon.userData['dynamic'] = true;
  optimized.add(radomeBeacon);

  // Animated 3-Layer Eternal Flame (rising 0.65m above brazier at (-31.1, 1.06, -12.8)) & Reflecting Pool shimmer bands
  const flameOuterMat = new THREE.MeshStandardMaterial({
    color: 0xff7b00,
    emissive: 0xff6a00,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 10), flameOuterMat);
  flameOuter.position.set(-31.1, 1.385, -12.8);
  flameOuter.userData['dynamic'] = true;
  optimized.add(flameOuter);

  const flameMidMat = new THREE.MeshStandardMaterial({
    color: 0xffbe0b,
    emissive: 0xffb703,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });
  const flameMid = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 9), flameMidMat);
  flameMid.position.set(-31.1, 1.3, -12.8);
  flameMid.userData['dynamic'] = true;
  optimized.add(flameMid);

  const flameInnerMat = new THREE.MeshStandardMaterial({
    color: 0xfff6cc,
    emissive: 0xfff3b0,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.3, 8), flameInnerMat);
  flameInner.position.set(-31.1, 1.21, -12.8);
  flameInner.userData['dynamic'] = true;
  optimized.add(flameInner);

  const shimmerBands: THREE.Mesh[] = [];
  for (const sz of [-13.15, -12.45]) {
    const shMat = new THREE.MeshBasicMaterial({
      color: 0xc2eef5,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    const shBand = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 0.24), shMat);
    shBand.rotation.x = -Math.PI / 2;
    shBand.position.set(-27.7, 0.168, sz);
    shBand.userData['dynamic'] = true;
    optimized.add(shBand);
    shimmerBands.push(shBand);
  }

  const windsockGroup = new THREE.Group();
  windsockGroup.position.set(5.2, 0, -21.2);
  const wMast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.0, 8), mats.limestone);
  wMast.position.y = 1.5;
  windsockGroup.add(wMast);

  const sockPivot = new THREE.Group();
  sockPivot.position.set(0, 2.95, 0);
  sockPivot.userData['dynamic'] = true;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 - i * 0.022, 0.16 - i * 0.022, 0.24, 8),
      i % 2 === 0 ? mats.windsockOrange : mats.markingWhite,
    );
    seg.rotation.z = -Math.PI / 2;
    seg.position.set(0.14 + i * 0.24, 0, 0);
    sockPivot.add(seg);
  }
  windsockGroup.add(sockPivot);
  optimized.add(windsockGroup);
  optimized.userData['windsock'] = sockPivot;

  // Functional Walk-Through Metal Detectors, Animated Vehicle Barriers & Uniformed Guards
  const secMats = getSecurityMaterials(theme);
  const secCtrl = new WhiteHouseSecurityController(secMats);
  secCtrl.seFountainRipples = seRipples;
  secCtrl.seFountainPlume = sePlume;
  secCtrl.radomeBeaconMat = radomeBeaconMat;
  secCtrl.eternalFlameOuter = flameOuter;
  secCtrl.eternalFlameMid = flameMid;
  secCtrl.eternalFlameInner = flameInner;
  secCtrl.memorialShimmerBands = shimmerBands;

  // Instanced vertical anti-climb fence pickets, spear finials & intrusion sensor LEDs (added post-merge)
  const picketList = raw.userData['fencePickets'] as [number, number][] | undefined;
  if (picketList && picketList.length > 0) {
    const pGeo = new THREE.BoxGeometry(0.045, 2.0, 0.045);
    const fGeo = new THREE.ConeGeometry(0.036, 0.18, 4);
    const pInst = new THREE.InstancedMesh(pGeo, mats.wroughtIron, picketList.length);
    const fInst = new THREE.InstancedMesh(fGeo, mats.wroughtIron, picketList.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < picketList.length; i++) {
      const [px, pz] = picketList[i]!;
      dummy.position.set(px, 1.92, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, 3.01, pz);
      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.updateMatrix();
      fInst.setMatrixAt(i, dummy.matrix);
    }
    pInst.instanceMatrix.needsUpdate = true;
    fInst.instanceMatrix.needsUpdate = true;
    pInst.castShadow = true;
    optimized.add(pInst);
    optimized.add(fInst);
  }

  const sensorLedList = raw.userData['fenceSensorLeds'] as [number, number, number][] | undefined;
  if (sensorLedList && sensorLedList.length > 0) {
    const sLedMat = new THREE.MeshStandardMaterial({
      color: 0x2ecc71,
      emissive: 0x2ecc71,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    });
    const sLedInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), sLedMat, sensorLedList.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < sensorLedList.length; i++) {
      const [sx, sy, sz] = sensorLedList[i]!;
      dummy.position.set(sx, sy, sz);
      dummy.updateMatrix();
      sLedInst.setMatrixAt(i, dummy.matrix);
    }
    sLedInst.instanceMatrix.needsUpdate = true;
    optimized.add(sLedInst);
    secCtrl.fenceSensorLedInst = sLedInst;
  }

  // Gentle animated ripple ring for SW Children's Garden Lily-Pad Pond
  const pondRipMat = new THREE.MeshBasicMaterial({
    color: 0xeef7fc,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const pondRipple = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 20), pondRipMat);
  pondRipple.rotation.x = -Math.PI / 2;
  pondRipple.position.set(33.3, 0.098, -19.8);
  pondRipple.userData['dynamic'] = true;
  optimized.add(pondRipple);
  secCtrl.pondRippleRing = pondRipple;

  const pedConfigs: [string, number, number, number, number][] = [
    ['east_ped', -38.4, 17.9, -Math.PI / 2, 0.0],
    ['west_ped', 38.4, 4.9, Math.PI / 2, 1.8],
  ];
  for (const [id, px, pz, ry, phase] of pedConfigs) {
    const ped = createPedestrianSecurityCheckpoint(id, secMats, phase);
    ped.group.position.set(px, 0.042, pz);
    ped.group.rotation.y = ry;
    optimized.add(ped.group);
    secCtrl.pedestrianCheckpoints.push(ped);
  }

  const vehConfigs: [string, number, number, number, number, number, -1 | 1][] = [
    ['west_veh', 38.4, 11.4, Math.PI / 2, 3.2, 0.0, -1],
    ['east_veh', -38.4, 11.4, -Math.PI / 2, 3.2, 2.5, -1],
    ['nw_veh', 22.5, 27.4, 0, 3.2, 5.0, -1],
    ['ne_veh', -22.5, 27.4, 0, 3.2, 7.5, 1],
  ];
  for (const [id, vx, vz, ry, laneW, phase, guardSide] of vehConfigs) {
    const veh = createVehicleSecurityCheckpoint(id, laneW, secMats, phase, guardSide);
    veh.group.position.set(vx, 0.042, vz);
    veh.group.rotation.y = ry;
    optimized.add(veh.group);
    secCtrl.vehicleCheckpoints.push(veh);
  }
  secCtrl.cctvLedInst = createPerimeterCctvNetwork(optimized, secMats);

  // Landed Marine One Presidential Helicopter on South Lawn H Helipad (open port stairs & Marine facing +Z South Portico)
  if (options?.includeHelipadMarineOne !== false) {
    const marineOne = createMarineOneHelicopter({ includeMarineSentry: true });
    marineOne.group.position.set(0, 0.056, -18.5);
    marineOne.group.rotation.y = -Math.PI / 2;
    optimized.add(marineOne.group);
    secCtrl.marineOne = marineOne;
  }

  if (options?.includeParkedVehicles !== false) {
    // Sculpted US Presidential State Car ("The Beast") cleanly centered in West Wing portico lane
    const beast = createPresidentialLimousine();
    beast.group.position.set(25.9, 0.03, 7.98);
    beast.group.rotation.y = -Math.PI / 2;
    optimized.add(beast.group);
    secCtrl.limousine = beast;

    // Armored Secret Service Chevrolet Suburban in NE ERV Bay (>= 0.43m clear of rear curb z = 18.4)
    const ervSuburban = createSecretServiceSuburban({ enableEcmRoof: true, enableStrobes: true });
    ervSuburban.group.position.set(-31.2, 0.03, 15.95);
    ervSuburban.group.rotation.y = Math.PI;
    optimized.add(ervSuburban.group);
    secCtrl.suburban = ervSuburban;

    // 2 Motorcade Suburbans parked in NW Covered Executive Parking Pavilion (no tall ECM domes)
    for (const sx of [28.65, 33.25]) {
      const parkedSuv = createSecretServiceSuburban({ enableEcmRoof: false, enableStrobes: false });
      parkedSuv.group.position.set(sx, 0.03, 20.85);
      parkedSuv.group.rotation.y = Math.PI;
      optimized.add(parkedSuv.group);
    }
  }

  // 2 Symmetrical Low-Profile Modern Security Overwatch Towers in SW & SE rear corners
  for (const [tx, tz, ry] of [
    [35.75, 0.015, Math.PI * 0.75],
    [-35.75, 0.015, -Math.PI * 0.75],
  ] as [number, number, number][]) {
    const tower = createCornerOverwatchTower(secMats);
    tower.group.position.set(tx, tz, -24.75);
    tower.group.rotation.y = ry;
    optimized.add(tower.group);
    secCtrl.cornerTowers.push(tower);
  }

  // 2 Articulated Armed Secret Service Rooftop Overwatch Posts (NW & SE flat terracotta walk)
  for (const [rx, rz, ry] of [
    [6.8, 4.35, 0],
    [-6.8, -4.35, Math.PI],
  ] as [number, number, number][]) {
    const post = createRooftopOverwatchPost(secMats);
    post.group.position.set(rx, 8.53, rz);
    post.group.rotation.y = ry;
    optimized.add(post.group);
    secCtrl.rooftopPosts.push(post);
  }

  const patrolARoute: [number, number][] = [
    [-19.5, 3.1],
    [-10.2, 3.1],
    [-10.2, 11.4],
    [10.2, 11.4],
    [10.2, 3.1],
    [23.0, 3.1],
    [23.0, 4.9],
    [34.0, 4.9],
    [23.0, 4.9],
    [23.0, 3.1],
    [10.2, 3.1],
    [10.2, 11.4],
    [-10.2, 11.4],
    [-10.2, 3.1],
  ];
  const patrolAGuard = createSecurityGuard('patrol', secMats);
  patrolAGuard.group.position.set(-19.5, 0.042, 3.1);
  optimized.add(patrolAGuard.group);
  secCtrl.patrols.push({
    guard: patrolAGuard,
    waypoints: patrolARoute,
    segIndex: 0,
    segProgress: 0,
    pauseTimer: 0,
    walkPhase: 0,
  });

  // Smooth multi-point arc around the outside of the South Portico outer walkway (>= 1.2m clear)
  const patrolBRoute: [number, number][] = [
    [-8.5, -6.8],
    [-6.1, -7.8],
    [-4.2, -10.4],
    [0.0, -11.9],
    [4.2, -10.4],
    [6.1, -7.8],
    [8.5, -6.8],
    [14.3, -7.2],
    [16.2, -9.8],
    [14.3, -7.2],
    [8.5, -6.8],
    [6.1, -7.8],
    [4.2, -10.4],
    [0.0, -11.9],
    [-4.2, -10.4],
    [-6.1, -7.8],
    [-8.5, -6.8],
    [-15.5, -8.0],
    [-17.8, -10.4],
    [-15.5, -8.0],
  ];
  const patrolBGuard = createSecurityGuard('patrol', secMats);
  patrolBGuard.group.position.set(-8.5, 0.042, -6.5);
  optimized.add(patrolBGuard.group);
  secCtrl.patrols.push({
    guard: patrolBGuard,
    waypoints: patrolBRoute,
    segIndex: 0,
    segProgress: 0,
    pauseTimer: 1.2,
    walkPhase: 0,
  });

  optimized.userData['securityController'] = secCtrl;
  batchStaticComplex(optimized);

  return optimized;
}

export const createWhiteHouseTownHall = createWhiteHouseComplex;
