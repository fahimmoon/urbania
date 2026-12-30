import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Merges static child meshes of a building/prop group by material to keep
 * scene draw calls well below the < 150 budget.
 * Normalizes geometries to non-indexed with matched attributes and keeps
 * original meshes intact if any merge fails.
 */
export function optimizeStaticGroup(sourceGroup: THREE.Group): THREE.Group {
  const buckets = new Map<THREE.Material, THREE.Mesh[]>();

  sourceGroup.updateMatrixWorld(true);

  sourceGroup.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry || Array.isArray(obj.material)) {
      return;
    }
    let list = buckets.get(obj.material);
    if (!list) {
      list = [];
      buckets.set(obj.material, list);
    }
    list.push(obj);
  });

  const optimized = new THREE.Group();
  optimized.name = sourceGroup.name;

  for (const [material, meshes] of buckets.entries()) {
    const firstMesh = meshes[0];
    if (!firstMesh) {
      continue;
    }

    const normalized: THREE.BufferGeometry[] = [];
    let allHaveUv = true;
    for (const m of meshes) {
      if (!m.geometry.getAttribute('uv')) {
        allHaveUv = false;
        break;
      }
    }

    for (const m of meshes) {
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      geo.applyMatrix4(m.matrixWorld);

      if (!geo.getAttribute('normal')) {
        geo.computeVertexNormals();
      }
      if (!allHaveUv && geo.getAttribute('uv')) {
        geo.deleteAttribute('uv');
      }

      // Strip any extra non-standard attributes so mergeGeometries never sees mismatched keys.
      for (const key of Object.keys(geo.attributes)) {
        if (key !== 'position' && key !== 'normal' && key !== 'uv') {
          geo.deleteAttribute(key);
        }
      }

      normalized.push(geo);
    }

    const merged = mergeGeometries(normalized, false);
    for (const g of normalized) {
      g.dispose();
    }

    if (merged) {
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = firstMesh.castShadow;
      mesh.receiveShadow = firstMesh.receiveShadow;
      optimized.add(mesh);
    } else {
      // Fallback: keep original child meshes untouched so nothing disappears.
      for (const m of meshes) {
        const cloneGeo = m.geometry.clone();
        cloneGeo.applyMatrix4(m.matrixWorld);
        const cloneMesh = new THREE.Mesh(cloneGeo, material);
        cloneMesh.castShadow = m.castShadow;
        cloneMesh.receiveShadow = m.receiveShadow;
        optimized.add(cloneMesh);
      }
    }
  }

  return optimized;
}
