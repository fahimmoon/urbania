import * as THREE from 'three';
import { optimizeStaticGroup } from '../../assets/GeometryOptimizer';
import { TextureLibrary } from '../../assets/TextureLibrary';
import { StylizedMaterialFactory } from '../../theme/StylizedMaterialFactory';
import { URBANIA_THEME, type ThemePreset } from '../../theme/UrbaniaTheme';

interface TownHallMaterialSet {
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
  inkLine: THREE.LineBasicMaterial;
}

let cachedMats: TownHallMaterialSet | null = null;

function getTownHallMaterials(theme: ThemePreset): TownHallMaterialSet {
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
      color: 0xb55d47,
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
    inkLine: new THREE.LineBasicMaterial({
      color: 0x2c2824,
      opacity: 0.6,
      transparent: true,
      depthWrite: false,
    }),
  };

  return cachedMats;
}

function addBox(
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

function addPlinthSeg(
  group: THREE.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  mats: TownHallMaterialSet,
): void {
  addBox(group, x0, x1, 0, 1.0, z0, z1, mats.rusticated);
  addBox(group, x0 - 0.02, x1 + 0.02, 1.0, 1.07, z0 - 0.02, z1 + 0.02, mats.limestone);
}

function addClassicalColumn(
  group: THREE.Group,
  x: number,
  z: number,
  yBottom: number,
  yTop: number,
  radius: number,
  mats: TownHallMaterialSet,
): void {
  addBox(
    group,
    x - radius * 1.45,
    x + radius * 1.45,
    yBottom,
    yBottom + 0.24,
    z - radius * 1.45,
    z + radius * 1.45,
    mats.limestone,
  );
  const torusB = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.08, radius * 0.16, 6, 12), mats.limestone);
  torusB.rotation.x = Math.PI / 2;
  torusB.position.set(x, yBottom + 0.28, z);
  group.add(torusB);

  const shaftH = yTop - yBottom - 0.56;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius, shaftH, 12), mats.limestone);
  shaft.position.set(x, yBottom + 0.28 + shaftH * 0.5, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  shaft.userData['outline'] = true;
  group.add(shaft);

  addBox(
    group,
    x - radius * 1.45,
    x + radius * 1.45,
    yTop - 0.28,
    yTop,
    z - radius * 1.45,
    z + radius * 1.45,
    mats.limestone,
  );
}

function addGeorgianWindow(
  group: THREE.Group,
  cx: number,
  cy: number,
  wallFace: number,
  width: number,
  height: number,
  facing: '+Z' | '-Z' | '+X' | '-X',
  lintelKind: 'flat' | 'triangle',
  mats: TownHallMaterialSet,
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

  // Outward-layered: glass at +0.025m, white frame/muntins at 0..+0.085m, sill/lintel at +0.13m
  addBox(wg, -width * 0.44, width * 0.44, -height * 0.44, height * 0.44, 0.015, 0.032, mats.glass, false, false, false);

  const fT = 0.06;
  addBox(wg, -width * 0.5, width * 0.5, height * 0.5 - fT, height * 0.5, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, -width * 0.5, width * 0.5, -height * 0.5, -height * 0.5 + fT, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, -width * 0.5, -width * 0.5 + fT, -height * 0.5, height * 0.5, 0, 0.085, mats.limestone, false, false, true);
  addBox(wg, width * 0.5 - fT, width * 0.5, -height * 0.5, height * 0.5, 0, 0.085, mats.limestone, false, false, true);
  // 6-pane Georgian muntin grid
  addBox(wg, -0.02, 0.02, -height * 0.44, height * 0.44, 0.02, 0.065, mats.limestone, false, false, false);
  addBox(wg, -width * 0.44, width * 0.44, height * 0.14, height * 0.18, 0.02, 0.065, mats.limestone, false, false, false);
  addBox(wg, -width * 0.44, width * 0.44, -height * 0.18, -height * 0.14, 0.02, 0.065, mats.limestone, false, false, false);

  // Stone sill & flat header bar
  addBox(wg, -width * 0.58, width * 0.58, -height * 0.5 - 0.08, -height * 0.5, 0, 0.13, mats.rusticated, false, true, true);
  addBox(wg, -width * 0.58, width * 0.58, height * 0.5, height * 0.5 + 0.09, 0, 0.13, mats.limestone, false, true, true);

  if (lintelKind === 'triangle') {
    const triShape = new THREE.Shape();
    triShape.moveTo(-0.62, 0);
    triShape.lineTo(0.62, 0);
    triShape.lineTo(0, 0.3);
    triShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.14, bevelEnabled: false });
    const ped = new THREE.Mesh(pedGeo, mats.limestone);
    ped.position.set(0, height * 0.5 + 0.08, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    ped.userData['outline'] = true;
    wg.add(ped);
  }

  group.add(wg);
}

function addHeritageLamp(
  group: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  mats: TownHallMaterialSet,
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

function addStoneBench(
  group: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  mats: TownHallMaterialSet,
): void {
  const bg = new THREE.Group();
  bg.position.set(x, 0.03, z);
  bg.rotation.y = rotY;
  addBox(bg, -0.75, 0.75, 0.36, 0.46, -0.24, 0.24, mats.limestone, true, true, true);
  addBox(bg, -0.62, -0.44, 0, 0.36, -0.2, 0.2, mats.rusticated);
  addBox(bg, 0.44, 0.62, 0, 0.36, -0.2, 0.2, mats.rusticated);
  group.add(bg);
}

function addShadeTree(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: TownHallMaterialSet,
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

function addCypressTree(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: TownHallMaterialSet,
): void {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45 * scale, 2.5 * scale, 8), mats.foliageOlive);
  cone.position.set(x, 1.25 * scale, z);
  cone.castShadow = true;
  cone.receiveShadow = true;
  group.add(cone);
}

