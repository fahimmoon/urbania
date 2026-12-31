import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface MarineOneMaterials {
  hmxGreen: THREE.MeshPhysicalMaterial;
  whiteTop: THREE.MeshPhysicalMaterial;
  goldTrim: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshPhysicalMaterial;
  brushedTitanium: THREE.MeshPhysicalMaterial;
  exhaustMetal: THREE.MeshStandardMaterial;
  darkAnodized: THREE.MeshStandardMaterial;
  rotorBlade: THREE.MeshStandardMaterial;
  bladeTipYellow: THREE.MeshStandardMaterial;
  bladeTipRed: THREE.MeshStandardMaterial;
  rubberTire: THREE.MeshStandardMaterial;
  cockpitGlass: THREE.MeshPhysicalMaterial;
  cabinWindowGlass: THREE.MeshPhysicalMaterial;
  interiorCarpet: THREE.MeshStandardMaterial;
  interiorLeather: THREE.MeshStandardMaterial;
  cockpitDashboard: THREE.MeshStandardMaterial;
  cockpitScreen: THREE.MeshStandardMaterial;
  cabinGlow: THREE.MeshStandardMaterial;
  navRed: THREE.MeshStandardMaterial;
  navGreen: THREE.MeshStandardMaterial;
  navWhite: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  landingLens: THREE.MeshStandardMaterial;
  landingBeam: THREE.MeshBasicMaterial;
  mainRotorBlur: THREE.MeshBasicMaterial;
  tailRotorBlur: THREE.MeshBasicMaterial;
  liveryPort: THREE.MeshStandardMaterial;
  liveryStarboard: THREE.MeshStandardMaterial;
  marinesDecal: THREE.MeshStandardMaterial;
  flagPort: THREE.MeshStandardMaterial;
  flagStarboard: THREE.MeshStandardMaterial;
  sealDecal: THREE.MeshStandardMaterial;
  intakeDark: THREE.MeshStandardMaterial;
  discoBallIR: THREE.MeshPhysicalMaterial;
  obsidianPaint: THREE.MeshPhysicalMaterial;
  autoTintedGlass: THREE.MeshPhysicalMaterial;
  alloyRim: THREE.MeshPhysicalMaterial;
  headlightLED: THREE.MeshStandardMaterial;
  taillightLED: THREE.MeshStandardMaterial;
  strobeRed: THREE.MeshStandardMaterial;
  strobeBlue: THREE.MeshStandardMaterial;
  presidentialFlagMat: THREE.MeshStandardMaterial;
  usFenderFlagMat: THREE.MeshStandardMaterial;
  licensePlateMat: THREE.MeshStandardMaterial;
  govLicensePlateMat: THREE.MeshStandardMaterial;
  cadillacCrestMat: THREE.MeshStandardMaterial;
  grilleMeshMat: THREE.MeshStandardMaterial;
  armoredTireMat: THREE.MeshStandardMaterial;
  tacticalRimMat: THREE.MeshPhysicalMaterial;
  amberTurnLED: THREE.MeshStandardMaterial;
  headlightGlass: THREE.MeshPhysicalMaterial;
  tailLensGlass: THREE.MeshPhysicalMaterial;
  panelSeamMat: THREE.MeshStandardMaterial;
  brakeRotorMat: THREE.MeshStandardMaterial;
  autoInteriorMat: THREE.MeshStandardMaterial;
  autoWoodTrimMat: THREE.MeshPhysicalMaterial;
  mdtScreenMat: THREE.MeshStandardMaterial;
  headlightPoolMat: THREE.MeshBasicMaterial;
  taillightPoolMat: THREE.MeshBasicMaterial;
  whiteHouseGlow: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  tacticalPolymer: THREE.MeshStandardMaterial;
  executiveLeatherMat: THREE.MeshStandardMaterial;
  tacticalLeatherMat: THREE.MeshStandardMaterial;
  headlinerMat: THREE.MeshStandardMaterial;
  cabinCarpetMat: THREE.MeshStandardMaterial;
  serverRackMat: THREE.MeshStandardMaterial;
  policeWhitePaint: THREE.MeshPhysicalMaterial;
  bikeBadgeMat: THREE.MeshStandardMaterial;
  bikeSpeedoMat: THREE.MeshStandardMaterial;
  bikePlateMat: THREE.MeshStandardMaterial;
  windshieldClearGlass: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createMarineOneMaterials(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): MarineOneMaterials {
  // Iconic HMX-1 Presidential Forest Green glossy aircraft lacquer
  const hmxGreen = new THREE.MeshPhysicalMaterial({
    color: 0x0d3621,
    roughness: 0.28,
    metalness: 0.16,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
    bumpMap: textures.hullBump,
    bumpScale: 0.012,
    roughnessMap: textures.hullRoughness,
  });

  // Iconic crisp "White Top" upper fuselage enamel
  const whiteTop = new THREE.MeshPhysicalMaterial({
    color: 0xf2f4ef,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
    bumpMap: textures.hullBump,
    bumpScale: 0.008,
  });

  // Presidential metallic gold cheatline trim
  const goldTrim = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.88,
    clearcoat: 0.6,
  });

  // Polished stainless / chrome (oleo struts, airstair handrails, pitots)
  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xe6eaee,
    roughness: 0.12,
    metalness: 0.96,
    anisotropy: 0.6,
  });

  // Machined brushed titanium (rotor hub, swashplate, turbine housings)
  const brushedTitanium = new THREE.MeshPhysicalMaterial({
    color: 0x7f888d,
    roughness: 0.34,
    metalness: 0.86,
    anisotropy: 0.75,
    anisotropyRotation: Math.PI * 0.25,
  });

  // Heat-cycled gunmetal exhaust shrouds
  const exhaustMetal = new THREE.MeshStandardMaterial({
    color: 0x3b383c,
    roughness: 0.42,
    metalness: 0.82,
  });

  // Matte anodized structural frames, window mullions, pitch links
  const darkAnodized = new THREE.MeshStandardMaterial({
    color: 0x1a1e1d,
    roughness: 0.64,
    metalness: 0.32,
  });

  // Composite dark slate rotor blades (contrasting matte finish vs glossy hull)
  const rotorBlade = new THREE.MeshStandardMaterial({
    color: 0x242927,
    roughness: 0.56,
    metalness: 0.22,
  });

  const bladeTipYellow = new THREE.MeshStandardMaterial({
    color: 0xe6b82e,
    roughness: 0.38,
    metalness: 0.1,
  });

  const bladeTipRed = new THREE.MeshStandardMaterial({
    color: 0xc92c2c,
    roughness: 0.38,
    metalness: 0.1,
  });

  // Matte vulcanized rubber tires (roughness delta >= 0.6 from chrome struts)
  const rubberTire = new THREE.MeshStandardMaterial({
    color: 0x191a1b,
    roughness: 0.88,
    metalness: 0.04,
  });

  // Optical tinted cockpit canopy glass (software-WebGL safe transmission fallback)
  const cockpitGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0c171a,
    roughness: 0.05,
    metalness: 0.14,
    transmission: isSoftwareGl ? 0 : 0.48,
    transparent: true,
    opacity: isSoftwareGl ? 0.68 : 0.94,
    ior: 1.5,
    thickness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });

  // Deep executive tinted side cabin windows
  const cabinWindowGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0b1614,
    roughness: 0.07,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.84,
  });

  // Ceremonial crimson presidential airstair carpet
  const interiorCarpet = new THREE.MeshStandardMaterial({
    color: 0x7b1820,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Tan executive cockpit/cabin leather
  const interiorLeather = new THREE.MeshStandardMaterial({
    color: 0x5c4738,
    roughness: 0.72,
    metalness: 0.05,
  });

  const cockpitDashboard = new THREE.MeshStandardMaterial({
    color: 0x1c2020,
    roughness: 0.78,
    metalness: 0.15,
  });

  const cockpitScreen = new THREE.MeshStandardMaterial({
    map: textures.cockpitInstruments,
    emissiveMap: textures.cockpitInstruments,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.1,
  });

  const cabinGlow = new THREE.MeshStandardMaterial({
    color: 0xffdfad,
    emissive: new THREE.Color(0xffcf88),
    emissiveIntensity: 0.35,
    roughness: 0.6,
  });

  // Navigation & beacon lamps
  const navRed = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: new THREE.Color(0xff2222),
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const navGreen = new THREE.MeshStandardMaterial({
    color: 0x22e875,
    emissive: new THREE.Color(0x18e066),
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const navWhite = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xf6f8ff),
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const beaconRed = new THREE.MeshStandardMaterial({
    color: 0xff3b2f,
    emissive: new THREE.Color(0xff1e10),
    emissiveIntensity: 0.3,
    roughness: 0.15,
  });

  const landingLens = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: new THREE.Color(0xfff1cc),
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });

  const landingBeam = new THREE.MeshBasicMaterial({
    color: 0xfff5d6,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const mainRotorBlur = new THREE.MeshBasicMaterial({
    map: textures.mainRotorBlur,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const tailRotorBlur = new THREE.MeshBasicMaterial({
    map: textures.tailRotorBlur,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Flush polygon-offset decals to prevent Z-fighting
  const makeDecalMat = (map: THREE.CanvasTexture) =>
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.26,
      metalness: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

  const liveryPort = makeDecalMat(textures.liveryTextPort);
  const liveryStarboard = makeDecalMat(textures.liveryTextStarboard);
  const marinesDecal = makeDecalMat(textures.marinesText);
  const flagPort = makeDecalMat(textures.usFlagPort);
  const flagStarboard = makeDecalMat(textures.usFlagStarboard);
  const sealDecal = makeDecalMat(textures.presidentialSeal);

  const intakeDark = new THREE.MeshStandardMaterial({
    color: 0x0b0d0c,
    roughness: 0.85,
    metalness: 0.2,
  });

  // Faceted IR jammer ("disco ball") reflective metallic dome
  const discoBallIR = new THREE.MeshPhysicalMaterial({
    color: 0xb78b4b,
    roughness: 0.16,
    metalness: 0.94,
    flatShading: true,
    clearcoat: 0.8,
  });

  // Automotive obsidian piano-black armored clearcoat with deep museum showroom luster
  const obsidianPaint = new THREE.MeshPhysicalMaterial({
    color: 0x090c10,
    roughness: 0.1,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.032,
    reflectivity: 1.0,
  });

  // Deep armored smoked ballistic automotive glazing (reveals full-depth hollowed interiors cleanly)
  const autoTintedGlass = new THREE.MeshPhysicalMaterial({
    color: 0x081016,
    roughness: 0.035,
    metalness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  // Machined metallic heavy-duty armored alloy rims
  const alloyRim = new THREE.MeshPhysicalMaterial({
    color: 0xc6cdd4,
    roughness: 0.2,
    metalness: 0.9,
    clearcoat: 0.4,
  });

  // Bright LED daytime running lights / headlights
  const headlightLED = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xe4f1ff),
    emissiveIntensity: 2.1,
    roughness: 0.1,
  });

  // Rich crimson Cadillac/Suburban LED tail light blades
  const taillightLED = new THREE.MeshStandardMaterial({
    color: 0x990b0b,
    emissive: new THREE.Color(0xe61818),
    emissiveIntensity: 1.6,
    roughness: 0.18,
  });

  // Secret Service concealed grille/visor LED emergency lights
  const strobeRed = new THREE.MeshStandardMaterial({
    color: 0xff2828,
    emissive: new THREE.Color(0xff1e1e),
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const strobeBlue = new THREE.MeshStandardMaterial({
    color: 0x2674ff,
    emissive: new THREE.Color(0x1c68ff),
    emissiveIntensity: 2.4,
    roughness: 0.15,
  });

  const presidentialFlagMat = new THREE.MeshStandardMaterial({
    map: textures.presidentialFlag,
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const usFenderFlagMat = new THREE.MeshStandardMaterial({
    map: textures.usFlagPort,
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const licensePlateMat = new THREE.MeshStandardMaterial({
    map: textures.licensePlate,
    roughness: 0.32,
    metalness: 0.16,
  });

  const govLicensePlateMat = new THREE.MeshStandardMaterial({
    map: textures.govLicensePlate,
    roughness: 0.34,
    metalness: 0.15,
  });

  const cadillacCrestMat = new THREE.MeshStandardMaterial({
    map: textures.cadillacCrest,
    transparent: true,
    roughness: 0.2,
    metalness: 0.45,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const grilleMeshMat = new THREE.MeshStandardMaterial({
    map: textures.grilleMesh,
    roughness: 0.36,
    metalness: 0.72,
  });

  const armoredTireMat = new THREE.MeshStandardMaterial({
    color: 0x16181a,
    bumpMap: textures.tireTreadBump,
    bumpScale: 0.025,
    roughness: 0.89,
    metalness: 0.04,
  });

  const tacticalRimMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f2328,
    roughness: 0.3,
    metalness: 0.78,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });

  const amberTurnLED = new THREE.MeshStandardMaterial({
    color: 0xff9d1a,
    emissive: new THREE.Color(0xff8400),
    emissiveIntensity: 1.45,
    roughness: 0.16,
  });

  const headlightGlass = new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    roughness: 0.04,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });

  const tailLensGlass = new THREE.MeshPhysicalMaterial({
    color: 0x5c080c,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  const panelSeamMat = new THREE.MeshStandardMaterial({
    color: 0x040506,
    roughness: 0.92,
    metalness: 0.05,
  });

  const brakeRotorMat = new THREE.MeshStandardMaterial({
    map: textures.brakeRotor,
    roughness: 0.3,
    metalness: 0.88,
  });

  const autoInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x191a1d,
    roughness: 0.76,
    metalness: 0.06,
  });

  const autoWoodTrimMat = new THREE.MeshPhysicalMaterial({
    map: textures.burledWalnut,
    roughness: 0.2,
    metalness: 0.06,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });

  const mdtScreenMat = new THREE.MeshStandardMaterial({
    map: textures.tacticalMdtUI,
    emissiveMap: textures.tacticalMdtUI,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.05,
    roughness: 0.16,
    metalness: 0.08,
  });

  const headlightPoolMat = new THREE.MeshBasicMaterial({
    map: textures.lightPool,
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const taillightPoolMat = new THREE.MeshBasicMaterial({
    map: textures.lightPool,
    color: 0xff2222,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Warm architectural interior glow for White House South Portico windows (dynamic by time of day)
  const whiteHouseGlow = new THREE.MeshStandardMaterial({
    color: 0x1a2229,
    emissive: new THREE.Color(0xffc978),
    emissiveIntensity: 0.15,
    roughness: 0.12,
    metalness: 0.45,
  });

  // Warm classic estate gas/LED glass lantern globes lining the South Lawn driveway
  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffcb72),
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.05,
  });

  // Rugged matte polymer for Secret Service CAT roof Pelican cases & tactical housings
  const tacticalPolymer = new THREE.MeshStandardMaterial({
    color: 0x1b1f1e,
    roughness: 0.76,
    metalness: 0.12,
  });

  // Hand-stitched diamond-quilted cognac/espresso presidential lounge leather for The Beast
  const executiveLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x6b4a34,
    bumpMap: textures.quiltedLeatherBump,
    bumpScale: 0.016,
    roughness: 0.62,
    metalness: 0.04,
  });

  // Charcoal perforated-grain tactical leather for Secret Service escort Suburbans
  const tacticalLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x23262c,
    bumpMap: textures.quiltedLeatherBump,
    bumpScale: 0.01,
    roughness: 0.68,
    metalness: 0.05,
  });

  // Soft alcantara / suede automotive headliner & inner pillar trim
  const headlinerMat = new THREE.MeshStandardMaterial({
    color: 0x2a2b2e,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Deep matte charcoal automotive floor carpeting
  const cabinCarpetMat = new THREE.MeshStandardMaterial({
    color: 0x111214,
    roughness: 0.96,
    metalness: 0.0,
  });

  // Illuminated WHCA / electronic countermeasures 19-inch server blade telemetry face
  const serverRackMat = new THREE.MeshStandardMaterial({
    map: textures.serverRackFace,
    emissiveMap: textures.serverRackFace,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.34,
    metalness: 0.45,
  });

  // Gloss pearl-white clearcoat enamel for Presidential Police Escort Motorcycles
  const policeWhitePaint = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f8,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  // Police motorcycle side emblem & "POLICE" badge decal
  const bikeBadgeMat = new THREE.MeshStandardMaterial({
    map: textures.policeBikeBadge,
    transparent: true,
    roughness: 0.24,
    metalness: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Backlit motorcycle batwing inner fairing instrument cluster
  const bikeSpeedoMat = new THREE.MeshStandardMaterial({
    map: textures.bikeSpeedoGauge,
    emissiveMap: textures.bikeSpeedoGauge,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.2,
  });

  // Compact rear motorcycle police license plate
  const bikePlateMat = new THREE.MeshStandardMaterial({
    map: textures.policeBikePlate,
    roughness: 0.32,
    metalness: 0.14,
  });

  // Crystal-clear polycarbonate touring motorcycle windscreen
  const windshieldClearGlass = new THREE.MeshPhysicalMaterial({
    color: 0xe6f2fa,
    roughness: 0.04,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const allMaterials: THREE.Material[] = [
    hmxGreen,
    whiteTop,
    goldTrim,
    chrome,
    brushedTitanium,
    exhaustMetal,
    darkAnodized,
    rotorBlade,
    bladeTipYellow,
    bladeTipRed,
    rubberTire,
    cockpitGlass,
    cabinWindowGlass,
    interiorCarpet,
    interiorLeather,
    cockpitDashboard,
    cockpitScreen,
    cabinGlow,
    navRed,
    navGreen,
    navWhite,
    beaconRed,
    landingLens,
    landingBeam,
    mainRotorBlur,
    tailRotorBlur,
    liveryPort,
    liveryStarboard,
    marinesDecal,
    flagPort,
    flagStarboard,
    sealDecal,
    intakeDark,
    discoBallIR,
    obsidianPaint,
    autoTintedGlass,
    alloyRim,
    headlightLED,
    taillightLED,
    strobeRed,
    strobeBlue,
    presidentialFlagMat,
    usFenderFlagMat,
    licensePlateMat,
    govLicensePlateMat,
    cadillacCrestMat,
    grilleMeshMat,
    armoredTireMat,
    tacticalRimMat,
    amberTurnLED,
    headlightGlass,
    tailLensGlass,
    panelSeamMat,
    brakeRotorMat,
    autoInteriorMat,
    autoWoodTrimMat,
    mdtScreenMat,
    headlightPoolMat,
    taillightPoolMat,
    whiteHouseGlow,
    lanternGlow,
    tacticalPolymer,
    executiveLeatherMat,
    tacticalLeatherMat,
    headlinerMat,
    cabinCarpetMat,
    serverRackMat,
    policeWhitePaint,
    bikeBadgeMat,
    bikeSpeedoMat,
    bikePlateMat,
    windshieldClearGlass,
  ];

  return {
    hmxGreen,
    whiteTop,
    goldTrim,
    chrome,
    brushedTitanium,
    exhaustMetal,
    darkAnodized,
    rotorBlade,
    bladeTipYellow,
    bladeTipRed,
    rubberTire,
    cockpitGlass,
    cabinWindowGlass,
    interiorCarpet,
    interiorLeather,
    cockpitDashboard,
    cockpitScreen,
    cabinGlow,
    navRed,
    navGreen,
    navWhite,
    beaconRed,
    landingLens,
    landingBeam,
    mainRotorBlur,
    tailRotorBlur,
    liveryPort,
    liveryStarboard,
    marinesDecal,
    flagPort,
    flagStarboard,
    sealDecal,
    intakeDark,
    discoBallIR,
    obsidianPaint,
    autoTintedGlass,
    alloyRim,
    headlightLED,
    taillightLED,
    strobeRed,
    strobeBlue,
    presidentialFlagMat,
    usFenderFlagMat,
    licensePlateMat,
    govLicensePlateMat,
    cadillacCrestMat,
    grilleMeshMat,
    armoredTireMat,
    tacticalRimMat,
    amberTurnLED,
    headlightGlass,
    tailLensGlass,
    panelSeamMat,
    brakeRotorMat,
    autoInteriorMat,
    autoWoodTrimMat,
    mdtScreenMat,
    headlightPoolMat,
    taillightPoolMat,
    whiteHouseGlow,
    lanternGlow,
    tacticalPolymer,
    executiveLeatherMat,
    tacticalLeatherMat,
    headlinerMat,
    cabinCarpetMat,
    serverRackMat,
    policeWhitePaint,
    bikeBadgeMat,
    bikeSpeedoMat,
    bikePlateMat,
    windshieldClearGlass,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
