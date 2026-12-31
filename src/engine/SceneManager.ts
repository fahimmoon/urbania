import * as THREE from 'three';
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
  readonly hemiLight: THREE.HemisphereLight;
  readonly groundMesh: THREE.Mesh;

  private readonly container: HTMLElement;
  private readonly perfOverlayEl: HTMLElement | null;

  private currentDpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
    this.scene.background = new THREE.Color(theme.atmosphere.horizonFog);
    this.scene.fog = new THREE.Fog(
      theme.atmosphere.horizonFog,
      theme.atmosphere.fogNear,
      theme.atmosphere.fogFar,
    );

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 900);
    this.camera.position.set(68, 58, 68);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = theme.atmosphere.toneMappingExposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    this.hemiLight = new THREE.HemisphereLight(
      theme.atmosphere.hemiSky,
      theme.atmosphere.hemiGround,
      theme.atmosphere.hemiIntensity,
    );
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    // Single shadow-casting directional light for the entire city.
    this.sunLight = new THREE.DirectionalLight(
      theme.atmosphere.sunColor,
      theme.atmosphere.sunIntensity,
    );
    this.sunLight.position.set(95, 130, 75);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 240;
    const d = 75;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.045;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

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
    if (moved > 3.0) {
      this.lastShadowTargetX = targetX;
      this.lastShadowTargetZ = targetZ;
      this.sunLight.target.position.set(targetX, 0, targetZ);
      this.sunLight.position.set(targetX + 95, 130, targetZ + 75);
      this.sunLight.target.updateMatrixWorld();
      this.shadowDirty = true;
    }

    if (hasActiveMotion) {
      this.shadowTimerSec += dt;
      if (this.shadowTimerSec >= 0.2) {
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
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private adaptPixelRatio(elapsedSec: number): void {
    const maxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let target = this.currentDpr;
    if (this.rollingFps < 48) {
      this.lowFpsAccumSec += elapsedSec;
      if (this.lowFpsAccumSec > 2.0 && this.currentDpr > 1.0) {
        target = this.currentDpr > 1.25 ? 1.25 : 1.0;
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
