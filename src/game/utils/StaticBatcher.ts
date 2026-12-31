import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function getCanonicalMaterialKey(
  mat: THREE.Material,
  castShadow: boolean,
  receiveShadow: boolean,
): string {
  const m = mat as THREE.MeshPhysicalMaterial;
  const color = m.color ? m.color.getHexString() : 'none';
  const emissive = m.emissive ? m.emissive.getHexString() : '000000';
  const ei = m.emissiveIntensity !== undefined ? m.emissiveIntensity.toFixed(2) : '0';
  const rough = m.roughness !== undefined ? m.roughness.toFixed(2) : '1';
  const metal = m.metalness !== undefined ? m.metalness.toFixed(2) : '0';
  const cc = m.clearcoat !== undefined ? m.clearcoat.toFixed(2) : '0';
  const op = m.opacity !== undefined ? m.opacity.toFixed(2) : '1';
  const at = m.alphaTest !== undefined ? m.alphaTest.toFixed(2) : '0';
  const trans = m.transparent ? '1' : '0';
  const dw = m.depthWrite ? '1' : '0';
  const po = m.polygonOffset ? `${m.polygonOffsetFactor}_${m.polygonOffsetUnits}` : '0';
  const mapId = m.map ? m.map.uuid : '';
  const bumpId = m.bumpMap ? m.bumpMap.uuid : '';
  const roughId = m.roughnessMap ? m.roughnessMap.uuid : '';
  const metalId = m.metalnessMap ? m.metalnessMap.uuid : '';
  const emId = m.emissiveMap ? m.emissiveMap.uuid : '';
  const alphaId = m.alphaMap ? m.alphaMap.uuid : '';
  return `${m.type}|${color}|${emissive}|${ei}|${rough}|${metal}|${cc}|${op}|${at}|${trans}|${dw}|${po}|${m.side}|${castShadow ? '1' : '0'}|${receiveShadow ? '1' : '0'}|${mapId}|${bumpId}|${roughId}|${metalId}|${emId}|${alphaId}`;
}

/**
 * Traverses `root` once, skipping `userData.dynamic === true` subtrees and `InstancedMesh`es,
 * and merges all static meshes by canonical material + `castShadow` and all static `LineSegments`
 * into a minimal number of draw calls. Mutates `root` in-place and disposes temporary geometries.
 */
export function optimizeStaticGroup(root: THREE.Group): THREE.Group {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const relMat = new THREE.Matrix4();

  const meshBuckets = new Map<string, { material: THREE.Material; meshes: THREE.Mesh[] }>();
  const lineBuckets = new Map<THREE.Material, THREE.LineSegments[]>();
  const toRemove: THREE.Object3D[] = [];

  const visit = (obj: THREE.Object3D) => {
    if (obj.userData['dynamic'] === true) return;
    if (obj instanceof THREE.InstancedMesh) return;

    if (obj instanceof THREE.Mesh && obj.geometry && !Array.isArray(obj.material)) {
      const key = getCanonicalMaterialKey(obj.material, obj.castShadow, obj.receiveShadow);
      let bucket = meshBuckets.get(key);
      if (!bucket) {
        bucket = { material: obj.material, meshes: [] };
        meshBuckets.set(key, bucket);
      }
      bucket.meshes.push(obj);
      toRemove.push(obj);
    } else if (obj instanceof THREE.LineSegments && obj.geometry && !Array.isArray(obj.material)) {
      let list = lineBuckets.get(obj.material);
      if (!list) {
        list = [];
        lineBuckets.set(obj.material, list);
      }
      list.push(obj);
      toRemove.push(obj);
    }

    for (let i = 0; i < obj.children.length; i++) {
      visit(obj.children[i]!);
    }
  };

  for (let i = 0; i < root.children.length; i++) {
    visit(root.children[i]!);
  }

  const mergedNodes: THREE.Object3D[] = [];

  for (const { material, meshes } of meshBuckets.values()) {
    const first = meshes[0];
    if (!first) continue;

    let allHaveUv = true;
    for (const m of meshes) {
      if (!m.geometry.getAttribute('uv')) {
        allHaveUv = false;
        break;
      }
    }

    const normalized: THREE.BufferGeometry[] = [];
    for (const m of meshes) {
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      relMat.multiplyMatrices(invRoot, m.matrixWorld);
      geo.applyMatrix4(relMat);
      if (!geo.getAttribute('normal')) {
        geo.computeVertexNormals();
      }
      if (!allHaveUv && geo.getAttribute('uv')) {
        geo.deleteAttribute('uv');
      }
      for (const attrKey of Object.keys(geo.attributes)) {
        if (attrKey !== 'position' && attrKey !== 'normal' && attrKey !== 'uv') {
          geo.deleteAttribute(attrKey);
        }
      }
      normalized.push(geo);
    }

    const merged = mergeGeometries(normalized, false);
    for (const g of normalized) g.dispose();

    if (merged) {
      const mergedMesh = new THREE.Mesh(merged, material);
      mergedMesh.castShadow = first.castShadow;
      mergedMesh.receiveShadow = first.receiveShadow;
      mergedNodes.push(mergedMesh);
    } else {
      // If merge fails for any reason, keep original meshes by removing them from `toRemove`
      for (const m of meshes) {
        const idx = toRemove.indexOf(m);
        if (idx !== -1) toRemove.splice(idx, 1);
      }
    }
  }

  for (const [lineMat, lines] of lineBuckets.entries()) {
    const normalized: THREE.BufferGeometry[] = [];
    for (const ls of lines) {
      const geo = ls.geometry.index ? ls.geometry.toNonIndexed() : ls.geometry.clone();
      relMat.multiplyMatrices(invRoot, ls.matrixWorld);
      geo.applyMatrix4(relMat);
      for (const attrKey of Object.keys(geo.attributes)) {
        if (attrKey !== 'position') {
          geo.deleteAttribute(attrKey);
        }
      }
      normalized.push(geo);
    }
    const merged = mergeGeometries(normalized, false);
    for (const g of normalized) g.dispose();
    if (merged) {
      const mergedLines = new THREE.LineSegments(merged, lineMat);
      mergedLines.castShadow = false;
      mergedLines.receiveShadow = false;
      mergedNodes.push(mergedLines);
    } else {
      for (const ls of lines) {
        const idx = toRemove.indexOf(ls);
        if (idx !== -1) toRemove.splice(idx, 1);
      }
    }
  }

  for (const obj of toRemove) {
    obj.parent?.remove(obj);
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
    }
  }

  for (const node of mergedNodes) {
    root.add(node);
  }

  return root;
}
