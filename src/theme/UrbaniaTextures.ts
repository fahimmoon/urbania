import * as THREE from 'three';

export interface UrbaniaTextureSet {
  limestoneAshlar: THREE.CanvasTexture;
  limestoneAshlarBump: THREE.CanvasTexture;
  historicBrick: THREE.CanvasTexture;
  historicBrickBump: THREE.CanvasTexture;
  slateShingles: THREE.CanvasTexture;
  slateShinglesBump: THREE.CanvasTexture;
  verdigrisCopper: THREE.CanvasTexture;
  verdigrisCopperBump: THREE.CanvasTexture;
  asphaltAggregate: THREE.CanvasTexture;
  asphaltAggregateBump: THREE.CanvasTexture;
  sidewalkPavers: THREE.CanvasTexture;
  sidewalkPaversBump: THREE.CanvasTexture;
  meadowGrass: THREE.CanvasTexture;
  reflectiveGlass: THREE.CanvasTexture;
  waterSurfaceBump: THREE.CanvasTexture;
}

let cachedSet: UrbaniaTextureSet | null = null;

function finalizeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function buildLimestoneAshlar(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, ctx] = makeCanvas(256, 256);
  const [b, bctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#ddd6ca';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 256, 256);

  const tones = ['#f2eee6', '#ebe6dc', '#f6f3ec', '#efeae0'];
  const rows = 8;
  const cols = 4;
  const rowH = 256 / rows;
  const colW = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = tones[(r * 3 + col * 5 + 16) % tones.length]!;
      ctx.fillRect(col * colW + shift + 1, r * rowH + 1, colW - 2, rowH - 2);
      bctx.fillStyle = '#e8e8e8';
      bctx.fillRect(col * colW + shift + 1.5, r * rowH + 1.5, colW - 3, rowH - 3);
    }
  }
  // Fine stone grain
  for (let i = 0; i < 650; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(60,52,44,0.04)';
    ctx.fillRect(gx, gy, 2, 2);
  }
  return [finalizeTex(c, true), finalizeTex(b, false)];
}

function buildHistoricBrick(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, ctx] = makeCanvas(256, 256);
  const [b, bctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d9d0c1';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 256, 256);

  const tones = ['#b05742', '#9e4b38', '#be6650', '#aa523e'];
  const rows = 16;
  const rowH = 256 / rows;
  const mortar = 2.4;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -18;
    let idx = r * 7;
    while (x < 256) {
      const bw = idx % 2 === 1 ? 22 : 42;
      ctx.fillStyle = tones[(idx * 3 + r) % tones.length]!;
      ctx.fillRect(x + mortar * 0.5, r * rowH + mortar * 0.5, bw - mortar, rowH - mortar);
      bctx.fillStyle = '#efefef';
      bctx.fillRect(x + mortar * 0.5, r * rowH + mortar * 0.5, bw - mortar, rowH - mortar);
      x += bw;
      idx++;
    }
  }
  return [finalizeTex(c, true), finalizeTex(b, false)];
}

function buildSlateShingles(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, ctx] = makeCanvas(256, 256);
  const [b, bctx] = makeCanvas(256, 256);
  const tones = ['#46515e', '#4e5a68', '#3e4854', '#495563'];
  const rows = 12;
  const cols = 8;
  const rowH = 256 / rows;
  const colW = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = tones[(r * 5 + col * 3 + 16) % tones.length]!;
      ctx.fillRect(col * colW + shift, r * rowH, colW, rowH);
      ctx.strokeStyle = 'rgba(22, 26, 32, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(col * colW + shift, r * rowH, colW, rowH);

      bctx.fillStyle = '#d8d8d8';
      bctx.fillRect(col * colW + shift + 1, r * rowH + 1, colW - 2, rowH - 3);
      bctx.fillStyle = '#707070';
      bctx.fillRect(col * colW + shift, (r + 1) * rowH - 2, colW, 2);
    }
  }
  return [finalizeTex(c, true), finalizeTex(b, false)];
}

function buildVerdigrisCopper(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, ctx] = makeCanvas(256, 256);
  const [b, bctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#6ea89b';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, 256, 256);

  const panels = 8;
  const pw = 256 / panels;
  const tones = ['#6ea89b', '#629b8e', '#7ab4a7', '#68a295'];
  for (let p = 0; p < panels; p++) {
    ctx.fillStyle = tones[p % tones.length]!;
    ctx.fillRect(p * pw + 2, 0, pw - 4, 256);
    ctx.fillStyle = '#4e8377';
    ctx.fillRect(p * pw, 0, 2.5, 256);
    bctx.fillStyle = '#ffffff';
    bctx.fillRect(p * pw, 0, 3, 256);
  }
  // Subtle patina mottling
  for (let i = 0; i < 180; i++) {
    const px = (i * 59) % 256;
    const py = (i * 113) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(210, 240, 232, 0.08)' : 'rgba(42, 74, 68, 0.08)';
    ctx.beginPath();
    ctx.arc(px, py, 6 + (i % 8), 0, Math.PI * 2);
    ctx.fill();
  }
  return [finalizeTex(c, true), finalizeTex(b, false)];
}

