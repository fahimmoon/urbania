import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { BuildingPlacementSystem } from '../buildings/BuildingPlacementSystem';
import type { EventBus } from '../core/EventBus';
import { ScratchMath } from '../core/ScratchMath';
import type { LifecycleModule, RoadDrawMode, RoadType, ToolMode, Vec2 } from '../core/types';
import type { SolidColliderRegistry } from '../game/collision/SolidColliderRegistry';
import type { PanKeyState } from '../game/input/KeyboardManager';
import type { RoadCheckpointManager } from '../game/props/RoadCheckpointManager';
import type { SecurityWallManager } from '../game/props/SecurityWallProp';
import type { VehiclePropManager } from '../game/props/VehiclePropManager';
import type { WatchtowerManager } from '../game/props/WatchtowerManager';
import { BuildGridOverlay } from '../game/ui/BuildGridOverlay';
import type { RoadChunkRenderer } from '../roads/RoadChunkRenderer';
import {
  NODE_SNAP_RADIUS_M,
  ROAD_2LANE_TOTAL_WIDTH,
  evalQuadBezier,
  evalQuadBezierTangent,
  getRoadSpec,
  sampleSegmentCenterline,
  type RoadGraph,
} from '../roads/RoadGraph';

export interface CameraInputOptions {
  camera: THREE.PerspectiveCamera;
  domElement: HTMLCanvasElement;
  eventBus: EventBus;
  scene: THREE.Scene;
  roadGraph: RoadGraph;
  roadChunks: RoadChunkRenderer;
  buildingPlacement: BuildingPlacementSystem;
  solidRegistry?: SolidColliderRegistry;
  checkpointManager?: RoadCheckpointManager;
  isCheckpointSelected?: () => boolean;
  watchtowerManager?: WatchtowerManager;
  isWatchtowerSelected?: () => boolean;
  securityWallManager?: SecurityWallManager;
  isWallSelected?: () => boolean;
  vehiclePropManager?: VehiclePropManager;
  getSelectedVehiclePropType?: () => import('../core/types').VehiclePropType | null;
  selectedRoadType?: () => RoadType;
}

const CLICK_DRAG_THRESHOLD_PX = 5;
const TOUCH_CLICK_DRAG_THRESHOLD_PX = 14;
const GHOST_MAX_VERTS = 128 * 6;
const GHOST_CHEVRON_MAX_VERTS = 64 * 6;
const GHOST_Y = 0.145;
const ROAD_COST_PER_METER = 12;
const ONEWAY_ROAD_COST_PER_METER = 35;
const INTERNAL_ROAD_COST_PER_METER = 25;

/**
 * Handles damped orbit/pan/zoom camera navigation, Hand vs Road vs Bulldoze tool modes,
 * < 5px click-vs-drag guarding, mathematical ground-plane raycasting, and
 * zero-allocation translucent ghost road previews.
 */
export class CameraInputController implements LifecycleModule {
  readonly controls: OrbitControls;

  private readonly camera: THREE.PerspectiveCamera;
  private readonly domElement: HTMLCanvasElement;
  private readonly eventBus: EventBus;
  private readonly roadGraph: RoadGraph;
  private readonly roadChunks: RoadChunkRenderer;
  private readonly buildingPlacement: BuildingPlacementSystem;
  private readonly solidRegistry: SolidColliderRegistry | null;
  private readonly checkpointManager: RoadCheckpointManager | null;
  private readonly isCheckpointSelected: () => boolean;
  private readonly watchtowerManager: WatchtowerManager | null;
  private readonly isWatchtowerSelected: () => boolean;
  private readonly securityWallManager: SecurityWallManager | null;
  private readonly isWallSelected: () => boolean;
  private readonly vehiclePropManager: VehiclePropManager | null;
  private readonly getSelectedVehiclePropType: () => import('../core/types').VehiclePropType | null;
  private readonly getSelectedRoadType: () => RoadType;

  private toolMode: ToolMode = 'hand';
  private drawMode: RoadDrawMode = 'straight';
  private angleSnap = false;
  private oneWayPreviewFlip = false;

  private pointerDownX = 0;
  private pointerDownY = 0;
  private isPointerDownOnCanvas = false;
  private readonly activeTouchIds = new Set<number>();
  private hasPendingPointerMove = false;
  private pendingPointerClientX = 0;
  private pendingPointerClientY = 0;
  private pendingPointerShift = false;

  private draftStart: Vec2 | null = null;
  private draftControl: Vec2 | null = null;

  // Pre-allocated ghost preview mesh & vertex buffer (zero per-frame allocations).
  private readonly ghostMesh: THREE.Mesh;
  private readonly ghostMat: THREE.MeshBasicMaterial;
  private readonly ghostPosAttr: THREE.BufferAttribute;
  private readonly ghostChevronMesh: THREE.Mesh;
  private readonly ghostChevronMat: THREE.MeshBasicMaterial;
  private readonly ghostChevronAttr: THREE.BufferAttribute;
  private readonly guideLinesMesh: THREE.LineSegments;
  private readonly guideLinesAttr: THREE.BufferAttribute;
  private readonly buildGrid: BuildGridOverlay;
  private readonly snapRingMesh: THREE.Mesh;
  private readonly ghostLabelEl: HTMLDivElement;
  private lastGhostLabelText = '';

