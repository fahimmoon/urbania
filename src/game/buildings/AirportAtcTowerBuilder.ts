import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';

export interface AtcTowerInstance {
  group: THREE.Group;
  setEveningMode(isEve: boolean): void;
  update(dt: number, elapsed: number): void;
}

// ---------------------------------------------------------------------------
// Module-Level Cached Procedural PBR Textures (256×256, zero leak)
// ---------------------------------------------------------------------------
let cachedConcColor: THREE.CanvasTexture | null = null;
let cachedConcBump: THREE.CanvasTexture | null = null;
let cachedLouverColor: THREE.CanvasTexture | null = null;
let cachedLouverBump: THREE.CanvasTexture | null = null;
let cachedRadarScreenTex: THREE.CanvasTexture | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function getAtcConcreteTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedConcColor && cachedConcBump) return [cachedConcColor, cachedConcBump];
  const [cc, cctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);

  cctx.fillStyle = '#d8dee4';
  cctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 256, 256);

  // Subtle architectural precast panel shade variation
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const shade = ((row + col) % 2 === 0 ? 4 : -5) + (row === 1 ? -3 : 0);
      cctx.fillStyle = `rgb(${216 + shade},${222 + shade},${228 + shade})`;
      cctx.fillRect(col * 128 + 2, row * 64 + 2, 124, 60);
    }
  }

  // Fine mineral concrete grain
  for (let i = 0; i < 2200; i++) {
    const px = (i * 97) % 256;
    const py = (i * 53) % 256;
    cctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(60,72,84,0.05)';
    cctx.fillRect(px, py, 2, 2);
    bctx.fillStyle = i % 2 === 0 ? '#969696' : '#787878';
    bctx.fillRect(px, py, 2, 2);
  }

  // Recessed precast panel seams & formwork tie dots
  cctx.strokeStyle = 'rgba(72,82,94,0.34)';
  cctx.lineWidth = 2;
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 3;
  for (let y = 0; y <= 256; y += 64) {
    cctx.beginPath(); cctx.moveTo(0, y); cctx.lineTo(256, y); cctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(256, y); bctx.stroke();
  }
  for (let x = 0; x <= 256; x += 128) {
    cctx.beginPath(); cctx.moveTo(x, 0); cctx.lineTo(x, 256); cctx.stroke();
    bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x, 256); bctx.stroke();
  }
  cctx.fillStyle = 'rgba(68,78,88,0.42)';
  bctx.fillStyle = '#242424';
  for (let r = 0; r < 4; r++) {
    for (const tx of [20, 108, 148, 236]) {
      cctx.fillRect(tx, r * 64 + 30, 3, 3);
      bctx.fillRect(tx, r * 64 + 30, 3, 3);
    }
  }

  cachedConcColor = new THREE.CanvasTexture(cc);
  cachedConcColor.colorSpace = THREE.SRGBColorSpace;
  cachedConcColor.wrapS = THREE.RepeatWrapping;
  cachedConcColor.wrapT = THREE.RepeatWrapping;
  cachedConcColor.anisotropy = 4;

  cachedConcBump = new THREE.CanvasTexture(bc);
  cachedConcBump.wrapS = THREE.RepeatWrapping;
  cachedConcBump.wrapT = THREE.RepeatWrapping;
  cachedConcBump.anisotropy = 4;
  return [cachedConcColor, cachedConcBump];
}

function getAtcLouverTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedLouverColor && cachedLouverBump) return [cachedLouverColor, cachedLouverBump];
  const [cc, cctx] = makeCanvas(128, 128);
  const [bc, bctx] = makeCanvas(128, 128);
  cctx.fillStyle = '#334155';
  cctx.fillRect(0, 0, 128, 128);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 8) {
    cctx.fillStyle = '#475569';
    cctx.fillRect(0, y, 128, 4);
    cctx.fillStyle = '#1e293b';
    cctx.fillRect(0, y + 4, 128, 4);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, y, 128, 3);
    bctx.fillStyle = '#202020';
    bctx.fillRect(0, y + 4, 128, 4);
  }
  cctx.strokeStyle = '#64748b';
  cctx.lineWidth = 4;
  cctx.strokeRect(2, 2, 124, 124);

  cachedLouverColor = new THREE.CanvasTexture(cc);
  cachedLouverColor.colorSpace = THREE.SRGBColorSpace;
  cachedLouverColor.wrapS = THREE.RepeatWrapping;
  cachedLouverColor.wrapT = THREE.RepeatWrapping;
  cachedLouverColor.anisotropy = 4;

  cachedLouverBump = new THREE.CanvasTexture(bc);
  cachedLouverBump.wrapS = THREE.RepeatWrapping;
  cachedLouverBump.wrapT = THREE.RepeatWrapping;
  return [cachedLouverColor, cachedLouverBump];
}

