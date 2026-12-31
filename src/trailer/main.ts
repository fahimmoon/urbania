import * as THREE from 'three';
import { TextureLibrary } from '../assets/TextureLibrary';
import { createWhiteHouseComplex } from '../buildings/models/whitehouse/WhiteHouseComplex';
import { EventBus } from '../core/EventBus';
import type { CityState } from '../core/types';
import { createEisenhowerBuilding } from '../game/buildings/EisenhowerBuilding';
import { createSecurityWatchtowerProp } from '../game/props/SecurityWatchtowerProp';
import { BuildGridOverlay } from '../game/ui/BuildGridOverlay';
import { RoadChunkRenderer } from '../roads/RoadChunkRenderer';
import { RoadGraph } from '../roads/RoadGraph';
import { URBANIA_THEME } from '../theme/UrbaniaTheme';
import { TrailerAudio } from './TrailerAudio';
import {
  createTrailerCheckpoint,
  createTrailerConstructionSite,
} from './TrailerSceneHelpers';
import {
  createTrailerHelicopter,
  createTrailerLimo,
  createTrailerSuv,
} from './TrailerVehicles';

const TRAILER_DURATION_SEC = 42.0;

interface CameraShot {
  startSec: number;
  endSec: number;
  badge: string;
  title: string;
  subtitle: string;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromLook: [number, number, number];
  toLook: [number, number, number];
  fromFov: number;
  toFov: number;
}