function addCivicFlagpole(
  group: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  height: number,
  mats: TownHallMaterialSet,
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

function createHippedRoofMesh(mat: THREE.Material): THREE.Mesh {
  const positions = [
    // Front (+Z) slope: D(-8.45, 8.48, 4.75), C(8.45, 8.48, 4.75), R1(4.8, 10.65, 0), R0(-4.8, 10.65, 0)
    -8.45, 8.48, 4.75, 8.45, 8.48, 4.75, 4.8, 10.65, 0,
    -8.45, 8.48, 4.75, 4.8, 10.65, 0, -4.8, 10.65, 0,
    // Rear (-Z) slope: B(8.45, 8.48, -4.75), A(-8.45, 8.48, -4.75), R0(-4.8, 10.65, 0), R1(4.8, 10.65, 0)
    8.45, 8.48, -4.75, -8.45, 8.48, -4.75, -4.8, 10.65, 0,
    8.45, 8.48, -4.75, -4.8, 10.65, 0, 4.8, 10.65, 0,
    // Left (-X) hip triangle: A(-8.45, 8.48, -4.75), D(-8.45, 8.48, 4.75), R0(-4.8, 10.65, 0)
    -8.45, 8.48, -4.75, -8.45, 8.48, 4.75, -4.8, 10.65, 0,
    // Right (+X) hip triangle: C(8.45, 8.48, 4.75), B(8.45, 8.48, -4.75), R1(4.8, 10.65, 0)
    8.45, 8.48, 4.75, 8.45, 8.48, -4.75, 4.8, 10.65, 0,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData['outline'] = true;
  return mesh;
}

function addCurvedSweepStaircase(
  group: THREE.Group,
  side: -1 | 1,
  centerZ: number,
  mats: TownHallMaterialSet,
): void {
  const steps = 12;
  const rInner = 3.25;
  const rOuter = 4.55;
  const angStart = (88 * Math.PI) / 180;
  const angEnd = (28 * Math.PI) / 180;

  for (let s = 0; s < steps; s++) {
    const t = s / (steps - 1);
    const t0 = s / steps;
    const t1 = Math.min(1.0, (s + 1.15) / steps);
    const a0 = angStart + t0 * (angEnd - angStart);
    const a1 = angStart + t1 * (angEnd - angStart);
    const stepTopY = Math.max(0.18, 2.15 * (1 - t));

    const shape = new THREE.Shape();
    const x0i = side * Math.sin(a0) * rInner;
    const z0i = centerZ - Math.cos(a0) * rInner;
    const x0o = side * Math.sin(a0) * rOuter;
    const z0o = centerZ - Math.cos(a0) * rOuter;
    const x1o = side * Math.sin(a1) * rOuter;
    const z1o = centerZ - Math.cos(a1) * rOuter;
    const x1i = side * Math.sin(a1) * rInner;
    const z1i = centerZ - Math.cos(a1) * rInner;

    shape.moveTo(x0i, z0i);
    shape.lineTo(x0o, z0o);
    shape.lineTo(x1o, z1o);
    shape.lineTo(x1i, z1i);
    shape.closePath();

    const treadGeo = new THREE.ExtrudeGeometry(shape, { depth: stepTopY, bevelEnabled: false });
    treadGeo.rotateX(Math.PI / 2);
    const tread = new THREE.Mesh(treadGeo, mats.travertine);
    tread.position.y = stepTopY;
    tread.castShadow = true;
    tread.receiveShadow = true;
    tread.userData['outline'] = true;
    group.add(tread);
  }

  // Smooth sloped curved outer stone parapet wall (r = 4.42..4.66m, y = 2.95m down to 0.90m)
  const segs = 24;
  const rIn = 4.42;
  const rOut = 4.66;
  const botY = 0.03;
  const wallPositions: number[] = [];
  const flip = side === -1;

  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    if (flip) {
      wallPositions.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
    } else {
      wallPositions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    }
  };
  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    pushTri(a, b, c);
    pushTri(a, c, d);
  };

  const railPts: THREE.Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const th = angStart + f * (angEnd - angStart);
    const topY = 2.95 - f * (2.95 - 0.9);
    railPts.push(new THREE.Vector3(side * Math.sin(th) * 4.54, topY + 0.03, centerZ - Math.cos(th) * 4.54));

    if (i < segs) {
      const fNext = (i + 1) / segs;
      const thNext = angStart + fNext * (angEnd - angStart);
      const topYNext = 2.95 - fNext * (2.95 - 0.9);

      const s0 = side * Math.sin(th);
      const c0 = Math.cos(th);
      const s1 = side * Math.sin(thNext);
      const c1 = Math.cos(thNext);

      const o0b: [number, number, number] = [s0 * rOut, botY, centerZ - c0 * rOut];
      const o1b: [number, number, number] = [s1 * rOut, botY, centerZ - c1 * rOut];
      const o1t: [number, number, number] = [s1 * rOut, topYNext, centerZ - c1 * rOut];
      const o0t: [number, number, number] = [s0 * rOut, topY, centerZ - c0 * rOut];

      const i0b: [number, number, number] = [s0 * rIn, botY, centerZ - c0 * rIn];
      const i1b: [number, number, number] = [s1 * rIn, botY, centerZ - c1 * rIn];
      const i1t: [number, number, number] = [s1 * rIn, topYNext, centerZ - c1 * rIn];
      const i0t: [number, number, number] = [s0 * rIn, topY, centerZ - c0 * rIn];

      // Outer face, inner face, top sloped cap
      pushQuad(o0b, o1b, o1t, o0t);
      pushQuad(i1b, i0b, i0t, i1t);
      pushQuad(o0t, o1t, i1t, i0t);

      if (i === 0) {
        pushQuad(i0b, o0b, o0t, i0t);
      }
      if (i === segs - 1) {
        pushQuad(o1b, i1b, i1t, o1t);
      }
    }
  }

  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPositions, 3));
  wallGeo.computeVertexNormals();
  const wallMesh = new THREE.Mesh(wallGeo, mats.limestone);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  wallMesh.userData['outline'] = true;
  group.add(wallMesh);

  // Sleek rounded limestone handrail along the exact slope
  const railCurve = new THREE.CatmullRomCurve3(railPts);
  const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 24, 0.09, 8, false), mats.limestone);
  railMesh.castShadow = true;
  railMesh.receiveShadow = true;
  railMesh.userData['outline'] = true;
  group.add(railMesh);

  // Bottom newel post at theta = 28 deg + sphere finial
  const nx = side * Math.sin(angEnd) * 4.54;
  const nz = centerZ - Math.cos(angEnd) * 4.54;
  addBox(group, nx - 0.17, nx + 0.17, 0.03, 1.05, nz - 0.17, nz + 0.17, mats.limestone);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.limestone);
  finial.position.set(nx, 1.15, nz);
  finial.castShadow = true;
  finial.userData['outline'] = true;
  group.add(finial);

  // Top newel post at theta = 88 deg + sphere finial
  const tx = side * Math.sin(angStart) * 4.54;
  const tz = centerZ - Math.cos(angStart) * 4.54;
  addBox(group, tx - 0.17, tx + 0.17, 2.15, 3.08, tz - 0.17, tz + 0.17, mats.limestone);
  const topFinial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.limestone);
  topFinial.position.set(tx, 3.18, tz);
  topFinial.castShadow = true;
  topFinial.userData['outline'] = true;
  group.add(topFinial);
}

function addUrnPlanter(
  group: THREE.Group,
  x: number,
  z: number,
  mats: TownHallMaterialSet,
): void {
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.45, 10), mats.limestone);
  ped.position.set(x, 0.24, z);
  ped.userData['outline'] = true;
  group.add(ped);
  const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), mats.foliageSage);
  shrub.position.set(x, 0.62, z);
  group.add(shrub);
}

