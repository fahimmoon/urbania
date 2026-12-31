import * as THREE from 'three';
import {
  buildArmedTacticalGuard,
  buildSeatedBoothOfficer,
} from '../characters/TacticalGuardFactory';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import {
  CODE_C_L1_DOOR,
  createCodeCAirlinerAircraft,
} from '../vehicles/CodeCAirlinerAircraft';
import { createAirportAirbaseHq } from './AirportAirbaseHqBuilder';
import { createAirportAirfield } from './AirportAirfieldBuilder';
import { createAirportArffSecurity } from './AirportArffSecurityBuilder';
import { createAirportVipTerminal } from './AirportVipTerminalBuilder';

export type TerminalLightingMode = 'day' | 'evening';

export interface AirportTerminalController {
  setLightingMode(mode: TerminalLightingMode): void;
  getLightingMode(): TerminalLightingMode;
  setJetBridgesExtended(extended: boolean): void;
  isJetBridgesExtended(): boolean;
  update(dt: number): void;
}

export interface AirportTerminalInstance {
  group: THREE.Group;
  controller: AirportTerminalController;
}

const Z_OFFSET = 14.0;

// ---------------------------------------------------------------------------
// Module-Level Cached Procedural PBR Texture Library
// ---------------------------------------------------------------------------
let cachedRoofColor: THREE.CanvasTexture | null = null;
let cachedRoofBump: THREE.CanvasTexture | null = null;
let cachedApronColor: THREE.CanvasTexture | null = null;
let cachedApronBump: THREE.CanvasTexture | null = null;
let cachedApronRough: THREE.CanvasTexture | null = null;
let cachedPaverColor: THREE.CanvasTexture | null = null;
let cachedPaverBump: THREE.CanvasTexture | null = null;
let cachedRollUpColor: THREE.CanvasTexture | null = null;
let cachedRollUpBump: THREE.CanvasTexture | null = null;
let cachedSignTex: THREE.CanvasTexture | null = null;
let cachedFidsTex: THREE.CanvasTexture | null = null;
let cachedHvacTex: THREE.CanvasTexture | null = null;
let cachedChevronTex: THREE.CanvasTexture | null = null;
let cachedConcreteColor: THREE.CanvasTexture | null = null;
let cachedConcreteBump: THREE.CanvasTexture | null = null;
let cachedConcreteRough: THREE.CanvasTexture | null = null;
let cachedAccordionBump: THREE.CanvasTexture | null = null;
let cachedBogieShadowTex: THREE.CanvasTexture | null = null;
const cachedGateTex = new Map<string, THREE.CanvasTexture>();
const cachedEntranceTex = new Map<string, THREE.CanvasTexture>();
let cachedFlagTex: THREE.CanvasTexture[] | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function getStandingSeamRoofTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedRoofColor && cachedRoofBump) return [cachedRoofColor, cachedRoofBump];
  const [cc, cctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);

  cctx.fillStyle = '#cbd5e1';
  cctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 256, 256);

  // Subtle metallic panel variation + crisp vertical standing seams
  for (let x = 0; x < 256; x += 32) {
    const shade = (x / 32) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(30,41,59,0.045)';
    cctx.fillStyle = shade;
    cctx.fillRect(x, 0, 32, 256);
    // Seam shadow & specular ridge
    cctx.fillStyle = '#8b97a8';
    cctx.fillRect(x, 0, 2, 256);
    cctx.fillStyle = '#e6edf5';
    cctx.fillRect(x + 2, 0, 2, 256);

    bctx.fillStyle = '#f0f0f0';
    bctx.fillRect(x, 0, 3, 256);
    bctx.fillStyle = '#303030';
    bctx.fillRect(x + 3, 0, 1, 256);
  }
  // Horizontal sheet cross-laps
  for (let y = 64; y < 256; y += 64) {
    cctx.fillStyle = 'rgba(71,85,105,0.22)';
    cctx.fillRect(0, y, 256, 2);
    bctx.fillStyle = '#484848';
    bctx.fillRect(0, y, 256, 2);
  }

  cachedRoofColor = new THREE.CanvasTexture(cc);
  cachedRoofColor.colorSpace = THREE.SRGBColorSpace;
  cachedRoofColor.wrapS = THREE.RepeatWrapping;
  cachedRoofColor.wrapT = THREE.RepeatWrapping;
  cachedRoofColor.anisotropy = 4;

  cachedRoofBump = new THREE.CanvasTexture(bc);
  cachedRoofBump.wrapS = THREE.RepeatWrapping;
  cachedRoofBump.wrapT = THREE.RepeatWrapping;
  cachedRoofBump.anisotropy = 4;
  return [cachedRoofColor, cachedRoofBump];
}

function getWeatheredApronTextures(): [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedApronColor && cachedApronBump && cachedApronRough) {
    return [cachedApronColor, cachedApronBump, cachedApronRough];
  }
  const [cc, ctx] = makeCanvas(1024, 512);
  const [bc, bctx] = makeCanvas(512, 256);
  const [rc, rctx] = makeCanvas(512, 256);

  ctx.fillStyle = '#cbd2d9';
  ctx.fillRect(0, 0, 1024, 512);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 512, 256);
  rctx.fillStyle = '#bfbfbf';
  rctx.fillRect(0, 0, 512, 256);

  // Staggered weathered precast concrete apron slabs (#cbd2d9, roughness ~0.75) + joint bump/roughness
  for (let row = 0; row < 8; row++) {
    const sy = row * 64;
    const xOff = (row % 2) * 32;
    for (let col = -1; col < 17; col++) {
      const sx = col * 64 + xOff;
      const hash = ((row * 19 + col * 37) & 15) / 15;
      const tint = Math.round(202 + (hash - 0.5) * 14);
      ctx.fillStyle = `rgb(${tint - 1}, ${tint + 4}, ${tint + 10})`;
      ctx.fillRect(sx + 1, sy + 1, 62, 62);
      const rVal = Math.round(180 + hash * 36);
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rctx.fillRect(sx * 0.5, sy * 0.5, 31, 31);
    }
  }
  // Fine mineral grain & weathering speckles
  for (let i = 0; i < 3600; i++) {
    const gx = (i * 97) % 1024;
    const gy = (i * 61) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,252,244,0.06)' : 'rgba(60,55,48,0.065)';
    ctx.fillRect(gx, gy, 2, 2);
  }
  // Expansion joints
  ctx.strokeStyle = 'rgba(80,76,70,0.34)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 1.5;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y * 0.5); bctx.lineTo(512, y * 0.5); bctx.stroke();
  }
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(x * 0.5, 0); bctx.lineTo(x * 0.5, 256); bctx.stroke();
  }

  // Apron stands aligned to X in [-47, +47] (94m)
  const stands: Array<{ x: number; label: string; isJetBridge: boolean }> = [
    { x: -32.0, label: 'S1', isJetBridge: false },
    { x: -14.0, label: 'G1', isJetBridge: true },
    { x: 0.0, label: 'G2', isJetBridge: true },
    { x: 14.0, label: 'G3', isJetBridge: true },
    { x: 32.0, label: 'S2', isJetBridge: false },
  ];

  for (const st of stands) {
    const cx = ((st.x + 47) / 94) * 1024;

    // Subtle dark rubber tire skid tracks & oil stains leading into stop bar
    const skidGrad = ctx.createRadialGradient(cx, 175, 8, cx, 175, 58);
    skidGrad.addColorStop(0, 'rgba(34, 34, 36, 0.24)');
    skidGrad.addColorStop(0.55, 'rgba(34, 34, 36, 0.10)');
    skidGrad.addColorStop(1, 'rgba(34, 34, 36, 0.0)');
    ctx.fillStyle = skidGrad;
    ctx.fillRect(cx - 60, 110, 120, 140);

    // Subtle glossier oil patch on roughnessMap
    rctx.fillStyle = 'rgba(95, 95, 95, 0.45)';
    rctx.beginPath();
    rctx.ellipse(cx * 0.5, 92, 16, 22, 0, 0, Math.PI * 2);
    rctx.fill();

    // Tire track streaks
    ctx.fillStyle = 'rgba(36,36,38,0.18)';
    ctx.fillRect(cx - 24, 130, 5, 195);
    ctx.fillRect(cx + 19, 130, 5, 195);
    ctx.fillRect(cx - 2, 110, 4, 165);

    // Crisp white safety envelope clearance box
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.92)';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 46, 44, 92, 355);

    // Red-white hatched wingtip danger corners (subtle)
    ctx.strokeStyle = 'rgba(200, 62, 48, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 42, 48, 84, 347);

    // Yellow taxiway lead-in line & calibrated nosewheel stop bars (Z_world = +0.25m -> yPx = 382!)
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, 434);
    ctx.stroke();

    if (st.isJetBridge) {
      // Exact Code C nosewheel stop bar aligned with docked A320 nose gear at Z_world = +0.25m
      ctx.beginPath();
      ctx.moveTo(cx - 24, 382);
      ctx.lineTo(cx + 24, 382);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 16, 356);
      ctx.lineTo(cx + 16, 356);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 22, 368);
      ctx.lineTo(cx + 22, 368);
      ctx.stroke();
    }

    // Bold painted gate/stand badge clearly visible ahead of the nose (yPx = 456)
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cx - 26, 440, 52, 42);
    ctx.strokeStyle = '#1e242b';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 26, 440, 52, 42);
    ctx.fillStyle = '#182436';
    ctx.font = 'bold 28px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.label, cx, 462);
  }

  // Painted red-white airside service road line near concourse wall
  ctx.fillStyle = 'rgba(244,241,234,0.8)';
  ctx.fillRect(0, 32, 1024, 3);
  ctx.fillRect(0, 44, 1024, 3);

  cachedApronColor = new THREE.CanvasTexture(cc);
  cachedApronColor.colorSpace = THREE.SRGBColorSpace;
  cachedApronColor.anisotropy = 4;
  cachedApronBump = new THREE.CanvasTexture(bc);
  cachedApronBump.anisotropy = 4;
  cachedApronRough = new THREE.CanvasTexture(rc);
  cachedApronRough.anisotropy = 4;
  return [cachedApronColor, cachedApronBump, cachedApronRough];
}

function getSidewalkPaverTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedPaverColor && cachedPaverBump) return [cachedPaverColor, cachedPaverBump];
  const [cc, ctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#dcd7ce';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#a0a0a0';
  bctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + off;
      const hash = ((row * 13 + col * 29) & 7) / 7;
      const v = Math.round(212 + (hash - 0.5) * 18);
      ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 6})`;
      ctx.fillRect(x + 2, y + 2, 60, 28);
      bctx.fillStyle = '#b8b8b8';
      bctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  ctx.strokeStyle = 'rgba(105,98,88,0.32)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 2;
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(256, y); bctx.stroke();
  }
  cachedPaverColor = new THREE.CanvasTexture(cc);
  cachedPaverColor.colorSpace = THREE.SRGBColorSpace;
  cachedPaverColor.wrapS = THREE.RepeatWrapping;
  cachedPaverColor.wrapT = THREE.RepeatWrapping;
  cachedPaverColor.repeat.set(14, 1.4);
  cachedPaverColor.anisotropy = 4;

  cachedPaverBump = new THREE.CanvasTexture(bc);
  cachedPaverBump.wrapS = THREE.RepeatWrapping;
  cachedPaverBump.wrapT = THREE.RepeatWrapping;
  cachedPaverBump.repeat.set(14, 1.4);
  return [cachedPaverColor, cachedPaverBump];
}

function getRollUpDoorTextures(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedRollUpColor && cachedRollUpBump) return [cachedRollUpColor, cachedRollUpBump];
  const [cc, ctx] = makeCanvas(128, 128);
  const [bc, bctx] = makeCanvas(128, 128);

  ctx.fillStyle = '#7c8590';
  ctx.fillRect(0, 0, 128, 128);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 128, 128);

  // Horizontal galvanized corrugated slats
  for (let y = 0; y < 114; y += 8) {
    ctx.fillStyle = '#8e97a2';
    ctx.fillRect(0, y, 128, 5);
    ctx.fillStyle = '#525a64';
    ctx.fillRect(0, y + 5, 128, 3);
    bctx.fillStyle = '#d0d0d0';
    bctx.fillRect(0, y, 128, 4);
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, y + 4, 128, 4);
  }
  // Yellow-black bottom safety hazard bar + rubber seal
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 114, 128, 9);
  ctx.fillStyle = '#1d2126';
  for (let x = -12; x < 140; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 123);
    ctx.lineTo(x + 8, 123);
    ctx.lineTo(x + 14, 114);
    ctx.lineTo(x + 6, 114);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#15171a';
  ctx.fillRect(0, 123, 128, 5);
  // Handle recess
  ctx.fillStyle = '#2d333b';
  ctx.fillRect(54, 102, 20, 6);

  cachedRollUpColor = new THREE.CanvasTexture(cc);
  cachedRollUpColor.colorSpace = THREE.SRGBColorSpace;
  cachedRollUpBump = new THREE.CanvasTexture(bc);
  return [cachedRollUpColor, cachedRollUpBump];
}

function getFidsTexture(): THREE.CanvasTexture {
  if (cachedFidsTex) return cachedFidsTex;
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#0d1520';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#1b3656';
  ctx.fillRect(0, 0, 256, 22);
  ctx.fillStyle = '#eab308';
  ctx.font = 'bold 12px Inter, Segoe UI, sans-serif';
  ctx.fillText('DEPARTURES  •  FLIGHT   GATE   STATUS', 10, 15);

  const rows: Array<[string, string, string, string]> = [
    ['PK-301  LHR', 'G1', 'BOARDING', '#38e878'],
    ['PK-785  DXB', 'G2', 'ON TIME', '#68c4ff'],
    ['UA-114  IAD', 'G3', 'FINAL CALL', '#facc15'],
    ['EK-602  SIN', 'G1', '14:40', '#d8e4f0'],
    ['QR-633  DOH', 'G2', '15:15', '#d8e4f0'],
  ];
  ctx.font = 'bold 11px monospace';
  rows.forEach(([flt, gate, st, col], idx) => {
    const ry = 40 + idx * 18;
    ctx.fillStyle = '#09101a';
    ctx.fillRect(6, ry - 12, 244, 15);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(flt, 12, ry);
    ctx.fillStyle = '#eab308';
    ctx.fillText(gate, 134, ry);
    ctx.fillStyle = col;
    ctx.fillText(st, 168, ry);
  });

  cachedFidsTex = new THREE.CanvasTexture(c);
  cachedFidsTex.colorSpace = THREE.SRGBColorSpace;
  return cachedFidsTex;
}

function getHvacGrilleTexture(): THREE.CanvasTexture {
  if (cachedHvacTex) return cachedHvacTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#9aa3ad';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#5c646e';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 120, 120);
  // Louver vents
  ctx.fillStyle = '#2d333b';
  for (let y = 18; y < 110; y += 9) {
    ctx.fillRect(14, y, 100, 4);
  }
  // Access latch seam
  ctx.strokeStyle = '#475059';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 8);
  ctx.lineTo(64, 120);
  ctx.stroke();
  cachedHvacTex = new THREE.CanvasTexture(c);
  cachedHvacTex.colorSpace = THREE.SRGBColorSpace;
  return cachedHvacTex;
}

function getChevronTexture(): THREE.CanvasTexture {
  if (cachedChevronTex) return cachedChevronTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#1d2228';
  for (let x = -128; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x + 16, 128);
    ctx.lineTo(x + 144, 0);
    ctx.lineTo(x + 128, 0);
    ctx.closePath();
    ctx.fill();
  }
  cachedChevronTex = new THREE.CanvasTexture(c);
  cachedChevronTex.colorSpace = THREE.SRGBColorSpace;
  cachedChevronTex.wrapS = THREE.RepeatWrapping;
  cachedChevronTex.wrapT = THREE.RepeatWrapping;
  return cachedChevronTex;
}

function getArchConcreteTextures(): [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedConcreteColor && cachedConcreteBump && cachedConcreteRough) {
    return [cachedConcreteColor, cachedConcreteBump, cachedConcreteRough];
  }
  const [cc, cctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  cctx.fillStyle = '#d8d3ca';
  cctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 256, 256);

  // Subtle architectural precast concrete panel variation
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const hash = ((row * 17 + col * 31) & 7) / 7;
      const v = Math.round(212 + (hash - 0.5) * 14);
      cctx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 7})`;
      cctx.fillRect(col * 128 + 2, row * 64 + 2, 124, 60);
      const rv = Math.round(188 + hash * 36);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(col * 128 + 2, row * 64 + 2, 124, 60);
    }
  }
  // Fine mineral pores & formwork tie-rod dimples
  for (let i = 0; i < 1800; i++) {
    const px = (i * 97) % 256;
    const py = (i * 59) % 256;
    cctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(62,58,52,0.055)';
    cctx.fillRect(px, py, 2, 2);
    bctx.fillStyle = i % 2 === 0 ? '#969696' : '#787878';
    bctx.fillRect(px, py, 2, 2);
  }
  cctx.strokeStyle = 'rgba(85,80,74,0.28)';
  cctx.lineWidth = 2;
  bctx.strokeStyle = '#363636';
  bctx.lineWidth = 2;
  for (let y = 0; y <= 256; y += 64) {
    cctx.beginPath(); cctx.moveTo(0, y); cctx.lineTo(256, y); cctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(256, y); bctx.stroke();
  }
  for (let x = 0; x <= 256; x += 128) {
    cctx.beginPath(); cctx.moveTo(x, 0); cctx.lineTo(x, 256); cctx.stroke();
    bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x, 256); bctx.stroke();
  }
  // Subtle formwork tie holes
  cctx.fillStyle = 'rgba(72,68,62,0.34)';
  for (let row = 0; row < 4; row++) {
    for (const tx of [24, 104, 152, 232]) {
      cctx.fillRect(tx, row * 64 + 30, 3, 3);
      bctx.fillStyle = '#202020';
      bctx.fillRect(tx, row * 64 + 30, 3, 3);
    }
  }

  cachedConcreteColor = new THREE.CanvasTexture(cc);
  cachedConcreteColor.colorSpace = THREE.SRGBColorSpace;
  cachedConcreteColor.wrapS = THREE.RepeatWrapping;
  cachedConcreteColor.wrapT = THREE.RepeatWrapping;
  cachedConcreteColor.anisotropy = 4;

  cachedConcreteBump = new THREE.CanvasTexture(bc);
  cachedConcreteBump.wrapS = THREE.RepeatWrapping;
  cachedConcreteBump.wrapT = THREE.RepeatWrapping;

  cachedConcreteRough = new THREE.CanvasTexture(rc);
  cachedConcreteRough.wrapS = THREE.RepeatWrapping;
  cachedConcreteRough.wrapT = THREE.RepeatWrapping;
  return [cachedConcreteColor, cachedConcreteBump, cachedConcreteRough];
}

function getAccordionBumpTexture(): THREE.CanvasTexture {
  if (cachedAccordionBump) return cachedAccordionBump;
  const [c, ctx] = makeCanvas(128, 128);
  for (let x = 0; x < 128; x++) {
    const v = Math.round(128 + Math.sin((x / 16) * Math.PI * 2) * 110);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, 128);
  }
  cachedAccordionBump = new THREE.CanvasTexture(c);
  cachedAccordionBump.wrapS = THREE.RepeatWrapping;
  cachedAccordionBump.wrapT = THREE.RepeatWrapping;
  cachedAccordionBump.repeat.set(2, 1);
  return cachedAccordionBump;
}

function getDeparturesSignTexture(): THREE.CanvasTexture {
  if (cachedSignTex) return cachedSignTex;
  const [c, ctx] = makeCanvas(1024, 128);
  // Deep slate-navy backlit vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#0f1726');
  grad.addColorStop(0.5, '#172336');
  grad.addColorStop(1, '#101928');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  // Subtle top silver hairline + bottom dual accent strip (terracotta + warm gold)
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 1024, 3);
  ctx.fillStyle = '#e8be4a';
  ctx.fillRect(0, 108, 1024, 4);
  ctx.fillStyle = '#b84a27';
  ctx.fillRect(0, 112, 1024, 16);

  // Clean white aircraft takeoff silhouette icons flanking both margins
  const drawTakeoffIcon = (cx: number, cy: number, flip = 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flip, 1);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-24, 10);
    ctx.lineTo(22, -6);
    ctx.quadraticCurveTo(28, -9, 24, -13);
    ctx.lineTo(14, -10);
    ctx.lineTo(-4, -22);
    ctx.lineTo(-10, -19);
    ctx.lineTo(2, -6);
    ctx.lineTo(-16, 1);
    ctx.lineTo(-22, -6);
    ctx.lineTo(-27, -4);
    ctx.lineTo(-21, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8be4a';
    ctx.fillRect(-26, 15, 52, 3);
    ctx.restore();
  };
  drawTakeoffIcon(58, 54, 1);
  drawTakeoffIcon(966, 54, -1);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 31px Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('URBANIA INTERNATIONAL  •  DEPARTURES / ARRIVALS', 512, 56);
  cachedSignTex = new THREE.CanvasTexture(c);
  cachedSignTex.colorSpace = THREE.SRGBColorSpace;
  cachedSignTex.anisotropy = 4;
  return cachedSignTex;
}

function getEntranceBadgeTexture(label: string): THREE.CanvasTexture {
  const existing = cachedEntranceTex.get(label);
  if (existing) return existing;
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#141d2b';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#e8be4a';
  ctx.fillRect(0, 52, 256, 3);
  ctx.fillStyle = '#b84a27';
  ctx.fillRect(0, 55, 256, 9);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedEntranceTex.set(label, tex);
  return tex;
}

