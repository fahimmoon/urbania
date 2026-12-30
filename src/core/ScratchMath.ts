import * as THREE from 'three';

/**
 * Shared pre-allocated Three.js math scratch pool.
 * Modules MUST reuse these instances inside update(dt) to guarantee
 * zero per-frame heap allocations.
 */
export const ScratchMath = {
  v3a: new THREE.Vector3(),
  v3b: new THREE.Vector3(),
  v3c: new THREE.Vector3(),
  v3d: new THREE.Vector3(),

  v2a: new THREE.Vector2(),
  v2b: new THREE.Vector2(),

  qA: new THREE.Quaternion(),
  qB: new THREE.Quaternion(),

  m4a: new THREE.Matrix4(),
  m4b: new THREE.Matrix4(),

  eulerA: new THREE.Euler(),
  colorA: new THREE.Color(),

  rayA: new THREE.Ray(),
  groundPlane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  dummyObj: new THREE.Object3D(),
} as const;
