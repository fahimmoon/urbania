import * as THREE from 'three';
import { TextureLibrary } from '../../../assets/TextureLibrary';
import { StylizedMaterialFactory } from '../../../theme/StylizedMaterialFactory';
import type { ThemePreset } from '../../../theme/UrbaniaTheme';

export interface WhiteHouseMaterialSet {
  lawn: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  rusticated: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  markingWhite: THREE.MeshStandardMaterial;
  markingAmber: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  bannerTerracotta: THREE.MeshStandardMaterial;
  bannerGold: THREE.MeshStandardMaterial;
  windsockOrange: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  waterJet: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  beaconAmber: THREE.MeshStandardMaterial;
  foliageOlive: THREE.MeshStandardMaterial;
  foliageSage: THREE.MeshStandardMaterial;
  terracottaDeck: THREE.MeshStandardMaterial;
  rosePink: THREE.MeshStandardMaterial;
  roseTerracotta: THREE.MeshStandardMaterial;
  lavenderFlower: THREE.MeshStandardMaterial;
  crimsonFlower: THREE.MeshStandardMaterial;
  scarletFlower: THREE.MeshStandardMaterial;
  tympanum: THREE.MeshStandardMaterial;
  evergreen: THREE.MeshStandardMaterial;
  areawayStone: THREE.MeshStandardMaterial;
  boxwoodDark: THREE.MeshStandardMaterial;
  boxwoodMid: THREE.MeshStandardMaterial;
  boxwoodLight: THREE.MeshStandardMaterial;
  basinFloorTeal: THREE.MeshStandardMaterial;
  aquaWater: THREE.MeshStandardMaterial;
  crimsonBase: THREE.MeshStandardMaterial;
  curbCream: THREE.MeshStandardMaterial;
  blushPink: THREE.MeshStandardMaterial;
  butterYellow: THREE.MeshStandardMaterial;
  softCoral: THREE.MeshStandardMaterial;
  softPeach: THREE.MeshStandardMaterial;
  tennisApron: THREE.MeshStandardMaterial;
  tennisCourt: THREE.MeshStandardMaterial;
  wisteriaLavender: THREE.MeshStandardMaterial;
  inkLine: THREE.LineBasicMaterial;
}

let cachedMats: WhiteHouseMaterialSet | null = null;