function getFlagTextures(): THREE.CanvasTexture[] {
  if (cachedFlagTex) return cachedFlagTex;
  const makeFlag = (draw: (ctx: CanvasRenderingContext2D) => void) => {
    const [c, ctx] = makeCanvas(128, 80);
    draw(ctx);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  cachedFlagTex = [
    // 1. Urbania emerald-and-gold civic banner
    makeFlag((ctx) => {
      ctx.fillStyle = '#0f4c36';
      ctx.fillRect(0, 0, 128, 80);
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(0, 0, 32, 80);
      ctx.fillStyle = '#e8be4a';
      ctx.beginPath();
      ctx.arc(80, 40, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f4c36';
      ctx.beginPath();
      ctx.arc(86, 37, 14, 0, Math.PI * 2);
      ctx.fill();
    }),
    // 2. Aviation navy-and-white wing emblem
    makeFlag((ctx) => {
      ctx.fillStyle = '#162c49';
      ctx.fillRect(0, 0, 128, 80);
      ctx.fillStyle = '#b84a27';
      ctx.fillRect(0, 62, 128, 18);
      ctx.fillStyle = '#e8be4a';
      ctx.fillRect(0, 56, 128, 6);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(26, 38);
      ctx.lineTo(104, 18);
      ctx.lineTo(90, 36);
      ctx.lineTo(54, 42);
      ctx.closePath();
      ctx.fill();
    }),
    // 3. International sky-blue aviation banner
    makeFlag((ctx) => {
      ctx.fillStyle = '#256396';
      ctx.fillRect(0, 0, 128, 80);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(64, 40, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(64, 40, 10, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(42, 40);
      ctx.lineTo(86, 40);
      ctx.stroke();
    }),
  ];
  return cachedFlagTex;
}

function getBogieContactShadowTexture(): THREE.CanvasTexture {
  if (cachedBogieShadowTex) return cachedBogieShadowTex;
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(12,16,22,0.52)');
  grad.addColorStop(0.55, 'rgba(12,16,22,0.28)');
  grad.addColorStop(1, 'rgba(12,16,22,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  cachedBogieShadowTex = new THREE.CanvasTexture(c);
  cachedBogieShadowTex.colorSpace = THREE.SRGBColorSpace;
  return cachedBogieShadowTex;
}

function getGateDecalTexture(label: string): THREE.CanvasTexture {
  const existing = cachedGateTex.get(label);
  if (existing) return existing;
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#0f2136';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 44, 256);
  ctx.strokeStyle = 'rgba(248,250,252,0.22)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 156px Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 280, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedGateTex.set(label, tex);
  return tex;
}

/** Exact boomerang roof arch height evaluation (shared by roof, clerestory, and steel trusses). */
function evalBoomerangRoof(u: number, v: number): [number, number, number] {
  const x = u * 23.5;
  const absU = Math.abs(u);
  const arch = Math.cos(absU * Math.PI * 0.5);
  const yBottom = 7.45 + arch * 3.05;
  const frontZ = 9.05 - absU * 1.15 + Z_OFFSET;
  const spineExtend = Math.pow(Math.max(0, 1 - absU * 2.1), 1.6);
  const rearZ = -2.65 - spineExtend * 1.6 + Z_OFFSET;
  const z = THREE.MathUtils.lerp(frontZ, rearZ, v);
  return [x, yBottom, z];
}

function buildBoomerangRoofGeometry(): THREE.BufferGeometry {
  const segX = 32;
  const segZ = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = segX + 1;
  const rows = segZ + 1;
  const thickness = 0.62;

  for (let layer = 0; layer < 2; layer++) {
    const dy = layer === 0 ? 0 : thickness;
    for (let r = 0; r < rows; r++) {
      const v = r / segZ;
      for (let c = 0; c < cols; c++) {
        const u = (c / segX) * 2 - 1;
        const [x, y, z] = evalBoomerangRoof(u, v);
        positions.push(x, y + dy, z);
        uvs.push((c / segX) * 14, v * 3);
      }
    }
  }

  const topOffset = rows * cols;
  for (let r = 0; r < segZ; r++) {
    for (let c = 0; c < segX; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
      const ta = topOffset + a;
      const tb = topOffset + b;
      const td = topOffset + d;
      const te = topOffset + e;
      indices.push(ta, td, tb, tb, td, te);
    }
  }
  for (let c = 0; c < segX; c++) {
    const b0 = c;
    const b1 = c + 1;
    const t0 = topOffset + c;
    const t1 = topOffset + c + 1;
    indices.push(b0, t0, b1, b1, t0, t1);
    const rb0 = segZ * cols + c;
    const rb1 = rb0 + 1;
    const rt0 = topOffset + rb0;
    const rt1 = topOffset + rb1;
    indices.push(rb0, rb1, rt0, rb1, rt1, rt0);
  }
  for (let r = 0; r < segZ; r++) {
    const lb0 = r * cols;
    const lb1 = (r + 1) * cols;
    const lt0 = topOffset + lb0;
    const lt1 = topOffset + lb1;
    indices.push(lb0, lb1, lt0, lb1, lt1, lt0);
    const rb0 = r * cols + segX;
    const rb1 = (r + 1) * cols + segX;
    const rt0 = topOffset + rb0;
    const rt1 = topOffset + rb1;
    indices.push(rb0, rt0, rb1, rb1, rt0, rt1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a glazed clerestory wall closing the rear seam between flat concourse roof (Y=7.25) and curved roof arch. */
function buildRearClerestoryGeometry(): THREE.BufferGeometry {
  const segX = 24;
  const z = 11.45;
  const yBot = 7.25;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segX; i++) {
    const u = ((i / segX) * 2 - 1) * (22.2 / 23.5);
    const [x, yTop] = evalBoomerangRoof(u, 1);
    positions.push(x, yBot, z);
    uvs.push(i / segX, 0);
    positions.push(x, yTop + 0.08, z);
    uvs.push(i / segX, 1);
  }
  for (let i = 0; i < segX; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a curved front arched clerestory glass wall sealing the gap between front glass (Y=7.78) and boomerang roof soffit. */
function buildFrontArchedClerestoryGeometry(): THREE.BufferGeometry {
  const segX = 28;
  const z = 7.9 + Z_OFFSET;
  const yBot = 7.66;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segX; i++) {
    const u = ((i / segX) * 2 - 1) * (22.2 / 23.5);
    const [x, roofY] = evalBoomerangRoof(u, 0.1);
    const yTop = Math.max(7.72, roofY + 0.08);
    positions.push(x, yBot, z);
    uvs.push(i / segX, 0);
    positions.push(x, yTop, z);
    uvs.push(i / segX, 1);
  }
  for (let i = 0; i < segX; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // Outward (+Z) front winding
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a sleek curved brushed-aluminum front arch chord hugging the boomerang roof underside. */
function buildFrontArchChordGeometry(): THREE.BufferGeometry {
  const segX = 28;
  const zCenter = 8.02 + Z_OFFSET;
  const halfH = 0.12;
  const halfD = 0.14;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segX; i++) {
    const u = ((i / segX) * 2 - 1) * (22.2 / 23.5);
    const [x, roofY] = evalBoomerangRoof(u, 0.1);
    const y = roofY - 0.06;
    // 4-corner ring: BL, TL, TR, BR
    positions.push(
      x, y - halfH, zCenter - halfD,
      x, y + halfH, zCenter - halfD,
      x, y + halfH, zCenter + halfD,
      x, y - halfH, zCenter + halfD,
    );
  }
  for (let i = 0; i < segX; i++) {
    const r0 = i * 4;
    const r1 = (i + 1) * 4;
    for (let f = 0; f < 4; f++) {
      const fn = (f + 1) % 4;
      const a = r0 + f;
      const b = r0 + fn;
      const c = r1 + f;
      const d = r1 + fn;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the photorealistic modern international Airport Terminal (`civic_airport_terminal_01`)
 * strictly inside the 96.0m W x 58.0m D lot (X in [-48, +48], Z in [-29, +29]):
 * - Reflective curtain-wall glazing + 3D anodized mullions + spider fittings + terracotta louvers
 * - Open visible terminal interior (check-in counters, FIDS boards, steel trusses, seating, warm LEDs)
 * - Standing-seam metallic arched roof + transparent skylights + VIP terrace & glass lift
 * - Detailed airside HVAC chillers, ductwork, guardrails, obstacle beacons
 * - Articulated telescoping glass/steel jet bridges (G1, G2, G3) + accordion rubber hoods + weathered apron
 */
export function createAirportTerminalBuilding(): AirportTerminalInstance {
  const group = new THREE.Group();
  group.name = 'civic_airport_terminal_01';

  const staticGroup = new THREE.Group();
  const [roofColor, roofBump] = getStandingSeamRoofTextures();
  const [apronColor, apronBump, apronRough] = getWeatheredApronTextures();
  const [paverColor, paverBump] = getSidewalkPaverTextures();
  const [rollColor, rollBump] = getRollUpDoorTextures();
  const [concColor, concBump, concRough] = getArchConcreteTextures();
  const accordionBump = getAccordionBumpTexture();
  const fidsTex = getFidsTexture();
  const hvacTex = getHvacGrilleTexture();
  const chevronTex = getChevronTexture();

  // -------------------------------------------------------------------------
  // Photorealistic PBR Material Palette (Zero cartoon ink outlines!)
  // -------------------------------------------------------------------------
  const alabasterMat = new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.62, metalness: 0.06 });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: concColor,
    bumpMap: concBump,
    bumpScale: 0.02,
    roughnessMap: concRough,
    roughness: 0.82,
    metalness: 0.04,
  });
  const concourseRoofMat = new THREE.MeshStandardMaterial({ color: 0x5c646e, roughness: 0.72, metalness: 0.14 });
  const standingSeamRoofMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    map: roofColor,
    bumpMap: roofBump,
    bumpScale: 0.024,
    metalness: 0.65,
    roughness: 0.32,
    envMapIntensity: 1.4,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0d8,
    metalness: 0.85,
    roughness: 0.25,
    envMapIntensity: 1.3,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x2a313a,
    metalness: 0.65,
    roughness: 0.38,
    envMapIntensity: 1.1,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xb84a27,
    roughness: 0.45,
    metalness: 0.22,
  });
  const curtainGlassMat = new THREE.MeshStandardMaterial({
    color: 0x16324f,
    metalness: 0.22,
    roughness: 0.08,
    transparent: true,
    opacity: 0.56,
    envMapIntensity: 1.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const skylightGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1f4060,
    metalness: 0.2,
    roughness: 0.08,
    transparent: true,
    opacity: 0.56,
    envMapIntensity: 1.5,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const clearBoothGlassMat = new THREE.MeshStandardMaterial({
    color: 0x9ec0d8,
    metalness: 0.14,
    roughness: 0.08,
    transparent: true,
    opacity: 0.42,
    envMapIntensity: 1.4,
    depthWrite: false,
  });
  const jetBridgeGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1e3b56,
    metalness: 0.18,
    roughness: 0.08,
    transparent: true,
    opacity: 0.58,
    envMapIntensity: 1.5,
    depthWrite: false,
  });
  const terrazzoMat = new THREE.MeshStandardMaterial({ color: 0xdfd8cb, roughness: 0.48, metalness: 0.08 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x8f623c, roughness: 0.72, metalness: 0.04 });
  const paverMat = new THREE.MeshStandardMaterial({
    map: paverColor,
    bumpMap: paverBump,
    bumpScale: 0.015,
    roughness: 0.84,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tarmacMat = new THREE.MeshStandardMaterial({
    map: apronColor,
    bumpMap: apronBump,
    bumpScale: 0.018,
    roughnessMap: apronRough,
    roughness: 0.88,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const chevronMat = new THREE.MeshStandardMaterial({ map: chevronTex, roughness: 0.58, metalness: 0.12 });
  const rollUpMat = new THREE.MeshStandardMaterial({
    map: rollColor,
    bumpMap: rollBump,
    bumpScale: 0.02,
    roughness: 0.45,
    metalness: 0.58,
  });
  const hvacBodyMat = new THREE.MeshStandardMaterial({ map: hvacTex, roughness: 0.5, metalness: 0.48 });
  const ductMat = new THREE.MeshStandardMaterial({ color: 0xaab3be, roughness: 0.34, metalness: 0.72 });
  const dockingRubberMat = new THREE.MeshStandardMaterial({
    color: 0x232730,
    roughness: 0.78,
    metalness: 0.05,
    bumpMap: accordionBump,
    bumpScale: 0.035,
  });
  const pleatTrimMat = new THREE.MeshStandardMaterial({ color: 0x363c48, roughness: 0.62, metalness: 0.08 });
  const bogieShadowMat = new THREE.MeshBasicMaterial({
    map: getBogieContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222529, roughness: 0.9, metalness: 0.02 });
  const hedgeDarkMat = new THREE.MeshStandardMaterial({ color: 0x355b2b, roughness: 0.88, metalness: 0.0 });
  const hedgeMidMat = new THREE.MeshStandardMaterial({ color: 0x4b7a3c, roughness: 0.86, metalness: 0.0 });
  const hedgeLightMat = new THREE.MeshStandardMaterial({ color: 0x66994f, roughness: 0.84, metalness: 0.0 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.95, metalness: 0.0 });
  const seatLeatherMat = new THREE.MeshStandardMaterial({ color: 0x293342, roughness: 0.62, metalness: 0.1 });

  // Emissive architectural & aviation lighting materials (ZERO PointLights!)
  const signMat = new THREE.MeshStandardMaterial({
    map: getDeparturesSignTexture(),
    emissiveMap: getDeparturesSignTexture(),
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.68,
    roughness: 0.35,
  });
  const fidsMat = new THREE.MeshStandardMaterial({
    map: fidsTex,
    emissiveMap: fidsTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  const warmInteriorLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e0,
    emissive: new THREE.Color(0xfff0d4),
    emissiveIntensity: 0.95,
    roughness: 0.3,
  });
  const soffitLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d6,
    emissive: new THREE.Color(0xffe6b0),
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const floodHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: new THREE.Color(0xffe8b0),
    emissiveIntensity: 0.35,
    roughness: 0.28,
  });
  const runwayEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: new THREE.Color(0xffd87a),
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const monitorMat = new THREE.MeshStandardMaterial({
    color: 0x5caee6,
    emissive: new THREE.Color(0x5caee6),
    emissiveIntensity: 0.78,
  });
  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color(0xff2d20),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const amberStrobeMat = new THREE.MeshStandardMaterial({
    color: 0xffb703,
    emissive: new THREE.Color(0xffa200),
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const redCollarMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.2 });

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

  const addDirectMesh = (mesh: THREE.Mesh, cast = false) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    staticGroup.add(mesh);
    return mesh;
  };

  const dummy = new THREE.Object3D();

  // =========================================================================
  // A. UNIFIED SITE PLINTH, PRECAST PAVER SIDEWALK, WEATHERED APRON & RUNWAY
  // =========================================================================
  const plinthMesh = new THREE.Mesh(new THREE.BoxGeometry(96.0, 0.18, 58.0), concreteMat);
  plinthMesh.position.set(0, 0.09, 0);
  addDirectMesh(plinthMesh, false);

  const paverMesh = new THREE.Mesh(new THREE.BoxGeometry(95.6, 0.03, 7.0), paverMat);
  paverMesh.position.set(0, 0.195, 25.5);
  addDirectMesh(paverMesh, false);
  // Front landside curb split cleanly around the VIP slip-road mouth (X ∈ [-43.8, -26.6])
  addBox(4.0, 0.08, 0.3, alabasterMat, -45.8, 0.22, 28.85, false);
  addBox(74.4, 0.08, 0.3, alabasterMat, 10.6, 0.22, 28.85, false);

  const apronMesh = new THREE.Mesh(new THREE.BoxGeometry(94.0, 0.03, 16.4), tarmacMat);
  apronMesh.position.set(0, 0.195, -3.8);
  addDirectMesh(apronMesh, false);

  // Compact single-story VIP Private Aviation Terminal (FBO) on left plaza behind Stand S1
  const vipTerminal = createAirportVipTerminal();
  group.add(vipTerminal.group);

  // Modern ARFF Fire Station & ASF Security Command Post east of Stand S2
  const arffSecurity = createAirportArffSecurity();
  group.add(arffSecurity.group);

  // Airbase Command HQ, Concrete Military Ramp & Parked PAF C-130 Hercules west of VIP FBO
  const airbaseHq = createAirportAirbaseHq();
  group.add(airbaseHq.group);

  // Full-scale commercial airfield (Runway 09/27, Taxiway A, Rapid Exits B1/B2, AGL, PAPI, ALS, ATC Tower, Windsock)
  const airfield = createAirportAirfield();
  group.add(airfield.group);

  // =========================================================================
  // B. STANDING-SEAM METAL BOOMERANG ROOF, SKYLIGHTS, FASCIA & GUTTERS
  // =========================================================================
  const roofMesh = new THREE.Mesh(buildBoomerangRoofGeometry(), standingSeamRoofMat);
  addDirectMesh(roofMesh, true);

  // Anodized Aluminum Front & Rear Roof Fascia Trim + Rainwater Gutters + Corner Downspouts
  for (let i = 0; i < 20; i++) {
    const u0 = (i / 20) * 2 - 1;
    const u1 = ((i + 1) / 20) * 2 - 1;
    const uMid = (u0 + u1) * 0.5;
    const [fx0, fy0, fz0] = evalBoomerangRoof(u0, 0);
    const [fx1, fy1, fz1] = evalBoomerangRoof(u1, 0);
    const dx = fx1 - fx0;
    const dy = fy1 - fy0;
    const dz = fz1 - fz0;
    const segLen = Math.hypot(dx, dy, dz) + 0.08;
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.72, 0.16), aluminumMat);
    const [mx, my, mz] = evalBoomerangRoof(uMid, 0);
    fascia.position.set(mx, my + 0.31, mz + 0.06);
    fascia.rotation.z = Math.atan2(dy, dx);
    fascia.rotation.y = -Math.atan2(dz, dx);
    staticGroup.add(fascia);
  }
  for (const side of [-1, 1] as const) {
    // Rainwater gutter downspout tucked cleanly behind outer corner pier (ZERO overlap across louvers/glass!)
    const ds = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 7.6, 8), aluminumMat);
    ds.position.set(side * 22.15, 3.9, 11.55);
    staticGroup.add(ds);
  }

  // Transparent Wing Skylights with Aluminum Framing Curbs & Mullions (X = ±13.2)
  const skyMullionPoses: Array<{ x: number; y: number; z: number; rz: number; w: number; d: number }> = [];
  for (const side of [-1, 1] as const) {
    const sx = side * 13.2;
    const sy = 9.52;
    const sz = 3.4 + Z_OFFSET;
    const srz = side * -0.14;
    const wingSky = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.08, 2.5), skylightGlassMat);
    wingSky.position.set(sx, sy, sz);
    wingSky.rotation.z = srz;
    addDirectMesh(wingSky, false);

    // Aluminum perimeter curb frame
    const frameF = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.16, 0.14), aluminumMat);
    frameF.position.set(sx, sy + 0.05, sz + 1.28);
    frameF.rotation.z = srz;
    const frameB = frameF.clone();
    frameB.position.z = sz - 1.28;
    staticGroup.add(frameF, frameB);

    for (let i = -3; i <= 3; i++) {
      skyMullionPoses.push({
        x: sx + i * 1.28,
        y: sy + 0.08 - i * side * 0.18,
        z: sz,
        rz: srz,
        w: 0.09,
        d: 2.56,
      });
    }
  }
  const skyMullionInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.1, 1),
    aluminumMat,
    skyMullionPoses.length,
  );
  for (let i = 0; i < skyMullionPoses.length; i++) {
    const p = skyMullionPoses[i]!;
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, 0, p.rz);
    dummy.scale.set(p.w, 1, p.d);
    dummy.updateMatrix();
    skyMullionInst.setMatrixAt(i, dummy.matrix);
  }
  skyMullionInst.instanceMatrix.needsUpdate = true;
  group.add(skyMullionInst);

  // Panoramic Glass Elevator Shaft & Animated Cabin (strictly inside atrium below boomerang roof)
  const liftX = 4.6;
  const liftZ = 5.2 + Z_OFFSET;
  const liftShaft = new THREE.Mesh(new THREE.BoxGeometry(1.75, 8.2, 1.75), clearBoothGlassMat);
  liftShaft.position.set(liftX, 4.3, liftZ);
  addDirectMesh(liftShaft, false);
  for (const cx of [-0.85, 0.85]) {
    for (const cz of [-0.85, 0.85]) {
      addBox(0.1, 8.3, 0.1, aluminumMat, liftX + cx, 4.35, liftZ + cz, false);
    }
  }
  addBox(1.9, 0.2, 1.9, alabasterMat, liftX, 8.55, liftZ, false);

  const liftCabin = new THREE.Group();
  liftCabin.userData['dynamic'] = true;
  liftCabin.position.set(liftX, 1.0, liftZ);
  const cabinBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.05, 1.42), aluminumMat);
  const cabinGlow = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.75, 1.26), warmInteriorLedMat);
  liftCabin.add(cabinBox, cabinGlow);
  group.add(liftCabin);

  // =========================================================================
  // C. OPEN VISIBLE TERMINAL INTERIOR (Check-In, FIDS, Trusses, Seating, LEDs)
  // =========================================================================
  // Terrazzo Ground Concourse Floor + Inset Upper Departure Mezzanine Deck (0.15m+ inset: ZERO Z-fighting!)
  addBox(44.2, 0.06, 17.2, terrazzoMat, 0, 0.21, 13.2, false);
  addBox(42.4, 0.24, 12.6, terrazzoMat, 0, 3.84, 11.15, false);
  // Glass Mezzanine Safety Balustrade overlooking the Arrival Hall
  const mezRail = new THREE.Mesh(new THREE.BoxGeometry(42.2, 1.05, 0.06), clearBoothGlassMat);
  mezRail.position.set(0, 4.48, 17.42);
  addDirectMesh(mezRail, false);
  addBox(42.3, 0.06, 0.1, aluminumMat, 0, 5.02, 17.42, false);

  // Warm Recessed Ceiling Downlights (#fff1d6) illuminating concourse through tinted glass
  const concourseDlInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12),
    soffitLedMat,
    24,
  );
  let cdlIdx = 0;
  for (let x = -19.25; x <= 19.25; x += 5.5) {
    for (const cz of [6.2, 9.6, 15.6]) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(x, cz < 12 ? 7.04 : 3.7, cz);
      dummy.updateMatrix();
      concourseDlInst.setMatrixAt(cdlIdx++, dummy.matrix);
    }
  }
  concourseDlInst.instanceMatrix.needsUpdate = true;
  group.add(concourseDlInst);

  // Warm Continuous Interior LED Ceiling Strips & Mezzanine Soffit Strips (#fff0d4)
  for (const lz of [19.4, 15.6, 12.2, 8.6]) {
    addBox(39.0, 0.09, 0.34, warmInteriorLedMat, 0, lz > 17.8 ? 8.35 : 3.74, lz, false);
  }
  addBox(38.0, 0.14, 0.28, warmInteriorLedMat, 0, 6.45, 5.4, false);

  // 7 Exposed Structural Steel Portal Trusses spanning beneath the arched roof
  for (let tx = -18; tx <= 18; tx += 6) {
    const u = tx / 23.5;
    const [, archY] = evalBoomerangRoof(u, 0.45);
    const trussH = archY - 0.18;
    // Vertical steel interior columns
    const colF = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, trussH - 0.2, 10), aluminumMat);
    colF.position.set(tx, trussH * 0.5, 19.8);
    const colM = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, trussH - 0.2, 10), aluminumMat);
    colM.position.set(tx, trussH * 0.5, 13.8);
    staticGroup.add(colF, colM);
    // Top & bottom truss chords + web struts
    addBox(0.24, 0.2, 10.2, aluminumMat, tx, archY - 0.26, 16.5, false);
    addBox(0.2, 0.16, 10.2, aluminumMat, tx, archY - 0.92, 16.5, false);
    for (let wz = 12.2; wz <= 20.6; wz += 2.1) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.1), aluminumMat);
      diag.position.set(tx, archY - 0.59, wz);
      diag.rotation.x = wz % 4.2 < 2.1 ? 0.55 : -0.55;
      staticGroup.add(diag);
    }
  }

  // 6 Check-In Counter Islands inside the Double-Height Arrival Hall (Z = 18.2)
  for (const cx of [-15.0, -10.0, -5.0, 5.0, 10.0, 15.0]) {
    // Counter desk base + warm wood counter top + rear backlit divider
    addBox(3.2, 0.96, 0.95, alabasterMat, cx, 0.72, 18.2, false);
    addBox(3.32, 0.08, 1.08, teakMat, cx, 1.24, 18.2, false);
    addBox(3.0, 1.35, 0.14, darkMetalMat, cx, 1.55, 17.5, false);
    addBox(2.4, 0.36, 0.06, warmInteriorLedMat, cx, 1.98, 17.58, false);
    // Dual check-in agent monitors
    addBox(0.45, 0.28, 0.05, monitorMat, cx - 0.75, 1.48, 18.18, false);
    addBox(0.45, 0.28, 0.05, monitorMat, cx + 0.75, 1.48, 18.18, false);
  }

  // 3 Suspended Glowing FIDS Flight Information Display Boards (clearly visible through curtain wall!)
  for (const fx of [-7.5, 0.0, 7.5]) {
    addBox(3.6, 1.55, 0.16, darkMetalMat, fx, 5.55, 19.6, false);
    const fidsF = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.38), fidsMat);
    fidsF.position.set(fx, 5.55, 19.69);
    const fidsB = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.38), fidsMat);
    fidsB.position.set(fx, 5.55, 19.51);
    fidsB.rotation.y = Math.PI;
    addDirectMesh(fidsF, false);
    addDirectMesh(fidsB, false);
    // Steel suspension hanger rods
    addBox(0.05, 3.0, 0.05, aluminumMat, fx - 1.35, 7.8, 19.6, false);
    addBox(0.05, 3.0, 0.05, aluminumMat, fx + 1.35, 7.8, 19.6, false);
  }

  // Sculpted Chrome-and-Leather Airport Tandem Seating Rows (Ground & Upper Departure Concourse)
  const seatBeamGeo = new THREE.BoxGeometry(2.35, 0.08, 0.08);
  const seatLegGeo = new THREE.BoxGeometry(0.08, 0.42, 0.42);
  const seatPanGeo = new THREE.BoxGeometry(0.46, 0.075, 0.44);
  const seatBackGeo = new THREE.BoxGeometry(0.46, 0.48, 0.065);
  seatBackGeo.rotateX(-0.18);
  const seatArmGeo = new THREE.BoxGeometry(0.036, 0.032, 0.34);

  const benchPoses: Array<{ x: number; y: number; z: number }> = [];
  for (const bx of [-16, -11.5, -7, -3.2, 3.2, 7, 11.5, 16]) {
    benchPoses.push({ x: bx, y: 0.24, z: 15.6 });
    benchPoses.push({ x: bx, y: 3.96, z: 11.4 });
    benchPoses.push({ x: bx, y: 3.96, z: 7.4 });
  }
  const perBench = 4;
  const beamInst = new THREE.InstancedMesh(seatBeamGeo, aluminumMat, benchPoses.length);
  const legInst = new THREE.InstancedMesh(seatLegGeo, aluminumMat, benchPoses.length * 2);
  const panInst = new THREE.InstancedMesh(seatPanGeo, seatLeatherMat, benchPoses.length * perBench);
  const backInst = new THREE.InstancedMesh(seatBackGeo, seatLeatherMat, benchPoses.length * perBench);
  const armInst = new THREE.InstancedMesh(seatArmGeo, aluminumMat, benchPoses.length * (perBench + 1));

  benchPoses.forEach((p, bi) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(p.x, p.y + 0.36, p.z - 0.05);
    dummy.updateMatrix();
    beamInst.setMatrixAt(bi, dummy.matrix);

    for (let li = 0; li < 2; li++) {
      dummy.position.set(p.x + (li === 0 ? -0.92 : 0.92), p.y + 0.21, p.z - 0.05);
      dummy.updateMatrix();
      legInst.setMatrixAt(bi * 2 + li, dummy.matrix);
    }
    for (let s = 0; s < perBench; s++) {
      const sx = p.x - 0.87 + s * 0.58;
      dummy.position.set(sx, p.y + 0.44, p.z + 0.03);
      dummy.updateMatrix();
      panInst.setMatrixAt(bi * perBench + s, dummy.matrix);

      dummy.position.set(sx, p.y + 0.68, p.z - 0.19);
      dummy.updateMatrix();
      backInst.setMatrixAt(bi * perBench + s, dummy.matrix);
    }
    for (let a = 0; a <= perBench; a++) {
      const ax = p.x - 1.16 + a * 0.58;
      dummy.position.set(ax, p.y + 0.58, p.z - 0.02);
      dummy.updateMatrix();
      armInst.setMatrixAt(bi * (perBench + 1) + a, dummy.matrix);
    }
  });
  beamInst.instanceMatrix.needsUpdate = true;
  legInst.instanceMatrix.needsUpdate = true;
  panInst.instanceMatrix.needsUpdate = true;
  backInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  group.add(beamInst, legInst, panInst, backInst, armInst);

  // 3 Glass-and-Steel Gate Boarding Podium Desks (G1, G2, G3) + Airside FIDS Screens
  for (const gx of [-14.0, 0.0, 14.0]) {
    addBox(2.4, 1.04, 0.72, aluminumMat, gx, 4.48, 5.95, false);
    const pGlass = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 0.06), clearBoothGlassMat);
    pGlass.position.set(gx, 5.18, 5.62);
    addDirectMesh(pGlass, false);
    addBox(2.5, 0.07, 0.84, teakMat, gx, 5.02, 5.95, false);
    addBox(0.42, 0.26, 0.05, monitorMat, gx - 0.55, 5.2, 5.95, false);
    addBox(0.42, 0.26, 0.05, monitorMat, gx + 0.55, 5.2, 5.95, false);
    // Airside gate FIDS monitor facing waiting lounge
    if (gx !== 0) {
      const gFids = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.85), fidsMat);
      gFids.position.set(gx, 6.08, 6.25);
      addDirectMesh(gFids, false);
    }
  }

  // =========================================================================
  // D. REFLECTIVE CURTAIN WALL, 3D MULLIONS, SPIDER FITTINGS & LOUVERS
  // =========================================================================
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(44.4, 7.6, 0.12), curtainGlassMat);
  frontGlass.position.set(0, 3.98, 7.9 + Z_OFFSET);
  addDirectMesh(frontGlass, false);

  // Extended side curtain walls spanning full depth Z ∈ [11.45, 21.9] (10.45m deep — ZERO hollow gap!)
  const sideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 7.6, 10.5), curtainGlassMat);
  sideGlassL.position.set(-22.2, 3.98, 16.7);
  const sideGlassR = sideGlassL.clone();
  sideGlassR.position.x = 22.2;
  addDirectMesh(sideGlassL, false);
  addDirectMesh(sideGlassR, false);

  // Glazed rear clerestory wall closing gap between flat concourse roof & curved arch
  const clerestoryMesh = new THREE.Mesh(buildRearClerestoryGeometry(), curtainGlassMat);
  addDirectMesh(clerestoryMesh, false);

  // Curved front arched clerestory glass wall + brushed-aluminum arch chord sealing gap under boomerang roof
  const frontClerestoryMesh = new THREE.Mesh(buildFrontArchedClerestoryGeometry(), curtainGlassMat);
  addDirectMesh(frontClerestoryMesh, false);
  const frontArchChordMesh = new THREE.Mesh(buildFrontArchChordGeometry(), aluminumMat);
  staticGroup.add(frontArchChordMesh);

  // Extruded 3D Anodized Aluminum Vertical Mullions, Horizontal Transoms & Spider Fittings
  const mullionPoses: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
  const spiderPoses: Array<{ x: number; y: number; z: number; ry: number }> = [];

  for (let x = -21.6; x <= 21.6; x += 1.8) {
    const archY = 7.45 + Math.cos(Math.abs(x / 23.5) * Math.PI * 0.5) * 3.05;
    const mullionH = Math.max(7.65, archY - 0.14);
    mullionPoses.push({ x, y: 0.18 + mullionH * 0.5, z: 7.98 + Z_OFFSET, sx: 0.09, sy: mullionH, sz: 0.14 });
    for (const ty of [2.1, 3.95, 5.95, 7.65]) {
      spiderPoses.push({ x, y: ty, z: 8.05 + Z_OFFSET, ry: 0 });
    }
  }
  // Upper arch transom spanning beneath the center curved glass crown
  mullionPoses.push({ x: 0, y: 9.05, z: 7.98 + Z_OFFSET, sx: 25.2, sy: 0.09, sz: 0.12 });
  for (const ty of [2.1, 3.95, 5.95, 7.65]) {
    mullionPoses.push({ x: 0, y: ty, z: 7.98 + Z_OFFSET, sx: 44.5, sy: 0.09, sz: 0.12 });
    mullionPoses.push({ x: -22.28, y: ty, z: 16.7, sx: 0.12, sy: 0.09, sz: 10.55 });
    mullionPoses.push({ x: 22.28, y: ty, z: 16.7, sx: 0.12, sy: 0.09, sz: 10.55 });
  }
  for (let z = 11.7; z <= 21.8; z += 1.7) {
    mullionPoses.push({ x: -22.28, y: 3.98, z, sx: 0.14, sy: 7.65, sz: 0.09 });
    mullionPoses.push({ x: 22.28, y: 3.98, z, sx: 0.14, sy: 7.65, sz: 0.09 });
    spiderPoses.push({ x: -22.34, y: 3.95, z, ry: Math.PI / 2 });
    spiderPoses.push({ x: 22.34, y: 3.95, z, ry: Math.PI / 2 });
  }
  // Upper airside concourse perimeter mullions + sealed corner posts (ZERO open corner gaps!)
  for (let x = -21.48; x <= 21.48; x += 2.04) {
    mullionPoses.push({ x, y: 5.52, z: 4.44, sx: 0.09, sy: 3.32, sz: 0.12 });
  }
  for (let z = 4.44; z <= 11.46; z += 1.75) {
    mullionPoses.push({ x: -21.48, y: 5.52, z, sx: 0.12, sy: 3.32, sz: 0.09 });
    mullionPoses.push({ x: 21.48, y: 5.52, z, sx: 0.12, sy: 3.32, sz: 0.09 });
  }
  for (const ty of [3.96, 5.52, 7.08]) {
    mullionPoses.push({ x: 0, y: ty, z: 4.44, sx: 43.0, sy: 0.09, sz: 0.12 });
    mullionPoses.push({ x: -21.48, y: ty, z: 7.95, sx: 0.12, sy: 0.09, sz: 7.08 });
    mullionPoses.push({ x: 21.48, y: ty, z: 7.95, sx: 0.12, sy: 0.09, sz: 7.08 });
  }
  // Heavy brushed-aluminum vertical corner posts sealing left/right airside corners
  for (const sx of [-21.48, 21.48]) {
    for (const sz of [4.46, 11.46]) {
      mullionPoses.push({ x: sx, y: 5.52, z: sz, sx: 0.2, sy: 3.36, sz: 0.2 });
    }
  }

  const mullionInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    aluminumMat,
    mullionPoses.length,
  );
  for (let i = 0; i < mullionPoses.length; i++) {
    const m = mullionPoses[i]!;
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(m.x, m.y, m.z);
    dummy.scale.set(m.sx, m.sy, m.sz);
    dummy.updateMatrix();
    mullionInst.setMatrixAt(i, dummy.matrix);
  }
  mullionInst.instanceMatrix.needsUpdate = true;
  group.add(mullionInst);

  const spiderInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.05),
    aluminumMat,
    spiderPoses.length,
  );
  for (let i = 0; i < spiderPoses.length; i++) {
    const sp = spiderPoses[i]!;
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(0, sp.ry, Math.PI / 4);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    spiderInst.setMatrixAt(i, dummy.matrix);
  }
  spiderInst.instanceMatrix.needsUpdate = true;
  group.add(spiderInst);

  // Horizontal Terracotta/Copper Architectural Sunshade Louvers (multi-blade fins!)
  for (const ly of [3.72, 4.02, 4.32, 6.75, 7.05]) {
    const bladeF = new THREE.Mesh(new THREE.BoxGeometry(44.8, 0.06, 0.42), terracottaMat);
    bladeF.position.set(0, ly, 8.16 + Z_OFFSET);
    bladeF.rotation.x = 0.26;
    staticGroup.add(bladeF);

    if (ly < 4.5) {
      const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 10.6), terracottaMat);
      bladeL.position.set(-22.46, ly, 16.7);
      bladeL.rotation.z = -0.26;
      const bladeR = bladeL.clone();
      bladeR.position.x = 22.46;
      bladeR.rotation.z = 0.26;
      staticGroup.add(bladeL, bladeR);
    }
  }

  // Outward-Canted Precast Concrete End Piers + Detailed Terracotta Atrium Buttress Fins
  for (const side of [-1, 1] as const) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.9, 2.2), concreteMat);
    pier.position.set(side * 22.4, 4.05, 7.6 + Z_OFFSET);
    pier.rotation.z = side * -0.17;
    addDirectMesh(pier, true);

    const finX = side * 9.6;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.85, 9.4, 1.85), terracottaMat);
    fin.position.set(finX, 4.85, 8.2 + Z_OFFSET);
    fin.rotation.x = -0.12;
    fin.castShadow = true;
    staticGroup.add(fin);

    // Chamfered precast stone base plinth under each terracotta pier
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.44, 2.15), concreteMat);
    plinth.position.set(finX, 0.42, 8.65 + Z_OFFSET);
    addDirectMesh(plinth, false);

    // Twin brushed-aluminum vertical accent reveal ribs flanking the front face
    for (const rOff of [-0.36, 0.36]) {
      const reveal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 9.1, 0.08), aluminumMat);
      reveal.position.set(finX + rOff, 4.85, 9.12 + Z_OFFSET);
      reveal.rotation.x = -0.12;
      staticGroup.add(reveal);
    }

    // Recessed vertical warm architectural LED accent wash strip
    const uplight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 7.6, 0.06), soffitLedMat);
    uplight.position.set(finX, 4.75, 9.12 + Z_OFFSET);
    uplight.rotation.x = -0.12;
    staticGroup.add(uplight);

    // Brushed-steel clevis anchor collar for diagonal canopy tension rods
    const clevis = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.28, 0.34), aluminumMat);
    clevis.position.set(finX, 7.35, 8.42 + Z_OFFSET);
    staticGroup.add(clevis);
  }
  // (Misplaced corner roll-up shutter door inside glass curtain wall removed — roll-up doors sit ONLY on lower solid airside concrete wall!)

  // =========================================================================
  // E. LANDSIDE DROP-OFF CANOPY, SLIDING DOORS, SECURITY BOOTH & CURBSIDE
  // =========================================================================
  // Sweeping Departure Canopy (28.0m W x 5.2m D) + Wide Unclipped Backlit Sign Fascia
  addBox(28.0, 0.34, 5.2, alabasterMat, 0, 4.24, 11.2 + Z_OFFSET, true);
  addBox(28.14, 0.12, 5.34, aluminumMat, 0, 4.44, 11.2 + Z_OFFSET, false);
  addBox(28.14, 0.12, 5.34, terracottaMat, 0, 4.08, 11.2 + Z_OFFSET, false);

  const canopySignMesh = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 1.04), signMat);
  canopySignMesh.position.set(0, 4.66, 13.88 + Z_OFFSET);
  addDirectMesh(canopySignMesh, false);
  addBox(15.84, 1.12, 0.16, darkMetalMat, 0, 4.66, 13.79 + Z_OFFSET, false);
  addBox(15.96, 0.06, 0.2, aluminumMat, 0, 5.24, 13.81 + Z_OFFSET, false);
  addBox(15.96, 0.06, 0.2, aluminumMat, 0, 4.08, 13.81 + Z_OFFSET, false);

  // 4 Diagonal Brushed-Steel Cable-Stayed Canopy Tension Tie-Rods
  const rodUp = new THREE.Vector3(0, 1, 0);
  const rodPairs: Array<[THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(-9.6, 7.35, 22.45), new THREE.Vector3(-12.5, 4.44, 27.55)],
    [new THREE.Vector3(-9.6, 7.35, 22.45), new THREE.Vector3(-7.5, 4.44, 27.55)],
    [new THREE.Vector3(9.6, 7.35, 22.45), new THREE.Vector3(7.5, 4.44, 27.55)],
    [new THREE.Vector3(9.6, 7.35, 22.45), new THREE.Vector3(12.5, 4.44, 27.55)],
  ];
  for (const [a, b] of rodPairs) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, len, 8), aluminumMat);
    rod.position.addVectors(a, b).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(rodUp, dir.normalize());
    staticGroup.add(rod);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 8), darkMetalMat);
    cap.position.set(b.x, b.y + 0.04, b.z);
    staticGroup.add(cap);
  }

  // 12 Recessed Warm LED Soffit Downlights (InstancedMesh)
  const downlightInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12),
    soffitLedMat,
    12,
  );
  let dlIdx = 0;
  for (const lz of [10.0 + Z_OFFSET, 12.2 + Z_OFFSET]) {
    for (let i = 0; i < 6; i++) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(-10.5 + i * 4.2, 4.05, lz);
      dummy.updateMatrix();
      downlightInst.setMatrixAt(dlIdx++, dummy.matrix);
    }
  }
  downlightInst.instanceMatrix.needsUpdate = true;
  group.add(downlightInst);

  // 6 Brushed Steel Support Columns with Chamfered Precast Concrete Base Collars
  for (const cx of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 12), aluminumMat);
    col.position.set(cx, 2.32, 13.3 + Z_OFFSET);
    col.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.45, 10), concreteMat);
    collar.position.set(cx, 0.43, 13.3 + Z_OFFSET);
    staticGroup.add(col, collar);
  }

  // 3 Animated Recessed Automatic Sliding Glass Entrance Vestibules (ENTRANCE 1 / 2 / 3)
  const slidingDoors: Array<{ leftLeaf: THREE.Group; rightLeaf: THREE.Group; baseX: number; phase: number }> = [];
  const entranceBadgeMats: THREE.MeshStandardMaterial[] = [];
  const doorCenters = [-6.0, 0.0, 6.0];
  for (let idx = 0; idx < doorCenters.length; idx++) {
    const vx = doorCenters[idx]!;
    // Deep anodized dark vestibule portal surround + recessed jamb depth
    addBox(3.95, 0.24, 0.56, darkMetalMat, vx, 3.24, 8.12 + Z_OFFSET, false);
    addBox(0.22, 3.06, 0.56, darkMetalMat, vx - 1.86, 1.72, 8.12 + Z_OFFSET, false);
    addBox(0.22, 3.06, 0.56, darkMetalMat, vx + 1.86, 1.72, 8.12 + Z_OFFSET, false);
    addBox(3.52, 2.75, 0.06, darkMetalMat, vx, 1.56, 7.82 + Z_OFFSET, false);

    // Fixed narrow glass sidelights
    for (const sSide of [-1, 1] as const) {
      const sidePane = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.58, 0.06), curtainGlassMat);
      sidePane.position.set(vx + sSide * 1.54, 1.5, 8.08 + Z_OFFSET);
      addDirectMesh(sidePane, false);
      addBox(0.42, 0.06, 0.08, aluminumMat, vx + sSide * 1.54, 0.24, 8.08 + Z_OFFSET, false);
    }

    // Animated bi-parting framed sliding glass door leaves
    const makeDoorLeaf = (offsetX: number) => {
      const leaf = new THREE.Group();
      leaf.userData['dynamic'] = true;
      leaf.position.set(vx + offsetX, 1.5, 8.16 + Z_OFFSET);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.48, 0.05), curtainGlassMat);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.065, 0.075), aluminumMat);
      topRail.position.y = 1.26;
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.09, 0.075), aluminumMat);
      botRail.position.y = -1.245;
      const stileL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.58, 0.075), aluminumMat);
      stileL.position.x = -0.61;
      const stileR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.58, 0.075), aluminumMat);
      stileR.position.x = 0.61;
      const pushBar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.048, 0.06), aluminumMat);
      pushBar.position.set(0, -0.38, 0.06);
      leaf.add(glass, topRail, botRail, stileL, stileR, pushBar);
      optimizeStaticGroup(leaf);
      group.add(leaf);
      return leaf;
    };
    const leftLeaf = makeDoorLeaf(-0.66);
    const rightLeaf = makeDoorLeaf(0.66);
    slidingDoors.push({ leftLeaf, rightLeaf, baseX: vx, phase: idx * 2.1 });

    // Air-curtain header, motion sensor pod, warm entry LED strip & backlit ENTRANCE badge
    addBox(3.86, 0.38, 0.54, darkMetalMat, vx, 3.06, 8.14 + Z_OFFSET, false);
    addBox(0.28, 0.07, 0.12, darkMetalMat, vx, 2.86, 8.42 + Z_OFFSET, false);
    addBox(3.2, 0.05, 0.1, soffitLedMat, vx, 2.84, 8.26 + Z_OFFSET, false);

    const badgeTex = getEntranceBadgeTexture(`ENTRANCE ${idx + 1}`);
    const badgeMat = new THREE.MeshStandardMaterial({
      map: badgeTex,
      emissiveMap: badgeTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      roughness: 0.32,
    });
    entranceBadgeMats.push(badgeMat);
    const badgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.34), badgeMat);
    badgeMesh.position.set(vx, 3.06, 8.42 + Z_OFFSET);
    addDirectMesh(badgeMesh, false);

    // Ribbed dark walk-off entrance mat with brushed aluminum frame
    addBox(3.65, 0.02, 1.65, aluminumMat, vx, 0.212, 9.0 + Z_OFFSET, false);
    addBox(3.55, 0.025, 1.55, darkMetalMat, vx, 0.216, 9.0 + Z_OFFSET, false);
  }

  // Security Guard Booth (X = -14.2, Z = +25.4) — Clear Glass, Desk, Monitors, Officer & Aluminum Trim
  const bx = -14.2;
  const bz = 11.4 + Z_OFFSET;
  addBox(1.95, 0.14, 1.95, concreteMat, bx, 0.25, bz, false);
  addBox(1.78, 0.88, 0.12, alabasterMat, bx, 0.76, bz + 0.82, false);
  addBox(1.78, 0.88, 0.12, alabasterMat, bx, 0.76, bz - 0.82, false);
  addBox(0.12, 0.88, 1.54, alabasterMat, bx - 0.82, 0.76, bz, false);
  addBox(0.12, 0.88, 0.7, alabasterMat, bx + 0.82, 0.76, bz - 0.42, false);
  for (const gxOff of [-0.82, 0.82]) {
    for (const gzOff of [-0.82, 0.82]) {
      addBox(0.08, 1.12, 0.08, aluminumMat, bx + gxOff, 1.76, bz + gzOff, false);
    }
  }
  const bGlassF = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.08, 0.04), clearBoothGlassMat);
  bGlassF.position.set(bx, 1.76, bz + 0.82);
  const bGlassB = bGlassF.clone(); bGlassB.position.z = bz - 0.82;
  const bGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.08, 1.56), clearBoothGlassMat);
  bGlassL.position.set(bx - 0.82, 1.76, bz);
  const bGlassR = bGlassL.clone(); bGlassR.position.x = bx + 0.82;
  addDirectMesh(bGlassF); addDirectMesh(bGlassB); addDirectMesh(bGlassL); addDirectMesh(bGlassR);
  // Interior desk & dual glowing monitors
  addBox(1.4, 0.06, 0.45, teakMat, bx, 1.18, bz + 0.56, false);
  addBox(0.38, 0.24, 0.04, monitorMat, bx - 0.22, 1.36, bz + 0.62, false);
  addBox(0.38, 0.24, 0.04, monitorMat, bx + 0.22, 1.36, bz + 0.62, false);
  // Metallic cantilevered roof trim + soffit light strip + SECURITY accent + PTZ dome camera
  addBox(2.26, 0.14, 2.26, aluminumMat, bx, 2.38, bz, true);
  addBox(1.9, 0.26, 1.9, terracottaMat, bx, 2.58, bz, true);
  addBox(1.5, 0.04, 1.5, soffitLedMat, bx, 2.3, bz, false);
  addBox(1.56, 0.06, 0.04, monitorMat, bx, 2.38, bz + 1.14, false);
  const ptzMount = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 8), darkMetalMat);
  ptzMount.position.set(bx + 0.96, 2.26, bz + 0.96);
  const ptzDome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), darkMetalMat);
  ptzDome.position.set(bx + 0.96, 2.15, bz + 0.96);
  staticGroup.add(ptzMount, ptzDome);

  const boothOfficer = buildSeatedBoothOfficer();
  boothOfficer.position.set(bx, 0.32, bz - 0.12);
  group.add(boothOfficer);

  const armedGuard = buildArmedTacticalGuard();
  armedGuard.group.position.set(-9.5, 0.21, 10.6 + Z_OFFSET);
  armedGuard.group.rotation.y = 0.25;
  group.add(armedGuard.group);

  // 22 Instanced Stainless Steel Anti-Ram Bollards + Reflective Red Top Collars
  const bollardCount = 22;
  const bollardInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.105, 0.115, 0.94, 12),
    aluminumMat,
    bollardCount,
  );
  const collarInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12),
    redCollarMat,
    bollardCount,
  );
  for (let i = 0; i < bollardCount; i++) {
    const px = -21.0 + i * 2.0;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(px, 0.66, 14.1 + Z_OFFSET);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(px, 0.98, 14.1 + Z_OFFSET);
    dummy.updateMatrix();
    collarInst.setMatrixAt(i, dummy.matrix);
  }
  bollardInst.instanceMatrix.needsUpdate = true;
  collarInst.instanceMatrix.needsUpdate = true;
  group.add(bollardInst, collarInst);

  // 4 Architectural Precast Concrete Planters with Multi-Clustered Organic Shrubs
  const shrubDarkPoses: THREE.Vector3[] = [];
  const shrubMidPoses: THREE.Vector3[] = [];
  const shrubLightPoses: THREE.Vector3[] = [];
  for (const px of [-21.0, -16.8, 16.8, 21.0]) {
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.56, 1.15), concreteMat);
    pBox.position.set(px, 0.48, 12.8 + Z_OFFSET);
    addDirectMesh(pBox, false);
    addBox(3.15, 0.08, 0.92, soilMat, px, 0.74, 12.8 + Z_OFFSET, false);
    for (let h = -2; h <= 2; h++) {
      const sx = px + h * 0.58;
      const sz = 12.8 + Z_OFFSET;
      shrubDarkPoses.push(new THREE.Vector3(sx, 0.92, sz));
      shrubMidPoses.push(new THREE.Vector3(sx + 0.14, 1.04, sz + 0.16));
      shrubLightPoses.push(new THREE.Vector3(sx - 0.14, 1.08, sz - 0.14));
    }
  }
  const sDarkInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.32, 0), hedgeDarkMat, shrubDarkPoses.length);
  const sMidInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.25, 0), hedgeMidMat, shrubMidPoses.length);
  const sLightInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.21, 0), hedgeLightMat, shrubLightPoses.length);
  shrubDarkPoses.forEach((v, i) => {
    dummy.position.copy(v); dummy.rotation.set(i * 0.5, i * 0.8, 0); dummy.scale.set(1.15, 0.78, 0.95); dummy.updateMatrix();
    sDarkInst.setMatrixAt(i, dummy.matrix);
  });
  shrubMidPoses.forEach((v, i) => {
    dummy.position.copy(v); dummy.rotation.set(i * 0.8, i * 0.3, 0.2); dummy.scale.set(1.05, 0.82, 0.9); dummy.updateMatrix();
    sMidInst.setMatrixAt(i, dummy.matrix);
  });
  shrubLightPoses.forEach((v, i) => {
    dummy.position.copy(v); dummy.rotation.set(i * 0.4, i * 1.2, -0.2); dummy.scale.set(1.0, 0.75, 0.88); dummy.updateMatrix();
    sLightInst.setMatrixAt(i, dummy.matrix);
  });
  sDarkInst.instanceMatrix.needsUpdate = true;
  sMidInst.instanceMatrix.needsUpdate = true;
  sLightInst.instanceMatrix.needsUpdate = true;
  group.add(sDarkInst, sMidInst, sLightInst);

  // 4 Modern LED Pedestrian Street Light Poles (strictly outside [-14, +14] canopy!)
  for (const lx of [-23.8, -14.6, 14.6, 23.8]) {
    const basePed = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 8), concreteMat);
    basePed.position.set(lx, 0.41, 13.7 + Z_OFFSET);
    addDirectMesh(basePed, false);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 5.1, 8), darkMetalMat);
    pole.position.set(lx, 2.95, 13.7 + Z_OFFSET);
    staticGroup.add(pole);
    addBox(0.12, 0.08, 1.15, darkMetalMat, lx, 5.48, 14.15 + Z_OFFSET, false);
    addBox(0.2, 0.05, 0.56, soffitLedMat, lx, 5.42, 14.45 + Z_OFFSET, false);
  }

  // 2 Digital Curbside Wayfinding / Flight-Status Kiosk Totems
  for (const [tx, tz] of [[14.6, 25.0], [-19.2, 24.4]] as const) {
    addBox(1.12, 0.12, 0.44, concreteMat, tx, 0.26, tz, false);
    addBox(0.96, 2.38, 0.24, darkMetalMat, tx, 1.48, tz, true);
    addBox(0.06, 2.38, 0.28, aluminumMat, tx - 0.5, 1.48, tz, false);
    addBox(0.06, 2.38, 0.28, aluminumMat, tx + 0.5, 1.48, tz, false);
    addBox(1.06, 0.1, 0.3, terracottaMat, tx, 2.71, tz, false);
    const screenF = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.48), fidsMat);
    screenF.position.set(tx, 1.62, tz + 0.125);
    const screenB = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.48), fidsMat);
    screenB.position.set(tx, 1.62, tz - 0.125);
    screenB.rotation.y = Math.PI;
    addDirectMesh(screenF, false);
    addDirectMesh(screenB, false);
  }

  // 2 Chrome Luggage Trolley Corrals with Nested Baggage Carts
  for (const corralX of [-11.4, 11.2]) {
    const cz = 23.8;
    // Brushed-steel U-bumper rails
    addBox(2.4, 0.06, 0.06, aluminumMat, corralX, 0.62, cz - 0.52, false);
    addBox(0.06, 0.06, 1.1, aluminumMat, corralX - 1.18, 0.62, cz, false);
    addBox(0.06, 0.06, 1.1, aluminumMat, corralX + 1.18, 0.62, cz, false);
    for (const [px, pz] of [
      [corralX - 1.18, cz - 0.52],
      [corralX + 1.18, cz - 0.52],
      [corralX - 1.18, cz + 0.52],
      [corralX + 1.18, cz + 0.52],
    ] as const) {
      addBox(0.06, 0.44, 0.06, aluminumMat, px, 0.42, pz, false);
    }
    // 3 nested chrome baggage carts
    for (let ci = 0; ci < 3; ci++) {
      const cx = corralX - 0.58 + ci * 0.54;
      addBox(0.46, 0.04, 0.68, aluminumMat, cx, 0.36, cz, false);
      addBox(0.42, 0.04, 0.04, aluminumMat, cx, 0.96, cz + 0.32, false);
      addBox(0.035, 0.6, 0.035, aluminumMat, cx - 0.2, 0.66, cz + 0.32, false);
      addBox(0.035, 0.6, 0.035, aluminumMat, cx + 0.2, 0.66, cz + 0.32, false);
      addBox(0.4, 0.24, 0.28, darkMetalMat, cx, 0.74, cz + 0.16, false);
      for (const wz of [-0.24, 0.24]) {
        for (const wx of [-0.18, 0.18]) {
          addBox(0.06, 0.12, 0.12, tireMat, cx + wx, 0.27, cz + wz, false);
        }
      }
    }
  }

  // 3 Ceremonial Plaza Flagpoles with Gently Waving Animated Flags
  const flagTextures = getFlagTextures();
  const flagFinialMat = new THREE.MeshStandardMaterial({ color: 0xe8be4a, roughness: 0.28, metalness: 0.78 });
  const flagPivots: THREE.Group[] = [];
  const poleXs = [17.6, 19.4, 21.2];
  for (let fi = 0; fi < poleXs.length; fi++) {
    const fx = poleXs[fi]!;
    const fz = 24.0;
    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.32, 10), concreteMat);
    baseCollar.position.set(fx, 0.36, fz);
    addDirectMesh(baseCollar, false);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.072, 6.8, 10), aluminumMat);
    mast.position.set(fx, 3.88, fz);
    mast.castShadow = true;
    staticGroup.add(mast);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), flagFinialMat);
    finial.position.set(fx, 7.36, fz);
    staticGroup.add(finial);

    const pivot = new THREE.Group();
    pivot.userData['dynamic'] = true;
    pivot.position.set(fx, 6.72, fz);
    pivot.rotation.y = -0.35;
    const flagMat = new THREE.MeshStandardMaterial({
      map: flagTextures[fi % flagTextures.length]!,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.88), flagMat);
    flagMesh.position.set(0.75, 0, 0);
    pivot.add(flagMesh);
    group.add(pivot);
    flagPivots.push(pivot);
  }

  // Curbside Pedestrian Zebra Crosswalk Pads aligned with Entrance 1 / 2 / 3
  const cwStripeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1ea,
    roughness: 0.78,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const cwCount = 3 * 5;
  const cwInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.02, 0.85), cwStripeMat, cwCount);
  let cwIdx = 0;
  for (const cx of [-6.0, 0.0, 6.0]) {
    for (let s = -2; s <= 2; s++) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(cx + s * 0.58, 0.222, 28.55);
      dummy.updateMatrix();
      cwInst.setMatrixAt(cwIdx++, dummy.matrix);
    }
  }
  cwInst.instanceMatrix.needsUpdate = true;
  group.add(cwInst);

  // =========================================================================
  // F. AIRSIDE CONCOURSE, ROLL-UP BAGGAGE DOORS, HVAC MEP & JET BRIDGES G1–G3
  // =========================================================================
  const airBaseMesh = new THREE.Mesh(new THREE.BoxGeometry(43.0, 3.42, 7.1), concreteMat);
  airBaseMesh.position.set(0, 1.89, -6.05 + Z_OFFSET);
  addDirectMesh(airBaseMesh, true);
  // Crisp exterior precast fascia collar sealing lower concrete base to upper glass curtain wall
  const spandrelCollar = new THREE.Mesh(new THREE.BoxGeometry(43.16, 0.34, 7.26), alabasterMat);
  spandrelCollar.position.set(0, 3.74, -6.05 + Z_OFFSET);
  staticGroup.add(spandrelCollar);

  // Recessed Corrugated Galvanized Steel Roll-Up Baggage Doors + Bumper Bollards + Louvers
  for (const bxDoor of [-17.5, -10.5, -4.5, 4.5, 10.5, 17.5]) {
    addBox(2.75, 2.6, 0.24, darkMetalMat, bxDoor, 1.48, -9.58 + Z_OFFSET, false);
    const doorMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.35), rollUpMat);
    doorMesh.rotation.y = Math.PI;
    doorMesh.position.set(bxDoor, 1.38, -9.71 + Z_OFFSET);
    addDirectMesh(doorMesh, false);
    // Protective rain hood & flanking yellow-striped bumper bollards
    addBox(2.85, 0.12, 0.42, aluminumMat, bxDoor, 2.78, -9.76 + Z_OFFSET, false);
    for (const side of [-1, 1] as const) {
      const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.95, 10), chevronMat);
      bb.position.set(bxDoor + side * 1.56, 0.68, -9.92 + Z_OFFSET);
      addDirectMesh(bb, false);
    }
  }
  // Crew service steel doors & aluminum louver banks
  for (const cx of [-7.5, 7.5]) {
    addBox(1.15, 2.15, 0.18, darkMetalMat, cx, 1.25, -9.58 + Z_OFFSET, false);
    addBox(1.4, 0.1, 0.4, aluminumMat, cx, 2.36, -9.72 + Z_OFFSET, false);
    const louver = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.14), hvacBodyMat);
    louver.position.set(cx + (cx < 0 ? -1.4 : 1.4), 2.75, -9.62 + Z_OFFSET);
    addDirectMesh(louver, false);
  }

  // Upper Airside Perimeter Glass Curtain Wall (sealed completely around both left/right corners!)
  const airGlassN = new THREE.Mesh(new THREE.BoxGeometry(42.9, 3.25, 0.1), curtainGlassMat);
  airGlassN.position.set(0, 5.52, 4.46);
  const airGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.25, 7.05), curtainGlassMat);
  airGlassL.position.set(-21.46, 5.52, 7.96);
  const airGlassR = airGlassL.clone();
  airGlassR.position.x = 21.46;
  addDirectMesh(airGlassN, false);
  addDirectMesh(airGlassL, false);
  addDirectMesh(airGlassR, false);
  addBox(39.0, 0.18, 0.22, warmInteriorLedMat, 0, 6.95, 5.1, false);

  // Airside Flat Roof + Detailed Industrial HVAC Chiller Units + Ductwork + Safety Guardrails + Beacons
  addBox(43.4, 0.35, 7.4, alabasterMat, 0, 7.25, -6.05 + Z_OFFSET, true);
  addBox(42.4, 0.14, 6.4, concourseRoofMat, 0, 7.4, -6.05 + Z_OFFSET, false);

  for (const hx of [-15.8, -11.8, 11.8, 15.8]) {
    // Louvered chiller body
    const unit = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.92, 1.85), hvacBodyMat);
    unit.position.set(hx, 7.92, -6.05 + Z_OFFSET);
    addDirectMesh(unit, true);
    // Dual top condenser fan shrouds & dark fan blades
    for (const fz of [-0.45, 0.45]) {
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.2, 14), aluminumMat);
      shroud.position.set(hx, 8.48, -6.05 + Z_OFFSET + fz);
      const bladeDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 12), darkMetalMat);
      bladeDisk.position.set(hx, 8.5, -6.05 + Z_OFFSET + fz);
      staticGroup.add(shroud, bladeDisk);
    }
    // Galvanized ductwork trunk feeding into roof plenum
    addBox(0.55, 0.44, 2.0, ductMat, hx, 7.72, -4.35 + Z_OFFSET, false);
  }
  // Horizontal connecting HVAC duct spine
  addBox(34.0, 0.34, 0.46, ductMat, 0, 7.66, -3.55 + Z_OFFSET, false);

  // Rooftop Perimeter Safety Guardrails (Instanced Posts + Continuous Top/Mid Rails)
  const railPosts: Array<{ x: number; z: number }> = [];
  for (let x = -21.0; x <= 21.0; x += 2.625) {
    railPosts.push({ x, z: 4.55 });
  }
  for (const sx of [-21.1, 21.1]) {
    for (let z = 4.6; z <= 11.0; z += 2.1) {
      railPosts.push({ x: sx, z });
    }
  }
  const railPostInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.02, 6),
    aluminumMat,
    railPosts.length,
  );
  railPosts.forEach((p, i) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(p.x, 7.92, p.z);
    dummy.updateMatrix();
    railPostInst.setMatrixAt(i, dummy.matrix);
  });
  railPostInst.instanceMatrix.needsUpdate = true;
  group.add(railPostInst);
  addBox(42.2, 0.045, 0.045, aluminumMat, 0, 8.42, 4.55, false);
  addBox(42.2, 0.04, 0.04, aluminumMat, 0, 7.95, 4.55, false);
  for (const sx of [-21.1, 21.1]) {
    addBox(0.045, 0.045, 6.6, aluminumMat, sx, 8.42, 7.8, false);
    addBox(0.04, 0.04, 6.6, aluminumMat, sx, 7.95, 7.8, false);
  }

  // Twin Apron Floodlight Masts + Red Obstacle Warning Beacons
  const beaconMeshes: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const mx = side * 20.8;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 11.2, 10), aluminumMat);
    mast.position.set(mx, 5.78, -9.2 + Z_OFFSET);
    staticGroup.add(mast);
    addBox(1.25, 0.24, 0.48, darkMetalMat, mx, 11.35, -9.4 + Z_OFFSET);
    addBox(1.08, 0.2, 0.12, floodHeadMat, mx, 11.32, -9.66 + Z_OFFSET);

    const bTop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), redBeaconMat);
    bTop.position.set(mx, 11.68, -9.4 + Z_OFFSET);
    bTop.userData['dynamic'] = true;
    group.add(bTop);
    beaconMeshes.push(bTop);

    // Rooftop corner obstacle beacons
    const poleB = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6), aluminumMat);
    poleB.position.set(side * 21.2, 8.1, 4.4);
    staticGroup.add(poleB);
    const bCorner = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), redBeaconMat);
    bCorner.position.set(side * 21.2, 8.82, 4.4);
    bCorner.userData['dynamic'] = true;
    group.add(bCorner);
    beaconMeshes.push(bCorner);
  }

  // Three Auto-Calibrated Telescoping Glass/Steel Jet Bridges (G1, G2, G3)
  // Rotunda pivot calibrated so cab turntable + 6-pleat accordion dock flush onto A320 Door L1 (zero roof clipping!)
  const apronY = 0.21;
  const l1WorldXOff = CODE_C_L1_DOOR.x + 0.01; // 0.86m outer port skin
  const l1WorldY = apronY + CODE_C_L1_DOOR.y; // 2.11m Door L1 center (crown is 2.87m)
  const l1WorldZ = -4.6 + CODE_C_L1_DOOR.z; // -0.65m directly behind cockpit
  const cabReach = 1.6;
  const cabTargetX = l1WorldXOff + cabReach; // 2.46m
  const cabTargetY = l1WorldY; // 2.11m
  const cabTargetZ = l1WorldZ; // -0.65m
  const rotundaOffX = 4.35;
  const rotundaY = 2.86;
  const rotundaZ = 4.38;
  const dockDx = cabTargetX - rotundaOffX; // -1.89m
  const dockDy = cabTargetY - rotundaY; // -0.75m
  const dockDz = cabTargetZ - rotundaZ; // -5.03m
  const dockHoriz = Math.hypot(dockDx, dockDz); // 5.373m
  const dockYaw = Math.atan2(-dockDx, -dockDz); // +0.3594 rad
  const dockSlope = Math.atan2(dockDy, dockHoriz); // -0.1387 rad (~-7.95° gentle downward slope)
  const dockSpan = Math.hypot(dockHoriz, dockDy); // 5.425m
  const sinDockSlope = Math.sin(dockSlope);
  const wheelR = 0.22;
  const bogieMountOffsetZ = 1.15;
  const bogieTopLocalY = -0.78;

  const gateBridges: Array<{
    outerGroup: THREE.Group;
    dockingHead: THREE.Group;
    wheelCarriage: THREE.Group;
    pistonMeshes: THREE.Mesh[];
    baseDist: number;
    retractDist: number;
    strobeMesh: THREE.Mesh;
  }> = [];

  const syncBogieToApron = (bridge: (typeof gateBridges)[number], dist: number) => {
    const anchorWorldY = rotundaY + (dist - bogieMountOffsetZ) * sinDockSlope;
    const axleLocalY = apronY + wheelR - anchorWorldY;
    const legH = Math.max(0.25, bogieTopLocalY - axleLocalY);
    bridge.wheelCarriage.position.y = axleLocalY;
    for (let pi = 0; pi < bridge.pistonMeshes.length; pi++) {
      const p = bridge.pistonMeshes[pi]!;
      p.scale.y = legH;
      p.position.y = bogieTopLocalY - legH * 0.5;
    }
  };

  const gateConfigs: Array<{ x: number; label: string }> = [
    { x: -14.0, label: 'G1' },
    { x: 0.0, label: 'G2' },
    { x: 14.0, label: 'G3' },
  ];

  const bogiePistonGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 10);
  const bogieShadowGeo = new THREE.PlaneGeometry(1.55, 1.15);
  bogieShadowGeo.rotateX(-Math.PI / 2);

  for (const gc of gateConfigs) {
    const rx = gc.x + rotundaOffX;

    // Short Fixed Airside Glass/Alabaster Connector Neck bridging rotunda (Z=4.38) into concourse wall (Z=5.15)
    addBox(1.36, 1.48, 0.96, alabasterMat, rx, rotundaY, 4.78, true);
    const neckGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.54, 0.72), jetBridgeGlassMat);
    neckGlass.position.set(rx, rotundaY + 0.16, 4.78);
    addDirectMesh(neckGlass, false);

    // Cylindrical Rotunda Pivot Joint + Grounded Support Pier with Chevron Safety Base
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 1.85, 20), aluminumMat);
    hub.position.set(rx, rotundaY, rotundaZ);
    hub.castShadow = true;
    staticGroup.add(hub);
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.14, 20), darkMetalMat);
    hubCap.position.set(rx, rotundaY + 0.96, rotundaZ);
    staticGroup.add(hubCap);

    const pierH = rotundaY - 0.72 - apronY;
    const hubCol = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, pierH, 12), concreteMat);
    hubCol.position.set(rx, apronY + pierH * 0.5, rotundaZ);
    staticGroup.add(hubCol);
    const hubColBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.48, 12), chevronMat);
    hubColBase.position.set(rx, apronY + 0.24, rotundaZ);
    addDirectMesh(hubColBase, false);

    // Angled Gently Sloped Telescoping Jetway Pivot Group (~-7.95° downward)
    const pivotGroup = new THREE.Group();
    pivotGroup.position.set(rx, rotundaY, rotundaZ);
    pivotGroup.rotation.order = 'YXZ';
    pivotGroup.rotation.y = dockYaw;
    pivotGroup.rotation.x = dockSlope;
    group.add(pivotGroup);

    // Inner Fixed Tunnel Half anchored into Rotunda (fits cleanly below A320 crown)
    const innerTunnel = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.32, 2.9), alabasterMat);
    innerTunnel.position.set(0, 0, -2.3);
    innerTunnel.castShadow = true;
    pivotGroup.add(innerTunnel);

    // Dynamic Outer Telescoping Jetway Section (slides cleanly along local -Z!)
    const outerGroup = new THREE.Group();
    outerGroup.userData['dynamic'] = true;
    const baseDist = dockSpan;
    const retractDist = dockSpan - 1.32;
    outerGroup.position.set(0, 0, -baseDist);

    // Leading edge ends at z_outer = +0.58m — strictly clear of swiveling cab & accordion!
    const outerShell = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.44, 3.2), alabasterMat);
    outerShell.position.set(0, 0, 2.18);
    outerShell.castShadow = true;
    outerGroup.add(outerShell);

    // Extruded vertical structural ribs + transparent viewing strips + terracotta stripe
    for (const rz of [0.76, 1.46, 2.16, 2.86, 3.56]) {
      for (const side of [-1, 1] as const) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.08), aluminumMat);
        rib.position.set(side * 0.64, 0, rz);
        outerGroup.add(rib);
      }
    }
    for (const side of [-1, 1] as const) {
      const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 2.85), warmInteriorLedMat);
      glowStrip.position.set(side * 0.615, 0.2, 2.18);
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 2.98), jetBridgeGlassMat);
      winGlass.position.set(side * 0.64, 0.2, 2.18);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.1, 3.12), terracottaMat);
      stripe.position.set(side * 0.64, -0.54, 2.18);
      outerGroup.add(glowStrip, winGlass, stripe);
    }

    // High-Res Backlit Gate Number Signs (G1, G2, G3) cleanly offset outside ribs with polygonOffset
    const decalTex = getGateDecalTexture(gc.label);
    const decalMat = new THREE.MeshStandardMaterial({
      map: decalTex,
      emissiveMap: decalTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.8,
      roughness: 0.36,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const decalGeo = new THREE.PlaneGeometry(0.58, 0.29);
    const dL = new THREE.Mesh(decalGeo, decalMat);
    dL.rotation.y = -Math.PI / 2;
    dL.position.set(-0.69, -0.3, 1.85);
    const dR = new THREE.Mesh(decalGeo, decalMat);
    dR.rotation.y = Math.PI / 2;
    dR.position.set(0.69, -0.3, 1.85);
    outerGroup.add(dL, dR);

    // Level Swiveling Docking Cab (`XYZ` exact inverse cancels `YXZ` pivot slope -> 100% level!)
    const dockingHead = new THREE.Group();
    dockingHead.rotation.order = 'XYZ';
    dockingHead.rotation.x = -dockSlope;
    dockingHead.rotation.y = Math.PI * 0.5 - dockYaw;
    dockingHead.position.set(0, 0, 0);

    // Cylindrical Cab Turntable Drum + Rooftop Illuminated Gate Sign Box
    const cabDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.48, 20), aluminumMat);
    cabDrum.castShadow = true;
    const drumTrimTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 20), darkMetalMat);
    drumTrimTop.position.y = 0.74;
    const drumTrimBot = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 20), darkMetalMat);
    drumTrimBot.position.y = -0.74;
    dockingHead.add(cabDrum, drumTrimTop, drumTrimBot);

    const roofSignBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.68), darkMetalMat);
    roofSignBox.position.set(0, 0.94, 0);
    const roofSignL = new THREE.Mesh(decalGeo, decalMat);
    roofSignL.rotation.y = -Math.PI / 2;
    roofSignL.position.set(-0.1, 0.94, 0);
    const roofSignR = new THREE.Mesh(decalGeo, decalMat);
    roofSignR.rotation.y = Math.PI / 2;
    roofSignR.position.set(0.1, 0.94, 0);
    dockingHead.add(roofSignBox, roofSignL, roofSignR);

    // Forward Docking Cab Frame strictly ahead of turntable drum (z_head ∈ [-0.54, -1.00])
    const cabFrame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.38, 0.48), alabasterMat);
    cabFrame.position.set(0, 0, -0.76);
    cabFrame.castShadow = true;
    const cabCollar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.44, 0.06), darkMetalMat);
    cabCollar.position.set(0, 0, -0.99);
    const cabSideWin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.44, 0.24), jetBridgeGlassMat);
    cabSideWin.position.set(0, 0.16, -0.76);
    // Compact Side Operator Control Console
    const opCab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.88, 0.48), darkMetalMat);
    opCab.position.set(-0.74, -0.06, -0.76);
    const opWin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.34), clearBoothGlassMat);
    opWin.position.set(-0.75, 0.08, -0.78);
    const opConsole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.08), monitorMat);
    opConsole.position.set(-0.74, -0.14, -0.92);
    dockingHead.add(cabFrame, cabCollar, cabSideWin, opCab, opWin, opConsole);

    // 6-Pleat Sculpted Charcoal Accordion Rubber Canopy strictly ahead of cab edge (z_head ∈ [-1.00, -1.60])
    for (let p = 0; p < 6; p++) {
      const isRidge = p % 2 === 0;
      const pz = -1.05 - p * 0.1;
      const pW = isRidge ? 1.18 : 1.06;
      const pH = isRidge ? 1.38 : 1.26;
      const pleat = new THREE.Mesh(new THREE.BoxGeometry(pW, pH, 0.11), dockingRubberMat);
      pleat.position.set(0, 0, pz);
      pleat.castShadow = true;
      dockingHead.add(pleat);
      if (isRidge) {
        const ribTop = new THREE.Mesh(new THREE.BoxGeometry(pW + 0.03, 0.035, 0.035), pleatTrimMat);
        ribTop.position.set(0, pH * 0.5, pz);
        const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.035, pH, 0.035), pleatTrimMat);
        ribL.position.set(-pW * 0.5, 0, pz);
        const ribR = new THREE.Mesh(new THREE.BoxGeometry(0.035, pH, 0.035), pleatTrimMat);
        ribR.position.set(pW * 0.5, 0, pz);
        dockingHead.add(ribTop, ribL, ribR);
      }
    }
    const hoodBumper = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.06), chevronMat);
    hoodBumper.position.set(0, -0.66, -1.58);
    dockingHead.add(hoodBumper);

    outerGroup.add(dockingHead);

    // Dynamic Level Twin-Wheel Hydraulic Bogie Column (guaranteed flush on apron Y=0.21 at every extension!)
    const bogieAnchor = new THREE.Group();
    bogieAnchor.rotation.order = 'XYZ';
    bogieAnchor.rotation.x = -dockSlope;
    bogieAnchor.position.set(0, 0, bogieMountOffsetZ);
    outerGroup.add(bogieAnchor);

    const bogieUpperBeam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.42), chevronMat);
    bogieUpperBeam.position.set(0, bogieTopLocalY, 0);
    bogieAnchor.add(bogieUpperBeam);

    const pistonMeshes: THREE.Mesh[] = [];
    for (const lx of [-0.42, 0.42]) {
      const outerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.55, 10), aluminumMat);
      outerTube.position.set(lx, bogieTopLocalY - 0.275, 0);
      outerTube.castShadow = true;
      bogieAnchor.add(outerTube);

      const piston = new THREE.Mesh(bogiePistonGeo, darkMetalMat);
      piston.userData['dynamic'] = true;
      piston.position.set(lx, bogieTopLocalY - 0.5, 0);
      piston.castShadow = true;
      bogieAnchor.add(piston);
      pistonMeshes.push(piston);
    }

    const wheelCarriage = new THREE.Group();
    wheelCarriage.userData['dynamic'] = true;
    const bogieAxle = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.18, 0.34), chevronMat);
    wheelCarriage.add(bogieAxle);

    for (const lx of [-0.42, 0.42]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.16, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(lx, 0, 0);
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 12), aluminumMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(lx, 0, 0);
      wheelCarriage.add(tire, rim);
    }

    const strobeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), amberStrobeMat);
    strobeMesh.position.set(0, 0.16, 0);
    wheelCarriage.add(strobeMesh);

    const bogieShadow = new THREE.Mesh(bogieShadowGeo, bogieShadowMat);
    bogieShadow.position.set(0, -wheelR + 0.008, 0);
    wheelCarriage.add(bogieShadow);

    optimizeStaticGroup(wheelCarriage);
    bogieAnchor.add(wheelCarriage);
    optimizeStaticGroup(outerGroup);
    pivotGroup.add(outerGroup);

    const bridgeEntry = {
      outerGroup,
      dockingHead,
      wheelCarriage,
      pistonMeshes,
      baseDist,
      retractDist,
      strobeMesh,
    };
    syncBogieToApron(bridgeEntry, baseDist);
    gateBridges.push(bridgeEntry);
  }

  // Docked Calibrated Code C Commercial Airliner (PIA A320 AP-BLD) squarely on Gate G2!
  const dockedA320 = createCodeCAirlinerAircraft();
  dockedA320.group.position.set(0.0, 0.21, -4.6);
  dockedA320.group.rotation.y = 0;
  dockedA320.group.userData['dynamic'] = true;
  group.add(dockedA320.group);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  let lightingMode: TerminalLightingMode = 'day';
  let jetBridgesExtended = true;
  let extProgress = 1;
  let animClock = 0;

  const controller: AirportTerminalController = {
    setLightingMode(mode: TerminalLightingMode) {
      lightingMode = mode;
      const isEve = mode === 'evening';
      warmInteriorLedMat.emissiveIntensity = isEve ? 1.55 : 0.95;
      soffitLedMat.emissiveIntensity = isEve ? 1.65 : 0.9;
      signMat.emissiveIntensity = isEve ? 1.45 : 0.68;
      fidsMat.emissiveIntensity = isEve ? 1.35 : 0.95;
      floodHeadMat.emissiveIntensity = isEve ? 1.85 : 0.35;
      runwayEdgeMat.emissiveIntensity = isEve ? 1.75 : 0.45;
      for (let i = 0; i < entranceBadgeMats.length; i++) {
        entranceBadgeMats[i]!.emissiveIntensity = isEve ? 1.35 : 0.72;
      }
      airfield.setEveningMode(isEve);
      vipTerminal.setEveningMode(isEve);
      arffSecurity.setEveningMode(isEve);
      airbaseHq.setEveningMode(isEve);
    },
    getLightingMode() {
      return lightingMode;
    },
    setJetBridgesExtended(extended: boolean) {
      jetBridgesExtended = extended;
    },
    isJetBridgesExtended() {
      return jetBridgesExtended;
    },
    update(dt: number) {
      const clampedDt = Math.min(dt, 0.05);
      animClock += clampedDt;

      // Animate panoramic glass lift smoothly between Ground & Upper Departure Mezzanine
      const liftT = (Math.sin(animClock * 0.45) + 1) * 0.5;
      liftCabin.position.y = 1.25 + liftT * 3.85;

      // Gentle armed guard scan
      armedGuard.upperBody.rotation.y = Math.sin(animClock * 0.8) * 0.26;

      // Smooth bi-parting automatic sliding glass entrance doors (zero allocations)
      for (let i = 0; i < slidingDoors.length; i++) {
        const d = slidingDoors[i]!;
        const raw = Math.max(0, Math.sin(animClock * 0.55 + d.phase) - 0.35) / 0.65;
        const smooth = raw * raw * (3 - 2 * raw);
        const slide = smooth * 0.58;
        d.leftLeaf.position.x = d.baseX - 0.66 - slide;
        d.rightLeaf.position.x = d.baseX + 0.66 + slide;
      }

      // Gentle ceremonial flag flutter
      for (let i = 0; i < flagPivots.length; i++) {
        flagPivots[i]!.rotation.y = -0.35 + Math.sin(animClock * 2.4 + i * 1.1) * 0.14;
      }

      // Slow steady aviation pulse on red rooftop obstacle beacons
      const redPulse = 0.55 + 0.95 * Math.max(0, Math.sin(animClock * 2.2));
      redBeaconMat.emissiveIntensity = redPulse;

      // Update docked Gate G2 A320 (windmilling fans + evening nav lights + L1 door synced to jet bridge!)
      airfield.update(clampedDt, animClock);
      vipTerminal.update(clampedDt, animClock);
      arffSecurity.update(clampedDt, animClock);
      airbaseHq.update(clampedDt, animClock);
      dockedA320.update(clampedDt, animClock, {
        enginesOn: false,
        navLightsOn: true,
        boardingOpen: extProgress > 0.85,
      });

      // Smooth telescoping jet bridge extension + amber warning strobe
      const target = jetBridgesExtended ? 1 : 0;
      const diff = target - extProgress;
      const moving = Math.abs(diff) > 1e-3;
      const strobeFreq = moving ? 8.5 : 2.6;
      amberStrobeMat.emissiveIntensity = Math.sin(animClock * strobeFreq) > 0 ? 1.65 : 0.25;

      if (Math.abs(diff) > 1e-4) {
        extProgress += diff * (1 - Math.exp(-5.0 * clampedDt));
        for (let i = 0; i < gateBridges.length; i++) {
          const b = gateBridges[i]!;
          const dist = THREE.MathUtils.lerp(b.retractDist, b.baseDist, extProgress);
          b.outerGroup.position.z = -dist;
          syncBogieToApron(b, dist);
        }
      }
    },
  };

  group.userData['terminalController'] = controller;
  return { group, controller };
}
