import * as THREE from 'three';
import { optimizeStaticGroup } from '../../../assets/GeometryOptimizer';
import { resolveWhiteHouseLocalCircle2D } from '../../../game/collision/SolidColliderRegistry';
import type { MarineOneInstance } from '../../../game/vehicles/MarineOneHelicopter';
import type { SecretServiceSuburbanInstance } from '../../../game/vehicles/SecretServiceSuburban';
import type { PresidentialLimousineInstance } from '../../../game/vehicles/TheBeastLimousine';
import { StylizedMaterialFactory } from '../../../theme/StylizedMaterialFactory';
import type { ThemePreset } from '../../../theme/UrbaniaTheme';

export interface SecurityMaterialSet {
  navyUniform: THREE.MeshStandardMaterial;
  navyJacket: THREE.MeshStandardMaterial;
  navyTie: THREE.MeshStandardMaterial;
  shirtWhite: THREE.MeshStandardMaterial;
  skinWarm: THREE.MeshStandardMaterial;
  bootBlack: THREE.MeshStandardMaterial;
  beltBlack: THREE.MeshStandardMaterial;
  sunglasses: THREE.MeshStandardMaterial;
  goldBadge: THREE.MeshStandardMaterial;
  archSteel: THREE.MeshStandardMaterial;
  pedestalSteel: THREE.MeshStandardMaterial;
  pedestalAmber: THREE.MeshStandardMaterial;
  canopySlate: THREE.MeshStandardMaterial;
  canopyGlass: THREE.MeshStandardMaterial;
  hydraulicSteel: THREE.MeshStandardMaterial;
  rubberMat: THREE.MeshStandardMaterial;
  trayGray: THREE.MeshStandardMaterial;
  catchPostCream: THREE.MeshStandardMaterial;
  barrierWhite: THREE.MeshStandardMaterial;
  barrierCrimson: THREE.MeshStandardMaterial;
  wandBlack: THREE.MeshStandardMaterial;
  ledOff: THREE.MeshStandardMaterial;
  ledGreen: THREE.MeshStandardMaterial;
  ledRed: THREE.MeshStandardMaterial;
  ledAmber: THREE.MeshStandardMaterial;
  ledBollardWarn: THREE.MeshStandardMaterial;
  screenCyan: THREE.MeshStandardMaterial;
  canopyLight: THREE.MeshStandardMaterial;
}

let cachedSecMats: SecurityMaterialSet | null = null;

export function getSecurityMaterials(theme: ThemePreset): SecurityMaterialSet {
  if (cachedSecMats) return cachedSecMats;
  const factory = new StylizedMaterialFactory(theme);
  cachedSecMats = {
    navyUniform: factory.createMaterial({ color: 0x222e3e, kind: 'matte_stone', roughness: 0.85 }),
    navyJacket: factory.createMaterial({ color: 0x243244, kind: 'matte_stone', roughness: 0.84 }),
    navyTie: factory.createMaterial({ color: 0x19222e, kind: 'matte_stone', roughness: 0.8 }),
    shirtWhite: factory.createMaterial({ color: 0xf4f1ea, kind: 'matte_stone', roughness: 0.84 }),
    skinWarm: factory.createMaterial({ color: 0xe6bfa0, kind: 'matte_stone', roughness: 0.78 }),
    bootBlack: factory.createMaterial({ color: 0x1c2026, kind: 'matte_stone', roughness: 0.65 }),
    beltBlack: factory.createMaterial({ color: 0x1b1f24, kind: 'matte_stone', roughness: 0.7 }),
    sunglasses: factory.createMaterial({
      color: 0x161a20,
      kind: 'architectural_steel',
      metalness: 0.4,
      roughness: 0.2,
    }),
    goldBadge: factory.createMaterial({
      color: 0xdfb144,
      kind: 'architectural_steel',
      metalness: 0.5,
      roughness: 0.32,
    }),
    archSteel: factory.createMaterial({
      color: 0x3e4650,
      kind: 'architectural_steel',
      metalness: 0.25,
      roughness: 0.48,
    }),
    pedestalSteel: factory.createMaterial({
      color: 0x2f3640,
      kind: 'architectural_steel',
      metalness: 0.25,
      roughness: 0.48,
    }),
    pedestalAmber: factory.createMaterial({ color: 0xd89b32, kind: 'matte_stone', roughness: 0.6 }),
    canopySlate: factory.createMaterial({ color: 0x4d5661, kind: 'matte_roof', roughness: 0.78 }),
    canopyGlass: new THREE.MeshStandardMaterial({
      color: 0x7ba6c2,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      roughness: 0.15,
      metalness: 0.2,
    }),
    hydraulicSteel: factory.createMaterial({
      color: 0xb8c0c8,
      kind: 'architectural_steel',
      metalness: 0.55,
      roughness: 0.32,
    }),
    rubberMat: factory.createMaterial({ color: 0x22262c, kind: 'matte_stone', roughness: 0.9 }),
    trayGray: factory.createMaterial({ color: 0xaeb6bf, kind: 'matte_stone', roughness: 0.75 }),
    catchPostCream: factory.createMaterial({ color: 0xe8e2d6, kind: 'matte_stone', roughness: 0.84 }),
    barrierWhite: factory.createMaterial({ color: 0xf4f1ea, kind: 'matte_stone', roughness: 0.75 }),
    barrierCrimson: factory.createMaterial({ color: 0xc84638, kind: 'matte_stone', roughness: 0.75 }),
    wandBlack: factory.createMaterial({
      color: 0x252a30,
      kind: 'architectural_steel',
      metalness: 0.2,
      roughness: 0.55,
    }),
    ledOff: factory.createMaterial({ color: 0x1a1e22, kind: 'matte_stone', roughness: 0.6 }),
    ledGreen: new THREE.MeshStandardMaterial({
      color: 0x4cd964,
      emissive: 0x4cd964,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    }),
    ledRed: new THREE.MeshStandardMaterial({
      color: 0xe0483e,
      emissive: 0xe0483e,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    }),
    ledAmber: new THREE.MeshStandardMaterial({
      color: 0xffaa22,
      emissive: 0xffaa22,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    }),
    ledBollardWarn: new THREE.MeshStandardMaterial({
      color: 0xff6a2a,
      emissive: 0xff6a2a,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    }),
    screenCyan: new THREE.MeshStandardMaterial({
      color: 0x76d6ff,
      emissive: 0x6ce0ff,
      emissiveIntensity: 0.8,
      roughness: 0.25,
    }),
    canopyLight: new THREE.MeshStandardMaterial({
      color: 0xfff3d6,
      emissive: 0xfff3d6,
      emissiveIntensity: 0.85,
      roughness: 0.4,
    }),
  };
  return cachedSecMats;
}

export interface ArticulatedGuard {
  group: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  leftLegGroup: THREE.Group;
  rightLegGroup: THREE.Group;
  role: 'pedestrian' | 'vehicle' | 'patrol';
}

export function createSecurityGuard(
  role: 'pedestrian' | 'vehicle' | 'patrol',
  mats: SecurityMaterialSet,
): ArticulatedGuard {
  const group = new THREE.Group();

  const makeLeg = (sx: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sx, 0.85, 0);
    group.add(legPivot);

    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.75, 0.135), mats.navyUniform);
    leg.position.set(0, -0.375, 0);
    leg.castShadow = true;
    legPivot.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.1, 0.22), mats.bootBlack);
    boot.position.set(0, -0.8, 0.03);
    boot.castShadow = true;
    legPivot.add(boot);

    return legPivot;
  };

  const leftLegGroup = makeLeg(0.095);
  const rightLegGroup = makeLeg(-0.095);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.85, 0);
  group.add(torsoGroup);

  const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.54, 0.22), mats.navyJacket);
  jacket.position.set(0, 0.27, 0);
  jacket.castShadow = true;
  torsoGroup.add(jacket);

  for (const sx of [-0.21, 0.21]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 6), mats.navyJacket);
    shoulder.position.set(sx, 0.49, 0);
    torsoGroup.add(shoulder);
  }

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.06, 0.24), mats.beltBlack);
  belt.position.set(0, 0.04, 0);
  torsoGroup.add(belt);

  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.06), mats.beltBlack);
  radio.position.set(0.21, 0.05, 0.02);
  torsoGroup.add(radio);

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.03), mats.shirtWhite);
  shirt.position.set(0, 0.45, 0.105);
  torsoGroup.add(shirt);

  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.17, 0.02), mats.navyTie);
  tie.position.set(0, 0.41, 0.12);
  torsoGroup.add(tie);

  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.02), mats.goldBadge);
  badge.position.set(0.115, 0.39, 0.115);
  torsoGroup.add(badge);

  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(0.245, 0.49, 0);
  torsoGroup.add(leftArmGroup);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.46, 0.11), mats.navyJacket);
  leftArm.position.set(0, -0.21, 0);
  leftArm.castShadow = true;
  leftArmGroup.add(leftArm);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 6), mats.skinWarm);
  leftHand.position.set(0, -0.45, 0);
  leftArmGroup.add(leftHand);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torsoGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.23, 0.21), mats.skinWarm);
  head.position.set(0, 0.13, 0);
  head.castShadow = true;
  headGroup.add(head);

  const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.048, 0.04), mats.sunglasses);
  glasses.position.set(0, 0.155, 0.105);
  headGroup.add(glasses);

  const capCrown = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.085, 0.235), mats.navyUniform);
  capCrown.position.set(0, 0.265, 0);
  headGroup.add(capCrown);

  const capBand = new THREE.Mesh(new THREE.BoxGeometry(0.238, 0.024, 0.238), mats.goldBadge);
  capBand.position.set(0, 0.23, 0);
  headGroup.add(capBand);

  const capCrest = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), mats.goldBadge);
  capCrest.position.set(0, 0.268, 0.12);
  headGroup.add(capCrest);

  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.02, 0.11), mats.bootBlack);
  capVisor.position.set(0, 0.215, 0.145);
  headGroup.add(capVisor);

  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(-0.245, 0.49, 0);
  torsoGroup.add(rightArmGroup);

  const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.45, 0.11), mats.navyJacket);
  rightSleeve.position.set(0, -0.21, 0);
  rightSleeve.castShadow = true;
  rightArmGroup.add(rightSleeve);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 6), mats.skinWarm);
  rightHand.position.set(0, -0.45, 0);
  rightArmGroup.add(rightHand);

  if (role === 'pedestrian') {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.045, 0.16), mats.wandBlack);
    handle.position.set(0, -0.46, 0.09);
    rightArmGroup.add(handle);

    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.18), mats.wandBlack);
    paddle.position.set(0, -0.46, 0.25);
    rightArmGroup.add(paddle);

    const wandTip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.026, 0.05), mats.ledGreen);
    wandTip.position.set(0, -0.46, 0.19);
    rightArmGroup.add(wandTip);
  }

  return { group: (() => { group.userData['dynamic'] = true; return group; })(), torsoGroup, headGroup, leftArmGroup, rightArmGroup, leftLegGroup, rightLegGroup, role };
}

