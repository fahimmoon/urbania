import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TextureLibrary } from '../assets/TextureLibrary';
import type { LifecycleModule } from '../core/types';
import { StylizedMaterialFactory } from '../theme/StylizedMaterialFactory';
import { URBANIA_THEME, type ThemePreset } from '../theme/UrbaniaTheme';
import { updateUrbaniaWaterTexture } from '../theme/UrbaniaTextures';

export interface SceneManagerOptions {
  container: HTMLElement;
  perfOverlayEl: HTMLElement | null;
}

/**
 * Owns the WebGL2 renderer, ACES filmic tone mapping, single PCFShadowMap
 * directional light, hemisphere fill, atmospheric fog, buildable ground plane,
 * adaptive DPR, and F3 renderer.info profiler pill.
 */
export class SceneManager implements LifecycleModule {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly sunLight: THREE.DirectionalLight;
  readonly rimLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly groundMesh: THREE.Mesh;

  private readonly envRenderTarget: THREE.WebGLRenderTarget;

  private readonly container: HTMLElement;
  private readonly perfOverlayEl: HTMLElement | null;

  private currentDpr = Math.min(window.devicePixelRatio || 1, 1.25);
  private perfVisible = false;
  private loggedInitialPerf = false;
  private frameCount = 0;
  private fpsAccumSec = 0;
  private rollingFps = 60;
  private lowFpsAccumSec = 0;
  private hudAccumSec = 0;
  private lastOverlayText = '';
  private shadowDirty = true;
  private shadowTimerSec = 0;
  private lastShadowTargetX = 0;
  private lastShadowTargetZ = 0;

  private readonly onResizeBound = () => this.handleResize();
  private readonly onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);

  constructor(options: SceneManagerOptions, theme: ThemePreset = URBANIA_THEME) {
    this.container = options.container;
    this.perfOverlayEl = options.perfOverlayEl;

    const materialFactory = new StylizedMaterialFactory(theme);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#dcebf5');
    this.scene.fog = new THREE.Fog('#dcebf5', 220, 620);

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 1150);
    this.camera.position.set(64, 48, 64);
    this.camera.lookAt(0, 4, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    // Pre-filtered IBL environment via PMREMGenerator + RoomEnvironment (zero extra draw calls)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    pmrem.dispose();
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.25;

    this.hemiLight = new THREE.HemisphereLight(
      0xb8dcff,
      0x7f9968,
      0.5,
    );
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    // Single shadow-casting directional light for the entire city.
    this.sunLight = new THREE.DirectionalLight(
      0xfff2d6,
      1.75,
    );
    this.sunLight.position.set(95, 130, 75);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 240;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.sunLight.shadow.normalBias = 0.036;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle unshadowed cool-sky rim/back fill light for 3-point silhouette separation
    this.rimLight = new THREE.DirectionalLight(0xcbe2ff, 0.2);
    this.rimLight.position.set(-85, 65, -90);
    this.rimLight.castShadow = false;
    this.scene.add(this.rimLight);

    // Seamless painterly meadow buildable ground plane (y = 0).
    const groundGeo = new THREE.PlaneGeometry(512, 512);
    groundGeo.rotateX(-Math.PI / 2);
    const meadowTexture = TextureLibrary.getInstance().getSeamlessMeadowTexture();
    const groundMat = materialFactory.createMaterial({
      color: 0xffffff,
      map: meadowTexture,
      kind: 'matte_grass',
      roughness: 0.92,
      metalness: 0.0,
    });
    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.receiveShadow = true;
    this.groundMesh.name = 'buildable-ground';
    this.scene.add(this.groundMesh);
  }

  init(): void {
    this.container.appendChild(this.renderer.domElement);
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    this.handleResize();
  }

  markShadowsDirty(): void {
    this.shadowDirty = true;
  }

  updateShadowTracking(targetX: number, targetZ: number, dt: number, hasActiveMotion = false): void {
    const moved = Math.hypot(targetX - this.lastShadowTargetX, targetZ - this.lastShadowTargetZ);
    if (moved > 4.5) {
      this.lastShadowTargetX = targetX;
      this.lastShadowTargetZ = targetZ;
      this.sunLight.target.position.set(targetX, 0, targetZ);
      this.sunLight.position.set(targetX + 95, 130, targetZ + 75);
      this.sunLight.target.updateMatrixWorld();
      this.shadowDirty = true;
    }

    if (hasActiveMotion) {
      this.shadowTimerSec += dt;
      if (this.shadowTimerSec >= 1.0) {
        this.shadowTimerSec = 0;
        this.shadowDirty = true;
      }
    }

    if (this.shadowDirty) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowDirty = false;
    }
  }

  update(dt: number): void {
    updateUrbaniaWaterTexture(dt);
    this.frameCount++;
    this.fpsAccumSec += dt;
    this.hudAccumSec += dt;

    if (this.fpsAccumSec >= 1.0) {
      this.rollingFps = Math.round(this.frameCount / this.fpsAccumSec);
      const elapsed = this.fpsAccumSec;
      this.frameCount = 0;
      this.fpsAccumSec = 0;
      this.adaptPixelRatio(elapsed);
    }

    if (this.perfVisible && this.hudAccumSec >= 0.25) {
      this.hudAccumSec = 0;
      this.updatePerfOverlay();
    }

    this.renderer.render(this.scene, this.camera);
    if (!this.loggedInitialPerf && this.frameCount >= 2) {
      this.loggedInitialPerf = true;
      const info = this.renderer.info.render;
      console.info(`[Urbania Perf] Initial load -> calls: ${info.calls}, triangles: ${info.triangles}`);
    }
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    this.groundMesh.geometry.dispose();
    if (this.groundMesh.material instanceof THREE.Material) {
      this.groundMesh.material.dispose();
    }
    this.envRenderTarget.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private adaptPixelRatio(elapsedSec: number): void {
    const maxDpr = Math.min(window.devicePixelRatio || 1, 1.25);
    let target = this.currentDpr;
    if (this.rollingFps < 50) {
      this.lowFpsAccumSec += elapsedSec;
      if (this.lowFpsAccumSec > 1.0 && this.currentDpr > 0.85) {
        target = this.currentDpr > 1.05 ? 1.0 : 0.85;
        this.lowFpsAccumSec = 0;
      }
    } else {
      this.lowFpsAccumSec = 0;
      if (this.rollingFps >= 57 && this.currentDpr < maxDpr) {
        target = maxDpr;
      }
    }
    if (target !== this.currentDpr) {
      this.currentDpr = target;
      this.renderer.setPixelRatio(this.currentDpr);
    }
  }

  private updatePerfOverlay(): void {
    if (!this.perfOverlayEl) {
      return;
    }
    const info = this.renderer.info;
    const text =
      `FPS: ${this.rollingFps} | DPR: ${this.currentDpr.toFixed(2)}\n` +
      `Calls: ${info.render.calls} | Tris: ${info.render.triangles}\n` +
      `Geo: ${info.memory.geometries} | Tex: ${info.memory.textures}`;
    if (text !== this.lastOverlayText) {
      this.lastOverlayText = text;
      this.perfOverlayEl.textContent = text;
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'F3') {
      event.preventDefault();
      this.perfVisible = !this.perfVisible;
      if (this.perfOverlayEl) {
        this.perfOverlayEl.classList.toggle('visible', this.perfVisible);
        if (this.perfVisible) {
          this.updatePerfOverlay();
        }
      }
    }
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