const SHOTS: CameraShot[] = [
  {
    startSec: 0,
    endSec: 5.5,
    badge: 'WELCOME TO',
    title: 'URBANIA',
    subtitle: 'Build and command your capital',
    fromPos: [-92, 2.2, 41.5],
    toPos: [-12, 16, 44],
    fromLook: [-72, 1.4, 35.6],
    toLook: [0, 6.0, 0],
    fromFov: 40,
    toFov: 42,
  },
  {
    startSec: 5.5,
    endSec: 12.0,
    badge: 'CHAPTER I · BUILD',
    title: 'SHAPE THE DISTRICT',
    subtitle: 'Draw roads, place homes, and grow your city',
    fromPos: [-106, 28, 142],
    toPos: [-96, 23, 134],
    fromLook: [-80, 1.5, 115],
    toLook: [-78, 1.5, 115],
    fromFov: 44,
    toFov: 44,
  },
  {
    startSec: 12.0,
    endSec: 19.5,
    badge: 'CHAPTER II · SECURE',
    title: 'GATE ENTRY',
    subtitle: 'Automated barriers & guardhouse screening',
    fromPos: [-46, 5.4, 46.5],
    toPos: [-20, 5.8, 46.5],
    fromLook: [-34, 1.6, 34.8],
    toLook: [-28, 1.6, 34.8],
    fromFov: 40,
    toFov: 40,
  },
  {
    startSec: 19.5,
    endSec: 30.5,
    badge: 'CHAPTER III · ARRIVAL',
    title: 'PRESIDENTIAL ARRIVAL',
    subtitle: 'Marine One landing & motorcade through the North Gate',
    fromPos: [-42, 23.0, 50.0],
    toPos: [-32, 19.0, 44.0],
    fromLook: [-8, 5.0, 2.0],
    toLook: [-4, 4.0, 2.0],
    fromFov: 44,
    toFov: 44,
  },
  {
    startSec: 30.5,
    endSec: 35.0,
    badge: 'CHAPTER IV · DISTRICT',
    title: 'A LIVING CAPITAL',
    subtitle: 'Every avenue, courtyard, and plaza connected',
    fromPos: [44, 18, -24],
    toPos: [48, 24, 28],
    fromLook: [-12, 4, -4],
    toLook: [-18, 5, 2],
    fromFov: 44,
    toFov: 44,
  },
  {
    startSec: 35.0,
    endSec: TRAILER_DURATION_SEC,
    badge: 'PLAY NOW',
    title: 'URBANIA',
    subtitle: 'Design. Secure. Command.',
    fromPos: [-52, 36, 64],
    toPos: [-18, 46, 70],
    fromLook: [-24, 4, 0],
    toLook: [-18, 4, 0],
    fromFov: 44,
    toFov: 44,
  },
];

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function bootstrapTrailer(): void {
  const canvasHost = document.getElementById('trailer-canvas');
  if (!canvasHost) return;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xef9c6c);
  scene.fog = new THREE.Fog(0xef9c6c, 260, 650);

  const camera = new THREE.PerspectiveCamera(
    42,
    Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
    0.5,
    900,
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  canvasHost.appendChild(renderer.domElement);

  // Light-cloud dusk sky dome: deep blue zenith -> soft pink middle -> warm orange horizon
  const skyGeo = new THREE.SphereGeometry(620, 28, 18);
  const skyPos = skyGeo.getAttribute('position');
  const skyColors = new Float32Array(skyPos.count * 3);
  const cHorizon = new THREE.Color(0xef9c6c);
  const cPink = new THREE.Color(0xd4869e);
  const cZenith = new THREE.Color(0x1d3866);
  const cTmp = new THREE.Color();
  for (let i = 0; i < skyPos.count; i++) {
    const ny = THREE.MathUtils.clamp(skyPos.getY(i) / 620, 0, 1);
    if (ny < 0.18) {
      cTmp.copy(cHorizon).lerp(cPink, ny / 0.18);
    } else {
      cTmp.copy(cPink).lerp(cZenith, (ny - 0.18) / 0.82);
    }
    skyColors[i * 3] = cTmp.r;
    skyColors[i * 3 + 1] = cTmp.g;
    skyColors[i * 3 + 2] = cTmp.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Procedural soft scattered dusk clouds (~25% sky coverage, drifting deterministically)
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfbe5d8,
    emissive: 0x4b2c3b,
    emissiveIntensity: 0.28,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.82,
    fog: false,
  });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let c = 0; c < 14; c++) {
    const angle = (c / 14) * Math.PI * 2 + (c % 3) * 0.18;
    const dist = 190 + (c % 4) * 38;
    const cy = 68 + (c % 3) * 14;
    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(angle) * dist, cy, Math.sin(angle) * dist);
    cluster.rotation.y = -angle;
    for (let p = 0; p < 4; p++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set((p - 1.5) * 9, (p % 2) * 2.6, ((p + 1) % 2) * 3.5);
      puff.scale.set(11 + (p % 2) * 4, 4.2 + (p % 3) * 1.4, 7.5 + (p % 2) * 3);
      cluster.add(puff);
    }
    cloudGroup.add(cluster);
  }
  scene.add(cloudGroup);

  // Cool blue fill light + low warm dusk sun for long soft shadows & readable walls
  const hemi = new THREE.HemisphereLight(
    0x6b93c8,
    0x3c434f,
    0.52,
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(
    0xffb578,
    1.55,
  );
  sun.position.set(115, 48, 78);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 300;
  const d = 110;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.045;
  scene.add(sun);

  // Seamless meadow ground
  const groundGeo = new THREE.PlaneGeometry(512, 512);
  groundGeo.rotateX(-Math.PI / 2);
  const meadowTex = TextureLibrary.getInstance().getSeamlessMeadowTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: meadowTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // 1) White House Complex at origin (exclude static helipad & parked vehicles in trailer only)
  const whiteHouse = createWhiteHouseComplex(URBANIA_THEME, {
    includeHelipadMarineOne: false,
    includeParkedVehicles: false,
  });
  scene.add(whiteHouse);

  // 2) Eisenhower Executive Office Building across West Executive Drive
  const eeob = createEisenhowerBuilding();
  eeob.group.position.set(-80, 0, 0);
  scene.add(eeob.group);

  // 2b) Ground Plaza, Twin Driveways, Steps, Lamps & Trees bridging EEOB (z = 23) to Pennsylvania Ave (z = 29..30.8)
  const eeobPlazaGroup = new THREE.Group();
  const plazaStoneMat = new THREE.MeshStandardMaterial({ color: 0xe2dbd0, roughness: 0.84, metalness: 0.02 });
  const plazaAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.9, metalness: 0.0 });
  const plazaTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.85, metalness: 0.02 });
  const plazaLeafMat = new THREE.MeshStandardMaterial({ color: 0x6f9e52, roughness: 0.82, metalness: 0.02 });
  const plazaPostMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.6, metalness: 0.2 });
  const plazaGlobeMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    emissive: 0xffe5a8,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  const plazaSlab = new THREE.Mesh(new THREE.BoxGeometry(62.0, 0.08, 6.2), plazaStoneMat);
  plazaSlab.position.set(-80, 0.02, 26.0);
  plazaSlab.receiveShadow = true;
  eeobPlazaGroup.add(plazaSlab);

  const centerWalk = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.1, 6.4), plazaStoneMat);
  centerWalk.position.set(-80, 0.03, 26.1);
  centerWalk.receiveShadow = true;
  eeobPlazaGroup.add(centerWalk);

  for (const dx of [-93.5, -66.5]) {
    const drive = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 8.0), plazaAsphaltMat);
    drive.position.set(dx, 0.045, 27.0);
    drive.receiveShadow = true;
    eeobPlazaGroup.add(drive);
  }

  for (const lx of [-103, -86, -74, -57]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.8, 8), plazaPostMat);
    post.position.set(lx, 1.46, 28.4);
    post.castShadow = true;
    eeobPlazaGroup.add(post);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), plazaGlobeMat);
    globe.position.set(lx, 2.95, 28.4);
    eeobPlazaGroup.add(globe);
  }
  for (const tx of [-107, -99, -61, -53]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.7, 8), plazaTrunkMat);
    trunk.position.set(tx, 0.9, 26.6);
    trunk.castShadow = true;
    eeobPlazaGroup.add(trunk);
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), plazaLeafMat);
    canopy.position.set(tx, 2.45, 26.6);
    canopy.castShadow = true;
    eeobPlazaGroup.add(canopy);
  }
  scene.add(eeobPlazaGroup);

  // 3) Showcase Road Network (2-Lane, Internal Executive, One-Way)
  const eventBus = new EventBus();
  const state: CityState = {
    version: 1,
    simTimeSeconds: 540,
    simSpeed: 1,
    toolMode: 'hand',
    infoView: 'NONE',
    selectedRoadType: 'road_2lane',
    selectedBuildingCatalogId: 'civic_town_hall_01',
    inspectedEntityId: null,
    nodes: {},
    segments: {},
    laneEdges: {},
    sidewalkEdges: {},
    signals: {},
    buildings: {},
    vehicles: {},
    citizens: {},
    incidents: {},
    metrics: {
      population: 0,
      funds: 250000,
      happinessAvg: 100,
      activeVehicles: 0,
      activePedestrians: 0,
      activeIncidents: 0,
    },
  };
  const roadGraph = new RoadGraph(state, eventBus);
  const roadChunks = new RoadChunkRenderer(scene, state);

  // Step 1: Connected city road grid with true 4-way intersection nodes (no crossing sidewalks/bollards)
  roadChunks.setDrivewayBlocker((wx, wz, margin) => {
    // Keep checkpoint zone (-32, 34) and North Gate aprons (±22.5, 29) clear of roadside trees/lamps
    if (Math.abs(wx - -32) < 6.5 + margin && Math.abs(wz - 34) < 6.0 + margin) return true;
    if (Math.abs(Math.abs(wx) - 22.5) < 3.2 + margin && Math.abs(wz - 29.5) < 4.5 + margin) return true;
    return false;
  });

  const roadSegs = [
    // East-West avenues split cleanly at x = -44 and x = +46
    roadGraph.addRoadSegment({ x: -120, z: 34 }, { x: -44, z: 34 }, 'road_2lane'),
    roadGraph.addRoadSegment({ x: -44, z: 34 }, { x: 46, z: 34 }, 'road_2lane'),
    roadGraph.addRoadSegment({ x: 46, z: 34 }, { x: 96, z: 34 }, 'road_2lane'),

    roadGraph.addRoadSegment({ x: -120, z: 78 }, { x: -44, z: 78 }, 'road_2lane'),
    roadGraph.addRoadSegment({ x: -44, z: 78 }, { x: 46, z: 78 }, 'road_2lane'),
    roadGraph.addRoadSegment({ x: 46, z: 78 }, { x: 96, z: 78 }, 'road_2lane'),

    roadGraph.addRoadSegment({ x: -120, z: -56 }, { x: -44, z: -56 }, 'road_2lane'),
    roadGraph.addRoadSegment({ x: -44, z: -56 }, { x: 46, z: -56 }, 'road_2lane'),
    roadGraph.addRoadSegment({ x: 46, z: -56 }, { x: 96, z: -56 }, 'road_2lane'),

    // North-South streets split cleanly at z = 34
    roadGraph.addRoadSegment({ x: -44, z: 78 }, { x: -44, z: 34 }, 'road_internal_campus'),
    roadGraph.addRoadSegment({ x: -44, z: 34 }, { x: -44, z: -56 }, 'road_internal_campus'),

    roadGraph.addRoadSegment({ x: 46, z: 78 }, { x: 46, z: 34 }, 'road_one_way_01'),
    roadGraph.addRoadSegment({ x: 46, z: 34 }, { x: 46, z: -56 }, 'road_one_way_01'),

    roadGraph.addRoadSegment({ x: -120, z: 78 }, { x: -120, z: 34 }, 'road_2lane'),
    roadGraph.addRoadSegment({ x: -120, z: 34 }, { x: -120, z: -56 }, 'road_2lane'),

    roadGraph.addRoadSegment({ x: 96, z: 78 }, { x: 96, z: 34 }, 'road_2lane'),
    roadGraph.addRoadSegment({ x: 96, z: 34 }, { x: 96, z: -56 }, 'road_2lane'),
  ];
  for (const segRes of roadSegs) {
    for (const k of segRes.dirtyChunkKeys) {
      roadChunks.markChunkDirty(k);
    }
  }
  roadChunks.update(0.016);

  // White House North sidewalk promenade + flush asphalt driveway aprons into Pennsylvania Ave
  const whNorthPromenade = new THREE.Mesh(
    new THREE.BoxGeometry(78.0, 0.08, 1.5),
    plazaStoneMat,
  );
  whNorthPromenade.position.set(0, 0.03, 28.45);
  whNorthPromenade.receiveShadow = true;
  scene.add(whNorthPromenade);

  for (const gx of [-22.5, 22.5]) {
    const gateApron = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.06, 4.0),
      plazaAsphaltMat,
    );
    gateApron.position.set(gx, 0.048, 29.2);
    gateApron.receiveShadow = true;
    scene.add(gateApron);

    for (const cs of [-1, 1]) {
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.11, 3.8),
        plazaStoneMat,
      );
      curb.position.set(gx + cs * 1.88, 0.055, 29.1);
      curb.receiveShadow = true;
      scene.add(curb);
    }
  }

  // West & East compound gate aprons connecting to West Executive Drive & East One-Way Ave
  const westGateApron = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 4.2), plazaAsphaltMat);
  westGateApron.position.set(-40.2, 0.048, 11.5);
  westGateApron.receiveShadow = true;
  scene.add(westGateApron);

  const eastGateApron = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 4.2), plazaAsphaltMat);
  eastGateApron.position.set(40.8, 0.048, 11.7);
  eastGateApron.receiveShadow = true;
  scene.add(eastGateApron);

  // Trailer-only wrought-iron double swing gate at White House North-West Gate (-22.5, 0, 27.4)
  const northGateIronMat = new THREE.MeshStandardMaterial({
    color: 0x23272e,
    roughness: 0.55,
    metalness: 0.2,
  });
  const makeGateLeaf = (dirSign: number) => {
    const leaf = new THREE.Group();
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.06), northGateIronMat);
    frameTop.position.set(dirSign * 0.78, 2.25, 0);
    leaf.add(frameTop);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.06), northGateIronMat);
    frameBot.position.set(dirSign * 0.78, 0.15, 0);
    leaf.add(frameBot);
    for (let p = 0; p < 7; p++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.25, 0.04), northGateIronMat);
      bar.position.set(dirSign * (0.12 + p * 0.22), 1.2, 0);
      bar.castShadow = true;
      leaf.add(bar);
    }
    return leaf;
  };
  const gateLeafLeft = makeGateLeaf(1);
  gateLeafLeft.position.set(-24.1, 0, 27.4);
  scene.add(gateLeafLeft);
  const gateLeafRight = makeGateLeaf(-1);
  gateLeafRight.position.set(-20.9, 0, 27.4);
  scene.add(gateLeafRight);

  // Smooth CatmullRomCurve3 path from outside frame on Pennsylvania Ave through North Gate onto curved driveway
  const gateEntryCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-76.0, 0, 35.6),
    new THREE.Vector3(-42.0, 0, 35.6),
    new THREE.Vector3(-23.5, 0, 33.8),
    new THREE.Vector3(-22.5, 0, 27.4),
    new THREE.Vector3(-22.2, 0, 19.2),
    new THREE.Vector3(-15.8, 0, 12.0),
    new THREE.Vector3(-5.0, 0, 8.2),
    new THREE.Vector3(8.5, 0, 8.2),
  ]);
  const gateCurveLen = gateEntryCurve.getLength();
  const gateTmpPos = new THREE.Vector3();
  const gateTmpTan = new THREE.Vector3();

  // 4) Deterministic Trailer Security Checkpoint on Pennsylvania Ave (x = -32, z = 34)
  const checkpoint = createTrailerCheckpoint();
  checkpoint.group.position.set(-32, 0, 34);
  checkpoint.group.rotation.y = Math.PI / 2;
  scene.add(checkpoint.group);

  // 4b) Clear-ground "SHAPE THE DISTRICT" Construction Site at (-80, 0, 115)
  const constructionSite = createTrailerConstructionSite();
  scene.add(constructionSite.group);

  // 5) Watchtowers (wt1 animates rising in Act 2!)
  const wt1 = createSecurityWatchtowerProp();
  wt1.group.position.set(-54, 0, 26);
  wt1.group.rotation.y = Math.PI * 0.25;
  scene.add(wt1.group);

  const wt2 = createSecurityWatchtowerProp();
  wt2.group.position.set(54, 0, 26);
  wt2.group.rotation.y = -Math.PI * 0.25;
  scene.add(wt2.group);

  // 6) Cruising Presidential Motorcade
  const beast = createTrailerLimo();
  beast.group.rotation.y = Math.PI / 2;
  scene.add(beast.group);

  const subLead = createTrailerSuv(false);
  subLead.group.rotation.y = Math.PI / 2;
  scene.add(subLead.group);

  const subRear = createTrailerSuv(true);
  subRear.group.rotation.y = Math.PI / 2;
  scene.add(subRear.group);

  // 7) Showcase Marine One (descends onto helipad in Act IV!)
  const marineOne = createTrailerHelicopter();
  marineOne.group.position.set(0, 0.056, -18.5);
  marineOne.group.rotation.y = -Math.PI / 2;
  scene.add(marineOne.group);

  // 8) Radial Build Grid for Act 2
  const buildGrid = new BuildGridOverlay(scene);

  // UI Elements
  const audio = new TrailerAudio();
  const startScreen = document.getElementById('start-screen');
  const startBtn = document.getElementById('btn-start-watch');
  const overlayEl = document.getElementById('trailer-overlay');
  const overlayBadge = document.getElementById('trailer-badge');
  const overlayTitle = document.getElementById('trailer-title');
  const overlaySub = document.getElementById('trailer-sub');
  const fadeCurtain = document.getElementById('shot-fade');
  const endCta = document.getElementById('trailer-end-cta');
  const playBtn = document.getElementById('ctrl-play');
  const muteBtn = document.getElementById('ctrl-mute');
  const replayBtn = document.getElementById('ctrl-replay');
  const scrubber = document.getElementById('ctrl-scrub') as HTMLInputElement | null;
  const timecodeEl = document.getElementById('ctrl-time');

  let elapsedSec = 0;
  let paused = true;
  let lastShotIdx = -1;

  const beginPlayback = () => {
    audio.initOnGesture();
    if (startScreen) startScreen.style.display = 'none';
    paused = false;
    syncControlsUi();
  };
  startBtn?.addEventListener('click', beginPlayback);
  startScreen?.addEventListener('click', beginPlayback);

  const syncControlsUi = () => {
    if (playBtn) playBtn.textContent = paused ? '▶ Play' : '❚❚ Pause';
    if (muteBtn) muteBtn.textContent = audio.isMuted() ? '🔇 Muted' : '🔊 Sound';
  };

  playBtn?.addEventListener('click', () => {
    audio.initOnGesture();
    if (elapsedSec >= TRAILER_DURATION_SEC) elapsedSec = 0;
    paused = !paused;
    syncControlsUi();
  });

  muteBtn?.addEventListener('click', () => {
    audio.initOnGesture();
    audio.setMuted(!audio.isMuted());
    syncControlsUi();
  });

  replayBtn?.addEventListener('click', () => {
    audio.initOnGesture();
    elapsedSec = 0;
    paused = false;
    syncControlsUi();
  });

  scrubber?.addEventListener('input', () => {
    audio.initOnGesture();
    elapsedSec = (Number(scrubber.value) / 1000) * TRAILER_DURATION_SEC;
  });

  document.querySelectorAll<HTMLButtonElement>('.chapter-dot').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.initOnGesture();
      const t = Number(btn.dataset['time'] ?? '0');
      elapsedSec = t;
      paused = false;
      syncControlsUi();
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      audio.initOnGesture();
      if (elapsedSec >= TRAILER_DURATION_SEC) {
        elapsedSec = 0;
      }
      paused = !paused;
      syncControlsUi();
    } else if (e.key.toLowerCase() === 'm') {
      audio.initOnGesture();
      audio.setMuted(!audio.isMuted());
      syncControlsUi();
    }
  });

  window.addEventListener('pointerdown', () => audio.initOnGesture(), { once: true });

  window.addEventListener('resize', () => {
    camera.aspect = Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let lastMs = performance.now();
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  const animate = (nowMs: number) => {
    const dt = Math.min((nowMs - lastMs) / 1000, 0.05);
    lastMs = nowMs;

    if (!paused) {
      elapsedSec += dt;
      if (elapsedSec >= TRAILER_DURATION_SEC) {
        elapsedSec = TRAILER_DURATION_SEC;
        paused = true;
        syncControlsUi();
      }
    }

    let shotIdx = SHOTS.length - 1;
    for (let i = 0; i < SHOTS.length; i++) {
      const s = SHOTS[i]!;
      if (elapsedSec >= s.startSec && elapsedSec < s.endSec) {
        shotIdx = i;
        break;
      }
    }
    const shot = SHOTS[shotIdx]!;
    const rawT = (elapsedSec - shot.startSec) / Math.max(0.01, shot.endSec - shot.startSec);
    const shotT = easeInOutCubic(rawT);

    // Subtle transition dip at shot cuts
    if (fadeCurtain) {
      const edgeDist = Math.min(elapsedSec - shot.startSec, shot.endSec - elapsedSec);
      const fadeAlpha =
        shotIdx === SHOTS.length - 1 && elapsedSec > shot.startSec + 1.0
          ? 0
          : edgeDist < 0.25
            ? (1 - edgeDist / 0.25) * 0.72
            : 0;
      fadeCurtain.style.opacity = fadeAlpha.toFixed(3);
    }

    // Deterministic motorcade motion:
    // - 0 .. 19.5s: cruising East along Pennsylvania Ave (z = 35.6)
    // - 19.5 .. 30.5s: arriving simultaneously with Marine One through opening North Gate (-22.5, 27.4) onto driveway
    // - > 30.5s: parked cleanly at North Portico entrance
    if (elapsedSec >= 19.5) {
      const aShare = Math.min(1, (elapsedSec - 19.5) / 11.0);
      const openFactor =
        aShare < 0.18
          ? easeInOutCubic(aShare / 0.18)
          : aShare > 0.85
            ? 1 - easeInOutCubic((aShare - 0.85) / 0.15)
            : 1.0;
      gateLeafLeft.rotation.y = openFactor * 1.45;
      gateLeafRight.rotation.y = -openFactor * 1.45;

      const driveT = easeInOutCubic(Math.min(1, aShare / 0.88));
      const leadU = THREE.MathUtils.lerp(0.16, 0.99, driveT);
      const spacingU = 7.0 / gateCurveLen;
      const placeOnCurve = (
        veh: { group: THREE.Group },
        u: number,
        updateFn: (dist: number) => void,
      ) => {
        const uc = THREE.MathUtils.clamp(u, 0.001, 0.999);
        gateEntryCurve.getPointAt(uc, gateTmpPos);
        gateEntryCurve.getTangentAt(uc, gateTmpTan);
        veh.group.position.copy(gateTmpPos);
        veh.group.rotation.set(0, Math.atan2(gateTmpTan.x, gateTmpTan.z), 0);
        updateFn(uc * gateCurveLen);
      };

      placeOnCurve(subLead, leadU, (d) => subLead.update(elapsedSec, true, d));
      placeOnCurve(beast, leadU - spacingU, (d) => beast.update(elapsedSec, d));
      placeOnCurve(subRear, leadU - spacingU * 2, (d) => subRear.update(elapsedSec, true, d));
    } else {
      // Slow down slightly near booth (t ~ 0.55) then speed up cleanly
      const rawMotorT =
        elapsedSec < 12.0
          ? (elapsedSec / 12.0) * 0.22
          : 0.22 + ((elapsedSec - 12.0) / 7.5) * 0.78;
      const motorT = rawMotorT - 0.035 * Math.sin(rawMotorT * Math.PI * 2);
      const motorX = THREE.MathUtils.lerp(-84, -4, motorT);
      const motorDist = motorX + 84;
      gateLeafLeft.rotation.y = 0;
      gateLeafRight.rotation.y = 0;
      subLead.group.position.set(motorX + 9.2, 0, 35.6);
      subLead.group.rotation.set(0, Math.PI / 2, 0);
      beast.group.position.set(motorX, 0, 35.6);
      beast.group.rotation.set(0, Math.PI / 2, 0);
      subRear.group.position.set(motorX - 9.2, 0, 35.6);
      subRear.group.rotation.set(0, Math.PI / 2, 0);
      beast.update(elapsedSec, motorDist);
      subLead.update(elapsedSec, true, motorDist);
      subRear.update(elapsedSec, true, motorDist);
    }

    // Marine One deterministic approach, hover, touchdown & stairs unfold
    const heliResult = marineOne.update(elapsedSec);
    eeob.update?.(elapsedSec);

    if (shotIdx === 2) {
      // Clear view of barrier, booth, guard, and all 3 cars with zero bush blocking
      const bx = beast.group.position.x;
      const trackLead = THREE.MathUtils.lerp(-6.5, 4.5, shotT);
      camPos.set(bx + trackLead, THREE.MathUtils.lerp(4.6, 5.2, shotT), 45.8);
      camLook.set(bx + 0.5, 1.5, 34.8);
    } else {
      camPos.set(
        THREE.MathUtils.lerp(shot.fromPos[0], shot.toPos[0], shotT),
        THREE.MathUtils.lerp(shot.fromPos[1], shot.toPos[1], shotT),
        THREE.MathUtils.lerp(shot.fromPos[2], shot.toPos[2], shotT),
      );
      camLook.set(
        THREE.MathUtils.lerp(shot.fromLook[0], shot.toLook[0], shotT),
        THREE.MathUtils.lerp(shot.fromLook[1], shot.toLook[1], shotT),
        THREE.MathUtils.lerp(shot.fromLook[2], shot.toLook[2], shotT),
      );
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    const targetFov = THREE.MathUtils.lerp(shot.fromFov, shot.toFov, shotT);
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    // Dusk sun & deterministic slow cloud drift
    cloudGroup.rotation.y = elapsedSec * 0.0045;
    sun.position.set(115, 48, 78);

    if (shotIdx !== lastShotIdx) {
      lastShotIdx = shotIdx;
      if (overlayEl) {
        overlayEl.classList.remove('animate-in');
        void overlayEl.offsetWidth;
        overlayEl.classList.add('animate-in');
      }
      if (overlayBadge) overlayBadge.textContent = shot.badge;
      if (overlayTitle) overlayTitle.textContent = shot.title;
      if (overlaySub) overlaySub.textContent = shot.subtitle;
    }
    if (endCta) {
      endCta.classList.toggle('visible', elapsedSec >= 35.5);
    }

    // Scene 2: "SHAPE THE DISTRICT" clear-ground construction + radial build grid
    constructionSite.update(elapsedSec);
    const showGrid = shotIdx === 1;
    buildGrid.setVisible(showGrid);
    if (showGrid) {
      const cPos = constructionSite.getCursorWorldPos();
      if (cPos) {
        buildGrid.updateCursor(cPos.x, cPos.z);
      }
    }

    // Scene 1: Barrier lifts from hinge 0->85 deg in 0.8s when lead car is ~8u away (-40),
    // stays up until last car passes by 4u (-28), then lowers smoothly in 0.8s.
    let barrierOpen01 = 0;
    if (elapsedSec < 19.5) {
      const leadX = subLead.group.position.x;
      const rearX = subRear.group.position.x;
      const liftT = THREE.MathUtils.clamp((leadX - -40.0) / 6.0, 0, 1);
      const closeT = THREE.MathUtils.clamp((rearX - -28.0) / 6.0, 0, 1);
      barrierOpen01 = easeInOutCubic(liftT) * (1 - easeInOutCubic(closeT));
    }
    checkpoint.update(barrierOpen01, beast.group.position.x, beast.group.position.z);

    wt1.update(dt, elapsedSec);
    wt2.update(dt, elapsedSec + 1.6);

    const heliDist = camPos.distanceTo(marineOne.group.position);
    const rotorDistAtten = THREE.MathUtils.clamp(1.0 - (heliDist - 12) / 42, 0.15, 1.0);
    const carDist = camPos.distanceTo(beast.group.position);
    const engineDistAtten = THREE.MathUtils.clamp(1.0 - (carDist - 6) / 36, 0.15, 1.0);

    audio.update(
      elapsedSec,
      shotIdx,
      paused,
      heliResult.rotorGain * rotorDistAtten,
      engineDistAtten,
      barrierOpen01 >= 0.5,
    );

    if (scrubber) {
      scrubber.value = String(Math.round((elapsedSec / TRAILER_DURATION_SEC) * 1000));
    }
    if (timecodeEl) {
      const cur = Math.floor(elapsedSec);
      const tot = Math.floor(TRAILER_DURATION_SEC);
      timecodeEl.textContent = `00:${String(cur).padStart(2, '0')} / 00:${String(tot).padStart(2, '0')}`;
    }

    renderer.render(scene, camera);
    window.requestAnimationFrame(animate);
  };

  syncControlsUi();
  window.requestAnimationFrame(animate);
}

bootstrapTrailer();