export interface PedestrianCheckpointInstance {
  id: string;
  group: THREE.Group;
  ledMesh: THREE.Mesh;
  guard: ArticulatedGuard;
  scanTimer: number;
  nextAutoScan: number;
}

export function createPedestrianSecurityCheckpoint(
  id: string,
  mats: SecurityMaterialSet,
  phaseOffset = 0,
): PedestrianCheckpointInstance {
  const group = new THREE.Group();

  const canX = 0.38;
  const canZ = -1.55;
  for (const px of [canX - 1.38, canX + 1.38]) {
    for (const pz of [canZ - 1.02, canZ + 1.02]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 0.1), mats.wandBlack);
      post.position.set(px, 1.25, pz);
      post.castShadow = true;
      group.add(post);
    }
  }
  const fasciaF = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.08), mats.barrierWhite);
  fasciaF.position.set(canX, 2.48, canZ + 1.04);
  group.add(fasciaF);
  const fasciaB = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.08), mats.barrierWhite);
  fasciaB.position.set(canX, 2.48, canZ - 1.04);
  group.add(fasciaB);
  const fasciaL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 2.12), mats.barrierWhite);
  fasciaL.position.set(canX - 1.41, 2.48, canZ);
  group.add(fasciaL);
  const fasciaR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 2.12), mats.barrierWhite);
  fasciaR.position.set(canX + 1.41, 2.48, canZ);
  group.add(fasciaR);

  const skylight = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.04, 2.02), mats.canopyGlass);
  skylight.position.set(canX, 2.52, canZ);
  group.add(skylight);

  for (const lx of [canX - 0.65, canX + 0.65]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.12), mats.canopyLight);
    bar.position.set(lx, 2.42, canZ);
    group.add(bar);
  }
  const ptzDome = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mats.wandBlack);
  ptzDome.position.set(canX - 1.28, 2.38, canZ + 0.92);
  group.add(ptzDome);

  const archZ = -1.35;
  const matMesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.012, 0.68), mats.rubberMat);
  matMesh.position.set(0, 0.006, archZ);
  matMesh.receiveShadow = true;
  group.add(matMesh);

  for (const sx of [-0.5, 0.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.02, 0.58), mats.archSteel);
    col.position.set(sx, 1.01, archZ);
    col.castShadow = true;
    group.add(col);

    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.65, 0.18), mats.rubberMat);
    lightBar.position.set(sx > 0 ? sx - 0.055 : sx + 0.055, 1.02, archZ);
    group.add(lightBar);
  }

  const header = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 0.6), mats.archSteel);
  header.position.set(0, 2.09, archZ);
  header.castShadow = true;
  group.add(header);

  const ledMesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.62), mats.ledGreen);
  ledMesh.position.set(0, 2.09, archZ);
  group.add(ledMesh);

  const xrX = 1.05;
  const xrTunnel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.64), mats.archSteel);
  xrTunnel.position.set(xrX, 0.68, archZ);
  xrTunnel.castShadow = true;
  group.add(xrTunnel);

  const xrBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.6), mats.pedestalSteel);
  xrBase.position.set(xrX, 0.17, archZ);
  group.add(xrBase);

  for (const cz of [archZ - 0.325, archZ + 0.325]) {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.02), mats.rubberMat);
    curtain.position.set(xrX, 0.64, cz);
    group.add(curtain);
  }

  const conveyor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 1.15), mats.hydraulicSteel);
  conveyor.position.set(xrX, 0.37, archZ);
  group.add(conveyor);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.24), mats.trayGray);
  tray.position.set(xrX, 0.42, archZ + 0.44);
  group.add(tray);

  const xrScreen = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.04), mats.screenCyan);
  xrScreen.position.set(xrX - 0.12, 1.14, archZ - 0.22);
  xrScreen.rotation.x = -0.35;
  group.add(xrScreen);

  const guard = createSecurityGuard('pedestrian', mats);
  guard.group.position.set(1.05, 0, -2.18);
  guard.group.rotation.y = -0.45;
  group.add(guard.group);
  ledMesh.userData['dynamic'] = true;

  return {
    id,
    group,
    ledMesh,
    guard,
    scanTimer: 0,
    nextAutoScan: 3.5 + phaseOffset,
  };
}

export interface VehicleCheckpointInstance {
  id: string;
  group: THREE.Group;
  armPivot: THREE.Group;
  redLens: THREE.Mesh;
  greenLens: THREE.Mesh;
  bollardCylinders: THREE.Mesh[];
  bollardLedRings: THREE.Mesh[];
  guard: ArticulatedGuard;
  angle: number;
  targetOpen: boolean;
  autoCycleTimer: number;
  isOpenState: boolean;
}