export function getWhiteHouseMaterials(theme: ThemePreset): WhiteHouseMaterialSet {
  if (cachedMats) {
    return cachedMats;
  }

  const factory = new StylizedMaterialFactory(theme);
  const texLib = TextureLibrary.getInstance();

  cachedMats = {
    lawn: factory.createMaterial({
      color: 0xffffff,
      map: texLib.getSeamlessMeadowTexture(),
      kind: 'matte_grass',
      roughness: 0.92,
      metalness: 0.0,
    }),
    limestone: factory.createMaterial({
      color: 0xf4f1ea,
      kind: 'matte_stone',
      roughness: 0.86,
    }),
    rusticated: factory.createMaterial({
      color: 0xe2dcd0,
      map: texLib.getStackedStoneTexture(),
      kind: 'matte_stone',
      roughness: 0.88,
    }),
    slateRoof: factory.createMaterial({
      color: 0x6d7680,
      kind: 'matte_roof',
      roughness: 0.82,
    }),
    travertine: factory.createMaterial({
      color: 0xddd6c8,
      kind: 'matte_stone',
      roughness: 0.86,
    }),
    asphalt: factory.createMaterial({
      color: 0x4a5058,
      kind: 'matte_stone',
      roughness: 0.88,
    }),
    markingWhite: factory.createMaterial({
      color: 0xf7f3ea,
      kind: 'matte_stone',
      roughness: 0.8,
    }),
    markingAmber: factory.createMaterial({
      color: 0xe6b84c,
      kind: 'matte_stone',
      roughness: 0.78,
    }),
    wroughtIron: factory.createMaterial({
      color: 0x2a2e33,
      kind: 'architectural_steel',
      metalness: 0.22,
      roughness: 0.5,
    }),
    walnut: factory.createMaterial({
      color: 0x6e4427,
      kind: 'matte_wood',
      roughness: 0.78,
    }),
    bannerTerracotta: factory.createMaterial({
      color: 0xc85a32,
      kind: 'matte_wood',
      roughness: 0.8,
    }),
    bannerGold: factory.createMaterial({
      color: 0xe6b84c,
      kind: 'matte_wood',
      roughness: 0.7,
    }),
    windsockOrange: factory.createMaterial({
      color: 0xe0622c,
      kind: 'matte_wood',
      roughness: 0.78,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: texLib.getArchitecturalGlassTexture(),
      emissive: 0x8fb8d6,
      emissiveIntensity: 0.14,
      roughness: 0.1,
      metalness: 0.45,
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x58b0d8,
      emissive: 0x2b6b8a,
      emissiveIntensity: 0.2,
      roughness: 0.12,
      metalness: 0.1,
    }),
    waterJet: new THREE.MeshStandardMaterial({
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.82,
      roughness: 0.15,
    }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: 0xffe5a8,
      emissive: 0xffe5a8,
      emissiveIntensity: 0.9,
      roughness: 0.4,
    }),
    beaconAmber: new THREE.MeshStandardMaterial({
      color: 0xffbe3b,
      emissive: 0xffbe3b,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    }),
    foliageOlive: factory.createMaterial({
      color: 0x527d3e,
      kind: 'matte_grass',
      roughness: 0.85,
    }),
    foliageSage: factory.createMaterial({
      color: 0x76a65a,
      kind: 'matte_grass',
      roughness: 0.84,
    }),
    terracottaDeck: factory.createMaterial({
      color: 0xb85d46,
      kind: 'matte_stone',
      roughness: 0.85,
    }),
    rosePink: factory.createMaterial({
      color: 0xd97a8c,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    roseTerracotta: factory.createMaterial({
      color: 0xd96b43,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    lavenderFlower: factory.createMaterial({
      color: 0x9b7eb8,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    crimsonFlower: factory.createMaterial({
      color: 0xc9382b,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    scarletFlower: factory.createMaterial({
      color: 0xe04b3c,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    tympanum: factory.createMaterial({
      color: 0xece6da,
      kind: 'matte_stone',
      roughness: 0.86,
    }),
    evergreen: factory.createMaterial({
      color: 0x4c7340,
      kind: 'matte_grass',
      roughness: 0.85,
    }),
    areawayStone: factory.createMaterial({
      color: 0xcbc5b8,
      kind: 'matte_stone',
      roughness: 0.88,
    }),
    boxwoodDark: factory.createMaterial({
      color: 0x3f6033,
      kind: 'matte_grass',
      roughness: 0.86,
    }),
    boxwoodMid: factory.createMaterial({
      color: 0x4b6f3d,
      kind: 'matte_grass',
      roughness: 0.85,
    }),
    boxwoodLight: factory.createMaterial({
      color: 0x587e46,
      kind: 'matte_grass',
      roughness: 0.84,
    }),
    basinFloorTeal: factory.createMaterial({
      color: 0x9ec4c8,
      kind: 'matte_stone',
      roughness: 0.82,
    }),
    aquaWater: new THREE.MeshStandardMaterial({
      color: 0xa6e2ea,
      emissive: 0x5faec0,
      emissiveIntensity: 0.16,
      roughness: 0.12,
      metalness: 0.08,
    }),
    crimsonBase: factory.createMaterial({
      color: 0xb82d26,
      kind: 'matte_grass',
      roughness: 0.86,
    }),
    curbCream: factory.createMaterial({
      color: 0xece7dd,
      kind: 'matte_stone',
      roughness: 0.84,
    }),
    blushPink: factory.createMaterial({
      color: 0xe8a0b4,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    butterYellow: factory.createMaterial({
      color: 0xf0d27a,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    softCoral: factory.createMaterial({
      color: 0xe07b6a,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    softPeach: factory.createMaterial({
      color: 0xf2b08a,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    tennisApron: factory.createMaterial({
      color: 0x3d6646,
      kind: 'matte_stone',
      roughness: 0.88,
    }),
    tennisCourt: factory.createMaterial({
      color: 0x4f7e58,
      kind: 'matte_stone',
      roughness: 0.84,
    }),
    wisteriaLavender: factory.createMaterial({
      color: 0xc6a8e2,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    inkLine: new THREE.LineBasicMaterial({
      color: 0x2c2824,
      opacity: 0.6,
      transparent: true,
      depthWrite: false,
    }),
  };

  return cachedMats;
}

export function addBox(
  group: THREE.Group,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
  includeOutline = true,
): THREE.Mesh {
  const w = Math.abs(x1 - x0);
  const h = Math.abs(y1 - y0);
  const d = Math.abs(z1 - z0);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.userData['outline'] = includeOutline;
  group.add(mesh);
  return mesh;
}

export function addPlinthSeg(
  group: THREE.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  mats: WhiteHouseMaterialSet,
): void {
  addBox(group, x0, x1, 0, 1.0, z0, z1, mats.rusticated);
  addBox(group, x0 - 0.02, x1 + 0.02, 1.0, 1.07, z0 - 0.02, z1 + 0.02, mats.limestone);
}

function createFlutedShaftGeo(rBottom: number, rTop: number, height: number): THREE.BufferGeometry {
  const flutes = 16;
  const segs = flutes * 2;
  const halfH = height * 0.5;
  const positions: number[] = [];

  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const f0 = i % 2 === 0 ? 1.0 : 0.92;
    const f1 = (i + 1) % 2 === 0 ? 1.0 : 0.92;

    const b0x = Math.cos(a0) * rBottom * f0;
    const b0z = Math.sin(a0) * rBottom * f0;
    const b1x = Math.cos(a1) * rBottom * f1;
    const b1z = Math.sin(a1) * rBottom * f1;

    const t0x = Math.cos(a0) * rTop * f0;
    const t0z = Math.sin(a0) * rTop * f0;
    const t1x = Math.cos(a1) * rTop * f1;
    const t1z = Math.sin(a1) * rTop * f1;

    positions.push(b0x, -halfH, b0z, t0x, halfH, t0z, t1x, halfH, t1z);
    positions.push(b0x, -halfH, b0z, t1x, halfH, t1z, b1x, -halfH, b1z);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function addClassicalColumn(
  group: THREE.Group,
  x: number,
  z: number,
  yBottom: number,
  yTop: number,
  radius: number,
  mats: WhiteHouseMaterialSet,
  rotY = 0,
  fluted = false,
): void {
  const cg = new THREE.Group();
  cg.position.set(x, 0, z);
  cg.rotation.y = rotY;

  addBox(
    cg,
    -radius * 1.4,
    radius * 1.4,
    yBottom,
    yBottom + 0.16,
    -radius * 1.4,
    radius * 1.4,
    mats.limestone,
  );
  const torusB1 = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.14, radius * 0.15, 6, 14), mats.limestone);
  torusB1.rotation.x = Math.PI / 2;
  torusB1.position.set(0, yBottom + 0.2, 0);
  cg.add(torusB1);
  const torusB2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.04, radius * 0.12, 6, 14), mats.limestone);
  torusB2.rotation.x = Math.PI / 2;
  torusB2.position.set(0, yBottom + 0.28, 0);
  cg.add(torusB2);

  const shaftH = yTop - yBottom - 0.62;
  const shaftGeo = fluted
    ? createFlutedShaftGeo(radius, radius * 0.85, shaftH)
    : new THREE.CylinderGeometry(radius * 0.88, radius, shaftH, 16);
  const shaft = new THREE.Mesh(shaftGeo, mats.limestone);
  shaft.position.set(0, yBottom + 0.32 + shaftH * 0.5, 0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  shaft.userData['outline'] = true;
  cg.add(shaft);

  // Ionic volute capital: necking ring, echinus cushion, paired horizontal scroll bolsters along X, abacus cap
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.92, radius * 0.1, 6, 12), mats.limestone);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.set(0, yTop - 0.3, 0);
  cg.add(neckRing);

  const echinus = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.08, radius * 0.9, 0.1, 12), mats.limestone);
  echinus.position.set(0, yTop - 0.22, 0);
  cg.add(echinus);

  const bolsterGeo = new THREE.CylinderGeometry(radius * 0.44, radius * 0.44, radius * 2.15, 10);
  bolsterGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const bolster = new THREE.Mesh(bolsterGeo, mats.limestone);
    bolster.position.set(side * radius * 0.96, yTop - 0.15, 0);
    bolster.userData['outline'] = true;
    cg.add(bolster);
  }

  const abacusHalf = radius * 1.28;
  addBox(
    cg,
    -abacusHalf,
    abacusHalf,
    yTop - 0.11,
    yTop,
    -abacusHalf,
    abacusHalf,
    mats.limestone,
  );
  group.add(cg);
}

export function addGeorgianWindow(
  group: THREE.Group,
  cx: number,
  cy: number,
  wallFace: number,
  width: number,
  height: number,
  facing: '+Z' | '-Z' | '+X' | '-X',
  lintelKind: 'flat' | 'triangle' | 'segmental',
  mats: WhiteHouseMaterialSet,
): void {
  const wg = new THREE.Group();
  const isZ = facing === '+Z' || facing === '-Z';
  const sign = facing === '+Z' || facing === '+X' ? 1 : -1;

  if (isZ) {
    wg.position.set(cx, cy, wallFace);
    if (sign < 0) wg.rotation.y = Math.PI;
  } else {
    wg.position.set(wallFace, cy, cx);
    wg.rotation.y = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
  }

  addBox(wg, -width * 0.44, width * 0.44, -height * 0.44, height * 0.44, 0.015, 0.032, mats.glass, false, false, false);

  const fT = 0.06;
  addBox(wg, -width * 0.5, width * 0.5, height * 0.5 - fT, height * 0.5, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, -width * 0.5, width * 0.5, -height * 0.5, -height * 0.5 + fT, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, -width * 0.5, -width * 0.5 + fT, -height * 0.5, height * 0.5, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, width * 0.5 - fT, width * 0.5, -height * 0.5, height * 0.5, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, -0.02, 0.02, -height * 0.44, height * 0.44, 0.02, 0.065, mats.limestone, false, false, false);
  addBox(wg, -width * 0.44, width * 0.44, height * 0.14, height * 0.18, 0.02, 0.065, mats.limestone, false, false, false);
  addBox(wg, -width * 0.44, width * 0.44, -height * 0.18, -height * 0.14, 0.02, 0.065, mats.limestone, false, false, false);

  addBox(wg, -width * 0.58, width * 0.58, -height * 0.5 - 0.08, -height * 0.5, 0, 0.13, mats.rusticated, false, true, true);
  addBox(wg, -width * 0.58, width * 0.58, height * 0.5, height * 0.5 + 0.09, 0, 0.13, mats.limestone, false, true, true);

  if (lintelKind === 'triangle') {
    const triShape = new THREE.Shape();
    triShape.moveTo(-width * 0.58, 0);
    triShape.lineTo(width * 0.58, 0);
    triShape.lineTo(0, 0.3);
    triShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.14, bevelEnabled: false });
    const ped = new THREE.Mesh(pedGeo, mats.limestone);
    ped.position.set(0, height * 0.5 + 0.08, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    ped.userData['outline'] = true;
    wg.add(ped);
  } else if (lintelKind === 'segmental') {
    const segShape = new THREE.Shape();
    const hw = width * 0.56;
    segShape.moveTo(-hw, 0);
    segShape.quadraticCurveTo(0, 0.36, hw, 0);
    segShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(segShape, { depth: 0.14, bevelEnabled: false, curveSegments: 12 });
    const ped = new THREE.Mesh(pedGeo, mats.limestone);
    ped.position.set(0, height * 0.5 + 0.08, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    ped.userData['outline'] = true;
    wg.add(ped);
  }

  group.add(wg);
}

export function addHeritageLamp(
  group: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  mats: WhiteHouseMaterialSet,
): void {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 2.2, 7), mats.wroughtIron);
  pole.position.set(x, yBase + 1.1, z);
  pole.userData['outline'] = true;
  group.add(pole);

  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mats.lampGlow);
  globe.position.set(x, yBase + 2.28, z);
  group.add(globe);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 7), mats.wroughtIron);
  cap.position.set(x, yBase + 2.44, z);
  group.add(cap);
}

export function addStoneBench(
  group: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  mats: WhiteHouseMaterialSet,
): void {
  const bg = new THREE.Group();
  bg.position.set(x, 0.03, z);
  bg.rotation.y = rotY;
  addBox(bg, -0.75, 0.75, 0.36, 0.46, -0.24, 0.24, mats.limestone, true, true, true);
  addBox(bg, -0.62, -0.44, 0, 0.36, -0.2, 0.2, mats.rusticated);
  addBox(bg, 0.44, 0.62, 0, 0.36, -0.2, 0.2, mats.rusticated);
  group.add(bg);
}

export function addShadeTree(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: WhiteHouseMaterialSet,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.2 * scale, 1.85 * scale, 7), mats.walnut);
  trunk.position.set(x, 0.925 * scale, z);
  trunk.userData['outline'] = true;
  group.add(trunk);

  for (const [ox, oy, oz, r, mat] of [
    [0, 2.45, 0, 1.12, mats.foliageOlive],
    [0.52, 2.15, 0.32, 0.82, mats.foliageSage],
    [-0.48, 2.22, -0.28, 0.78, mats.foliageOlive],
  ] as [number, number, number, number, THREE.Material][]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
    c.position.set(x + ox * scale, oy * scale, z + oz * scale);
    c.castShadow = true;
    c.receiveShadow = true;
    group.add(c);
  }
}

export function addCypressTree(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: WhiteHouseMaterialSet,
): void {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45 * scale, 2.5 * scale, 8), mats.foliageOlive);
  cone.position.set(x, 1.25 * scale, z);
  cone.castShadow = true;
  cone.receiveShadow = true;
  group.add(cone);
}

export function addAutumnMapleTree(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: WhiteHouseMaterialSet,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.17 * scale, 1.65 * scale, 7), mats.walnut);
  trunk.position.set(x, 0.825 * scale, z);
  trunk.userData['outline'] = true;
  group.add(trunk);

  for (const [ox, oy, oz, r, mat] of [
    [0, 2.25, 0, 0.98, mats.roseTerracotta],
    [0.44, 1.98, 0.28, 0.72, mats.markingAmber],
    [-0.42, 2.04, -0.24, 0.68, mats.softCoral],
    [0.08, 2.55, -0.14, 0.64, mats.butterYellow],
  ] as [number, number, number, number, THREE.Material][]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
    c.position.set(x + ox * scale, oy * scale, z + oz * scale);
    c.castShadow = true;
    c.receiveShadow = true;
    group.add(c);
  }
}

export function addFloweringMagnoliaTree(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: WhiteHouseMaterialSet,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.14 * scale, 1.45 * scale, 7), mats.walnut);
  trunk.position.set(x, 0.725 * scale, z);
  trunk.userData['outline'] = true;
  group.add(trunk);

  for (const [ox, oy, oz, r, mat] of [
    [0, 1.92, 0, 0.82, mats.boxwoodMid],
    [0.36, 1.72, 0.22, 0.56, mats.foliageSage],
    [-0.34, 1.76, -0.2, 0.54, mats.boxwoodMid],
    [0.24, 2.18, -0.18, 0.36, mats.blushPink],
    [-0.22, 2.1, 0.26, 0.34, mats.limestone],
    [0.42, 1.88, -0.12, 0.28, mats.blushPink],
  ] as [number, number, number, number, THREE.Material][]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
    c.position.set(x + ox * scale, oy * scale, z + oz * scale);
    c.castShadow = true;
    c.receiveShadow = true;
    group.add(c);
  }
}