function getAtcRadarScreenTexture(): THREE.CanvasTexture {
  if (cachedRadarScreenTex) return cachedRadarScreenTex;
  const [c, ctx] = makeCanvas(128, 64);
  ctx.fillStyle = '#061522';
  ctx.fillRect(0, 0, 128, 64);

  // Left circular radar scope with range rings & blips
  ctx.strokeStyle = 'rgba(56,189,248,0.45)';
  ctx.lineWidth = 1;
  for (const r of [10, 18, 26]) {
    ctx.beginPath();
    ctx.arc(34, 32, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(24, 22, 4, 4);
  ctx.fillRect(42, 18, 4, 4);
  ctx.fillRect(36, 40, 4, 4);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(19, 36, 4, 4);
  ctx.fillRect(49, 31, 4, 4);

  // Right electronic flight-strip columns
  for (let row = 0; row < 5; row++) {
    ctx.fillStyle = row % 2 === 0 ? '#12334d' : '#0f2840';
    ctx.fillRect(68, 8 + row * 10, 52, 7);
    ctx.fillStyle = row === 1 ? '#facc15' : '#93c5fd';
    ctx.fillRect(72, 10 + row * 10, 20 + (row % 3) * 8, 3);
  }

  cachedRadarScreenTex = new THREE.CanvasTexture(c);
  cachedRadarScreenTex.colorSpace = THREE.SRGBColorSpace;
  return cachedRadarScreenTex;
}

/** Builds a smooth lofted octagonal prism from radial/height profile stations (flat-shaded or smooth normals). */
function buildOctagonalLoft(
  profile: readonly { y: number; r: number; v: number }[],
  sides = 8,
  phaseAngle = Math.PI / 8,
  closeTop = false,
  closeBottom = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = sides + 1;

  for (let p = 0; p < profile.length; p++) {
    const st = profile[p]!;
    for (let s = 0; s <= sides; s++) {
      const a = phaseAngle + (s / sides) * Math.PI * 2;
      positions.push(Math.cos(a) * st.r, st.y, Math.sin(a) * st.r);
      uvs.push((s / sides) * 4, st.v);
    }
  }

  for (let p = 0; p < profile.length - 1; p++) {
    const r0 = p * stride;
    const r1 = (p + 1) * stride;
    for (let s = 0; s < sides; s++) {
      const a = r0 + s;
      const b = r0 + s + 1;
      const c = r1 + s;
      const d = r1 + s + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  if (closeBottom) {
    const st = profile[0]!;
    const centerIdx = positions.length / 3;
    positions.push(0, st.y, 0);
    uvs.push(0.5, 0.5);
    for (let s = 0; s < sides; s++) {
      indices.push(centerIdx, s, s + 1);
    }
  }
  if (closeTop) {
    const st = profile[profile.length - 1]!;
    const baseRow = (profile.length - 1) * stride;
    const centerIdx = positions.length / 3;
    positions.push(0, st.y, 0);
    uvs.push(0.5, 0.5);
    for (let s = 0; s < sides; s++) {
      indices.push(centerIdx, baseRow + s + 1, baseRow + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an ultra-realistic Air Traffic Control (ATC) Tower (`~23.6m` tall, centered at local `0,0,0`):
 * - Precast concrete Base Operations Building with glass portal, louvers, HVAC, bollards & security fence
 * - Tapered-and-flared octagonal concrete shaft with brushed-aluminum corner ribs & recessed glass elevator core
 * - Louvered sub-cab equipment collar, cantilevered observation catwalk & 360° perimeter handrails
 * - Outward-angled 15° anti-glare glass cab, dark anodized mullions, circular radar console ring & warm ceiling LED
 * - Beveled metallic roof cap, rotating white/orange ASR radar bar, VHF whip antennas, spinning anemometer & 4 pulsing red beacons
 */
export function createAirportAtcTower(): AtcTowerInstance {
  const group = new THREE.Group();
  group.name = 'AirportAtcTower';
  const staticGroup = new THREE.Group();

  const [concColor, concBump] = getAtcConcreteTextures();
  const [louverColor, louverBump] = getAtcLouverTextures();
  const radarScreenTex = getAtcRadarScreenTexture();

  // PBR Materials (ZERO `transmission` — locked 60 FPS!)
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee4,
    map: concColor,
    bumpMap: concBump,
    bumpScale: 0.024,
    roughness: 0.72,
    metalness: 0.04,
  });
  const concreteTrimMat = new THREE.MeshStandardMaterial({ color: 0xc5ccd4, roughness: 0.7, metalness: 0.05 });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xcfd6de,
    metalness: 0.85,
    roughness: 0.25,
    envMapIntensity: 1.3,
  });
  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x242b35,
    metalness: 0.65,
    roughness: 0.34,
  });
  const roofMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.6,
    roughness: 0.35,
  });
  const opsRoofMat = new THREE.MeshStandardMaterial({ color: 0x626b75, roughness: 0.78, metalness: 0.1 });
  const louverMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: louverColor,
    bumpMap: louverBump,
    bumpScale: 0.03,
    roughness: 0.48,
    metalness: 0.42,
  });
  const cabGlassMat = new THREE.MeshStandardMaterial({
    color: 0x132a46,
    roughness: 0.08,
    metalness: 0.22,
    transparent: true,
    opacity: 0.54,
    envMapIntensity: 1.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const elevatorGlassMat = new THREE.MeshStandardMaterial({
    color: 0x18344e,
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.68,
    envMapIntensity: 1.4,
  });
  const radarScreenMat = new THREE.MeshStandardMaterial({
    map: radarScreenTex,
    emissiveMap: radarScreenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.15,
    roughness: 0.28,
  });
  const warmCabLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e0,
    emissive: new THREE.Color(0xfff1d6),
    emissiveIntensity: 1.05,
    roughness: 0.3,
  });
  const beaconRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: new THREE.Color(0xff1e1e),
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48, metalness: 0.1 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.45, metalness: 0.08 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x7b8591, metalness: 0.65, roughness: 0.4 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.72, metalness: 0.08 });

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = false,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    staticGroup.add(m);
    return m;
  };

  // Helper to orient a cylinder/box strut from point A to B (build-time only)
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();
  const addStrut = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    radius: number,
    mat: THREE.Material,
    radialSegs = 6,
    cast = false,
  ) => {
    tmpDir.subVectors(b, a);
    const len = tmpDir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, radialSegs), mat);
    m.position.addVectors(a, b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(upVec, tmpDir.normalize());
    m.castShadow = cast;
    m.receiveShadow = true;
    staticGroup.add(m);
    return m;
  };

  // =========================================================================
  // 1. BASE OPERATIONS BUILDING & CONCRETE PLINTH (Y ∈ [0, 3.65m])
  // =========================================================================
  addBox(11.6, 0.24, 9.8, concreteTrimMat, 0, 0.12, 0, false);
  // Precast concrete single-story ops facility + recessed membrane roof + parapet cap
  addBox(8.6, 3.05, 7.0, concreteMat, 0, 1.76, -0.2, true);
  addBox(8.84, 0.24, 7.24, concreteTrimMat, 0, 3.38, -0.2, false);
  addBox(8.1, 0.12, 6.5, opsRoofMat, 0, 3.32, -0.2, false);

  // Front recessed tinted glass entrance portal + 3 framed doors + overhanging canopy
  addBox(3.2, 2.35, 0.18, darkAnodizedMat, 0, 1.42, 3.26, false);
  addBox(2.9, 2.08, 0.08, elevatorGlassMat, 0, 1.32, 3.33, false);
  for (const dx of [-0.52, 0.52]) {
    addBox(0.06, 2.1, 0.12, aluminumMat, dx, 1.32, 3.36, false);
  }
  addBox(3.65, 0.22, 1.15, concreteTrimMat, 0, 2.66, 3.65, true);
  addBox(3.72, 0.08, 1.2, darkAnodizedMat, 0, 2.77, 3.65, false);

  // Flanking front ribbon windows & side mechanical louver vents
  for (const sx of [-2.95, 2.95]) {
    addBox(2.15, 0.96, 0.12, darkAnodizedMat, sx, 1.62, 3.31, false);
    addBox(2.02, 0.82, 0.06, elevatorGlassMat, sx, 1.62, 3.36, false);
    for (const mx of [-0.5, 0.5]) {
      addBox(0.04, 0.88, 0.09, aluminumMat, sx + mx, 1.62, 3.38, false);
    }
  }
  for (const side of [-1, 1] as const) {
    for (const lz of [-1.8, 0.4, 2.1]) {
      addBox(0.12, 0.68, 1.15, louverMat, side * 4.32, 2.12, lz, false);
    }
    // Service crew steel door
    addBox(0.14, 2.0, 0.95, darkAnodizedMat, side * 4.32, 1.24, -0.7, false);
  }

  // Rooftop HVAC chiller units + exhaust vents
  for (const [hx, hz, hw, hd] of [[-2.9, 1.75, 1.45, 1.1], [2.75, -1.9, 1.25, 0.95]] as const) {
    addBox(hw, 0.82, hd, concreteTrimMat, hx, 3.79, hz, true);
    addBox(hw - 0.16, 0.08, hd - 0.16, darkAnodizedMat, hx, 4.22, hz, false);
    addBox(hw + 0.04, 0.48, 0.06, louverMat, hx, 3.76, hz + hd * 0.5, false);
  }
  for (const [vx, vz] of [[2.8, 1.85], [3.35, 1.5]] as const) {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.58, 10), aluminumMat);
    vent.position.set(vx, 3.67, vz);
    staticGroup.add(vent);
  }

  // 6 Stainless steel perimeter safety bollards along front walkway
  for (let i = 0; i < 6; i++) {
    const bx = -4.2 + i * 1.68;
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.88, 10), aluminumMat);
    bollard.position.set(bx, 0.68, 4.45);
    bollard.castShadow = true;
    staticGroup.add(bollard);
  }

  // Rear/side low perimeter security fence rails
  for (const side of [-1, 1] as const) {
    const fx = side * 5.35;
    for (const fz of [-4.4, -1.2, 2.0]) {
      addBox(0.07, 1.55, 0.07, fenceMat, fx, 1.0, fz, false);
    }
    addBox(0.04, 0.04, 6.4, fenceMat, fx, 1.72, -1.2, false);
    addBox(0.04, 0.04, 6.4, fenceMat, fx, 1.02, -1.2, false);
  }

  // =========================================================================
  // 2. SCULPTED CONCRETE SHAFT, BRUSHED-ALUMINUM RIBS & GLASS ELEVATOR CORE
  // =========================================================================
  const phaseAngle = Math.PI / 8;
  const shaftProfile = [
    { y: 3.3, r: 2.35, v: 0.0 },
    { y: 6.4, r: 2.0, v: 0.7 },
    { y: 9.8, r: 1.72, v: 1.45 },
    { y: 11.4, r: 1.62, v: 1.8 },
    { y: 13.0, r: 1.86, v: 2.2 },
    { y: 14.5, r: 2.32, v: 2.55 },
    { y: 15.65, r: 2.86, v: 2.85 },
  ];
  const shaftMesh = new THREE.Mesh(
    buildOctagonalLoft(shaftProfile, 8, phaseAngle, false, false),
    concreteMat,
  );
  shaftMesh.castShadow = true;
  shaftMesh.receiveShadow = true;
  staticGroup.add(shaftMesh);

  // 8 Brushed-aluminum vertical structural ribs tracking every octagonal corner
  const ribA = new THREE.Vector3();
  const ribB = new THREE.Vector3();
  for (let s = 0; s < 8; s++) {
    const a = phaseAngle + (s / 8) * Math.PI * 2;
    const cx = Math.cos(a);
    const cz = Math.sin(a);
    for (let p = 0; p < shaftProfile.length - 1; p++) {
      const p0 = shaftProfile[p]!;
      const p1 = shaftProfile[p + 1]!;
      ribA.set(cx * (p0.r + 0.06), p0.y, cz * (p0.r + 0.06));
      ribB.set(cx * (p1.r + 0.06), p1.y, cz * (p1.r + 0.06));
      addStrut(ribA, ribB, 0.075, aluminumMat, 6, false);
    }
  }

  // Vertical recessed tinted-glass elevator core along the +Z flat face (clear of ±22.5° ribs)
  const cosApothem = Math.cos(Math.PI / 8);
  const elevSegs = 6;
  for (let i = 0; i < shaftProfile.length - 1; i++) {
    const p0 = shaftProfile[i]!;
    const p1 = shaftProfile[i + 1]!;
    const z0 = p0.r * cosApothem + 0.03;
    const z1 = p1.r * cosApothem + 0.03;
    const ym = (p0.y + p1.y) * 0.5;
    const zm = (z0 + z1) * 0.5;
    const dy = p1.y - p0.y;
    const dz = z1 - z0;
    const len = Math.hypot(dy, dz);
    const tiltX = Math.atan2(dz, dy);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(0.92, len + 0.06, 0.08), darkAnodizedMat);
    backing.position.set(0, ym, zm - 0.02);
    backing.rotation.x = tiltX;
    const glassStrip = new THREE.Mesh(new THREE.BoxGeometry(0.76, len + 0.04, 0.05), elevatorGlassMat);
    glassStrip.position.set(0, ym, zm + 0.04);
    glassStrip.rotation.x = tiltX;
    staticGroup.add(backing, glassStrip);

    // Side aluminum vertical frame trims
    for (const sx of [-0.42, 0.42]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, len + 0.06, 0.09), aluminumMat);
      trim.position.set(sx, ym, zm + 0.03);
      trim.rotation.x = tiltX;
      staticGroup.add(trim);
    }

    // Horizontal aluminum mullion transoms along elevator shaft
    const steps = i === 0 || i === 1 ? 2 : elevSegs > 0 ? 1 : 0;
    for (let st = 0; st < steps; st++) {
      const t = (st + 0.5) / steps;
      const ty = THREE.MathUtils.lerp(p0.y, p1.y, t);
      const tz = THREE.MathUtils.lerp(z0, z1, t) + 0.06;
      addBox(0.92, 0.06, 0.07, aluminumMat, 0, ty, tz, false);
    }
  }

  // =========================================================================
  // 3. SUB-CAB EQUIPMENT DECK, CATWALK, 15° ANTI-GLARE CAB & INTERIOR
  // =========================================================================
  // Stepped octagonal mechanical equipment collar with ventilation louvers
  const collarProfile = [
    { y: 15.5, r: 2.86, v: 0.0 },
    { y: 16.92, r: 3.12, v: 1.0 },
  ];
  const collarMesh = new THREE.Mesh(
    buildOctagonalLoft(collarProfile, 8, phaseAngle, true, false),
    louverMat,
  );
  collarMesh.castShadow = true;
  staticGroup.add(collarMesh);
  for (let s = 0; s < 8; s++) {
    const a = phaseAngle + (s / 8) * Math.PI * 2;
    ribA.set(Math.cos(a) * 2.92, 15.5, Math.sin(a) * 2.92);
    ribB.set(Math.cos(a) * 3.18, 16.92, Math.sin(a) * 3.18);
    addStrut(ribA, ribB, 0.12, concreteTrimMat, 6, false);
  }

  // Cantilevered octagonal exterior steel observation catwalk (Y = 16.95, r = 3.72)
  const catwalkY = 16.95;
  const catwalkR = 3.72;
  const catwalkDeck = new THREE.Mesh(
    buildOctagonalLoft(
      [
        { y: catwalkY - 0.16, r: 3.12, v: 0 },
        { y: catwalkY + 0.06, r: catwalkR, v: 0.4 },
      ],
      8,
      phaseAngle,
      true,
      true,
    ),
    darkAnodizedMat,
  );
  catwalkDeck.castShadow = true;
  staticGroup.add(catwalkDeck);

  // 360° Perimeter Steel Safety Handrails (16 posts + 3 continuous octagonal rail rings)
  const railPosts = 16;
  const railYBase = catwalkY + 0.06;
  const railPts: THREE.Vector3[][] = [[], [], []];
  for (let i = 0; i < railPosts; i++) {
    const a = phaseAngle + (i / railPosts) * Math.PI * 2;
    // Project onto octagon edge so posts sit flush on the outer octagonal rim
    const sector = ((a - phaseAngle) % (Math.PI / 4) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8;
    const rad = ((catwalkR - 0.08) * cosApothem) / Math.cos(sector);
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    addStrut(
      new THREE.Vector3(px, railYBase, pz),
      new THREE.Vector3(px, railYBase + 0.96, pz),
      0.032,
      aluminumMat,
      6,
    );
    railPts[0]!.push(new THREE.Vector3(px, railYBase + 0.34, pz));
    railPts[1]!.push(new THREE.Vector3(px, railYBase + 0.65, pz));
    railPts[2]!.push(new THREE.Vector3(px, railYBase + 0.96, pz));
  }
  for (let ring = 0; ring < 3; ring++) {
    const pts = railPts[ring]!;
    for (let i = 0; i < railPosts; i++) {
      addStrut(pts[i]!, pts[(i + 1) % railPosts]!, 0.025, aluminumMat, 6);
    }
  }

  // Outward-Angled ~15° 360° Anti-Glare Glass Control Cab (Y ∈ [17.12, 19.62])
  const cabBotY = 17.12;
  const cabTopY = 19.62;
  const cabBotR = 2.86;
  const cabTopR = 3.53; // atan2(3.53 - 2.86, 2.5) ≈ 15.0° outward anti-glare tilt!
  const cabGlassGeo = buildOctagonalLoft(
    [
      { y: cabBotY, r: cabBotR, v: 0 },
      { y: cabTopY, r: cabTopR, v: 1 },
    ],
    8,
    phaseAngle,
    false,
    false,
  );
  const cabGlassMesh = new THREE.Mesh(cabGlassGeo, cabGlassMat);
  cabGlassMesh.castShadow = false;
  cabGlassMesh.receiveShadow = false;
  staticGroup.add(cabGlassMesh);

  // 16 Tilted dark-anodized structural window mullions + lower sill collar
  const sillRing = new THREE.Mesh(
    buildOctagonalLoft(
      [
        { y: 17.0, r: cabBotR + 0.06, v: 0 },
        { y: 17.24, r: cabBotR + 0.09, v: 1 },
      ],
      8,
      phaseAngle,
      true,
      false,
    ),
    darkAnodizedMat,
  );
  staticGroup.add(sillRing);

  for (let i = 0; i < 16; i++) {
    const a = phaseAngle + (i / 16) * Math.PI * 2;
    const sector = ((a - phaseAngle) % (Math.PI / 4) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8;
    const rScale = cosApothem / Math.cos(sector);
    const rb = (cabBotR + 0.04) * rScale;
    const rt = (cabTopR + 0.04) * rScale;
    addStrut(
      new THREE.Vector3(Math.cos(a) * rb, cabBotY, Math.sin(a) * rb),
      new THREE.Vector3(Math.cos(a) * rt, cabTopY, Math.sin(a) * rt),
      i % 2 === 0 ? 0.085 : 0.045,
      darkAnodizedMat,
      6,
    );
  }

  // Detailed Control Room Interior (Floor, Core, Circular Console Ring, 12 Glowing Monitors, 5 Chairs, Ceiling Glow)
  const cabFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.14, 16), darkAnodizedMat);
  cabFloor.position.y = cabBotY + 0.04;
  const cabCore = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.4, 8), concreteTrimMat);
  cabCore.position.y = cabBotY + 1.25;
  const consoleRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.98, 0.28, 8, 24),
    darkAnodizedMat,
  );
  consoleRing.rotation.x = Math.PI / 2;
  consoleRing.scale.set(1, 1, 1.45);
  consoleRing.position.y = cabBotY + 0.86;
  staticGroup.add(cabFloor, cabCore, consoleRing);

  const monitorGeo = new THREE.BoxGeometry(0.56, 0.34, 0.05);
  for (let m = 0; m < 12; m++) {
    const a = (m / 12) * Math.PI * 2;
    const mon = new THREE.Mesh(monitorGeo, radarScreenMat);
    mon.position.set(Math.cos(a) * 2.15, cabBotY + 1.26, Math.sin(a) * 2.15);
    mon.rotation.y = -a + Math.PI / 2;
    mon.rotation.x = -0.24;
    staticGroup.add(mon);
  }
  for (let c = 0; c < 5; c++) {
    const a = (c / 5) * Math.PI * 2 + 0.3;
    const cx = Math.cos(a) * 1.42;
    const cz = Math.sin(a) * 1.42;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.1, 8), chairMat);
    seat.position.set(cx, cabBotY + 0.56, cz);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.08), chairMat);
    back.position.set(cx - Math.cos(a) * 0.18, cabBotY + 0.84, cz - Math.sin(a) * 0.18);
    back.rotation.y = -a + Math.PI / 2;
    staticGroup.add(seat, back);
  }

  // Soft warm overhead cab ceiling light ring (#fff1d6)
  const cabCeilingGlow = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.1, 6, 24), warmCabLedMat);
  cabCeilingGlow.rotation.x = Math.PI / 2;
  cabCeilingGlow.position.y = cabTopY - 0.12;
  staticGroup.add(cabCeilingGlow);

  // Flared dark-slate upper fascia brow overhanging glass cab (Y ∈ [19.62, 20.42])
  const fasciaMesh = new THREE.Mesh(
    buildOctagonalLoft(
      [
        { y: cabTopY - 0.02, r: cabTopR + 0.06, v: 0 },
        { y: 20.42, r: 3.92, v: 1 },
      ],
      8,
      phaseAngle,
      true,
      true,
    ),
    darkAnodizedMat,
  );
  fasciaMesh.castShadow = true;
  staticGroup.add(fasciaMesh);

  // =========================================================================
  // 4. BEVELED METALLIC ROOF CAP, ASR RADAR, ANTENNAS, ANEMOMETER & BEACONS
  // =========================================================================
  const roofDeck = new THREE.Mesh(
    buildOctagonalLoft(
      [
        { y: 20.42, r: 3.92, v: 0 },
        { y: 20.66, r: 3.74, v: 1 },
      ],
      8,
      phaseAngle,
      true,
      false,
    ),
    roofMetalMat,
  );
  roofDeck.castShadow = true;
  staticGroup.add(roofDeck);

  // Perimeter drainage trim & rooftop safety railings
  const roofRailR = 3.55;
  const roofRailPts: THREE.Vector3[][] = [[], []];
  for (let i = 0; i < 16; i++) {
    const a = phaseAngle + (i / 16) * Math.PI * 2;
    const sector = ((a - phaseAngle) % (Math.PI / 4) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8;
    const rad = (roofRailR * cosApothem) / Math.cos(sector);
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    addStrut(new THREE.Vector3(px, 20.66, pz), new THREE.Vector3(px, 21.38, pz), 0.028, aluminumMat, 6);
    roofRailPts[0]!.push(new THREE.Vector3(px, 21.02, pz));
    roofRailPts[1]!.push(new THREE.Vector3(px, 21.38, pz));
  }
  for (let ring = 0; ring < 2; ring++) {
    const pts = roofRailPts[ring]!;
    for (let i = 0; i < 16; i++) {
      addStrut(pts[i]!, pts[(i + 1) % 16]!, 0.022, aluminumMat, 6);
    }
  }

  // Central elevated radar pedestal drum + mini guardrail
  const pedDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.48, 0.72, 16), roofMetalMat);
  pedDrum.position.y = 21.02;
  pedDrum.castShadow = true;
  staticGroup.add(pedDrum);

  const pedRailRing = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.026, 6, 20), aluminumMat);
  pedRailRing.rotation.x = Math.PI / 2;
  pedRailRing.position.y = 21.86;
  staticGroup.add(pedRailRing);

  // Rotating white-and-orange ASR Surveillance Radar Bar (batched inside radarPivot)
  const radarPivot = new THREE.Group();
  radarPivot.userData['dynamic'] = true;
  radarPivot.position.set(0, 21.38, 0);
  const rBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.56), orangeMat);
  rBase.position.y = 0.28;
  const rPed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.52, 10), aluminumMat);
  rPed.position.y = 0.72;
  const rBar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 3.05, 14), whitePaintMat);
  rBar.rotation.z = Math.PI / 2;
  rBar.position.y = 1.05;
  for (const s of [-1, 1] as const) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), orangeMat);
    cap.position.set(s * 1.52, 1.05, 0);
    radarPivot.add(cap);
  }
  radarPivot.add(rBase, rPed, rBar);
  optimizeStaticGroup(radarPivot);
  group.add(radarPivot);

  // 6 Slender White VHF Communication Whip Antennas
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const ax = Math.cos(a) * 2.85;
    const az = Math.sin(a) * 2.85;
    const h = i % 2 === 0 ? 2.55 : 1.75;
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.032, h, 5), whitePaintMat);
    whip.position.set(ax, 20.66 + h * 0.5, az);
    staticGroup.add(whip);
  }

  // Weather Mast with Spinning 3-Cup Anemometer
  const wxX = 2.0;
  const wxZ = -1.6;
  const wxMast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 2.05, 6), aluminumMat);
  wxMast.position.set(wxX, 21.68, wxZ);
  staticGroup.add(wxMast);

  const anemometerPivot = new THREE.Group();
  anemometerPivot.userData['dynamic'] = true;
  anemometerPivot.position.set(wxX, 22.72, wxZ);
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.025), aluminumMat);
    arm.position.set(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21);
    arm.rotation.y = -a;
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), orangeMat);
    cup.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
    anemometerPivot.add(arm, cup);
  }
  optimizeStaticGroup(anemometerPivot);
  group.add(anemometerPivot);

  // 4 Corner Pulsing Red Aviation Obstacle Warning Beacons
  for (let i = 0; i < 4; i++) {
    const a = phaseAngle + (i / 4) * Math.PI * 2;
    const bx = Math.cos(a) * 3.4;
    const bz = Math.sin(a) * 3.4;
    const bPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.48, 6), darkAnodizedMat);
    bPost.position.set(bx, 20.9, bz);
    staticGroup.add(bPost);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconRedMat);
    beacon.position.set(bx, 21.24, bz);
    staticGroup.add(beacon);
  }

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  let isEvening = false;

  return {
    group,
    setEveningMode(eve: boolean) {
      isEvening = eve;
      warmCabLedMat.emissiveIntensity = eve ? 1.8 : 1.05;
      radarScreenMat.emissiveIntensity = eve ? 1.65 : 1.15;
    },
    update(dt: number, elapsed: number) {
      radarPivot.rotation.y += dt * 1.15;
      anemometerPivot.rotation.y += dt * 4.8;
      const pulse = 0.85 + Math.max(0, Math.sin(elapsed * 3.2)) * (isEvening ? 1.85 : 1.35);
      beaconRedMat.emissiveIntensity = pulse;
    },
  };
}