  private readonly onPointerDownBound = (e: PointerEvent) => this.handlePointerDown(e);
  private readonly onPointerMoveBound = (e: PointerEvent) => this.handlePointerMove(e);
  private readonly onPointerUpBound = (e: PointerEvent) => this.handlePointerUp(e);
  private readonly onPointerCancelBound = (e: PointerEvent) => {
    this.activeTouchIds.delete(e.pointerId);
    this.isPointerDownOnCanvas = false;
  };
  private readonly onContextMenuBound = (e: MouseEvent) => this.handleContextMenu(e);
  private keyQDown = false;
  private keyEDown = false;
  private panState: PanKeyState | null = null;
  private centeringCamera = false;
  private externalCameraActiveCheck: (() => boolean) | null = null;

  private unsubToolChanged: (() => void) | null = null;
  private unsubDrawOpts: (() => void) | null = null;

  constructor(options: CameraInputOptions) {
    this.camera = options.camera;
    this.domElement = options.domElement;
    this.eventBus = options.eventBus;
    this.roadGraph = options.roadGraph;
    this.roadChunks = options.roadChunks;
    this.buildingPlacement = options.buildingPlacement;
    this.solidRegistry = options.solidRegistry ?? null;
    this.checkpointManager = options.checkpointManager ?? null;
    this.isCheckpointSelected = options.isCheckpointSelected ?? (() => false);
    this.watchtowerManager = options.watchtowerManager ?? null;
    this.isWatchtowerSelected = options.isWatchtowerSelected ?? (() => false);
    this.securityWallManager = options.securityWallManager ?? null;
    this.isWallSelected = options.isWallSelected ?? (() => false);
    this.vehiclePropManager = options.vehiclePropManager ?? null;
    this.getSelectedVehiclePropType = options.getSelectedVehiclePropType ?? (() => null);
    this.getSelectedRoadType = options.selectedRoadType ?? (() => 'road_2lane');

    this.controls = new OrbitControls(this.camera, this.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minDistance = 14;
    this.controls.maxDistance = 260;
    this.controls.target.set(0, 0, 0);

    const ghostGeo = new THREE.BufferGeometry();
    const posArray = new Float32Array(GHOST_MAX_VERTS * 3);
    this.ghostPosAttr = new THREE.BufferAttribute(posArray, 3);
    this.ghostPosAttr.setUsage(THREE.DynamicDrawUsage);
    ghostGeo.setAttribute('position', this.ghostPosAttr);
    ghostGeo.setDrawRange(0, 0);

    this.ghostMat = new THREE.MeshBasicMaterial({
      color: 0xc85a32,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ghostMesh = new THREE.Mesh(ghostGeo, this.ghostMat);
    this.ghostMesh.visible = false;
    this.ghostMesh.frustumCulled = false;
    this.ghostMesh.name = 'road-ghost-preview';

    const chevronGeo = new THREE.BufferGeometry();
    const chevronArray = new Float32Array(GHOST_CHEVRON_MAX_VERTS * 3);
    this.ghostChevronAttr = new THREE.BufferAttribute(chevronArray, 3);
    this.ghostChevronAttr.setUsage(THREE.DynamicDrawUsage);
    chevronGeo.setAttribute('position', this.ghostChevronAttr);
    chevronGeo.setDrawRange(0, 0);

    this.ghostChevronMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ghostChevronMesh = new THREE.Mesh(chevronGeo, this.ghostChevronMat);
    this.ghostChevronMesh.visible = false;
    this.ghostChevronMesh.frustumCulled = false;
    this.ghostChevronMesh.name = 'road-ghost-chevrons';

    const guideGeo = new THREE.BufferGeometry();
    this.guideLinesAttr = new THREE.BufferAttribute(new Float32Array(4 * 3), 3);
    this.guideLinesAttr.setUsage(THREE.DynamicDrawUsage);
    guideGeo.setAttribute('position', this.guideLinesAttr);
    const guideMat = new THREE.LineBasicMaterial({
      color: 0xe8f6ff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.guideLinesMesh = new THREE.LineSegments(guideGeo, guideMat);
    this.guideLinesMesh.visible = false;
    this.guideLinesMesh.frustumCulled = false;
    this.guideLinesMesh.name = 'build-guide-lines';

    this.buildGrid = new BuildGridOverlay(options.scene);

    const ringGeo = new THREE.RingGeometry(1.1, 1.6, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf7f3ea,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.snapRingMesh = new THREE.Mesh(ringGeo, ringMat);
    this.snapRingMesh.visible = false;
    this.snapRingMesh.position.y = GHOST_Y + 0.01;
    this.snapRingMesh.name = 'road-snap-ring';

    this.ghostLabelEl = document.createElement('div');
    this.ghostLabelEl.style.cssText =
      'position:fixed;z-index:25;pointer-events:none;display:none;padding:4px 9px;' +
      'border-radius:8px;background:#2c2824;color:#f7f3ea;border:1.5px solid #f7f3ea;' +
      'box-shadow:0 2px 0 rgba(0,0,0,0.28);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;' +
      'transform:translate(14px,-28px);white-space:nowrap;';
    document.body.appendChild(this.ghostLabelEl);

    options.scene.add(this.ghostMesh, this.ghostChevronMesh, this.guideLinesMesh, this.snapRingMesh);
  }

  init(): void {
    this.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.domElement.addEventListener('pointermove', this.onPointerMoveBound);
    this.domElement.addEventListener('pointerup', this.onPointerUpBound);
    this.domElement.addEventListener('pointercancel', this.onPointerCancelBound);
    this.domElement.addEventListener('contextmenu', this.onContextMenuBound);

    this.unsubToolChanged = this.eventBus.on('tool:changed', ({ toolMode }) => {
      this.toolMode = toolMode;
      this.buildGrid.setVisible(toolMode === 'build' || toolMode === 'road');
      this.clearDraft();
    });
    this.unsubDrawOpts = this.eventBus.on('road:drawOptionsChanged', ({ drawMode, angleSnap }) => {
      this.drawMode = drawMode;
      this.angleSnap = angleSnap;
      this.clearDraft();
    });
  }

  setPanState(pan: PanKeyState | null): void {
    this.panState = pan;
  }

  setExternalCameraActiveCheck(fn: (() => boolean) | null): void {
    this.externalCameraActiveCheck = fn;
  }

  setOrbitKey(dir: -1 | 1, down: boolean): void {
    if (dir === 1) this.keyQDown = down;
    else this.keyEDown = down;
  }

  isBuildMode(): boolean {
    return this.toolMode === 'build';
  }

  centerCameraOnOrigin(): void {
    this.centeringCamera = true;
  }

  rotateActivePreview(deltaRad: number): void {
    if (this.toolMode !== 'build') return;
    if (this.isCheckpointSelected() && this.checkpointManager) {
      this.checkpointManager.toggleFlip();
    } else if (this.isWatchtowerSelected() && this.watchtowerManager) {
      this.watchtowerManager.rotatePreview(deltaRad);
    } else if (this.getSelectedVehiclePropType() && this.vehiclePropManager) {
      this.vehiclePropManager.rotatePreview(deltaRad);
    } else {
      this.buildingPlacement.rotatePreview(deltaRad);
    }
  }

  flipActivePreview(): void {
    if (this.toolMode === 'road' && this.getSelectedRoadType() === 'road_one_way_01') {
      this.oneWayPreviewFlip = !this.oneWayPreviewFlip;
    } else if (this.toolMode === 'build') {
      if (this.isCheckpointSelected() && this.checkpointManager) {
        this.checkpointManager.toggleFlip();
      } else if (this.getSelectedVehiclePropType() && this.vehiclePropManager) {
        this.vehiclePropManager.flipPreview180();
      } else {
        this.rotateActivePreview(Math.PI);
      }
    }
  }

  cancelOrHand(): void {
    if (this.draftStart !== null || this.securityWallManager?.hasDraftStart()) {
      this.clearDraft();
    } else {
      this.setToolMode('hand');
    }
  }

  update(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    if (this.externalCameraActiveCheck?.()) {
      this.hasPendingPointerMove = false;
      return;
    }
    if (this.centeringCamera) {
      const alpha = 1 - Math.exp(-8 * clampedDt);
      this.controls.target.x += (0 - this.controls.target.x) * alpha;
      this.controls.target.y += (0 - this.controls.target.y) * alpha;
      this.controls.target.z += (0 - this.controls.target.z) * alpha;
      this.camera.position.x += (68 - this.camera.position.x) * alpha;
      this.camera.position.y += (58 - this.camera.position.y) * alpha;
      this.camera.position.z += (68 - this.camera.position.z) * alpha;
      if (
        Math.hypot(this.controls.target.x, this.controls.target.z) < 0.15 &&
        Math.hypot(this.camera.position.x - 68, this.camera.position.z - 68) < 0.25
      ) {
        this.centeringCamera = false;
      }
    }

    if (this.panState) {
      const fwd = (this.panState.forward ? 1 : 0) - (this.panState.backward ? 1 : 0);
      const strafe = (this.panState.right ? 1 : 0) - (this.panState.left ? 1 : 0);
      if (fwd !== 0 || strafe !== 0) {
        this.centeringCamera = false;
        const speed = (this.panState.sprint ? 75 : 42) * clampedDt;
        const fx = this.controls.target.x - this.camera.position.x;
        const fz = this.controls.target.z - this.camera.position.z;
        const fLen = Math.hypot(fx, fz) || 1;
        const ux = fx / fLen;
        const uz = fz / fLen;
        const rx = -uz;
        const rz = ux;
        const moveX = (ux * fwd + rx * strafe) * speed;
        const moveZ = (uz * fwd + rz * strafe) * speed;
        this.controls.target.x += moveX;
        this.controls.target.z += moveZ;
        this.camera.position.x += moveX;
        this.camera.position.z += moveZ;
      }
    }

    if (this.toolMode !== 'build' && (this.keyQDown || this.keyEDown)) {
      const dir = (this.keyQDown ? 1 : 0) - (this.keyEDown ? 1 : 0);
      if (dir !== 0) {
        const yawStep = dir * 1.65 * clampedDt;
        const dx = this.camera.position.x - this.controls.target.x;
        const dz = this.camera.position.z - this.controls.target.z;
        const cos = Math.cos(yawStep);
        const sin = Math.sin(yawStep);
        this.camera.position.x = this.controls.target.x + dx * cos - dz * sin;
        this.camera.position.z = this.controls.target.z + dx * sin + dz * cos;
      }
    }
    this.controls.update();
    this.solidRegistry?.resolveCameraPosition(this.camera.position, this.controls.target);

    if (this.hasPendingPointerMove) {
      this.hasPendingPointerMove = false;
      this.processPointerMove(
        this.pendingPointerClientX,
        this.pendingPointerClientY,
        this.pendingPointerShift,
      );
    }
  }

  dispose(): void {
    this.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.domElement.removeEventListener('pointermove', this.onPointerMoveBound);
    this.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    this.domElement.removeEventListener('pointercancel', this.onPointerCancelBound);
    this.domElement.removeEventListener('contextmenu', this.onContextMenuBound);

    this.unsubToolChanged?.();
    this.unsubDrawOpts?.();
    this.unsubToolChanged = null;
    this.unsubDrawOpts = null;

    this.ghostMesh.geometry.dispose();
    this.ghostMat.dispose();
    this.ghostChevronMesh.geometry.dispose();
    this.ghostChevronMat.dispose();
    this.guideLinesMesh.geometry.dispose();
    (this.guideLinesMesh.material as THREE.Material).dispose();
    this.guideLinesMesh.removeFromParent();
    this.buildGrid.dispose();
    this.snapRingMesh.geometry.dispose();
    (this.snapRingMesh.material as THREE.Material).dispose();
    this.ghostMesh.removeFromParent();
    this.ghostChevronMesh.removeFromParent();
    this.snapRingMesh.removeFromParent();
    this.ghostLabelEl.remove();
    this.controls.dispose();
  }

  /**
   * Intersects pointer NDC coordinates against the mathematical y=0 ground plane
   * without traversing Three.js meshes or allocating vectors.
   */
  raycastGroundPlane(clientX: number, clientY: number, outPoint: THREE.Vector3): boolean {
    const rect = this.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return false;
    }

    ScratchMath.v2a.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );

    ScratchMath.rayA.origin.setFromMatrixPosition(this.camera.matrixWorld);
    ScratchMath.v3a
      .set(ScratchMath.v2a.x, ScratchMath.v2a.y, 0.5)
      .unproject(this.camera)
      .sub(ScratchMath.rayA.origin)
      .normalize();
    ScratchMath.rayA.direction.copy(ScratchMath.v3a);

    return ScratchMath.rayA.intersectPlane(ScratchMath.groundPlane, outPoint) !== null;
  }

  private clearDraft(): void {
    this.draftStart = null;
    this.draftControl = null;
    this.oneWayPreviewFlip = false;
    this.ghostMesh.visible = false;
    this.ghostChevronMesh.visible = false;
    this.guideLinesMesh.visible = false;
    this.snapRingMesh.visible = false;
    this.ghostLabelEl.style.display = 'none';
    this.buildingPlacement.hidePreview();
    this.checkpointManager?.hidePreview();
    this.watchtowerManager?.hidePreview();
    this.vehiclePropManager?.hidePreview();
    this.securityWallManager?.clearDraft();
  }

  private handleContextMenu(event: MouseEvent): void {
    if (this.externalCameraActiveCheck?.()) return;
    if (this.toolMode !== 'hand') {
      event.preventDefault();
      this.setToolMode('hand');
    }
  }

  private setToolMode(mode: ToolMode): void {
    if (this.toolMode !== mode) {
      this.toolMode = mode;
      this.clearDraft();
      this.eventBus.emit('tool:changed', { toolMode: mode });
    }
  }

  private handlePointerDown(event: PointerEvent): void {
    if (this.externalCameraActiveCheck?.()) {
      this.isPointerDownOnCanvas = false;
      return;
    }
    if (event.pointerType === 'touch') {
      this.activeTouchIds.add(event.pointerId);
      if (this.activeTouchIds.size > 1) {
        this.isPointerDownOnCanvas = false;
        return;
      }
    }
    if (event.target !== this.domElement || (event.pointerType !== 'touch' && event.button !== 0)) {
      this.isPointerDownOnCanvas = false;
      return;
    }
    this.isPointerDownOnCanvas = true;
    this.pointerDownX = event.clientX;
    this.pointerDownY = event.clientY;
    if (event.pointerType === 'touch' && (this.toolMode === 'build' || this.toolMode === 'road')) {
      this.processPointerMove(event.clientX, event.clientY, false);
    }
  }

  private handlePointerMove(event: PointerEvent): void {
    if (this.externalCameraActiveCheck?.()) return;
    // Default 'hand' mode performs ZERO raycasts on pointermove.
    if (this.toolMode !== 'road' && this.toolMode !== 'bulldoze' && this.toolMode !== 'build') {
      return;
    }
    this.pendingPointerClientX = event.clientX;
    this.pendingPointerClientY = event.clientY;
    this.pendingPointerShift = event.shiftKey;
    this.hasPendingPointerMove = true;
  }

  private processPointerMove(clientX: number, clientY: number, shiftKey: boolean): void {
    if (!this.raycastGroundPlane(clientX, clientY, ScratchMath.v3b)) {
      this.ghostMesh.visible = false;
      this.ghostChevronMesh.visible = false;
      this.guideLinesMesh.visible = false;
      this.snapRingMesh.visible = false;
      this.buildingPlacement.hidePreview();
      this.checkpointManager?.hidePreview();
      this.watchtowerManager?.hidePreview();
      this.vehiclePropManager?.hidePreview();
      return;
    }

    const rawPos: Vec2 = { x: ScratchMath.v3b.x, z: ScratchMath.v3b.z };
    if (this.toolMode === 'build' || this.toolMode === 'road') {
      this.buildGrid.setVisible(true);
      this.buildGrid.updateCursor(rawPos.x, rawPos.z);
    }

    if (this.toolMode === 'build') {
      const snappedBuildPos: Vec2 = this.angleSnap
        ? { x: Math.round(rawPos.x / 2) * 2, z: Math.round(rawPos.z / 2) * 2 }
        : rawPos;
      const vehPropType = this.getSelectedVehiclePropType();
      if (this.isCheckpointSelected() && this.checkpointManager) {
        this.guideLinesMesh.visible = false;
        this.buildingPlacement.hidePreview();
        this.watchtowerManager?.hidePreview();
        this.vehiclePropManager?.hidePreview();
        this.checkpointManager.updatePreview(rawPos);
      } else if (this.isWatchtowerSelected() && this.watchtowerManager) {
        this.guideLinesMesh.visible = false;
        this.buildingPlacement.hidePreview();
        this.checkpointManager?.hidePreview();
        this.vehiclePropManager?.hidePreview();
        this.watchtowerManager.updatePreview(snappedBuildPos);
      } else if (vehPropType && this.vehiclePropManager) {
        this.guideLinesMesh.visible = false;
        this.buildingPlacement.hidePreview();
        this.checkpointManager?.hidePreview();
        this.watchtowerManager?.hidePreview();
        this.vehiclePropManager.updatePreview(snappedBuildPos, vehPropType);
      } else if (this.isWallSelected() && this.securityWallManager) {
        this.buildingPlacement.hidePreview();
        this.checkpointManager?.hidePreview();
        this.watchtowerManager?.hidePreview();
        this.vehiclePropManager?.hidePreview();
        const wallSnap = shiftKey || this.angleSnap;
        this.securityWallManager.updatePreview(
          snappedBuildPos,
          clientX,
          clientY,
          wallSnap,
        );
        const wallStart = this.securityWallManager.getDraftStart();
        if (wallStart && wallSnap) {
          this.updateGuideLines(wallStart);
        } else {
          this.guideLinesMesh.visible = false;
        }
      } else {
        this.guideLinesMesh.visible = false;
        this.checkpointManager?.hidePreview();
        this.watchtowerManager?.hidePreview();
        this.vehiclePropManager?.hidePreview();
        this.buildingPlacement.updatePreview(snappedBuildPos);
      }
      return;
    }

    if (this.toolMode === 'bulldoze') {
      this.guideLinesMesh.visible = false;
      this.updateBulldozePreview(rawPos);
      return;
    }

    const snapped = this.resolveSnappedCursor(rawPos, this.draftStart);
    this.snapRingMesh.position.set(snapped.x, GHOST_Y + 0.01, snapped.z);
    this.snapRingMesh.visible = true;

    if (!this.draftStart) {
      this.ghostMesh.visible = false;
      this.ghostChevronMesh.visible = false;
      this.guideLinesMesh.visible = false;
      this.ghostLabelEl.style.display = 'none';
      return;
    }

    if (this.angleSnap || shiftKey) {
      this.updateGuideLines(this.draftStart);
    } else {
      this.guideLinesMesh.visible = false;
    }

    const cp = this.drawMode === 'curve' && this.draftControl ? this.draftControl : undefined;
    const validation = this.roadGraph.validateCandidateSegment(this.draftStart, snapped, cp);
    const blockedByBldg =
      validation.valid && (this.solidRegistry?.overlapsRoadRibbon(this.draftStart, snapped, cp) ?? false);
    const isValid = validation.valid && !blockedByBldg;

    this.ghostMat.color.setHex(isValid ? 0xc85a32 : 0xd14343);
    this.updateGhostRibbon(this.draftStart, snapped, cp);

    const estLen = cp
      ? Math.round(
          (Math.hypot(cp.x - this.draftStart.x, cp.z - this.draftStart.z) +
            Math.hypot(snapped.x - cp.x, snapped.z - cp.z)) *
            0.85,
        )
      : Math.round(Math.hypot(snapped.x - this.draftStart.x, snapped.z - this.draftStart.z));
    const deg = Math.round(
      ((Math.atan2(snapped.z - this.draftStart.z, snapped.x - this.draftStart.x) * 180) / Math.PI + 360) % 360,
    );
    const selectedRoad = this.getSelectedRoadType();
    const costPerM =
      selectedRoad === 'road_one_way_01'
        ? ONEWAY_ROAD_COST_PER_METER
        : selectedRoad === 'road_internal_campus'
          ? INTERNAL_ROAD_COST_PER_METER
          : ROAD_COST_PER_METER;
    const labelText = isValid
      ? `${estLen}m • ${deg}° • $${(estLen * costPerM).toLocaleString('en-US')}`
      : blockedByBldg
        ? 'Blocked by building'
        : (validation.reason ?? 'Invalid');
    if (labelText !== this.lastGhostLabelText) {
      this.lastGhostLabelText = labelText;
      this.ghostLabelEl.textContent = labelText;
    }
    this.ghostLabelEl.style.color = isValid ? '#f7f3ea' : '#ffb4ab';
    this.ghostLabelEl.style.left = `${clientX}px`;
    this.ghostLabelEl.style.top = `${clientY}px`;
    this.ghostLabelEl.style.display = estLen >= 2 ? 'block' : 'none';
  }

  private handlePointerUp(event: PointerEvent): void {
    if (this.externalCameraActiveCheck?.()) {
      this.isPointerDownOnCanvas = false;
      if (event.pointerType === 'touch') {
        this.activeTouchIds.delete(event.pointerId);
      }
      return;
    }
    const isTouch = event.pointerType === 'touch';
    if (isTouch) {
      this.activeTouchIds.delete(event.pointerId);
    }
    if (
      !this.isPointerDownOnCanvas ||
      event.target !== this.domElement ||
      (!isTouch && event.button !== 0)
    ) {
      this.isPointerDownOnCanvas = false;
      return;
    }
    this.isPointerDownOnCanvas = false;

    const dx = event.clientX - this.pointerDownX;
    const dy = event.clientY - this.pointerDownY;
    const threshold = isTouch ? TOUCH_CLICK_DRAG_THRESHOLD_PX : CLICK_DRAG_THRESHOLD_PX;
    if (Math.hypot(dx, dy) >= threshold) {
      return;
    }

    if (this.toolMode === 'hand') {
      return;
    }

    if (isTouch && this.toolMode === 'build') {
      this.processPointerMove(event.clientX, event.clientY, false);
    }

    if (!this.raycastGroundPlane(event.clientX, event.clientY, ScratchMath.v3b)) {
      return;
    }
    const rawPos: Vec2 = { x: ScratchMath.v3b.x, z: ScratchMath.v3b.z };

    if (this.toolMode === 'inspect') {
      const hitVeh = this.vehiclePropManager?.findAtPoint(rawPos) ?? null;
      if (hitVeh) {
        this.eventBus.emit('entity:inspected', {
          entityId: hitVeh.id,
          worldPos: { x: rawPos.x, y: 0, z: rawPos.z },
        });
        return;
      }
      const hitWall = this.securityWallManager?.findAtPoint(rawPos) ?? null;
      if (hitWall) {
        this.eventBus.emit('entity:inspected', {
          entityId: hitWall.id,
          worldPos: { x: rawPos.x, y: 0, z: rawPos.z },
        });
        return;
      }
      const hitWt = this.watchtowerManager?.findAtPoint(rawPos) ?? null;
      if (hitWt) {
        this.eventBus.emit('entity:inspected', {
          entityId: hitWt.id,
          worldPos: { x: rawPos.x, y: 0, z: rawPos.z },
        });
        return;
      }
      const hitChk = this.checkpointManager?.findAtPoint(rawPos) ?? null;
      if (hitChk) {
        this.eventBus.emit('entity:inspected', {
          entityId: hitChk.id,
          worldPos: { x: rawPos.x, y: 0, z: rawPos.z },
        });
        return;
      }
      const hitBldg = this.buildingPlacement.findBuildingAtPoint(rawPos);
      if (hitBldg) {
        this.eventBus.emit('entity:inspected', {
          entityId: hitBldg.id,
          worldPos: { x: rawPos.x, y: 0, z: rawPos.z },
        });
        return;
      }
      const hitSeg = this.roadGraph.findClosestSegment(rawPos, 5.5);
      this.eventBus.emit('entity:inspected', {
        entityId: hitSeg && hitSeg.segment.roadType === 'road_one_way_01' ? hitSeg.segment.id : null,
        worldPos: { x: rawPos.x, y: 0, z: rawPos.z },
      });
      return;
    }

    if (this.toolMode === 'build') {
      if (this.isCheckpointSelected() && this.checkpointManager) {
        this.checkpointManager.tryPlaceAtPreview();
      } else if (this.isWatchtowerSelected() && this.watchtowerManager) {
        this.watchtowerManager.tryPlaceAtPreview();
      } else if (this.isWallSelected() && this.securityWallManager) {
        this.securityWallManager.handleClick(rawPos, event.shiftKey || this.angleSnap);
      } else if (this.getSelectedVehiclePropType() && this.vehiclePropManager) {
        this.vehiclePropManager.tryPlaceAtPreview();
      } else {
        this.buildingPlacement.tryPlaceAtPreview();
      }
      return;
    }

    if (this.toolMode === 'bulldoze') {
      const hitVeh = this.vehiclePropManager?.findAtPoint(rawPos) ?? null;
      if (hitVeh) {
        this.vehiclePropManager?.removeVehicle(hitVeh.id);
        return;
      }
      const hitWall = this.securityWallManager?.findAtPoint(rawPos) ?? null;
      if (hitWall) {
        this.securityWallManager?.removeWall(hitWall.id);
        return;
      }
      const hitWt = this.watchtowerManager?.findAtPoint(rawPos) ?? null;
      if (hitWt) {
        this.watchtowerManager?.removeTower(hitWt.id);
        return;
      }
      const hitChk = this.checkpointManager?.findAtPoint(rawPos) ?? null;
      if (hitChk) {
        this.checkpointManager?.removeCheckpoint(hitChk.id);
        return;
      }
      const hitBldg = this.buildingPlacement.findBuildingAtPoint(rawPos);
      if (hitBldg) {
        this.buildingPlacement.removeBuilding(hitBldg.id);
        return;
      }
      const hit = this.roadGraph.findClosestSegment(rawPos, 5.5);
      if (hit) {
        const dirty = this.roadGraph.removeRoadSegment(hit.segment.id);
        for (const key of dirty) {
          this.roadChunks.markChunkDirty(key);
        }
        this.ghostMesh.visible = false;
      }
      return;
    }

    if (this.toolMode === 'road') {
      const snapped = this.resolveSnappedCursor(rawPos, this.draftStart);
      if (!this.draftStart) {
        this.draftStart = snapped;
        this.draftControl = null;
        return;
      }

      if (this.drawMode === 'curve' && !this.draftControl) {
        this.draftControl = snapped;
        return;
      }

      const cp = this.drawMode === 'curve' ? (this.draftControl ?? undefined) : undefined;
      const validation = this.roadGraph.validateCandidateSegment(this.draftStart, snapped, cp);
      if (
        !validation.valid ||
        this.solidRegistry?.overlapsRoadRibbon(this.draftStart, snapped, cp)
      ) {
        return;
      }

      const roadType = this.getSelectedRoadType();
      const { dirtyChunkKeys } = this.roadGraph.addRoadSegment(
        this.draftStart,
        snapped,
        roadType,
        cp,
        this.oneWayPreviewFlip ? -1 : 1,
      );
      for (const key of dirtyChunkKeys) {
        this.roadChunks.markChunkDirty(key);
      }
      this.clearDraft();
    }
  }

  private resolveSnappedCursor(raw: Vec2, anchor: Vec2 | null): Vec2 {
    const nodeHit = this.roadGraph.findClosestNode(raw, NODE_SNAP_RADIUS_M);
    if (nodeHit) {
      return { x: nodeHit.position.x, z: nodeHit.position.z };
    }

    const segHit = this.roadGraph.findClosestSegment(raw, NODE_SNAP_RADIUS_M);
    if (segHit && segHit.t > 0.08 && segHit.t < 0.92) {
      return { x: segHit.point.x, z: segHit.point.z };
    }

    if (this.angleSnap && anchor) {
      const dx = raw.x - anchor.x;
      const dz = raw.z - anchor.z;
      const len = Math.hypot(dx, dz);
      if (len > 0.5) {
        const angle = Math.atan2(dz, dx);
        const snappedAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
        const sx = anchor.x + Math.cos(snappedAngle) * len;
        const sz = anchor.z + Math.sin(snappedAngle) * len;
        return {
          x: Math.round(sx / 2) * 2,
          z: Math.round(sz / 2) * 2,
        };
      }
    }

    if (this.angleSnap) {
      return {
        x: Math.round(raw.x / 2) * 2,
        z: Math.round(raw.z / 2) * 2,
      };
    }

    return raw;
  }

  private updateGuideLines(origin: Vec2): void {
    const span = 48;
    const y = 0.035;
    this.guideLinesAttr.setXYZ(0, origin.x - span, y, origin.z);
    this.guideLinesAttr.setXYZ(1, origin.x + span, y, origin.z);
    this.guideLinesAttr.setXYZ(2, origin.x, y, origin.z - span);
    this.guideLinesAttr.setXYZ(3, origin.x, y, origin.z + span);
    this.guideLinesAttr.needsUpdate = true;
    this.guideLinesMesh.visible = true;
  }

  private updateBulldozePreview(cursor: Vec2): void {
    this.snapRingMesh.visible = false;
    const hit = this.roadGraph.findClosestSegment(cursor, 5.5);
    if (!hit) {
      this.ghostMesh.visible = false;
      return;
    }

    const startNode = this.roadGraph.getNode(hit.segment.startNodeId);
    const endNode = this.roadGraph.getNode(hit.segment.endNodeId);
    if (!startNode || !endNode) {
      this.ghostMesh.visible = false;
      return;
    }

    this.ghostMat.color.setHex(0xd14343);
    this.ghostLabelEl.style.display = 'none';
    const samples = sampleSegmentCenterline(hit.segment, {
      [startNode.id]: startNode,
      [endNode.id]: endNode,
    });
    this.writeSamplesToGhost(samples);
  }

  private updateGhostRibbon(p0: Vec2, p1: Vec2, cp?: Vec2): void {
    const chord = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    if (chord < 0.5) {
      this.ghostMesh.visible = false;
      this.ghostChevronMesh.visible = false;
      return;
    }

    const roadType = this.getSelectedRoadType();
    const halfW = getRoadSpec(roadType).totalWidth * 0.5;
    const steps = cp ? 20 : 2;
    let vertIdx = 0;

    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;

      const a = cp
        ? evalQuadBezier(p0, cp, p1, t0)
        : { x: p0.x + (p1.x - p0.x) * t0, z: p0.z + (p1.z - p0.z) * t0 };
      const b = cp
        ? evalQuadBezier(p0, cp, p1, t1)
        : { x: p0.x + (p1.x - p0.x) * t1, z: p0.z + (p1.z - p0.z) * t1 };

      const ta = cp
        ? evalQuadBezierTangent(p0, cp, p1, t0)
        : { x: (p1.x - p0.x) / chord, z: (p1.z - p0.z) / chord };
      const tb = cp
        ? evalQuadBezierTangent(p0, cp, p1, t1)
        : { x: (p1.x - p0.x) / chord, z: (p1.z - p0.z) / chord };

      const nax = -ta.z;
      const naz = ta.x;
      const nbx = -tb.z;
      const nbz = tb.x;

      if (vertIdx + 6 > GHOST_MAX_VERTS) {
        break;
      }

      const alx = a.x - nax * halfW;
      const alz = a.z - naz * halfW;
      const arx = a.x + nax * halfW;
      const arz = a.z + naz * halfW;
      const blx = b.x - nbx * halfW;
      const blz = b.z - nbz * halfW;
      const brx = b.x + nbx * halfW;
      const brz = b.z + nbz * halfW;

      this.ghostPosAttr.setXYZ(vertIdx++, alx, GHOST_Y, alz);
      this.ghostPosAttr.setXYZ(vertIdx++, blx, GHOST_Y, blz);
      this.ghostPosAttr.setXYZ(vertIdx++, arx, GHOST_Y, arz);

      this.ghostPosAttr.setXYZ(vertIdx++, arx, GHOST_Y, arz);
      this.ghostPosAttr.setXYZ(vertIdx++, blx, GHOST_Y, blz);
      this.ghostPosAttr.setXYZ(vertIdx++, brx, GHOST_Y, brz);
    }

    this.ghostPosAttr.needsUpdate = true;
    this.ghostMesh.geometry.setDrawRange(0, vertIdx);
    this.ghostMesh.visible = vertIdx > 0;

    if (roadType === 'road_one_way_01' && vertIdx > 0) {
      const approxLen = cp
        ? Math.hypot(cp.x - p0.x, cp.z - p0.z) + Math.hypot(p1.x - cp.x, p1.z - cp.z)
        : chord;
      const chevCount = Math.min(48, Math.max(1, Math.floor(approxLen / 6.0)));
      const dirSign = this.oneWayPreviewFlip ? -1 : 1;
      const cy = GHOST_Y + 0.012;
      let cv = 0;

      for (let i = 0; i < chevCount; i++) {
        if (cv + 6 > GHOST_CHEVRON_MAX_VERTS) {
          break;
        }
        const t = (i + 0.5) / chevCount;
        const pos = cp
          ? evalQuadBezier(p0, cp, p1, t)
          : { x: p0.x + (p1.x - p0.x) * t, z: p0.z + (p1.z - p0.z) * t };
        const tan = cp
          ? evalQuadBezierTangent(p0, cp, p1, t)
          : { x: (p1.x - p0.x) / chord, z: (p1.z - p0.z) / chord };
        const fx = tan.x * dirSign;
        const fz = tan.z * dirSign;
        const rx = -fz;
        const rz = fx;

        const tipX = pos.x + fx * 1.1;
        const tipZ = pos.z + fz * 1.1;
        const midX = pos.x - fx * 0.1;
        const midZ = pos.z - fz * 0.1;
        const wingLX = pos.x - fx * 0.7 - rx * 1.25;
        const wingLZ = pos.z - fz * 0.7 - rz * 1.25;
        const wingRX = pos.x - fx * 0.7 + rx * 1.25;
        const wingRZ = pos.z - fz * 0.7 + rz * 1.25;

        this.ghostChevronAttr.setXYZ(cv++, tipX, cy, tipZ);
        this.ghostChevronAttr.setXYZ(cv++, wingLX, cy, wingLZ);
        this.ghostChevronAttr.setXYZ(cv++, midX, cy, midZ);

        this.ghostChevronAttr.setXYZ(cv++, tipX, cy, tipZ);
        this.ghostChevronAttr.setXYZ(cv++, midX, cy, midZ);
        this.ghostChevronAttr.setXYZ(cv++, wingRX, cy, wingRZ);
      }
      this.ghostChevronAttr.needsUpdate = true;
      this.ghostChevronMesh.geometry.setDrawRange(0, cv);
      this.ghostChevronMesh.visible = cv > 0;
    } else {
      this.ghostChevronMesh.visible = false;
    }
  }

  private writeSamplesToGhost(samples: { pos: Vec2; tangent: Vec2 }[]): void {
    const halfW = ROAD_2LANE_TOTAL_WIDTH * 0.5;
    let vertIdx = 0;

    for (let i = 0; i < samples.length - 1; i++) {
      const a = samples[i];
      const b = samples[i + 1];
      if (!a || !b || vertIdx + 6 > GHOST_MAX_VERTS) {
        continue;
      }

      const nax = -a.tangent.z;
      const naz = a.tangent.x;
      const nbx = -b.tangent.z;
      const nbz = b.tangent.x;

      this.ghostPosAttr.setXYZ(vertIdx++, a.pos.x - nax * halfW, GHOST_Y, a.pos.z - naz * halfW);
      this.ghostPosAttr.setXYZ(vertIdx++, b.pos.x - nbx * halfW, GHOST_Y, b.pos.z - nbz * halfW);
      this.ghostPosAttr.setXYZ(vertIdx++, a.pos.x + nax * halfW, GHOST_Y, a.pos.z + naz * halfW);

      this.ghostPosAttr.setXYZ(vertIdx++, a.pos.x + nax * halfW, GHOST_Y, a.pos.z + naz * halfW);
      this.ghostPosAttr.setXYZ(vertIdx++, b.pos.x - nbx * halfW, GHOST_Y, b.pos.z - nbz * halfW);
      this.ghostPosAttr.setXYZ(vertIdx++, b.pos.x + nbx * halfW, GHOST_Y, b.pos.z + nbz * halfW);
    }

    this.ghostPosAttr.needsUpdate = true;
    this.ghostMesh.geometry.setDrawRange(0, vertIdx);
    this.ghostMesh.visible = vertIdx > 0;
  }
}