export function addPineCypressCluster(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: WhiteHouseMaterialSet,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.15 * scale, 0.75 * scale, 7), mats.walnut);
  trunk.position.set(x, 0.375 * scale, z);
  trunk.userData['outline'] = true;
  group.add(trunk);

  const lower = new THREE.Mesh(new THREE.ConeGeometry(0.95 * scale, 1.85 * scale, 8), mats.boxwoodDark);
  lower.position.set(x, 1.45 * scale, z);
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  const upper = new THREE.Mesh(new THREE.ConeGeometry(0.68 * scale, 1.55 * scale, 8), mats.evergreen);
  upper.position.set(x, 2.45 * scale, z);
  upper.castShadow = true;
  upper.receiveShadow = true;
  group.add(upper);

  const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38 * scale, 1), mats.boxwoodLight);
  shrub.position.set(x + 0.52 * scale, 0.28 * scale, z + 0.36 * scale);
  group.add(shrub);
}

export function addCivicFlagpole(
  group: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  height: number,
  mats: WhiteHouseMaterialSet,
): void {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, height, 8), mats.limestone);
  pole.position.set(x, yBase + height * 0.5, z);
  pole.userData['outline'] = true;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.bannerGold);
  finial.position.set(x, yBase + height + 0.06, z);
  group.add(finial);

  addBox(
    group,
    x + 0.04,
    x + 1.55,
    yBase + height - 1.05,
    yBase + height - 0.12,
    z - 0.02,
    z + 0.02,
    mats.bannerTerracotta,
    true,
    false,
    true,
  );
  addBox(
    group,
    x + 0.55,
    x + 1.05,
    yBase + height - 0.78,
    yBase + height - 0.38,
    z - 0.03,
    z + 0.03,
    mats.bannerGold,
    false,
    false,
    false,
  );
}
