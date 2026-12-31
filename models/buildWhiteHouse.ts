import * as THREE from 'three';
import type { MarineOneMaterials } from './materials';
import type { ProceduralTextureSet } from './textures';

type TrackGeo = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMat = <T extends THREE.Material>(m: T) => T;

export interface CompleteWhiteHouse {
  group: THREE.Group;
  flagMesh: THREE.Mesh;
}

interface WhiteHousePalette {
  stone: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  plinthStone: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  granite: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  mahogany: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  awningNavy: THREE.MeshStandardMaterial;
  hedge: THREE.MeshStandardMaterial;
  gardenTurf: THREE.MeshStandardMaterial;
  waterMat: THREE.MeshPhysicalMaterial;
  sprayMat: THREE.MeshBasicMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  gold: THREE.Material;
  sealDecal: THREE.Material;
  usFlag: THREE.Material;
}

/**
 * Helper to collect repeated architectural transforms (balusters, dentils, blooms)
 * and emit a single InstancedMesh per shared geometry for crisp 60 FPS performance.
 */
class InstanceBatch {
  private matrices: THREE.Matrix4[] = [];
  private colors: THREE.Color[] = [];
  private hasColors = false;
  private dummy = new THREE.Object3D();

  add(
    x: number,
    y: number,
    z: number,
    rotY = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    colorHex?: number
  ): void {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(0, rotY, 0);
    this.dummy.scale.set(sx, sy, sz);
    this.dummy.updateMatrix();
    this.matrices.push(this.dummy.matrix.clone());
    if (colorHex !== undefined) {
      this.hasColors = true;
      this.colors.push(new THREE.Color(colorHex));
    } else if (this.hasColors) {
      this.colors.push(new THREE.Color(0xffffff));
    }
  }

  build(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.InstancedMesh | null {
    if (this.matrices.length === 0) return null;
    const inst = new THREE.InstancedMesh(geometry, material, this.matrices.length);
    for (let i = 0; i < this.matrices.length; i++) {
      inst.setMatrixAt(i, this.matrices[i]);
      if (this.hasColors && this.colors[i]) {
        inst.setColorAt(i, this.colors[i]);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = true;
    inst.receiveShadow = true;
    return inst;
  }
}

/**
 * Builds a monumentally detailed classical Fluted Ionic Column with square plinth,
 * double-torus Attic base, subtle entasis-tapered shaft, twin scroll volutes, and abacus cap.
 */
function buildIonicColumn(
  height: number,
  radius: number,
  pal: WhiteHousePalette,
  trackGeo: TrackGeo,
  withPedestal = false
): THREE.Group {
  const col = new THREE.Group();
  let curY = 0;

  if (withPedestal) {
    const pedH = height * 0.12;
    const ped = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(radius * 2.9, pedH, radius * 2.9)),
      pal.trim
    );
    ped.position.y = curY + pedH * 0.5;
    col.add(ped);

    const pedCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(radius * 3.15, 0.16, radius * 3.15)),
      pal.trim
    );
    pedCap.position.y = curY + pedH;
    col.add(pedCap);
    curY += pedH + 0.08;
  }

  const colH = height - curY;

  // Square plinth + double-torus Attic molded base
  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(radius * 2.65, 0.24, radius * 2.65)),
    pal.trim
  );
  plinth.position.y = curY + 0.12;
  col.add(plinth);

  const lowerTorus = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 1.24, radius * 1.32, 0.16, 18)),
    pal.trim
  );
  lowerTorus.position.y = curY + 0.31;
  col.add(lowerTorus);

  const upperTorus = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 1.08, radius * 1.18, 0.14, 18)),
    pal.trim
  );
  upperTorus.position.y = curY + 0.45;
  col.add(upperTorus);

  // Tapered classical entasis shaft (20 fluted facets)
  const shaftH = colH - 1.12;
  const shaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.88, radius * 1.0, shaftH, 20)),
    pal.trim
  );
  shaft.position.y = curY + 0.52 + shaftH * 0.5;
  col.add(shaft);

  // Necking astragal collar + carved Ionic echinus
  const capY = curY + 0.52 + shaftH;
  const astragal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 1.08, radius * 0.94, 0.18, 18)),
    pal.trim
  );
  astragal.position.y = capY + 0.09;
  col.add(astragal);

  // Signature twin Ionic scroll volutes flanking capital
  const voluteGeo = trackGeo(new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, radius * 1.9, 14));
  voluteGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const vol = new THREE.Mesh(voluteGeo, pal.trim);
    vol.position.set(side * (radius * 0.95), capY + 0.24, 0);
    col.add(vol);
  }

  // Molded square abacus cap supporting entablature
  const abacus = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(radius * 2.55, 0.22, radius * 2.55)),
    pal.trim
  );
  abacus.position.y = capY + 0.44;
  col.add(abacus);

  return col;
}

/**
 * Builds a complete Georgian White House window unit with recessed sash pane,
 * molded limestone architrave frame, projecting sill with corbel brackets,
 * and James Hoban's iconic alternating Triangular / Segmental Arch / Flat Cornice Pediment!
 */
function buildGeorgianWindow(
  width: number,
  height: number,
  pedimentStyle: 'triangular' | 'segmental' | 'flat' | 'plain',
  pal: WhiteHousePalette,
  trackGeo: TrackGeo
): THREE.Group {
  const win = new THREE.Group();

  // Molded limestone architrave perimeter surround
  const frame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width + 0.34, height + 0.32, 0.22)),
    pal.trim
  );
  frame.position.z = 0.08;
  win.add(frame);

  // Illuminated Georgian 12-over-12 multi-pane wooden sash glass
  const pane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width, height)),
    pal.windowGlow
  );
  pane.position.z = 0.205;
  win.add(pane);

  // Projecting stone window sill + twin carved console corbels beneath
  const sill = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width + 0.56, 0.16, 0.36)),
    pal.trim
  );
  sill.position.set(0, -height * 0.5 - 0.18, 0.16);
  win.add(sill);

  if (pedimentStyle !== 'plain') {
    const corbelGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.28, 0.22));
    for (const side of [-1, 1]) {
      const corbel = new THREE.Mesh(corbelGeo, pal.trim);
      corbel.position.set(side * (width * 0.42), -height * 0.5 - 0.36, 0.14);
      win.add(corbel);
    }
  }

  // Head lintel & iconic State Floor / Second Floor classical pediments
  const headY = height * 0.5 + 0.22;
  if (pedimentStyle === 'flat') {
    const hood = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.62, 0.22, 0.38)),
      pal.trim
    );
    hood.position.set(0, headY, 0.18);
    win.add(hood);
  } else if (pedimentStyle === 'triangular') {
    // Horizontal lintel + pitched classical triangular pediment
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.62, 0.18, 0.36)),
      pal.trim
    );
    lintel.position.set(0, headY, 0.16);
    win.add(lintel);

    const triShape = new THREE.Shape();
    const hw = width * 0.5 + 0.36;
    triShape.moveTo(-hw, 0);
    triShape.lineTo(hw, 0);
    triShape.lineTo(0, 0.66);
    triShape.closePath();

    const triGeo = trackGeo(
      new THREE.ExtrudeGeometry(triShape, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      })
    );
    const tri = new THREE.Mesh(triGeo, pal.trim);
    tri.position.set(0, headY + 0.07, 0.0);
    win.add(tri);
  } else if (pedimentStyle === 'segmental') {
    // Horizontal lintel + curved segmental arched lunette pediment
    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.6, 0.18, 0.34)),
      pal.trim
    );
    lintel.position.set(0, headY, 0.16);
    win.add(lintel);

    const archShape = new THREE.Shape();
    const hw = width * 0.5 + 0.34;
    archShape.moveTo(-hw, 0);
    archShape.lineTo(hw, 0);
    archShape.quadraticCurveTo(0, 1.02, -hw, 0);
    archShape.closePath();

    const archGeo = trackGeo(
      new THREE.ExtrudeGeometry(archShape, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
        curveSegments: 14,
      })
    );
    const arch = new THREE.Mesh(archGeo, pal.trim);
    arch.position.set(0, headY + 0.07, 0.0);
    win.add(arch);
  }

  return win;
}

/**
 * Adds a continuous classical stone balustrade segment (plinth, coping rail, end piers, and instanced balusters).
 */
