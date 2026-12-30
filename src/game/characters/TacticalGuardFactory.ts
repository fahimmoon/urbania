import * as THREE from 'three';

export interface ArmedTacticalGuardInstance {
  group: THREE.Group;
  upperBody: THREE.Group;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);

interface GuardPalette {
  uniform: THREE.MeshStandardMaterial;
  vest: THREE.MeshStandardMaterial;
  badge: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  rifleMetal: THREE.MeshStandardMaterial;
  rifleDark: THREE.MeshStandardMaterial;
  muzzleSteel: THREE.MeshStandardMaterial;
  helmet: THREE.MeshStandardMaterial;
  chairDark: THREE.MeshStandardMaterial;
  navyOfficer: THREE.MeshStandardMaterial;
  capWhite: THREE.MeshStandardMaterial;
}

let cachedPalette: GuardPalette | null = null;

function getGuardPalette(): GuardPalette {
  if (cachedPalette) return cachedPalette;
  cachedPalette = {
    uniform: new THREE.MeshStandardMaterial({ color: 0x2f3c4e, roughness: 0.78, metalness: 0.02 }),
    vest: new THREE.MeshStandardMaterial({ color: 0x1f252d, roughness: 0.72, metalness: 0.04 }),
    badge: new THREE.MeshStandardMaterial({ color: 0xe8be4a, roughness: 0.3, metalness: 0.14 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xdfb594, roughness: 0.8, metalness: 0.0 }),
    rifleMetal: new THREE.MeshStandardMaterial({ color: 0x4e5866, roughness: 0.42, metalness: 0.14 }),
    rifleDark: new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.65, metalness: 0.06 }),
    muzzleSteel: new THREE.MeshStandardMaterial({ color: 0x9aa6b2, roughness: 0.35, metalness: 0.16 }),
    helmet: new THREE.MeshStandardMaterial({ color: 0x252c36, roughness: 0.62, metalness: 0.06 }),
    chairDark: new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.7, metalness: 0.06 }),
    navyOfficer: new THREE.MeshStandardMaterial({ color: 0x283446, roughness: 0.78, metalness: 0.02 }),
    capWhite: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.72, metalness: 0.02 }),
  };
  return cachedPalette;
}

function addPart(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addLimbSegment(
  parent: THREE.Group,
  a: THREE.Vector3,
  b: THREE.Vector3,
  thickness: number,
  mat: THREE.Material,
): void {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-4) return;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(thickness, len, thickness), mat);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(UP_AXIS, dir.normalize());
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/**
 * Builds an articulated ~1.78m tall Secret Service CAT tactical guard with
 * rounded dome helmet, sunglasses, plate carrier, and exact two-handed M4 rifle grip.
 */
export function buildArmedTacticalGuard(): ArmedTacticalGuardInstance {
  const pal = getGuardPalette();
  const group = new THREE.Group();
  group.userData['dynamic'] = true;

  // Planted tactical boots & legs (Y = 0.0..0.86m) with molded knee pads & utility belt
  for (const lx of [-0.1, 0.1]) {
    addPart(group, 0.13, 0.12, 0.21, lx, 0.06, 0.02, pal.vest);
    addPart(group, 0.14, 0.72, 0.16, lx, 0.48, 0, pal.uniform);
    addPart(group, 0.15, 0.12, 0.06, lx, 0.44, 0.09, pal.vest);
  }
  addPart(group, 0.36, 0.1, 0.2, 0, 0.83, 0, pal.vest);

  // upperBody pivot at waist (Y = 0.86m)
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.86, 0);
  upperBody.userData['dynamic'] = true;

  // Torso + layered plate carrier + belly mag pouches + radio mic + gold badge
  addPart(upperBody, 0.38, 0.52, 0.22, 0, 0.26, 0, pal.uniform);
  addPart(upperBody, 0.42, 0.42, 0.27, 0, 0.27, 0, pal.vest);
  for (const mx of [-0.11, 0, 0.11]) {
    addPart(upperBody, 0.08, 0.13, 0.05, mx, 0.15, 0.145, pal.rifleDark);
  }
  addPart(upperBody, 0.07, 0.07, 0.02, 0.12, 0.38, 0.145, pal.badge);
  addPart(upperBody, 0.05, 0.08, 0.05, -0.18, 0.49, 0.06, pal.rifleDark);

  // Neck + beveled head (Y = 1.48m -> 0.62m local) + sunglasses + rounded dome helmet
  addPart(upperBody, 0.1, 0.08, 0.1, 0, 0.54, 0, pal.skin);
  addPart(upperBody, 0.18, 0.19, 0.18, 0, 0.62, 0, pal.skin);
  addPart(upperBody, 0.19, 0.048, 0.045, 0, 0.64, 0.095, pal.vest);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
    pal.helmet,
  );
  dome.position.set(0, 0.68, 0);
  dome.castShadow = false;
  upperBody.add(dome);
  addPart(upperBody, 0.24, 0.03, 0.25, 0, 0.68, 0.01, pal.helmet); // Slim helmet brim
  addPart(upperBody, 0.055, 0.055, 0.04, 0, 0.72, 0.135, pal.rifleMetal); // Front NVG mount

  // M4/Mk18 Carbine Rifle across upper chest (Y = 1.18m -> 0.32m local, angled ~12 deg down)
  const rifleGroup = new THREE.Group();
  rifleGroup.position.set(-0.04, 0.32, 0.22);
  rifleGroup.rotation.set(0.21, 0.52, 0);
  addPart(rifleGroup, 0.06, 0.085, 0.32, 0, 0, 0, pal.rifleMetal); // Receiver
  addPart(rifleGroup, 0.05, 0.075, 0.24, 0, 0.005, -0.26, pal.rifleDark); // Buttstock
  addPart(rifleGroup, 0.052, 0.065, 0.26, 0, 0.005, 0.28, pal.rifleMetal); // Railed handguard
  addPart(rifleGroup, 0.025, 0.025, 0.22, 0, 0.008, 0.48, pal.rifleMetal); // Barrel
  addPart(rifleGroup, 0.032, 0.032, 0.06, 0, 0.008, 0.6, pal.muzzleSteel); // Muzzle brake
  addPart(rifleGroup, 0.045, 0.06, 0.1, 0, 0.07, 0.02, pal.rifleDark); // Optic sight
  addPart(rifleGroup, 0.04, 0.14, 0.06, 0, -0.1, 0.08, pal.rifleDark); // Curved mag
  addPart(rifleGroup, 0.04, 0.1, 0.05, 0, -0.07, -0.08, pal.rifleDark); // Pistol grip
  upperBody.add(rifleGroup);

  // Exact two-handed rifle grip from shoulders -> elbows -> rifle grip & handguard
  rifleGroup.updateMatrix();
  const pistolGripLocal = new THREE.Vector3(0, -0.07, -0.08).applyMatrix4(rifleGroup.matrix);
  const handguardLocal = new THREE.Vector3(0, -0.02, 0.2).applyMatrix4(rifleGroup.matrix);

  const rShoulder = new THREE.Vector3(-0.2, 0.48, 0.0);
  const rElbow = new THREE.Vector3(-0.24, 0.26, 0.08);
  addLimbSegment(upperBody, rShoulder, rElbow, 0.095, pal.uniform);
  addLimbSegment(upperBody, rElbow, pistolGripLocal, 0.085, pal.uniform);
  addPart(upperBody, 0.075, 0.075, 0.075, pistolGripLocal.x, pistolGripLocal.y, pistolGripLocal.z, pal.vest);

  const lShoulder = new THREE.Vector3(0.2, 0.48, 0.0);
  const lElbow = new THREE.Vector3(0.22, 0.24, 0.14);
  addLimbSegment(upperBody, lShoulder, lElbow, 0.095, pal.uniform);
  addLimbSegment(upperBody, lElbow, handguardLocal, 0.085, pal.uniform);
  addPart(upperBody, 0.075, 0.075, 0.075, handguardLocal.x, handguardLocal.y, handguardLocal.z, pal.vest);

  group.add(upperBody);
  return { group, upperBody };
}