/**
 * Procedural builder for `civic_town_hall_01`: Classic White House Portico Town Hall
 * with South Lawn Helipad on a 36.0m W x 44.0m D civic estate.
 */
export function createWhiteHouseTownHall(theme: ThemePreset = URBANIA_THEME): THREE.Group {
  const mats = getTownHallMaterials(theme);
  const raw = new THREE.Group();
  raw.name = 'civic_town_hall_01_raw';

  // =========================================================================
  // A. MAIN 2-STORY NEOCLASSICAL PAVILION (x: -9.0..+9.0, z: -5.3..+5.3)
  // =========================================================================
  addBox(raw, -18.0, 18.0, 0.0, 0.015, -22.0, 22.0, mats.lawn, false, true, false);

  // Main limestone body (y = 0..8.15m)
  addBox(raw, -9.0, 9.0, 0.0, 8.15, -5.3, 5.3, mats.limestone);

  // Rusticated basement plinth (y = 0..1.05m, proud +0.05m), split cleanly around all 4 doors
  addPlinthSeg(raw, -9.05, -1.35, 5.29, 5.35, mats);
  addPlinthSeg(raw, 1.35, 9.05, 5.29, 5.35, mats);
  addPlinthSeg(raw, -9.05, -3.25, -5.35, -5.29, mats);
  addPlinthSeg(raw, 3.25, 9.05, -5.35, -5.29, mats);
  addPlinthSeg(raw, -9.05, -8.99, -5.35, -1.05, mats);
  addPlinthSeg(raw, -9.05, -8.99, 1.05, 5.35, mats);
  addPlinthSeg(raw, 8.99, 9.05, -5.35, -1.05, mats);
  addPlinthSeg(raw, 8.99, 9.05, 1.05, 5.35, mats);

  // Stringcourse molding (y = 4.65m), dentil cornice (y = 8.15..8.48m), corner pilasters
  addBox(raw, -9.1, 9.1, 4.58, 4.72, -5.4, 5.4, mats.limestone);
  addBox(raw, -9.22, 9.22, 8.15, 8.48, -5.52, 5.52, mats.limestone);
  for (const [px, pz] of [[-8.8, -5.1], [8.8, -5.1], [-8.8, 5.1], [8.8, 5.1]] as [number, number][]) {
    addBox(raw, px - 0.26, px + 0.26, 1.05, 8.15, pz - 0.26, pz + 0.26, mats.limestone);
  }

  // =========================================================================
  // B. FRONT ELEVATION (+Z, NORTH PORTICO & ARRIVAL COURT z = +5.3..+22.0)
  // =========================================================================
  addBox(raw, -3.8, 3.8, 0.0, 1.15, 5.3, 8.5, mats.travertine);
  for (let s = 0; s < 6; s++) {
    const sy1 = 1.15 - s * 0.18;
    const sz0 = 8.5 + s * 0.3;
    addBox(raw, -3.2, 3.2, 0.0, sy1, sz0, sz0 + 0.32, mats.travertine);
  }
  addBox(raw, -3.8, -3.2, 0.0, 1.15, 8.5, 10.3, mats.rusticated);
  addBox(raw, 3.2, 3.8, 0.0, 1.15, 8.5, 10.3, mats.rusticated);
  addHeritageLamp(raw, -3.5, 1.15, 10.1, mats);
  addHeritageLamp(raw, 3.5, 1.15, 10.1, mats);

  for (const cx of [-3.3, -1.1, 1.1, 3.3]) {
    addClassicalColumn(raw, cx, 8.05, 1.15, 7.85, 0.24, mats);
  }

  // Portico entablature & pitched gable roof (z = +5.0..+8.35) + limestone pediment face (z = +8.35..+8.60)
  addBox(raw, -3.95, 3.95, 7.85, 8.48, 5.0, 8.55, mats.limestone);
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.0, 0);
  gableShape.lineTo(4.0, 0);
  gableShape.lineTo(0, 1.65);
  gableShape.closePath();

  const gableRoofGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 3.35, bevelEnabled: false });
  const gableRoof = new THREE.Mesh(gableRoofGeo, mats.slateRoof);
  gableRoof.position.set(0, 8.48, 5.0);
  gableRoof.castShadow = true;
  gableRoof.receiveShadow = true;
  gableRoof.userData['outline'] = true;
  raw.add(gableRoof);

  const pedCapGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.25, bevelEnabled: false });
  const pedCap = new THREE.Mesh(pedCapGeo, mats.limestone);
  pedCap.position.set(0, 8.48, 8.35);
  pedCap.castShadow = true;
  pedCap.receiveShadow = true;
  pedCap.userData['outline'] = true;
  raw.add(pedCap);

  // Recessed tympanum triangle
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-3.4, 0.14);
  tympShape.lineTo(3.4, 0.14);
  tympShape.lineTo(0, 1.38);
  tympShape.closePath();
  const tympGeo = new THREE.ExtrudeGeometry(tympShape, { depth: 0.04, bevelEnabled: false });
  const tympMesh = new THREE.Mesh(tympGeo, mats.rusticated);
  tympMesh.position.set(0, 8.48, 8.59);
  raw.add(tympMesh);

  // Grand double walnut front doors + arched glass fanlight + sidelights
  addBox(raw, -1.1, 1.1, 1.15, 4.35, 5.31, 5.39, mats.walnut);
  addBox(raw, -0.03, 0.03, 1.15, 4.35, 5.38, 5.42, mats.limestone, false, false, false);
  const fanlight = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.04, 16, 1, false, 0, Math.PI), mats.glass);
  fanlight.rotation.z = Math.PI / 2;
  fanlight.rotation.y = Math.PI / 2;
  fanlight.position.set(0, 4.35, 5.34);
  raw.add(fanlight);
  addBox(raw, -1.52, -1.18, 1.15, 4.35, 5.32, 5.35, mats.glass, false, false, false);
  addBox(raw, 1.18, 1.52, 1.15, 4.35, 5.32, 5.35, mats.glass, false, false, false);

  // Symmetrical Front Wing Georgian Windows
  for (let i = 0; i < 3; i++) {
    const wxL = -8.0 + i * 1.5;
    const wxR = 5.0 + i * 1.5;
    addGeorgianWindow(raw, wxL, 2.75, 5.3, 1.05, 1.85, '+Z', i % 2 === 0 ? 'triangle' : 'flat', mats);
    addGeorgianWindow(raw, wxR, 2.75, 5.3, 1.05, 1.85, '+Z', i % 2 === 0 ? 'triangle' : 'flat', mats);
    addGeorgianWindow(raw, wxL, 6.35, 5.3, 1.05, 1.55, '+Z', 'flat', mats);
    addGeorgianWindow(raw, wxR, 6.35, 5.3, 1.05, 1.55, '+Z', 'flat', mats);
  }

  // Smooth Semi-Circular Arrival Driveway (RingGeometry centered at (0, +20.2), innerR=6.2, outerR=9.0)
  const driveRing = new THREE.Mesh(new THREE.RingGeometry(6.2, 9.0, 48, 1, 0, Math.PI), mats.travertine);
  driveRing.rotation.x = -Math.PI / 2;
  driveRing.position.set(0, 0.03, 20.2);
  driveRing.receiveShadow = true;
  driveRing.userData['outline'] = true;
  raw.add(driveRing);
  // Straight entry/exit apron slabs meeting public sidewalk flush at z = +21.95
  addBox(raw, -9.0, -6.2, 0.0, 0.03, 20.2, 21.95, mats.travertine, false, true, true);
  addBox(raw, 6.2, 9.0, 0.0, 0.03, 20.2, 21.95, mats.travertine, false, true, true);

  // Smooth Continuous Clipped Boxwood Hedge Arc (radius = 5.45m around (0, +20.2))
  const hedgeGeo = new THREE.RingGeometry(5.18, 5.72, 36, 1, 0.12 * Math.PI, 0.76 * Math.PI);
  hedgeGeo.rotateX(-Math.PI / 2);
  const hedgeBase = new THREE.Mesh(hedgeGeo, mats.foliageOlive);
  hedgeBase.position.set(0, 0.55, 20.2);
  raw.add(hedgeBase);
  const hedgeShape = new THREE.Shape();
  hedgeShape.absarc(0, 0, 5.72, 0.12 * Math.PI, 0.88 * Math.PI, false);
  hedgeShape.absarc(0, 0, 5.18, 0.88 * Math.PI, 0.12 * Math.PI, true);
  hedgeShape.closePath();
  const hedgeExtrude = new THREE.ExtrudeGeometry(hedgeShape, { depth: 0.53, bevelEnabled: false, curveSegments: 32 });
  hedgeExtrude.rotateX(-Math.PI / 2);
  const hedgeWall = new THREE.Mesh(hedgeExtrude, mats.foliageOlive);
  hedgeWall.position.set(0, 0.02, 20.2);
  hedgeWall.castShadow = true;
  hedgeWall.receiveShadow = true;
  hedgeWall.userData['outline'] = true;
  raw.add(hedgeWall);

  // Hollow Recessed 2-Tier Forecourt Fountain at (0, +16.4)
  const fZ = 16.4;
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.7, 0.18, 24), mats.limestone);
  fBase.position.set(0, 0.09, fZ);
  fBase.userData['outline'] = true;
  raw.add(fBase);
  const fRim = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.11, 10, 24), mats.limestone);
  fRim.rotation.x = Math.PI / 2;
  fRim.position.set(0, 0.34, fZ);
  fRim.userData['outline'] = true;
  raw.add(fRim);
  const fWater1 = new THREE.Mesh(new THREE.CylinderGeometry(1.53, 1.53, 0.03, 24), mats.water);
  fWater1.position.set(0, 0.28, fZ);
  raw.add(fWater1);
  const fPed = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.62, 12), mats.limestone);
  fPed.position.set(0, 0.52, fZ);
  raw.add(fPed);
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.28, 0.2, 18), mats.limestone);
  fBowl.position.set(0, 0.82, fZ);
  fBowl.userData['outline'] = true;
  raw.add(fBowl);
  const fRim2 = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.05, 8, 18), mats.limestone);
  fRim2.rotation.x = Math.PI / 2;
  fRim2.position.set(0, 0.99, fZ);
  raw.add(fRim2);
  const fWater2 = new THREE.Mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.03, 18), mats.water);
  fWater2.position.set(0, 0.97, fZ);
  raw.add(fWater2);
  const fSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 8), mats.limestone);
  fSpout.position.set(0, 1.2, fZ);
  raw.add(fSpout);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(ang) * 0.08, 1.42, fZ + Math.sin(ang) * 0.08);
    const p2 = new THREE.Vector3(Math.cos(ang) * 0.52, 0.98, fZ + Math.sin(ang) * 0.52);
    const p1 = new THREE.Vector3((p0.x + p2.x) * 0.5, 1.58, fZ + (p0.z - fZ + p2.z - fZ) * 0.5);
    raw.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 8, 0.025, 5, false), mats.waterJet));
  }

  // Front Flanking Details
  addCivicFlagpole(raw, -13.2, 0, 15.0, 7.4, mats);
  addCivicFlagpole(raw, 13.2, 0, 15.0, 7.4, mats);
  addStoneBench(raw, -8.2, 11.0, 0, mats);
  addStoneBench(raw, 8.2, 11.0, 0, mats);
  addHeritageLamp(raw, -4.6, 0, 20.6, mats);
  addHeritageLamp(raw, 4.6, 0, 20.6, mats);
  addShadeTree(raw, -15.4, 18.2, 1.12, mats);
  addShadeTree(raw, 15.4, 18.2, 1.12, mats);

  // =========================================================================
  // C. REAR ELEVATION (-Z, CURVED SOUTH PORTICO, HELIPAD & ROSE GARDENS)
  // =========================================================================
  const southR = 3.25;
  const southBase = new THREE.Mesh(
    new THREE.CylinderGeometry(southR, southR + 0.05, 2.15, 24, 1, false, Math.PI * 0.5, Math.PI),
    mats.rusticated,
  );
  southBase.position.set(0, 1.075, -5.3);
  southBase.userData['outline'] = true;
  raw.add(southBase);

  // 3 Arched ground-level garden doors TANGENTIALLY FLUSH on outer curve at -28, 0, +28 deg
  for (const deg of [-28, 0, 28]) {
    const rad = (deg * Math.PI) / 180;
    const dg = new THREE.Group();
    dg.position.set(Math.sin(rad) * (southR + 0.03), 0.92, -5.3 - Math.cos(rad) * (southR + 0.03));
    dg.rotation.y = Math.PI - rad;
    addBox(dg, -0.54, 0.54, -0.9, 0.9, -0.02, 0.04, mats.limestone, false, false, true);
    addBox(dg, -0.45, 0.45, -0.86, 0.86, 0.01, 0.05, mats.wroughtIron, false, false, true);
    addBox(dg, -0.38, 0.38, -0.82, 0.82, 0.03, 0.06, mats.glass, false, false, false);
    addBox(dg, -0.02, 0.02, -0.82, 0.82, 0.04, 0.07, mats.limestone, false, false, false);
    addBox(dg, -0.38, 0.38, 0.0, 0.04, 0.04, 0.07, mats.limestone, false, false, false);
    const dArchFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 14, 1, false, 0, Math.PI), mats.limestone);
    dArchFrame.rotation.z = Math.PI / 2;
    dArchFrame.rotation.y = Math.PI / 2;
    dArchFrame.position.set(0, 0.88, 0.02);
    dg.add(dArchFrame);
    const dArch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14, 1, false, 0, Math.PI), mats.glass);
    dArch.rotation.z = Math.PI / 2;
    dArch.rotation.y = Math.PI / 2;
    dArch.position.set(0, 0.88, 0.035);
    dg.add(dArch);
    raw.add(dg);
  }
  // Compact wall-mounted heritage sconce lanterns on the curved stone drum at ±14 deg
  for (const deg of [-14, 14]) {
    const rad = (deg * Math.PI) / 180;
    const sx = Math.sin(rad) * (southR + 0.18);
    const sz = -5.3 - Math.cos(rad) * (southR + 0.18);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.24), mats.wroughtIron);
    bracket.position.set(Math.sin(rad) * (southR + 0.08), 1.66, -5.3 - Math.cos(rad) * (southR + 0.08));
    bracket.rotation.y = -rad;
    raw.add(bracket);
    const sconceGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mats.lampGlow);
    sconceGlobe.position.set(sx, 1.76, sz);
    raw.add(sconceGlobe);
    const sconceCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 7), mats.wroughtIron);
    sconceCap.position.set(sx, 1.9, sz);
    raw.add(sconceCap);
  }

  // Main Portico Level (y = 2.15m) & Truman Balcony Level (y = 4.70m) Doors & Tall Georgian Windows
  // 1) Main floor center French glass doors (x = 0, z = -5.3, y = 2.15..4.45m)
  const spDoor1 = new THREE.Group();
  spDoor1.position.set(0, 3.3, -5.3);
  spDoor1.rotation.y = Math.PI;
  addBox(spDoor1, -0.86, -0.7, -1.15, 1.15, 0, 0.12, mats.limestone, false, true, true);
  addBox(spDoor1, 0.7, 0.86, -1.15, 1.15, 0, 0.12, mats.limestone, false, true, true);
  addBox(spDoor1, -0.92, 0.92, 1.12, 1.28, 0, 0.15, mats.limestone, false, true, true);
  addBox(spDoor1, -0.68, 0.68, -1.15, 1.12, 0.015, 0.04, mats.glass, false, false, false);
  addBox(spDoor1, -0.03, 0.03, -1.15, 1.12, 0.02, 0.07, mats.limestone, false, false, false);
  addBox(spDoor1, -0.68, 0.68, -0.45, -0.41, 0.02, 0.06, mats.limestone, false, false, false);
  addBox(spDoor1, -0.68, 0.68, 0.35, 0.39, 0.02, 0.06, mats.limestone, false, false, false);
  raw.add(spDoor1);

  // Flanking main-floor tall Georgian windows with triangular pediments
  addGeorgianWindow(raw, -1.65, 3.25, -5.3, 0.95, 2.05, '-Z', 'triangle', mats);
  addGeorgianWindow(raw, 1.65, 3.25, -5.3, 0.95, 2.05, '-Z', 'triangle', mats);

  // Hanging portico lantern under Truman Balcony soffit
  const pLanternCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), mats.wroughtIron);
  pLanternCord.position.set(0, 4.24, -6.5);
  raw.add(pLanternCord);
  const pLantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mats.lampGlow);
  pLantern.position.set(0, 4.02, -6.5);
  raw.add(pLantern);

  // Grounded wrought-iron railing & flower boxes between center columns at y = 2.15m
  const mainRailTop = new THREE.Mesh(new THREE.TorusGeometry(2.96, 0.035, 6, 24, Math.PI * 0.62), mats.wroughtIron);
  mainRailTop.rotation.x = -Math.PI / 2;
  mainRailTop.rotation.z = Math.PI * 0.19;
  mainRailTop.position.set(0, 2.82, -5.3);
  raw.add(mainRailTop);
  const mainRailBot = new THREE.Mesh(new THREE.TorusGeometry(2.96, 0.03, 6, 24, Math.PI * 0.62), mats.wroughtIron);
  mainRailBot.rotation.x = -Math.PI / 2;
  mainRailBot.rotation.z = Math.PI * 0.19;
  mainRailBot.position.set(0, 2.2, -5.3);
  raw.add(mainRailBot);

  const picketGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.62, 6);
  for (let deg = -54; deg <= 54; deg += 6) {
    const rad = (deg * Math.PI) / 180;
    const picket = new THREE.Mesh(picketGeo, mats.wroughtIron);
    picket.position.set(Math.sin(rad) * 2.96, 2.51, -5.3 - Math.cos(rad) * 2.96);
    raw.add(picket);
  }

  for (const deg of [-34, 0, 34]) {
    const rad = (deg * Math.PI) / 180;
    const fx = Math.sin(rad) * 2.74;
    const fz = -5.3 - Math.cos(rad) * 2.74;
    const fb = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.24), mats.wroughtIron);
    fb.position.set(fx, 2.26, fz);
    fb.rotation.y = -rad;
    raw.add(fb);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.18), mats.roseTerracotta);
    fl.position.set(fx, 2.4, fz);
    fl.rotation.y = -rad;
    raw.add(fl);
  }

  // 2) Truman Balcony center French glass door (x = 0, z = -5.3, y = 4.70..6.95m)
  const spDoor2 = new THREE.Group();
  spDoor2.position.set(0, 5.82, -5.3);
  spDoor2.rotation.y = Math.PI;
  addBox(spDoor2, -0.76, -0.62, -1.12, 1.12, 0, 0.11, mats.limestone, false, true, true);
  addBox(spDoor2, 0.62, 0.76, -1.12, 1.12, 0, 0.11, mats.limestone, false, true, true);
  addBox(spDoor2, -0.82, 0.82, 1.1, 1.24, 0, 0.14, mats.limestone, false, true, true);
  addBox(spDoor2, -0.6, 0.6, -1.12, 1.1, 0.015, 0.04, mats.glass, false, false, false);
  addBox(spDoor2, -0.025, 0.025, -1.12, 1.1, 0.02, 0.065, mats.limestone, false, false, false);
  addBox(spDoor2, -0.6, 0.6, -0.35, -0.31, 0.02, 0.055, mats.limestone, false, false, false);
  addBox(spDoor2, -0.6, 0.6, 0.35, 0.39, 0.02, 0.055, mats.limestone, false, false, false);
  raw.add(spDoor2);

  // Flanking second-floor Georgian windows opening onto Truman Balcony
  addGeorgianWindow(raw, -1.65, 6.02, -5.3, 0.95, 1.75, '-Z', 'flat', mats);
  addGeorgianWindow(raw, 1.65, 6.02, -5.3, 0.95, 1.75, '-Z', 'flat', mats);

  // Two potted boxwood planters on the Truman Balcony
  for (const px of [-1.15, 1.15]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.28, 8), mats.wroughtIron);
    pot.position.set(px, 4.84, -7.05);
    raw.add(pot);
    const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), mats.foliageOlive);
    plant.position.set(px, 5.1, -7.05);
    raw.add(plant);
  }

  for (let i = 0; i < 6; i++) {
    const ang = Math.PI + (i / 5) * Math.PI;
    addClassicalColumn(raw, Math.cos(ang) * 2.95, -5.3 + Math.sin(ang) * 2.95, 2.15, 8.15, 0.22, mats);
  }

  // Solid Mid-Level Truman Balcony Floor Slab (y = 4.46..4.68m) + Terracotta Deck (y = 4.69m) + Balustrade
  const trumanSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(3.08, 3.08, 0.22, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  trumanSlab.position.set(0, 4.57, -5.3);
  trumanSlab.castShadow = true;
  trumanSlab.receiveShadow = true;
  trumanSlab.userData['outline'] = true;
  raw.add(trumanSlab);

  const trumanDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.93, 2.93, 0.03, 32, 1, false, Math.PI * 0.5, Math.PI),
    mats.terracottaDeck,
  );
  trumanDeck.position.set(0, 4.695, -5.3);
  trumanDeck.receiveShadow = true;
  raw.add(trumanDeck);

  // Truman Balcony Balustrade (radius = 2.98m, y = 4.68..5.42m)
  const balPlinth = new THREE.Mesh(new THREE.TorusGeometry(2.98, 0.06, 8, 28, Math.PI), mats.limestone);
  balPlinth.rotation.x = -Math.PI / 2;
  balPlinth.position.set(0, 4.72, -5.3);
  raw.add(balPlinth);

  const balTopRail = new THREE.Mesh(new THREE.TorusGeometry(2.98, 0.075, 8, 28, Math.PI), mats.limestone);
  balTopRail.rotation.x = -Math.PI / 2;
  balTopRail.position.set(0, 5.4, -5.3);
  balTopRail.userData['outline'] = true;
  raw.add(balTopRail);

  const balusterGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.64, 6);
  for (let i = 1; i <= 21; i++) {
    const t = i / 22;
    const ang = Math.PI + t * Math.PI;
    const bx = Math.cos(ang) * 2.98;
    const bz = -5.3 + Math.sin(ang) * 2.98;
    const bal = new THREE.Mesh(balusterGeo, mats.limestone);
    bal.position.set(bx, 5.04, bz);
    raw.add(bal);
  }

  // South Portico Upper Entablature (y = 8.15..8.48m), Curved Rooftop Balustrade (y = 8.48..9.32m) & Terracotta Promenade
  const topEnt = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.3, 0.34, 28, 1, false, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  topEnt.position.set(0, 8.32, -5.3);
  topEnt.castShadow = true;
  topEnt.receiveShadow = true;
  topEnt.userData['outline'] = true;
  raw.add(topEnt);

  const roofTerracotta = new THREE.Mesh(
    new THREE.CylinderGeometry(3.05, 3.05, 0.04, 28, 1, false, Math.PI * 0.5, Math.PI),
    mats.terracottaDeck,
  );
  roofTerracotta.position.set(0, 8.5, -5.3);
  roofTerracotta.receiveShadow = true;
  raw.add(roofTerracotta);

  const upperBalWall = new THREE.Mesh(
    new THREE.CylinderGeometry(3.22, 3.22, 0.82, 28, 1, true, Math.PI * 0.5, Math.PI),
    mats.limestone,
  );
  upperBalWall.position.set(0, 8.9, -5.3);
  raw.add(upperBalWall);
  const upperBalCap = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.09, 8, 28, Math.PI), mats.limestone);
  upperBalCap.rotation.x = -Math.PI / 2;
  upperBalCap.position.set(0, 9.32, -5.3);
  upperBalCap.userData['outline'] = true;
  raw.add(upperBalCap);

  // Iconic White House Rooftop Solarium (x = 0, z = -5.5, y = 8.50..10.25m)
  const solZ = -5.5;
  const solBase = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.36, 8), mats.limestone);
  solBase.rotation.y = Math.PI / 8;
  solBase.position.set(0, 8.68, solZ);
  solBase.castShadow = true;
  solBase.receiveShadow = true;
  solBase.userData['outline'] = true;
  raw.add(solBase);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const mx = Math.cos(ang) * 1.88;
    const mz = solZ + Math.sin(ang) * 1.88;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), mats.limestone);
    mullion.position.set(mx, 9.43, mz);
    mullion.rotation.y = -ang;
    mullion.userData['outline'] = true;
    raw.add(mullion);

    // Outward-layered panoramic glass panels on all 8 octagonal facets
    const faceAng = ang + Math.PI / 8;
    const fx = Math.cos(faceAng) * 1.76;
    const fz = solZ + Math.sin(faceAng) * 1.76;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.05, 0.04), mats.glass);
    pane.position.set(fx, 9.43, fz);
    pane.rotation.y = Math.PI / 2 - faceAng;
    raw.add(pane);
  }

  const solEnt = new THREE.Mesh(new THREE.CylinderGeometry(2.04, 1.98, 0.16, 8), mats.limestone);
  solEnt.rotation.y = Math.PI / 8;
  solEnt.position.set(0, 10.08, solZ);
  solEnt.userData['outline'] = true;
  raw.add(solEnt);

  const solRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 2.08, 0.5, 8), mats.slateRoof);
  solRoof.rotation.y = Math.PI / 8;
  solRoof.position.set(0, 10.41, solZ);
  solRoof.castShadow = true;
  solRoof.receiveShadow = true;
  solRoof.userData['outline'] = true;
  raw.add(solRoof);

  // Broad Rear Travertine Terrace + Smooth Twin Curved Sweeping Staircases
  addBox(raw, -6.2, 6.2, 0.0, 0.03, -10.6, -5.3, mats.travertine, false, true, true);
  addCurvedSweepStaircase(raw, -1, -5.3, mats);
  addCurvedSweepStaircase(raw, 1, -5.3, mats);

  for (let i = 0; i < 3; i++) {
    const wxL = -8.0 + i * 1.5;
    const wxR = 5.0 + i * 1.5;
    addGeorgianWindow(raw, wxL, 2.75, -5.3, 1.05, 1.85, '-Z', i % 2 === 0 ? 'triangle' : 'flat', mats);
    addGeorgianWindow(raw, wxR, 2.75, -5.3, 1.05, 1.85, '-Z', i % 2 === 0 ? 'triangle' : 'flat', mats);
    addGeorgianWindow(raw, wxL, 6.35, -5.3, 1.05, 1.55, '-Z', 'flat', mats);
    addGeorgianWindow(raw, wxR, 6.35, -5.3, 1.05, 1.55, '-Z', 'flat', mats);
  }

  // Ceremonial Boarding Walkways & Centered South Lawn Civic Helipad (x = 0, z = -15.6, R = 3.45m)
  const hZ = -15.6;
  addBox(raw, -1.1, 1.1, 0.0, 0.03, -12.2, -10.6, mats.travertine, false, true, true);
  addBox(raw, -1.1, 1.1, 0.0, 0.03, -20.8, -19.0, mats.travertine, false, true, true);

  const heliCurb = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.5, 0.05, 36), mats.travertine);
  heliCurb.position.set(0, 0.025, hZ);
  heliCurb.userData['outline'] = true;
  raw.add(heliCurb);

  const heliPad = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 0.055, 36), mats.asphalt);
  heliPad.position.set(0, 0.0275, hZ);
  heliPad.receiveShadow = true;
  raw.add(heliPad);

  const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.86, 2.98, 36), mats.markingWhite);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.set(0, 0.068, hZ);
  raw.add(outerRing);

  const amberRing = new THREE.Mesh(new THREE.RingGeometry(2.08, 2.28, 36), mats.markingAmber);
  amberRing.rotation.x = -Math.PI / 2;
  amberRing.position.set(0, 0.069, hZ);
  raw.add(amberRing);

  // Bold centered pure white letter 'H' (2.3m H x 1.65m W, stroke 0.36m)
  addBox(raw, -0.825, -0.465, 0.06, 0.072, hZ - 1.15, hZ + 1.15, mats.markingWhite, false, false, false);
  addBox(raw, 0.465, 0.825, 0.06, 0.072, hZ - 1.15, hZ + 1.15, mats.markingWhite, false, false, false);
  addBox(raw, -0.465, 0.465, 0.06, 0.072, hZ - 0.18, hZ + 0.18, mats.markingWhite, false, false, false);

  // 8 Recessed Amber Perimeter Landing Beacons around radius 3.32m
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const bx = Math.cos(ang) * 3.32;
    const bz = hZ + Math.sin(ang) * 3.32;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 8), mats.wroughtIron);
    base.position.set(bx, 0.055, bz);
    raw.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mats.beaconAmber);
    dome.position.set(bx, 0.09, bz);
    raw.add(dome);
  }

  // Two Spacious Symmetrical Clipped Boxwood Parterre Rose Gardens (x = ±5.8..±13.4, z = -12.2..-18.8)
  const roseMats = [mats.rosePink, mats.roseTerracotta, mats.bannerGold, mats.limestone];
  for (const side of [-1, 1]) {
    const cx = side * 9.6;
    const cz = -15.5;
    // Outer continuous low boxwood border
    addBox(raw, cx - 3.8, cx + 3.8, 0.02, 0.38, cz - 3.3, cz - 2.9, mats.foliageOlive);
    addBox(raw, cx - 3.8, cx + 3.8, 0.02, 0.38, cz + 2.9, cz + 3.3, mats.foliageOlive);
    addBox(raw, cx - 3.8, cx - 3.4, 0.02, 0.38, cz - 2.9, cz + 2.9, mats.foliageOlive);
    addBox(raw, cx + 3.4, cx + 3.8, 0.02, 0.38, cz - 2.9, cz + 2.9, mats.foliageOlive);
    // Internal travertine cross-paths
    addBox(raw, cx - 3.4, cx + 3.4, 0.015, 0.03, cz - 0.35, cz + 0.35, mats.travertine, false, true, false);
    addBox(raw, cx - 0.35, cx + 0.35, 0.015, 0.03, cz - 2.9, cz + 2.9, mats.travertine, false, true, false);
    // 4 quadrant rose beds with lush multi-color rose clusters
    for (const qx of [-1.85, 1.85]) {
      for (const qz of [-1.6, 1.6]) {
        for (let b = 0; b < 6; b++) {
          const ox = ((b % 3) - 1) * 0.72;
          const oz = (b < 3 ? -0.42 : 0.42);
          const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), b % 2 === 0 ? mats.foliageSage : mats.foliageOlive);
          bush.scale.set(1.15, 0.78, 1.15);
          bush.position.set(cx + qx + ox, 0.25, cz + qz + oz);
          raw.add(bush);
          for (let k = 0; k < 2; k++) {
            const bloom = new THREE.Mesh(
              new THREE.SphereGeometry(0.11, 6, 5),
              roseMats[(b + k) % roseMats.length] ?? mats.rosePink,
            );
            bloom.position.set(cx + qx + ox + (k === 0 ? -0.14 : 0.14), 0.48, cz + qz + oz + (k === 0 ? 0.1 : -0.1));
            raw.add(bloom);
          }
        }
      }
    }
  }

  // Rear Stone Bench Alcove, Urns, Lamps & Corner Shade Trees
  addStoneBench(raw, 0, -20.6, 0, mats);
  addUrnPlanter(raw, -1.35, -20.6, mats);
  addUrnPlanter(raw, 1.35, -20.6, mats);
  addHeritageLamp(raw, -4.6, 0, -19.2, mats);
  addHeritageLamp(raw, 4.6, 0, -19.2, mats);
  addHeritageLamp(raw, -6.2, 0, -10.5, mats);
  addHeritageLamp(raw, 6.2, 0, -10.5, mats);
  addCypressTree(raw, -10.2, -5.9, 1.05, mats);
  addCypressTree(raw, 10.2, -5.9, 1.05, mats);
  addShadeTree(raw, -15.6, -19.8, 1.1, mats);
  addShadeTree(raw, 15.6, -19.8, 1.1, mats);
  addShadeTree(raw, -15.6, -10.5, 1.05, mats);
  addShadeTree(raw, 15.6, -10.5, 1.05, mats);

  // =========================================================================
  // D. LEFT (-X) & RIGHT (+X) SYMMETRICAL SIDE WINGS & WIDE SIDE GARDENS
  // =========================================================================
  for (const side of [-1, 1]) {
    const wallX = side * 9.0;
    const facing = side > 0 ? '+X' : '-X';
    // Grand arched Palladian window (z = 0, y = 6.2m)
    addGeorgianWindow(raw, 0, 6.2, wallX, 1.4, 1.75, facing, 'flat', mats);
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 16, 1, false, 0, Math.PI), mats.glass);
    arch.rotation.z = Math.PI / 2;
    arch.position.set(wallX + side * 0.025, 7.08, 0);
    raw.add(arch);

    // Side Civic Entrance: Classical pilaster surround + entablature + double walnut doors + fanlight + 5 steps
    addBox(raw, wallX + side * 0.01, wallX + side * 0.12, 1.05, 3.45, -1.02, -0.86, mats.limestone);
    addBox(raw, wallX + side * 0.01, wallX + side * 0.12, 1.05, 3.45, 0.86, 1.02, mats.limestone);
    addBox(raw, wallX + side * 0.01, wallX + side * 0.15, 3.45, 3.68, -1.08, 1.08, mats.limestone);
    addBox(raw, wallX + side * 0.01, wallX + side * 0.06, 1.05, 3.4, -0.85, 0.85, mats.walnut, false, false, true);
    addBox(raw, wallX + side * 0.05, wallX + side * 0.08, 1.05, 3.4, -0.025, 0.025, mats.limestone, false, false, false);
    const sideFan = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.04, 14, 1, false, 0, Math.PI), mats.glass);
    sideFan.rotation.z = Math.PI / 2;
    sideFan.position.set(wallX + side * 0.035, 3.45, 0);
    raw.add(sideFan);

    // 5-step travertine staircase descending from x = ±9.0 to ±10.5 with low stone cheek walls
    for (let s = 0; s < 5; s++) {
      const sx0 = wallX + side * (s * 0.3);
      const sx1 = wallX + side * ((s + 1) * 0.3);
      addBox(raw, Math.min(sx0, sx1), Math.max(sx0, sx1), 0, 1.05 - s * 0.2, -1.05, 1.05, mats.travertine);
    }
    addBox(raw, wallX, wallX + side * 1.5, 0, 1.12, -1.2, -1.05, mats.rusticated);
    addBox(raw, wallX, wallX + side * 1.5, 0, 1.12, 1.05, 1.2, mats.rusticated);

    // Georgian windows at z = ±2.0, ±3.4
    for (const wz of [-3.4, -2.0, 2.0, 3.4]) {
      addGeorgianWindow(raw, wz, 2.75, wallX, 0.95, 1.75, facing, 'flat', mats);
      addGeorgianWindow(raw, wz, 6.35, wallX, 0.95, 1.5, facing, 'flat', mats);
    }

    // Continuous 2.0m wide side garden walkways at x = ±12.2 (z = -12.5..+13.5)
    addBox(raw, side * 11.2, side * 13.2, 0.0, 0.03, -12.5, 13.5, mats.travertine, false, true, true);
    addBox(raw, side * 10.5, side * 11.2, 0.0, 0.03, -1.05, 1.05, mats.travertine, false, true, true);
    addStoneBench(raw, side * 13.8, -4.5, side * Math.PI * 0.5, mats);
    addStoneBench(raw, side * 13.8, 5.2, side * Math.PI * 0.5, mats);

    // Rectangular side flower beds
    for (const fbz of [-5.8, 6.2]) {
      addBox(raw, side * 13.8, side * 15.2, 0.02, 0.25, fbz - 1.4, fbz + 1.4, mats.foliageOlive);
      for (let k = -1; k <= 1; k++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), roseMats[(k + 1) % roseMats.length] ?? mats.rosePink);
        b.position.set(side * 14.5, 0.34, fbz + k * 0.85);
        raw.add(b);
      }
    }

    addCypressTree(raw, side * 10.2, 5.9, 1.05, mats);
    addShadeTree(raw, side * 15.6, 2.5, 1.1, mats);
  }

  // =========================================================================
  // E. ROOFTOP (+Y, BALUSTRADE, EXACT 8-VERTEX HIPPED ROOF, CHIMNEYS & FLAG)
  // =========================================================================
  addBox(raw, -9.05, 9.05, 8.48, 9.32, -5.35, -5.05, mats.limestone);
  addBox(raw, -9.05, 9.05, 8.48, 9.32, 5.05, 5.35, mats.limestone);
  addBox(raw, -9.05, -8.75, 8.48, 9.32, -5.05, 5.05, mats.limestone);
  addBox(raw, 8.75, 9.05, 8.48, 9.32, -5.05, 5.05, mats.limestone);

  raw.add(createHippedRoofMesh(mats.slateRoof));

  for (const [cx, cz] of [[-5.4, -2.8], [5.4, -2.8], [-5.4, 2.8], [5.4, 2.8]] as [number, number][]) {
    addBox(raw, cx - 0.36, cx + 0.36, 8.6, 10.9, cz - 0.36, cz + 0.36, mats.limestone);
    addBox(raw, cx - 0.42, cx + 0.42, 10.9, 11.1, cz - 0.42, cz + 0.42, mats.wroughtIron);
  }
  addCivicFlagpole(raw, 0, 10.65, 0, 4.4, mats);

  // =========================================================================
  // F. FULL 4-SIDE LIMESTONE & WROUGHT-IRON PERIMETER FENCE (36m x 44m)
  // =========================================================================
  const addFenceRun = (x0: number, z0: number, x1: number, z1: number) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) return;
    const ang = Math.atan2(dx, dz);
    const fg = new THREE.Group();
    fg.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    fg.rotation.y = ang;
    addBox(fg, -0.12, 0.12, 0, 0.34, -len * 0.5, len * 0.5, mats.limestone);
    addBox(fg, -0.04, 0.04, 0.34, 1.05, -len * 0.5, len * 0.5, mats.wroughtIron, false, false, false);
    const count = Math.max(2, Math.floor(len / 3.8) + 1);
    for (let i = 0; i < count; i++) {
      const pz = -len * 0.5 + (i / (count - 1)) * len;
      addBox(fg, -0.18, 0.18, 0, 1.18, pz - 0.18, pz + 0.18, mats.limestone);
    }
    raw.add(fg);
  };

  addFenceRun(-17.65, -21.65, -17.65, 21.65);
  addFenceRun(17.65, -21.65, 17.65, 21.65);
  addFenceRun(-17.65, -21.65, 17.65, -21.65);
  // Front fence with 3.4m wide driveway gate openings at x = ±7.6, z = +21.65
  addFenceRun(-17.65, 21.65, -9.3, 21.65);
  addFenceRun(-5.9, 21.65, 5.9, 21.65);
  addFenceRun(9.3, 21.65, 17.65, 21.65);

  // Sphere-topped gate piers framing the two 3.4m driveway openings
  for (const gx of [-9.3, -5.9, 5.9, 9.3]) {
    addBox(raw, gx - 0.24, gx + 0.24, 0, 1.38, 21.41, 21.89, mats.limestone);
    const capSphere = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mats.limestone);
    capSphere.position.set(gx, 1.54, 21.65);
    raw.add(capSphere);
  }

  // =========================================================================
  // MERGE STATIC MESHES + SINGLE BATCHED INK OUTLINE
  // =========================================================================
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
  const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 24), rippleMat);
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.set(0, 0.305, fZ);
  optimized.add(rippleRing);
  optimized.userData['rippleRing'] = rippleRing;

  // Striped Windsock Mast cleanly clear of rotor wash at (x = +4.4, z = -19.2, h = 2.9m)
  const windsockGroup = new THREE.Group();
  windsockGroup.position.set(4.4, 0, -19.2);
  const wMast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.9, 8), mats.limestone);
  wMast.position.y = 1.45;
  windsockGroup.add(wMast);

  const sockPivot = new THREE.Group();
  sockPivot.position.set(0, 2.85, 0);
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

  return optimized;
}