function addBalustradeRun(
  parent: THREE.Group,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  baseY: number,
  height: number,
  pal: WhiteHousePalette,
  trackGeo: TrackGeo,
  balusters: InstanceBatch,
  spacing = 0.55
): void {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;

  const angle = Math.atan2(dx, dz);
  const mx = (x1 + x2) * 0.5;
  const mz = (z1 + z2) * 0.5;

  const lowerRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.22, len)), pal.trim);
  lowerRail.position.set(mx, baseY + 0.11, mz);
  lowerRail.rotation.y = angle;
  parent.add(lowerRail);

  const upperRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.18, len)), pal.trim);
  upperRail.position.set(mx, baseY + height - 0.09, mz);
  upperRail.rotation.y = angle;
  parent.add(upperRail);

  // Solid pedestal piers spaced every ~4.2m along the balustrade
  const pierCount = Math.max(2, Math.round(len / 4.2) + 1);
  const pierGeo = trackGeo(new THREE.BoxGeometry(0.56, height + 0.08, 0.56));
  for (let p = 0; p < pierCount; p++) {
    const t = p / (pierCount - 1);
    const pier = new THREE.Mesh(pierGeo, pal.trim);
    pier.position.set(THREE.MathUtils.lerp(x1, x2, t), baseY + height * 0.5, THREE.MathUtils.lerp(z1, z2, t));
    pier.rotation.y = angle;
    parent.add(pier);
  }

  // Instanced turned balusters filling between piers
  const bCount = Math.floor(len / spacing);
  const bScaleY = (height - 0.36) / 1.0;
  for (let i = 1; i < bCount; i++) {
    const t = i / bCount;
    const bx = THREE.MathUtils.lerp(x1, x2, t);
    const bz = THREE.MathUtils.lerp(z1, z2, t);
    balusters.add(bx, baseY + 0.2, bz, 0, 1, bScaleY, 1);
  }
}

/**
 * Adds a curved semicircular stone balustrade arc (for South Portico roof, Truman Balcony, & Oval Office!).
 */
function addCurvedBalustradeArc(
  parent: THREE.Group,
  cx: number,
  cz: number,
  radius: number,
  baseY: number,
  height: number,
  startAngle: number,
  endAngle: number,
  pal: WhiteHousePalette,
  trackGeo: TrackGeo,
  balusters: InstanceBatch,
  balusterCount: number
): void {
  const arcSpan = endAngle - startAngle;
  const lowerArc = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(radius, 0.16, 8, 28, arcSpan)),
    pal.trim
  );
  lowerArc.rotation.x = Math.PI / 2;
  lowerArc.rotation.z = -endAngle + Math.PI * 0.5;
  lowerArc.position.set(cx, baseY + 0.12, cz);
  parent.add(lowerArc);

  const upperArc = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(radius, 0.18, 8, 28, arcSpan)),
    pal.trim
  );
  upperArc.rotation.x = Math.PI / 2;
  upperArc.rotation.z = -endAngle + Math.PI * 0.5;
  upperArc.position.set(cx, baseY + height - 0.08, cz);
  parent.add(upperArc);

  const bScaleY = (height - 0.32) / 1.0;
  for (let i = 1; i < balusterCount; i++) {
    const a = THREE.MathUtils.lerp(startAngle, endAngle, i / balusterCount);
    const bx = cx + Math.sin(a) * radius;
    const bz = cz + Math.cos(a) * radius;
    balusters.add(bx, baseY + 0.18, bz, a, 1, bScaleY, 1);
  }
}

/**
 * Adds instanced classical dentil blocks beneath a cornice line.
 */
function addDentilRun(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  y: number,
  dentils: InstanceBatch,
  spacing = 0.52
): void {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const count = Math.max(2, Math.floor(len / spacing));
  const rotY = Math.atan2(x2 - x1, z2 - z1);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    dentils.add(THREE.MathUtils.lerp(x1, x2, t), y, THREE.MathUtils.lerp(z1, z2, t), rotY);
  }
}

/**
 * Builds a classic black wrought-iron White House portico / stairway globe lamp post.
 */
function buildPorticoLamp(
  height: number,
  pal: WhiteHousePalette,
  trackGeo: TrackGeo
): THREE.Group {
  const lamp = new THREE.Group();
  const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 0.35, 10)), pal.iron);
  base.position.y = 0.175;
  lamp.add(base);

  const shaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.075, height - 0.65, 10)),
    pal.iron
  );
  shaft.position.y = 0.35 + (height - 0.65) * 0.5;
  lamp.add(shaft);

  const globe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.12, 0.36, 6)),
    pal.lanternGlow
  );
  globe.position.y = height - 0.14;
  lamp.add(globe);

  const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.2, 6)), pal.iron);
  cap.position.y = height + 0.12;
  lamp.add(cap);

  return lamp;
}

/**
 * Builds the iconic complete White House Complex:
 * - Executive Residence (3 stories, ashlar sandstone, alternating pediments, quoins, dentils, balustrade, Solarium, chimneys, flagpole)
 * - Semicircular South Portico, Truman Balcony & Grand Double-Curved Ceremonial Stairways
 * - Grand North Portico, Porte-Cochère, 8 Ionic Columns & Triangular Pediment (Pennsylvania Ave)
 * - West Colonnade, West Wing, Iconic Curved Oval Office & Rose Garden
 * - East Colonnade, East Wing & Jacqueline Kennedy Garden
 * - South Lawn Circular Fountain & Sweeping Estate Drives
 */