/**
 * Builds a seated Secret Service Uniformed Division officer on a real swivel
 * office chair (pedestal at Y = 0, facing +Z) with bent arms reaching forward to desk.
 */
export function buildSeatedBoothOfficer(): THREE.Group {
  const pal = getGuardPalette();
  const group = new THREE.Group();

  // Swivel office chair (pedestal base on floor Y = 0, cushion Y = 0.48, backrest Y = 0.50..1.02)
  addPart(group, 0.44, 0.05, 0.44, 0, 0.025, 0, pal.chairDark);
  addPart(group, 0.07, 0.44, 0.07, 0, 0.24, 0, pal.chairDark);
  addPart(group, 0.44, 0.08, 0.44, 0, 0.48, 0, pal.chairDark);
  addPart(group, 0.42, 0.52, 0.07, 0, 0.76, -0.19, pal.chairDark);

  // Seated dark navy legs/thighs resting on cushion & calves down to floor
  for (const lx of [-0.1, 0.1]) {
    addPart(group, 0.14, 0.14, 0.38, lx, 0.56, 0.14, pal.navyOfficer);
    addPart(group, 0.13, 0.46, 0.14, lx, 0.25, 0.28, pal.navyOfficer);
    addPart(group, 0.13, 0.08, 0.18, lx, 0.04, 0.32, pal.vest);
  }

  // Full upper navy uniform torso (Y = 0.50..1.12m) + gold badge + shoulder epaulets
  addPart(group, 0.4, 0.62, 0.22, 0, 0.82, -0.02, pal.navyOfficer);
  addPart(group, 0.07, 0.07, 0.02, 0.11, 0.96, 0.1, pal.badge);
  addPart(group, 0.1, 0.03, 0.16, -0.16, 1.14, -0.02, pal.badge);
  addPart(group, 0.1, 0.03, 0.16, 0.16, 1.14, -0.02, pal.badge);

  // Bent arms reaching forward to desk/keyboard
  for (const sx of [-1, 1]) {
    const sh = new THREE.Vector3(sx * 0.22, 1.06, -0.02);
    const el = new THREE.Vector3(sx * 0.24, 0.84, 0.14);
    const hand = new THREE.Vector3(sx * 0.15, 0.82, 0.4);
    addLimbSegment(group, sh, el, 0.09, pal.navyOfficer);
    addLimbSegment(group, el, hand, 0.08, pal.navyOfficer);
    addPart(group, 0.07, 0.06, 0.07, hand.x, hand.y, hand.z, pal.skin);
  }

  // Head + sunglasses + crisp white-topped Uniformed Division peaked cap
  addPart(group, 0.19, 0.2, 0.19, 0, 1.24, 0.0, pal.skin);
  addPart(group, 0.19, 0.045, 0.04, 0, 1.26, 0.1, pal.chairDark);
  addPart(group, 0.24, 0.09, 0.24, 0, 1.38, 0.0, pal.capWhite);
  addPart(group, 0.22, 0.03, 0.11, 0, 1.33, 0.11, pal.chairDark); // Black visor

  return group;
}
