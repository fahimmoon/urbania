import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LifecycleModule } from '../../core/types';

export interface ExclusionBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Lightweight cozy illustrated countryside backdrop:
 * - Single-draw-call vertical gradient sky dome (#dcebf5 -> #9dc8ea -> #6ca4d6)
 * - Instanced drifting low-poly sunlit cloud clusters
 * - Outer distant meadow skirt (radius 760m, Y = -0.15m)
 * - Batched perimeter rolling hills (radius 240m..520m)
 * - Instanced tree groves (~220 trees in 2 draw calls) & limestone boulders (~40)
 * Total draw calls: ~8 (strictly <= 12).
 */
export class EnvironmentBackdrop implements LifecycleModule {
  private readonly scene: THREE.Scene;
  private readonly root = new THREE.Group();
  private skyMesh: THREE.Mesh | null = null;
  private skirtMesh: THREE.Mesh | null = null;
  private hillsMesh: THREE.Mesh | null = null;
  private cloudsMesh: THREE.InstancedMesh | null = null;
  private trunksMesh: THREE.InstancedMesh | null = null;
  private canopiesMesh: THREE.InstancedMesh | null = null;
  private bouldersMesh: THREE.InstancedMesh | null = null;

  private readonly cloudBase: Array<{
    x: number;
    y: number;
    z: number;
    sx: number;
    sy: number;
    sz: number;
    speed: number;
  }> = [];
  private readonly dummy = new THREE.Object3D();
  private readonly disposables: Array<{ dispose(): void }> = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.root.name = 'EnvironmentBackdrop';
  }

  init(exclusions: ExclusionBox[] = []): void {
    this.buildSkyDome();
    this.buildDistantMeadowSkirt();
    this.buildRollingHills();
    this.buildDriftingClouds();
    this.buildTreeGrovesAndBoulders(exclusions);
    this.scene.add(this.root);
  }

  private buildSkyDome(): void {
    const skyGeo = new THREE.SphereGeometry(900, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uHorizon: { value: new THREE.Color('#dcebf5') },
        uMid: { value: new THREE.Color('#9dc8ea') },
        uZenith: { value: new THREE.Color('#6ca4d6') },
      },
      vertexShader: /* glsl */ `
        varying float vY;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vY = normalize(position).y;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uHorizon;
        uniform vec3 uMid;
        uniform vec3 uZenith;
        varying float vY;
        void main() {
          float h = clamp(vY, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uZenith, smoothstep(0.28, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.skyMesh.frustumCulled = false;
    this.root.add(this.skyMesh);
    this.disposables.push(skyGeo, skyMat);
  }

  private buildDistantMeadowSkirt(): void {
    const skirtGeo = new THREE.CircleGeometry(760, 48);
    skirtGeo.rotateX(-Math.PI / 2);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x7ea664,
      roughness: 0.94,
      metalness: 0.0,
    });
    this.skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    this.skirtMesh.position.y = -0.15;
    this.skirtMesh.receiveShadow = false;
    this.skirtMesh.castShadow = false;
    this.root.add(this.skirtMesh);
    this.disposables.push(skirtGeo, skirtMat);
  }

  private buildRollingHills(): void {
    const hillGeos: THREE.BufferGeometry[] = [];
    let seed = 4109;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const count = 28;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.14;
      const dist = 265 + rand() * 215;
      const rx = 55 + rand() * 65;
      const ry = 14 + rand() * 26;
      const rz = 48 + rand() * 55;

      const geo = new THREE.SphereGeometry(1, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55);
      geo.scale(rx, ry, rz);
      geo.rotateY(rand() * Math.PI);
      geo.translate(Math.cos(angle) * dist, -0.5, Math.sin(angle) * dist);
      const nonIdx = geo.toNonIndexed();
      geo.dispose();
      hillGeos.push(nonIdx);
    }

    const merged = mergeGeometries(hillGeos, false);
    for (const g of hillGeos) g.dispose();
    if (!merged) return;

    const hillMat = new THREE.MeshStandardMaterial({
      color: 0x6f965e,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.hillsMesh = new THREE.Mesh(merged, hillMat);
    this.hillsMesh.receiveShadow = false;
    this.hillsMesh.castShadow = false;
    this.root.add(this.hillsMesh);
    this.disposables.push(merged, hillMat);
  }

  private buildDriftingClouds(): void {
    let seed = 9012;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const clusterCount = 9;
    const puffsPerCluster = 4;
    const totalPuffs = clusterCount * puffsPerCluster;

    const puffGeo = new THREE.IcosahedronGeometry(1, 1);
    const puffMat = new THREE.MeshBasicMaterial({
      color: 0xfaf6ee,
      fog: false,
      transparent: true,
      opacity: 0.9,
    });
    this.cloudsMesh = new THREE.InstancedMesh(puffGeo, puffMat, totalPuffs);
    this.cloudsMesh.frustumCulled = false;

    for (let c = 0; c < clusterCount; c++) {
      const angle = (c / clusterCount) * Math.PI * 2 + rand() * 0.4;
      const dist = 260 + rand() * 280;
      const cx = Math.cos(angle) * dist;
      const cy = 145 + rand() * 45;
      const cz = Math.sin(angle) * dist;
      const speed = 1.4 + rand() * 1.4;

      for (let p = 0; p < puffsPerCluster; p++) {
        const ox = (p - 1.5) * (10 + rand() * 6);
        const oy = p === 1 || p === 2 ? 3 + rand() * 4 : rand() * 2;
        const oz = (rand() - 0.5) * 12;
        const sx = 14 + rand() * 14;
        const sy = 6 + rand() * 5;
        const sz = 10 + rand() * 10;
        this.cloudBase.push({ x: cx + ox, y: cy + oy, z: cz + oz, sx, sy, sz, speed });
        const idx = c * puffsPerCluster + p;
        this.dummy.position.set(cx + ox, cy + oy, cz + oz);
        this.dummy.scale.set(sx, sy, sz);
        this.dummy.rotation.set(0, rand() * Math.PI, 0);
        this.dummy.updateMatrix();
        this.cloudsMesh.setMatrixAt(idx, this.dummy.matrix);
      }
    }
    this.cloudsMesh.instanceMatrix.needsUpdate = true;
    this.root.add(this.cloudsMesh);
    this.disposables.push(puffGeo, puffMat);
  }

  private buildTreeGrovesAndBoulders(exclusions: ExclusionBox[]): void {
    let seed = 31337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const isBlocked = (x: number, z: number): boolean => {
      // Keep central buildable city plateau clear
      if (Math.abs(x) < 145 && Math.abs(z) < 145) return true;
      for (const box of exclusions) {
        if (x >= box.minX - 6 && x <= box.maxX + 6 && z >= box.minZ - 6 && z <= box.maxZ + 6) {
          return true;
        }
      }
      return false;
    };

    // 220 cozy stylized trees in loose groves around perimeter
    const targetTrees = 220;
    const treePositions: Array<{ x: number; z: number; s: number; rot: number }> = [];
    for (let g = 0; g < 26 && treePositions.length < targetTrees; g++) {
      const groveAngle = (g / 26) * Math.PI * 2 + (rand() - 0.5) * 0.2;
      const groveDist = 165 + rand() * 195;
      const gx = Math.cos(groveAngle) * groveDist;
      const gz = Math.sin(groveAngle) * groveDist;
      const treesInGrove = 6 + Math.floor(rand() * 6);
      for (let t = 0; t < treesInGrove && treePositions.length < targetTrees; t++) {
        const x = gx + (rand() - 0.5) * 34;
        const z = gz + (rand() - 0.5) * 34;
        if (isBlocked(x, z)) continue;
        treePositions.push({ x, z, s: 0.85 + rand() * 0.55, rot: rand() * Math.PI * 2 });
      }
    }

    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.2, 7);
    trunkGeo.translate(0, 1.1, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x7d5b42,
      roughness: 0.9,
      metalness: 0.0,
    });

    const canopyGeo = new THREE.IcosahedronGeometry(1.65, 1);
    canopyGeo.translate(0, 3.1, 0);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.0,
    });

    const count = treePositions.length;
    this.trunksMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    this.canopiesMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
    this.trunksMesh.castShadow = false;
    this.canopiesMesh.castShadow = false;

    const palette = [
      new THREE.Color(0x5e8a4c),
      new THREE.Color(0x6f9d57),
      new THREE.Color(0x4e7841),
    ];

    for (let i = 0; i < count; i++) {
      const tp = treePositions[i]!;
      this.dummy.position.set(tp.x, 0, tp.z);
      this.dummy.rotation.set(0, tp.rot, 0);
      this.dummy.scale.set(tp.s, tp.s, tp.s);
      this.dummy.updateMatrix();
      this.trunksMesh.setMatrixAt(i, this.dummy.matrix);
      this.canopiesMesh.setMatrixAt(i, this.dummy.matrix);
      this.canopiesMesh.setColorAt(i, palette[i % palette.length]!);
    }
    this.trunksMesh.instanceMatrix.needsUpdate = true;
    this.canopiesMesh.instanceMatrix.needsUpdate = true;
    if (this.canopiesMesh.instanceColor) {
      this.canopiesMesh.instanceColor.needsUpdate = true;
    }

    this.root.add(this.trunksMesh, this.canopiesMesh);
    this.disposables.push(trunkGeo, trunkMat, canopyGeo, canopyMat);

    // ~40 instanced smooth limestone boulders near outer groves
    const boulderGeo = new THREE.DodecahedronGeometry(0.95, 1);
    const boulderMat = new THREE.MeshStandardMaterial({
      color: 0xc9c4ba,
      roughness: 0.88,
      metalness: 0.02,
    });
    const boulderCount = 40;
    this.bouldersMesh = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCount);
    this.bouldersMesh.castShadow = false;
    let bIdx = 0;
    for (let i = 0; i < 80 && bIdx < boulderCount; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 160 + rand() * 190;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (isBlocked(x, z)) continue;
      this.dummy.position.set(x, 0.25, z);
      this.dummy.rotation.set(rand(), rand() * Math.PI, rand());
      this.dummy.scale.set(0.8 + rand() * 1.1, 0.55 + rand() * 0.5, 0.8 + rand() * 1.1);
      this.dummy.updateMatrix();
      this.bouldersMesh.setMatrixAt(bIdx++, this.dummy.matrix);
    }
    this.bouldersMesh.count = bIdx;
    this.bouldersMesh.instanceMatrix.needsUpdate = true;
    this.root.add(this.bouldersMesh);
    this.disposables.push(boulderGeo, boulderMat);
  }

  update(dt: number): void {
    if (!this.cloudsMesh || this.cloudBase.length === 0) return;
    for (let i = 0; i < this.cloudBase.length; i++) {
      const c = this.cloudBase[i]!;
      c.x += c.speed * dt;
      if (c.x > 620) c.x = -620;
      this.dummy.position.set(c.x, c.y, c.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(c.sx, c.sy, c.sz);
      this.dummy.updateMatrix();
      this.cloudsMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.cloudsMesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.scene.remove(this.root);
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables.length = 0;
  }
}
