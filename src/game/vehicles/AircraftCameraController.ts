import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { EventBus } from '../../core/EventBus';
import type { LifecycleModule } from '../../core/types';
import type { PanKeyState } from '../input/KeyboardManager';
import type { VehiclePropManager } from '../props/VehiclePropManager';

export type AircraftCameraPreset = 1 | 2 | 3 | 4 | 5;

export interface AircraftCameraControllerOptions {
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  domElement: HTMLCanvasElement;
  eventBus: EventBus;
  vehiclePropManager: VehiclePropManager;
  onStateChange?: () => void;
}

interface PresetConfig {
  pos: readonly [number, number, number];
  baseYaw: number;
  basePitch: number;
  maxYaw: number; // Infinity for free 360° walk
  minPitch: number;
  maxPitch: number;
  fov: number;
}

const DEFAULT_NEAR = 0.5;
const INTERIOR_NEAR = 0.05;
const DEFAULT_FOV = 45;

// Local ATR-72 space (+Z = nose, +Y = up, +X = port/Captain left, -X = starboard/Co-Pilot right)
const PRESET_CONFIGS: Record<Exclude<AircraftCameraPreset, 1>, PresetConfig> = {
  2: {
    // Pilot Cockpit Seat (Captain)
    pos: [0.32, 1.66, 5.08],
    baseYaw: 0,
    basePitch: -0.1,
    maxYaw: 1.95,
    minPitch: -0.88,
    maxPitch: 0.98,
    fov: 64,
  },
  3: {
    // Co-Pilot Cockpit Seat (First Officer)
    pos: [-0.32, 1.66, 5.08],
    baseYaw: 0,
    basePitch: -0.1,
    maxYaw: 1.95,
    minPitch: -0.88,
    maxPitch: 0.98,
    fov: 64,
  },
  4: {
    // Passenger Cabin Window Seat (Row 5 window next to oval window & prop/wing)
    pos: [0.55, 1.58, 1.0],
    baseYaw: -0.28,
    basePitch: -0.04,
    maxYaw: 2.15,
    minPitch: -0.75,
    maxPitch: 0.75,
    fov: 62,
  },
  5: {
    // Free Cabin Walk (starts center aisle)
    pos: [0.0, 1.8, 0.3],
    baseYaw: 0,
    basePitch: -0.04,
    maxYaw: Infinity,
    minPitch: -1.15,
    maxPitch: 1.15,
    fov: 64,
  },
};

const LOOK_SENSITIVITY_MOUSE = 0.0042;
const LOOK_SENSITIVITY_TOUCH = 0.0052;
const WALK_SPEED = 1.45;
const WALK_SPRINT_SPEED = 2.25;
const WALK_EYE_Y = 1.8;
const WALK_MIN_Z = -3.48;
const WALK_MAX_Z = 4.46;

/**
 * In-game multi-camera view & interior exploration controller for the ATR 72-600.
 * Zero per-frame heap allocations; smoothly lerps between exterior orbit, cockpit seats,
 * passenger window seat, and bounded WASD + mouse-look cabin walk.
 */
export class AircraftCameraController implements LifecycleModule {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly domElement: HTMLCanvasElement;
  private readonly eventBus: EventBus;
  private readonly vehiclePropManager: VehiclePropManager;
  private readonly onStateChange?: () => void;

  private panState: PanKeyState | null = null;
  private targetId: string | null = null;
  private activePreset: AircraftCameraPreset = 1;
  private sessionActive = false;
  private exteriorLerping = false;

  // Free-look yaw/pitch offsets (radians)
  private lookYaw = 0;
  private lookPitch = 0;
  private targetLookYaw = 0;
  private targetLookPitch = 0;

  // Free cabin walk position in aircraft-local coordinates
  private walkLocalX = 0;
  private walkLocalZ = 0.3;

  // Pointer drag state for interior look-around
  private draggingLook = false;
  private dragPointerId: number | null = null;
  private lastDragX = 0;
  private lastDragY = 0;

  // Pre-allocated scratch objects (ZERO per-frame allocations)
  private readonly _v3TargetPos = new THREE.Vector3();
  private readonly _v3LookAt = new THREE.Vector3();
  private readonly _qTarget = new THREE.Quaternion();
  private readonly _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly _mLook = new THREE.Matrix4();
  private readonly _up = new THREE.Vector3(0, 1, 0);

