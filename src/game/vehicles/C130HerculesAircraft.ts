import * as THREE from 'three';
import { optimizeStaticGroup } from '../utils/StaticBatcher';
import {
  buildAirfoilLeadingEdgeGeometry,
  buildAirfoilWingGeometry,
  buildContactShadowPlane,
  buildFuselageCurvedDecalPatch,
  buildHorizontalVisorPatch,
  buildLoftedFuselage,
  buildVerticalFinDecalGeometry,
  buildVerticalFinGeometry,
  createAircraftNavRig,
  createWingtipNavLens,
  evaluateFuselageStations,
  getDarkDuctMaterial,
  getSharedAircraftMaterials,
  type AircraftAnimState,
  type AircraftInstance,
  type FinStation,
  type FuselageStation,
  type WingStation,
} from './AircraftShared';

// ---------------------------------------------------------------------------
// PAF C-130 Hercules Tactical Transport Constants (scaled to Urbania runway)
// ---------------------------------------------------------------------------
export const C130_LENGTH = 12.4;
export const C130_WINGSPAN = 16.2;

let cachedCamoColor: THREE.CanvasTexture | null = null;
let cachedCamoBump: THREE.CanvasTexture | null = null;
let cachedCamoRough: THREE.CanvasTexture | null = null;
let cachedRoundelTex: THREE.CanvasTexture | null = null;
let cachedFinFlashTex = new Map<boolean, THREE.CanvasTexture>();
let cachedSootTex: THREE.CanvasTexture | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/**
 * Tactical PAF grey-green military camouflage PBR maps:
 * - Color map drawn at 1024×1024 with 2048px virtual space (scaled 0.5x for crisp fast GPU upload)
 * - Bump & roughness maps at 512×512
 * Features olive-sage / slate-grey camo patches, panel seams, rivets, rear cargo ramp outline,
 * paratroop doors, exhaust soot streaks, and crisp green-and-white PAF roundels.
 */