export function createVehicleSecurityCheckpoint(
  id: string,
  laneWidth: number,
  mats: SecurityMaterialSet,
  phaseOffset = 0,
  guardSide: -1 | 1 = -1,
): VehicleCheckpointInstance {
  const group = new THREE.Group();
  const halfLane = laneWidth * 0.5;
  const pedX = -(halfLane + 0.32);
  const catchX = halfLane + 0.22;
  const barZ = -1.25;
  const armSpan = catchX - pedX;

  const pedPad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.56), mats.catchPostCream);
  pedPad.position.set(pedX, 0.01, barZ);
  pedPad.receiveShadow = true;
  group.add(pedPad);

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.92, 0.38), mats.pedestalSteel);
  cabinet.position.set(pedX, 0.46, barZ);
  cabinet.castShadow = true;
  group.add(cabinet);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.4), mats.pedestalAmber);
  cap.position.set(pedX, 0.985, barZ);
  cap.castShadow = true;
  group.add(cap);

  const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.06), mats.wandBlack);
  sigBox.position.set(pedX, 0.72, barZ + 0.2);
  group.add(sigBox);

  const redLens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 8), mats.ledRed);
  redLens.rotation.x = Math.PI / 2;
  redLens.position.set(pedX, 0.78, barZ + 0.22);
  redLens.userData['dynamic'] = true;
  group.add(redLens);

  const greenLens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 8), mats.ledOff);
  greenLens.rotation.x = Math.PI / 2;
  greenLens.position.set(pedX, 0.66, barZ + 0.22);
  greenLens.userData['dynamic'] = true;
  group.add(greenLens);

  const lprZ = -0.55;
  const lprPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.24, 0.12), mats.pedestalSteel);
  lprPost.position.set(pedX, 0.62, lprZ);
  lprPost.castShadow = true;
  group.add(lprPost);

  const lprScreen = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.05), mats.screenCyan);
  lprScreen.position.set(pedX + 0.04, 1.12, lprZ + 0.08);
  lprScreen.rotation.x = -0.25;
  group.add(lprScreen);

  const lprCam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.18), mats.wandBlack);
  lprCam.position.set(pedX, 1.28, lprZ + 0.08);
  lprCam.rotation.x = 0.2;
  group.add(lprCam);

  const catchPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.92, 8), mats.catchPostCream);
  catchPost.position.set(catchX, 0.46, barZ);
  catchPost.castShadow = true;
  group.add(catchPost);

  const catchFork = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.16), mats.pedestalSteel);
  catchFork.position.set(catchX, 0.9, barZ);
  group.add(catchFork);

  const armPivot = new THREE.Group();
  armPivot.position.set(pedX, 0.92, barZ);
  armPivot.userData['dynamic'] = true;
  group.add(armPivot);

  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.13), mats.pedestalSteel);
  counterweight.position.set(-0.21, 0, 0);
  armPivot.add(counterweight);

  const stripeCount = Math.max(5, Math.round(armSpan / 0.45));
  const segLen = armSpan / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(segLen, 0.085, 0.085),
      i % 2 === 0 ? mats.barrierWhite : mats.barrierCrimson,
    );
    seg.position.set((i + 0.5) * segLen, 0, 0);
    seg.castShadow = true;
    armPivot.add(seg);
  }

  const stopBar = new THREE.Mesh(new THREE.BoxGeometry(laneWidth - 0.4, 0.006, 0.28), mats.barrierWhite);
  stopBar.position.set(0, -0.006, -0.35);
  group.add(stopBar);

  const bollardCylinders: THREE.Mesh[] = [];
  const bollardLedRings: THREE.Mesh[] = [];
  const cylGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.78, 12);
  const ringGeo = new THREE.CylinderGeometry(0.104, 0.104, 0.055, 12);
  const collarGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.02, 12);
  for (const bx of [-0.85, 0, 0.85]) {
    const collar = new THREE.Mesh(collarGeo, mats.wandBlack);
    collar.position.set(bx, -0.002, -0.75);
    group.add(collar);

    const cyl = new THREE.Mesh(cylGeo, mats.hydraulicSteel);
    cyl.position.set(bx, 0.39, -0.75);
    cyl.castShadow = true;
    group.add(cyl);
    bollardCylinders.push(cyl);

    const ledRing = new THREE.Mesh(ringGeo, mats.ledBollardWarn);
    ledRing.position.set(bx, 0.69, -0.75);
    group.add(ledRing);
    bollardLedRings.push(ledRing);
  }

  const gx = guardSide * (halfLane + 1.05);
  const gz = -2.15;
  const guardPad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 1.5), mats.catchPostCream);
  guardPad.position.set(gx, 0.002, gz);
  guardPad.receiveShadow = true;
  group.add(guardPad);

  const shelterPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.45, 0.09), mats.wandBlack);
  shelterPost.position.set(gx, 1.225, gz - 0.6);
  shelterPost.castShadow = true;
  group.add(shelterPost);

  const shelterArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.65), mats.wandBlack);
  shelterArm.position.set(gx, 2.41, gz - 0.3);
  group.add(shelterArm);

  const umbrellaRim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 1.68), mats.barrierWhite);
  umbrellaRim.position.set(gx, 2.46, gz);
  umbrellaRim.castShadow = true;
  group.add(umbrellaRim);

  const umbrellaTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.16, 0.24, 4), mats.canopySlate);
  umbrellaTop.rotation.y = Math.PI / 4;
  umbrellaTop.position.set(gx, 2.62, gz);
  umbrellaTop.castShadow = true;
  group.add(umbrellaTop);

  const umbrellaLed = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.36), mats.canopyLight);
  umbrellaLed.position.set(gx, 2.41, gz);
  group.add(umbrellaLed);

  const guard = createSecurityGuard('vehicle', mats);
  guard.group.position.set(gx, 0.01, gz);
  guard.group.rotation.y = -guardSide * 0.2;
  group.add(guard.group);

  return {
    id,
    group,
    armPivot,
    redLens,
    greenLens,
    bollardCylinders,
    bollardLedRings,
    guard,
    angle: 0,
    targetOpen: false,
    autoCycleTimer: 4.0 + phaseOffset,
    isOpenState: false,
  };
}

export interface SouthGateSecurityPost {
  group: THREE.Group;
  bollardCylinders: THREE.Mesh[];
  bollardLedRings: THREE.Mesh[];
  guard: ArticulatedGuard;
  bollardHeight: number;
}

export function createSouthGateSecurityPost(mats: SecurityMaterialSet): SouthGateSecurityPost {
  const group = new THREE.Group();
  const bollardCylinders: THREE.Mesh[] = [];
  const bollardLedRings: THREE.Mesh[] = [];
  const cylGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.78, 12);
  const ringGeo = new THREE.CylinderGeometry(0.104, 0.104, 0.055, 12);
  const collarGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.02, 12);

  // 3 hydraulic anti-ram bollards across ceremonial walkway at local z = +1.2 (world z = -26.2)
  for (const bx of [-0.78, 0, 0.78]) {
    const collar = new THREE.Mesh(collarGeo, mats.wandBlack);
    collar.position.set(bx, 0.004, 1.2);
    group.add(collar);

    const cyl = new THREE.Mesh(cylGeo, mats.hydraulicSteel);
    cyl.position.set(bx, 0.39, 1.2);
    cyl.castShadow = true;
    group.add(cyl);
    bollardCylinders.push(cyl);

    const ledRing = new THREE.Mesh(ringGeo, mats.ledBollardWarn);
    ledRing.position.set(bx, 0.69, 1.2);
    group.add(ledRing);
    bollardLedRings.push(ledRing);
  }

  // Side stone pad + cantilevered sentry umbrella + stationed guard + CCTV camera pole
  const gx = 2.25;
  const gz = 1.55;
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 1.5), mats.catchPostCream);
  pad.position.set(gx, 0.002, gz);
  pad.receiveShadow = true;
  group.add(pad);

  const shelterPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.45, 0.09), mats.wandBlack);
  shelterPost.position.set(gx, 1.225, gz + 0.6);
  shelterPost.castShadow = true;
  group.add(shelterPost);

  const shelterArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.65), mats.wandBlack);
  shelterArm.position.set(gx, 2.41, gz + 0.3);
  group.add(shelterArm);

  const umbrellaRim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 1.68), mats.barrierWhite);
  umbrellaRim.position.set(gx, 2.46, gz);
  umbrellaRim.castShadow = true;
  group.add(umbrellaRim);

  const umbrellaTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.16, 0.24, 4), mats.canopySlate);
  umbrellaTop.rotation.y = Math.PI / 4;
  umbrellaTop.position.set(gx, 2.62, gz);
  umbrellaTop.castShadow = true;
  group.add(umbrellaTop);

  const guard = createSecurityGuard('vehicle', mats);
  guard.group.position.set(gx, 0.01, gz);
  guard.group.rotation.y = Math.PI;
  group.add(guard.group);

  const cctvPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 3.4, 8), mats.wandBlack);
  cctvPole.position.set(-2.15, 1.7, 1.45);
  group.add(cctvPole);
  const cctvDome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.barrierWhite);
  cctvDome.position.set(-2.15, 3.42, 1.45);
  group.add(cctvDome);

  return { group, bollardCylinders, bollardLedRings, guard, bollardHeight: 1 };
}

export interface FootPatrolInstance {
  guard: ArticulatedGuard;
  waypoints: [number, number][];
  segIndex: number;
  segProgress: number;
  pauseTimer: number;
  walkPhase: number;
}

export interface RooftopOverwatchInstance {
  group: THREE.Group;
  upperRig: THREE.Group;
  beaconLed: THREE.Mesh;
}

