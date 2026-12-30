import * as THREE from 'three';
import { buildArmedTacticalGuard, buildSeatedBoothOfficer } from '../characters/TacticalGuardFactory';
import { optimizeStaticGroup } from '../utils/StaticBatcher';

let cachedBeamGradTex: THREE.CanvasTexture | null = null;
let cachedGroundSpotTex: THREE.CanvasTexture | null = null;

function getBeamGradientTexture(): THREE.CanvasTexture {
  if (cachedBeamGradTex) return cachedBeamGradTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(64, 128);
    for (let y = 0; y < 128; y++) {
      const t = y / 127;
      // Top (y=0) warm alpha = 0.34 fading smoothly via quadratic ease-out to 0 at bottom
      const alpha = Math.round(255 * 0.34 * (1 - t) * (1 - t));
      for (let x = 0; x < 64; x++) {
        const idx = (y * 64 + x) * 4;
        img.data[idx] = 255;
        img.data[idx + 1] = 246;
        img.data[idx + 2] = 214;
        img.data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBeamGradTex = tex;
  return tex;
}

function getGroundSpotTexture(): THREE.CanvasTexture {
  if (cachedGroundSpotTex) return cachedGroundSpotTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(255, 245, 207, 0.42)');
    grad.addColorStop(0.55, 'rgba(255, 245, 207, 0.16)');
    grad.addColorStop(1, 'rgba(255, 245, 207, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGroundSpotTex = tex;
  return tex;
}

export type WatchtowerAlertMode = 'normal' | 'high_alert';

export interface SecurityWatchtowerInstance {
  group: THREE.Group;
  setAlertMode(mode: WatchtowerAlertMode): void;
  getAlertMode(): WatchtowerAlertMode;
  setSearchlightEnabled(enabled: boolean): void;
  isSearchlightEnabled(): boolean;
  update(dt: number, elapsed: number): void;
  dispose(): void;
}

/**
 * Builds standalone placeable `prop_security_watchtower_01` ("Watchtower")
 * (~6.45m tall with rooftop mast, 4.0m x 4.0m footprint, Y = 0 ground contact).
 */
export function createSecurityWatchtowerProp(): SecurityWatchtowerInstance {
  const group = new THREE.Group();
  group.name = 'prop_security_watchtower_01';
  const staticRaw = new THREE.Group();

  // Sunlit Urbania Palette (low metalness)
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.76, metalness: 0.02 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x4d5966, roughness: 0.64, metalness: 0.08 });
  const zincRibMat = new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.5, metalness: 0.12 });
  const steelDarkMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.52, metalness: 0.1 });
  const doorSteelMat = new THREE.MeshStandardMaterial({ color: 0x353d47, roughness: 0.48, metalness: 0.12 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.24, metalness: 0.18 });
  const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, roughness: 0.34, metalness: 0.14 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3b5970,
    roughness: 0.16,
    metalness: 0.06,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const monitorScreenMat = new THREE.MeshStandardMaterial({
    color: 0x5caee6,
    emissive: 0x5caee6,
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });
  const keypadLedMat = new THREE.MeshStandardMaterial({
    color: 0x2ee86c,
    emissive: 0x2ee86c,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const searchLensMat = new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: 0xfff7dc,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const searchConeMat = new THREE.MeshBasicMaterial({
    map: getBeamGradientTexture(),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const groundSpotMat = new THREE.MeshBasicMaterial({
    map: getGroundSpotTexture(),
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const cabinGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xfff0c8,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const sconceMat = new THREE.MeshStandardMaterial({
    color: 0xffebc0,
    emissive: 0xffebc0,
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xf5a623,
    emissive: 0xf5a623,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const inkMat = new THREE.LineBasicMaterial({
    color: 0x2c2824,
    opacity: 0.62,
    transparent: true,
    depthWrite: false,
  });

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    outline = true,
    castShadow = true,
    parent: THREE.Group = staticRaw,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    m.userData['outline'] = outline;
    parent.add(m);
    return m;
  };

  // =========================================================================
  // 1. CONCRETE PLINTH, ARMORED BASE TOWER & CAGED REAR LADDER (Y = 0..3.10m)
  // =========================================================================
  addBox(3.8, 0.18, 3.8, 0, 0.09, 0, limestoneMat, true, false);
  for (const sx of [-1.72, 1.72]) {
    for (const sz of [-1.72, 1.72]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.78, 8), brushedSteelMat);
      bollard.position.set(sx, 0.57, sz);
      bollard.castShadow = false;
      staticRaw.add(bollard);
    }
  }

  // Reinforced warm-limestone tower shaft (2.05m x 2.95m x 2.05m) + corner pilasters + reveal seams
  addBox(2.05, 2.92, 2.05, 0, 1.64, 0, limestoneMat, true, true);
  for (const cx of [-0.98, 0.98]) {
    for (const cz of [-0.98, 0.98]) {
      addBox(0.22, 2.92, 0.22, cx, 1.64, cz, steelDarkMat, true, false);
    }
  }
  for (const ry of [1.1, 2.15]) {
    addBox(2.1, 0.05, 2.1, 0, ry, 0, steelDarkMat, false, false);
  }

  // Recessed satin-charcoal steel access door (+X) + chrome lever + keypad + junction box
  addBox(0.14, 1.98, 0.92, 1.01, 1.17, 0, steelDarkMat, false, false);
  addBox(0.1, 1.88, 0.8, 1.04, 1.17, 0, doorSteelMat, false, false);
  addBox(0.06, 0.04, 0.14, 1.1, 1.12, -0.24, chromeMat, false, false);
  addBox(0.05, 0.16, 0.1, 1.06, 1.32, 0.56, steelDarkMat, false, false);
  addBox(0.02, 0.03, 0.03, 1.09, 1.36, 0.56, keypadLedMat, false, false);
  addBox(0.14, 0.38, 0.32, -1.06, 1.45, 0.45, zincRibMat, true, false);
  // Exterior armored wall sconce lamp directly above lower steel access door (+X)
  addBox(0.12, 0.14, 0.24, 1.08, 2.26, 0, steelDarkMat, false, false);
  addBox(0.08, 0.08, 0.18, 1.12, 2.24, 0, sconceMat, false, false);

  // Caged Rear Access Ladder (-Z) ascending into catwalk opening
  for (const lx of [-0.22, 0.22]) {
    addBox(0.045, 3.1, 0.045, lx, 1.64, -1.16, steelDarkMat, false, false);
  }
  for (let r = 0; r < 9; r++) {
    addBox(0.42, 0.035, 0.035, 0, 0.42 + r * 0.32, -1.16, steelDarkMat, false, false);
  }
  for (const hy of [1.55, 2.02, 2.48, 2.94]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 6, 10, Math.PI), steelDarkMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(0, hy, -1.2);
    hoop.castShadow = false;
    staticRaw.add(hoop);
  }

  // =========================================================================
  // 2. CANTILEVERED CATWALK DECK, 8 KNEE BRACES & SAFETY RAILING (Y = 3.10m)
  // =========================================================================
  addBox(3.55, 0.14, 3.55, 0, 3.1, 0, steelDarkMat, true, true); // Top at Y = 3.17m
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const braceA = addBox(0.08, 1.05, 0.08, sx * 1.25, 2.66, sz * 1.0, steelDarkMat, false, false);
      braceA.rotation.z = -sx * 0.68;
      const braceB = addBox(0.08, 1.05, 0.08, sx * 1.0, 2.66, sz * 1.25, steelDarkMat, false, false);
      braceB.rotation.x = sz * 0.68;
    }
  }

  // Wrap-around tubular dark-steel safety railing (height = 1.02m, opening at -Z ladder)
  const railH = 1.02;
  const railMidY = 3.17 + railH * 0.5;
  addBox(3.48, 0.04, 0.04, 0, 3.17 + railH, 1.72, steelDarkMat, false, false);
  addBox(3.48, 0.03, 0.03, 0, 3.17 + railH * 0.5, 1.72, steelDarkMat, false, false);
  for (const sx of [-1.72, 1.72]) {
    addBox(0.04, 0.04, 3.48, sx, 3.17 + railH, 0, steelDarkMat, false, false);
    addBox(0.03, 0.03, 3.48, sx, 3.17 + railH * 0.5, 0, steelDarkMat, false, false);
  }
  for (const rx of [-1.06, 1.06]) {
    addBox(1.36, 0.04, 0.04, rx, 3.17 + railH, -1.72, steelDarkMat, false, false);
    addBox(1.36, 0.03, 0.03, rx, 3.17 + railH * 0.5, -1.72, steelDarkMat, false, false);
  }
  for (const px of [-1.72, 0, 1.72]) {
    addBox(0.05, railH, 0.05, px, railMidY, 1.72, steelDarkMat, false, false);
  }
  for (const px of [-1.72, -0.38, 0.38, 1.72]) {
    addBox(0.05, railH, 0.05, px, railMidY, -1.72, steelDarkMat, false, false);
  }
  for (const px of [-1.72, 1.72]) {
    addBox(0.05, railH, 0.05, px, railMidY, 0, steelDarkMat, false, false);
  }
  // Sleek dark-steel ballistic kick-plates along lower half of the 4 catwalk railing corners
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(0.95, 0.55, 0.04, sx * 1.24, 3.45, sz * 1.72, steelDarkMat, false, false);
      addBox(0.04, 0.55, 0.95, sx * 1.72, 3.45, sz * 1.24, steelDarkMat, false, false);
    }
  }
  // Armed Catwalk Lookout Guard standing cleanly on front-right deck corner (Y = 3.17m)
  const catwalkGuard = buildArmedTacticalGuard();
  catwalkGuard.group.position.set(1.36, 3.17, 1.36);
  group.add(catwalkGuard.group);

  // =========================================================================
  // 3. TRUE HOLLOW PANORAMIC OBSERVATION CABIN (Y = 3.17..5.10m)
  // =========================================================================
  // Anti-z-fight interior floor at Y = 3.20m (+0.03m above catwalk top 3.17m)
  addBox(2.02, 0.03, 2.02, 0, 3.185, 0, slateRoofMat, false, false);

  // 4 separate hollow lower wainscot walls (0.12m thick, Y = 3.20..4.05m, outer 2.25m x 2.25m)
  addBox(2.25, 0.85, 0.12, 0, 3.625, 1.065, limestoneMat, true, true);
  addBox(2.25, 0.85, 0.12, 0, 3.625, -1.065, limestoneMat, true, true);
  addBox(0.12, 0.85, 2.01, -1.065, 3.625, 0, limestoneMat, true, true);
  addBox(0.12, 0.85, 2.01, 1.065, 3.625, 0, limestoneMat, true, true);

  // 4 outward-flared corner mullions (~6 deg flare, Y = 4.05..5.02m) + hollow sill/header frames
  const botH = 1.125;
  const topH = 1.24;
  const flareTilt = Math.atan2(topH - botH, 0.97);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const m = addBox(0.11, 1.0, 0.11, sx * 1.14, 4.535, sz * 1.14, steelDarkMat, false, true);
      m.rotation.z = -sx * flareTilt;
      m.rotation.x = sz * flareTilt;
    }
  }
  for (const s of [-1, 1]) {
    addBox(2.26, 0.07, 0.12, 0, 4.05, s * 1.07, steelDarkMat, false, false);
    addBox(0.12, 0.07, 2.26, s * 1.07, 4.05, 0, steelDarkMat, false, false);
    addBox(2.5, 0.08, 0.12, 0, 5.02, s * 1.2, steelDarkMat, false, false);
    addBox(0.12, 0.08, 2.5, s * 1.2, 5.02, 0, steelDarkMat, false, false);
  }

  // Strictly inset bilinear trapezoidal panoramic glass panes
  const buildFaceQuad = (
    pBL: [number, number, number],
    pBR: [number, number, number],
    pTR: [number, number, number],
    pTL: [number, number, number],
  ) => {
    const ux = pBR[0] - pBL[0], uy = pBR[1] - pBL[1], uz = pBR[2] - pBL[2];
    const vx = pTL[0] - pBL[0], vy = pTL[1] - pBL[1], vz = pTL[2] - pBL[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx = (nx / len) * 0.006;
    ny = (ny / len) * 0.006;
    nz = (nz / len) * 0.006;
    const bilerp = (u: number, v: number): [number, number, number] => [
      pBL[0] + (pBR[0] - pBL[0]) * u + (pTL[0] + (pTR[0] - pTL[0]) * u - (pBL[0] + (pBR[0] - pBL[0]) * u)) * v - nx,
      pBL[1] + (pBR[1] - pBL[1]) * u + (pTL[1] + (pTR[1] - pTL[1]) * u - (pBL[1] + (pBR[1] - pBL[1]) * u)) * v - ny,
      pBL[2] + (pBR[2] - pBL[2]) * u + (pTL[2] + (pTR[2] - pTL[2]) * u - (pBL[2] + (pBR[2] - pBL[2]) * u)) * v - nz,
    ];
    const q0 = bilerp(0.015, 0.015);
    const q1 = bilerp(0.985, 0.015);
    const q2 = bilerp(0.985, 0.985);
    const q3 = bilerp(0.015, 0.985);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [q0[0], q0[1], q0[2], q1[0], q1[1], q1[2], q2[0], q2[1], q2[2], q0[0], q0[1], q0[2], q2[0], q2[1], q2[2], q3[0], q3[1], q3[2]],
        3,
      ),
    );
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, glassMat);
    mesh.castShadow = false;
    group.add(mesh);
  };

  buildFaceQuad([-botH, 4.06, botH], [botH, 4.06, botH], [topH, 5.01, topH], [-topH, 5.01, topH]);
  buildFaceQuad([botH, 4.06, -botH], [-botH, 4.06, -botH], [-topH, 5.01, -topH], [topH, 5.01, -topH]);
  buildFaceQuad([botH, 4.06, botH], [botH, 4.06, -botH], [topH, 5.01, -topH], [topH, 5.01, topH]);
  buildFaceQuad([-botH, 4.06, -botH], [-botH, 4.06, botH], [-topH, 5.01, topH], [-topH, 5.01, -topH]);

  // Visible Detailed Interior: slim front console desk (+Z), dual monitors, radio & seated officer
  addBox(1.66, 0.05, 0.36, 0, 3.895, 0.78, steelDarkMat, false, false);
  addBox(0.28, 0.025, 0.14, 0, 3.935, 0.72, steelDarkMat, false, false);
  addBox(0.12, 0.06, 0.1, 0.62, 3.95, 0.76, steelDarkMat, false, false);
  for (const mx of [-0.36, 0.36]) {
    addBox(0.05, 0.14, 0.05, mx, 3.99, 0.84, steelDarkMat, false, false);
    const bez = addBox(0.38, 0.23, 0.04, mx, 4.12, 0.82, steelDarkMat, false, false);
    bez.rotation.y = mx > 0 ? -0.22 : 0.22;
    const scr = addBox(0.33, 0.18, 0.02, mx, 4.12, 0.795, monitorScreenMat, false, false);
    scr.rotation.y = mx > 0 ? -0.22 : 0.22;
  }
  const officer = buildSeatedBoothOfficer();
  officer.position.set(0, 3.2, 0.12);
  group.add(officer);
  // Subtle warm interior ceiling panel glow tucked under cabin roof soffit
  addBox(1.1, 0.03, 1.1, 0, 5.0, 0, cabinGlowMat, false, false);

  // =========================================================================
  // 4. STANDING-SEAM SLATE HIP ROOF & ANIMATED SURVEILLANCE CROWN (Y = 5.05..6.45m)
  // =========================================================================
  addBox(2.95, 0.12, 2.95, 0, 5.08, 0, limestoneMat, true, true);
  const hipGeo = new THREE.ConeGeometry(2.02, 0.74, 4);
  hipGeo.rotateY(Math.PI / 4);
  const hipRoof = new THREE.Mesh(hipGeo, slateRoofMat);
  hipRoof.position.set(0, 5.51, 0);
  hipRoof.castShadow = true;
  hipRoof.userData['outline'] = true;
  staticRaw.add(hipRoof);

  // 4 Exact corner-to-peak pale zinc hip ribs
  const rHalf = 2.02 * Math.SQRT1_2;
  const upVec = new THREE.Vector3(0, 1, 0);
  const apexVec = new THREE.Vector3(0, 5.88, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerA = new THREE.Vector3(sx * rHalf, 5.14, sz * rHalf);
      const dir = apexVec.clone().sub(cornerA);
      const len = dir.length();
      const mid = cornerA.clone().addScaledVector(dir, 0.5);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, len, 0.045), zincRibMat);
      rib.position.set(mid.x, mid.y + 0.015, mid.z);
      rib.quaternion.setFromUnitVectors(upVec, dir.normalize());
      staticRaw.add(rib);
    }
  }

  // Animated Rooftop Crown (outside static batch, zero allocations in update)
  const radarPivot = new THREE.Group();
  radarPivot.position.set(0, 6.08, 0);
  radarPivot.userData['dynamic'] = true;
  const mastCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.28, 8), steelDarkMat);
  mastCyl.position.y = -0.1;
  radarPivot.add(mastCyl);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.14), limestoneMat);
  radarBar.castShadow = false;
  radarPivot.add(radarBar);
  group.add(radarPivot);

  // Sweeping Tactical Searchlight on front (+Z) eave corner
  const searchlightPivot = new THREE.Group();
  searchlightPivot.position.set(0.95, 5.14, 1.32);
  searchlightPivot.userData['dynamic'] = true;
  const slHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 10), steelDarkMat);
  slHousing.rotation.x = Math.PI / 2 + 0.35;
  searchlightPivot.add(slHousing);
  const slLens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), searchLensMat);
  slLens.position.set(0, -0.04, 0.12);
  slLens.rotation.x = 0.35;
  searchlightPivot.add(slLens);
  const coneGeo = new THREE.ConeGeometry(1.65, 11.5, 18, 1, true);
  coneGeo.translate(0, -5.75, 0);
  coneGeo.rotateX(-Math.PI / 2 + 0.58);
  const searchCone = new THREE.Mesh(coneGeo, searchConeMat);
  searchCone.position.set(0, -0.05, 0.15);
  searchCone.castShadow = false;
  searchCone.receiveShadow = false;
  searchlightPivot.add(searchCone);
  group.add(searchlightPivot);

  // Moving Ground Spotlight Pool tracking where the sweeping searchlight points
  const groundSpotGeo = new THREE.PlaneGeometry(4.2, 4.2);
  groundSpotGeo.rotateX(-Math.PI / 2);
  const groundSpot = new THREE.Mesh(groundSpotGeo, groundSpotMat);
  groundSpot.position.set(0.95, 0.04, 7.5);
  groundSpot.castShadow = false;
  groundSpot.receiveShadow = false;
  groundSpot.userData['dynamic'] = true;
  group.add(groundSpot);

  // 2 under-eave PTZ dome cameras on opposite roof corners + mini geodesic satcom radome
  const ptzPivot = new THREE.Group();
  ptzPivot.position.set(-1.1, 5.02, -1.1);
  ptzPivot.userData['dynamic'] = true;
  const ptzDome = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), steelDarkMat);
  ptzPivot.add(ptzDome);
  group.add(ptzPivot);
  const ptzFront = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), steelDarkMat);
  ptzFront.position.set(-1.1, 5.02, 1.1);
  staticRaw.add(ptzFront);

  const miniRadome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), limestoneMat);
  miniRadome.position.set(0.58, 5.82, 0.42);
  miniRadome.castShadow = false;
  staticRaw.add(miniRadome);

  // Comms Whip Antenna & Aviation Warning Beacon
  const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.85, 6), brushedSteelMat);
  whip.position.set(-0.55, 6.02, -0.45);
  staticRaw.add(whip);
  const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), beaconMat);
  beaconMesh.position.set(-0.55, 6.46, -0.45);
  beaconMesh.userData['dynamic'] = true;
  group.add(beaconMesh);

  // Static Batching + Ink Outlines
  const inkPositions: number[] = [];
  const tempV = new THREE.Vector3();
  staticRaw.updateMatrixWorld(true);
  staticRaw.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.userData['outline'] === true) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 30);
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

  const optimized = optimizeStaticGroup(staticRaw);
  staticRaw.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.geometry.dispose();
  });
  group.add(optimized);

  if (inkPositions.length > 0) {
    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
    const inkLines = new THREE.LineSegments(inkGeo, inkMat);
    inkLines.castShadow = false;
    group.add(inkLines);
  }

  let alertMode: WatchtowerAlertMode = 'normal';
  let searchlightOn = true;

  return {
    group,
    setAlertMode(mode: WatchtowerAlertMode) {
      alertMode = mode;
    },
    getAlertMode: () => alertMode,
    setSearchlightEnabled(enabled: boolean) {
      searchlightOn = enabled;
      searchCone.visible = enabled;
      groundSpot.visible = enabled;
      searchLensMat.emissiveIntensity = enabled ? 1.5 : 0.1;
    },
    isSearchlightEnabled: () => searchlightOn,
    update(dt: number, elapsed: number) {
      const isAlert = alertMode === 'high_alert';
      const clampedDt = Math.min(dt, 0.05);
      radarPivot.rotation.y += (isAlert ? 2.6 : 1.4) * clampedDt;
      const sweepFreq = isAlert ? 1.35 : 0.65;
      const sweepAngle = Math.sin(elapsed * sweepFreq) * ((42 * Math.PI) / 180);
      searchlightPivot.rotation.y = sweepAngle;
      groundSpot.position.set(0.95 + Math.sin(sweepAngle) * 6.4, 0.04, 1.32 + Math.cos(sweepAngle) * 6.4);
      ptzPivot.rotation.y = Math.sin(elapsed * 0.8 + 1.9) * 0.85;
      catwalkGuard.upperBody.rotation.y = isAlert ? 0 : Math.sin(elapsed * 0.85 + 0.6) * 0.28;

      if (isAlert) {
        beaconMat.color.setHex(0xff352b);
        beaconMat.emissive.setHex(0xff352b);
        beaconMat.emissiveIntensity = 0.8 + 0.9 * Math.sin(elapsed * 7.0);
      } else {
        beaconMat.color.setHex(0xf5a623);
        beaconMat.emissive.setHex(0xf5a623);
        beaconMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(elapsed * 2.5);
      }
    },
    dispose() {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
        }
      });
      limestoneMat.dispose();
      slateRoofMat.dispose();
      zincRibMat.dispose();
      steelDarkMat.dispose();
      doorSteelMat.dispose();
      chromeMat.dispose();
      brushedSteelMat.dispose();
      glassMat.dispose();
      monitorScreenMat.dispose();
      keypadLedMat.dispose();
      searchLensMat.dispose();
      searchConeMat.dispose();
      groundSpotMat.dispose();
      cabinGlowMat.dispose();
      sconceMat.dispose();
      beaconMat.dispose();
      inkMat.dispose();
    },
  };
}
