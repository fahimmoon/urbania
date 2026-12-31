import * as THREE from 'three';
import {
  buildArmedTacticalGuard,
  buildSeatedBoothOfficer,
} from '../characters/TacticalGuardFactory';
import { optimizeStaticGroup } from '../utils/StaticBatcher';

export interface BlairHouseBuildingInstance {
  group: THREE.Group;
  update(elapsed: number): void;
}

const INK_COLOR = 0x2c2824;

// ============================================================================
// CACHED MODULE-LEVEL PROCEDURAL ARCHITECTURAL TEXTURES (ZERO LEAKS)
// ============================================================================

let cachedSlateTex: THREE.CanvasTexture | null = null;
let cachedBrickTex: THREE.CanvasTexture | null = null;
let cachedFlagstoneTex: THREE.CanvasTexture | null = null;
let cachedSashWindowTex: THREE.CanvasTexture | null = null;
let cachedShutterTex: THREE.CanvasTexture | null = null;
let cachedCrest1651Tex: THREE.CanvasTexture | null = null;

function getCrest1651Texture(): THREE.CanvasTexture {
  if (cachedCrest1651Tex) return cachedCrest1651Tex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2a5c45';
  ctx.fillRect(0, 0, 128, 48);
  ctx.strokeStyle = '#e8be4a';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 122, 42);
  ctx.fillStyle = '#e8be4a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1651', 64, 25);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedCrest1651Tex = tex;
  return tex;
}

function getSashWindowTexture(): THREE.CanvasTexture {
  if (cachedSashWindowTex) return cachedSashWindowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Deep steel-blue reflective glass gradient
  const grad = ctx.createLinearGradient(0, 0, 128, 192);
  grad.addColorStop(0, '#2e4c64');
  grad.addColorStop(0.5, '#3d6382');
  grad.addColorStop(1, '#4a7494');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 192);

  // Subtle warm interior drapery hint near top corners
  ctx.fillStyle = 'rgba(245, 224, 185, 0.14)';
  ctx.fillRect(8, 8, 22, 62);
  ctx.fillRect(98, 8, 22, 62);

  // Soft diagonal sky-reflection highlight bands
  ctx.save();
  ctx.fillStyle = 'rgba(220, 240, 255, 0.32)';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(44, 0);
  ctx.lineTo(0, 74);
  ctx.lineTo(0, 38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(220, 240, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(76, 0);
  ctx.lineTo(98, 0);
  ctx.lineTo(0, 168);
  ctx.lineTo(0, 134);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crisp white 6-over-6 wooden sash frame and muntin bars
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(0, 0, 128, 7);
  ctx.fillRect(0, 185, 128, 7);
  ctx.fillRect(0, 0, 7, 192);
  ctx.fillRect(121, 0, 7, 192);
  // Thick center meeting rail
  ctx.fillRect(0, 92, 128, 8);
  // 2 slim vertical glazing bars
  ctx.fillRect(42, 0, 4, 192);
  ctx.fillRect(82, 0, 4, 192);
  // 2 slim horizontal glazing bars (1 upper, 1 lower)
  ctx.fillRect(0, 46, 128, 4);
  ctx.fillRect(0, 140, 128, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSashWindowTex = tex;
  return tex;
}

function getLouveredShutterTexture(): THREE.CanvasTexture {
  if (cachedShutterTex) return cachedShutterTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#242930';
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 122; y += 5) {
    ctx.fillStyle = '#15191e';
    ctx.fillRect(6, y, 52, 2);
    ctx.fillStyle = '#303740';
    ctx.fillRect(6, y + 2, 52, 1.5);
  }
  ctx.strokeStyle = '#181c22';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 60, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedShutterTex = tex;
  return tex;
}

function getSlateRoofTexture(): THREE.CanvasTexture {
  if (cachedSlateTex) return cachedSlateTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const tones = ['#46515e', '#4e5a68', '#3f4955', '#4a5563'];
  const rows = 8;
  const cols = 6;
  const rowH = 128 / rows;
  const colW = 128 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = tones[(r * 5 + c * 3 + 12) % tones.length]!;
      ctx.fillRect(c * colW + offset, r * rowH, colW, rowH);
      ctx.strokeStyle = 'rgba(26, 30, 36, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(c * colW + offset, r * rowH, colW, rowH);
    }
    // Subtle lower course shadow line
    ctx.fillStyle = 'rgba(20, 24, 30, 0.35)';
    ctx.fillRect(0, (r + 1) * rowH - 2, 128, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSlateTex = tex;
  return tex;
}

function getFlemishBrickTexture(): THREE.CanvasTexture {
  if (cachedBrickTex) return cachedBrickTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d9d0c1'; // Pale warm-grey mortar
  ctx.fillRect(0, 0, 128, 128);

  const brickTones = ['#b05742', '#a34e3b', '#bd6650', '#aa523e'];
  const rows = 10;
  const rowH = 128 / rows;
  const mortar = 1.6;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -14;
    let idx = r * 7;
    while (x < 128) {
      const isHeader = idx % 2 === 1;
      const bw = isHeader ? 16 : 30;
      ctx.fillStyle = brickTones[(idx * 3 + r) % brickTones.length]!;
      ctx.fillRect(x + mortar * 0.5, r * rowH + mortar * 0.5, bw - mortar, rowH - mortar);
      x += bw;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedBrickTex = tex;
  return tex;
}

function getFlagstonePavingTexture(): THREE.CanvasTexture {
  if (cachedFlagstoneTex) return cachedFlagstoneTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#b9b0a2'; // Clean mortar seams
  ctx.fillRect(0, 0, 128, 128);

  const stoneTones = ['#e2dbd0', '#d8d0c4', '#e9e3d8', '#ded7cb'];
  const rows = 4;
  const cols = 4;
  const rowH = 128 / rows;
  const colW = 128 / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = stoneTones[(r * 3 + c * 5 + 16) % stoneTones.length]!;
      ctx.fillRect(c * colW + shift + 1.2, r * rowH + 1.2, colW - 2.4, rowH - 2.4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedFlagstoneTex = tex;
  return tex;
}

function applyBoxWorldUVs(geo: THREE.BufferGeometry, repeatPerMeter: number): void {
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  const uv = geo.getAttribute('uv');
  if (!pos || !norm || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, x * repeatPerMeter, z * repeatPerMeter);
    } else if (nx >= nz) {
      uv.setXY(i, z * repeatPerMeter, y * repeatPerMeter);
    } else {
      uv.setXY(i, x * repeatPerMeter, y * repeatPerMeter);
    }
  }
  uv.needsUpdate = true;
}

function addInkOutline(mesh: THREE.Mesh, thresholdAngle = 30): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: INK_COLOR }),
  );
  mesh.add(line);
}