export function createRooftopOverwatchPost(mats: SecurityMaterialSet): RooftopOverwatchInstance {
  const group = new THREE.Group();
  const staticRaw = new THREE.Group();

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x2d333b, roughness: 0.85, metalness: 0.18 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x242a32, roughness: 0.78, metalness: 0.2 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x2c3440, roughness: 0.82 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0x222830, roughness: 0.72 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.48, metalness: 0.45 });
  const handguardMat = new THREE.MeshStandardMaterial({ color: 0x353d47, roughness: 0.55, metalness: 0.35 });
  const opticGlassMat = new THREE.MeshStandardMaterial({
    color: 0x5da9c8,
    emissive: 0x2e647a,
    emissiveIntensity: 0.45,
    roughness: 0.12,
  });
  const caseMat = new THREE.MeshStandardMaterial({ color: 0x343c36, roughness: 0.82 });
  const inkLineMat = new THREE.LineBasicMaterial({ color: 0x2c2824, opacity: 0.65, transparent: true, depthWrite: false });

  const addPart = (
    parent: THREE.Group,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    outline = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData['outline'] = outline;
    parent.add(m);
    return m;
  };

  // 1. Level Anti-Slip Dark Steel Deck Pad (2.2m W x 1.45m D x 0.08m H)
  addPart(staticRaw, 2.2, 0.08, 1.45, 0, 0.04, 0, deckMat);

  // 2. Armored Waist-High Ballistic Parapet Shield (y = 0.08..1.10m, +Z front & +X corner wing)
  addPart(staticRaw, 2.1, 1.02, 0.1, 0, 0.59, 0.61, armorMat);
  addPart(staticRaw, 0.1, 1.02, 1.24, 1.0, 0.59, 0.04, armorMat);
  // Corner posts & lower kickplate & outward-layered armor rib plates (+0.015m proud)
  for (const [px, pz] of [[-1.02, 0.61], [1.0, 0.61], [1.0, -0.56]] as [number, number][]) {
    addPart(staticRaw, 0.14, 1.06, 0.14, px, 0.61, pz, mats.archSteel);
  }
  addPart(staticRaw, 2.12, 0.16, 0.12, 0, 0.16, 0.61, mats.archSteel);
  for (const rx of [-0.62, 0, 0.62]) {
    addPart(staticRaw, 0.44, 0.68, 0.025, rx, 0.62, 0.67, mats.pedestalSteel);
  }
  // Flat chamfered steel rifle-rest shelf (0.22m deep at y = 1.10m)
  addPart(staticRaw, 2.14, 0.04, 0.22, 0, 1.1, 0.59, mats.archSteel);

  // Low-profile angled ballistic glass wind-deflector strip on side wing
  const wingGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 1.12), mats.canopyGlass);
  wingGlass.position.set(1.0, 1.24, 0.04);
  staticRaw.add(wingGlass);
  for (const bz of [-0.52, 0.58]) {
    addPart(staticRaw, 0.06, 0.3, 0.06, 1.0, 1.24, bz, mats.wandBlack, false);
  }

  // 3. Tactical Overwatch Props seated on y = 0.08m
  // Tripod Spotting Scope on guard's left (x = -0.62, z = +0.16)
  for (const [lx, lz, rx, rz] of [
    [-0.14, -0.14, -0.22, 0.22],
    [0.14, -0.14, -0.22, -0.22],
    [0, 0.16, 0.26, 0],
  ] as [number, number, number, number][]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 1.05, 6), mats.wandBlack);
    leg.position.set(-0.62 + lx * 0.5, 0.58, 0.16 + lz * 0.5);
    leg.rotation.set(rx, 0, rz);
    staticRaw.add(leg);
  }
  addPart(staticRaw, 0.1, 0.08, 0.1, -0.62, 1.08, 0.16, mats.archSteel);
  const spotScope = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.38, 10), gunMat);
  spotScope.rotation.x = Math.PI / 2 - 0.12;
  spotScope.position.set(-0.62, 1.14, 0.22);
  staticRaw.add(spotScope);

  // Hard-Shell Pelican Equipment Case at rear-left corner (x = -0.72, z = -0.45)
  addPart(staticRaw, 0.52, 0.18, 0.34, -0.72, 0.17, -0.45, caseMat);
  addPart(staticRaw, 0.48, 0.03, 0.3, -0.72, 0.27, -0.45, mats.pedestalSteel);
  addPart(staticRaw, 0.14, 0.04, 0.06, -0.72, 0.18, -0.27, mats.hydraulicSteel, false);

  // Compact Roof Comms / Wind Sensor Mast at rear-right corner (x = +0.98, z = -0.58)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.95, 6), mats.archSteel);
  mast.position.set(0.98, 1.55, -0.58);
  staticRaw.add(mast);
  addPart(staticRaw, 0.22, 0.02, 0.03, 0.98, 1.98, -0.58, mats.hydraulicSteel, false);
  const beaconLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mats.ledGreen);
  beaconLed.position.set(0.98, 2.06, -0.58);
  group.add(beaconLed);

  // Merge static post geometry by material + batched ink outlines
  const inkPos: number[] = [];
  const tmpV = new THREE.Vector3();
  staticRaw.updateMatrixWorld(true);
  staticRaw.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.userData['outline'] === true) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 24);
      const pos = edges.getAttribute('position');
      if (pos) {
        for (let i = 0; i < pos.count; i++) {
          tmpV.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
          inkPos.push(tmpV.x, tmpV.y, tmpV.z);
        }
      }
      edges.dispose();
    }
  });
  const mergedStatic = optimizeStaticGroup(staticRaw);
  staticRaw.traverse((o) => {
    if (o instanceof THREE.Mesh) o.geometry.dispose();
  });
  group.add(mergedStatic);

  // 4. Articulated Armed Secret Service Counter-Sniper Guard (seated on y = 0.08m at x = 0.05, z = -0.06)
  const gx = 0.05;
  const gz = -0.06;
  const guardGroup = new THREE.Group();
  guardGroup.position.set(gx, 0.08, gz);
  group.add(guardGroup);

  // Separated combat boots & tactical trouser legs with knee-pad accents
  for (const sx of [-0.11, 0.11]) {
    addPart(guardGroup, 0.12, 0.11, 0.23, sx, 0.055, 0.03, mats.bootBlack, false);
    addPart(guardGroup, 0.135, 0.74, 0.145, sx, 0.48, 0, mats.navyUniform, false);
    addPart(guardGroup, 0.14, 0.12, 0.05, sx, 0.46, 0.075, mats.pedestalSteel, false);
  }

  // UpperRig pivot at waist height (y = 0.85m) for smooth perimeter scanning
  const upperRig = new THREE.Group();
  upperRig.position.set(0, 0.85, 0);
  guardGroup.add(upperRig);

  // Torso + outward-layered ballistic plate carrier vest + 3 mag pouches + badge + rear radio antenna
  addPart(upperRig, 0.39, 0.54, 0.22, 0, 0.27, 0, mats.navyUniform, false);
  addPart(upperRig, 0.42, 0.44, 0.26, 0, 0.29, 0, vestMat, true);
  for (const mx of [-0.11, 0, 0.11]) {
    addPart(upperRig, 0.08, 0.13, 0.05, mx, 0.18, 0.145, mats.pedestalSteel, false);
  }
  addPart(upperRig, 0.055, 0.06, 0.02, 0.115, 0.41, 0.14, mats.goldBadge, false);
  addPart(upperRig, 0.04, 0.07, 0.04, -0.16, 0.46, 0.13, mats.wandBlack, false);
  const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.32, 6), mats.wandBlack);
  whip.position.set(-0.15, 0.64, -0.12);
  upperRig.add(whip);

  // Head, tactical ballistic helmet, NVG bracket, sunglasses & comms headset
  addPart(upperRig, 0.2, 0.22, 0.2, 0, 0.68, 0, mats.skinWarm, false);
  addPart(upperRig, 0.185, 0.045, 0.04, 0, 0.7, 0.105, mats.sunglasses, false);
  addPart(upperRig, 0.25, 0.14, 0.26, 0, 0.78, -0.01, helmetMat, true);
  addPart(upperRig, 0.06, 0.05, 0.04, 0, 0.79, 0.135, mats.archSteel, false);
  for (const ex of [-0.12, 0.12]) {
    addPart(upperRig, 0.04, 0.09, 0.08, ex, 0.68, 0, mats.wandBlack, false);
  }

  // Articulated gloved arms angled forward to grip the marksman rifle
  addPart(upperRig, 0.1, 0.3, 0.1, -0.24, 0.42, 0.12, mats.navyUniform, false);
  addPart(upperRig, 0.09, 0.1, 0.28, -0.16, 0.28, 0.24, mats.bootBlack, false);
  addPart(upperRig, 0.1, 0.3, 0.1, 0.24, 0.42, 0.16, mats.navyUniform, false);
  addPart(upperRig, 0.09, 0.1, 0.3, 0.08, 0.28, 0.34, mats.bootBlack, false);

  // 5. Stylized Precision Overwatch Rifle with Scope & Bipod (~1.12m long aimed +Z)
  const rifleY = 0.31;
  const rifleX = -0.12;
  addPart(upperRig, 0.055, 0.11, 0.24, rifleX, rifleY - 0.01, 0.14, gunMat, true); // buttstock
  addPart(upperRig, 0.065, 0.1, 0.34, rifleX, rifleY, 0.4, gunMat, true); // receiver
  addPart(upperRig, 0.045, 0.11, 0.05, rifleX, rifleY - 0.08, 0.3, mats.wandBlack, false); // pistol grip
  addPart(upperRig, 0.045, 0.13, 0.08, rifleX, rifleY - 0.1, 0.42, mats.pedestalSteel, false); // box mag
  addPart(upperRig, 0.06, 0.075, 0.36, rifleX, rifleY + 0.005, 0.72, handguardMat, true); // forend
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.42, 8), gunMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(rifleX, rifleY + 0.01, 1.04);
  upperRig.add(barrel);
  const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 10), mats.wandBlack);
  suppressor.rotation.x = Math.PI / 2;
  suppressor.position.set(rifleX, rifleY + 0.01, 1.18);
  upperRig.add(suppressor);

  // Telescopic optic scope + recessed sky-teal glass objective lens
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.34, 10), mats.wandBlack);
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.position.set(rifleX, rifleY + 0.1, 0.44);
  upperRig.add(scopeTube);
  const scopeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 10), opticGlassMat);
  scopeLens.rotation.x = Math.PI / 2;
  scopeLens.position.set(rifleX, rifleY + 0.1, 0.61);
  upperRig.add(scopeLens);

  // Deployed bipod legs resting toward shelf
  for (const bx of [-0.08, 0.08]) {
    const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), mats.archSteel);
    bp.position.set(rifleX + bx, rifleY - 0.1, 0.76);
    bp.rotation.z = bx > 0 ? -0.35 : 0.35;
    upperRig.add(bp);
  }

  if (inkPos.length > 0) {
    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPos, 3));
    group.add(new THREE.LineSegments(inkGeo, inkLineMat));
  }

  upperRig.userData['dynamic'] = true;
  beaconLed.userData['dynamic'] = true;
  return { group, upperRig, beaconLed };
}

export function createPerimeterCctvNetwork(parent: THREE.Group, mats: SecurityMaterialSet): THREE.InstancedMesh {
  const coords: [number, number, number][] = [
    [-37.55, 26.55, -Math.PI * 0.75],
    [37.55, 26.55, Math.PI * 0.75],
    [-37.55, -6.0, -Math.PI * 0.5],
    [37.55, -6.0, Math.PI * 0.5],
    [-12.0, -26.55, 0],
    [12.0, -26.55, 0],
  ];
  const n = coords.length;
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, 3.8, 8), mats.wandBlack, n);
  const domeInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), mats.barrierWhite, n);
  const ledInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 5), mats.ledGreen, n);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const [cx, cz, ry] = coords[i]!;
    dummy.position.set(cx, 1.9, cz);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, 3.82, cz);
    dummy.updateMatrix();
    domeInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, 3.94, cz);
    dummy.updateMatrix();
    ledInst.setMatrixAt(i, dummy.matrix);
  }
  poleInst.instanceMatrix.needsUpdate = true;
  domeInst.instanceMatrix.needsUpdate = true;
  ledInst.instanceMatrix.needsUpdate = true;
  poleInst.castShadow = true;
  parent.add(poleInst);
  parent.add(domeInst);
  parent.add(ledInst);
  return ledInst;
}

