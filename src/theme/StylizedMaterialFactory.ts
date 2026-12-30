import * as THREE from 'three';
import { TextureLibrary } from '../assets/TextureLibrary';
import { URBANIA_THEME, type ThemePreset } from './UrbaniaTheme';

export type StylizedSurfaceKind =
  | 'matte_stone'
  | 'matte_wood'
  | 'matte_roof'
  | 'matte_grass'
  | 'architectural_steel'
  | 'window_backing'
  | 'window_glass';

export interface StylizedMaterialOptions {
  color: number;
  kind?: StylizedSurfaceKind;
  map?: THREE.Texture;
  roughness?: number;
  metalness?: number;
  emissive?: number;
  emissiveIntensity?: number;
  opacity?: number;
  transparent?: boolean;
  softShadowTint?: boolean;
}

const MEADOW_TEX_KEY = 'urbania_meadow_grass_v1';

/**
 * Injects a lightweight pastel blue-grey shadow warmth lift into MeshStandardMaterial
 * so shadowed faces stay cohesive with the illustrated daylight palette.
 */
function applySoftShadowLift(material: THREE.MeshStandardMaterial, theme: ThemePreset): void {
  material.customProgramCacheKey = () => `urbania-soft-shadow-${theme.id}`;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      gl_FragColor.rgb += ${theme.atmosphere.shadowTintHex} * (1.0 - clamp(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0));
      #include <dithering_fragment>
      `,
    );
  };
}

/**
 * Factory for Urbania's 60 FPS illustrated PBR materials and batched ink outlines.
 */
export class StylizedMaterialFactory {
  private readonly theme: ThemePreset;

  constructor(theme: ThemePreset = URBANIA_THEME) {
    this.theme = theme;
  }

  createMaterial(options: StylizedMaterialOptions): THREE.MeshStandardMaterial {
    const kind = options.kind ?? 'matte_stone';
    let roughness = options.roughness;
    let metalness = options.metalness;

    if (roughness === undefined) {
      switch (kind) {
        case 'window_glass':
          roughness = 0.15;
          break;
        case 'architectural_steel':
          roughness = this.theme.buildings.steelRoughness;
          break;
        case 'matte_wood':
          roughness = 0.78;
          break;
        case 'matte_grass':
          roughness = 0.88;
          break;
        case 'matte_roof':
          roughness = 0.82;
          break;
        case 'window_backing':
          roughness = 0.74;
          break;
        case 'matte_stone':
        default:
          roughness = 0.84;
          break;
      }
    }

    if (metalness === undefined) {
      metalness = kind === 'architectural_steel' ? this.theme.buildings.steelMetalness : 0.02;
    }

    const mat = new THREE.MeshStandardMaterial({
      color: options.color,
      map: options.map ?? null,
      roughness,
      metalness,
      emissive: options.emissive ?? 0x000000,
      emissiveIntensity: options.emissiveIntensity ?? 1.0,
      opacity: options.opacity ?? 1.0,
      transparent: options.transparent ?? (options.opacity !== undefined && options.opacity < 1.0),
    });

    if (options.softShadowTint !== false && kind !== 'window_glass') {
      applySoftShadowLift(mat, this.theme);
    }

    return mat;
  }

  getOrCreateMeadowTexture(): THREE.CanvasTexture {
    const lib = TextureLibrary.getInstance();
    const existing = lib.getTexture(MEADOW_TEX_KEY);
    if (existing) {
      return existing;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);

      // Subtle painterly watercolor/meadow blotches multiplied against meadowGrass tint.
      let seed = 1337;
      const nextRand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < 90; i++) {
        const x = nextRand() * size;
        const y = nextRand() * size;
        const r = 14 + nextRand() * 34;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(222, 236, 206, 0.22)' : 'rgba(176, 204, 152, 0.16)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(24, 24);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    return lib.registerTexture(MEADOW_TEX_KEY, texture);
  }
}

/**
 * Generates a single merged THREE.LineSegments ink outline object (1 draw call)
 * across all static meshes in a building group using a 28° crease threshold.
 */
export function addArchitecturalOutlines(
  group: THREE.Group,
  theme: ThemePreset = URBANIA_THEME,
): THREE.LineSegments | null {
  group.updateMatrixWorld(true);

  const edgePositions: number[] = [];
  const tempVec = new THREE.Vector3();

  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) {
      return;
    }
    const edges = new THREE.EdgesGeometry(obj.geometry, theme.outlines.creaseAngleDeg);
    const posAttr = edges.getAttribute('position');
    if (posAttr) {
      for (let i = 0; i < posAttr.count; i++) {
        tempVec.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld);
        edgePositions.push(tempVec.x, tempVec.y, tempVec.z);
      }
    }
    edges.dispose();
  });

  if (edgePositions.length === 0) {
    return null;
  }

  const mergedEdgesGeo = new THREE.BufferGeometry();
  mergedEdgesGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));

  const lineMat = new THREE.LineBasicMaterial({
    color: theme.outlines.inkColor,
    opacity: theme.outlines.inkOpacity,
    transparent: true,
    depthWrite: false,
  });

  const outlineSegments = new THREE.LineSegments(mergedEdgesGeo, lineMat);
  outlineSegments.castShadow = false;
  outlineSegments.receiveShadow = false;
  outlineSegments.name = `${group.name || 'building'}-ink-outlines`;
  group.add(outlineSegments);

  return outlineSegments;
}