  private unsubToolChanged: (() => void) | null = null;
  private readonly onPointerDownBound = (e: PointerEvent) => this.handlePointerDown(e);
  private readonly onPointerMoveBound = (e: PointerEvent) => this.handlePointerMove(e);
  private readonly onPointerUpBound = (e: PointerEvent) => this.handlePointerUp(e);

  constructor(options: AircraftCameraControllerOptions) {
    this.camera = options.camera;
    this.controls = options.controls;
    this.domElement = options.domElement;
    this.eventBus = options.eventBus;
    this.vehiclePropManager = options.vehiclePropManager;
    this.onStateChange = options.onStateChange;
  }

  init(): void {
    this.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);

    this.unsubToolChanged = this.eventBus.on('tool:changed', ({ toolMode }) => {
      if (
        this.sessionActive &&
        (toolMode === 'road' || toolMode === 'build' || toolMode === 'bulldoze')
      ) {
        this.exitSession();
      }
    });
  }

  setPanState(pan: PanKeyState | null): void {
    this.panState = pan;
  }

  setTargetAircraft(id: string | null): void {
    if (this.targetId === id) return;
    this.targetId = id;
    if (!id && this.sessionActive) {
      this.exitSession();
    }
  }

  getActivePreset(): AircraftCameraPreset {
    return this.activePreset;
  }

  isInteriorMode(): boolean {
    return this.sessionActive && this.activePreset !== 1 && this.targetId !== null;
  }

  isSessionActive(): boolean {
    return this.sessionActive;
  }

  /** True while this controller owns camera transform/input (interior or lerping back to exterior). */
  isCameraOwned(): boolean {
    return this.isInteriorMode() || this.exteriorLerping;
  }

  selectPreset(preset: AircraftCameraPreset, fallbackAircraftId?: string | null): boolean {
    const candidateId =
      fallbackAircraftId && this.isValidATR72(fallbackAircraftId)
        ? fallbackAircraftId
        : this.targetId && this.isValidATR72(this.targetId)
          ? this.targetId
          : (this.vehiclePropManager.getLatestATR72()?.id ?? null);

    if (!candidateId) return false;

    this.targetId = candidateId;
    this.activePreset = preset;
    this.sessionActive = true;
    this.draggingLook = false;
    this.dragPointerId = null;

    if (preset === 1) {
      // Smoothly transition out to 3/4 exterior vantage, then return control to OrbitControls
      this.exteriorLerping = true;
      this.controls.enabled = false;
      this.vehiclePropManager.setInsideCamera(null);
      this.onStateChange?.();
      return true;
    }

    const cfg = PRESET_CONFIGS[preset];
    this.exteriorLerping = false;
    this.controls.enabled = false;
    this.lookYaw = 0;
    this.targetLookYaw = 0;
    this.lookPitch = cfg.basePitch;
    this.targetLookPitch = cfg.basePitch;

    if (preset === 5) {
      this.walkLocalX = cfg.pos[0];
      this.walkLocalZ = cfg.pos[2];
    }

    if (this.camera.near !== INTERIOR_NEAR) {
      this.camera.near = INTERIOR_NEAR;
      this.camera.updateProjectionMatrix();
    }

    this.vehiclePropManager.setInsideCamera(candidateId);
    this.onStateChange?.();
    return true;
  }

  exitSession(): void {
    const wasActive = this.sessionActive || this.exteriorLerping || this.activePreset !== 1;
    this.sessionActive = false;
    this.exteriorLerping = false;
    this.activePreset = 1;
    this.draggingLook = false;
    this.dragPointerId = null;
    this.controls.enabled = true;
    this.vehiclePropManager.setInsideCamera(null);

    let projDirty = false;
    if (this.camera.near !== DEFAULT_NEAR) {
      this.camera.near = DEFAULT_NEAR;
      projDirty = true;
    }
    if (Math.abs(this.camera.fov - DEFAULT_FOV) > 0.01) {
      this.camera.fov = DEFAULT_FOV;
      projDirty = true;
    }
    if (projDirty) {
      this.camera.updateProjectionMatrix();
    }

    if (wasActive) {
      this.onStateChange?.();
    }
  }

  update(dt: number): void {
    if (!this.sessionActive && !this.exteriorLerping) return;

    const vp = this.targetId
      ? this.vehiclePropManager.vehicles.find(
          (v) => v.id === this.targetId && v.type === 'prop_aircraft_atr72_01',
        )
      : undefined;

    if (!vp) {
      this.exitSession();
      return;
    }

    const clampedDt = Math.min(dt, 0.05);
    const cosR = Math.cos(vp.rotationY);
    const sinR = Math.sin(vp.rotationY);

    if (this.activePreset === 1) {
      if (!this.exteriorLerping) return;

      // Exterior 3/4 orbit vantage in aircraft-local coordinates: (11.5, 5.8, 12.5)
      const ox = 11.5;
      const oy = 5.8;
      const oz = 12.5;
      this._v3TargetPos.set(
        vp.position.x + ox * cosR + oz * sinR,
        vp.position.y + oy,
        vp.position.z - ox * sinR + oz * cosR,
      );
      this._v3LookAt.set(vp.position.x, vp.position.y + 1.6, vp.position.z);

      const posAlpha = 1 - Math.exp(-7.0 * clampedDt);
      this.camera.position.lerp(this._v3TargetPos, posAlpha);
      this.controls.target.lerp(this._v3LookAt, posAlpha);

      this._mLook.lookAt(this.camera.position, this._v3LookAt, this._up);
      this._qTarget.setFromRotationMatrix(this._mLook);
      this.camera.quaternion.slerp(this._qTarget, 1 - Math.exp(-8.5 * clampedDt));

      const prevFov = this.camera.fov;
      this.camera.fov += (DEFAULT_FOV - this.camera.fov) * (1 - Math.exp(-7.5 * clampedDt));
      if (Math.abs(this.camera.fov - prevFov) > 0.01) {
        this.camera.updateProjectionMatrix();
      }

      if (
        this.camera.position.distanceTo(this._v3TargetPos) < 0.08 &&
        this.controls.target.distanceTo(this._v3LookAt) < 0.08
      ) {
        this.camera.position.copy(this._v3TargetPos);
        this.controls.target.copy(this._v3LookAt);
        this.camera.near = DEFAULT_NEAR;
        this.camera.fov = DEFAULT_FOV;
        this.camera.updateProjectionMatrix();
        this.exteriorLerping = false;
        this.controls.enabled = true;
        this.controls.update();
      }
      return;
    }

    // Interior presets (2, 3, 4, 5)
    const cfg = PRESET_CONFIGS[this.activePreset];
    this.vehiclePropManager.setInsideCamera(vp.id);

    // Smoothly interpolate look yaw/pitch
    const lookAlpha = 1 - Math.exp(-12.0 * clampedDt);
    this.lookYaw += (this.targetLookYaw - this.lookYaw) * lookAlpha;
    this.lookPitch += (this.targetLookPitch - this.lookPitch) * lookAlpha;

    let lx = cfg.pos[0];
    let ly = cfg.pos[1];
    let lz = cfg.pos[2];

    if (this.activePreset === 5) {
      // Bounded slow WASD / Arrow walking in aircraft-local horizontal space
      if (this.panState) {
        const fwd = (this.panState.forward ? 1 : 0) - (this.panState.backward ? 1 : 0);
        const strafe = (this.panState.right ? 1 : 0) - (this.panState.left ? 1 : 0);
        if (fwd !== 0 || strafe !== 0) {
          const speed = (this.panState.sprint ? WALK_SPRINT_SPEED : WALK_SPEED) * clampedDt;
          // Local yaw=0 faces aircraft nose (+Z). Camera forward in local XZ is (sin(yaw), cos(yaw))
          // and camera right is (-cos(yaw), sin(yaw)).
          const localYaw = cfg.baseYaw + this.lookYaw;
          const fx = Math.sin(localYaw);
          const fz = Math.cos(localYaw);
          const rx = -fz;
          const rz = fx;
          let mx = fx * fwd + rx * strafe;
          let mz = fz * fwd + rz * strafe;
          const len = Math.hypot(mx, mz) || 1;
          mx = (mx / len) * speed;
          mz = (mz / len) * speed;

          const nextZ = THREE.MathUtils.clamp(this.walkLocalZ + mz, WALK_MIN_Z, WALK_MAX_Z);
          const nextX = this.clampWalkX(this.walkLocalX + mx, nextZ);
          this.walkLocalX = nextX;
          this.walkLocalZ = nextZ;
        }
      }
      lx = this.walkLocalX;
      ly = WALK_EYE_Y;
      lz = this.walkLocalZ;
    }

    // Transform aircraft-local camera position into world space
    this._v3TargetPos.set(
      vp.position.x + lx * cosR + lz * sinR,
      vp.position.y + ly,
      vp.position.z - lx * sinR + lz * cosR,
    );

    const posAlpha = 1 - Math.exp(-8.0 * clampedDt);
    this.camera.position.lerp(this._v3TargetPos, posAlpha);

    // Three.js camera looks down -Z while aircraft nose faces +Z -> add Math.PI
    this._euler.set(this.lookPitch, Math.PI + vp.rotationY + cfg.baseYaw + this.lookYaw, 0, 'YXZ');
    this._qTarget.setFromEuler(this._euler);
    this.camera.quaternion.slerp(this._qTarget, 1 - Math.exp(-10.0 * clampedDt));

    const prevFov = this.camera.fov;
    let projDirty = false;
    if (this.camera.near !== INTERIOR_NEAR) {
      this.camera.near = INTERIOR_NEAR;
      projDirty = true;
    }
    this.camera.fov += (cfg.fov - this.camera.fov) * (1 - Math.exp(-7.5 * clampedDt));
    if (Math.abs(this.camera.fov - prevFov) > 0.01) {
      projDirty = true;
    }
    if (projDirty) {
      this.camera.updateProjectionMatrix();
    }
  }

  dispose(): void {
    this.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    this.unsubToolChanged?.();
    this.unsubToolChanged = null;
    this.exitSession();
  }

  private isValidATR72(id: string): boolean {
    return this.vehiclePropManager.vehicles.some(
      (v) => v.id === id && v.type === 'prop_aircraft_atr72_01',
    );
  }

  private clampWalkX(x: number, z: number): number {
    if (z > 3.55) {
      // Forward galley vestibule
      return THREE.MathUtils.clamp(x, -0.26, 0.2);
    }
    if (z < -3.02) {
      // Rear lavatory doorway corridor
      return THREE.MathUtils.clamp(x, -0.2, 0.01);
    }
    // Main 2-2 passenger aisle
    return THREE.MathUtils.clamp(x, -0.13, 0.13);
  }

  private handlePointerDown(event: PointerEvent): void {
    if (!this.isInteriorMode()) return;
    if (event.target !== this.domElement) return;
    if (event.pointerType !== 'touch' && event.button !== 0) return;
    if (this.draggingLook) return;

    this.draggingLook = true;
    this.dragPointerId = event.pointerId;
    this.lastDragX = event.clientX;
    this.lastDragY = event.clientY;
  }

  private handlePointerMove(event: PointerEvent): void {
    if (!this.draggingLook || event.pointerId !== this.dragPointerId) return;
    if (!this.isInteriorMode() || this.activePreset === 1) {
      this.draggingLook = false;
      this.dragPointerId = null;
      return;
    }

    const dx = event.clientX - this.lastDragX;
    const dy = event.clientY - this.lastDragY;
    this.lastDragX = event.clientX;
    this.lastDragY = event.clientY;

    const sens = event.pointerType === 'touch' ? LOOK_SENSITIVITY_TOUCH : LOOK_SENSITIVITY_MOUSE;
    const cfg = PRESET_CONFIGS[this.activePreset];

    this.targetLookYaw -= dx * sens;
    if (Number.isFinite(cfg.maxYaw)) {
      this.targetLookYaw = THREE.MathUtils.clamp(this.targetLookYaw, -cfg.maxYaw, cfg.maxYaw);
    }
    this.targetLookPitch = THREE.MathUtils.clamp(
      this.targetLookPitch - dy * sens,
      cfg.minPitch,
      cfg.maxPitch,
    );
  }

  private handlePointerUp(event: PointerEvent): void {
    if (event.pointerId === this.dragPointerId) {
      this.draggingLook = false;
      this.dragPointerId = null;
    }
  }
}