export class WhiteHouseSecurityController {
  private readonly mats: SecurityMaterialSet;
  readonly pedestrianCheckpoints: PedestrianCheckpointInstance[] = [];
  readonly vehicleCheckpoints: VehicleCheckpointInstance[] = [];
  readonly patrols: FootPatrolInstance[] = [];
  readonly rooftopPosts: RooftopOverwatchInstance[] = [];
  southGatePost: SouthGateSecurityPost | null = null;
  cctvLedInst: THREE.InstancedMesh | null = null;
  limousine: PresidentialLimousineInstance | null = null;
  suburban: SecretServiceSuburbanInstance | null = null;
  marineOne: MarineOneInstance | null = null;
  seFountainRipples: THREE.Mesh[] = [];
  seFountainPlume: THREE.Mesh | null = null;
  radomeBeaconMat: THREE.MeshStandardMaterial | null = null;
  eternalFlameOuter: THREE.Mesh | null = null;
  eternalFlameMid: THREE.Mesh | null = null;
  eternalFlameInner: THREE.Mesh | null = null;
  memorialShimmerBands: THREE.Mesh[] = [];
  cornerTowers: CornerOverwatchTowerInstance[] = [];
  fenceSensorLedInst: THREE.InstancedMesh | null = null;
  pondRippleRing: THREE.Mesh | null = null;
  private autoPatrolMode = true;
  private lockdownMode = false;
  private elapsed = 0;
  private readonly patrolScratchPos = { x: 0, z: 0 };

  constructor(mats: SecurityMaterialSet) {
    this.mats = mats;
  }

  setVehicleGateOpen(gateId: string | 'all', open: boolean): void {
    if (this.lockdownMode && open) return;
    for (const gate of this.vehicleCheckpoints) {
      if (gateId === 'all' || gate.id === gateId) {
        gate.targetOpen = open;
        gate.autoCycleTimer = 9.0;
      }
    }
  }

  areVehicleGatesOpen(): boolean {
    return this.vehicleCheckpoints.some((g) => g.targetOpen);
  }

  triggerPedestrianScan(gateId: string | 'all'): void {
    for (const ped of this.pedestrianCheckpoints) {
      if (gateId === 'all' || ped.id === gateId) {
        ped.scanTimer = 2.6;
      }
    }
  }

  setLockdownMode(enabled: boolean): void {
    this.lockdownMode = enabled;
    if (enabled) {
      for (const gate of this.vehicleCheckpoints) {
        gate.targetOpen = false;
      }
    }
    if (this.cctvLedInst) {
      this.cctvLedInst.material = enabled ? this.mats.ledRed : this.mats.ledGreen;
    }
  }

  isLockdownMode(): boolean {
    return this.lockdownMode;
  }

  setAutoPatrolMode(enabled: boolean): void {
    this.autoPatrolMode = enabled;
  }

  update(dt: number): void {
    if (dt <= 0) return;
    this.elapsed += dt;
    this.suburban?.update(this.elapsed, this.lockdownMode);
    this.marineOne?.update(this.elapsed);

    for (let r = 0; r < this.seFountainRipples.length; r++) {
      const ring = this.seFountainRipples[r]!;
      const t = (this.elapsed * 0.55 + r * 0.5) % 1;
      const sc = 0.45 + t * 0.85;
      ring.scale.set(sc, sc, 1);
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * 0.7;
    }
    if (this.seFountainPlume) {
      this.seFountainPlume.scale.y = 0.92 + Math.sin(this.elapsed * 5.2) * 0.08;
    }
    if (this.radomeBeaconMat) {
      const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(this.elapsed * 3.4));
      this.radomeBeaconMat.emissiveIntensity = 0.4 + pulse * 1.8;
    }
    if (this.eternalFlameOuter && this.eternalFlameMid && this.eternalFlameInner) {
      const f1 = 1 + Math.sin(this.elapsed * 10.5) * 0.1 + Math.cos(this.elapsed * 16.8) * 0.06;
      const f2 = 1 + Math.sin(this.elapsed * 13.2 + 1.1) * 0.12;
      const swayX = Math.sin(this.elapsed * 6.4) * 0.05;
      const swayZ = Math.cos(this.elapsed * 7.8) * 0.05;
      this.eternalFlameOuter.scale.set(0.95 + Math.sin(this.elapsed * 8.1) * 0.06, f1, 0.95 + Math.cos(this.elapsed * 7.4) * 0.06);
      this.eternalFlameOuter.rotation.set(swayX, 0, swayZ);
      this.eternalFlameMid.scale.set(0.96, f2, 0.96);
      this.eternalFlameMid.rotation.set(-swayX * 0.7, 0, swayZ * 0.8);
      this.eternalFlameInner.scale.set(1, 0.9 + Math.sin(this.elapsed * 15.4) * 0.12, 1);
    }
    for (let i = 0; i < this.memorialShimmerBands.length; i++) {
      const band = this.memorialShimmerBands[i]!;
      const mat = band.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.18 + 0.14 * Math.sin(this.elapsed * 1.4 + i * 1.8);
    }

    for (let i = 0; i < this.cornerTowers.length; i++) {
      const tw = this.cornerTowers[i]!;
      tw.upperRig.rotation.y = Math.sin(this.elapsed * 0.6 + i * 2.1) * 0.45;
      tw.ptzGimbal.rotation.y = Math.sin(this.elapsed * 0.85 + i * 1.7) * 0.85;
      tw.searchlightGroup.rotation.y = this.lockdownMode ? Math.sin(this.elapsed * 1.9 + i * 1.5) * 0.55 : 0;
      tw.searchlightLensMat.emissiveIntensity = this.lockdownMode ? 2.2 : 1.05;
      tw.beaconLed.visible = Math.floor(this.elapsed * 2 + i) % 2 === 0;
    }

    if (this.fenceSensorLedInst) {
      const mat = this.fenceSensorLedInst.material as THREE.MeshStandardMaterial;
      if (this.lockdownMode) {
        mat.color.setHex(0xff2e2e);
        mat.emissive.setHex(0xff2e2e);
        mat.emissiveIntensity = Math.floor(this.elapsed * 5) % 2 === 0 ? 2.2 : 0.3;
      } else {
        mat.color.setHex(0x2ecc71);
        mat.emissive.setHex(0x2ecc71);
        mat.emissiveIntensity = 1.25;
      }
    }