function createFlagCanvasTexture(isUsFlag: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;
  if (isUsFlag) {
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#c84238' : '#f4f1ea';
      ctx.fillRect(0, (i * 80) / 13, 128, 80 / 13 + 0.5);
    }
    ctx.fillStyle = '#243c66';
    ctx.fillRect(0, 0, 54, (80 * 7) / 13);
    ctx.fillStyle = '#f4f1ea';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        ctx.fillRect(6 + c * 10, 5 + r * 9, 3, 3);
      }
    }
  } else {
    ctx.fillStyle = '#1f3354';
    ctx.fillRect(0, 0, 128, 80);
    ctx.strokeStyle = '#e8be4a';
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, 118, 70);
    ctx.fillStyle = '#e8be4a';
    ctx.beginPath();
    ctx.arc(64, 40, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4f1ea';
    ctx.beginPath();
    ctx.arc(64, 40, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the Historic Blair House Landmark (`civic_blair_house_01`) on a
 * strict 36.0m W x 26.0m D lot (X in [-18, +18], Z in [-13, +13], front = +Z).
 * Every mesh is clamped inside X in [-17.9, +17.9], Z in [-12.9, +12.9].
 */
export function createBlairHouseBuilding(): BlairHouseBuildingInstance {
  const group = new THREE.Group();
  group.name = 'civic_blair_house_01';

  const staticOutlined = new THREE.Group();
  const staticPlain = new THREE.Group();

  // Sunlit Urbania Material Palette + Procedural Architectural Textures
  const brickMat = new THREE.MeshStandardMaterial({
    map: getFlemishBrickTexture(),
    roughness: 0.84,
    metalness: 0.02,
  });
  const stuccoBlairMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.78, metalness: 0.02 });
  const stuccoLeeMat = new THREE.MeshStandardMaterial({ color: 0xeee7d8, roughness: 0.78, metalness: 0.02 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.74, metalness: 0.02 });
  const slateMat = new THREE.MeshStandardMaterial({
    map: getSlateRoofTexture(),
    roughness: 0.68,
    metalness: 0.06,
  });
  const zincCapMat = new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.48, metalness: 0.14 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x6ea89b, roughness: 0.46, metalness: 0.08 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x252a30, roughness: 0.58, metalness: 0.08 });
  const shutterMat = new THREE.MeshStandardMaterial({
    map: getLouveredShutterTexture(),
    roughness: 0.55,
    metalness: 0.06,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    map: getSashWindowTexture(),
    roughness: 0.14,
    metalness: 0.12,
  });
  const skylightGlassMat = new THREE.MeshStandardMaterial({ color: 0x5c809c, roughness: 0.15, metalness: 0.08 });
  const hollowGlassMat = new THREE.MeshStandardMaterial({
    color: 0x3b5970,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    roughness: 0.14,
    metalness: 0.08,
  });
  const emeraldLedMat = new THREE.MeshStandardMaterial({
    color: 0x2ee86c,
    emissive: new THREE.Color(0x2ee86c),
    emissiveIntensity: 1.35,
  });
  const bollardLedMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: new THREE.Color(0xffd27a),
    emissiveIntensity: 1.0,
  });
  const crest1651Mat = new THREE.MeshStandardMaterial({
    map: getCrest1651Texture(),
    roughness: 0.55,
    metalness: 0.06,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x2a5c45,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe8be4a, roughness: 0.3, metalness: 0.14 });
  const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x3b2219, roughness: 0.48, metalness: 0.06 });
  const federalCharcoalMat = new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.45, metalness: 0.06 });
  const heritageGreenDoorMat = new THREE.MeshStandardMaterial({ color: 0x213a2d, roughness: 0.46, metalness: 0.05 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(0xffefc4),
    emissiveIntensity: 1.05,
    roughness: 0.3,
  });
  const promenadeMat = new THREE.MeshStandardMaterial({
    map: getFlagstonePavingTexture(),
    roughness: 0.85,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const courtyardStoneMat = new THREE.MeshStandardMaterial({
    map: getFlagstonePavingTexture(),
    roughness: 0.85,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x73a357, roughness: 0.9, metalness: 0.0 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x4e3b2f, roughness: 0.95, metalness: 0.0 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x46733b, roughness: 0.88, metalness: 0.0 });
  const ivyMat = new THREE.MeshStandardMaterial({ color: 0x568443, roughness: 0.88, metalness: 0.0 });
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xb6bec6, roughness: 0.38, metalness: 0.16 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3b788a,
    roughness: 0.16,
    metalness: 0.06,
    transparent: true,
    opacity: 0.88,
  });
  const waterSprayMat = new THREE.MeshStandardMaterial({
    color: 0xdff4fa,
    emissive: new THREE.Color(0x88c8dc),
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.78, metalness: 0.02 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.88, metalness: 0.0 });
  const canopyTreeMat = new THREE.MeshStandardMaterial({ color: 0x5a8c46, roughness: 0.86, metalness: 0.0 });
  const terracottaPotMat = new THREE.MeshStandardMaterial({ color: 0xc46b4b, roughness: 0.8, metalness: 0.02 });
  const flowerBlushMat = new THREE.MeshStandardMaterial({ color: 0xd97c84, roughness: 0.75, metalness: 0.0 });
  const flowerIvoryMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e6, roughness: 0.75, metalness: 0.0 });
  const flowerLavenderMat = new THREE.MeshStandardMaterial({ color: 0x9b88b8, roughness: 0.75, metalness: 0.0 });
  const monitorScreenMat = new THREE.MeshStandardMaterial({
    color: 0x5caee6,
    emissive: new THREE.Color(0x5caee6),
    emissiveIntensity: 0.65,
  });

  const addOutlinedBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = true,
    uvScale?: number,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (uvScale) applyBoxWorldUVs(geo, uvScale);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    addInkOutline(m, 30);
    staticOutlined.add(m);
    return m;
  };

  const addPlainBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = false,
    uvScale?: number,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (uvScale) applyBoxWorldUVs(geo, uvScale);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    staticPlain.add(m);
    return m;
  };

  // Helper to build a pitched gable roof along X with slate shingle texture, ridge cap & gutters
  const addPitchedGableRoof = (
    cx: number,
    baseY: number,
    cz: number,
    widthX: number,
    depthZ: number,
    ridgeH: number,
    gableWallMat: THREE.Material,
    includeEndParapets: boolean,
  ) => {
    const halfD = depthZ * 0.5;
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-halfD - 0.18, 0);
    roofShape.lineTo(0, ridgeH);
    roofShape.lineTo(halfD + 0.18, 0);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: widthX + 0.24,
      bevelEnabled: false,
    });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(cx - (widthX + 0.24) * 0.5, baseY, cz);
    applyBoxWorldUVs(roofGeo, 0.42);
    const roofMesh = new THREE.Mesh(roofGeo, slateMat);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    addInkOutline(roofMesh, 30);
    staticOutlined.add(roofMesh);

    // Standing-seam zinc ridge cap & front/rear eave gutter troughs
    addPlainBox(widthX + 0.28, 0.14, 0.24, zincCapMat, cx, baseY + ridgeH + 0.04, cz, false);
    addPlainBox(widthX + 0.28, 0.1, 0.12, zincCapMat, cx, baseY + 0.02, cz + halfD + 0.2, false);
    addPlainBox(widthX + 0.28, 0.1, 0.12, zincCapMat, cx, baseY + 0.02, cz - halfD - 0.2, false);

    if (includeEndParapets) {
      const parapetShape = new THREE.Shape();
      parapetShape.moveTo(-halfD, 0);
      parapetShape.lineTo(0, ridgeH + 0.28);
      parapetShape.lineTo(halfD, 0);
      parapetShape.closePath();
      for (const side of [-1, 1]) {
        const pGeo = new THREE.ExtrudeGeometry(parapetShape, { depth: 0.34, bevelEnabled: false });
        pGeo.rotateY(Math.PI / 2);
        const px = cx + side * (widthX * 0.5 - 0.17);
        pGeo.translate(px - 0.17, baseY, cz);
        applyBoxWorldUVs(pGeo, 0.45);
        const pMesh = new THREE.Mesh(pGeo, gableWallMat);
        pMesh.castShadow = true;
        pMesh.receiveShadow = true;
        addInkOutline(pMesh, 30);
        staticOutlined.add(pMesh);
      }
    }
  };

  // Helper to build a pedimented dormer on either front (+1) or rear (-1) roof slope
  const addPedimentedDormer = (x: number, baseY: number, z: number, facing: 1 | -1) => {
    addOutlinedBox(0.95, 1.15, 1.05, limestoneMat, x, baseY + 0.58, z, true);
    const wz = z + facing * 0.52;
    addPlainBox(0.62, 0.78, 0.08, glassMat, x, baseY + 0.56, wz, false);
    addPlainBox(0.06, 0.78, 0.09, limestoneMat, x, baseY + 0.56, wz + facing * 0.01, false);
    addPlainBox(0.62, 0.06, 0.09, limestoneMat, x, baseY + 0.56, wz + facing * 0.01, false);

    const pedShape = new THREE.Shape();
    pedShape.moveTo(-0.58, 0);
    pedShape.lineTo(0, 0.42);
    pedShape.lineTo(0.58, 0);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 1.18, bevelEnabled: false });
    pedGeo.translate(x, baseY + 1.15, z - 0.59);
    applyBoxWorldUVs(pedGeo, 0.42);
    const ped = new THREE.Mesh(pedGeo, slateMat);
    ped.castShadow = true;
    addInkOutline(ped, 30);
    staticOutlined.add(ped);
  };

  // Collect chimney pot positions for InstancedMesh
  const chimneyPotPoses: Array<{ x: number; y: number; z: number }> = [];
  const addChimney = (x: number, baseY: number, z: number, height: number) => {
    addOutlinedBox(0.76, height, 0.76, brickMat, x, baseY + height * 0.5, z, true, 0.45);
    // Stepped corbeled brick crown molding
    addOutlinedBox(0.86, 0.14, 0.86, brickMat, x, baseY + height - 0.05, z, false, 0.45);
    addOutlinedBox(0.94, 0.14, 0.94, limestoneMat, x, baseY + height + 0.09, z, false);
    for (const pz of [-0.18, 0.18]) {
      chimneyPotPoses.push({ x, y: baseY + height + 0.34, z: z + pz });
    }
  };

  // =========================================================================
  // 1. CONTINUOUS STEPPED LIMESTONE PLINTH & 4 TOWNHOUSE MASSINGS
  // =========================================================================
  addOutlinedBox(31.4, 0.85, 8.15, limestoneMat, 0, 0.425, 4.4, true);

  // Wing 1: Far Left Brick Townhouse (X: -15.6..-8.0, W = 7.6)
  addOutlinedBox(7.6, 8.25, 8.0, brickMat, -11.8, 4.975, 4.4, true, 0.45);
  addOutlinedBox(7.8, 0.28, 8.24, limestoneMat, -11.8, 9.1, 4.4, false);
  addPitchedGableRoof(-11.8, 9.24, 4.4, 7.6, 8.0, 2.7, brickMat, true);
  for (const dx of [-14.0, -11.8, -9.6]) {
    addPedimentedDormer(dx, 9.6, 7.2, 1);
    addPedimentedDormer(dx, 9.6, 1.6, -1);
  }
  addChimney(-15.1, 10.6, 2.8, 2.1);
  addChimney(-15.1, 10.6, 6.0, 2.1);

  // Wing 2: Center-Left Main Blair House (X: -8.0..0.0, W = 8.0, 3.5-story Greek Revival)
  addOutlinedBox(8.0, 9.15, 8.0, stuccoBlairMat, -4.0, 5.425, 4.4, true);
  addOutlinedBox(8.2, 0.34, 8.34, limestoneMat, -4.0, 10.0, 4.4, true);
  addOutlinedBox(8.1, 0.16, 0.28, limestoneMat, -4.0, 10.88, 8.3, false);
  addOutlinedBox(8.1, 0.16, 0.28, limestoneMat, -4.0, 10.88, 0.5, false);
  addOutlinedBox(7.9, 0.72, 7.6, slateMat, -4.0, 10.36, 4.4, true, 0.42);
  // Rooftop Skylight Monitors, Louvered Copper HVAC & Roof Access Hatch
  addOutlinedBox(2.2, 0.46, 1.45, limestoneMat, -4.0, 10.95, 4.4, false);
  addPlainBox(1.9, 0.22, 1.15, skylightGlassMat, -4.0, 11.2, 4.4, false);
  addOutlinedBox(1.35, 0.56, 1.1, copperMat, -1.7, 10.98, 2.6, false);
  addPlainBox(1.2, 0.38, 1.14, ironMat, -1.7, 10.98, 2.6, false);
  addOutlinedBox(0.95, 0.36, 0.95, limestoneMat, -6.2, 10.88, 2.5, false);
  // Low-profile white geodesic satcom radome + slim encrypted comms mast behind balustrade
  const radome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), limestoneMat);
  radome.position.set(-5.8, 11.12, 6.4);
  radome.castShadow = false;
  staticPlain.add(radome);
  const commsMast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.35, 8), zincCapMat);
  commsMast.position.set(-2.1, 11.38, 6.4);
  commsMast.castShadow = false;
  staticPlain.add(commsMast);
  // 2 Compact dark PTZ security dome cameras under Main Blair House front cornice corners
  for (const cx of [-7.55, -0.45]) {
    addPlainBox(0.14, 0.12, 0.14, ironMat, cx, 9.76, 8.48);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), ironMat);
    dome.position.set(cx, 9.68, 8.5);
    staticPlain.add(dome);
  }
  addChimney(-7.4, 10.4, 2.6, 2.2);
  addChimney(-0.6, 10.4, 2.6, 2.2);

  // Wing 3: Center-Right Lee House (X: 0.0..+8.0, W = 8.0)
  addOutlinedBox(8.0, 8.25, 8.0, stuccoLeeMat, 4.0, 4.975, 4.4, true);
  addOutlinedBox(8.2, 0.28, 8.24, limestoneMat, 4.0, 9.1, 4.4, false);
  addPitchedGableRoof(4.0, 9.24, 4.4, 8.0, 8.0, 2.7, stuccoLeeMat, false);
  for (const dx of [1.7, 4.0, 6.3]) {
    addPedimentedDormer(dx, 9.6, 7.2, 1);
    addPedimentedDormer(dx, 9.6, 1.6, -1);
  }
  addChimney(7.6, 10.5, 2.8, 2.0);

  // Wing 4: Far Right Brick Townhouse (X: +8.0..+15.6, W = 7.6)
  addOutlinedBox(7.6, 8.25, 8.0, brickMat, 11.8, 4.975, 4.4, true, 0.45);
  addOutlinedBox(7.8, 0.28, 8.24, limestoneMat, 11.8, 9.1, 4.4, false);
  addPitchedGableRoof(11.8, 9.24, 4.4, 7.6, 8.0, 2.7, brickMat, true);
  for (const dx of [9.6, 11.8, 14.0]) {
    addPedimentedDormer(dx, 9.6, 7.2, 1);
    addPedimentedDormer(dx, 9.6, 1.6, -1);
  }
  addChimney(15.1, 10.6, 2.8, 2.1);
  addChimney(15.1, 10.6, 6.0, 2.1);

  // Dentil Cornice Blocks beneath all 4 front & rear rooflines (InstancedMesh)
  const dentilXs: number[] = [];
  for (let x = -15.3; x <= 15.35; x += 0.55) {
    dentilXs.push(x);
  }
  const dentilInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.16),
    limestoneMat,
    dentilXs.length * 2,
  );
  const dummy = new THREE.Object3D();
  let dIdx = 0;
  for (const dx of dentilXs) {
    const dy = dx >= -8.0 && dx <= 0.0 ? 9.76 : 8.88;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(dx, dy, 8.46);
    dummy.updateMatrix();
    dentilInst.setMatrixAt(dIdx++, dummy.matrix);

    dummy.position.set(dx, dy, 0.34);
    dummy.updateMatrix();
    dentilInst.setMatrixAt(dIdx++, dummy.matrix);
  }
  dentilInst.castShadow = false;
  dentilInst.instanceMatrix.needsUpdate = true;
  group.add(dentilInst);

  // Instanced Tall Cylindrical Terracotta Chimney Pots + Dark Flue Interiors
  const potInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.42, 10),
    terracottaPotMat,
    chimneyPotPoses.length,
  );
  const flueInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.43, 8),
    ironMat,
    chimneyPotPoses.length,
  );
  for (let i = 0; i < chimneyPotPoses.length; i++) {
    const cp = chimneyPotPoses[i]!;
    dummy.position.set(cp.x, cp.y, cp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    potInst.setMatrixAt(i, dummy.matrix);
    flueInst.setMatrixAt(i, dummy.matrix);
  }
  potInst.castShadow = false;
  flueInst.castShadow = false;
  potInst.instanceMatrix.needsUpdate = true;
  flueInst.instanceMatrix.needsUpdate = true;
  group.add(potInst, flueInst);

  // =========================================================================
  // 2. INSTANCED WINDOWS, MUNTINS, LINTELS & PAIRED BLACK LOUVERED SHUTTERS
  // =========================================================================
  interface WindowPose {
    x: number;
    y: number;
    z: number;
    rotY: number;
    withShutters: boolean;
  }
  const winPoses: WindowPose[] = [];

  const wingBays: Array<{ xs: number[]; floors: number[] }> = [
    { xs: [-14.0, -11.8, -9.6], floors: [2.25, 4.85, 7.45] },
    { xs: [-6.4, -4.0, -1.6], floors: [2.35, 5.15, 7.95] },
    { xs: [1.7, 4.0, 6.3], floors: [2.25, 4.85, 7.45] },
    { xs: [9.6, 11.8, 14.0], floors: [2.25, 4.85, 7.45] },
  ];

  for (const wing of wingBays) {
    for (const fy of wing.floors) {
      for (const wx of wing.xs) {
        const isFrontDoorBay =
          fy < 3.0 && (wx === -9.6 || wx === -4.0 || wx === 6.3 || wx === 9.6);
        if (!isFrontDoorBay) {
          winPoses.push({ x: wx, y: fy, z: 8.42, rotY: 0, withShutters: true });
        }
        if (!(wx === -4.0 && fy < 3.0)) {
          winPoses.push({ x: wx, y: fy, z: 0.38, rotY: Math.PI, withShutters: true });
        }
      }
    }
  }
  for (const fy of [2.25, 4.85, 7.45]) {
    for (const wz of [2.6, 6.2]) {
      winPoses.push({ x: -15.62, y: fy, z: wz, rotY: -Math.PI / 2, withShutters: false });
      winPoses.push({ x: 15.62, y: fy, z: wz, rotY: Math.PI / 2, withShutters: false });
    }
  }

  const glassInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.92, 1.56, 0.06),
    glassMat,
    winPoses.length,
  );
  const frameInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.04, 1.68, 0.04),
    limestoneMat,
    winPoses.length,
  );
  const lintelInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.16, 0.16, 0.12),
    limestoneMat,
    winPoses.length,
  );
  const keystoneInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.18, 0.24, 0.15),
    limestoneMat,
    winPoses.length,
  );
  const sillInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.12, 0.1, 0.14),
    limestoneMat,
    winPoses.length,
  );
  const shutterCount = winPoses.filter((w) => w.withShutters).length * 2;
  const shutterInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.36, 1.56, 0.06),
    shutterMat,
    shutterCount,
  );

  let sIdx = 0;
  for (let i = 0; i < winPoses.length; i++) {
    const w = winPoses[i]!;
    dummy.rotation.set(0, w.rotY, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(w.x, w.y, w.z);
    dummy.updateMatrix();
    glassInst.setMatrixAt(i, dummy.matrix);

    const nx = Math.sin(w.rotY);
    const nz = Math.cos(w.rotY);
    dummy.position.set(w.x - nx * 0.015, w.y, w.z - nz * 0.015);
    dummy.updateMatrix();
    frameInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(w.x + nx * 0.03, w.y + 0.88, w.z + nz * 0.03);
    dummy.updateMatrix();
    lintelInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(w.x + nx * 0.04, w.y + 0.9, w.z + nz * 0.04);
    dummy.updateMatrix();
    keystoneInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(w.x + nx * 0.03, w.y - 0.86, w.z + nz * 0.03);
    dummy.updateMatrix();
    sillInst.setMatrixAt(i, dummy.matrix);

    if (w.withShutters) {
      const tx = Math.cos(w.rotY);
      const tz = -Math.sin(w.rotY);
      for (const side of [-1, 1]) {
        dummy.position.set(w.x + side * tx * 0.72, w.y, w.z + side * tz * 0.72);
        dummy.updateMatrix();
        shutterInst.setMatrixAt(sIdx++, dummy.matrix);
      }
    }
  }
  for (const inst of [glassInst, frameInst, lintelInst, keystoneInst, sillInst, shutterInst]) {
    inst.castShadow = false;
    inst.receiveShadow = true;
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // Parapet balusters along Main Blair House roof (front + rear)
  const balusterPerSide = 14;
  const balusterInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.14, 0.68, 0.14),
    limestoneMat,
    balusterPerSide * 2,
  );
  for (let i = 0; i < balusterPerSide; i++) {
    const bx = -7.5 + (i / (balusterPerSide - 1)) * 7.0;
    dummy.position.set(bx, 10.48, 8.3);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    balusterInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, 10.48, 0.5);
    dummy.updateMatrix();
    balusterInst.setMatrixAt(balusterPerSide + i, dummy.matrix);
  }
  balusterInst.castShadow = false;
  balusterInst.instanceMatrix.needsUpdate = true;
  group.add(balusterInst);

  // =========================================================================
  // 3. FEDERAL PANELED DOORWAYS, RIGHT-SIDE-UP GREEN CANOPY & TWIN FLAGS
  // =========================================================================
  const addFederalDoorway = (
    dx: number,
    doorW: number,
    doorH: number,
    doorMat: THREE.Material,
    isDouble: boolean,
  ) => {
    // Fluted classical pilasters + projecting pediment cornice
    for (const side of [-1, 1]) {
      addPlainBox(0.22, doorH + 0.55, 0.18, limestoneMat, dx + side * (doorW * 0.5 + 0.14), 0.85 + (doorH + 0.55) * 0.5, 8.46);
    }
    addOutlinedBox(doorW + 0.64, 0.2, 0.26, limestoneMat, dx, 0.85 + doorH + 0.64, 8.5, false);
    // Recessed 6-panel painted wood door (+0.04m proud of wall)
    addPlainBox(doorW, doorH, 0.1, doorMat, dx, 0.85 + doorH * 0.5, 8.46);
    const panelCols = isDouble ? [-0.3, 0.3] : [-0.2, 0.2];
    for (const pxOff of panelCols) {
      for (const pyOff of [0.48, 1.18, 1.82]) {
        addPlainBox(0.26, 0.44, 0.04, doorMat, dx + pxOff, 0.85 + pyOff, 8.52);
      }
    }
    // Satin-brass kickplate, doorknob & knocker
    addPlainBox(doorW - 0.12, 0.18, 0.03, brassMat, dx, 0.94, 8.52);
    addPlainBox(0.08, 0.08, 0.06, brassMat, dx + (isDouble ? 0.12 : doorW * 0.32), 1.82, 8.54);
    addPlainBox(0.07, 0.11, 0.05, brassMat, dx, 2.24, 8.54);

    // Glazed Glass Transom Fanlight + radiating muntin bars
    const fanR = doorW * 0.46;
    const fanY = 0.85 + doorH + 0.04;
    const fanlight = new THREE.Mesh(new THREE.CircleGeometry(fanR, 16, 0, Math.PI), glassMat);
    fanlight.position.set(dx, fanY, 8.48);
    staticPlain.add(fanlight);
    const fanRim = new THREE.Mesh(new THREE.TorusGeometry(fanR, 0.035, 6, 16, Math.PI), limestoneMat);
    fanRim.position.set(dx, fanY, 8.5);
    staticPlain.add(fanRim);
  };

  addOutlinedBox(3.4, 0.85, 1.3, limestoneMat, -4.0, 0.425, 9.05, true);
  addOutlinedBox(3.4, 0.56, 0.36, limestoneMat, -4.0, 0.28, 9.88, false);
  addOutlinedBox(3.4, 0.28, 0.36, limestoneMat, -4.0, 0.14, 10.22, false);

  // Continuous welded stoop handrails (posts terminate cleanly flush into sloped rail)
  for (const side of [-1, 1]) {
    const rx = -4.0 + side * 1.58;
    addPlainBox(0.06, 0.62, 0.06, ironMat, rx, 1.16, 9.48);
    addPlainBox(0.06, 0.62, 0.06, ironMat, rx, 0.45, 10.28);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.07), ironMat);
    rail.position.set(rx, 1.12, 9.88);
    rail.rotation.x = 0.72;
    staticPlain.add(rail);
  }

  addFederalDoorway(-4.0, 1.38, 2.25, mahoganyMat, true);

  // Satin-brass historic plaque (left jamb) & modern biometric keypad/intercom (right jamb)
  addPlainBox(0.32, 0.42, 0.04, brassMat, -5.06, 1.98, 8.44);
  addPlainBox(0.14, 0.24, 0.05, ironMat, -2.96, 1.88, 8.44);
  addPlainBox(0.04, 0.04, 0.06, emeraldLedMat, -2.96, 1.95, 8.45);

  for (const side of [-1, 1]) {
    const lx = -4.0 + side * 1.22;
    addPlainBox(0.14, 0.14, 0.16, brassMat, lx, 2.35, 8.58);
    addPlainBox(0.18, 0.26, 0.18, lanternGlowMat, lx, 2.52, 8.62);
    addPlainBox(0.22, 0.1, 0.22, brassMat, lx, 2.68, 8.62);
  }

  // Right-Side-Up Arched Forest-Green Ceremonial Canopy Awning (stanchions strictly outside 3.4m steps!)
  const canopyRadius = 1.74;
  const canopyLen = 2.85;
  const canopyBaseY = 2.86;
  const canopyArchGeo = new THREE.CylinderGeometry(
    canopyRadius,
    canopyRadius,
    canopyLen,
    18,
    1,
    true,
    -Math.PI * 0.5,
    Math.PI,
  );
  canopyArchGeo.rotateX(-Math.PI / 2);
  const canopyArch = new THREE.Mesh(canopyArchGeo, canopyMat);
  canopyArch.position.set(-4.0, canopyBaseY, 9.85);
  canopyArch.castShadow = true;
  canopyArch.receiveShadow = true;
  staticPlain.add(canopyArch);

  // Crisp white trim ribs snugly along the outer top curve of the green dome
  for (const rz of [8.55, 9.42, 10.28, 11.27]) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(canopyRadius + 0.015, 0.028, 6, 18, Math.PI),
      limestoneMat,
    );
    rib.position.set(-4.0, canopyBaseY, rz);
    staticPlain.add(rib);
  }

  // Smooth dark-green valance band with slim gold trim line & centered "1651" crest badge
  for (const side of [-1, 1]) {
    addPlainBox(0.06, 0.22, canopyLen, canopyMat, -4.0 + side * canopyRadius, canopyBaseY - 0.11, 9.85);
    addPlainBox(0.07, 0.035, canopyLen + 0.02, brassMat, -4.0 + side * canopyRadius, canopyBaseY - 0.21, 9.85);
  }
  addPlainBox(canopyRadius * 2, 0.2, 0.05, canopyMat, -4.0, canopyBaseY - 0.1, 9.85 + canopyLen * 0.5);
  addPlainBox(canopyRadius * 2 + 0.02, 0.035, 0.06, brassMat, -4.0, canopyBaseY - 0.2, 9.85 + canopyLen * 0.5);
  const crestBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.21), crest1651Mat);
  crestBadge.position.set(-4.0, canopyBaseY - 0.09, 9.85 + canopyLen * 0.5 + 0.035);
  staticPlain.add(crestBadge);

  // Warm recessed underside entry light illuminating the stone steps
  addPlainBox(0.45, 0.06, 0.45, lanternGlowMat, -4.0, canopyBaseY + 0.55, 9.1);

  // 4 Satin-brass stanchion posts strictly outside the 3.4m stair treads (X = -5.74, -2.26)
  const stanchionGeo = new THREE.CylinderGeometry(0.045, 0.055, canopyBaseY - 0.06, 8);
  for (const sx of [-4.0 - canopyRadius, -4.0 + canopyRadius]) {
    for (const sz of [9.05, 11.15]) {
      const post = new THREE.Mesh(stanchionGeo, brassMat);
      post.position.set(sx, (canopyBaseY + 0.06) * 0.5, sz);
      post.castShadow = false;
      staticPlain.add(post);
    }
  }

  // Secondary townhouse Federal doorways & continuous welded handrails
  const secondaryDoors: Array<{ x: number; mat: THREE.Material }> = [
    { x: -9.6, mat: federalCharcoalMat },
    { x: 6.3, mat: heritageGreenDoorMat },
    { x: 9.6, mat: federalCharcoalMat },
  ];
  for (const sd of secondaryDoors) {
    addOutlinedBox(1.85, 0.85, 1.1, limestoneMat, sd.x, 0.425, 8.95, true);
    addOutlinedBox(1.85, 0.42, 0.36, limestoneMat, sd.x, 0.21, 9.68, false);
    addFederalDoorway(sd.x, 0.96, 2.05, sd.mat, false);
    addPlainBox(0.14, 0.22, 0.14, lanternGlowMat, sd.x + 0.72, 2.38, 8.56);
    for (const side of [-1, 1]) {
      const rx = sd.x + side * 0.86;
      addPlainBox(0.05, 0.58, 0.05, ironMat, rx, 1.14, 9.3);
      addPlainBox(0.05, 0.58, 0.05, ironMat, rx, 0.48, 9.78);
      const sRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.83), ironMat);
      sRail.position.set(rx, 1.1, 9.54);
      sRail.rotation.x = 0.72;
      staticPlain.add(sRail);
    }
  }

  // Twin Angled Ceremonial Flagpoles mounted cleanly onto solid stucco wall piers (X = -5.2, -2.8)
  const usFlagTex = createFlagCanvasTexture(true);
  const guestFlagTex = createFlagCanvasTexture(false);
  const animatedFlags: THREE.Mesh[] = [];
  const flagConfigs = [
    { x: -5.2, tex: usFlagTex, phase: 0 },
    { x: -2.8, tex: guestFlagTex, phase: 1.4 },
  ];
  for (const fc of flagConfigs) {
    addPlainBox(0.16, 0.22, 0.1, brassMat, fc.x, 4.95, 8.44);
    const holder = new THREE.Group();
    holder.position.set(fc.x, 4.95, 8.46);
    holder.rotation.x = Math.PI * 0.25;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.45, 8), limestoneMat);
    pole.position.y = 1.22;
    pole.castShadow = false;
    holder.add(pole);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), brassMat);
    finial.position.y = 2.48;
    holder.add(finial);

    const flagGeo = new THREE.PlaneGeometry(1.15, 0.72, 6, 3);
    flagGeo.translate(0.575, 0, 0);
    const flagMesh = new THREE.Mesh(
      flagGeo,
      new THREE.MeshStandardMaterial({
        map: fc.tex,
        roughness: 0.72,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    );
    flagMesh.position.set(0, 2.04, 0);
    flagMesh.rotation.y = Math.PI * 0.5;
    flagMesh.castShadow = false;
    holder.add(flagMesh);
    animatedFlags.push(flagMesh);
    group.add(holder);
  }

  // =========================================================================
  // 4. FRONT DIPLOMATIC PROMENADE, GUARD BOOTH & SECRET SERVICE (Z = 8.4..12.85)
  // =========================================================================
  addPlainBox(35.7, 0.06, 4.45, promenadeMat, 0, 0.03, 10.625, false, 0.35);
  addPlainBox(35.7, 0.12, 0.22, limestoneMat, 0, 0.06, 12.74, false);

  const frontHedgeZones = [
    { x: -13.0, w: 4.8 },
    { x: -6.8, w: 2.0 },
    { x: -1.3, w: 1.8 },
    { x: 2.4, w: 3.4 },
    { x: 7.4, w: 1.6 },
    { x: 12.9, w: 4.8 },
  ];
  // Front areaway hedges + real low black wrought-iron areaway fences (0.06m in front of hedge bed)
  const picketXs: number[] = [];
  for (const hz of frontHedgeZones) {
    addPlainBox(hz.w, 0.42, 0.72, hedgeMat, hz.x, 0.24, 8.92, false);
    const fenceZ = 9.34;
    addPlainBox(hz.w + 0.08, 0.045, 0.045, ironMat, hz.x, 0.74, fenceZ, false);
    addPlainBox(hz.w + 0.08, 0.045, 0.045, ironMat, hz.x, 0.22, fenceZ, false);
    for (let px = hz.x - hz.w * 0.5 + 0.12; px <= hz.x + hz.w * 0.5 - 0.1; px += 0.24) {
      picketXs.push(px);
    }
  }
  const picketInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.014, 0.016, 0.72, 6),
    ironMat,
    picketXs.length,
  );
  for (let i = 0; i < picketXs.length; i++) {
    dummy.position.set(picketXs[i]!, 0.42, 9.34);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    picketInst.setMatrixAt(i, dummy.matrix);
  }
  picketInst.castShadow = false;
  picketInst.instanceMatrix.needsUpdate = true;
  group.add(picketInst);

  // 2 Limestone rectangular flower planters along outer promenade (lush leafy mounds + varied blooms)
  const floralBlushPoses: Array<{ x: number; y: number; z: number; s: number }> = [];
  const floralIvoryPoses: Array<{ x: number; y: number; z: number; s: number }> = [];
  const floralLavenderPoses: Array<{ x: number; y: number; z: number; s: number }> = [];
  const floralLeafMoundPoses: Array<{ x: number; y: number; z: number; s: number }> = [];

  for (const px of [-7.8, 0.4]) {
    addOutlinedBox(1.5, 0.48, 0.65, limestoneMat, px, 0.27, 11.75, false);
    addPlainBox(1.32, 0.4, 0.48, soilMat, px, 0.33, 11.75, false);
    for (let i = 0; i < 5; i++) {
      const mx = px - 0.5 + i * 0.25;
      const mz = 11.75 + ((i % 2) - 0.5) * 0.08;
      floralLeafMoundPoses.push({ x: mx, y: 0.58, z: mz, s: 0.16 + (i % 2) * 0.03 });
      floralBlushPoses.push({ x: mx - 0.05, y: 0.72 + (i % 3) * 0.02, z: mz - 0.04, s: 0.075 });
      floralIvoryPoses.push({ x: mx + 0.06, y: 0.74 + ((i + 1) % 2) * 0.025, z: mz + 0.05, s: 0.065 });
    }
  }

  // Modern Illuminated Anti-Ram Curb Bollards (brushed steel + charcoal cap + LED ring)
  const bollardCount = 19;
  const bollardInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.82, 10),
    bollardMat,
    bollardCount,
  );
  const bollardCapInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.07, 10),
    ironMat,
    bollardCount,
  );
  const bollardLedInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.114, 0.114, 0.045, 10),
    bollardLedMat,
    bollardCount,
  );
  for (let i = 0; i < bollardCount; i++) {
    const bxPos = -16.8 + i * 1.86;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(bxPos, 0.43, 12.45);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bxPos, 0.87, 12.45);
    dummy.updateMatrix();
    bollardCapInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bxPos, 0.79, 12.45);
    dummy.updateMatrix();
    bollardLedInst.setMatrixAt(i, dummy.matrix);
  }
  for (const inst of [bollardInst, bollardCapInst, bollardLedInst]) {
    inst.castShadow = false;
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // Curved Twin-Arm Double-Globe Street Lamps (width = 0.65m, separated globes at X = ±0.32m)
  for (const lx of [-16.9, 16.9]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.25, 8), ironMat);
    post.position.set(lx, 1.66, 12.15);
    staticPlain.add(post);
    addPlainBox(0.65, 0.06, 0.06, ironMat, lx, 3.28, 12.15);
    for (const gx of [-0.32, 0.32]) {
      addPlainBox(0.045, 0.16, 0.045, ironMat, lx + gx, 3.36, 12.15);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), lanternGlowMat);
      globe.position.set(lx + gx, 3.55, 12.15);
      globe.castShadow = false;
      staticPlain.add(globe);
    }
  }

  // Compact White Secret Service Guard Booth (X = +2.2, Z = +10.8) — Enclosed 4-Pane Panoramic Glass
  const bx = 2.2;
  const bz = 10.8;
  addOutlinedBox(1.85, 0.14, 1.85, limestoneMat, bx, 0.09, bz, false);
  addPlainBox(1.66, 0.88, 0.12, limestoneMat, bx, 0.6, bz + 0.78);
  addPlainBox(1.66, 0.88, 0.12, limestoneMat, bx, 0.6, bz - 0.78);
  addPlainBox(0.12, 0.88, 1.44, limestoneMat, bx - 0.78, 0.6, bz);
  addPlainBox(0.12, 0.88, 0.62, limestoneMat, bx + 0.78, 0.6, bz - 0.42);
  // Crisp dark-charcoal corner mullions + horizontal sill/header bars
  for (const cx of [-0.78, 0.78]) {
    for (const cz of [-0.78, 0.78]) {
      addPlainBox(0.14, 1.15, 0.14, ironMat, bx + cx, 1.62, bz + cz);
    }
  }
  addPlainBox(1.66, 0.06, 0.12, ironMat, bx, 1.07, bz + 0.78);
  addPlainBox(1.66, 0.06, 0.12, ironMat, bx, 1.07, bz - 0.78);
  addPlainBox(0.12, 0.06, 1.66, ironMat, bx - 0.78, 1.07, bz);
  addPlainBox(0.12, 0.06, 1.66, ironMat, bx + 0.78, 1.07, bz);
  addPlainBox(1.66, 0.06, 0.12, ironMat, bx, 2.16, bz + 0.78);
  addPlainBox(1.66, 0.06, 0.12, ironMat, bx, 2.16, bz - 0.78);
  addPlainBox(0.12, 0.06, 1.66, ironMat, bx - 0.78, 2.16, bz);
  addPlainBox(0.12, 0.06, 1.66, ironMat, bx + 0.78, 2.16, bz);

  // 4 Flush Tinted Panoramic Glass Panes (opaque enough to read clearly, officer visible inside)
  addPlainBox(1.42, 1.04, 0.04, hollowGlassMat, bx, 1.62, bz + 0.8);
  addPlainBox(1.42, 1.04, 0.04, hollowGlassMat, bx, 1.62, bz - 0.8);
  addPlainBox(0.04, 1.04, 1.42, hollowGlassMat, bx - 0.8, 1.62, bz);
  addPlainBox(0.04, 1.04, 1.42, hollowGlassMat, bx + 0.8, 1.62, bz);

  // Interior desk + dual angled glowing blue security monitors
  addPlainBox(1.36, 0.06, 0.36, teakMat, bx, 0.96, bz + 0.54);
  for (const mxOff of [-0.3, 0.3]) {
    const mon = new THREE.Group();
    mon.position.set(bx + mxOff, 1.16, bz + 0.56);
    mon.rotation.y = mxOff < 0 ? 0.22 : -0.22;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.04), ironMat);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.045), monitorScreenMat);
    screen.position.z = -0.008;
    mon.add(frame, screen);
    staticPlain.add(mon);
  }
  // Louvered AC condenser on booth side + PTZ security dome camera on roof corner
  addPlainBox(0.16, 0.44, 0.52, zincCapMat, bx - 0.92, 0.62, bz);
  addPlainBox(0.04, 0.34, 0.42, ironMat, bx - 0.99, 0.62, bz);
  const boothCam = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), ironMat);
  boothCam.position.set(bx - 0.88, 2.24, bz + 0.88);
  staticPlain.add(boothCam);

  addOutlinedBox(2.05, 0.12, 2.05, limestoneMat, bx, 2.24, bz, true);
  const boothRoof = new THREE.Mesh(new THREE.ConeGeometry(1.42, 0.68, 4), slateMat);
  boothRoof.rotation.y = Math.PI * 0.25;
  boothRoof.position.set(bx, 2.64, bz);
  boothRoof.castShadow = true;
  addInkOutline(boothRoof, 30);
  staticOutlined.add(boothRoof);

  const boothOfficer = buildSeatedBoothOfficer();
  boothOfficer.position.set(bx, 0.16, bz - 0.12);
  group.add(boothOfficer);

  const armedGuard = buildArmedTacticalGuard();
  armedGuard.group.position.set(-1.75, 0.06, 10.65);
  armedGuard.group.rotation.y = 0.22;
  group.add(armedGuard.group);

  // =========================================================================
  // 5. PRIVATE ENCLOSED BRICK REAR COURTYARD GARDEN (X in [-15.6..+15.6], Z in [-12.2..+0.4])
  // =========================================================================
  // Rear Garden Veranda / Covered Limestone Terrace Porch on Main Blair House (X = -4.0, Z = +0.4..-1.15)
  addOutlinedBox(5.2, 0.65, 1.65, limestoneMat, -4.0, 0.325, -0.42, true);
  addOutlinedBox(3.4, 0.42, 0.36, limestoneMat, -4.0, 0.21, -1.4, false);
  addOutlinedBox(3.4, 0.21, 0.36, limestoneMat, -4.0, 0.105, -1.72, false);
  for (const cx of [-6.2, -5.0, -3.0, -1.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.85, 12), limestoneMat);
    col.position.set(cx, 2.08, -1.08);
    col.castShadow = true;
    staticPlain.add(col);
  }
  // Molded white entablature cornice & roof balustrade rail
  addOutlinedBox(5.4, 0.28, 1.75, limestoneMat, -4.0, 3.64, -0.45, true);
  addOutlinedBox(5.4, 0.12, 0.14, limestoneMat, -4.0, 4.18, -1.24, false);
  for (let i = 0; i < 9; i++) {
    addPlainBox(0.1, 0.42, 0.1, limestoneMat, -6.4 + i * 0.6, 3.96, -1.24);
  }
  // Glazed white-muntined French double doors & hanging warm porch lantern
  addPlainBox(2.2, 2.45, 0.12, glassMat, -4.0, 1.88, 0.38);
  addPlainBox(0.1, 2.45, 0.14, limestoneMat, -4.0, 1.88, 0.37);
  addPlainBox(0.18, 0.24, 0.18, lanternGlowMat, -4.0, 3.24, -0.65);

  // Two Wrought-Iron Bistro Cafe Tables & Chairs seated flush on open flagstone terrace (Y = 0.06m)
  for (const tx of [-9.6, -7.4]) {
    const tz = -1.45;
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 14), ironMat);
    tblTop.position.set(tx, 0.8, tz);
    const tblPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.7, 8), ironMat);
    tblPedestal.position.set(tx, 0.43, tz);
    const tblFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.04, 12), ironMat);
    tblFoot.position.set(tx, 0.08, tz);
    staticPlain.add(tblTop, tblPedestal, tblFoot);
    for (const side of [-1, 1]) {
      const cx = tx + side * 0.64;
      addPlainBox(0.36, 0.04, 0.36, ironMat, cx, 0.48, tz);
      addPlainBox(0.36, 0.4, 0.04, ironMat, cx, 0.68, tz + side * 0.16);
      for (const lx of [-0.14, 0.14]) {
        for (const lz of [-0.14, 0.14]) {
          addPlainBox(0.035, 0.42, 0.035, ironMat, cx + lx, 0.27, tz + lz);
        }
      }
    }
  }

  // Walled Brick Enclosure (Flemish-bond brick texture) + Limestone Coping & Pilasters + Garden Lanterns
  addOutlinedBox(31.2, 0.45, 0.42, limestoneMat, 0, 0.225, -12.15, true);
  addOutlinedBox(31.2, 2.05, 0.34, brickMat, 0, 1.475, -12.15, true, 0.45);
  addOutlinedBox(31.4, 0.14, 0.46, limestoneMat, 0, 2.57, -12.15, false);

  for (const side of [-1, 1]) {
    const wx = side * 15.45;
    addOutlinedBox(0.42, 0.45, 12.6, limestoneMat, wx, 0.225, -5.9, true);
    addOutlinedBox(0.34, 2.05, 12.6, brickMat, wx, 1.475, -5.9, true, 0.45);
    addOutlinedBox(0.46, 0.14, 12.7, limestoneMat, wx, 2.57, -5.9, false);
  }
  const pilasterXs = [-15.45, -10.3, -5.1, 0.0, 5.1, 10.3, 15.45];
  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i]!;
    addOutlinedBox(0.56, 2.66, 0.56, brickMat, px, 1.33, -12.15, true, 0.45);
    addOutlinedBox(0.66, 0.14, 0.66, limestoneMat, px, 2.72, -12.15, false);
    if (i % 2 === 1) {
      addPlainBox(0.24, 0.3, 0.24, lanternGlowMat, px, 2.94, -12.15);
      addPlainBox(0.28, 0.08, 0.28, ironMat, px, 3.12, -12.15);
    }
  }

  // White Painted Wooden Wall Trellises along Rear Brick Wall
  for (const tx of [-12.8, -7.7, -2.5, 2.5, 7.7, 12.8]) {
    addPlainBox(1.8, 1.65, 0.04, limestoneMat, tx, 1.45, -11.94);
    addPlainBox(1.64, 1.48, 0.05, brickMat, tx, 1.45, -11.93, false, 0.45);
    for (let g = -2; g <= 2; g++) {
      addPlainBox(0.05, 1.56, 0.06, limestoneMat, tx + g * 0.36, 1.45, -11.92);
    }
  }

  // Clustered Vertical & Draping Organic Wall Ivy Patches (paired with trellises)
  const ivyPoses: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
  const rearClusters = [-13.2, -8.4, -3.1, 2.8, 7.9, 12.6];
  for (let c = 0; c < rearClusters.length; c++) {
    const cx = rearClusters[c]!;
    for (let k = 0; k < 6; k++) {
      ivyPoses.push({
        x: cx + ((k % 3) - 1) * 0.42 + (k - 2.5) * 0.08,
        y: 0.75 + k * 0.34,
        z: -11.88,
        sx: 0.38 + (k % 2) * 0.14,
        sy: 0.36 + ((k + c) % 3) * 0.1,
        sz: 0.24,
      });
    }
  }
  const sideClusters = [-9.8, -5.8, -2.1];
  for (let c = 0; c < sideClusters.length; c++) {
    const cz = sideClusters[c]!;
    for (const side of [-1, 1]) {
      // Slim white vertical wooden trellis on side brick walls
      addPlainBox(0.04, 1.6, 1.35, limestoneMat, side * 15.26, 1.4, cz);
      for (let k = 0; k < 5; k++) {
        ivyPoses.push({
          x: side * 15.16,
          y: 0.72 + k * 0.4,
          z: cz + ((k % 3) - 1) * 0.35,
          sx: 0.24,
          sy: 0.34 + (k % 2) * 0.12,
          sz: 0.36 + ((k + c) % 3) * 0.1,
        });
      }
    }
  }
  const ivyInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.0, 1), ivyMat, ivyPoses.length);
  for (let i = 0; i < ivyPoses.length; i++) {
    const ip = ivyPoses[i]!;
    dummy.position.set(ip.x, ip.y, ip.z);
    dummy.scale.set(ip.sx, ip.sy, ip.sz);
    dummy.rotation.set(0, i * 0.85, 0);
    dummy.updateMatrix();
    ivyInst.setMatrixAt(i, dummy.matrix);
  }
  ivyInst.castShadow = false;
  ivyInst.instanceMatrix.needsUpdate = true;
  group.add(ivyInst);

  // Formal Courtyard Flagstone Paving & 4 Parterre Garden Quadrants
  addPlainBox(30.4, 0.06, 12.2, courtyardStoneMat, 0, 0.03, -5.9, false, 0.35);

  const quadPositions = [
    { x: -6.2, z: -4.6, w: 10.0, d: 2.6 },
    { x: 9.2, z: -4.6, w: 8.0, d: 2.6 },
    { x: -6.2, z: -9.3, w: 10.0, d: 3.2 },
    { x: 9.2, z: -9.3, w: 8.0, d: 3.2 },
  ];
  for (let qIdx = 0; qIdx < quadPositions.length; qIdx++) {
    const q = quadPositions[qIdx]!;
    // Raised Limestone Curbing (0.16m tall) around quadrant
    addPlainBox(q.w + 0.24, 0.16, 0.14, limestoneMat, q.x, 0.11, q.z + q.d * 0.5 + 0.05);
    addPlainBox(q.w + 0.24, 0.16, 0.14, limestoneMat, q.x, 0.11, q.z - q.d * 0.5 - 0.05);
    addPlainBox(0.14, 0.16, q.d, limestoneMat, q.x - q.w * 0.5 - 0.05, 0.11, q.z);
    addPlainBox(0.14, 0.16, q.d, limestoneMat, q.x + q.w * 0.5 + 0.05, 0.11, q.z);

    // Manicured Emerald Lawn
    addPlainBox(q.w, 0.05, q.d, lawnMat, q.x, 0.08, q.z, false);

    // Continuous Clipped Boxwood Hedge Border
    addPlainBox(q.w - 0.1, 0.34, 0.3, hedgeMat, q.x, 0.25, q.z + q.d * 0.5 - 0.18, false);
    addPlainBox(q.w - 0.1, 0.34, 0.3, hedgeMat, q.x, 0.25, q.z - q.d * 0.5 + 0.18, false);
    addPlainBox(0.3, 0.34, q.d - 0.1, hedgeMat, q.x - q.w * 0.5 + 0.18, 0.25, q.z, false);
    addPlainBox(0.3, 0.34, q.d - 0.1, hedgeMat, q.x + q.w * 0.5 - 0.18, 0.25, q.z, false);

    // Carved Limestone Pedestal Urn + Clipped Boxwood Ball at Center of Quadrant
    const urnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.42, 12), limestoneMat);
    urnBase.position.set(q.x, 0.31, q.z);
    const urnBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.18, 0.24, 14), limestoneMat);
    urnBowl.position.set(q.x, 0.62, q.z);
    const urnBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), hedgeMat);
    urnBall.position.set(q.x, 0.92, q.z);
    staticPlain.add(urnBase, urnBowl, urnBall);

    // Corner Ornamental Perennial Beds (Dark Soil + Leafy Mounds + Irregular Tiny Blooms)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const bxPos = q.x + sx * (q.w * 0.5 - 1.05);
        const bzPos = q.z + sz * (q.d * 0.5 - 0.72);
        addPlainBox(1.15, 0.06, 0.62, soilMat, bxPos, 0.12, bzPos);
        floralLeafMoundPoses.push({ x: bxPos - 0.24, y: 0.2, z: bzPos - 0.04, s: 0.22 });
        floralLeafMoundPoses.push({ x: bxPos + 0.24, y: 0.2, z: bzPos + 0.04, s: 0.21 });
        for (let f = 0; f < 6; f++) {
          const fxOff = ((f * 7) % 5 - 2) * 0.18;
          const fzOff = ((f * 3) % 3 - 1) * 0.12;
          const target =
            (f + qIdx) % 3 === 0
              ? floralBlushPoses
              : (f + qIdx) % 3 === 1
                ? floralIvoryPoses
                : floralLavenderPoses;
          target.push({
            x: bxPos + fxOff,
            y: 0.31 + (f % 3) * 0.035,
            z: bzPos + fzOff,
            s: 0.065 + (f % 3) * 0.02,
          });
        }
      }
    }
  }

  // Instanced Multi-Sphere Floral Clusters & Leafy Mounds (Zero blocky/egg rows!)
  const floralGeo = new THREE.IcosahedronGeometry(1.0, 1);
  const addFloralInst = (poses: Array<{ x: number; y: number; z: number; s: number }>, mat: THREE.Material) => {
    if (poses.length === 0) return;
    const inst = new THREE.InstancedMesh(floralGeo, mat, poses.length);
    for (let i = 0; i < poses.length; i++) {
      const p = poses[i]!;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(p.s * 1.15, p.s * 0.85, p.s * 1.15);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.castShadow = false;
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };
  addFloralInst(floralLeafMoundPoses, hedgeMat);
  addFloralInst(floralBlushPoses, flowerBlushMat);
  addFloralInst(floralIvoryPoses, flowerIvoryMat);
  addFloralInst(floralLavenderPoses, flowerLavenderMat);

  // Sculpted 3-Tier Neoclassical Marble Fountain (X = +2.0, Z = -6.0)
  const fx = 2.0;
  const fz = -6.0;
  const plinthRing = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, 0.1, 24), limestoneMat);
  plinthRing.position.set(fx, 0.08, fz);
  addInkOutline(plinthRing, 30);
  staticOutlined.add(plinthRing);

  // Outer Molded Basin Rim (0.55m high, hollow torus coping + wall ring)
  const basinWall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.98, 2.04, 0.52, 24, 1, true),
    limestoneMat,
  );
  basinWall.position.set(fx, 0.34, fz);
  staticPlain.add(basinWall);

  const basinCoping = new THREE.Mesh(new THREE.TorusGeometry(1.96, 0.14, 10, 28), limestoneMat);
  basinCoping.rotation.x = Math.PI / 2;
  basinCoping.position.set(fx, 0.56, fz);
  staticPlain.add(basinCoping);

  // Recessed Deep-Teal Water Basin + Concentric Ripple Rings
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(1.88, 24), waterMat);
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.set(fx, 0.44, fz);
  staticPlain.add(waterDisc);

  for (const rRad of [0.68, 1.24]) {
    const ripple = new THREE.Mesh(new THREE.RingGeometry(rRad, rRad + 0.035, 24), waterSprayMat);
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(fx, 0.45, fz);
    staticPlain.add(ripple);
  }

  // Tier 1 & 2 Fluted Central Pedestals + Wide Catch Bowl (Y = 1.25m) + Finial Spout & Spray
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 0.72, 14), limestoneMat);
  ped1.position.set(fx, 0.52, fz);
  const bowlLower = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.42, 0.24, 18), limestoneMat);
  bowlLower.position.set(fx, 0.94, fz);
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.48, 12), limestoneMat);
  ped2.position.set(fx, 1.16, fz);
  const bowlUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.24, 0.2, 16), limestoneMat);
  bowlUpper.position.set(fx, 1.44, fz);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.28, 10), limestoneMat);
  spout.position.set(fx, 1.64, fz);
  const waterJet = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 10), waterSprayMat);
  waterJet.position.set(fx, 1.98, fz);
  staticPlain.add(ped1, bowlLower, ped2, bowlUpper, spout, waterJet);

  // 3 Classic Teak-and-Iron Garden Benches
  const benchCoords = [
    { x: -1.6, z: -6.0, rotY: Math.PI * 0.5 },
    { x: 5.6, z: -6.0, rotY: -Math.PI * 0.5 },
    { x: 2.0, z: -10.8, rotY: 0 },
  ];
  for (const bc of benchCoords) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bc.x, 0.06, bc.z);
    bGroup.rotation.y = bc.rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.48), teakMat);
    seat.position.y = 0.42;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.08), teakMat);
    back.position.set(0, 0.68, -0.2);
    for (const lx of [-0.62, 0.62]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.46), ironMat);
      leg.position.set(lx, 0.21, 0);
      bGroup.add(leg);
    }
    bGroup.add(seat, back);
    staticPlain.add(bGroup);
  }

  // 4 Lush Multi-Cluster Stylized Round Courtyard Trees (castShadow = false, no outlines)
  const treeCoords = [
    [-12.9, -2.1],
    [-12.9, -9.9],
    [13.3, -2.1],
    [13.3, -9.9],
  ] as const;
  for (const [tx, tz] of treeCoords) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.85, 7), trunkMat);
    trunk.position.set(tx, 0.96, tz);
    trunk.castShadow = false;
    staticPlain.add(trunk);

    const puffOffsets = [
      [0, 2.35, 0, 1.15],
      [-0.55, 2.05, 0.35, 0.85],
      [0.52, 2.1, -0.32, 0.88],
    ] as const;
    for (const [ox, oy, oz, rad] of puffOffsets) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), canopyTreeMat);
      puff.position.set(tx + ox, oy, tz + oz);
      puff.castShadow = false;
      staticPlain.add(puff);
    }
  }

  // Batch static geometry for < 24 draw calls total
  optimizeStaticGroup(staticOutlined);
  optimizeStaticGroup(staticPlain);
  group.add(staticOutlined, staticPlain);

  const update = (elapsed: number): void => {
    for (let i = 0; i < animatedFlags.length; i++) {
      const flag = animatedFlags[i]!;
      const phase = flagConfigs[i]!.phase;
      flag.rotation.z = Math.sin(elapsed * 3.1 + phase) * 0.08;
      flag.rotation.y = Math.PI * 0.5 + Math.cos(elapsed * 2.4 + phase) * 0.09;
    }
    armedGuard.upperBody.rotation.y = Math.sin(elapsed * 0.85) * 0.28;
  };

  group.userData['onUpdate'] = update;

  return { group, update };
}
