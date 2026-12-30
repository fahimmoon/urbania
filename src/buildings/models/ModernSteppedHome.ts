import * as THREE from 'three';
import { optimizeStaticGroup } from '../../assets/GeometryOptimizer';
import { TextureLibrary } from '../../assets/TextureLibrary';
import { StylizedMaterialFactory } from '../../theme/StylizedMaterialFactory';
import { URBANIA_THEME, type ThemePreset } from '../../theme/UrbaniaTheme';

interface HomeMaterialSet {
  lawn: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  cedar: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  charcoal: THREE.MeshStandardMaterial;
  roofMembrane: THREE.MeshStandardMaterial;
  paver: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  balustradeGlass: THREE.MeshStandardMaterial;
  reflectWater: THREE.MeshStandardMaterial;
  glowLight: THREE.MeshStandardMaterial;
  evLed: THREE.MeshStandardMaterial;
  evBody: THREE.MeshStandardMaterial;
  solar: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  foliageOlive: THREE.MeshStandardMaterial;
  foliageSage: THREE.MeshStandardMaterial;
  cypress: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  flowerGold: THREE.MeshStandardMaterial;
  flowerCream: THREE.MeshStandardMaterial;
  acUnit: THREE.MeshStandardMaterial;
  inkLine: THREE.LineBasicMaterial;
}

let cachedMaterials: HomeMaterialSet | null = null;

function getHomeMaterials(theme: ThemePreset): HomeMaterialSet {
  if (cachedMaterials) {
    return cachedMaterials;
  }

  const factory = new StylizedMaterialFactory(theme);
  const texLib = TextureLibrary.getInstance();

  cachedMaterials = {
    lawn: factory.createMaterial({
      color: 0xffffff,
      map: texLib.getSeamlessMeadowTexture(),
      kind: 'matte_grass',
      roughness: 0.92,
      metalness: 0.0,
    }),
    travertine: factory.createMaterial({
      color: 0xe8decb,
      kind: 'matte_stone',
      roughness: 0.88,
    }),
    stone: factory.createMaterial({
      color: 0xffffff,
      map: texLib.getStackedStoneTexture(),
      kind: 'matte_stone',
      roughness: 0.88,
    }),
    cedar: factory.createMaterial({
      color: 0xffffff,
      map: texLib.getHoneyCedarPlankTexture(),
      kind: 'matte_wood',
      roughness: 0.8,
    }),
    walnut: factory.createMaterial({
      color: 0x7a4e2d,
      kind: 'matte_wood',
      roughness: 0.78,
    }),
    charcoal: factory.createMaterial({
      color: 0x2e3236,
      kind: 'architectural_steel',
      metalness: 0.2,
      roughness: 0.5,
    }),
    roofMembrane: factory.createMaterial({
      color: 0x8f9396,
      kind: 'matte_roof',
      roughness: 0.9,
    }),
    paver: factory.createMaterial({
      color: 0xffffff,
      map: texLib.getDrivewayPaverTexture(),
      kind: 'matte_stone',
      roughness: 0.86,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: texLib.getArchitecturalGlassTexture(),
      emissive: 0x8fb8d6,
      emissiveIntensity: 0.12,
      roughness: 0.1,
      metalness: 0.45,
    }),
    balustradeGlass: new THREE.MeshStandardMaterial({
      color: 0x7fb3d5,
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      metalness: 0.2,
      depthWrite: false,
    }),
    reflectWater: new THREE.MeshStandardMaterial({
      color: 0x58b0d8,
      emissive: 0x2b6b8a,
      emissiveIntensity: 0.22,
      roughness: 0.12,
      metalness: 0.1,
    }),
    glowLight: new THREE.MeshStandardMaterial({
      color: 0xffe6a8,
      emissive: 0xffe6a8,
      emissiveIntensity: 0.9,
      roughness: 0.4,
    }),
    evLed: new THREE.MeshStandardMaterial({
      color: 0x38e8b0,
      emissive: 0x38e8b0,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    }),
    evBody: factory.createMaterial({
      color: 0xf0f2f5,
      kind: 'architectural_steel',
      roughness: 0.45,
      metalness: 0.1,
    }),
    solar: factory.createMaterial({
      color: 0xffffff,
      map: texLib.getSolarPanelTexture(),
      kind: 'architectural_steel',
      metalness: 0.25,
      roughness: 0.3,
    }),
    soil: factory.createMaterial({
      color: 0x5b4a3a,
      kind: 'matte_grass',
      roughness: 0.95,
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
    cypress: factory.createMaterial({
      color: 0x4c7a3e,
      kind: 'matte_grass',
      roughness: 0.85,
    }),
    terracotta: factory.createMaterial({
      color: 0xd96b43,
      kind: 'matte_stone',
      roughness: 0.82,
    }),
    flowerGold: factory.createMaterial({
      color: 0xe6b84c,
      kind: 'matte_grass',
      roughness: 0.8,
    }),
    flowerCream: factory.createMaterial({
      color: 0xf7f3ea,
      kind: 'matte_grass',
      roughness: 0.82,
    }),
    acUnit: factory.createMaterial({
      color: 0xd0d4d8,
      kind: 'architectural_steel',
      roughness: 0.6,
      metalness: 0.15,
    }),
    inkLine: new THREE.LineBasicMaterial({
      color: 0x2c2824,
      opacity: 0.62,
      transparent: true,
      depthWrite: false,
    }),
  };

  return cachedMaterials;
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
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.userData['outline'] = includeOutline;
  group.add(mesh);
  return mesh;
}

function addPlinthSegment(
  group: THREE.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  mats: HomeMaterialSet,
): void {
  addBox(group, x0, x1, 0, 0.85, z0, z1, mats.stone);
  addBox(group, x0 - 0.02, x1 + 0.02, 0.85, 0.91, z0 - 0.02, z1 + 0.02, mats.stone);
}

function addFramedWindow(
  group: THREE.Group,
  cx: number,
  cy: number,
  cz: number,
  width: number,
  height: number,
  facing: '+Z' | '-Z' | '+X' | '-X',
  panes: 1 | 2,
  mats: HomeMaterialSet,
  withSill = true,
  frameDepth = 0.09,
): void {
  const frameT = 0.055;
  const isZ = facing === '+Z' || facing === '-Z';
  const sign = facing === '+Z' || facing === '+X' ? 1 : -1;

  const wGroup = new THREE.Group();
  wGroup.position.set(cx, cy, cz);
  if (!isZ) {
    wGroup.rotation.y = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
  } else if (sign < 0) {
    wGroup.rotation.y = Math.PI;
  }

  // Outer aluminum frame projecting forward from wall
  addBox(wGroup, -width * 0.5, width * 0.5, height * 0.5 - frameT, height * 0.5, 0, frameDepth, mats.charcoal, false, false, true);
  addBox(wGroup, -width * 0.5, width * 0.5, -height * 0.5, -height * 0.5 + frameT, 0, frameDepth, mats.charcoal, false, false, true);
  addBox(wGroup, -width * 0.5, -width * 0.5 + frameT, -height * 0.5, height * 0.5, 0, frameDepth, mats.charcoal, false, false, true);
  addBox(wGroup, width * 0.5 - frameT, width * 0.5, -height * 0.5, height * 0.5, 0, frameDepth, mats.charcoal, false, false, true);

  if (panes === 2) {
    addBox(wGroup, -0.025, 0.025, -height * 0.5 + frameT, height * 0.5 - frameT, 0.01, frameDepth, mats.charcoal, false, false, false);
  }

  if (withSill) {
    addBox(wGroup, -width * 0.5 - 0.05, width * 0.5 + 0.05, -height * 0.5 - 0.05, -height * 0.5, -0.01, frameDepth + 0.04, mats.stone, false, true, true);
  }

  // Recessed glass pane proud of wallFace (+0.010..+0.030m) so wall never hides it!
  addBox(
    wGroup,
    -width * 0.5 + frameT,
    width * 0.5 - frameT,
    -height * 0.5 + frameT,
    height * 0.5 - frameT,
    0.01,
    0.03,
    mats.glass,
    false,
    false,
    false,
  );

  group.add(wGroup);
}

function addYardTree(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  mats: HomeMaterialSet,
): void {
  const trunkGeo = new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 1.55 * scale, 7);
  const trunk = new THREE.Mesh(trunkGeo, mats.walnut);
  trunk.position.set(x, 0.775 * scale, z);
  trunk.castShadow = false;
  trunk.userData['outline'] = true;
  group.add(trunk);

  const offsets: [number, number, number, number, THREE.Material][] = [
    [0, 2.05, 0, 0.92, mats.foliageOlive],
    [0.42, 1.82, 0.24, 0.65, mats.foliageSage],
    [-0.38, 1.88, -0.2, 0.62, mats.foliageOlive],
  ];
  for (const [ox, oy, oz, r, mat] of offsets) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
    c.position.set(x + ox * scale, oy * scale, z + oz * scale);
    c.castShadow = true;
    c.receiveShadow = true;
    c.userData['outline'] = false;
    group.add(c);
  }
}