export function buildCompleteWhiteHouse(
  materials: MarineOneMaterials,
  textures: ProceduralTextureSet,
  trackGeo: TrackGeo,
  trackMat: TrackMat
): CompleteWhiteHouse {
  const root = new THREE.Group();
  root.name = 'CompleteWhiteHouseComplex';

  // --- Shared Architectural Material Palette ---
  const pal: WhiteHousePalette = {
    stone: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.whiteHouseStoneAlbedo,
        bumpMap: textures.whiteHouseStoneBump,
        bumpScale: 0.04,
        color: 0xf6f4ee,
        roughness: 0.72,
        metalness: 0.03,
      })
    ),
    trim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8f6f0,
        roughness: 0.62,
        metalness: 0.04,
      })
    ),
    plinthStone: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.whiteHouseStoneAlbedo,
        bumpMap: textures.whiteHouseStoneBump,
        bumpScale: 0.055,
        color: 0xeae7de,
        roughness: 0.78,
        metalness: 0.03,
      })
    ),
    slateRoof: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d3338,
        roughness: 0.84,
        metalness: 0.12,
      })
    ),
    granite: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc8c7c0,
        roughness: 0.76,
        metalness: 0.05,
      })
    ),
    iron: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x16191b,
        roughness: 0.44,
        metalness: 0.72,
      })
    ),
    mahogany: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2e1710,
        roughness: 0.36,
        metalness: 0.08,
      })
    ),
    brick: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8a4838,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    awningNavy: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x16263a,
        roughness: 0.85,
        metalness: 0.04,
      })
    ),
    hedge: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1f3b1c,
        roughness: 0.93,
        metalness: 0.0,
      })
    ),
    gardenTurf: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2e5a27,
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    waterMat: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2d7b9c,
        roughness: 0.08,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: 0.84,
      })
    ),
    sprayMat: trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xeaf6ff,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      })
    ),
    windowGlow: materials.whiteHouseGlow,
    lanternGlow: materials.lanternGlow,
    gold: materials.goldTrim,
    sealDecal: materials.sealDecal,
    usFlag: materials.usFenderFlagMat,
  };

  // Instanced architectural ornament batches (balusters, dentils, garden roses)
  const balusters = new InstanceBatch();
  const dentils = new InstanceBatch();
  const gardenBlooms = new InstanceBatch();

  // ===========================================================================
  // 1. EXECUTIVE RESIDENCE — CENTRAL 3-STORY NEOCLASSICAL MANSION (48m x 24m)
  // ===========================================================================
  const resW = 48.0;
  const resD = 24.0;
  const groundH = 4.2;
  const mainWallH = 11.4; // y = 4.2 .. 15.6

  // Rusticated Ground Floor Plinth Base + Water-Table Belt Course
  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(resW + 0.7, groundH, resD + 0.7)),
    pal.plinthStone
  );
  plinth.position.set(0, groundH * 0.5, 0);
  root.add(plinth);

  const beltCourse = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(resW + 1.25, 0.36, resD + 1.25)),
    pal.trim
  );
  beltCourse.position.set(0, groundH, 0);
  root.add(beltCourse);

  // Main State Floor & Second Floor Ashlar Sandstone Core
  const mainBlock = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(resW, mainWallH, resD)),
    pal.stone
  );
  mainBlock.position.set(0, groundH + mainWallH * 0.5, 0);
  root.add(mainBlock);

  // Mid-level subtle stringcourse molding between State Floor & Second Floor (y = 10.2)
  const midCourse = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(resW + 0.44, 0.22, resD + 0.44)),
    pal.trim
  );
  midCourse.position.set(0, 10.2, 0);
  root.add(midCourse);

  // Giant Carved Corner Sandstone Quoins on all 4 corners of Executive Residence
  const quoinGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.58, 0.95));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let q = 0; q < 14; q++) {
        const qMesh = new THREE.Mesh(quoinGeo, pal.trim);
        const wide = q % 2 === 0;
        qMesh.scale.set(wide ? 1.15 : 0.85, 1, wide ? 0.85 : 1.15);
        qMesh.position.set(sx * (resW * 0.5 - 0.12), groundH + 0.55 + q * 0.78, sz * (resD * 0.5 - 0.12));
        root.add(qMesh);
      }
    }
  }

  // Engaged Vertical Classical Ionic Pilasters rhythmically framing the South & North Facade Bays
  const pilasterGeo = trackGeo(new THREE.BoxGeometry(0.72, mainWallH - 0.35, 0.34));
  const pilasterCapGeo = trackGeo(new THREE.BoxGeometry(0.98, 0.34, 0.46));
  const pilasterXs = [-23.2, -19.6, -16.0, -12.4, -8.8, 8.8, 12.4, 16.0, 19.6, 23.2];
  for (const sz of [-1, 1]) {
    for (const px of pilasterXs) {
      const pil = new THREE.Mesh(pilasterGeo, pal.trim);
      pil.position.set(px, groundH + mainWallH * 0.5, sz * (resD * 0.5 + 0.08));
      root.add(pil);

      const cap = new THREE.Mesh(pilasterCapGeo, pal.trim);
      cap.position.set(px, groundH + mainWallH - 0.25, sz * (resD * 0.5 + 0.12));
      root.add(cap);
    }
  }

  // South (+Z) & North (-Z) Facade Windows — 4 Flanking Bays Each Side with Alternating Pediments!
  const flankBayXs = [-21.4, -17.8, -14.2, -10.6, 10.6, 14.2, 17.8, 21.4];
  for (const sideZ of [-1, 1] as const) {
    const faceZ = sideZ * (resD * 0.5);
    const rotY = sideZ > 0 ? 0 : Math.PI;

    for (let bi = 0; bi < flankBayXs.length; bi++) {
      const bx = flankBayXs[bi];

      // Ground-floor rusticated plinth basement window
      const gWin = buildGeorgianWindow(1.48, 1.85, 'plain', pal, trackGeo);
      gWin.position.set(bx, 2.25, faceZ + sideZ * 0.32);
      gWin.rotation.y = rotY;
      root.add(gWin);

      // State Floor tall monumental window with signature alternating triangular / segmental pediment!
      const pedType = bi % 2 === 0 ? 'triangular' : 'segmental';
      const sWin = buildGeorgianWindow(1.72, 3.45, pedType, pal, trackGeo);
      sWin.position.set(bx, 7.05, faceZ);
      sWin.rotation.y = rotY;
      root.add(sWin);

      // Second Floor stately residence window with classical flat cornice hood
      const uWin = buildGeorgianWindow(1.62, 2.75, 'flat', pal, trackGeo);
      uWin.position.set(bx, 12.75, faceZ);
      uWin.rotation.y = rotY;
      root.add(uWin);
    }
  }

  // East (+X) & West (-X) Facades of Executive Residence — 5 Full Architectural Bays + Palladian Center Window!
  const endBayZs = [-8.4, -4.2, 0.0, 4.2, 8.4];
  for (const sideX of [-1, 1] as const) {
    const faceX = sideX * (resW * 0.5);
    const rotY = sideX > 0 ? Math.PI / 2 : -Math.PI / 2;

    for (let bi = 0; bi < endBayZs.length; bi++) {
      const bz = endBayZs[bi];
      const isCenter = bi === 2;

      // State Floor window (wide Palladian Venetian center window on center bay!)
      const sWin = buildGeorgianWindow(
        isCenter ? 2.65 : 1.72,
        isCenter ? 3.85 : 3.45,
        isCenter ? 'segmental' : bi % 2 === 0 ? 'triangular' : 'segmental',
        pal,
        trackGeo
      );
      sWin.position.set(faceX, isCenter ? 7.2 : 7.05, bz);
      sWin.rotation.y = rotY;
      root.add(sWin);

      // Second Floor window
      const uWin = buildGeorgianWindow(1.62, 2.75, 'flat', pal, trackGeo);
      uWin.position.set(faceX, 12.75, bz);
      uWin.rotation.y = rotY;
      root.add(uWin);
    }

    // Flanking engaged pilasters on East & West gables
    for (const pz of [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5]) {
      const pil = new THREE.Mesh(pilasterGeo, pal.trim);
      pil.rotation.y = Math.PI / 2;
      pil.position.set(faceX + sideX * 0.08, groundH + mainWallH * 0.5, pz);
      root.add(pil);
    }
  }

  // Grand Classical Entablature, Frieze, Instanced Dentils & Projecting Crown Cornice (y = 15.6..16.8)
  const architrave = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(resW + 0.72, 0.36, resD + 0.72)),
    pal.trim
  );
  architrave.position.set(0, 15.72, 0);
  root.add(architrave);

  const frieze = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(resW + 0.48, 0.56, resD + 0.48)),
    pal.stone
  );
  frieze.position.set(0, 16.16, 0);
  root.add(frieze);

  const crownCornice = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(resW + 2.1, 0.48, resD + 2.1)),
    pal.trim
  );
  crownCornice.position.set(0, 16.66, 0);
  root.add(crownCornice);

  // Carved dentil runs along all 4 sides directly under the crown cornice
  addDentilRun(-resW * 0.5 - 0.55, resD * 0.5 + 0.55, resW * 0.5 + 0.55, resD * 0.5 + 0.55, 16.42, dentils);
  addDentilRun(-resW * 0.5 - 0.55, -resD * 0.5 - 0.55, resW * 0.5 + 0.55, -resD * 0.5 - 0.55, 16.42, dentils);
  addDentilRun(-resW * 0.5 - 0.55, -resD * 0.5 - 0.55, -resW * 0.5 - 0.55, resD * 0.5 + 0.55, 16.42, dentils);
  addDentilRun(resW * 0.5 + 0.55, -resD * 0.5 - 0.55, resW * 0.5 + 0.55, resD * 0.5 + 0.55, 16.42, dentils);

  // Iconic Rooftop Classical Balustrade Parapet wrapping all 4 edges (y = 16.9..18.45)
  const bY = 16.9;
  const bH = 1.55;
  addBalustradeRun(-resW * 0.5 + 0.2, resD * 0.5 - 0.2, -7.8, resD * 0.5 - 0.2, bY, bH, pal, trackGeo, balusters);
  addBalustradeRun(7.8, resD * 0.5 - 0.2, resW * 0.5 - 0.2, resD * 0.5 - 0.2, bY, bH, pal, trackGeo, balusters);
  addBalustradeRun(-resW * 0.5 + 0.2, -resD * 0.5 + 0.2, -9.2, -resD * 0.5 + 0.2, bY, bH, pal, trackGeo, balusters);
  addBalustradeRun(9.2, -resD * 0.5 + 0.2, resW * 0.5 - 0.2, -resD * 0.5 + 0.2, bY, bH, pal, trackGeo, balusters);
  addBalustradeRun(-resW * 0.5 + 0.2, -resD * 0.5 + 0.2, -resW * 0.5 + 0.2, resD * 0.5 - 0.2, bY, bH, pal, trackGeo, balusters);
  addBalustradeRun(resW * 0.5 - 0.2, -resD * 0.5 + 0.2, resW * 0.5 - 0.2, resD * 0.5 - 0.2, bY, bH, pal, trackGeo, balusters);

  // Third-Floor Recessed Attic Penthouse, Hip Slate Roof, Glass Solarium & 4 Twin-Flue Chimneys
  const atticBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(43.2, 2.35, 19.2)),
    pal.slateRoof
  );
  atticBase.position.set(0, 18.02, 0);
  root.add(atticBase);

  const atticCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(39.6, 0.72, 15.6)),
    pal.slateRoof
  );
  atticCap.position.set(0, 19.45, 0);
  root.add(atticCap);

  // Recessed third-floor slate dormer windows along South & North roof slopes
  const dormerFrameGeo = trackGeo(new THREE.BoxGeometry(1.5, 1.35, 0.7));
  const dormerPaneGeo = trackGeo(new THREE.PlaneGeometry(1.15, 1.05));
  for (const sz of [-1, 1] as const) {
    for (const dx of [-17.8, -12.4, 12.4, 17.8]) {
      const df = new THREE.Mesh(dormerFrameGeo, pal.trim);
      df.position.set(dx, 18.35, sz * 9.7);
      root.add(df);

      const dp = new THREE.Mesh(dormerPaneGeo, pal.windowGlow);
      dp.position.set(dx, 18.35, sz * 10.07);
      if (sz < 0) dp.rotation.y = Math.PI;
      root.add(dp);
    }
  }

  // Iconic Third-Floor South Solarium (Glass Sun Room directly above the South Portico!)
  const solarium = new THREE.Group();
  solarium.position.set(0, 18.4, 9.8);
  solarium.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 2.2, 3.8)), pal.trim));
  const solRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.34, 4.2)), pal.slateRoof);
  solRoof.position.y = 1.24;
  solarium.add(solRoof);
  for (const sx of [-2.4, 0, 2.4]) {
    const sPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 1.7)), pal.windowGlow);
    sPane.position.set(sx, 0.02, 1.92);
    solarium.add(sPane);
  }
  root.add(solarium);

  // Four Monumental Dressed-Stone Twin-Flue White House Chimneys with Clay Chimney Pots
  const chimBodyGeo = trackGeo(new THREE.BoxGeometry(2.6, 3.8, 1.35));
  const chimCapGeo = trackGeo(new THREE.BoxGeometry(2.95, 0.34, 1.7));
  const chimPotGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.62, 10));
  for (const cx of [-14.2, 14.2]) {
    for (const cz of [-5.8, 5.8]) {
      const chim = new THREE.Mesh(chimBodyGeo, pal.stone);
      chim.position.set(cx, 20.6, cz);
      root.add(chim);

      const cCap = new THREE.Mesh(chimCapGeo, pal.trim);
      cCap.position.set(cx, 22.58, cz);
      root.add(cCap);

      for (const px of [-0.72, 0, 0.72]) {
        const pot = new THREE.Mesh(chimPotGeo, pal.brick);
        pot.position.set(cx + px, 23.0, cz);
        root.add(pot);
      }
    }
  }

  // Iconic Center Rooftop Flagstaff + Gold Finial + Gently Waving U.S. Flag (President in Residence!)
  const flagBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.7, 1.1)), pal.trim);
  flagBase.position.set(0, 19.95, 1.2);
  root.add(flagBase);

  const flagPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 9.6, 12)), pal.trim);
  flagPole.position.set(0, 24.8, 1.2);
  root.add(flagPole);

  const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 12)), pal.gold);
  finial.position.set(0, 29.75, 1.2);
  root.add(finial);

  const flagGeo = trackGeo(new THREE.PlaneGeometry(4.6, 2.45, 18, 4));
  const fPos = flagGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const fx = fPos.getX(i);
    const u = (fx + 2.3) / 4.6;
    fPos.setZ(i, Math.sin(u * Math.PI * 2.15) * 0.24 * u);
  }
  fPos.needsUpdate = true;
  flagGeo.computeVertexNormals();
  flagGeo.translate(2.3, 0, 0);

  const flagMesh = new THREE.Mesh(flagGeo, pal.usFlag);
  flagMesh.position.set(0.09, 28.05, 1.2);
  root.add(flagMesh);

  // ===========================================================================
  // 2. ICONIC SEMICIRCULAR SOUTH PORTICO, TRUMAN BALCONY & DOUBLE CURVED STAIRS
  // ===========================================================================
  const spZ = resD * 0.5; // +12.0
  const spRadius = 7.8;

  // Rusticated Ground-Floor Semicircular Stone Arcade Base (y = 0..4.2)
  const spBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(spRadius + 0.35, spRadius + 0.55, groundH, 32, 1, false, -Math.PI * 0.5, Math.PI)),
    pal.plinthStone
  );
  spBase.position.set(0, groundH * 0.5, spZ);
  root.add(spBase);

  const spDeckSlab = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(spRadius + 0.65, spRadius + 0.55, 0.38, 32, 1, false, -Math.PI * 0.5, Math.PI)),
    pal.trim
  );
  spDeckSlab.position.set(0, groundH + 0.04, spZ);
  root.add(spDeckSlab);

  // 5 Recessed Ground-Floor Arched Diplomatic Reception Arcade Vaults around South Portico base
  for (let ai = -2; ai <= 2; ai++) {
    const a = ai * 0.44;
    const ax = Math.sin(a) * (spRadius + 0.38);
    const az = spZ + Math.cos(a) * (spRadius + 0.38);
    const isCenterDoor = ai === 0;

    const archGroup = new THREE.Group();
    archGroup.position.set(ax, 1.8, az);
    archGroup.rotation.y = a;

    const archFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isCenterDoor ? 2.25 : 1.75, 3.1, 0.28)),
      pal.trim
    );
    archGroup.add(archFrame);

    const archOpen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(isCenterDoor ? 1.85 : 1.38, 2.75)),
      isCenterDoor ? pal.windowGlow : pal.iron
    );
    archOpen.position.z = 0.16;
    archGroup.add(archOpen);

    // Semicircular fanlight / keystone arch top
    const fan = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(isCenterDoor ? 0.92 : 0.69, 14, 0, Math.PI)),
      pal.windowGlow
    );
    fan.position.set(0, 1.38, 0.17);
    archGroup.add(fan);

    root.add(archGroup);
  }

  // Curved Semi-Cylindrical Interior Mansion Bay (Blue Room / Yellow Oval Room, r = 5.15m)
  const bayRadius = 5.15;
  const bayCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(bayRadius, bayRadius, mainWallH, 28, 1, false, -Math.PI * 0.5, Math.PI)),
    pal.stone
  );
  bayCore.position.set(0, groundH + mainWallH * 0.5, spZ);
  root.add(bayCore);

  // 3 Tall Arched Blue Room State-Floor French Windows + 3 Yellow Oval Room Truman Balcony Windows
  for (let i = -1; i <= 1; i++) {
    const a = i * 0.48;
    const bx = Math.sin(a) * (bayRadius + 0.02);
    const bz = spZ + Math.cos(a) * (bayRadius + 0.02);

    const stateDoor = buildGeorgianWindow(1.82, 3.75, 'segmental', pal, trackGeo);
    stateDoor.position.set(bx, 7.05, bz);
    stateDoor.rotation.y = a;
    root.add(stateDoor);

    const trumanDoor = buildGeorgianWindow(1.72, 3.25, 'flat', pal, trackGeo);
    trumanDoor.position.set(bx, 12.6, bz);
    trumanDoor.rotation.y = a;
    root.add(trumanDoor);
  }

  // Famous TRUMAN BALCONY (2nd Floor Curved Projecting Balcony + Balustrade + Awning Accent)
  const trumanY = 10.05;
  const trumanSlab = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(spRadius + 0.18, spRadius + 0.04, 0.42, 32, 1, false, -Math.PI * 0.5, Math.PI)),
    pal.trim
  );
  trumanSlab.position.set(0, trumanY, spZ);
  root.add(trumanSlab);

  addCurvedBalustradeArc(
    root,
    0,
    spZ,
    spRadius - 0.05,
    trumanY + 0.2,
    1.15,
    -Math.PI * 0.46,
    Math.PI * 0.46,
    pal,
    trackGeo,
    balusters,
    30
  );

  // Six Towering Monumental Fluted Ionic South Portico Columns
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.42 + (i / 5) * Math.PI * 0.84;
    const cx = Math.sin(a) * (spRadius - 0.45);
    const cz = spZ + Math.cos(a) * (spRadius - 0.45);
    const col = buildIonicColumn(mainWallH - 0.1, 0.46, pal, trackGeo, false);
    col.position.set(cx, groundH + 0.1, cz);
    col.rotation.y = a;
    root.add(col);
  }

  // Curved South Portico Entablature, Crown Cornice & Curved Rooftop Balustrade Cap
  const spEntab = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(spRadius + 0.48, spRadius + 0.22, 1.05, 32, 1, false, -Math.PI * 0.5, Math.PI)),
    pal.trim
  );
  spEntab.position.set(0, 16.05, spZ);
  root.add(spEntab);

  const spCornice = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(spRadius + 1.05, spRadius + 0.62, 0.48, 32, 1, false, -Math.PI * 0.5, Math.PI)),
    pal.trim
  );
  spCornice.position.set(0, 16.68, spZ);
  root.add(spCornice);

  addCurvedBalustradeArc(
    root,
    0,
    spZ,
    spRadius + 0.22,
    bY,
    bH,
    -Math.PI * 0.49,
    Math.PI * 0.49,
    pal,
    trackGeo,
    balusters,
    34
  );

  // Iconic Suspended Brass South Portico Lantern hanging in front of Blue Room doors
  const spChain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8)), pal.iron);
  spChain.position.set(0, 9.15, spZ + 6.45);
  root.add(spChain);
  const spLantern = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.2, 0.62, 6)), pal.lanternGlow);
  spLantern.position.set(0, 8.2, spZ + 6.45);
  root.add(spLantern);
  const spLanternCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 0.28, 6)), pal.gold);
  spLanternCap.position.set(0, 8.62, spZ + 6.45);
  root.add(spLanternCap);

  // Grand Sweeping Double-Curved Stone Ceremonial Stairways (18 real stepped treads + railings + globe lamps!)
  const stairSteps = 18;
  const stairOuterR = spRadius + 3.2;
  const stairInnerR = spRadius + 0.45;
  const stairMidR = (stairOuterR + stairInnerR) * 0.5;
  const stairW = stairOuterR - stairInnerR;

  for (const side of [-1, 1] as const) {
    const railPtsOuter: THREE.Vector3[] = [];
    for (let s = 0; s < stairSteps; s++) {
      const t = s / (stairSteps - 1);
      // Curve smoothly around East/West flank of portico from side down toward South front
      const ang = side * THREE.MathUtils.lerp(Math.PI * 0.48, Math.PI * 0.17, t);
      const treadTopY = THREE.MathUtils.lerp(groundH, 0.22, t);
      const sx = Math.sin(ang) * stairMidR;
      const sz = spZ + Math.cos(ang) * stairMidR;

      const stepBlock = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(stairW, treadTopY, 0.62)),
        pal.granite
      );
      stepBlock.position.set(sx, treadTopY * 0.5, sz);
      stepBlock.rotation.y = ang + Math.PI / 2;
      root.add(stepBlock);

      // Outer curved stone cheek wall segment
      const wallX = Math.sin(ang) * (stairOuterR + 0.14);
      const wallZ = spZ + Math.cos(ang) * (stairOuterR + 0.14);
      const cheek = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.34, treadTopY + 0.72, 0.64)),
        pal.trim
      );
      cheek.position.set(wallX, (treadTopY + 0.72) * 0.5, wallZ);
      cheek.rotation.y = ang + Math.PI / 2;
      root.add(cheek);

      railPtsOuter.push(new THREE.Vector3(wallX, treadTopY + 0.88, wallZ));
    }

    // Continuous dark wrought-iron stairway handrail + bottom newel stone pier & glowing globe lantern!
    const railGeo = trackGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsOuter), 20, 0.045, 8, false)
    );
    root.add(new THREE.Mesh(railGeo, pal.iron));

    const endAng = side * Math.PI * 0.16;
    const newelX = Math.sin(endAng) * (stairOuterR + 0.18);
    const newelZ = spZ + Math.cos(endAng) * (stairOuterR + 0.18);
    const newel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 1.25, 0.74)), pal.trim);
    newel.position.set(newelX, 0.625, newelZ);
    root.add(newel);

    const stairLamp = buildPorticoLamp(1.55, pal, trackGeo);
    stairLamp.position.set(newelX, 1.25, newelZ);
    root.add(stairLamp);
  }

  // ===========================================================================
  // 3. ICONIC GRAND NORTH PORTICO & PORTE-COCHÈRE (-Z PENNSYLVANIA AVE FACADE)
  // ===========================================================================
  const npZ = -resD * 0.5; // -12.0
  const npDepth = 10.2; // projects to z = -22.2
  const npWidth = 18.4;

  // Broad Elevated North Entrance Granite Landing + Ceremonial Steps (inside carriage drive!)
  const npLanding = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.4, 1.35, 3.8)),
    pal.granite
  );
  npLanding.position.set(0, 0.675, npZ - 1.9);
  root.add(npLanding);

  for (let st = 0; st < 5; st++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.6 + st * 0.35, 0.24, 0.52)),
      pal.granite
    );
    step.position.set(0, 1.2 - st * 0.24, npZ - 3.9 - st * 0.44);
    root.add(step);
  }

  // Grand North Entrance Mahogany & Glazed Double Doors + Semicircular Georgian Fanlight Transom!
  const northEntry = new THREE.Group();
  northEntry.position.set(0, 4.15, npZ - 0.12);
  northEntry.rotation.y = Math.PI;
  root.add(northEntry);

  const doorSurround = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 5.8, 0.46)), pal.trim);
  northEntry.add(doorSurround);

  const doorRecess = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 4.3, 0.28)), pal.mahogany);
  doorRecess.position.set(0, -0.45, 0.16);
  northEntry.add(doorRecess);

  for (const dx of [-0.76, 0.76]) {
    const doorGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.12, 2.75)), pal.windowGlow);
    doorGlass.position.set(dx, -0.15, 0.32);
    northEntry.add(doorGlass);
  }

  const fanlight = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(1.68, 18, 0, Math.PI)),
    pal.windowGlow
  );
  fanlight.position.set(0, 1.72, 0.26);
  northEntry.add(fanlight);

  // Flanking North Entrance State-Floor & Second-Floor Windows inside the North Portico
  for (const nx of [-5.8, 5.8]) {
    const nState = buildGeorgianWindow(1.75, 3.45, 'segmental', pal, trackGeo);
    nState.position.set(nx, 7.05, npZ);
    nState.rotation.y = Math.PI;
    root.add(nState);

    const nUpper = buildGeorgianWindow(1.65, 2.75, 'flat', pal, trackGeo);
    nUpper.position.set(nx, 12.75, npZ);
    nUpper.rotation.y = Math.PI;
    root.add(nUpper);
  }
  // Center Second Floor window directly above the North Entrance doors
  const nCenterUp = buildGeorgianWindow(2.05, 2.95, 'triangular', pal, trackGeo);
  nCenterUp.position.set(0, 12.85, npZ);
  nCenterUp.rotation.y = Math.PI;
  root.add(nCenterUp);

  // Eight Monumental Giant-Order Fluted Ionic Columns (4 across front + 2 returning per side)
  const npColCoords: Array<[number, number]> = [
    [-8.2, npZ - npDepth + 0.75],
    [-2.75, npZ - npDepth + 0.75],
    [2.75, npZ - npDepth + 0.75],
    [8.2, npZ - npDepth + 0.75],
    [-8.2, npZ - 6.4],
    [-8.2, npZ - 3.2],
    [8.2, npZ - 6.4],
    [8.2, npZ - 3.2],
  ];
  for (const [cx, cz] of npColCoords) {
    const col = buildIonicColumn(15.55, 0.54, pal, trackGeo, true);
    col.position.set(cx, 0, cz);
    root.add(col);
  }

  // North Portico Coffered Entablature & Projecting Cornice
  const npEntab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(npWidth + 0.4, 1.35, npDepth + 0.4)),
    pal.trim
  );
  npEntab.position.set(0, 16.22, npZ - npDepth * 0.5);
  root.add(npEntab);

  const npCornice = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(npWidth + 1.5, 0.46, npDepth + 1.4)),
    pal.trim
  );
  npCornice.position.set(0, 16.72, npZ - npDepth * 0.5);
  root.add(npCornice);

  addDentilRun(-npWidth * 0.5, npZ - npDepth - 0.35, npWidth * 0.5, npZ - npDepth - 0.35, 16.44, dentils);

  // Signature Classical Triangular North Portico Pediment with Tympanum & Presidential Seal Relief!
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-npWidth * 0.5 - 0.45, 0);
  pedShape.lineTo(npWidth * 0.5 + 0.45, 0);
  pedShape.lineTo(0, 3.35);
  pedShape.closePath();

  const pedGeo = trackGeo(
    new THREE.ExtrudeGeometry(pedShape, {
      depth: npDepth + 0.25,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2,
    })
  );
  const npPediment = new THREE.Mesh(pedGeo, pal.stone);
  npPediment.position.set(0, 16.92, npZ - npDepth - 0.25);
  root.add(npPediment);

  // Crisp raking pediment cornice beams + recessed triangular tympanum panel + golden Seal medallion
  const rakeLen = Math.hypot(npWidth * 0.5 + 0.85, 3.55);
  const rakeAngle = Math.atan2(3.55, npWidth * 0.5 + 0.85);
  for (const side of [-1, 1] as const) {
    const rakeBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(rakeLen, 0.42, 0.85)),
      pal.trim
    );
    rakeBeam.position.set(side * (npWidth * 0.25 + 0.2), 18.72, npZ - npDepth - 0.28);
    rakeBeam.rotation.z = side * -rakeAngle;
    root.add(rakeBeam);
  }

  const npSeal = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.12, 24)), pal.sealDecal);
  npSeal.position.set(0, 18.25, npZ - npDepth - 0.42);
  npSeal.rotation.y = Math.PI;
  root.add(npSeal);

  // Famous Suspended North Portico Brass & Glass Lantern + Flanking Entrance Lamps
  const npChain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 4.2, 8)), pal.iron);
  npChain.position.set(0, 13.45, npZ - 6.6);
  root.add(npChain);
  const npLantern = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.26, 0.82, 6)), pal.lanternGlow);
  npLantern.position.set(0, 11.15, npZ - 6.6);
  root.add(npLantern);

  for (const lx of [-5.2, 5.2]) {
    const nl = buildPorticoLamp(2.85, pal, trackGeo);
    nl.position.set(lx, 1.35, npZ - 3.5);
    root.add(nl);
  }

  // Sweeping North Portico Curved Carriage Forecourt & Manicured North Lawn Oval
  const northDrive = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(11.5, 19.5, 44, 1, Math.PI, Math.PI)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.asphaltAlbedo,
        bumpMap: textures.asphaltBump,
        bumpScale: 0.02,
        roughness: 0.86,
        metalness: 0.04,
      })
    )
  );
  northDrive.rotation.x = -Math.PI / 2;
  northDrive.position.set(0, 0.035, npZ - 14.5);
  root.add(northDrive);

  const northDriveDeck = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(39.0, 10.5)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.asphaltAlbedo,
        roughness: 0.86,
        metalness: 0.04,
      })
    )
  );
  northDriveDeck.rotation.x = -Math.PI / 2;
  northDriveDeck.position.set(0, 0.032, npZ - 8.8);
  root.add(northDriveDeck);

  // ===========================================================================
  // 4. WEST TERRACE COLONNADE, WEST WING, ICONIC OVAL OFFICE & ROSE GARDEN (-X)
  // ===========================================================================
  const westColLen = 20.6;
  const westColX = -resW * 0.5 - westColLen * 0.5; // -34.3
  const colZ = 6.2;

  // West Colonnade enclosed inner gallery + open South loggia roof + balustrade terrace
  const westGallery = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(westColLen, 4.4, 4.2)),
    pal.stone
  );
  westGallery.position.set(westColX, 2.2, colZ - 1.2);
  root.add(westGallery);

  const westColRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(westColLen + 0.5, 0.52, 7.6)),
    pal.trim
  );
  westColRoof.position.set(westColX, 4.55, colZ + 0.35);
  root.add(westColRoof);

  // 11 Classical Doric/Tuscan Colonnade Columns along the famous West Colonnade Walk!
  const colShaftGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 3.85, 14));
  const colBaseGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.28, 0.62));
  for (let i = 0; i < 11; i++) {
    const cx = -resW * 0.5 - 1.0 - i * 1.88;
    const shaft = new THREE.Mesh(colShaftGeo, pal.trim);
    shaft.position.set(cx, 2.2, colZ + 3.65);
    root.add(shaft);

    const cBase = new THREE.Mesh(colBaseGeo, pal.trim);
    cBase.position.set(cx, 0.14, colZ + 3.65);
    root.add(cBase);

    const cCap = new THREE.Mesh(colBaseGeo, pal.trim);
    cCap.position.set(cx, 4.18, colZ + 3.65);
    root.add(cCap);

    if (i < 10) {
      const door = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 2.95)), pal.windowGlow);
      door.position.set(cx - 0.94, 2.05, colZ + 0.94);
      root.add(door);
    }
  }
  addBalustradeRun(-resW * 0.5 - 0.4, colZ + 3.9, -resW * 0.5 - westColLen + 0.4, colZ + 3.9, 4.8, 1.1, pal, trackGeo, balusters);

  // THE WEST WING (24m x 22m, 2-Story Neoclassical Executive Office Wing)
  const wwW = 24.0;
  const wwD = 22.0;
  const wwH = 8.4;
  const wwX = -resW * 0.5 - westColLen - wwW * 0.5; // -56.6
  const wwZ = 0.8;

  const wwBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wwW, wwH, wwD)), pal.stone);
  wwBlock.position.set(wwX, wwH * 0.5, wwZ);
  root.add(wwBlock);

  const wwCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wwW + 1.1, 0.42, wwD + 1.1)), pal.trim);
  wwCornice.position.set(wwX, wwH + 0.15, wwZ);
  root.add(wwCornice);

  const wwRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wwW - 1.2, 0.45, wwD - 1.2)), pal.slateRoof);
  wwRoof.position.set(wwX, wwH + 0.4, wwZ);
  root.add(wwRoof);

  // West Wing Rooftop Balustrade on all 4 sides
  addBalustradeRun(wwX - wwW * 0.5 + 0.25, wwZ + wwD * 0.5 - 0.25, wwX + wwW * 0.5 - 0.25, wwZ + wwD * 0.5 - 0.25, wwH + 0.36, 1.15, pal, trackGeo, balusters);
  addBalustradeRun(wwX - wwW * 0.5 + 0.25, wwZ - wwD * 0.5 + 0.25, wwX + wwW * 0.5 - 0.25, wwZ - wwD * 0.5 + 0.25, wwH + 0.36, 1.15, pal, trackGeo, balusters);
  addBalustradeRun(wwX - wwW * 0.5 + 0.25, wwZ - wwD * 0.5 + 0.25, wwX - wwW * 0.5 + 0.25, wwZ + wwD * 0.5 - 0.25, wwH + 0.36, 1.15, pal, trackGeo, balusters);
  addBalustradeRun(wwX + wwW * 0.5 - 0.25, wwZ - wwD * 0.5 + 0.25, wwX + wwW * 0.5 - 0.25, wwZ + wwD * 0.5 - 0.25, wwH + 0.36, 1.15, pal, trackGeo, balusters);

  // Crisp 2-Story Georgian Windows across all 4 facades of the West Wing
  for (const wSideZ of [-1, 1] as const) {
    for (let wi = 0; wi < 6; wi++) {
      const wx = wwX - 9.0 + wi * 3.6;
      // Skip Southeast South-facing corner where the curved Oval Office projects!
      if (wSideZ > 0 && wx > wwX + 4.5) continue;
      for (const wy of [2.5, 6.2]) {
        const w = buildGeorgianWindow(1.42, 2.25, wy > 4 ? 'flat' : 'plain', pal, trackGeo);
        w.position.set(wx, wy, wwZ + wSideZ * (wwD * 0.5));
        w.rotation.y = wSideZ > 0 ? 0 : Math.PI;
        root.add(w);
      }
    }
  }
  for (let wi = 0; wi < 5; wi++) {
    const wz = wwZ - 7.6 + wi * 3.8;
    for (const wy of [2.5, 6.2]) {
      const w = buildGeorgianWindow(1.42, 2.25, wy > 4 ? 'flat' : 'plain', pal, trackGeo);
      w.position.set(wwX - wwW * 0.5, wy, wz);
      w.rotation.y = -Math.PI / 2;
      root.add(w);
    }
  }

  // West Wing North Lobby Entrance Portico + Classic Navy Ceremonial Canopy Awning
  const wwPorticoZ = wwZ - wwD * 0.5 - 1.9;
  const wwPorticoRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.45, 3.8)), pal.trim);
  wwPorticoRoof.position.set(wwX, 4.45, wwPorticoZ);
  root.add(wwPorticoRoof);
  for (const px of [-3.0, -1.0, 1.0, 3.0]) {
    const pCol = new THREE.Mesh(colShaftGeo, pal.trim);
    pCol.position.set(wwX + px, 2.15, wwPorticoZ - 1.55);
    root.add(pCol);
  }
  const wwAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.32, 3.4)), pal.awningNavy);
  wwAwning.position.set(wwX, 3.45, wwPorticoZ - 2.6);
  root.add(wwAwning);

  // ===========================================================================
  // 4B. THE ICONIC OVAL OFFICE (Curved Southeast Bay Projecting onto Rose Garden!)
  // ===========================================================================
  const ovalX = wwX + wwW * 0.5 - 3.6; // -48.2 (right at SE corner of West Wing)
  const ovalZ = wwZ + wwD * 0.5 - 0.6; // +11.2
  const ovalR = 4.65;
  const ovalH = 6.2;

  const ovalBay = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(ovalR, ovalR, ovalH, 28, 1, false, -Math.PI * 0.5, Math.PI)),
    pal.stone
  );
  ovalBay.position.set(ovalX, ovalH * 0.5, ovalZ);
  root.add(ovalBay);

  const ovalCornice = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(ovalR + 0.48, ovalR + 0.25, 0.4, 28, 1, false, -Math.PI * 0.5, Math.PI)),
    pal.trim
  );
  ovalCornice.position.set(ovalX, ovalH + 0.14, ovalZ);
  root.add(ovalCornice);

  addCurvedBalustradeArc(
    root,
    ovalX,
    ovalZ,
    ovalR + 0.1,
    ovalH + 0.32,
    1.05,
    -Math.PI * 0.48,
    Math.PI * 0.48,
    pal,
    trackGeo,
    balusters,
    20
  );

  // Iconic 3 Tall Floor-to-Ceiling Arched Oval Office French Windows with Fanlight Transoms!
  for (let oi = -1; oi <= 1; oi++) {
    const a = oi * 0.54;
    const ox = ovalX + Math.sin(a) * (ovalR + 0.04);
    const oz = ovalZ + Math.cos(a) * (ovalR + 0.04);

    const oWin = buildGeorgianWindow(1.76, 3.65, 'segmental', pal, trackGeo);
    oWin.position.set(ox, 2.7, oz);
    oWin.rotation.y = a;
    root.add(oWin);
  }
  // Engaged curved stone pilasters framing the Oval Office bay
  for (const pa of [-0.88, -0.27, 0.27, 0.88]) {
    const pil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, ovalH - 0.2, 0.32)), pal.trim);
    pil.position.set(ovalX + Math.sin(pa) * (ovalR + 0.08), ovalH * 0.5, ovalZ + Math.cos(pa) * (ovalR + 0.08));
    pil.rotation.y = pa;
    root.add(pil);
  }

  // ===========================================================================
  // 4C. THE ROSE GARDEN (Ceremonial Lawn, Flagged Walks, Boxwoods & Blooming Roses!)
  // ===========================================================================
  const rgX = -34.2;
  const rgZ = 16.4;
  const rgW = 16.2;
  const rgD = 11.4;

  // Stone flagged perimeter terrace & walkways
  const rgWalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rgW + 2.4, 0.05, rgD + 2.2)), pal.granite);
  rgWalk.position.set(rgX, 0.025, rgZ);
  root.add(rgWalk);

  // Lush manicured central Rose Garden rectangular ceremonial lawn
  const rgLawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rgW - 1.2, 0.06, rgD - 2.2)), pal.gardenTurf);
  rgLawn.position.set(rgX, 0.045, rgZ);
  root.add(rgLawn);

  // Clipped low boxwood parterre hedges + colorful blooming rose beds flanking North & South edges!
  const rosePalette = [0xc81d32, 0xf27894, 0xf8f4ec, 0xe8b84b];
  for (const zSide of [-1, 1]) {
    const hz = rgZ + zSide * (rgD * 0.5 - 0.55);
    const hedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rgW - 0.6, 0.62, 0.95)), pal.hedge);
    hedge.position.set(rgX, 0.33, hz);
    root.add(hedge);

    // Instanced blooming rose clusters dotted along the parterre beds
    for (let ri = 0; ri < 14; ri++) {
      const rx = rgX - rgW * 0.44 + ri * ((rgW * 0.88) / 13);
      const colHex = rosePalette[(ri + (zSide > 0 ? 1 : 0)) % rosePalette.length];
      gardenBlooms.add(rx, 0.66, hz + (ri % 2 === 0 ? 0.16 : -0.16), ri * 0.7, 1, 0.85, 1, colHex);
    }
  }

  // Presidential Rose Garden limestone press-briefing podium terrace steps outside Oval Office!
  const rgTerrace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.32, 5.2)), pal.granite);
  rgTerrace.position.set(rgX - rgW * 0.5 - 0.4, 0.16, rgZ);
  root.add(rgTerrace);

  // ===========================================================================
  // 5. EAST TERRACE COLONNADE, EAST WING & JACQUELINE KENNEDY GARDEN (+X)
  // ===========================================================================
  const eastColLen = 19.2;
  const eastColX = resW * 0.5 + eastColLen * 0.5; // +33.6

  const eastGallery = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(eastColLen, 4.4, 4.2)),
    pal.stone
  );
  eastGallery.position.set(eastColX, 2.2, colZ - 1.2);
  root.add(eastGallery);

  const eastColRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(eastColLen + 0.5, 0.52, 7.6)),
    pal.trim
  );
  eastColRoof.position.set(eastColX, 4.55, colZ + 0.35);
  root.add(eastColRoof);

  for (let i = 0; i < 10; i++) {
    const cx = resW * 0.5 + 1.0 + i * 1.9;
    const shaft = new THREE.Mesh(colShaftGeo, pal.trim);
    shaft.position.set(cx, 2.2, colZ + 3.65);
    root.add(shaft);

    const cBase = new THREE.Mesh(colBaseGeo, pal.trim);
    cBase.position.set(cx, 0.14, colZ + 3.65);
    root.add(cBase);

    const cCap = new THREE.Mesh(colBaseGeo, pal.trim);
    cCap.position.set(cx, 4.18, colZ + 3.65);
    root.add(cCap);

    if (i < 9) {
      const door = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 2.95)), pal.windowGlow);
      door.position.set(cx + 0.95, 2.05, colZ + 0.94);
      root.add(door);
    }
  }
  addBalustradeRun(resW * 0.5 + 0.4, colZ + 3.9, resW * 0.5 + eastColLen - 0.4, colZ + 3.9, 4.8, 1.1, pal, trackGeo, balusters);

  // THE EAST WING (22m x 20m, 2-Story Neoclassical Visitors & First Lady's Wing)
  const ewW = 22.0;
  const ewD = 20.0;
  const ewH = 8.4;
  const ewX = resW * 0.5 + eastColLen + ewW * 0.5; // +54.2
  const ewZ = 1.2;

  const ewBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ewW, ewH, ewD)), pal.stone);
  ewBlock.position.set(ewX, ewH * 0.5, ewZ);
  root.add(ewBlock);

  const ewCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ewW + 1.1, 0.42, ewD + 1.1)), pal.trim);
  ewCornice.position.set(ewX, ewH + 0.15, ewZ);
  root.add(ewCornice);

  const ewRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ewW - 1.2, 0.45, ewD - 1.2)), pal.slateRoof);
  ewRoof.position.set(ewX, ewH + 0.4, ewZ);
  root.add(ewRoof);

  addBalustradeRun(ewX - ewW * 0.5 + 0.25, ewZ + ewD * 0.5 - 0.25, ewX + ewW * 0.5 - 0.25, ewZ + ewD * 0.5 - 0.25, ewH + 0.36, 1.15, pal, trackGeo, balusters);
  addBalustradeRun(ewX - ewW * 0.5 + 0.25, ewZ - ewD * 0.5 + 0.25, ewX + ewW * 0.5 - 0.25, ewZ - ewD * 0.5 + 0.25, ewH + 0.36, 1.15, pal, trackGeo, balusters);
  addBalustradeRun(ewX - ewW * 0.5 + 0.25, ewZ - ewD * 0.5 + 0.25, ewX - ewW * 0.5 + 0.25, ewZ + ewD * 0.5 - 0.25, ewH + 0.36, 1.15, pal, trackGeo, balusters);
  addBalustradeRun(ewX + ewW * 0.5 - 0.25, ewZ - ewD * 0.5 + 0.25, ewX + ewW * 0.5 - 0.25, ewZ + ewD * 0.5 - 0.25, ewH + 0.36, 1.15, pal, trackGeo, balusters);

  for (const eSideZ of [-1, 1] as const) {
    for (let ei = 0; ei < 5; ei++) {
      const ex = ewX - 7.6 + ei * 3.8;
      for (const ey of [2.5, 6.2]) {
        const w = buildGeorgianWindow(1.42, 2.25, ey > 4 ? 'flat' : 'plain', pal, trackGeo);
        w.position.set(ex, ey, ewZ + eSideZ * (ewD * 0.5));
        w.rotation.y = eSideZ > 0 ? 0 : Math.PI;
        root.add(w);
      }
    }
  }
  for (let ei = 0; ei < 5; ei++) {
    const ez = ewZ - 7.2 + ei * 3.6;
    for (const ey of [2.5, 6.2]) {
      const w = buildGeorgianWindow(1.42, 2.25, ey > 4 ? 'flat' : 'plain', pal, trackGeo);
      w.position.set(ewX + ewW * 0.5, ey, ez);
      w.rotation.y = Math.PI / 2;
      root.add(w);
    }
  }

  // East Wing Formal Visitors Entrance Porte-Cochère (+X side)
  const ewPorticoX = ewX + ewW * 0.5 + 2.2;
  const ewPorticoRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.45, 7.6)), pal.trim);
  ewPorticoRoof.position.set(ewPorticoX, 4.45, ewZ);
  root.add(ewPorticoRoof);
  for (const pz of [-3.0, -1.0, 1.0, 3.0]) {
    const pCol = new THREE.Mesh(colShaftGeo, pal.trim);
    pCol.position.set(ewPorticoX + 1.8, 2.15, ewZ + pz);
    root.add(pCol);
  }

  // THE JACQUELINE KENNEDY GARDEN (Symmetrical Ornamental Garden + Classical Pergola Colonnade)
  const jkX = 33.6;
  const jkZ = 16.4;
  const jkW = 15.6;
  const jkD = 11.4;

  const jkWalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(jkW + 2.2, 0.05, jkD + 2.2)), pal.granite);
  jkWalk.position.set(jkX, 0.025, jkZ);
  root.add(jkWalk);

  const jkLawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(jkW - 1.4, 0.06, jkD - 2.2)), pal.gardenTurf);
  jkLawn.position.set(jkX, 0.045, jkZ);
  root.add(jkLawn);

  // Classical White Limestone Garden Pergola along the Eastern border of the Jacqueline Kennedy Garden
  const pergX = jkX + jkW * 0.5 + 0.4;
  const pergBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.28, jkD + 0.4)), pal.trim);
  pergBeam.position.set(pergX, 3.45, jkZ);
  root.add(pergBeam);
  for (let pi = 0; pi < 5; pi++) {
    const pz = jkZ - jkD * 0.45 + pi * ((jkD * 0.9) / 4);
    const pCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 3.3, 10)), pal.trim);
    pCol.position.set(pergX, 1.65, pz);
    root.add(pCol);
  }

  for (const zSide of [-1, 1]) {
    const hz = jkZ + zSide * (jkD * 0.5 - 0.55);
    const hedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(jkW - 0.8, 0.62, 0.95)), pal.hedge);
    hedge.position.set(jkX, 0.33, hz);
    root.add(hedge);

    for (let ri = 0; ri < 12; ri++) {
      const rx = jkX - jkW * 0.42 + ri * ((jkW * 0.84) / 11);
      const colHex = rosePalette[(ri + 2) % rosePalette.length];
      gardenBlooms.add(rx, 0.66, hz, ri * 0.6, 1, 0.85, 1, colHex);
    }
  }

  // ===========================================================================
  // 6. ICONIC SOUTH LAWN CIRCULAR FOUNTAIN & CEREMONIAL SOUTH DRIVE
  // ===========================================================================
  const fZ = 29.8; // world z = -56 + 29.8 = -26.2 (clear, stately centerpiece between South Portico & Marine One!)
  const fR = 4.6;

  // Sweeping granite ceremonial South Drive apron framing the South Portico & Fountain
  const southApron = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(10.8, 42)),
    pal.granite
  );
  southApron.rotation.x = -Math.PI / 2;
  southApron.position.set(0, 0.032, fZ - 3.6);
  root.add(southApron);

  const fountain = new THREE.Group();
  fountain.position.set(0, 0.03, fZ);
  root.add(fountain);

  // Carved circular limestone fountain basin wall + molded coping rim
  const basinWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(fR, fR + 0.18, 0.62, 36, 1, true)),
    pal.trim
  );
  basinWall.position.y = 0.31;
  fountain.add(basinWall);

  const basinRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(fR, 0.18, 10, 36)),
    pal.trim
  );
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 0.62;
  fountain.add(basinRim);

  // Deep azure shimmering reflective water surface
  const waterDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(fR - 0.12, 36)),
    pal.waterMat
  );
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 0.48;
  fountain.add(waterDisc);

  // Sculpted 2-tier classical limestone central pedestal bowl
  const pedLathePts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.85, 0.0),
    new THREE.Vector2(0.75, 0.45),
    new THREE.Vector2(0.42, 0.95),
    new THREE.Vector2(1.45, 1.32),
    new THREE.Vector2(1.52, 1.48),
    new THREE.Vector2(0.35, 1.44),
    new THREE.Vector2(0.28, 2.08),
    new THREE.Vector2(0.88, 2.34),
    new THREE.Vector2(0.92, 2.46),
    new THREE.Vector2(0.2, 2.44),
    new THREE.Vector2(0.14, 2.75),
    new THREE.Vector2(0.01, 2.8),
  ];
  const fountainPed = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pedLathePts, 24)), pal.trim);
  fountain.add(fountainPed);

  // Sparkling crystalline central water jet plume & radial arching spray mist
  const centerPlume = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.1, 0.24, 1.75, 12)),
    pal.sprayMat
  );
  centerPlume.position.y = 3.55;
  fountain.add(centerPlume);

  const mistCrown = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 12, 10)), pal.sprayMat);
  mistCrown.scale.set(1.2, 0.75, 1.2);
  mistCrown.position.y = 4.42;
  fountain.add(mistCrown);

  for (let ji = 0; ji < 8; ji++) {
    const a = (ji / 8) * Math.PI * 2;
    const jetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.22, 2.55, Math.sin(a) * 0.22),
      new THREE.Vector3(Math.cos(a) * 1.45, 3.1, Math.sin(a) * 1.45),
      new THREE.Vector3(Math.cos(a) * 2.55, 0.5, Math.sin(a) * 2.55),
    ]);
    const jetMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(jetCurve, 12, 0.045, 6, false)),
      pal.sprayMat
    );
    fountain.add(jetMesh);
  }

  // ===========================================================================
  // 7. FLUSH ALL INSTANCED ARCHITECTURAL ORNAMENTS (BALUSTERS, DENTILS, BLOOMS)
  // ===========================================================================
  const balusterPts: THREE.Vector2[] = [
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.085, 0.14),
    new THREE.Vector2(0.052, 0.26),
    new THREE.Vector2(0.095, 0.44),
    new THREE.Vector2(0.072, 0.68),
    new THREE.Vector2(0.046, 0.84),
    new THREE.Vector2(0.085, 0.92),
    new THREE.Vector2(0.085, 1.0),
  ];
  const balusterGeo = trackGeo(new THREE.LatheGeometry(balusterPts, 10));
  const balInst = balusters.build(balusterGeo, pal.trim);
  if (balInst) root.add(balInst);

  const dentilGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.26, 0.26));
  const dentInst = dentils.build(dentilGeo, pal.trim);
  if (dentInst) root.add(dentInst);

  const bloomGeo = trackGeo(new THREE.DodecahedronGeometry(0.22, 0));
  const bloomMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.0,
    })
  );
  const bloomInst = gardenBlooms.build(bloomGeo, bloomMat);
  if (bloomInst) root.add(bloomInst);

  // Enable clean architectural shadow casting & receiving across all White House masonry & columns
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && !(child instanceof THREE.InstancedMesh)) {
      const m = child as THREE.Mesh;
      const isTransparent = m.material === pal.sprayMat || m.material === pal.waterMat;
      m.castShadow = !isTransparent;
      m.receiveShadow = !isTransparent;
    }
  });

  return { group: root, flagMesh };
}
