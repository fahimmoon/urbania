import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ScratchMath } from '../core/ScratchMath';
import type { Vec2 } from '../core/types';
import { URBANIA_THEME } from '../theme/UrbaniaTheme';

export interface RoundaboutRippleHandle {
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
}

const ASPHALT_Y = 0.06;

/**
 * Normalizes a geometry to non-indexed { position, normal, color } with
 * matched attributes so mergeGeometries never returns null.
 */
function prepareColoredPrimitive(rawGeo: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  rawGeo.dispose();

  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  if (geo.getAttribute('uv')) {
    geo.deleteAttribute('uv');
  }

  const pos = geo.getAttribute('position');
  if (pos) {
    ScratchMath.colorA.setHex(hex);
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      colors[i * 3] = ScratchMath.colorA.r;
      colors[i * 3 + 1] = ScratchMath.colorA.g;
      colors[i * 3 + 2] = ScratchMath.colorA.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  for (const key of Object.keys(geo.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'color') {
      geo.deleteAttribute(key);
    }
  }
  return geo;
}

function preparePlainPrimitive(rawGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  rawGeo.dispose();
  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  if (geo.getAttribute('uv')) {
    geo.deleteAttribute('uv');
  }
  for (const key of Object.keys(geo.attributes)) {
    if (key !== 'position' && key !== 'normal') {
      geo.deleteAttribute(key);
    }
  }
  return geo;
}

/**
 * Builds a complete, solid Degree 5+ roundabout civic plaza using standard Three.js
 * primitives (Cylinder, Torus, Sphere, Box, Tube) with guaranteed outward winding.
 */
export function buildRoundaboutPlaza(
  center: Vec2,
  islandRadius: number,
  sharedWaterMat: THREE.MeshStandardMaterial,
  sharedJetMat: THREE.MeshStandardMaterial,
  sharedInkMat: THREE.LineBasicMaterial,
  sharedRippleMat: THREE.MeshBasicMaterial,
): { group: THREE.Group; ripples: RoundaboutRippleHandle } {
  const group = new THREE.Group();
  group.name = 'roundabout-plaza';
  // Explicit vertical elevation above asphalt so zero geometry sinks or z-fights
  group.position.set(center.x, ASPHALT_Y + 0.01, center.z);

  const staticParts: THREE.BufferGeometry[] = [];
  const outlinedGeos: THREE.BufferGeometry[] = [];
  const waterParts: THREE.BufferGeometry[] = [];
  const jetParts: THREE.BufferGeometry[] = [];

  const r = THREE.MathUtils.clamp(islandRadius, 2.4, 4.4);
  const scale = r / 3.6;
  const fountainR = THREE.MathUtils.clamp(1.18 * scale, 0.92, 1.38);

  // 1. Outer Stepped Travertine Curb Ring
  const curbGeo = new THREE.CylinderGeometry(r, r + 0.14, 0.24, 32);
  curbGeo.translate(0, 0.12, 0);
  const curbColored = prepareColoredPrimitive(curbGeo, 0xe8decb);
  staticParts.push(curbColored);
  outlinedGeos.push(curbColored);

  const copingGeo = new THREE.TorusGeometry(r - 0.12, 0.09, 8, 32);
  copingGeo.rotateX(-Math.PI / 2);
  copingGeo.translate(0, 0.24, 0);
  const copingColored = prepareColoredPrimitive(copingGeo, 0xd8cfc0);
  staticParts.push(copingColored);

  // 2. Gently Domed Manicured Grass Berm
  const domeGeo = new THREE.SphereGeometry(r - 0.18, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.42);
  domeGeo.scale(1, 0.18, 1);
  domeGeo.translate(0, 0.16, 0);
  staticParts.push(prepareColoredPrimitive(domeGeo, URBANIA_THEME.terrain.meadowGrass));

  // 3. Inner Circular Stone Plaza Apron (around fountain base)
  const apronR = Math.min(r - 0.35, fountainR + 0.62);
  const apronGeo = new THREE.CylinderGeometry(apronR, apronR + 0.06, 0.1, 24);
  apronGeo.translate(0, 0.45, 0);
  const apronColored = prepareColoredPrimitive(apronGeo, 0xddd6c8);
  staticParts.push(apronColored);
  outlinedGeos.push(apronColored);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const divGeo = new THREE.BoxGeometry(0.05, 0.02, apronR - fountainR * 0.8);
    divGeo.translate(0, 0.505, (apronR + fountainR * 0.8) * 0.5);
    divGeo.rotateY(ang);
    staticParts.push(prepareColoredPrimitive(divGeo, 0xbfb6a8));
  }

  // 4. Layered Curved Hedge Arcs & Dense Flower Bed Clusters (4 Quadrants)
  const hedgeR = r * 0.66;
  const shrubColors = [0x5c8a47, 0x76a65a];
  const flowerColors = [0xd96b43, 0xe6b84c, 0xd97a8c, 0xf7f3ea];

  for (let q = 0; q < 4; q++) {
    const centerAng = (q * Math.PI) / 2;
    const spanRad = (55 * Math.PI) / 180;
    const shrubCount = 6;

    for (let s = 0; s < shrubCount; s++) {
      const frac = s / (shrubCount - 1) - 0.5;
      const ang = centerAng + frac * spanRad;
      const sx = Math.cos(ang) * hedgeR;
      const sz = Math.sin(ang) * hedgeR;

      const mulchGeo = new THREE.CylinderGeometry(0.28 * scale, 0.31 * scale, 0.06, 8);
      mulchGeo.translate(sx, 0.34, sz);
      staticParts.push(prepareColoredPrimitive(mulchGeo, 0x5a4636));

      const shrubR = (0.26 + ((q + s) % 3) * 0.055) * scale;
      const shrubGeo = new THREE.SphereGeometry(shrubR, 10, 8);
      shrubGeo.scale(1.1, 0.78, 1.1);
      shrubGeo.translate(sx, 0.36 + shrubR * 0.52, sz);
      staticParts.push(
        prepareColoredPrimitive(shrubGeo, shrubColors[(q + s) % shrubColors.length] ?? 0x5c8a47),
      );

      // 1-2 blossom clusters per shrub -> 6-8 per hedge arc
      for (let b = 0; b < 2; b++) {
        if (s % 2 === 1 && b === 1) continue;
        const budR = (0.095 + ((q + s + b) % 2) * 0.025) * scale;
        const bx = sx + Math.cos(ang + b * 2.1) * (shrubR * 0.5);
        const bz = sz + Math.sin(ang + b * 2.1) * (shrubR * 0.5);
        const by = 0.36 + shrubR * 1.05;
        const budGeo = new THREE.SphereGeometry(budR, 7, 6);
        budGeo.translate(bx, by, bz);
        staticParts.push(
          prepareColoredPrimitive(
            budGeo,
            flowerColors[(q + s + b) % flowerColors.length] ?? 0xd96b43,
          ),
        );
      }
    }
  }

  // 5. Four Warm Mini Civic Bollards (45°, 135°, 225°, 315° on apron outer edge)
  const bollardR = Math.min(apronR - 0.12, fountainR + 0.48);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const bx = Math.cos(ang) * bollardR;
    const bz = Math.sin(ang) * bollardR;

    const bodyGeo = new THREE.CylinderGeometry(0.08, 0.085, 0.52, 8);
    bodyGeo.translate(bx, 0.5 + 0.26, bz);
    staticParts.push(prepareColoredPrimitive(bodyGeo, 0x2e3236));

    const lanternGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.1, 8);
    lanternGeo.translate(bx, 0.5 + 0.46, bz);
    staticParts.push(prepareColoredPrimitive(lanternGeo, 0xfff0c2));

    const capGeo = new THREE.CylinderGeometry(0.09, 0.105, 0.05, 8);
    capGeo.translate(bx, 0.5 + 0.535, bz);
    const capColored = prepareColoredPrimitive(capGeo, 0x2e3236);
    staticParts.push(capColored);
    outlinedGeos.push(capColored);
  }

  // 6. Multi-Tier Sculpted Stone Fountain & Animated Water
  // Lower basin base cylinder: y = 0.50 .. 0.84 (centered at y = 0.67)
  const basinGeo = new THREE.CylinderGeometry(fountainR, fountainR, 0.34, 24);
  basinGeo.translate(0, 0.67, 0);
  const basinColored = prepareColoredPrimitive(basinGeo, 0xe8decb);
  staticParts.push(basinColored);
  outlinedGeos.push(basinColored);

  // Raised cream travertine coping rim wall around water perimeter at y = 0.95
  const basinCoping = new THREE.TorusGeometry(fountainR - 0.06, 0.11, 10, 24);
  basinCoping.rotateX(-Math.PI / 2);
  basinCoping.translate(0, 0.95, 0);
  const basinCopingColored = prepareColoredPrimitive(basinCoping, 0xd8cfc0);
  staticParts.push(basinCopingColored);
  outlinedGeos.push(basinCopingColored);

  // Lower turquoise water pool cleanly +0.06m above stone floor at y = 0.90
  const mainWaterR = fountainR - 0.14;
  const mainWaterGeo = new THREE.CylinderGeometry(mainWaterR, mainWaterR, 0.03, 24);
  mainWaterGeo.translate(0, 0.9, 0);
  waterParts.push(preparePlainPrimitive(mainWaterGeo));

  const lowerPed = new THREE.CylinderGeometry(0.24 * scale, 0.34 * scale, 0.58, 12);
  lowerPed.translate(0, 1.17, 0);
  const lowerPedColored = prepareColoredPrimitive(lowerPed, 0xe8decb);
  staticParts.push(lowerPedColored);
  outlinedGeos.push(lowerPedColored);

  // Mid-tier catch bowl centered at y = 1.45 (solid top face at y = 1.56)
  const midBowlR = 0.68 * scale;
  const midBowl = new THREE.CylinderGeometry(midBowlR, 0.26 * scale, 0.22, 20);
  midBowl.translate(0, 1.45, 0);
  const midBowlColored = prepareColoredPrimitive(midBowl, 0xe8decb);
  staticParts.push(midBowlColored);
  outlinedGeos.push(midBowlColored);

  // Slim stone rim around upper bowl edge at y = 1.62
  const upperRim = new THREE.TorusGeometry(0.65 * scale, 0.055 * scale, 8, 20);
  upperRim.rotateX(-Math.PI / 2);
  upperRim.translate(0, 1.62, 0);
  const upperRimColored = prepareColoredPrimitive(upperRim, 0xd8cfc0);
  staticParts.push(upperRimColored);
  outlinedGeos.push(upperRimColored);

  // Upper turquoise water disk cleanly +0.04m above stone top at y = 1.60
  const upperWaterGeo = new THREE.CylinderGeometry(0.6 * scale, 0.6 * scale, 0.03, 20);
  upperWaterGeo.translate(0, 1.6, 0);
  waterParts.push(preparePlainPrimitive(upperWaterGeo));

  const upperStem = new THREE.CylinderGeometry(0.11 * scale, 0.13 * scale, 0.42, 10);
  upperStem.translate(0, 1.81, 0);
  staticParts.push(prepareColoredPrimitive(upperStem, 0xe8decb));

  const finial = new THREE.SphereGeometry(0.15 * scale, 10, 8);
  finial.translate(0, 2.02, 0);
  staticParts.push(prepareColoredPrimitive(finial, 0xd8cfc0));

  // Stylized parabolic water jet arcs + splash foam puffs
  for (let i = 0; i < 6; i++) {
    const aU = (i / 6) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(aU) * 0.07 * scale, 1.99, Math.sin(aU) * 0.07 * scale);
    const p2 = new THREE.Vector3(Math.cos(aU) * 0.44 * scale, 1.615, Math.sin(aU) * 0.44 * scale);
    const p1 = new THREE.Vector3((p0.x + p2.x) * 0.5, 2.18, (p0.z + p2.z) * 0.5);
    const tubeU = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 8, 0.025 * scale, 5, false);
    jetParts.push(preparePlainPrimitive(tubeU));

    const puffU = new THREE.SphereGeometry(0.05 * scale, 6, 5);
    puffU.translate(p2.x, 1.625, p2.z);
    jetParts.push(preparePlainPrimitive(puffU));

    const aL = aU + Math.PI / 6;
    const q0 = new THREE.Vector3(Math.cos(aL) * midBowlR * 0.9, 1.56, Math.sin(aL) * midBowlR * 0.9);
    const q2 = new THREE.Vector3(Math.cos(aL) * mainWaterR * 0.72, 0.91, Math.sin(aL) * mainWaterR * 0.72);
    const q1 = new THREE.Vector3((q0.x + q2.x) * 0.5, 1.66, (q0.z + q2.z) * 0.5);
    const tubeL = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(q0, q1, q2), 8, 0.025 * scale, 5, false);
    jetParts.push(preparePlainPrimitive(tubeL));

    const puffL = new THREE.SphereGeometry(0.065 * scale, 6, 5);
    puffL.translate(q2.x, 0.92, q2.z);
    jetParts.push(preparePlainPrimitive(puffL));
  }

  // Merge static colored parts (guaranteed identical { position, normal, color } attributes)
  const staticMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.04,
  });
  const staticMerged = mergeGeometries(staticParts, false);
  if (staticMerged) {
    const staticMesh = new THREE.Mesh(staticMerged, staticMat);
    staticMesh.castShadow = true;
    staticMesh.receiveShadow = true;
    group.add(staticMesh);
    for (const g of staticParts) {
      if (!outlinedGeos.includes(g)) {
        g.dispose();
      }
    }
  } else {
    for (const g of staticParts) {
      const m = new THREE.Mesh(g, staticMat);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // Batched ink outlines on curb, apron, bollards, and fountain stonework
  const inkPositions: number[] = [];
  const tmpV = new THREE.Vector3();
  for (const part of outlinedGeos) {
    const edges = new THREE.EdgesGeometry(part, 28);
    const pos = edges.getAttribute('position');
    if (pos) {
      for (let i = 0; i < pos.count; i++) {
        tmpV.fromBufferAttribute(pos, i);
        inkPositions.push(tmpV.x, tmpV.y, tmpV.z);
      }
    }
    edges.dispose();
    if (staticMerged) {
      part.dispose();
    }
  }
  if (inkPositions.length > 0) {
    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
    const inkLines = new THREE.LineSegments(inkGeo, sharedInkMat);
    inkLines.castShadow = false;
    inkLines.receiveShadow = false;
    group.add(inkLines);
  }

  const waterMerged = mergeGeometries(waterParts, false);
  for (const g of waterParts) g.dispose();
  if (waterMerged) {
    const waterMesh = new THREE.Mesh(waterMerged, sharedWaterMat);
    waterMesh.receiveShadow = true;
    group.add(waterMesh);
  }

  const jetMerged = mergeGeometries(jetParts, false);
  for (const g of jetParts) g.dispose();
  if (jetMerged) {
    const jetMesh = new THREE.Mesh(jetMerged, sharedJetMat);
    jetMesh.castShadow = false;
    group.add(jetMesh);
  }

  // 2 concentric animated foam ripple rings at y = 0.93 (+0.03m above water surface)
  const ringGeo = new THREE.RingGeometry(mainWaterR * 0.34, mainWaterR * 0.41, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringA = new THREE.Mesh(ringGeo, sharedRippleMat);
  ringA.position.y = 0.93;
  const ringB = new THREE.Mesh(ringGeo, sharedRippleMat);
  ringB.position.y = 0.93;
  group.add(ringA, ringB);

  return {
    group,
    ripples: { ringA, ringB },
  };
}