function addOrganicShrubBed(
  group: THREE.Group,
  points: [number, number, number, number][],
  baseY: number,
  mats: HomeMaterialSet,
  withGrassBlades = true,
): void {
  const flowerMats = [mats.terracotta, mats.flowerGold, mats.flowerCream];
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (!pt) continue;
    const [x, z, r, idx] = pt;
    const m = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 1),
      idx % 2 === 0 ? mats.foliageOlive : mats.foliageSage,
    );
    m.position.set(x, baseY + r * 0.58, z);
    m.scale.set(1.18, 0.76, 1.18);
    m.castShadow = false;
    m.receiveShadow = true;
    group.add(m);

    // Tiny blossom buds on upper foliage
    if (i % 2 === 0) {
      const bud = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.055 + (i % 2) * 0.015, 0),
        flowerMats[i % flowerMats.length] ?? mats.terracotta,
      );
      bud.position.set(x + (i % 3 - 1) * 0.05, baseY + r * 1.05, z + 0.04);
      group.add(bud);
    }

    // Thin angled ornamental grass blades
    if (withGrassBlades && i % 3 === 1) {
      for (const tilt of [-0.25, 0.22]) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.02), mats.foliageSage);
        blade.position.set(x + tilt * 0.2, baseY + 0.14, z);
        blade.rotation.z = tilt;
        group.add(blade);
      }
    }
  }
}

function addPatioChair(
  group: THREE.Group,
  cx: number,
  cz: number,
  rotY: number,
  mats: HomeMaterialSet,
): void {
  const chair = new THREE.Group();
  chair.position.set(cx, 0.24, cz);
  chair.rotation.y = rotY;

  // 4 slim dark-walnut legs
  for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]] as [number, number][]) {
    addBox(chair, lx - 0.022, lx + 0.022, 0, 0.42, lz - 0.022, lz + 0.022, mats.walnut, false, true, false);
  }
  // Thin horizontal seat plank (y = 0.44m)
  addBox(chair, -0.22, 0.22, 0.42, 0.47, -0.22, 0.22, mats.cedar, true, true, true);
  // Slightly angled slatted wooden backrest (y = 0.44..0.84m)
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.46, -0.19);
  backGroup.rotation.x = -0.14;
  addBox(backGroup, -0.22, -0.17, 0, 0.38, -0.02, 0.02, mats.walnut, false, false, false);
  addBox(backGroup, 0.17, 0.22, 0, 0.38, -0.02, 0.02, mats.walnut, false, false, false);
  for (const sy of [0.12, 0.24, 0.35]) {
    addBox(backGroup, -0.17, 0.17, sy - 0.03, sy + 0.03, -0.015, 0.015, mats.cedar, false, false, true);
  }
  chair.add(backGroup);
  group.add(chair);
}