function getC130CamoTextures(): [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture] {
  if (cachedCamoColor && cachedCamoBump && cachedCamoRough) {
    return [cachedCamoColor, cachedCamoBump, cachedCamoRough];
  }
  const S = 2048;
  const [cc, ctx] = makeCanvas(1024, 1024);
  ctx.scale(0.5, 0.5);
  const [bc, bctx] = makeCanvas(512, 512);
  bctx.scale(0.25, 0.25);
  const [rc, rctx] = makeCanvas(512, 512);
  rctx.scale(0.25, 0.25);

  // Base tactical olive-sage military finish (#556b5d)
  ctx.fillStyle = '#556b5d';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);
  rctx.fillStyle = '#a8a8a8'; // matte ~0.66 roughness
  rctx.fillRect(0, 0, S, S);

  // Organic curved tactical camouflage blotches (slate grey #64748b & pale grey-green #7b8f83)
  const drawPatch = (x: number, y: number, rx: number, ry: number, rot: number, col: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const patches: Array<[number, number, number, number, number, string]> = [
    [220, 420, 290, 180, 0.35, '#64748b'],
    [540, 1380, 340, 210, -0.25, '#64748b'],
    [820, 620, 280, 240, 0.45, '#7c8f84'],
    [1180, 1520, 310, 190, -0.4, '#7c8f84'],
    [1460, 490, 340, 220, 0.2, '#64748b'],
    [1720, 1180, 290, 210, -0.32, '#7c8f84'],
    [360, 1020, 260, 175, 0.18, '#7c8f84'],
    [980, 960, 320, 180, -0.22, '#495a50'],
    [1360, 1020, 280, 195, 0.3, '#495a50'],
    [1860, 640, 240, 170, 0.15, '#495a50'],
  ];
  for (const [x, y, rx, ry, rot, col] of patches) {
    drawPatch(x, y, rx, ry, rot, col);
  }

  // Slight lighter grey underside wash near keel (v ≈ 0.75 -> canvas y ≈ 512)
  const bellyGrad = ctx.createLinearGradient(0, 340, 0, 680);
  bellyGrad.addColorStop(0, 'rgba(120,136,130,0)');
  bellyGrad.addColorStop(0.5, 'rgba(130,145,140,0.22)');
  bellyGrad.addColorStop(1, 'rgba(120,136,130,0)');
  ctx.fillStyle = bellyGrad;
  ctx.fillRect(0, 340, S, 340);

  // Dark exhaust soot weathering streaks aft of mid-fuselage
  ctx.fillStyle = 'rgba(20,24,22,0.18)';
  ctx.fillRect(620, 720, 460, 90);
  ctx.fillRect(620, 1240, 460, 90);

  // Crisp aircraft panel ring seams & longitudinal lines + fine rivets
  ctx.strokeStyle = 'rgba(24,30,28,0.42)';
  ctx.lineWidth = 3;
  bctx.strokeStyle = '#383838';
  bctx.lineWidth = 4;
  for (let u = 0; u <= S; u += 128) {
    ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u, S); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(u, 0); bctx.lineTo(u, S); bctx.stroke();
    ctx.fillStyle = 'rgba(22,28,26,0.34)';
    for (let y = 24; y < S; y += 36) ctx.fillRect(u + 6, y, 3, 3);
  }
  for (let y = 0; y <= S; y += 170) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(S, y); bctx.stroke();
  }

  // Rear cargo ramp outline & paratroop door outlines
  ctx.strokeStyle = '#1e2420';
  ctx.lineWidth = 6;
  ctx.strokeRect(210, 390, 290, 240);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 3;
  ctx.strokeRect(220, 400, 270, 220);

  // Subtle paratroop side doors + tactical stencil serial
  ctx.strokeStyle = 'rgba(20,24,22,0.75)';
  ctx.lineWidth = 5;
  ctx.strokeRect(610, 1005, 86, 150);
  ctx.strokeRect(610, 895, 86, 150);
  ctx.fillStyle = 'rgba(235,240,235,0.72)';
  ctx.font = 'bold 34px Inter, Arial, sans-serif';
  ctx.fillText('4176', 440, 1140);

  cachedCamoColor = new THREE.CanvasTexture(cc);
  cachedCamoColor.colorSpace = THREE.SRGBColorSpace;
  cachedCamoColor.anisotropy = 4;
  cachedCamoBump = new THREE.CanvasTexture(bc);
  cachedCamoBump.anisotropy = 4;
  cachedCamoRough = new THREE.CanvasTexture(rc);
  cachedCamoRough.anisotropy = 4;
  return [cachedCamoColor, cachedCamoBump, cachedCamoRough];
}

function getPafRoundelTexture(): THREE.CanvasTexture {
  if (cachedRoundelTex) return cachedRoundelTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#01411c';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(64, 64, 28, 0, Math.PI * 2);
  ctx.fill();
  cachedRoundelTex = new THREE.CanvasTexture(c);
  cachedRoundelTex.colorSpace = THREE.SRGBColorSpace;
  cachedRoundelTex.anisotropy = 4;
  return cachedRoundelTex;
}