function buildAsphaltAggregate(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, ctx] = makeCanvas(256, 256);
  const [b, bctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#4a5058';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#b0b0b0';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = (i * 67 + (i >> 3) * 19) % 256;
    const y = (i * 131 + (i >> 4) * 29) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(24,28,32,0.09)';
    ctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = i % 2 === 0 ? '#dadada' : '#858585';
    bctx.fillRect(x, y, 2, 2);
  }
  return [finalizeTex(c, true), finalizeTex(b, false)];
}

function buildSidewalkPavers(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, ctx] = makeCanvas(256, 256);
  const [b, bctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b9b0a2';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#7c7c7c';
  bctx.fillRect(0, 0, 256, 256);

  const tones = ['#e2dbd0', '#dad2c5', '#e8e2d8', '#dfd8cc'];
  const rows = 6;
  const cols = 6;
  const rowH = 256 / rows;
  const colW = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = tones[(r * 3 + col * 5 + 24) % tones.length]!;
      ctx.fillRect(col * colW + shift + 1.5, r * rowH + 1.5, colW - 3, rowH - 3);
      bctx.fillStyle = '#ebebeb';
      bctx.fillRect(col * colW + shift + 1.5, r * rowH + 1.5, colW - 3, rowH - 3);
    }
  }
  return [finalizeTex(c, true), finalizeTex(b, false)];
}

function buildMeadowGrass(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#8ab86b';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 220; i++) {
    const x = (i * 53 + 17) % 256;
    const y = (i * 97 + 29) % 256;
    const rad = 12 + (i % 18);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(149,194,117,0.16)' : 'rgba(110,158,82,0.14)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(c, true, 64, 64);
}

function buildReflectiveGlass(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 192);
  const grad = ctx.createLinearGradient(0, 0, 128, 192);
  grad.addColorStop(0, '#2e4c64');
  grad.addColorStop(0.5, '#3d6382');
  grad.addColorStop(1, '#4a7494');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 192);

  ctx.fillStyle = 'rgba(220, 240, 255, 0.32)';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(48, 0);
  ctx.lineTo(0, 82);
  ctx.lineTo(0, 44);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(220, 240, 255, 0.2)';
  ctx.beginPath();
  ctx.moveTo(78, 0);
  ctx.lineTo(100, 0);
  ctx.lineTo(0, 172);
  ctx.lineTo(0, 138);
  ctx.closePath();
  ctx.fill();
  return finalizeTex(c, true);
}

function buildWaterSurfaceBump(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    const cx = (i * 71) % 256;
    const cy = (i * 113) % 256;
    const r = 14 + (i % 16);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(240,240,240,0.22)' : 'rgba(50,50,50,0.18)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finalizeTex(c, false, 2, 2);
}

/**
 * Returns the cached singleton set of procedural PBR color + bump textures.
 * Zero per-building duplication and zero per-frame allocations.
 */
export function getUrbaniaTextures(): UrbaniaTextureSet {
  if (cachedSet) return cachedSet;
  const [limestoneAshlar, limestoneAshlarBump] = buildLimestoneAshlar();
  const [historicBrick, historicBrickBump] = buildHistoricBrick();
  const [slateShingles, slateShinglesBump] = buildSlateShingles();
  const [verdigrisCopper, verdigrisCopperBump] = buildVerdigrisCopper();
  const [asphaltAggregate, asphaltAggregateBump] = buildAsphaltAggregate();
  const [sidewalkPavers, sidewalkPaversBump] = buildSidewalkPavers();
  cachedSet = {
    limestoneAshlar,
    limestoneAshlarBump,
    historicBrick,
    historicBrickBump,
    slateShingles,
    slateShinglesBump,
    verdigrisCopper,
    verdigrisCopperBump,
    asphaltAggregate,
    asphaltAggregateBump,
    sidewalkPavers,
    sidewalkPaversBump,
    meadowGrass: buildMeadowGrass(),
    reflectiveGlass: buildReflectiveGlass(),
    waterSurfaceBump: buildWaterSurfaceBump(),
  };
  return cachedSet;
}

/**
 * Gently scrolls the shared water bump map for live shimmering pools/fountains
 * at zero extra draw calls.
 */
export function updateUrbaniaWaterTexture(dt: number): void {
  if (!cachedSet) return;
  cachedSet.waterSurfaceBump.offset.x = (cachedSet.waterSurfaceBump.offset.x + dt * 0.04) % 1;
  cachedSet.waterSurfaceBump.offset.y = (cachedSet.waterSurfaceBump.offset.y + dt * 0.025) % 1;
}