    if (this.pondRippleRing) {
      const t = (this.elapsed * 0.45) % 1;
      const sc = 0.5 + t * 0.9;
      this.pondRippleRing.scale.set(sc, sc, 1);
      (this.pondRippleRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.6;
    }

    for (let i = 0; i < this.vehicleCheckpoints.length; i++) {
      const gate = this.vehicleCheckpoints[i]!;
      if (this.lockdownMode) {
        gate.targetOpen = false;
      } else if (this.autoPatrolMode) {
        gate.autoCycleTimer -= dt;
        if (gate.autoCycleTimer <= 0) {
          gate.targetOpen = !gate.targetOpen;
          gate.autoCycleTimer = gate.targetOpen ? 4.2 : 8.5 + i * 1.4;
        }
      }

      const targetAngle = gate.targetOpen ? 1.42 : 0;
      const diff = targetAngle - gate.angle;
      const step = 2.8 * dt;
      if (Math.abs(diff) <= step) {
        gate.angle = targetAngle;
      } else {
        gate.angle += Math.sign(diff) * step;
      }
      gate.armPivot.rotation.z = gate.angle;

      const openProgress = gate.angle / 1.42;
      const bollardBaseY = -0.74 * openProgress;
      for (let b = 0; b < gate.bollardCylinders.length; b++) {
        gate.bollardCylinders[b]!.position.y = bollardBaseY + 0.39;
        gate.bollardLedRings[b]!.position.y = bollardBaseY + 0.69;
      }

      const openNow = !this.lockdownMode && (gate.angle > 0.45 || gate.targetOpen);
      if (openNow !== gate.isOpenState || this.lockdownMode) {
        gate.isOpenState = openNow;
        const alertPulse = this.lockdownMode && Math.floor(this.elapsed * 4) % 2 === 0;
        gate.redLens.material = openNow ? this.mats.ledOff : alertPulse ? this.mats.ledAmber : this.mats.ledRed;
        gate.greenLens.material = openNow ? this.mats.ledGreen : this.mats.ledOff;
        const ringMat = openNow ? this.mats.ledGreen : alertPulse ? this.mats.ledRed : this.mats.ledBollardWarn;
        for (let b = 0; b < gate.bollardLedRings.length; b++) {
          gate.bollardLedRings[b]!.material = ringMat;
        }
      }

      const phase = this.elapsed + i * 1.7;
      gate.guard.headGroup.rotation.y = Math.sin(phase * 1.0) * 0.2;
      gate.guard.torsoGroup.position.y = 0.85 + Math.sin(phase * 2.2) * 0.01;
      const armTarget = gate.targetOpen ? -1.15 + Math.sin(phase * 4.5) * 0.2 : -0.1;
      gate.guard.rightArmGroup.rotation.x += (armTarget - gate.guard.rightArmGroup.rotation.x) * Math.min(1, dt * 6);
    }

    if (this.southGatePost) {
      const sp = this.southGatePost;
      const targetH = this.lockdownMode ? 1.0 : this.areVehicleGatesOpen() ? 0.0 : 1.0;
      sp.bollardHeight += (targetH - sp.bollardHeight) * Math.min(1, dt * 3.5);
      const bY = -0.74 * (1 - sp.bollardHeight);
      const ringMat =
        this.lockdownMode && Math.floor(this.elapsed * 4) % 2 === 0
          ? this.mats.ledRed
          : sp.bollardHeight > 0.5
            ? this.mats.ledBollardWarn
            : this.mats.ledGreen;
      for (let b = 0; b < sp.bollardCylinders.length; b++) {
        sp.bollardCylinders[b]!.position.y = bY + 0.39;
        sp.bollardLedRings[b]!.position.y = bY + 0.69;
        sp.bollardLedRings[b]!.material = ringMat;
      }
      sp.guard.headGroup.rotation.y = Math.sin(this.elapsed * 1.1) * 0.22;
      sp.guard.torsoGroup.position.y = 0.85 + Math.sin(this.elapsed * 2.2) * 0.01;
    }

    for (let i = 0; i < this.pedestrianCheckpoints.length; i++) {
      const ped = this.pedestrianCheckpoints[i]!;
      if (this.autoPatrolMode && !this.lockdownMode) {
        ped.nextAutoScan -= dt;
        if (ped.nextAutoScan <= 0) {
          ped.scanTimer = 2.4;
          ped.nextAutoScan = 7.5 + i * 2.3;
        }
      }

      const phase = this.elapsed + i * 2.1;
      ped.guard.headGroup.rotation.y = Math.sin(phase * 1.1) * 0.2;
      ped.guard.torsoGroup.position.y = 0.85 + Math.sin(phase * 2.2) * 0.01;

      if (this.lockdownMode) {
        const alertMat = Math.floor(this.elapsed * 4) % 2 === 0 ? this.mats.ledRed : this.mats.ledAmber;
        if (ped.ledMesh.material !== alertMat) ped.ledMesh.material = alertMat;
      } else if (ped.scanTimer > 0) {
        ped.scanTimer = Math.max(0, ped.scanTimer - dt);
        const isAmber = ped.scanTimer > 1.0 && Math.floor(ped.scanTimer * 6) % 2 === 0;
        const targetMat = isAmber ? this.mats.ledAmber : this.mats.ledGreen;
        if (ped.ledMesh.material !== targetMat) {
          ped.ledMesh.material = targetMat;
        }
        ped.guard.rightArmGroup.rotation.x = -0.82 + Math.sin(phase * 5.5) * 0.3;
        ped.guard.rightArmGroup.rotation.z = Math.cos(phase * 4.0) * 0.2;
      } else {
        if (ped.ledMesh.material !== this.mats.ledGreen) {
          ped.ledMesh.material = this.mats.ledGreen;
        }
        ped.guard.rightArmGroup.rotation.x += (-0.22 - ped.guard.rightArmGroup.rotation.x) * Math.min(1, dt * 5);
        ped.guard.rightArmGroup.rotation.z += (0 - ped.guard.rightArmGroup.rotation.z) * Math.min(1, dt * 5);
      }
    }

    if (this.cctvLedInst && this.lockdownMode) {
      this.cctvLedInst.material = Math.floor(this.elapsed * 4) % 2 === 0 ? this.mats.ledRed : this.mats.ledAmber;
    }

    // Sweep rooftop overwatch guards left & right (zero allocations)
    for (let i = 0; i < this.rooftopPosts.length; i++) {
      const post = this.rooftopPosts[i]!;
      post.upperRig.rotation.y = Math.sin(this.elapsed * 0.55 + i * 1.7) * 0.28;
      const ledMat = this.lockdownMode
        ? Math.floor(this.elapsed * 4) % 2 === 0
          ? this.mats.ledRed
          : this.mats.ledAmber
        : this.mats.ledGreen;
      if (post.beaconLed.material !== ledMat) {
        post.beaconLed.material = ledMat;
      }
    }

    this.limousine?.update(this.elapsed);

    // Update 2 animated foot patrol guards (zero allocations)
    for (let i = 0; i < this.patrols.length; i++) {
      const p = this.patrols[i]!;
      if (this.lockdownMode) {
        p.guard.leftLegGroup.rotation.x = 0;
        p.guard.rightLegGroup.rotation.x = 0;
        p.guard.leftArmGroup.rotation.x = 0;
        p.guard.rightArmGroup.rotation.x = 0;
        p.guard.headGroup.rotation.y = Math.sin(this.elapsed * 1.6 + i) * 0.35;
        continue;
      }

      if (p.pauseTimer > 0) {
        p.pauseTimer = Math.max(0, p.pauseTimer - dt);
        p.guard.leftLegGroup.rotation.x *= 0.85;
        p.guard.rightLegGroup.rotation.x *= 0.85;
        p.guard.leftArmGroup.rotation.x *= 0.85;
        p.guard.rightArmGroup.rotation.x *= 0.85;
        p.guard.headGroup.rotation.y = Math.sin(this.elapsed * 1.4 + i) * 0.3;
        continue;
      }

      const wpA = p.waypoints[p.segIndex]!;
      const nextIdx = (p.segIndex + 1) % p.waypoints.length;
      const wpB = p.waypoints[nextIdx]!;
      const dx = wpB[0] - wpA[0];
      const dz = wpB[1] - wpA[1];
      const segLen = Math.hypot(dx, dz) || 1;
      p.segProgress += (1.15 * dt) / segLen;
      if (p.segProgress >= 1) {
        p.segProgress = 0;
        p.segIndex = nextIdx;
        if (nextIdx % 2 === 0) p.pauseTimer = 2.5;
      }
      const curA = p.waypoints[p.segIndex]!;
      const curB = p.waypoints[(p.segIndex + 1) % p.waypoints.length]!;
      this.patrolScratchPos.x = curA[0] + (curB[0] - curA[0]) * p.segProgress;
      this.patrolScratchPos.z = curA[1] + (curB[1] - curA[1]) * p.segProgress;
      resolveWhiteHouseLocalCircle2D(this.patrolScratchPos, 0.45);

      const moveDx = this.patrolScratchPos.x - p.guard.group.position.x;
      const moveDz = this.patrolScratchPos.z - p.guard.group.position.z;
      p.guard.group.position.set(this.patrolScratchPos.x, 0.042, this.patrolScratchPos.z);
      if (moveDx * moveDx + moveDz * moveDz > 1e-6) {
        p.guard.group.rotation.y = Math.atan2(moveDx, moveDz);
      } else {
        p.guard.group.rotation.y = Math.atan2(curB[0] - curA[0], curB[1] - curA[1]);
      }

      p.walkPhase += dt * 6.2;
      const swing = Math.sin(p.walkPhase) * 0.42;
      p.guard.leftLegGroup.rotation.x = swing;
      p.guard.rightLegGroup.rotation.x = -swing;
      p.guard.leftArmGroup.rotation.x = -swing * 0.65;
      p.guard.rightArmGroup.rotation.x = swing * 0.65;
      p.guard.headGroup.rotation.y = Math.sin(this.elapsed * 0.8 + i) * 0.12;
    }
  }
}

export interface CornerOverwatchTowerInstance {
  group: THREE.Group;
  upperRig: THREE.Group;
  ptzGimbal: THREE.Group;
  searchlightGroup: THREE.Group;
  searchlightLensMat: THREE.MeshStandardMaterial;
  beaconLed: THREE.Mesh;
}

/**
 * Low-Profile Modern Security Overwatch Tower (~5.35m roof height) with true hollow
 * outward-flared panoramic glass cabin, articulated Secret Service officer, and roof sensor suite.
 */