function getPafFinFlashTexture(hoistRight: boolean): THREE.CanvasTexture {
  const existing = cachedFinFlashTex.get(hoistRight);
  if (existing) return existing;
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  if (hoistRight) {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }
  // Crisp Pakistan Air Force crescent-and-star fin flash
  const fx = 66;
  const fy = 68;
  const fw = 128;
  const fh = 84;
  ctx.fillStyle = '#01411c';
  ctx.fillRect(fx, fy, fw, fh);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(fx, fy, fw * 0.28, fh);
  ctx.beginPath();
  ctx.arc(fx + fw * 0.64, fy + fh * 0.5, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#01411c';
  ctx.beginPath();
  ctx.arc(fx + fw * 0.71, fy + fh * 0.44, 18, 0, Math.PI * 2);
  ctx.fill();
  // Tiny 5-point star
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(fx + fw * 0.79, fy + fh * 0.34, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedFinFlashTex.set(hoistRight, tex);
  return tex;
}

function getExhaustSootTexture(): THREE.CanvasTexture {
  if (cachedSootTex) return cachedSootTex;
  const [c, ctx] = makeCanvas(64, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(18,20,22,0.58)');
  g.addColorStop(0.55, 'rgba(24,26,28,0.28)');
  g.addColorStop(1, 'rgba(24,26,28,0)');
  ctx.fillStyle = g;
  ctx.fillRect(10, 0, 44, 128);
  cachedSootTex = new THREE.CanvasTexture(c);
  cachedSootTex.colorSpace = THREE.SRGBColorSpace;
  return cachedSootTex;
}

/** 1:1 UV lofted fuselage for the C-130 Hercules (`>= 48` radial segments). */
function buildC130FuselageGeometry(
  rawStations: FuselageStation[],
  radialSegs = 48,
  axialSubdivs = 4,
): THREE.BufferGeometry {
  const stations = evaluateFuselageStations(rawStations, axialSubdivs);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const zMin = stations[stations.length - 1]!.z;
  const zMax = stations[0]!.z;
  const zSpan = Math.max(0.1, zMax - zMin);

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s]!;
    const yMid = (st.yBot + st.yTop) * 0.5;
    const ry = Math.max(0.01, (st.yTop - st.yBot) * 0.5);
    const rx = Math.max(0.01, st.rx);
    const exp = 2 / (st.power ?? 2.35);
    const u = (st.z - zMin) / zSpan;

    for (let r = 0; r <= radialSegs; r++) {
      const v = r / radialSegs;
      const th = v * Math.PI * 2;
      const ct = Math.cos(th);
      const sn = Math.sin(th);
      const x = -Math.sign(ct) * Math.pow(Math.abs(ct), exp) * rx;
      const y = yMid + Math.sign(sn) * Math.pow(Math.abs(sn), exp) * ry;
      positions.push(x, y, st.z);
      uvs.push(u, v);
    }
  }
  const stride = radialSegs + 1;
  for (let s = 0; s < stations.length - 1; s++) {
    const r0 = s * stride;
    const r1 = (s + 1) * stride;
    for (let r = 0; r < radialSegs; r++) {
      const a0 = r0 + r;
      const a1 = a0 + 1;
      const b0 = r1 + r;
      const b1 = b0 + 1;
      indices.push(a0, a1, b0, a1, b1, b0);
    }
  }
  // End caps
  const fIdx = positions.length / 3;
  const first = stations[0]!;
  positions.push(0, (first.yBot + first.yTop) * 0.5, first.z);
  uvs.push(1, 0.25);
  for (let r = 0; r < radialSegs; r++) indices.push(fIdx, r + 1, r);

  const rIdx = positions.length / 3;
  const last = stations[stations.length - 1]!;
  const lastRow = (stations.length - 1) * stride;
  positions.push(0, (last.yBot + last.yTop) * 0.5, last.z);
  uvs.push(0, 0.25);
  for (let r = 0; r < radialSegs; r++) indices.push(rIdx, lastRow + r, lastRow + r + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a high-precision photorealistic PAF C-130 Hercules Tactical Transport aircraft:
 * - Sturdy 48-seg fuselage, blunt dark radome (`#1e293b`), upswept beaver-tail cargo ramp & side gear sponsons
 * - Multi-pane wrap-around greenhouse cockpit (upper eyebrows + main windshields + lower chin panes)
 * - Long straight high-mounted tapered wings (`16.2m` span), under-wing fuel pods & PAF roundels
 * - 4 turboprop nacelles with conical spinners, 4 wide-chord composite blades w/ yellow tips (batched!)
 * - Twin-wheel nose gear & tandem heavy main gear bogies grounded flush at `Y = 0` with soft contact shadows
 */
export function createC130HerculesAircraft(): AircraftInstance {
  const group = new THREE.Group();
  group.name = 'C130HerculesAircraft';
  const staticGroup = new THREE.Group();
  const mats = getSharedAircraftMaterials();
  const darkDuctMat = getDarkDuctMaterial();

  const [camoColor, camoBump, camoRough] = getC130CamoTextures();
  const camoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: camoColor,
    bumpMap: camoBump,
    bumpScale: 0.015,
    roughnessMap: camoRough,
    roughness: 0.65,
    metalness: 0.15,
  });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x556b5d, roughness: 0.65, metalness: 0.15 });
  const slateWingMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.62, metalness: 0.16 });
  const radomeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.14 });
  const deIceMat = new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.72, metalness: 0.1 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.48, metalness: 0.25 });
  const tipYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.05 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.85, metalness: 0.02 });
  const cockpitGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    roughness: 0.05,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.0,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const roundelMat = new THREE.MeshStandardMaterial({
    map: getPafRoundelTexture(),
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.62,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const sootMat = new THREE.MeshBasicMaterial({
    map: getExhaustSootTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Overall fuselage ground ambient occlusion shadow (zero tarmac slab)
  staticGroup.add(buildContactShadowPlane(5.4, 11.4));

  // 1. Sturdy C-130 Fuselage (48 radial segs) + Blunt Radome + Upswept Beaver-Tail Cargo Ramp
  const rawStations: FuselageStation[] = [
    { z: 6.2, rx: 0.18, yBot: 1.08, yTop: 1.44, power: 2.0 },
    { z: 5.82, rx: 0.56, yBot: 0.86, yTop: 1.68, power: 2.1 },
    { z: 5.38, rx: 0.84, yBot: 0.68, yTop: 2.04, power: 2.2 },
    { z: 4.65, rx: 0.94, yBot: 0.58, yTop: 2.44, power: 2.38 },
    { z: 2.5, rx: 0.96, yBot: 0.56, yTop: 2.48, power: 2.45 },
    { z: -1.45, rx: 0.96, yBot: 0.56, yTop: 2.48, power: 2.45 },
    // Steeply upswept rear beaver-tail cargo ramp section
    { z: -3.2, rx: 0.82, yBot: 1.08, yTop: 2.44, power: 2.35 },
    { z: -4.9, rx: 0.54, yBot: 1.62, yTop: 2.36, power: 2.2 },
    { z: -6.2, rx: 0.22, yBot: 1.98, yTop: 2.24, power: 2.0 },
  ];
  const evalStations = evaluateFuselageStations(rawStations, 4);
  const hullMesh = new THREE.Mesh(buildC130FuselageGeometry(rawStations, 48, 4), camoMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  staticGroup.add(hullMesh);

  // Blunt matte dark-slate radar nose radome (#1e293b)
  const radomeGeo = buildLoftedFuselage(
    [
      { z: 6.26, rx: 0.14, yBot: 1.1, yTop: 1.42, power: 2.0 },
      { z: 5.95, rx: 0.48, yBot: 0.9, yTop: 1.62, power: 2.05 },
      { z: 5.56, rx: 0.72, yBot: 0.78, yTop: 1.72, power: 2.1 },
    ],
    28,
    2,
  );
  const radome = new THREE.Mesh(radomeGeo, radomeMat);
  radome.castShadow = true;
  staticGroup.add(radome);

  // Prominent side landing-gear sponson blisters along both lower mid-fuselage flanks
  for (const side of [-1, 1] as const) {
    const sponsonGeo = buildLoftedFuselage(
      [
        { z: 2.05, rx: 0.18, yBot: 0.6, yTop: 1.06, power: 2.1 },
        { z: 1.15, rx: 0.36, yBot: 0.46, yTop: 1.32, power: 2.2 },
        { z: -0.95, rx: 0.36, yBot: 0.46, yTop: 1.32, power: 2.2 },
        { z: -1.78, rx: 0.16, yBot: 0.64, yTop: 1.1, power: 2.1 },
      ],
      20,
      2,
    );
    const sponson = new THREE.Mesh(sponsonGeo, oliveMat);
    sponson.position.x = side * 0.92;
    sponson.castShadow = true;
    staticGroup.add(sponson);

    // Side fuselage PAF circular roundel decals
    const fusRoundel = new THREE.Mesh(
      buildFuselageCurvedDecalPatch(evalStations, side, -1.85, 0.76, 1.88, 0.76, 0.012, 4, 4),
      roundelMat,
    );
    staticGroup.add(fusRoundel);
  }

  // Dorsal satcom/navigation radome blister & twin VHF blade antennas
  const dorsalDome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), oliveMat);
  dorsalDome.scale.set(0.85, 0.55, 1.3);
  dorsalDome.position.set(0, 2.5, 2.85);
  staticGroup.add(dorsalDome);

  // 2. Signature Multi-Pane Wrap-Around Greenhouse C-130 Cockpit
  for (const side of [-1, 1] as const) {
    // Main frame surround mask
    staticGroup.add(
      new THREE.Mesh(
        buildHorizontalVisorPatch({
          stations: evalStations,
          side,
          uStart: 0.0,
          uEnd: 1.0,
          zRear: 4.55,
          yBotFront: 1.72,
          yTopFront: 2.28,
          yBotSide: 1.76,
          yTopSide: 2.28,
          rearTaper: 0.04,
          offset: 0.011,
          uSegs: 16,
          vSegs: 4,
        }),
        oliveMat,
      ),
    );
    // Main curved wrap-around windshields (3 panes per side = 6 main panes)
    for (const [u0, u1] of [[0.04, 0.34], [0.4, 0.68], [0.74, 0.94]] as const) {
      staticGroup.add(
        new THREE.Mesh(
          buildHorizontalVisorPatch({
            stations: evalStations,
            side,
            uStart: u0,
            uEnd: u1,
            zRear: 4.59,
            yBotFront: 1.76,
            yTopFront: 2.04,
            yBotSide: 1.8,
            yTopSide: 2.05,
            rearTaper: 0.03,
            offset: 0.017,
            uSegs: 5,
            vSegs: 3,
          }),
          cockpitGlassMat,
        ),
      );
    }
    // Upper eyebrow windows (2 per side = 4 total)
    for (const [u0, u1] of [[0.08, 0.36], [0.44, 0.7]] as const) {
      staticGroup.add(
        new THREE.Mesh(
          buildHorizontalVisorPatch({
            stations: evalStations,
            side,
            uStart: u0,
            uEnd: u1,
            zRear: 4.82,
            yBotFront: 2.1,
            yTopFront: 2.25,
            yBotSide: 2.12,
            yTopSide: 2.25,
            rearTaper: 0.02,
            offset: 0.017,
            uSegs: 4,
            vSegs: 2,
          }),
          cockpitGlassMat,
        ),
      );
    }
    // Lower chin observation panes (2 total)
    staticGroup.add(
      new THREE.Mesh(
        buildFuselageCurvedDecalPatch(evalStations, side, 5.15, 0.32, 1.32, 0.22, 0.015, 3, 3),
        cockpitGlassMat,
      ),
    );
    // Windshield wipers
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.014), deIceMat);
    wiper.position.set(side * 0.16, 1.78, 5.62);
    wiper.rotation.set(-0.55, side * 0.2, 0);
    staticGroup.add(wiper);
  }

  // 3. High-Mounted Straight Tapered Wings (16.2m span) + Fuel Pods + 4 Turboprops
  const propGroups: THREE.Group[] = [];
  const propDiscs: THREE.Mesh[] = [];
  const propBlurMat = new THREE.MeshBasicMaterial({
    color: 0x1e242a,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Shared wide-chord blade geometry (4 blades per engine, yellow safety tips!)
  const sharedBladeGeo = new THREE.BoxGeometry(0.16, 0.92, 0.024);
  sharedBladeGeo.translate(0, 0.56, 0);
  const sharedTipGeo = new THREE.BoxGeometry(0.165, 0.16, 0.026);
  sharedTipGeo.translate(0, 1.0, 0);

  for (const side of [-1, 1] as const) {
    const wingStations: WingStation[] = [
      { x: 0, y: 2.34, zLE: 1.55, zTE: -0.78, thickness: 0.25, camber: 0.025 },
      { x: side * 3.85, y: 2.42, zLE: 1.38, zTE: -0.68, thickness: 0.21, camber: 0.02 },
      { x: side * 8.1, y: 2.52, zLE: 1.05, zTE: -0.32, thickness: 0.1, camber: 0.01 },
    ];
    const wing = new THREE.Mesh(buildAirfoilWingGeometry(wingStations), slateWingMat);
    wing.castShadow = true;
    wing.receiveShadow = true;
    staticGroup.add(wing);

    // Dark rubber leading-edge de-icing boot
    staticGroup.add(
      new THREE.Mesh(buildAirfoilLeadingEdgeGeometry(wingStations, 0.12, 0.008), deIceMat),
    );

    // Upper-wing PAF roundel decal
    const wRoundel = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), roundelMat);
    wRoundel.rotation.x = -Math.PI / 2;
    wRoundel.position.set(side * 5.95, 2.59, 0.36);
    staticGroup.add(wRoundel);

    // Under-wing external drop fuel tank pod
    const podGeo = buildLoftedFuselage(
      [
        { z: 1.4, rx: 0.04, yBot: -0.04, yTop: 0.04 },
        { z: 0.75, rx: 0.22, yBot: -0.22, yTop: 0.22 },
        { z: -0.85, rx: 0.22, yBot: -0.22, yTop: 0.22 },
        { z: -1.45, rx: 0.04, yBot: -0.04, yTop: 0.04 },
      ],
      16,
      2,
    );
    const pod = new THREE.Mesh(podGeo, oliveMat);
    pod.position.set(side * 3.62, 1.88, 0.42);
    pod.castShadow = true;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 1.1), slateWingMat);
    pylon.position.set(side * 3.62, 2.15, 0.42);
    staticGroup.add(pod, pylon);

    // Wingtip navigation lens (red port, green starboard)
    const nav = createWingtipNavLens(side < 0);
    nav.position.set(side * 8.12, 2.54, 0.6);
    staticGroup.add(nav);

    // 2 Turboprop engine nacelles per wing (inboard ±2.28, outboard ±5.02)
    for (const exAbs of [2.28, 5.02]) {
      const ex = side * exAbs;
      const ey = exAbs < 3 ? 2.14 : 2.22;
      const ez = exAbs < 3 ? 1.56 : 1.4;

      const nacGeo = buildLoftedFuselage(
        [
          { z: 1.05, rx: 0.26, yBot: -0.24, yTop: 0.24 },
          { z: 0.55, rx: 0.34, yBot: -0.34, yTop: 0.32 },
          { z: -0.78, rx: 0.3, yBot: -0.28, yTop: 0.28 },
          { z: -1.25, rx: 0.14, yBot: -0.14, yTop: 0.14 },
        ],
        20,
        2,
      );
      const nac = new THREE.Mesh(nacGeo, oliveMat);
      nac.position.set(ex, ey, ez);
      nac.castShadow = true;
      staticGroup.add(nac);

      // Characteristic chin air intake + dark exhaust pipe
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.36), darkDuctMat);
      intake.position.set(ex, ey - 0.28, ez + 0.72);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.42, 10), deIceMat);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(ex, ey + 0.08, ez - 1.24);
      staticGroup.add(intake, exhaust);

      // Subtle exhaust soot streak on upper wing behind each nacelle
      const soot = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.35), sootMat);
      soot.rotation.x = -Math.PI / 2;
      soot.position.set(ex, ey + (exAbs < 3 ? 0.36 : 0.33), ez - 1.52);
      staticGroup.add(soot);

      // Spinning 4-blade composite propeller w/ conical spinner & bright yellow safety tips
      const propGroup = new THREE.Group();
      propGroup.userData['dynamic'] = true;
      propGroup.position.set(ex, ey, ez + 1.12);
      const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.48, 16), radomeMat);
      spinner.rotation.x = Math.PI / 2;
      spinner.position.z = 0.2;
      propGroup.add(spinner);

      for (let b = 0; b < 4; b++) {
        const arm = new THREE.Group();
        arm.rotation.z = (b / 4) * Math.PI * 2 + 0.2;
        const blade = new THREE.Mesh(sharedBladeGeo, bladeMat);
        blade.rotation.y = 0.36;
        const tip = new THREE.Mesh(sharedTipGeo, tipYellowMat);
        tip.rotation.y = 0.36;
        arm.add(blade, tip);
        propGroup.add(arm);
      }
      optimizeStaticGroup(propGroup);
      propGroups.push(propGroup);
      group.add(propGroup);

      const disc = new THREE.Mesh(new THREE.CircleGeometry(1.08, 20), propBlurMat);
      disc.position.set(ex, ey, ez + 1.14);
      disc.visible = false;
      disc.userData['dynamic'] = true;
      propDiscs.push(disc);
      group.add(disc);
    }
  }

  // Tall conventional C-130 vertical stabilizer + PAF fin flash + horizontal tailplanes
  const vFinStations: FinStation[] = [
    { y: 2.26, zLE: -2.4, zTE: -5.95, halfThick: 0.14 },
    { y: 3.65, zLE: -3.95, zTE: -6.12, halfThick: 0.105 },
    { y: 5.08, zLE: -4.95, zTE: -6.22, halfThick: 0.072 },
  ];
  const vFin = new THREE.Mesh(buildVerticalFinGeometry(vFinStations), oliveMat);
  vFin.castShadow = true;
  staticGroup.add(vFin);

  for (const side of [-1, 1] as const) {
    const finFlashMat = new THREE.MeshStandardMaterial({
      map: getPafFinFlashTexture(side === 1),
      transparent: true,
      alphaTest: 0.1,
      roughness: 0.62,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const finDecal = new THREE.Mesh(
      buildVerticalFinDecalGeometry(vFinStations, side, 2.55, 4.95, 0.008, 12, 8),
      finFlashMat,
    );
    staticGroup.add(finDecal);

    const hTailStations: WingStation[] = [
      { x: 0, y: 2.18, zLE: -4.55, zTE: -5.95, thickness: 0.11, camber: 0 },
      { x: side * 3.25, y: 2.26, zLE: -5.18, zTE: -5.98, thickness: 0.055, camber: 0 },
    ];
    const hTail = new THREE.Mesh(buildAirfoilWingGeometry(hTailStations), slateWingMat);
    hTail.castShadow = true;
    staticGroup.add(hTail);
  }

  // 4. Twin-Wheel Nose Gear & Heavy Tandem Main Landing Gear Bogies (grounded flush at Y = 0!)
  const addWheelPair = (x: number, z: number, radius: number, width: number, sep: number) => {
    for (const s of [-1, 1] as const) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(x + s * sep, radius, z);
      tire.castShadow = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, width + 0.02, 10), mats.silver);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(x + s * sep, radius, z);
      staticGroup.add(tire, hub);
    }
  };

  // Twin-wheel nose gear under flight deck (z = +4.45)
  const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.56, 10), mats.silver);
  noseStrut.position.set(0, 0.48, 4.45);
  staticGroup.add(noseStrut);
  addWheelPair(0, 4.45, 0.22, 0.12, 0.14);
  const noseShadow = buildContactShadowPlane(0.85, 0.85);
  noseShadow.position.set(0, 0.012, 4.45);
  staticGroup.add(noseShadow);

  // Heavy tandem main gear bogies (2 big wheels in a row per side!) tucked inside lower sponsons
  for (const side of [-1, 1] as const) {
    const gx = side * 1.04;
    for (const gz of [-0.46, 0.46]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.54, 10), mats.silver);
      strut.position.set(gx, 0.56, gz);
      staticGroup.add(strut);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 18), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(gx, 0.34, gz);
      tire.castShadow = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 10), mats.silver);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(gx, 0.34, gz);
      staticGroup.add(tire, hub);
    }
    const mgShadow = buildContactShadowPlane(1.1, 2.05);
    mgShadow.position.set(gx, 0.012, 0);
    staticGroup.add(mgShadow);
  }

  // Navigation & anti-collision strobe rig
  const navRig = createAircraftNavRig([-8.12, 2.54, 0.6], [8.12, 2.54, 0.6], [0, 2.15, -6.24], [0, 5.12, -5.58]);
  group.add(navRig.group);

  optimizeStaticGroup(staticGroup);
  group.add(staticGroup);

  return {
    group,
    update(dt: number, elapsed: number, state: AircraftAnimState) {
      const clampedDt = Math.min(dt, 0.05);
      const spinSpeed = state.enginesOn ? 24.0 : 0.0;
      if (spinSpeed > 0) {
        for (let i = 0; i < propGroups.length; i++) {
          propGroups[i]!.rotation.z += spinSpeed * clampedDt;
          propDiscs[i]!.visible = true;
        }
      } else {
        for (let i = 0; i < propDiscs.length; i++) propDiscs[i]!.visible = false;
      }
      navRig.update(elapsed, state.navLightsOn);
    },
  };
}