/**
 * Procedural builder for `urbania_home_01`: Compact 1.5-Story Modern Stepped Cube Home.
 * Exact footprint 14.0m W x 16.0m D (X in [-7, +7], Z in [-8, +8], Y=0 ground, +Z road front).
 * Optimized via optimizeStaticGroup + 1 merged EdgesGeometry(24°) ink outline.
 */
export function createModernSteppedHome(theme: ThemePreset = URBANIA_THEME): THREE.Group {
  const mats = getHomeMaterials(theme);
  const raw = new THREE.Group();
  raw.name = 'urbania_home_01_raw';

  // =========================================================================
  // A. LOT BASE & NON-OVERLAPPING 1.5-STORY MASSING
  // =========================================================================
  addBox(raw, -7.0, 7.0, 0.0, 0.015, -8.0, 8.0, mats.lawn, false, true, false);

  // 1. Ground-Floor Main Core (x: -2.2..+3.6, z: -4.9..+2.5, h = 3.10m)
  addBox(raw, -2.2, 3.6, 0.0, 3.1, -4.9, 2.5, mats.travertine);
  // Inset grey roof membrane (y = 3.18m) + clean outer parapet coping
  addBox(raw, -2.06, 3.46, 3.1, 3.18, -4.76, 2.36, mats.roofMembrane, false, true, false);
  const cT = 0.14;
  addBox(raw, -2.2, 3.6, 3.1, 3.32, -4.9, -4.9 + cT, mats.charcoal); // rear
  addBox(raw, -2.2, 3.6, 3.1, 3.32, 2.5 - cT, 2.5, mats.charcoal); // front
  addBox(raw, 3.6 - cT, 3.6, 3.1, 3.32, -4.9 + cT, 2.5 - cT, mats.charcoal); // right
  addBox(raw, -2.2, -2.2 + cT, 3.1, 3.32, -4.9 + cT, -4.7, mats.charcoal); // exposed left behind garage

  // Main Core Segmented Stone Plinth (zero doorway overlap!)
  addPlinthSegment(raw, -2.24, 3.64, -4.94, -4.89, mats); // rear
  addPlinthSegment(raw, -2.24, -2.19, -4.94, -4.7, mats); // exposed rear-left
  addPlinthSegment(raw, -0.02, 3.64, 2.49, 2.54, mats); // front right of entry door
  addPlinthSegment(raw, 3.59, 3.64, -4.94, -3.85, mats); // right wall rear of patio door
  addPlinthSegment(raw, 3.59, 3.64, -1.35, 2.54, mats); // right wall front of patio door

  // 2. Left-Front Garage Wing (x: -5.8..-2.2, z: -4.7..+2.0, h = 3.10m matching main core)
  addBox(raw, -5.8, -2.2, 0.0, 3.1, -4.7, 2.0, mats.travertine);
  addBox(raw, -5.66, -4.05, 3.1, 3.18, -4.56, 1.86, mats.roofMembrane, false, true, false);
  // Outer coping ONLY on exposed garage edges (inset/skipped under upper wall x = -4.0)
  addBox(raw, -5.8, -5.8 + cT, 3.1, 3.32, -4.7, 2.0, mats.charcoal); // left
  addBox(raw, -5.8 + cT, -4.05, 3.1, 3.32, -4.7, -4.7 + cT, mats.charcoal); // rear left of upper wall
  addBox(raw, -5.8 + cT, -2.2, 3.1, 3.32, 2.0 - cT, 2.0, mats.charcoal); // front

  // Garage Segmented Stone Plinth (clean 0.48m piers flanking 2.65m garage door x = -5.325..-2.675)
  addPlinthSegment(raw, -5.84, -5.79, -4.74, 2.04, mats); // left wall
  addPlinthSegment(raw, -5.84, -2.2, -4.74, -4.69, mats); // rear wall
  addPlinthSegment(raw, -5.84, -5.34, 1.99, 2.04, mats); // front left pier
  addPlinthSegment(raw, -2.66, -2.16, 1.99, 2.04, mats); // front right pier

  // 3. Upper Back-Left Travertine Volume (x: -4.0..+0.4, z: -4.7..+0.9, y = 3.05..5.85m — 5cm overlap seals gap!)
  addBox(raw, -4.0, 0.4, 3.05, 5.85, -4.7, 0.9, mats.travertine);
  addBox(raw, -3.86, 0.26, 5.85, 5.93, -4.56, 0.76, mats.roofMembrane, false, true, false);
  addBox(raw, -4.0, 0.4, 5.85, 6.08, -4.7, -4.7 + cT, mats.charcoal); // rear
  addBox(raw, -4.0, -4.0 + cT, 5.85, 6.08, -4.7 + cT, 0.9, mats.charcoal); // left
  addBox(raw, -4.0 + cT, -0.6, 5.85, 6.08, 0.9 - cT, 0.9, mats.charcoal); // exposed front left of cedar
  // Continuous coping rail capping upper roof junction seam (x = 0.4 / z = -1.8)
  addBox(raw, 0.4 - cT, 0.43, 5.85, 6.08, -4.7 + cT, 0.9, mats.charcoal); // continuous right edge

  // 4. Upper Front-Right Cantilevered Honey Cedar Volume (x: -0.6..+3.9, z: -1.8..+3.0, y = 3.05..5.70m)
  addBox(raw, -0.6, 3.9, 3.05, 5.7, -1.8, 3.0, mats.cedar);
  addBox(raw, -0.46, 3.76, 5.7, 5.76, -1.66, 2.86, mats.roofMembrane, false, true, false);
  addBox(raw, -0.6, 3.9, 5.7, 5.92, 3.0 - cT, 3.0, mats.charcoal); // front
  addBox(raw, -0.6, 3.9, 5.7, 5.92, -1.8, -1.8 + cT, mats.charcoal); // rear
  addBox(raw, -0.6, -0.6 + cT, 5.7, 5.92, -1.8 + cT, 3.0 - cT, mats.charcoal); // left
  addBox(raw, 3.9 - cT, 3.9, 5.7, 5.92, -1.8 + cT, 3.0 - cT, mats.charcoal); // right

  // =========================================================================
  // B. FRONT ELEVATION (+Z, FACING ROAD AT z = +8.0)
  // =========================================================================
  // 1. Driveway & Unobstructed Centered Garage Door (2.65m W x 2.25m H at x = -4.0)
  addBox(raw, -5.7, -2.2, 0.015, 0.03, 2.0, 8.0, mats.paver, false, true, true);
  addBox(raw, -5.36, -2.64, 0.03, 2.32, 1.98, 2.04, mats.charcoal, false, true, true);
  addBox(raw, -5.3, -2.7, 0.03, 2.25, 1.99, 2.05, mats.walnut, false, true, false);
  for (let sy = 0.38; sy <= 2.1; sy += 0.34) {
    addBox(raw, -5.3, -2.7, sy, sy + 0.025, 2.04, 2.06, mats.charcoal, false, false, false);
  }

  // Open-sided honey cedar pergola carport (x: -5.7..-2.2, z: +2.05..+5.70, h = 2.55m)
  // Horizontal cedar ledger beam flush against garage front wall at z = +2.05
  addBox(raw, -5.72, -2.18, 2.48, 2.66, 2.02, 2.14, mats.cedar);
  // Front square posts at z = +5.62
  addBox(raw, -5.66, -5.52, 0.03, 2.55, 5.55, 5.69, mats.cedar);
  addBox(raw, -2.38, -2.24, 0.03, 2.55, 5.55, 5.69, mats.cedar);
  // Longitudinal side header beams
  addBox(raw, -5.68, -5.5, 2.48, 2.66, 2.05, 5.75, mats.cedar);
  addBox(raw, -2.4, -2.22, 2.48, 2.66, 2.05, 5.75, mats.cedar);
  // 9 evenly spaced transverse overhead pergola rafters
  for (let i = 0; i < 9; i++) {
    const rz = 2.25 + (i / 8) * 3.35;
    addBox(raw, -5.8, -2.1, 2.66, 2.8, rz - 0.05, rz + 0.05, mats.cedar);
  }
  // 45-degree diagonal knee braces anchored strictly between post and overhead beam
  const braceLen = Math.hypot(0.42, 0.42);
  for (const px of [-5.59, -2.31]) {
    const pLow = new THREE.Vector3(px, 2.48 - 0.42, 5.62);
    const pHigh = new THREE.Vector3(px, 2.48, 5.62 - 0.42);
    const mid = new THREE.Vector3().addVectors(pLow, pHigh).multiplyScalar(0.5);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, braceLen), mats.cedar);
    brace.position.copy(mid);
    brace.lookAt(pHigh);
    brace.userData['outline'] = true;
    raw.add(brace);
  }

  // Carport EV Wall Charger on right garage pier (x = -2.42, y = 1.25, z = +2.06)
  addBox(raw, -2.55, -2.29, 1.05, 1.45, 2.01, 2.13, mats.evBody, false, true, true);
  addBox(raw, -2.51, -2.33, 1.12, 1.4, 2.12, 2.14, mats.charcoal, false, false, false);
  addBox(raw, -2.48, -2.36, 1.32, 1.35, 2.135, 2.15, mats.evLed, false, false, false);
  const cable = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 14, Math.PI * 1.4), mats.charcoal);
  cable.position.set(-2.42, 0.98, 2.08);
  cable.rotation.z = Math.PI * 0.8;
  raw.add(cable);
  // 16 tiny varied leaf-cluster spheres trailing along outer left beam & upper front-left post
  const vineSpots: [number, number, number, number, number][] = [
    [-5.72, 2.74, 5.55, 0.13, 0], [-5.66, 2.66, 5.25, 0.11, 1], [-5.74, 2.72, 4.95, 0.12, 0],
    [-5.68, 2.68, 4.65, 0.1, 1], [-5.72, 2.7, 4.35, 0.11, 0], [-5.64, 2.55, 5.65, 0.12, 1],
    [-5.55, 2.42, 5.72, 0.1, 0], [-5.68, 2.3, 5.66, 0.11, 1], [-5.62, 2.15, 5.7, 0.09, 0],
    [-5.54, 2.0, 5.64, 0.1, 1], [-5.66, 1.85, 5.68, 0.09, 0], [-5.58, 1.72, 5.62, 0.08, 1],
    [-5.35, 2.78, 5.62, 0.11, 0], [-5.08, 2.76, 5.64, 0.09, 1], [-5.48, 2.72, 5.4, 0.1, 0],
    [-5.64, 2.58, 5.45, 0.11, 1],
  ];
  for (const [vx, vy, vz, vr, ci] of vineSpots) {
    const leaf = new THREE.Mesh(
      new THREE.IcosahedronGeometry(vr, 1),
      ci === 0 ? mats.foliageOlive : mats.foliageSage,
    );
    leaf.position.set(vx, vy, vz);
    raw.add(leaf);
  }

  // 2. Recessed Covered Front Entry Porch (x: -1.8..+0.2, z: +2.0..+3.4)
  addBox(raw, -1.85, 0.25, 2.85, 3.08, 2.4, 3.45, mats.charcoal);
  addBox(raw, -1.78, 0.18, 2.83, 2.87, 2.46, 3.38, mats.cedar, false, false, false);
  addBox(raw, -0.92, -0.72, 2.81, 2.84, 2.85, 3.05, mats.glowLight, false, false, false);

  // Left porch support pier
  addBox(raw, -1.82, -1.48, 0.03, 0.85, 3.03, 3.37, mats.stone);
  addBox(raw, -1.8, -1.5, 0.85, 2.85, 3.05, 3.35, mats.travertine);

  // Two undercut floating cream travertine entry steps with warm recessed LED strips
  addBox(raw, -1.55, 0.15, 0.06, 0.18, 3.3, 3.78, mats.travertine);
  addBox(raw, -1.48, 0.08, 0.02, 0.06, 3.3, 3.7, mats.charcoal, false, false, false);
  addBox(raw, -1.45, 0.05, 0.03, 0.055, 3.7, 3.74, mats.glowLight, false, false, false);

  addBox(raw, -1.55, 0.15, 0.22, 0.34, 2.5, 3.36, mats.travertine);
  addBox(raw, -1.48, 0.08, 0.18, 0.22, 2.5, 3.28, mats.charcoal, false, false, false);
  addBox(raw, -1.45, 0.05, 0.19, 0.215, 3.28, 3.32, mats.glowLight, false, false, false);

  addBox(raw, -1.25, -0.35, 0.34, 0.36, 2.7, 3.2, mats.walnut, false, true, false);

  // Two sleek tall tapered dark-charcoal architectural planters with mini cypress cones
  for (const [px, pz] of [[-1.95, 3.55], [0.22, 3.55]] as [number, number][]) {
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.65, 4), mats.charcoal);
    planter.rotation.y = Math.PI / 4;
    planter.position.set(px, 0.325, pz);
    planter.userData['outline'] = true;
    raw.add(planter);
    const cypress = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 8), mats.cypress);
    cypress.position.set(px, 0.98, pz);
    raw.add(cypress);
  }

  // Walnut timber front door + slim vertical sidelight + handle (proud at z = 2.50..2.56)
  addBox(raw, -1.35, -0.35, 0.34, 2.54, 2.5, 2.56, mats.walnut);
  addBox(raw, -0.32, -0.06, 0.34, 2.54, 2.51, 2.53, mats.glass, false, false, false);
  addBox(raw, -0.46, -0.42, 1.15, 1.65, 2.56, 2.6, mats.charcoal, false, false, false);

  // Wall sconce & house number plaque
  addBox(raw, 0.08, 0.22, 1.88, 2.08, 2.5, 2.58, mats.charcoal, false, false, false);
  addBox(raw, 0.1, 0.2, 1.85, 1.9, 2.51, 2.57, mats.glowLight, false, false, false);
  addBox(raw, 0.04, 0.26, 1.56, 1.68, 2.5, 2.53, mats.charcoal, false, false, false);

  // 3. Front Ground-Floor Picture Window (exact wallFace z = 2.50)
  addFramedWindow(raw, 1.75, 1.65, 2.5, 1.9, 1.35, '+Z', 2, mats);

  // 4. Front Upper-Floor Glazing & Corner Louvers (exact wallFaces + 0.09m air gap!)
  addFramedWindow(raw, -2.2, 4.45, 0.9, 1.6, 1.25, '+Z', 2, mats);

  // Recessed dark-framed wrap-around L-shaped corner window at exact wallFaces (z=3.00, x=3.90)
  addFramedWindow(raw, 3.08, 4.35, 3.0, 1.44, 1.3, '+Z', 1, mats, false, 0.095);
  addFramedWindow(raw, 3.9, 4.35, 2.24, 1.34, 1.3, '+X', 1, mats, false, 0.095);

  // Slim warm LED accent strip along underside soffit seam of cantilevered cedar box (y = 3.04m)
  addBox(raw, -0.5, 3.8, 3.02, 3.05, 2.86, 2.9, mats.glowLight, false, false, false);
  addBox(raw, 3.76, 3.8, 3.02, 3.05, -1.7, 2.9, mats.glowLight, false, false, false);

  // 7 front vertical walnut louvers (z = +3.11..+3.21 -> cleanly in front of glass + frame)
  for (let i = 0; i < 7; i++) {
    const lx = 2.42 + (i / 6) * 1.3;
    addBox(raw, lx - 0.024, lx + 0.024, 3.68, 5.02, 3.11, 3.21, mats.walnut, false, false, true);
  }
  // 6 right-face vertical walnut louvers (x = +4.01..+4.11)
  for (let i = 0; i < 6; i++) {
    const lz = 1.64 + (i / 5) * 1.18;
    addBox(raw, 4.01, 4.11, 3.68, 5.02, lz - 0.024, lz + 0.024, mats.walnut, false, false, true);
  }

  // 5. Front Yard Walkway, Mailbox, Organic Front Planter & Tree
  for (let i = 0; i < 4; i++) {
    const sz = 7.35 - i * 1.05;
    const sx = -0.8 + (i % 2 === 0 ? -0.1 : 0.08);
    addBox(raw, sx - 0.42, sx + 0.42, 0.015, 0.055, sz - 0.22, sz + 0.22, mats.travertine, false, true, true);
  }
  addBox(raw, -1.29, -1.21, 0.015, 0.92, 6.46, 6.54, mats.charcoal, false, false, true);
  addBox(raw, -1.36, -1.14, 0.9, 1.12, 6.32, 6.68, mats.charcoal, false, false, true);

  // Low stacked-stone front planter (x: +0.2..+3.5, z: +2.55..+3.35, h = 0.55m)
  addBox(raw, 0.2, 3.5, 0.015, 0.55, 2.55, 3.35, mats.stone);
  addBox(raw, 0.3, 3.4, 0.52, 0.57, 2.65, 3.25, mats.soil, false, true, false);
  addOrganicShrubBed(
    raw,
    [
      [0.52, 2.9, 0.16, 0], [0.78, 3.02, 0.2, 1], [1.05, 2.86, 0.14, 0],
      [1.32, 2.96, 0.18, 1], [1.58, 3.04, 0.15, 0], [1.88, 2.9, 0.21, 1],
      [2.16, 3.02, 0.15, 0], [2.44, 2.88, 0.19, 1], [2.72, 2.98, 0.17, 0],
      [2.98, 2.88, 0.2, 1], [3.22, 3.02, 0.14, 0], [1.18, 3.08, 0.13, 1],
    ],
    0.55,
    mats,
    true,
  );

  addYardTree(raw, 1.4, 6.4, 0.9, mats);

  // 6. Modern Front-Right Yard Architectural Features (Street-Facing Curb Appeal)
  // a) True Hollow Recessed Turquoise Reflecting Water Basin (x: +3.25..+5.35, z: +5.0..+6.7)
  // Basin floor slab: y = 0.02..0.14m
  addBox(raw, 3.25, 5.35, 0.02, 0.14, 5.0, 6.7, mats.charcoal, false, true, false);
  // Four separate perimeter coping walls (height 0.30m, thickness 0.18m)
  addBox(raw, 3.25, 5.35, 0.02, 0.26, 5.0, 5.18, mats.charcoal, true, true, false);
  addBox(raw, 3.25, 5.35, 0.02, 0.26, 6.52, 6.7, mats.charcoal, true, true, false);
  addBox(raw, 3.25, 3.43, 0.02, 0.26, 5.18, 6.52, mats.charcoal, true, true, false);
  addBox(raw, 5.17, 5.35, 0.02, 0.26, 5.18, 6.52, mats.charcoal, true, true, false);
  // Cream travertine coping rims (y = 0.26..0.32m) with crisp ink outlines
  addBox(raw, 3.23, 5.37, 0.26, 0.32, 4.98, 5.18, mats.travertine);
  addBox(raw, 3.23, 5.37, 0.26, 0.32, 6.52, 6.72, mats.travertine);
  addBox(raw, 3.23, 3.43, 0.26, 0.32, 5.18, 6.52, mats.travertine);
  addBox(raw, 5.17, 5.37, 0.26, 0.32, 5.18, 6.52, mats.travertine);
  // Bright turquoise reflecting water plane cleanly above floor at y = 0.24m
  addBox(raw, 3.43, 5.17, 0.21, 0.245, 5.18, 6.52, mats.reflectWater, false, true, false);

  // Three staggered smooth warm-grey river stones rising to y = 0.36..0.44m
  for (const [rx, rz, rTop, rRad] of [
    [3.88, 5.65, 0.38, 0.21],
    [4.32, 5.95, 0.44, 0.24],
    [4.75, 5.55, 0.36, 0.19],
  ] as [number, number, number, number][]) {
    const stone = new THREE.Mesh(new THREE.SphereGeometry(rRad, 10, 8), mats.stone);
    stone.scale.set(1.15, (rTop - 0.14) / (rRad * 1.4), 1.0);
    stone.position.set(rx, rTop - rRad * 0.55, rz);
    stone.castShadow = true;
    stone.receiveShadow = true;
    raw.add(stone);
  }
  // Brushed-metal water blade spout on inner rear rim + subtle white foam ripple ring
  addBox(raw, 4.18, 4.44, 0.31, 0.34, 5.14, 5.32, mats.acUnit, false, false, true);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xeef7fc,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const poolRipple = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 18), rippleMat);
  poolRipple.rotation.x = -Math.PI / 2;
  poolRipple.position.set(4.31, 0.26, 5.48);
  raw.add(poolRipple);

  // b) Modern Architectural Address Monument Pillar (x = +2.85, z = +7.15 — clear of front-right tree)
  addBox(raw, 2.61, 3.09, 0.015, 1.15, 7.03, 7.27, mats.stone);
  addBox(raw, 2.75, 3.07, 0.18, 1.05, 7.25, 7.29, mats.cedar, false, true, true);
  addBox(raw, 2.78, 3.02, 0.72, 0.88, 7.28, 7.31, mats.charcoal, false, false, false);
  addBox(raw, 2.76, 3.04, 1.1, 1.14, 7.26, 7.3, mats.glowLight, false, false, false);

  // c) Three Modern Low-Voltage Path Bollard Lights
  for (const [lx, lz] of [[-0.32, 6.85], [-0.22, 5.1], [3.2, 4.45]] as [number, number][]) {
    addBox(raw, lx - 0.04, lx + 0.04, 0.015, 0.35, lz - 0.04, lz + 0.04, mats.charcoal, false, false, true);
    addBox(raw, lx - 0.042, lx + 0.042, 0.35, 0.41, lz - 0.042, lz + 0.042, mats.glowLight, false, false, false);
    addBox(raw, lx - 0.045, lx + 0.045, 0.41, 0.44, lz - 0.045, lz + 0.045, mats.charcoal, false, false, false);
  }

  // d) Front-Right Wall Ornamental Planting Strip (x = +6.05, z = +2.4..+7.0)
  addBox(raw, 5.8, 6.4, 0.015, 0.05, 2.35, 7.1, mats.soil, false, true, false);
  addOrganicShrubBed(
    raw,
    [
      [6.08, 2.7, 0.19, 0], [6.02, 3.3, 0.16, 1], [6.1, 3.9, 0.21, 0],
      [6.04, 4.55, 0.15, 1], [6.08, 5.2, 0.18, 0], [6.02, 5.85, 0.2, 1],
      [6.08, 6.45, 0.16, 0], [6.04, 6.9, 0.14, 1],
    ],
    0.04,
    mats,
    true,
  );

  // =========================================================================
  // C. RIGHT ELEVATION (+X, OUTDOOR LIVING & PATIO SIDE)
  // =========================================================================
  // 1. Sliding glass patio doors at exact wallFace x = 3.60 + vertical pull handle
  addFramedWindow(raw, 3.6, 1.36, -2.6, 2.4, 2.24, '+X', 2, mats, false, 0.12);
  addBox(raw, 3.69, 3.74, 1.08, 1.63, -2.72, -2.68, mats.charcoal, false, false, false);
  // Slim aluminum threshold track at y = 0.24m
  addBox(raw, 3.58, 3.74, 0.22, 0.26, -3.82, -1.38, mats.charcoal, false, true, false);

  addFramedWindow(raw, 3.6, 1.65, 1.15, 0.65, 1.2, '+X', 1, mats);
  addBox(raw, 3.6, 3.68, 1.88, 2.08, -1.17, -1.03, mats.charcoal, false, false, false);
  addBox(raw, 3.61, 3.67, 1.85, 1.9, -1.15, -1.05, mats.glowLight, false, false, false);

  // 2. Upper-floor right slim accent window + Rooftop Terrace Access Glass Door (x = +0.4, z = -3.3)
  addFramedWindow(raw, 3.9, 4.4, -0.9, 0.55, 1.15, '+X', 1, mats);
  addFramedWindow(raw, 0.4, 4.38, -3.3, 1.15, 2.15, '+X', 1, mats, false, 0.09);
  addBox(raw, 0.48, 0.52, 4.15, 4.65, -2.86, -2.82, mats.charcoal, false, false, false);

  // Frameless Glass-Balustrade Rooftop Terrace (x: +0.4..+3.55, z: -4.85..-1.85, deck y = 3.38m)
  // Raised +0.07m above grey roof membrane with dark recessed sub-deck border trim (zero grey bleed!)
  addBox(raw, 0.4, 3.46, 3.18, 3.34, -4.76, -1.8, mats.charcoal, false, true, false);
  addBox(raw, 0.4, 3.46, 3.34, 3.38, -4.76, -1.8, mats.cedar, false, true, true);
  // Base clamp channel seated cleanly on y = 3.38m + tempered glass + slim top handrail
  addBox(raw, 3.42, 3.5, 3.38, 3.44, -4.78, -1.8, mats.charcoal, false, false, true);
  addBox(raw, 0.4, 3.5, 3.38, 3.44, -4.78, -4.7, mats.charcoal, false, false, true);
  addBox(raw, 3.44, 3.47, 3.44, 4.29, -4.76, -1.8, mats.balustradeGlass, false, false, false);
  addBox(raw, 0.4, 3.46, 3.44, 4.29, -4.76, -4.73, mats.balustradeGlass, false, false, false);
  addBox(raw, 3.44, 3.48, 4.28, 4.32, -4.77, -1.8, mats.charcoal, false, false, true);
  addBox(raw, 0.4, 3.48, 4.28, 4.32, -4.77, -4.73, mats.charcoal, false, false, true);

  // 3. AC Condenser Unit + Cedar privacy stub
  addBox(raw, 3.64, 4.06, 0.015, 0.06, -0.32, 0.62, mats.paver, false, true, false);
  addBox(raw, 3.67, 4.03, 0.06, 0.78, -0.27, 0.57, mats.acUnit, true, true, true);
  addBox(raw, 4.01, 4.05, 0.16, 0.66, -0.1, 0.4, mats.charcoal, false, false, false);
  addBox(raw, 3.66, 4.4, 0.015, 0.88, 0.62, 0.7, mats.cedar);

  // 4. Raised Honey Cedar Patio Deck & Sculpted Patio Furniture
  addBox(raw, 3.6, 6.3, 0.015, 0.24, -4.6, -1.0, mats.cedar);
  // Bistro table with slim cylindrical pedestal & thin tabletop
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.045, 14), mats.walnut);
  tableTop.position.set(5.0, 0.96, -2.8);
  tableTop.userData['outline'] = true;
  raw.add(tableTop);
  const tablePed = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.7, 8), mats.charcoal);
  tablePed.position.set(5.0, 0.59, -2.8);
  raw.add(tablePed);
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 12), mats.charcoal);
  tableBase.position.set(5.0, 0.255, -2.8);
  raw.add(tableBase);

  addPatioChair(raw, 4.25, -2.8, Math.PI / 2, mats);
  addPatioChair(raw, 5.75, -2.8, -Math.PI / 2, mats);

  // Terracotta potted patio plant
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 10), mats.terracotta);
  pot.position.set(5.95, 0.41, -4.2);
  pot.userData['outline'] = true;
  raw.add(pot);
  addOrganicShrubBed(raw, [[5.95, -4.2, 0.2, 0], [5.88, -4.14, 0.14, 1], [6.02, -4.26, 0.13, 0]], 0.54, mats, false);

  // 5. Side stepping stones aligned through 1.05m open gate (x = +4.35..+5.40) in stone wall
  for (const [sx, sz] of [[2.8, 5.0], [3.8, 4.0], [4.88, 2.95], [4.88, 1.85], [4.88, 0.6]] as [number, number][]) {
    addBox(raw, sx - 0.35, sx + 0.35, 0.015, 0.05, sz - 0.25, sz + 0.25, mats.travertine, false, true, true);
  }
  // Split stone wall at z = +1.8 leaving 1.05m opening (x: +4.35..+5.40) with stone pillars
  addBox(raw, 3.6, 4.35, 0.015, 0.65, 1.72, 1.96, mats.stone);
  addBox(raw, 5.4, 6.55, 0.015, 0.65, 1.72, 1.96, mats.stone);
  for (const px of [4.21, 5.54]) {
    addBox(raw, px - 0.14, px + 0.14, 0.015, 0.72, 1.7, 1.98, mats.stone);
    addBox(raw, px - 0.16, px + 0.16, 0.72, 0.77, 1.68, 2.0, mats.travertine);
  }
  addBox(raw, 6.38, 6.62, 0.015, 0.65, -1.0, 1.96, mats.stone);
  // Front-right low boundary knee wall (x = +6.55, z = +1.8..+7.6, h = 0.48m)
  addBox(raw, 6.43, 6.67, 0.015, 0.48, 1.96, 7.6, mats.stone);
  addBox(raw, 6.41, 6.69, 0.48, 0.54, 1.94, 7.62, mats.travertine);

  addBox(raw, 6.5, 6.6, 0.015, 0.95, -7.45, -1.0, mats.cedar);
  for (let fz = -7.45; fz <= -1.0; fz += 1.6) {
    addBox(raw, 6.46, 6.64, 0.015, 1.02, fz - 0.05, fz + 0.05, mats.walnut);
  }

  addOrganicShrubBed(
    raw,
    [
      [5.35, 1.4, 0.18, 0], [5.65, 1.45, 0.22, 1], [5.95, 1.32, 0.16, 0],
      [6.12, 1.05, 0.2, 1], [6.1, 0.72, 0.15, 0],
      [6.12, -5.6, 0.22, 0], [6.08, -6.0, 0.18, 1], [6.05, -6.4, 0.2, 0], [6.02, -6.8, 0.16, 1],
    ],
    0.02,
    mats,
    true,
  );
  addYardTree(raw, 5.2, -5.9, 0.95, mats);

  // =========================================================================
  // D. LEFT ELEVATION (-X, GARAGE, SIDE FENCE, GATE & DRIVEWAY KNEE WALL)
  // =========================================================================
  addFramedWindow(raw, -5.8, 2.15, -0.6, 1.5, 0.52, '-X', 1, mats);
  // Downspout aligned to new rear-left garage corner (x = -5.84, z = -4.55)
  addBox(raw, -5.88, -5.8, 0.02, 2.98, -4.59, -4.51, mats.charcoal, false, false, false);
  addBox(raw, -5.9, -5.76, 1.15, 1.63, -2.39, -2.01, mats.acUnit, false, false, true);

  // Left rear-to-mid horizontal cedar fence (x = -6.75, z = -7.45..+2.2, h = 0.95m)
  addBox(raw, -6.8, -6.7, 0.015, 0.95, -7.45, 2.2, mats.cedar);
  for (let fz = -7.45; fz <= 2.2; fz += 1.8) {
    addBox(raw, -6.84, -6.66, 0.015, 1.02, fz - 0.05, fz + 0.05, mats.walnut);
  }
  // Left side-yard pedestrian gate (x = -6.75..-5.80, z = +1.8, h = 0.95m) + latch bar
  addBox(raw, -6.75, -5.8, 0.06, 0.92, 1.76, 1.84, mats.cedar);
  addBox(raw, -6.0, -5.86, 0.48, 0.56, 1.83, 1.87, mats.charcoal, false, false, false);

  // Front-left low stacked-stone driveway knee wall (x = -6.75, z = +2.2..+7.6, h = 0.48m)
  addBox(raw, -6.87, -6.63, 0.015, 0.48, 2.2, 7.6, mats.stone);
  addBox(raw, -6.89, -6.61, 0.48, 0.54, 2.18, 7.62, mats.travertine);

  // Left side-yard stepping stones & layered shrubs (x = -6.3, z = -4.0..+1.0)
  for (const sz of [-3.6, -2.2, -0.8, 0.6]) {
    addBox(raw, -6.52, -6.08, 0.015, 0.05, sz - 0.24, sz + 0.24, mats.travertine, false, true, true);
  }
  // Rear-left yard tree moved to open rear-left corner (-5.1, -6.25) >= 1.4m clear of wall & downspout
  addYardTree(raw, -5.1, -6.25, 0.88, mats);
  addOrganicShrubBed(
    raw,
    [[-6.3, 1.2, 0.18, 0], [-6.26, 0.88, 0.15, 1], [-6.32, -1.5, 0.17, 0], [-6.28, -3.0, 0.16, 1]],
    0.02,
    mats,
    true,
  );

  // =========================================================================
  // E. REAR ELEVATION (-Z, BACK GARDEN SIDE)
  // =========================================================================
  addFramedWindow(raw, 1.2, 1.65, -4.9, 2.2, 1.3, '-Z', 2, mats);
  // Rear bathroom window centered cleanly on main core rear wall (x = -1.25, >= 0.50m from corner)
  addFramedWindow(raw, -1.25, 1.85, -4.9, 0.85, 0.85, '-Z', 1, mats);
  addBox(raw, 3.56, 3.64, 0.02, 3.1, -4.96, -4.88, mats.charcoal, false, false, false);
  addFramedWindow(raw, -1.8, 4.45, -4.7, 1.8, 1.25, '-Z', 2, mats);

  addBox(raw, -6.75, 6.6, 0.015, 0.95, -7.5, -7.4, mats.cedar);
  for (let fx = -6.75; fx <= 6.55; fx += 2.2) {
    addBox(raw, fx - 0.05, fx + 0.05, 0.015, 1.02, -7.54, -7.36, mats.walnut);
  }
  addOrganicShrubBed(
    raw,
    [
      [1.5, -6.9, 0.22, 0], [1.15, -6.95, 0.18, 1],
      [-1.6, -6.9, 0.2, 1], [-1.95, -6.95, 0.17, 0],
      [-3.5, -6.9, 0.19, 0], [-3.85, -6.92, 0.15, 1],
    ],
    0.02,
    mats,
    true,
  );

  // =========================================================================
  // F. ROOFTOP (+Y, CENTERED SOLAR PANELS & EXHAUST VENT)
  // =========================================================================
  // Shifted +0.45m clear of upper roof junction seam (>= 0.50m clear of all parapets)
  const tiltRad = (22 * Math.PI) / 180;
  for (const px of [1.35, 2.88]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.05, 1.14), mats.solar);
    panel.position.set(px, 6.06, 0.45);
    panel.rotation.x = tiltRad;
    panel.castShadow = false;
    panel.receiveShadow = true;
    panel.userData['outline'] = true;
    raw.add(panel);

    // Support legs planted squarely onto grey roof membrane (y = 5.76m)
    addBox(raw, px - 0.46, px - 0.39, 5.76, 6.02, 0.22, 0.3, mats.charcoal, false, false, false);
    addBox(raw, px + 0.39, px + 0.46, 5.76, 6.02, 0.22, 0.3, mats.charcoal, false, false, false);
    addBox(raw, px - 0.46, px - 0.39, 5.76, 5.88, 0.74, 0.82, mats.charcoal, false, false, false);
    addBox(raw, px + 0.39, px + 0.46, 5.76, 5.88, 0.74, 0.82, mats.charcoal, false, false, false);
  }
  // Low-profile roof exhaust vent cap on back-left upper roof
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 10), mats.charcoal);
  vent.position.set(-2.4, 6.05, -2.5);
  vent.userData['outline'] = true;
  raw.add(vent);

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
  optimized.name = 'urbania_home_01';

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

  return optimized;
}