export function createCornerOverwatchTower(mats: SecurityMaterialSet): CornerOverwatchTowerInstance {
  const group = new THREE.Group();
  const staticRaw = new THREE.Group();

  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.78 });
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x2a313c, roughness: 0.48, metalness: 0.08 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x323942, roughness: 0.72, metalness: 0.08 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x2b323c, roughness: 0.48, metalness: 0.08 });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0x282f38, roughness: 0.55, metalness: 0.08 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.76 });
  const trimSilverMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe8, roughness: 0.3, metalness: 0.14 });
  const radomeCollarMat = new THREE.MeshStandardMaterial({ color: 0x46505c, roughness: 0.46, metalness: 0.12 });
  const radomeShellMat = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.52, metalness: 0.04 });
  const hvacMat = new THREE.MeshStandardMaterial({ color: 0x737d87, roughness: 0.58, metalness: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x466780,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.FrontSide,
    roughness: 0.15,
  });
  const monitorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x343e4c, roughness: 0.78 });
  const uniformMat = new THREE.MeshStandardMaterial({ color: 0x253040, roughness: 0.82, metalness: 0.06 });
  const flirLensMat = new THREE.MeshStandardMaterial({
    color: 0x4db6e5,
    emissive: 0x26799e,
    emissiveIntensity: 0.55,
    roughness: 0.15,
  });
  const searchlightLensMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xfff5d6,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const sconceGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xfff3d1,
    emissiveIntensity: 1.15,
    roughness: 0.25,
  });
  const inkLineMat = new THREE.LineBasicMaterial({ color: 0x2c2824, opacity: 0.65, transparent: true, depthWrite: false });

  const addPart = (
    parent: THREE.Group,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    outline = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData['outline'] = outline;
    parent.add(m);
    return m;
  };

  // 1. Stone Foundation Pad (3.4m x 3.4m, y = 0..0.04m)
  addPart(staticRaw, 3.4, 0.04, 3.4, 0, 0.02, 0, mats.catchPostCream);

  // 2. Elevated Modern-Neoclassical Pedestal (y = 0.04..2.55m, strictly 0.02m below catwalkBottomY = 2.57m)
  addPart(staticRaw, 1.88, 2.51, 1.88, 0, 1.295, 0, limestoneMat);
  for (const cx of [-0.9, 0.9]) {
    for (const cz of [-0.9, 0.9]) {
      addPart(staticRaw, 0.24, 2.51, 0.24, cx, 1.295, cz, gunmetalMat);
    }
  }
  addPart(staticRaw, 1.94, 0.06, 1.94, 0, 0.88, 0, gunmetalMat);
  addPart(staticRaw, 1.94, 0.06, 1.94, 0, 1.76, 0, gunmetalMat);

  // Upgraded Ground Armored Doorway (-Z): threshold, recessed panel, vision slit, sconce & keypad
  addPart(staticRaw, 1.12, 0.1, 0.36, 0, 0.09, -1.1, mats.catchPostCream);
  addPart(staticRaw, 0.88, 2.02, 0.06, 0, 1.15, -0.95, doorMat);
  addPart(staticRaw, 0.64, 0.72, 0.02, 0, 0.68, -0.985, deskMat, false);
  addPart(staticRaw, 0.46, 0.18, 0.024, 0, 1.74, -0.985, glassMat, false);
  addPart(staticRaw, 0.14, 0.04, 0.04, 0.28, 1.1, -1.0, trimSilverMat, false);
  addPart(staticRaw, 0.1, 0.16, 0.04, 0.56, 1.24, -0.96, doorMat);
  addPart(staticRaw, 0.03, 0.03, 0.02, 0.56, 1.28, -0.985, mats.ledGreen, false);
  // Exterior security bulkhead sconce light above door
  addPart(staticRaw, 0.22, 0.12, 0.12, 0, 2.28, -0.99, gunmetalMat);
  addPart(staticRaw, 0.16, 0.07, 0.04, 0, 2.27, -1.05, sconceGlowMat, false);

  // Exterior caged safety ladder (-X) with 3 curved safety hoops & catwalk access hatch
  for (const lz of [-0.52, -0.18]) {
    addPart(staticRaw, 0.05, 2.65, 0.05, -1.04, 1.34, lz, mats.wandBlack);
  }
  for (let r = 0; r < 8; r++) {
    addPart(staticRaw, 0.04, 0.04, 0.34, -1.04, 0.3 + r * 0.32, -0.35, mats.wandBlack, false);
  }
  for (const hy of [1.48, 1.96, 2.44]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 6, 12, Math.PI), mats.wandBlack);
    hoop.rotation.x = Math.PI / 2;
    hoop.rotation.z = Math.PI / 2;
    hoop.position.set(-1.08, hy, -0.35);
    staticRaw.add(hoop);
  }

  // 3. Cantilevered Catwalk (y = 2.65m, 3.0m x 3.0m), 4 Knee Braces, Hatch, Downlights & Railing
  addPart(staticRaw, 3.0, 0.08, 3.0, 0, 2.61, 0, deckMat);
  addPart(staticRaw, 0.48, 0.04, 0.64, -1.16, 2.66, -0.35, gunmetalMat); // Access hatch plate
  // 45-degree diagonal steel support knee braces from pedestal corners to catwalk corners
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const brace = addPart(staticRaw, 0.09, 0.96, 0.09, sx * 1.15, 2.22, sz * 1.15, gunmetalMat);
      brace.rotation.z = -sx * 0.62;
      brace.rotation.x = sz * 0.62;
      addPart(staticRaw, 0.1, 0.04, 0.1, sx * 1.32, 2.55, sz * 1.32, sconceGlowMat, false);
    }
  }
  for (const side of [-1.46, 1.46]) {
    addPart(staticRaw, 2.96, 0.04, 0.04, 0, 3.6, side, mats.wandBlack);
    addPart(staticRaw, 2.96, 0.03, 0.03, 0, 3.15, side, mats.wandBlack, false);
  }
  // +X railing continuous; -X railing split cleanly around ladder hatch (z = -0.68..0.0)
  addPart(staticRaw, 0.04, 0.04, 2.96, 1.46, 3.6, 0, mats.wandBlack);
  addPart(staticRaw, 0.03, 0.03, 2.96, 1.46, 3.15, 0, mats.wandBlack, false);
  addPart(staticRaw, 0.04, 0.04, 0.78, -1.46, 3.6, -1.07, mats.wandBlack);
  addPart(staticRaw, 0.03, 0.03, 0.78, -1.46, 3.15, -1.07, mats.wandBlack, false);
  addPart(staticRaw, 0.04, 0.04, 1.46, -1.46, 3.6, 0.73, mats.wandBlack);
  addPart(staticRaw, 0.03, 0.03, 1.46, -1.46, 3.15, 0.73, mats.wandBlack, false);
  for (const px of [-1.46, 0, 1.46]) {
    for (const pz of [-1.46, 1.46]) {
      addPart(staticRaw, 0.05, 0.95, 0.05, px, 3.125, pz, mats.wandBlack);
    }
  }
  addPart(staticRaw, 0.05, 0.95, 0.05, 1.46, 3.125, 0, mats.wandBlack);
  addPart(staticRaw, 0.05, 0.95, 0.05, -1.46, 3.125, -0.68, mats.wandBlack);
  addPart(staticRaw, 0.05, 0.95, 0.05, -1.46, 3.125, 0.0, mats.wandBlack);

  // 4. True Hollow 360-Degree Outward-Flared Panoramic Glass Cabin (y = 2.65..4.95m)
  // Raised interior cabin floor slab (+0.025m above catwalkTopY = 2.65m, inset 0.02m inside knee walls)
  addPart(staticRaw, 1.88, 0.025, 1.88, 0, 2.6625, 0, deckMat, false);

  const flareAngle = Math.atan2(0.15, 2.3);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const m = addPart(staticRaw, 0.12, 2.32, 0.12, sx * 1.075, 3.8, sz * 1.075, gunmetalMat);
      m.rotation.z = -sx * flareAngle;
      m.rotation.x = sz * flareAngle;
    }
  }
  // 4 separate perimeter knee walls inset 0.015m between corner mullions (-Z split for cabin entry door)
  addPart(staticRaw, 1.88, 0.85, 0.09, 0, 3.1, 1.0, gunmetalMat);
  addPart(staticRaw, 0.56, 0.85, 0.09, -0.66, 3.1, -1.0, gunmetalMat);
  addPart(staticRaw, 0.56, 0.85, 0.09, 0.66, 3.1, -1.0, gunmetalMat);
  addPart(staticRaw, 0.09, 0.85, 1.88, 1.0, 3.1, 0, gunmetalMat);
  addPart(staticRaw, 0.09, 0.85, 1.88, -1.0, 3.1, 0, gunmetalMat);
  addPart(staticRaw, 1.9, 0.04, 0.11, 0, 3.545, 1.0, trimSilverMat, false);
  addPart(staticRaw, 0.56, 0.04, 0.11, -0.66, 3.545, -1.0, trimSilverMat, false);
  addPart(staticRaw, 0.56, 0.04, 0.11, 0.66, 3.545, -1.0, trimSilverMat, false);
  addPart(staticRaw, 0.11, 0.04, 1.9, 1.0, 3.545, 0, trimSilverMat, false);
  addPart(staticRaw, 0.11, 0.04, 1.9, -1.0, 3.545, 0, trimSilverMat, false);

  // Framed steel-and-glass cabin entry door on inward (-Z) wall (x in [-0.38, +0.38])
  addPart(staticRaw, 0.06, 1.96, 0.09, -0.36, 3.655, -1.02, gunmetalMat);
  addPart(staticRaw, 0.06, 1.96, 0.09, 0.36, 3.655, -1.02, gunmetalMat);
  addPart(staticRaw, 0.78, 0.06, 0.09, 0, 4.65, -1.02, gunmetalMat);
  addPart(staticRaw, 0.66, 0.85, 0.05, 0, 3.1, -1.02, doorMat);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.96), glassMat);
  doorGlass.position.set(0, 4.08, -1.05);
  doorGlass.rotation.y = Math.PI;
  group.add(doorGlass);

  // Single-sided outward-facing panoramic glass panes inset 0.015m inside steel mullions/fascia
  // (-Z wall split cleanly around the entry door opening so door glass never overlaps wall glass)
  const addWindowPane = (w: number, h: number, x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
    pane.position.set(x, y, z);
    pane.rotation.set(rx, ry, rz);
    group.add(pane);
  };
  addWindowPane(1.94, 1.32, 0, 4.24, 1.07, -flareAngle, 0, 0);
  addWindowPane(0.56, 1.32, -0.68, 4.24, -1.07, flareAngle, Math.PI, 0);
  addWindowPane(0.56, 1.32, 0.68, 4.24, -1.07, flareAngle, Math.PI, 0);
  addWindowPane(1.94, 1.32, 1.07, 4.24, 0, 0, Math.PI / 2, flareAngle);
  addWindowPane(1.94, 1.32, -1.07, 4.24, 0, 0, -Math.PI / 2, -flareAngle);

  // 5. Slim Front Command Desk (0.02m clear of walls, seated on cabinFloorTopY = 2.675m)
  addPart(staticRaw, 1.6, 0.07, 0.4, 0, 3.46, 0.735, deskMat);
  addPart(staticRaw, 1.62, 0.025, 0.04, 0, 3.47, 0.525, trimSilverMat, false);
  for (const dx of [-0.72, 0.72]) {
    addPart(staticRaw, 0.06, 0.75, 0.32, dx, 3.05, 0.735, deskMat);
  }
  addPart(staticRaw, 0.36, 0.03, 0.16, 0, 3.51, 0.675, gunmetalMat, false);
  for (const mx of [-0.38, 0.38]) {
    addPart(staticRaw, 0.05, 0.12, 0.05, mx, 3.55, 0.815, gunmetalMat, false);
    const monGroup = new THREE.Group();
    monGroup.position.set(mx, 3.7, 0.805);
    monGroup.rotation.y = mx > 0 ? -0.22 : 0.22;
    addPart(monGroup, 0.42, 0.25, 0.04, 0, 0, 0, doorMat, false);
    // Cyan display quad pushed +0.012m cleanly proud of bezel face (z = -0.02 - 0.012 = -0.032)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.2), monitorMat);
    scr.position.set(0, 0, -0.032);
    scr.rotation.y = Math.PI;
    monGroup.add(scr);
    staticRaw.add(monGroup);
  }

  // Articulated Secret Service Officer standing on cabinFloorTopY = 2.675m behind desk
  const guardGroup = new THREE.Group();
  guardGroup.position.set(0, 2.675, 0.12);
  addPart(guardGroup, 0.15, 0.78, 0.17, -0.1, 0.39, 0, uniformMat);
  addPart(guardGroup, 0.15, 0.78, 0.17, 0.1, 0.39, 0, uniformMat);
  addPart(guardGroup, 0.38, 0.12, 0.22, 0, 0.79, 0, mats.wandBlack, false);

  const upperRig = new THREE.Group();
  upperRig.position.set(0, 0.85, 0);
  addPart(upperRig, 0.4, 0.5, 0.23, 0, 0.25, 0, uniformMat);
  addPart(upperRig, 0.42, 0.38, 0.27, 0, 0.26, 0, vestMat);
  addPart(upperRig, 0.07, 0.07, 0.02, 0.11, 0.34, 0.145, mats.goldBadge, false);
  addPart(upperRig, 0.015, 0.22, 0.015, -0.2, 0.55, -0.08, mats.wandBlack, false);
  addPart(upperRig, 0.2, 0.21, 0.2, 0, 0.64, 0, mats.skinWarm, false);
  addPart(upperRig, 0.22, 0.12, 0.22, 0, 0.72, 0, vestMat);
  addPart(upperRig, 0.18, 0.045, 0.04, 0, 0.66, 0.1, mats.sunglasses, false);
  addPart(upperRig, 0.1, 0.38, 0.1, -0.25, 0.32, 0.1, uniformMat, false).rotation.x = -0.75;
  addPart(upperRig, 0.1, 0.38, 0.1, 0.25, 0.32, 0.1, uniformMat, false).rotation.x = -0.75;
  addPart(upperRig, 0.16, 0.06, 0.12, 0, 0.54, 0.18, mats.wandBlack, false);
  guardGroup.add(upperRig);
  group.add(guardGroup);

  // 6. Sculpted Modern Roof Crown (+0.28m chamfered hip cap) & Pedestal-Mounted Sensor Suite
  addPart(staticRaw, 3.3, 0.14, 3.3, 0, 4.98, 0, limestoneMat);
  {
    const A: [number, number, number] = [-1.58, 5.05, -1.58];
    const B: [number, number, number] = [1.58, 5.05, -1.58];
    const C: [number, number, number] = [1.58, 5.05, 1.58];
    const D: [number, number, number] = [-1.58, 5.05, 1.58];
    const E: [number, number, number] = [-1.18, 5.33, -1.18];
    const F: [number, number, number] = [1.18, 5.33, -1.18];
    const G: [number, number, number] = [1.18, 5.33, 1.18];
    const H: [number, number, number] = [-1.18, 5.33, 1.18];
    const rp: number[] = [];
    const pq = (p0: number[], p1: number[], p2: number[], p3: number[]) => {
      rp.push(p0[0]!, p0[1]!, p0[2]!, p1[0]!, p1[1]!, p1[2]!, p2[0]!, p2[1]!, p2[2]!);
      rp.push(p0[0]!, p0[1]!, p0[2]!, p2[0]!, p2[1]!, p2[2]!, p3[0]!, p3[1]!, p3[2]!);
    };
    pq(D, C, G, H);
    pq(B, A, E, F);
    pq(A, D, H, E);
    pq(C, B, F, G);
    pq(H, G, F, E);
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rGeo.computeVertexNormals();
    const rMesh = new THREE.Mesh(rGeo, slateRoofMat);
    rMesh.castShadow = true;
    rMesh.receiveShadow = true;
    rMesh.userData['outline'] = true;
    staticRaw.add(rMesh);
  }

  // Rounded Hemispherical Radar Dome on brushed gunmetal collar pedestal
  const rCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.1, 16), radomeCollarMat);
  rCollar.position.set(-0.58, 5.38, -0.45);
  rCollar.userData['outline'] = true;
  staticRaw.add(rCollar);
  const rDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    radomeShellMat,
  );
  rDome.position.set(-0.58, 5.43, -0.45);
  rDome.castShadow = true;
  staticRaw.add(rDome);

  // Coiled-Base Tactical Comms Whip Antennas & Mini Rooftop HVAC Unit
  for (const ax of [-0.95, 0.95]) {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.08, 8), radomeCollarMat);
    coil.position.set(ax, 5.37, -0.92);
    staticRaw.add(coil);
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.52, 6), mats.wandBlack);
    whip.position.set(ax, 5.66, -0.92);
    staticRaw.add(whip);
  }
  addPart(staticRaw, 0.58, 0.24, 0.42, 0.55, 5.45, -0.68, hvacMat);
  addPart(staticRaw, 0.4, 0.04, 0.28, 0.55, 5.58, -0.68, gunmetalMat, false);

  // Pedestal-Mounted PTZ Thermal Camera
  addPart(staticRaw, 0.12, 0.18, 0.12, 0, 5.42, 0.65, radomeCollarMat);
  const ptzGimbal = new THREE.Group();
  ptzGimbal.position.set(0, 5.56, 0.65);
  const ptzCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 12), gunmetalMat);
  ptzCyl.rotation.x = Math.PI / 2;
  ptzGimbal.add(ptzCyl);
  const ptzLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), flirLensMat);
  ptzLens.rotation.x = Math.PI / 2;
  ptzLens.position.set(0, 0, 0.12);
  ptzGimbal.add(ptzLens);
  const recLed = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), mats.ledRed);
  recLed.position.set(0.055, 0.04, 0.11);
  ptzGimbal.add(recLed);
  group.add(ptzGimbal);

  // Pedestal-Mounted Cylindrical Searchlight on Forked U-Bracket
  addPart(staticRaw, 0.12, 0.16, 0.12, 0.78, 5.41, 0.78, radomeCollarMat);
  const searchlightGroup = new THREE.Group();
  searchlightGroup.position.set(0.78, 5.56, 0.78);
  const slCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.24, 12), gunmetalMat);
  slCyl.rotation.x = Math.PI / 2 + 0.38;
  searchlightGroup.add(slCyl);
  const slLens = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12), searchlightLensMat);
  slLens.rotation.x = Math.PI / 2 + 0.38;
  slLens.position.set(0, -0.045, 0.11);
  searchlightGroup.add(slLens);
  group.add(searchlightGroup);

  const beaconLed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mats.ledRed);
  beaconLed.position.set(-0.58, 5.73, -0.45);
  group.add(beaconLed);

  const inkPos: number[] = [];
  const tempV = new THREE.Vector3();
  staticRaw.updateMatrixWorld(true);
  staticRaw.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.userData['outline'] === true) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 26);
      const pos = edges.getAttribute('position');
      if (pos) {
        for (let i = 0; i < pos.count; i++) {
          tempV.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
          inkPos.push(tempV.x, tempV.y, tempV.z);
        }
      }
      edges.dispose();
    }
  });
  const optStatic = optimizeStaticGroup(staticRaw);
  staticRaw.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.geometry.dispose();
  });
  group.add(optStatic);
  if (inkPos.length > 0) {
    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPos, 3));
    group.add(new THREE.LineSegments(inkGeo, inkLineMat));
  }

  upperRig.userData['dynamic'] = true;
  ptzGimbal.userData['dynamic'] = true;
  searchlightGroup.userData['dynamic'] = true;
  beaconLed.userData['dynamic'] = true;
  return { group, upperRig, ptzGimbal, searchlightGroup, searchlightLensMat, beaconLed };
}
