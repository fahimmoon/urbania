import * as THREE from 'three';

const GRID_PLANE_SIZE = 140;
const GRID_Y = 0.022;

/**
 * Single-draw-call GPU radial-fading build grid (2.0m minor / 8.0m major)
 * that follows the ground cursor on 8.0m world multiples with zero shader swimming.
 */
export class BuildGridOverlay {
  private readonly mesh: THREE.Mesh;
  private readonly material: THREE.ShaderMaterial;
  private readonly uCursorXZ = new THREE.Vector2(0, 0);

  constructor(parentScene: THREE.Scene) {
    const geo = new THREE.PlaneGeometry(GRID_PLANE_SIZE, GRID_PLANE_SIZE);
    geo.rotateX(-Math.PI / 2);

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uCursorXZ: { value: this.uCursorXZ },
      },
      vertexShader: /* glsl */ `
        varying vec2 vWorldXZ;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldXZ = worldPos.xz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec2 uCursorXZ;
        varying vec2 vWorldXZ;

        void main() {
          vec2 minorCoord = vWorldXZ / 2.0;
          vec2 minorGrid = abs(fract(minorCoord - 0.5) - 0.5) / max(fwidth(minorCoord), vec2(0.0001));
          float minorLine = 1.0 - min(min(minorGrid.x, minorGrid.y), 1.0);

          vec2 majorCoord = vWorldXZ / 8.0;
          vec2 majorGrid = abs(fract(majorCoord - 0.5) - 0.5) / max(fwidth(majorCoord), vec2(0.0001));
          float majorLine = 1.0 - min(min(majorGrid.x, majorGrid.y), 1.0);

          float dist = distance(vWorldXZ, uCursorXZ);
          float radialFade = smoothstep(44.0, 14.0, dist);

          vec3 minorCol = vec3(0.9686, 0.9529, 0.9176);
          vec3 majorCol = vec3(1.0, 1.0, 1.0);
          float alpha = max(minorLine * 0.16, majorLine * 0.40) * radialFade;
          if (alpha <= 0.002) discard;

          vec3 col = mix(minorCol, majorCol, clamp(majorLine, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.position.set(0, GRID_Y, 0);
    this.mesh.renderOrder = 2;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.name = 'build-grid-overlay';

    parentScene.add(this.mesh);
  }

  setVisible(visible: boolean): void {
    this.mesh.visible = visible;
  }

  updateCursor(worldX: number, worldZ: number): void {
    this.uCursorXZ.set(worldX, worldZ);
    const snapX = Math.round(worldX / 8) * 8;
    const snapZ = Math.round(worldZ / 8) * 8;
    this.mesh.position.set(snapX, GRID_Y, snapZ);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.mesh.removeFromParent();
  }
}
