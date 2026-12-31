import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TextureLibrary } from '../assets/TextureLibrary';
import { ScratchMath } from '../core/ScratchMath';
import type { CityState, LifecycleModule, RoadNode, RoadSegment, Vec2 } from '../core/types';
import { URBANIA_THEME } from '../theme/UrbaniaTheme';
import { getUrbaniaTextures } from '../theme/UrbaniaTextures';
import {
  MITER_THRESHOLD_RAD,
  ROAD_2LANE_CARRIAGEWAY_WIDTH,
  ROAD_2LANE_SIDEWALK_WIDTH,
  ROAD_2LANE_TOTAL_WIDTH,
  chunkKeyForPoint,
  evalQuadBezier,
  evalQuadBezierTangent,
  getRoadSpec,
  sampleSegmentCenterline,
  type SampledPoint,
} from './RoadGraph';
import { buildRoundaboutPlaza, type RoundaboutRippleHandle } from './RoundaboutPlazaBuilder';

const ASPHALT_Y = 0.06;
const DASHED_Y = 0.062;
const DRAIN_Y = 0.064;
const CROSSWALK_Y = 0.066;
const ARROW_Y = 0.068;
const SIDEWALK_Y = 0.11;
const INK_Y = 0.112;
const PIT_Y = 0.114;
const CURB_BOTTOM_Y = 0.02;

const HALF_CARRIAGEWAY = ROAD_2LANE_CARRIAGEWAY_WIDTH * 0.5; // 3.2m
const HALF_TOTAL = ROAD_2LANE_TOTAL_WIDTH * 0.5; // 5.0m
const CULDESAC_THROAT_M = 1.8;
const CULDESAC_INNER_R = 4.6;
const CULDESAC_OUTER_R = 4.6 + ROAD_2LANE_SIDEWALK_WIDTH; // 6.4m

interface MiterSnap {
  center: Vec2;
  dir: Vec2;
  scale: number;
}

interface IntersectionArm {
  seg: RoadSegment;
  dir: Vec2;
  angle: number;
  trim: number;
}

type Degree2Joint =
  | { kind: 'miter'; dir: Vec2; scale: number }
  | {
      kind: 'corner';
      segA: RoadSegment;
      segB: RoadSegment;
      uA: Vec2;
      uB: Vec2;
      trimA: number;
      trimB: number;
    };

const MAX_TREES = 1024;
const MAX_LAMPS = 1024;
const MAX_DRAINS = 1024;
const MAX_BENCHES = 512;
const MAX_SIGNALS = 512;
const MAX_ONEWAY_ARROWS = 2048;
const MAX_ONEWAY_SIGNS = 512;
const MAX_INTERNAL_STALLS = 2048;
const MAX_INTERNAL_HATCHES = 512;
const MAX_INTERNAL_BOLLARDS = 2048;

interface SignalInstanceEntry {
  nodeId: string;
  isNS: boolean;
  lastPhase: string;
}

interface PropTransform {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  colorIndex: number;
}

const CANOPY_GREEN_PALETTE: readonly [number, number, number] = [0x6f9e52, 0x82ab5a, 0x5b8547];

/**
 * Spatial 64m x 64m road chunk renderer for Urbania's 2-lane tree-lined streets.
 * Ensures strictly upward CCW triangle normals on all horizontal surfaces,
 * curved intersection sidewalk aprons, seamless Degree-1 cul-de-sac throats,
 * and 5 global InstancedMesh prop pools.
 */
export class RoadChunkRenderer implements LifecycleModule {
  readonly rootGroup = new THREE.Group();

  private readonly state: CityState;
  private readonly chunkGroups = new Map<string, THREE.Group>();
  private readonly dirtyChunks = new Set<string>();
  private propsDirty = false;

  private readonly asphaltMat: THREE.MeshStandardMaterial;
  private readonly asphaltDashedMat: THREE.MeshStandardMaterial;
  private readonly asphaltOneWayMat: THREE.MeshStandardMaterial;
  private readonly asphaltInternalMat: THREE.MeshStandardMaterial;
  private readonly oneWayArrowMat: THREE.MeshStandardMaterial;
  private readonly sidewalkMat: THREE.MeshStandardMaterial;
  private readonly curbMat: THREE.MeshStandardMaterial;
  private readonly crosswalkMat: THREE.MeshStandardMaterial;
  private readonly pitMat: THREE.MeshStandardMaterial;
  private readonly inkMat: THREE.LineBasicMaterial;
  private readonly roundaboutWaterMat: THREE.MeshStandardMaterial;
  private readonly roundaboutJetMat: THREE.MeshStandardMaterial;
  private readonly roundaboutRippleMat: THREE.MeshBasicMaterial;
  private readonly roundaboutRipples = new Map<string, RoundaboutRippleHandle[]>();
  private rippleClock = 0;

  private readonly treeTrunkMesh: THREE.InstancedMesh;
  private readonly treeCanopyMesh: THREE.InstancedMesh;
  private readonly drainMesh: THREE.InstancedMesh;
  private readonly lampMesh: THREE.InstancedMesh;
  private readonly benchMesh: THREE.InstancedMesh;
  private readonly signalPoleMesh: THREE.InstancedMesh;
  private readonly signalLensMesh: THREE.InstancedMesh;
  private readonly oneWayArrowMesh: THREE.InstancedMesh;
  private readonly signPostMesh: THREE.InstancedMesh;
  private readonly oneWaySignMesh: THREE.InstancedMesh;
  private readonly doNotEnterSignMesh: THREE.InstancedMesh;
  private readonly internalStallMesh: THREE.InstancedMesh;
  private readonly internalHatchMesh: THREE.InstancedMesh;
  private readonly internalBollardMesh: THREE.InstancedMesh;
  private readonly signalEntries: SignalInstanceEntry[] = [];
  private isBlockedByDriveway:
    | ((worldX: number, worldZ: number, extraMargin: number) => boolean)
    | null = null;

  constructor(parentScene: THREE.Scene, state: CityState) {
    this.state = state;
    this.rootGroup.name = 'road-chunks';
    parentScene.add(this.rootGroup);

    const texLib = TextureLibrary.getInstance();
    const asphaltTex = texLib.getRoadAsphaltTexture(false);
    const dashedTex = texLib.getRoadAsphaltTexture(true);
    const oneWayTex = texLib.getOneWayAsphaltTexture();
    const internalTex = texLib.getInternalCampusAsphaltTexture();
    const sidewalkTex = texLib.getSidewalkTexture();
    const crosswalkTex = texLib.getCrosswalkTexture();
    const pbrTex = getUrbaniaTextures();

    this.asphaltMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      bumpMap: pbrTex.asphaltAggregateBump,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.04,
    });
    this.asphaltDashedMat = new THREE.MeshStandardMaterial({
      map: dashedTex,
      bumpMap: pbrTex.asphaltAggregateBump,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.04,
    });
    this.asphaltOneWayMat = new THREE.MeshStandardMaterial({
      map: oneWayTex,
      bumpMap: pbrTex.asphaltAggregateBump,
      bumpScale: 0.012,
      roughness: 0.90,
      metalness: 0.0,
    });
    this.asphaltInternalMat = new THREE.MeshStandardMaterial({
      map: internalTex,
      bumpMap: pbrTex.asphaltAggregateBump,
      bumpScale: 0.012,
      roughness: 0.90,
      metalness: 0.0,
    });
    this.oneWayArrowMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      roughness: 0.78,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.sidewalkMat = new THREE.MeshStandardMaterial({
      map: sidewalkTex,
      bumpMap: pbrTex.sidewalkPaversBump,
      bumpScale: 0.015,
      roughness: 0.84,
      metalness: 0.02,
    });
    this.curbMat = new THREE.MeshStandardMaterial({
      color: URBANIA_THEME.roads.sidewalk,
      roughness: 0.86,
      metalness: 0.02,
    });
    this.crosswalkMat = new THREE.MeshStandardMaterial({
      map: crosswalkTex,
      transparent: true,
      depthWrite: false,
      roughness: 0.8,
      metalness: 0.0,
    });
    this.pitMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    });
    this.inkMat = new THREE.LineBasicMaterial({
      color: URBANIA_THEME.outlines.inkColor,
      opacity: 0.58,
      transparent: true,
      depthWrite: false,
    });
    this.roundaboutWaterMat = new THREE.MeshStandardMaterial({
      color: 0x5eaad4,
      roughness: 0.18,
      metalness: 0.05,
    });
    this.roundaboutJetMat = new THREE.MeshStandardMaterial({
      color: 0xd8f2ff,
      transparent: true,
      opacity: 0.82,
      roughness: 0.15,
      metalness: 0.0,
    });
    this.roundaboutRippleMat = new THREE.MeshBasicMaterial({
      color: 0xeef7fc,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });

    const trunkGeo = buildTreeTrunkGeometry();
    const trunkMat = new THREE.MeshStandardMaterial({
      color: URBANIA_THEME.trees.trunk,
      roughness: 0.9,
      metalness: 0.0,
    });
    this.treeTrunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, MAX_TREES);
    this.treeTrunkMesh.count = 0;
    this.treeTrunkMesh.castShadow = false;
    this.treeTrunkMesh.receiveShadow = true;
    this.treeTrunkMesh.frustumCulled = false;
    this.treeTrunkMesh.name = 'road-tree-trunks';

    const canopyGeo = buildTreeCanopyGeometry();
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.0,
    });
    this.treeCanopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, MAX_TREES);
    this.treeCanopyMesh.count = 0;
    this.treeCanopyMesh.castShadow = true;
    this.treeCanopyMesh.receiveShadow = true;
    this.treeCanopyMesh.frustumCulled = false;
    this.treeCanopyMesh.name = 'road-tree-canopies';

    const drainGeo = buildDrainGrateGeometry();
    const drainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.65,
      metalness: 0.25,
    });
    this.drainMesh = new THREE.InstancedMesh(drainGeo, drainMat, MAX_DRAINS);
    this.drainMesh.count = 0;
    this.drainMesh.castShadow = false;
    this.drainMesh.receiveShadow = true;
    this.drainMesh.frustumCulled = false;
    this.drainMesh.name = 'road-storm-drains';

    const lampGeo = buildArchedLampGeometry();
    const lampMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0xffe8a3,
      emissiveIntensity: 0.22,
      roughness: 0.55,
      metalness: 0.18,
    });
    this.lampMesh = new THREE.InstancedMesh(lampGeo, lampMat, MAX_LAMPS);
    this.lampMesh.count = 0;
    this.lampMesh.castShadow = false;
    this.lampMesh.receiveShadow = false;
    this.lampMesh.frustumCulled = false;
    this.lampMesh.name = 'road-streetlamps';

    const benchGeo = buildSidewalkBenchGeometry();
    const benchMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.08,
    });
    this.benchMesh = new THREE.InstancedMesh(benchGeo, benchMat, MAX_BENCHES);
    this.benchMesh.count = 0;
    this.benchMesh.castShadow = false;
    this.benchMesh.receiveShadow = true;
    this.benchMesh.frustumCulled = false;
    this.benchMesh.name = 'road-sidewalk-benches';

    // 6) Traffic Signal Poles InstancedMesh (1 draw call, vertex-colored, zero PointLights)
    const sigPoleGeo = buildSignalPoleGeometry();
    const sigPoleMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      metalness: 0.22,
    });
    this.signalPoleMesh = new THREE.InstancedMesh(sigPoleGeo, sigPoleMat, MAX_SIGNALS);
    this.signalPoleMesh.count = 0;
    this.signalPoleMesh.castShadow = false;
    this.signalPoleMesh.receiveShadow = false;
    this.signalPoleMesh.frustumCulled = false;
    this.signalPoleMesh.name = 'road-signal-poles';

    // 7) Traffic Signal Emissive Lenses InstancedMesh (3 lenses per signal, 1 draw call)
    const sigLensGeo = new THREE.CircleGeometry(0.095, 10).toNonIndexed();
    const sigLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.signalLensMesh = new THREE.InstancedMesh(sigLensGeo, sigLensMat, MAX_SIGNALS * 3);
    this.signalLensMesh.count = 0;
    this.signalLensMesh.castShadow = false;
    this.signalLensMesh.receiveShadow = false;
    this.signalLensMesh.frustumCulled = false;
    this.signalLensMesh.name = 'road-signal-lenses';

    // 8) One-Way Forward Lane Arrows InstancedMesh (1 draw call, castShadow = false)
    const arrowGeo = buildOneWayArrowGeometry();
    this.oneWayArrowMesh = new THREE.InstancedMesh(arrowGeo, this.oneWayArrowMat, MAX_ONEWAY_ARROWS);
    this.oneWayArrowMesh.count = 0;
    this.oneWayArrowMesh.castShadow = false;
    this.oneWayArrowMesh.receiveShadow = false;
    this.oneWayArrowMesh.frustumCulled = false;
    this.oneWayArrowMesh.name = 'road-oneway-arrows';

    // 9) One-Way & Do Not Enter Signposts + Faces (castShadow = false)
    const postGeo = buildSignPostGeometry();
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x2a2f36,
      roughness: 0.65,
      metalness: 0.25,
    });
    this.signPostMesh = new THREE.InstancedMesh(postGeo, postMat, MAX_ONEWAY_SIGNS * 2);
    this.signPostMesh.count = 0;
    this.signPostMesh.castShadow = false;
    this.signPostMesh.receiveShadow = false;
    this.signPostMesh.frustumCulled = false;
    this.signPostMesh.name = 'road-oneway-signposts';

    const owSignGeo = buildSignFaceGeometry(0.92, 0.38, 2.38);
    const owSignMat = new THREE.MeshStandardMaterial({
      map: getOneWaySignTexture(),
      roughness: 0.55,
      metalness: 0.05,
    });
    this.oneWaySignMesh = new THREE.InstancedMesh(owSignGeo, owSignMat, MAX_ONEWAY_SIGNS);
    this.oneWaySignMesh.count = 0;
    this.oneWaySignMesh.castShadow = false;
    this.oneWaySignMesh.receiveShadow = false;
    this.oneWaySignMesh.frustumCulled = false;
    this.oneWaySignMesh.name = 'road-oneway-signs';

    const dneSignGeo = buildSignFaceGeometry(0.62, 0.62, 2.38);
    const dneSignMat = new THREE.MeshStandardMaterial({
      map: getDoNotEnterSignTexture(),
      transparent: true,
      alphaTest: 0.2,
      roughness: 0.55,
      metalness: 0.05,
    });
    this.doNotEnterSignMesh = new THREE.InstancedMesh(dneSignGeo, dneSignMat, MAX_ONEWAY_SIGNS);
    this.doNotEnterSignMesh.count = 0;
    this.doNotEnterSignMesh.castShadow = false;
    this.doNotEnterSignMesh.receiveShadow = false;
    this.doNotEnterSignMesh.frustumCulled = false;
    this.doNotEnterSignMesh.name = 'road-donotenter-signs';

    // 10) Small Internal Road angled parking stalls, hatched zones & security bollards (castShadow = false)
    const stallGeo = buildInternalStallGeometry();
    this.internalStallMesh = new THREE.InstancedMesh(stallGeo, this.oneWayArrowMat, MAX_INTERNAL_STALLS);
    this.internalStallMesh.count = 0;
    this.internalStallMesh.castShadow = false;
    this.internalStallMesh.receiveShadow = false;
    this.internalStallMesh.frustumCulled = false;
    this.internalStallMesh.name = 'road-internal-stalls';

    const hatchGeo = buildInternalHatchGeometry();
    this.internalHatchMesh = new THREE.InstancedMesh(hatchGeo, this.oneWayArrowMat, MAX_INTERNAL_HATCHES);
    this.internalHatchMesh.count = 0;
    this.internalHatchMesh.castShadow = false;
    this.internalHatchMesh.receiveShadow = false;
    this.internalHatchMesh.frustumCulled = false;
    this.internalHatchMesh.name = 'road-internal-hatches';

    const bollardGeo = buildInternalBollardGeometry();
    const bollardMat = new THREE.MeshStandardMaterial({
      color: 0x252a30,
      roughness: 0.55,
      metalness: 0.25,
    });
    this.internalBollardMesh = new THREE.InstancedMesh(bollardGeo, bollardMat, MAX_INTERNAL_BOLLARDS);
    this.internalBollardMesh.count = 0;
    this.internalBollardMesh.castShadow = false;
    this.internalBollardMesh.receiveShadow = true;
    this.internalBollardMesh.frustumCulled = false;
    this.internalBollardMesh.name = 'road-internal-bollards';

    this.rootGroup.add(
      this.treeTrunkMesh,
      this.treeCanopyMesh,
      this.drainMesh,
      this.lampMesh,
      this.benchMesh,
      this.signalPoleMesh,
      this.signalLensMesh,
      this.oneWayArrowMesh,
      this.signPostMesh,
      this.oneWaySignMesh,
      this.doNotEnterSignMesh,
      this.internalStallMesh,
      this.internalHatchMesh,
      this.internalBollardMesh,
    );
  }

  init(): void {}

  update(dt: number): void {
    if (this.dirtyChunks.size > 0) {
      for (const key of this.dirtyChunks) {
        this.rebuildChunk(key);
      }
      this.dirtyChunks.clear();
    }
    if (this.propsDirty) {
      this.propsDirty = false;
      this.rebuildInstancedProps();
    }
    this.updateSignalLensColors();
    this.updateRoundaboutRipples(dt);
  }

  private updateRoundaboutRipples(dt: number): void {
    if (this.roundaboutRipples.size === 0 || dt <= 0) {
      return;
    }
    this.rippleClock += dt * 0.55;
    const tA = this.rippleClock % 1;
    const tB = (this.rippleClock + 0.5) % 1;
    const sA = 0.65 + tA * 1.45;
    const sB = 0.65 + tB * 1.45;

    for (const list of this.roundaboutRipples.values()) {
      for (const h of list) {
        h.ringA.scale.set(sA, 1, sA);
        h.ringB.scale.set(sB, 1, sB);
      }
    }
  }

  setDrivewayBlocker(
    fn: (worldX: number, worldZ: number, extraMargin: number) => boolean,
  ): void {
    this.isBlockedByDriveway = fn;
  }

  markChunkDirty(chunkKey: string): void {
    this.dirtyChunks.add(chunkKey);
    this.propsDirty = true;
  }

  markAllDirty(): void {
    for (const key of this.chunkGroups.keys()) {
      this.dirtyChunks.add(key);
    }
    for (const seg of Object.values(this.state.segments)) {
      this.dirtyChunks.add(seg.chunkKey);
    }
    for (const node of Object.values(this.state.nodes)) {
      this.dirtyChunks.add(chunkKeyForPoint(node.position));
    }
    this.propsDirty = true;
  }

  dispose(): void {
    for (const chunk of this.chunkGroups.values()) {
      disposeGroupGeometries(chunk);
      chunk.removeFromParent();
    }
    this.chunkGroups.clear();

    this.asphaltMat.dispose();
    this.asphaltDashedMat.dispose();
    this.asphaltOneWayMat.dispose();
    this.asphaltInternalMat.dispose();
    this.oneWayArrowMat.dispose();
    this.sidewalkMat.dispose();
    this.curbMat.dispose();
    this.crosswalkMat.dispose();
    this.pitMat.dispose();
    this.inkMat.dispose();
    this.roundaboutWaterMat.dispose();
    this.roundaboutJetMat.dispose();
    this.roundaboutRippleMat.dispose();
    this.roundaboutRipples.clear();

    this.treeTrunkMesh.geometry.dispose();
    (this.treeTrunkMesh.material as THREE.Material).dispose();
    this.treeCanopyMesh.geometry.dispose();
    (this.treeCanopyMesh.material as THREE.Material).dispose();
    this.drainMesh.geometry.dispose();
    (this.drainMesh.material as THREE.Material).dispose();
    this.lampMesh.geometry.dispose();
    (this.lampMesh.material as THREE.Material).dispose();
    this.benchMesh.geometry.dispose();
    (this.benchMesh.material as THREE.Material).dispose();
    this.signalPoleMesh.geometry.dispose();
    (this.signalPoleMesh.material as THREE.Material).dispose();
    this.signalLensMesh.geometry.dispose();
    (this.signalLensMesh.material as THREE.Material).dispose();
    this.oneWayArrowMesh.geometry.dispose();
    this.signPostMesh.geometry.dispose();
    (this.signPostMesh.material as THREE.Material).dispose();
    this.oneWaySignMesh.geometry.dispose();
    (this.oneWaySignMesh.material as THREE.Material).dispose();
    this.doNotEnterSignMesh.geometry.dispose();
    (this.doNotEnterSignMesh.material as THREE.Material).dispose();
    this.internalStallMesh.geometry.dispose();
    this.internalHatchMesh.geometry.dispose();
    this.internalBollardMesh.geometry.dispose();
    (this.internalBollardMesh.material as THREE.Material).dispose();

    this.rootGroup.removeFromParent();
  }

  private isNearIntersection(node: RoadNode): boolean {
    for (const other of Object.values(this.state.nodes)) {
      if (other.id === node.id || other.connectedSegmentIds.length < 2) {
        continue;
      }
      const dist = Math.hypot(other.position.x - node.position.x, other.position.z - node.position.z);
      if (dist <= 7.5) {
        return true;
      }
    }
    return false;
  }

  private rebuildChunk(chunkKey: string): void {
    const existing = this.chunkGroups.get(chunkKey);
    if (existing) {
      disposeGroupGeometries(existing);
      existing.removeFromParent();
      this.chunkGroups.delete(chunkKey);
    }
    this.roundaboutRipples.delete(chunkKey);

    const chunkGroup = new THREE.Group();
    chunkGroup.name = `road-chunk-${chunkKey}`;
    const chunkRipples: RoundaboutRippleHandle[] = [];

    const asphaltGeos: THREE.BufferGeometry[] = [];
    const dashedGeos: THREE.BufferGeometry[] = [];
    const asphaltOneWayGeos: THREE.BufferGeometry[] = [];
    const asphaltInternalGeos: THREE.BufferGeometry[] = [];
    const stopBarGeos: THREE.BufferGeometry[] = [];
    const sidewalkGeos: THREE.BufferGeometry[] = [];
    const curbGeos: THREE.BufferGeometry[] = [];
    const crosswalkGeos: THREE.BufferGeometry[] = [];
    const pitGeos: THREE.BufferGeometry[] = [];
    const inkPositions: number[] = [];

    for (const seg of Object.values(this.state.segments)) {
      if (seg.chunkKey !== chunkKey) {
        continue;
      }
      this.appendSegmentGeometry(
        seg,
        asphaltGeos,
        dashedGeos,
        asphaltOneWayGeos,
        asphaltInternalGeos,
        stopBarGeos,
        sidewalkGeos,
        curbGeos,
        pitGeos,
        inkPositions,
      );
    }

    for (const node of Object.values(this.state.nodes)) {
      if (chunkKeyForPoint(node.position) !== chunkKey) {
        continue;
      }
      const deg = node.connectedSegmentIds.length;
      if (deg === 1 && !this.isNearIntersection(node)) {
        this.appendCulDeSacGeometry(node, asphaltGeos, sidewalkGeos, curbGeos, inkPositions);
      } else if (deg === 2) {
        const joint = this.computeDegree2Joint(node);
        if (joint && joint.kind === 'corner') {
          this.appendCornerBridgeGeometry(
            node,
            joint,
            asphaltGeos,
            sidewalkGeos,
            curbGeos,
            inkPositions,
          );
        }
      } else if (deg >= 3) {
        this.appendJunctionGeometry(
          node,
          asphaltGeos,
          sidewalkGeos,
          curbGeos,
          crosswalkGeos,
          pitGeos,
          inkPositions,
          chunkGroup,
          chunkRipples,
        );
      }
    }

    if (
      asphaltGeos.length === 0 &&
      dashedGeos.length === 0 &&
      asphaltOneWayGeos.length === 0 &&
      asphaltInternalGeos.length === 0 &&
      stopBarGeos.length === 0 &&
      sidewalkGeos.length === 0 &&
      curbGeos.length === 0 &&
      crosswalkGeos.length === 0 &&
      pitGeos.length === 0 &&
      inkPositions.length === 0 &&
      chunkGroup.children.length === 0
    ) {
      return;
    }

    if (chunkRipples.length > 0) {
      this.roundaboutRipples.set(chunkKey, chunkRipples);
    }

    addMergedMesh(chunkGroup, asphaltGeos, this.asphaltMat, false, true);
    addMergedMesh(chunkGroup, dashedGeos, this.asphaltDashedMat, false, true);
    addMergedMesh(chunkGroup, asphaltOneWayGeos, this.asphaltOneWayMat, false, true);
    addMergedMesh(chunkGroup, asphaltInternalGeos, this.asphaltInternalMat, false, true);
    addMergedMesh(chunkGroup, stopBarGeos, this.oneWayArrowMat, false, false);
    addMergedMesh(chunkGroup, sidewalkGeos, this.sidewalkMat, false, true);
    addMergedMesh(chunkGroup, curbGeos, this.curbMat, false, true);
    addMergedMesh(chunkGroup, crosswalkGeos, this.crosswalkMat, false, false);
    addMergedMesh(chunkGroup, pitGeos, this.pitMat, false, true);

    if (inkPositions.length > 0) {
      const inkGeo = new THREE.BufferGeometry();
      inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
      const inkLines = new THREE.LineSegments(inkGeo, this.inkMat);
      inkLines.castShadow = false;
      inkLines.receiveShadow = false;
      chunkGroup.add(inkLines);
    }

    this.rootGroup.add(chunkGroup);
    this.chunkGroups.set(chunkKey, chunkGroup);
  }

  private appendSegmentGeometry(
    seg: RoadSegment,
    asphaltGeos: THREE.BufferGeometry[],
    dashedGeos: THREE.BufferGeometry[],
    asphaltOneWayGeos: THREE.BufferGeometry[],
    asphaltInternalGeos: THREE.BufferGeometry[],
    stopBarGeos: THREE.BufferGeometry[],
    sidewalkGeos: THREE.BufferGeometry[],
    curbGeos: THREE.BufferGeometry[],
    pitGeos: THREE.BufferGeometry[],
    inkPositions: number[],
  ): void {
    const startNode = this.state.nodes[seg.startNodeId];
    const endNode = this.state.nodes[seg.endNodeId];
    if (!startNode || !endNode) {
      return;
    }

    const startCfg = this.getSegmentEndpointConfig(seg, startNode);
    const endCfg = this.getSegmentEndpointConfig(seg, endNode);
    const spec = getRoadSpec(seg.roadType);
    const halfCarriageway = spec.carriagewayWidth * 0.5;
    const halfTotal = spec.totalWidth * 0.5;

    const fullSamples = sampleSegmentCenterline(seg, this.state.nodes, 2.0);
    const trimmed = trimSamples(fullSamples, startCfg.trim, endCfg.trim);
    if (trimmed.length < 2) {
      return;
    }

    if (spec.isOneWay) {
      asphaltOneWayGeos.push(
        buildRibbonGeometry(
          trimmed,
          -halfCarriageway,
          halfCarriageway,
          ASPHALT_Y,
          4.0,
          startCfg.miter,
          endCfg.miter,
        ),
      );

      // Exit stop bar at intersection
      const dirSign = seg.directionSign ?? 1;
      const exitNode = dirSign === 1 ? endNode : startNode;
      if (exitNode.connectedSegmentIds.length >= 3) {
        const exitTrim = dirSign === 1 ? endCfg.trim : startCfg.trim;
        const stopS = dirSign === 1 ? seg.length - exitTrim - 0.55 : exitTrim + 0.55;
        const sStop = findSampleAtS(fullSamples, stopS);
        if (sStop) {
          stopBarGeos.push(
            buildCrosswalkQuad(
              sStop.pos.x,
              sStop.pos.z,
              sStop.tangent,
              spec.carriagewayWidth - 0.35,
              0.42,
              CROSSWALK_Y + 0.001,
            ),
          );
        }
      }
    } else if (spec.isInternal) {
      asphaltInternalGeos.push(
        buildRibbonGeometry(
          trimmed,
          -halfCarriageway,
          halfCarriageway,
          ASPHALT_Y,
          6.4,
          startCfg.miter,
          endCfg.miter,
        ),
      );
    } else {
      asphaltGeos.push(
        buildRibbonGeometry(
          trimmed,
          -halfCarriageway,
          halfCarriageway,
          ASPHALT_Y,
          6.4,
          startCfg.miter,
          endCfg.miter,
        ),
      );

      if (seg.length >= 90) {
        const margin = 25;
        const interval = 80;
        for (let centerDist = margin + interval * 0.5; centerDist <= seg.length - margin; centerDist += interval) {
          const dashSlice = sliceSamplesByRange(fullSamples, centerDist - 4, centerDist + 4);
          if (dashSlice.length >= 2) {
            dashedGeos.push(
              buildRibbonGeometry(dashSlice, -halfCarriageway, halfCarriageway, DASHED_Y, 6.4),
            );
          }
        }
      }
    }

    sidewalkGeos.push(
      buildRibbonGeometry(
        trimmed,
        halfCarriageway,
        halfTotal,
        SIDEWALK_Y,
        2.0,
        startCfg.miter,
        endCfg.miter,
      ),
      buildRibbonGeometry(
        trimmed,
        -halfTotal,
        -halfCarriageway,
        SIDEWALK_Y,
        2.0,
        startCfg.miter,
        endCfg.miter,
      ),
    );

    // Inner curb faces face toward the carriageway; outer curb faces face away from the road.
    curbGeos.push(
      buildVerticalCurbStrip(trimmed, halfCarriageway, ASPHALT_Y, SIDEWALK_Y, -1, startCfg.miter, endCfg.miter),
      buildVerticalCurbStrip(trimmed, -halfCarriageway, ASPHALT_Y, SIDEWALK_Y, 1, startCfg.miter, endCfg.miter),
      buildVerticalCurbStrip(trimmed, halfTotal, CURB_BOTTOM_Y, SIDEWALK_Y, 1, startCfg.miter, endCfg.miter),
      buildVerticalCurbStrip(trimmed, -halfTotal, CURB_BOTTOM_Y, SIDEWALK_Y, -1, startCfg.miter, endCfg.miter),
    );

    appendRibbonInkEdges(trimmed, halfCarriageway, INK_Y, inkPositions, startCfg.miter, endCfg.miter);
    appendRibbonInkEdges(trimmed, -halfCarriageway, INK_Y, inkPositions, startCfg.miter, endCfg.miter);
    appendRibbonInkEdges(trimmed, halfTotal, INK_Y, inkPositions, startCfg.miter, endCfg.miter);
    appendRibbonInkEdges(trimmed, -halfTotal, INK_Y, inkPositions, startCfg.miter, endCfg.miter);

    if (!spec.isOneWay && !spec.isInternal) {
      const treeStartMargin = startCfg.trim + 3.0;
      const treeEndMargin = endCfg.trim + 3.0;
      for (let d = treeStartMargin; d <= seg.length - treeEndMargin; d += 16) {
        const sample = findSampleAtS(fullSamples, d);
        if (!sample) {
          continue;
        }
        const nx = -sample.tangent.z;
        const nz = sample.tangent.x;
        const angle = Math.atan2(sample.tangent.x, sample.tangent.z);
        const pxA = sample.pos.x + nx * 4.25;
        const pzA = sample.pos.z + nz * 4.25;
        if (!this.isBlockedByDriveway?.(pxA, pzA, 1.6)) {
          pitGeos.push(buildTreePitGeometry(pxA, pzA, angle));
        }
        const pxB = sample.pos.x - nx * 4.25;
        const pzB = sample.pos.z - nz * 4.25;
        if (!this.isBlockedByDriveway?.(pxB, pzB, 1.6)) {
          pitGeos.push(buildTreePitGeometry(pxB, pzB, angle));
        }
      }
    }
  }

  private appendCulDeSacGeometry(
    node: RoadNode,
    asphaltGeos: THREE.BufferGeometry[],
    sidewalkGeos: THREE.BufferGeometry[],
    curbGeos: THREE.BufferGeometry[],
    inkPositions: number[],
  ): void {
    const segId = node.connectedSegmentIds[0];
    const seg = segId ? this.state.segments[segId] : undefined;
    if (!seg) {
      return;
    }

    const dirIntoSeg = this.getSegmentDirectionAtNode(seg, node.id);
    // Outward direction pointing AWAY from the incoming segment
    const outX = -dirIntoSeg.x;
    const outZ = -dirIntoSeg.z;
    const rightX = -outZ;
    const rightZ = outX;

    // 1) Smooth 1.8m tapered throat bridging ±3.2m asphalt -> ±4.6m bulb
    //    and ±3.2..±5.0m walkway -> ±4.6..±6.4m ring
    const throatBase: Vec2 = {
      x: node.position.x - outX * CULDESAC_THROAT_M,
      z: node.position.z - outZ * CULDESAC_THROAT_M,
    };
    const throatEnd: Vec2 = {
      x: node.position.x,
      z: node.position.z,
    };

    const aL0 = { x: throatBase.x - rightX * HALF_CARRIAGEWAY, z: throatBase.z - rightZ * HALF_CARRIAGEWAY };
    const aR0 = { x: throatBase.x + rightX * HALF_CARRIAGEWAY, z: throatBase.z + rightZ * HALF_CARRIAGEWAY };
    const aL1 = { x: throatEnd.x - rightX * CULDESAC_INNER_R, z: throatEnd.z - rightZ * CULDESAC_INNER_R };
    const aR1 = { x: throatEnd.x + rightX * CULDESAC_INNER_R, z: throatEnd.z + rightZ * CULDESAC_INNER_R };

    asphaltGeos.push(buildUpwardQuad(aL0, aR0, aL1, aR1, ASPHALT_Y, 0.25, 0.5));

    const wROut0 = { x: throatBase.x + rightX * HALF_TOTAL, z: throatBase.z + rightZ * HALF_TOTAL };
    const wROut1 = { x: throatEnd.x + rightX * CULDESAC_OUTER_R, z: throatEnd.z + rightZ * CULDESAC_OUTER_R };
    const wLOut0 = { x: throatBase.x - rightX * HALF_TOTAL, z: throatBase.z - rightZ * HALF_TOTAL };
    const wLOut1 = { x: throatEnd.x - rightX * CULDESAC_OUTER_R, z: throatEnd.z - rightZ * CULDESAC_OUTER_R };

    sidewalkGeos.push(
      buildUpwardQuad(aR0, wROut0, aR1, wROut1, SIDEWALK_Y, 0, 1),
      buildUpwardQuad(wLOut0, aL0, wLOut1, aL1, SIDEWALK_Y, 0, 1),
    );

    inkPositions.push(
      aR0.x, INK_Y, aR0.z, aR1.x, INK_Y, aR1.z,
      wROut0.x, INK_Y, wROut0.z, wROut1.x, INK_Y, wROut1.z,
      aL0.x, INK_Y, aL0.z, aL1.x, INK_Y, aL1.z,
      wLOut0.x, INK_Y, wLOut0.z, wLOut1.x, INK_Y, wLOut1.z,
    );

    // 2) Semicircular asphalt bulb (-PI/2 to +PI/2 centered along outDir)
    const baseAngle = Math.atan2(outZ, outX);
    const arcSteps = 22;

    asphaltGeos.push(
      buildCulDeSacAsphaltFan(
        node.position,
        baseAngle - Math.PI * 0.5,
        baseAngle + Math.PI * 0.5,
        CULDESAC_INNER_R,
        ASPHALT_Y,
        arcSteps,
      ),
    );

    // 3) Hollow semicircular cream-stone walkway ring (4.6m .. 6.4m)
    sidewalkGeos.push(
      buildAnnulusSectorGeometry(
        node.position,
        baseAngle - Math.PI * 0.5,
        baseAngle + Math.PI * 0.5,
        CULDESAC_INNER_R,
        CULDESAC_OUTER_R,
        SIDEWALK_Y,
        arcSteps,
      ),
    );

    curbGeos.push(
      buildArcCurbStrip(
        node.position,
        baseAngle - Math.PI * 0.5,
        baseAngle + Math.PI * 0.5,
        CULDESAC_INNER_R,
        ASPHALT_Y,
        SIDEWALK_Y,
        arcSteps,
        -1,
      ),
      buildArcCurbStrip(
        node.position,
        baseAngle - Math.PI * 0.5,
        baseAngle + Math.PI * 0.5,
        CULDESAC_OUTER_R,
        CURB_BOTTOM_Y,
        SIDEWALK_Y,
        arcSteps,
        1,
      ),
    );

    appendArcInkEdges(
      node.position,
      baseAngle - Math.PI * 0.5,
      baseAngle + Math.PI * 0.5,
      CULDESAC_INNER_R,
      INK_Y,
      arcSteps,
      inkPositions,
    );
    appendArcInkEdges(
      node.position,
      baseAngle - Math.PI * 0.5,
      baseAngle + Math.PI * 0.5,
      CULDESAC_OUTER_R,
      INK_Y,
      arcSteps,
      inkPositions,
    );
  }

  private computeDegree2Joint(node: RoadNode): Degree2Joint | null {
    if (node.connectedSegmentIds.length !== 2) {
      return null;
    }
    const segA = node.connectedSegmentIds[0]
      ? this.state.segments[node.connectedSegmentIds[0]]
      : undefined;
    const segB = node.connectedSegmentIds[1]
      ? this.state.segments[node.connectedSegmentIds[1]]
      : undefined;
    if (!segA || !segB) {
      return null;
    }

    const uA = this.getSegmentDirectionAtNode(segA, node.id);
    const uB = this.getSegmentDirectionAtNode(segB, node.id);
    const dot = THREE.MathUtils.clamp(uA.x * uB.x + uA.z * uB.z, -1, 1);
    const theta = Math.acos(dot);

    if (theta >= MITER_THRESHOLD_RAD) {
      // Case 2A: Gentle bend / nearly straight — shared miter normal
      const nA = { x: -uA.z, z: uA.x };
      let nB = { x: uB.z, z: -uB.x };
      if (nA.x * nB.x + nA.z * nB.z < 0) {
        nB = { x: -nB.x, z: -nB.z };
      }
      const mx = nA.x + nB.x;
      const mz = nA.z + nB.z;
      const mLen = Math.hypot(mx, mz) || 1;
      const dir = { x: mx / mLen, z: mz / mLen };
      const scale = 1 / Math.max(0.65, dir.x * nA.x + dir.z * nA.z);
      return { kind: 'miter', dir, scale };
    }

    // Case 2B: Real corner / L-bend — angle-aware geometric setback + curved bridge
    const rawTrim = HALF_TOTAL / Math.tan(Math.max(0.15, theta * 0.5)) + 1.2;
    const trimA = THREE.MathUtils.clamp(rawTrim, 5.5, Math.min(16.0, segA.length * 0.42));
    const trimB = THREE.MathUtils.clamp(rawTrim, 5.5, Math.min(16.0, segB.length * 0.42));
    return { kind: 'corner', segA, segB, uA, uB, trimA, trimB };
  }

  private computeIntersectionArms(node: RoadNode): IntersectionArm[] {
    const rawArms = node.connectedSegmentIds
      .map((segId) => {
        const seg = this.state.segments[segId];
        if (!seg) {
          return null;
        }
        const dir = this.getSegmentDirectionAtNode(seg, node.id);
        return {
          seg,
          dir,
          angle: Math.atan2(dir.z, dir.x),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.angle - b.angle);

    const n = rawArms.length;
    const arms: IntersectionArm[] = [];
    for (let i = 0; i < n; i++) {
      const curr = rawArms[i];
      const prev = rawArms[(i - 1 + n) % n];
      const next = rawArms[(i + 1) % n];
      if (!curr || !prev || !next) {
        continue;
      }
      let alphaL = curr.angle - prev.angle;
      if (alphaL <= 0) {
        alphaL += Math.PI * 2;
      }
      let alphaR = next.angle - curr.angle;
      if (alphaR <= 0) {
        alphaR += Math.PI * 2;
      }
      const minAdjacentAngle = Math.min(alphaL, alphaR);
      const rawTrim = HALF_TOTAL / Math.tan(Math.max(0.15, minAdjacentAngle * 0.5)) + 1.4;
      let trim = THREE.MathUtils.clamp(rawTrim, 5.8, Math.min(18.0, curr.seg.length * 0.42));
      if (n >= 5) {
        trim = Math.max(trim, Math.min(10.8, curr.seg.length * 0.45));
      }
      arms.push({
        seg: curr.seg,
        dir: curr.dir,
        angle: curr.angle,
        trim,
      });
    }
    return arms;
  }

  private getSegmentEndpointConfig(
    seg: RoadSegment,
    node: RoadNode,
  ): { trim: number; miter?: MiterSnap } {
    const deg = node.connectedSegmentIds.length;
    if (deg === 1 && !this.isNearIntersection(node)) {
      return { trim: CULDESAC_THROAT_M };
    }
    if (deg === 2) {
      const joint = this.computeDegree2Joint(node);
      if (!joint) {
        return { trim: 0 };
      }
      if (joint.kind === 'miter') {
        return {
          trim: 0,
          miter: { center: node.position, dir: joint.dir, scale: joint.scale },
        };
      }
      return {
        trim: joint.segA.id === seg.id ? joint.trimA : joint.trimB,
      };
    }
    if (deg >= 3) {
      const arms = this.computeIntersectionArms(node);
      const match = arms.find((a) => a.seg.id === seg.id);
      return { trim: match ? match.trim : 6.2 };
    }
    return { trim: 0 };
  }

  private appendCornerBridgeGeometry(
    node: RoadNode,
    joint: Extract<Degree2Joint, { kind: 'corner' }>,
    asphaltGeos: THREE.BufferGeometry[],
    sidewalkGeos: THREE.BufferGeometry[],
    curbGeos: THREE.BufferGeometry[],
    inkPositions: number[],
  ): void {
    const pA = {
      x: node.position.x + joint.uA.x * joint.trimA,
      z: node.position.z + joint.uA.z * joint.trimA,
    };
    const pB = {
      x: node.position.x + joint.uB.x * joint.trimB,
      z: node.position.z + joint.uB.z * joint.trimB,
    };

    const steps = 12;
    const bridgeSamples: SampledPoint[] = [];
    let accumS = 0;
    let prev = pA;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const pos = evalQuadBezier(pA, node.position, pB, t);
      if (i > 0) {
        accumS += Math.hypot(pos.x - prev.x, pos.z - prev.z);
      }
      prev = pos;
      bridgeSamples.push({
        pos,
        tangent: evalQuadBezierTangent(pA, node.position, pB, t),
        s: accumS,
      });
    }

    asphaltGeos.push(
      buildRibbonGeometry(bridgeSamples, -HALF_CARRIAGEWAY, HALF_CARRIAGEWAY, ASPHALT_Y, 6.4),
    );
    sidewalkGeos.push(
      buildRibbonGeometry(bridgeSamples, HALF_CARRIAGEWAY, HALF_TOTAL, SIDEWALK_Y, 2.0),
      buildRibbonGeometry(bridgeSamples, -HALF_TOTAL, -HALF_CARRIAGEWAY, SIDEWALK_Y, 2.0),
    );
    curbGeos.push(
      buildVerticalCurbStrip(bridgeSamples, HALF_CARRIAGEWAY, ASPHALT_Y, SIDEWALK_Y, -1),
      buildVerticalCurbStrip(bridgeSamples, -HALF_CARRIAGEWAY, ASPHALT_Y, SIDEWALK_Y, 1),
      buildVerticalCurbStrip(bridgeSamples, HALF_TOTAL, CURB_BOTTOM_Y, SIDEWALK_Y, 1),
      buildVerticalCurbStrip(bridgeSamples, -HALF_TOTAL, CURB_BOTTOM_Y, SIDEWALK_Y, -1),
    );
    appendRibbonInkEdges(bridgeSamples, HALF_CARRIAGEWAY, INK_Y, inkPositions);
    appendRibbonInkEdges(bridgeSamples, -HALF_CARRIAGEWAY, INK_Y, inkPositions);
    appendRibbonInkEdges(bridgeSamples, HALF_TOTAL, INK_Y, inkPositions);
    appendRibbonInkEdges(bridgeSamples, -HALF_TOTAL, INK_Y, inkPositions);
  }

  private appendJunctionGeometry(
    node: RoadNode,
    asphaltGeos: THREE.BufferGeometry[],
    sidewalkGeos: THREE.BufferGeometry[],
    curbGeos: THREE.BufferGeometry[],
    crosswalkGeos: THREE.BufferGeometry[],
    detailGeos: THREE.BufferGeometry[],
    inkPositions: number[],
    chunkGroup: THREE.Group,
    chunkRipples: RoundaboutRippleHandle[],
  ): void {
    const legs = this.computeIntersectionArms(node);
    if (legs.length < 2) {
      return;
    }

    // 1) Crosswalks neatly across each trimmed road throat at armTrim[i] - 0.8m
    for (const leg of legs) {
      const cwDist = Math.max(3.4, leg.trim - 0.8);
      const cx = node.position.x + leg.dir.x * cwDist;
      const cz = node.position.z + leg.dir.z * cwDist;
      const legCW = getRoadSpec(leg.seg.roadType).carriagewayWidth;
      crosswalkGeos.push(
        buildCrosswalkQuad(cx, cz, leg.dir, legCW, 2.0, CROSSWALK_Y),
      );
    }

    // 2) Asphalt junction polygon & corner/outer sidewalks between adjacent legs
    const apronSteps = 10;
    for (let i = 0; i < legs.length; i++) {
      const legA = legs[i];
      const legB = legs[(i + 1) % legs.length];
      if (!legA || !legB) {
        continue;
      }

      const specA = getRoadSpec(legA.seg.roadType);
      const specB = getRoadSpec(legB.seg.roadType);
      const halfCWA = specA.carriagewayWidth * 0.5;
      const halfTotA = specA.totalWidth * 0.5;
      const halfCWB = specB.carriagewayWidth * 0.5;
      const halfTotB = specB.totalWidth * 0.5;

      const rightA = { x: -legA.dir.z, z: legA.dir.x };
      const leftB = { x: legB.dir.z, z: -legB.dir.x };

      const aIn = {
        x: node.position.x + legA.dir.x * legA.trim + rightA.x * halfCWA,
        z: node.position.z + legA.dir.z * legA.trim + rightA.z * halfCWA,
      };
      const aOut = {
        x: node.position.x + legA.dir.x * legA.trim + rightA.x * halfTotA,
        z: node.position.z + legA.dir.z * legA.trim + rightA.z * halfTotA,
      };

      const bIn = {
        x: node.position.x + legB.dir.x * legB.trim + leftB.x * halfCWB,
        z: node.position.z + legB.dir.z * legB.trim + leftB.z * halfCWB,
      };
      const bOut = {
        x: node.position.x + legB.dir.x * legB.trim + leftB.x * halfTotB,
        z: node.position.z + legB.dir.z * legB.trim + leftB.z * halfTotB,
      };

      const aLeftIn = {
        x: node.position.x + legA.dir.x * legA.trim - rightA.x * halfCWA,
        z: node.position.z + legA.dir.z * legA.trim - rightA.z * halfCWA,
      };
      asphaltGeos.push(buildUpwardTriangle(node.position, aLeftIn, aIn, ASPHALT_Y));

      let span = legB.angle - legA.angle;
      if (span <= 0) {
        span += Math.PI * 2;
      }

      let cpIn: Vec2;
      let cpOut: Vec2;
      const midIn = { x: (aIn.x + bIn.x) * 0.5, z: (aIn.z + bIn.z) * 0.5 };
      const midOut = { x: (aOut.x + bOut.x) * 0.5, z: (aOut.z + bOut.z) * 0.5 };

      if (span >= (170 * Math.PI) / 180) {
        // Wide / reflex T-junction or Y-junction outer side: wrap cleanly around node.position
        const nMidX = rightA.x + leftB.x;
        const nMidZ = rightA.z + leftB.z;
        const nLen = Math.hypot(nMidX, nMidZ) || 1;
        const outNX = nMidX / nLen;
        const outNZ = nMidZ / nLen;
        cpIn = {
          x: node.position.x + outNX * (HALF_CARRIAGEWAY + 0.6),
          z: node.position.z + outNZ * (HALF_CARRIAGEWAY + 0.6),
        };
        cpOut = {
          x: node.position.x + outNX * (HALF_TOTAL + 0.9),
          z: node.position.z + outNZ * (HALF_TOTAL + 0.9),
        };
      } else {
        // Acute / 90° corner rounded sidewalk fillet
        cpIn = {
          x: node.position.x + (midIn.x - node.position.x) * 0.72,
          z: node.position.z + (midIn.z - node.position.z) * 0.72,
        };
        cpOut = {
          x: node.position.x + (midOut.x - node.position.x) * 0.85,
          z: node.position.z + (midOut.z - node.position.z) * 0.85,
        };
      }

      const innerArc: Vec2[] = [];
      const outerArc: Vec2[] = [];
      for (let s = 0; s <= apronSteps; s++) {
        const t = s / apronSteps;
        innerArc.push(evalQuadBezier(aIn, cpIn, bIn, t));
        outerArc.push(evalQuadBezier(aOut, cpOut, bOut, t));
      }

      for (let s = 0; s < apronSteps; s++) {
        const i0 = innerArc[s];
        const i1 = innerArc[s + 1];
        const o0 = outerArc[s];
        const o1 = outerArc[s + 1];
        if (!i0 || !i1 || !o0 || !o1) {
          continue;
        }
        asphaltGeos.push(buildUpwardTriangle(node.position, i0, i1, ASPHALT_Y));
        sidewalkGeos.push(buildUpwardQuad(i0, o0, i1, o1, SIDEWALK_Y, 0, 1));
        curbGeos.push(buildCurbQuad(i0, i1, ASPHALT_Y, SIDEWALK_Y));
        inkPositions.push(
          i0.x, INK_Y, i0.z, i1.x, INK_Y, i1.z,
          o0.x, INK_Y, o0.z, o1.x, INK_Y, o1.z,
        );
      }
    }

    // 3) Degree 5+ Multi-Road Hub: Centered Automatic Central Roundabout Island + Fountain
    if (legs.length >= 5) {
      let sumX = 0;
      let sumZ = 0;
      for (const leg of legs) {
        sumX += node.position.x + leg.dir.x * leg.trim;
        sumZ += node.position.z + leg.dir.z * leg.trim;
      }
      const islandCenter: Vec2 = {
        x: sumX / legs.length,
        z: sumZ / legs.length,
      };

      let minClearance = Infinity;
      for (const leg of legs) {
        const cwInnerX = node.position.x + leg.dir.x * Math.max(2.0, leg.trim - 1.8);
        const cwInnerZ = node.position.z + leg.dir.z * Math.max(2.0, leg.trim - 1.8);
        const dist = Math.hypot(cwInnerX - islandCenter.x, cwInnerZ - islandCenter.z);
        if (dist < minClearance) {
          minClearance = dist;
        }
      }

      const islandRadius = THREE.MathUtils.clamp(minClearance - 4.4, 2.4, 4.4);
      const dashedRingRadius = Math.min(islandRadius + 1.85, minClearance - 0.85);
      const plaza = buildRoundaboutPlaza(
        islandCenter,
        islandRadius,
        this.roundaboutWaterMat,
        this.roundaboutJetMat,
        this.inkMat,
        this.roundaboutRippleMat,
      );
      chunkGroup.add(plaza.group);
      chunkRipples.push(plaza.ripples);

      if (dashedRingRadius > islandRadius + 0.6) {
        const dashCount = 16;
        for (let i = 0; i < dashCount; i++) {
          const a0 = (i / dashCount) * Math.PI * 2;
          const a1 = a0 + (Math.PI * 2) / (dashCount * 2);
          const dashGeo = buildAnnulusSectorGeometry(
            islandCenter,
            a0,
            a1,
            dashedRingRadius - 0.09,
            dashedRingRadius + 0.09,
            CROSSWALK_Y,
            3,
          );
          applyVertexColor(dashGeo, URBANIA_THEME.roads.laneMarking);
          detailGeos.push(dashGeo);
        }
      }
    }
  }

  private rebuildInstancedProps(): void {
    // 0) Build traffic signal poles & lenses first using ONE unified local-space Matrix4
    this.signalEntries.length = 0;
    const signalPositions: Vec2[] = [];
    const xAxis = ScratchMath.v3a;
    const yAxis = ScratchMath.v3b.set(0, 1, 0);
    const zAxis = ScratchMath.v3c;
    const poleMatrix = ScratchMath.m4a;
    const lensLocalMatrix = ScratchMath.m4b;
    const lensWorldMatrix = new THREE.Matrix4();
    const lensOffsetsY = [4.41, 4.12, 3.83];

    let sigIdx = 0;
    for (const node of Object.values(this.state.nodes)) {
      const deg = node.connectedSegmentIds.length;
      if (deg < 3) {
        continue;
      }
      const arms = this.computeIntersectionArms(node);
      for (let armIdx = 0; armIdx < arms.length; armIdx++) {
        const arm = arms[armIdx];
        if (!arm || sigIdx >= MAX_SIGNALS) {
          break;
        }
        // rightVec = normalize(cross(armDir, UP)) = (-armDir.z, 0, armDir.x)
        const rightX = -arm.dir.z;
        const rightZ = arm.dir.x;
        const poleX = node.position.x + arm.dir.x * (arm.trim + 0.45) + rightX * (HALF_CARRIAGEWAY + 0.55);
        const poleZ = node.position.z + arm.dir.z * (arm.trim + 0.45) + rightZ * (HALF_CARRIAGEWAY + 0.55);

        // Local +X = -rightVec (cantilever reaches LEFT over incoming lane), Local +Y = UP, Local +Z = armDir (faces approaching traffic)
        xAxis.set(-rightX, 0, -rightZ);
        zAxis.set(arm.dir.x, 0, arm.dir.z);
        poleMatrix.makeBasis(xAxis, yAxis, zAxis);
        poleMatrix.setPosition(poleX, SIDEWALK_Y, poleZ);

        this.signalPoleMesh.setMatrixAt(sigIdx, poleMatrix);
        signalPositions.push({ x: poleX, z: poleZ });

        for (let l = 0; l < 3; l++) {
          lensLocalMatrix.makeTranslation(2.45, lensOffsetsY[l] ?? 4.12, 0.155);
          lensWorldMatrix.multiplyMatrices(poleMatrix, lensLocalMatrix);
          this.signalLensMesh.setMatrixAt(sigIdx * 3 + l, lensWorldMatrix);
        }

        const isNS = deg >= 5 ? armIdx % 2 === 0 : Math.abs(arm.dir.z) >= Math.abs(arm.dir.x);
        this.signalEntries.push({ nodeId: node.id, isNS, lastPhase: '' });
        sigIdx++;
      }
    }
    this.signalPoleMesh.count = sigIdx;
    this.signalLensMesh.count = sigIdx * 3;
    this.signalPoleMesh.instanceMatrix.needsUpdate = true;
    this.signalLensMesh.instanceMatrix.needsUpdate = true;
    this.updateSignalLensColors();

    const isClearOfSignals = (x: number, z: number): boolean => {
      for (const sp of signalPositions) {
        if (Math.hypot(x - sp.x, z - sp.z) < 4.5) {
          return false;
        }
      }
      return true;
    };

    const trees: PropTransform[] = [];
    const drains: PropTransform[] = [];
    const lamps: PropTransform[] = [];
    const benches: PropTransform[] = [];
    const oneWayArrows: PropTransform[] = [];
    const signPosts: PropTransform[] = [];
    const oneWaySigns: PropTransform[] = [];
    const doNotEnterSigns: PropTransform[] = [];
    const internalStalls: PropTransform[] = [];
    const internalHatches: PropTransform[] = [];
    const internalBollards: PropTransform[] = [];

    let colorIdx = 0;
    let lampToggle = 0;
    let benchToggle = 0;

    for (const seg of Object.values(this.state.segments)) {
      const samples = sampleSegmentCenterline(seg, this.state.nodes, 2.0);
      if (samples.length < 2) {
        continue;
      }

      const spec = getRoadSpec(seg.roadType);
      const halfCW = spec.carriagewayWidth * 0.5;
      const halfTot = spec.totalWidth * 0.5;
      const startNode = this.state.nodes[seg.startNodeId];
      const endNode = this.state.nodes[seg.endNodeId];
      const startTrim = startNode ? this.getSegmentEndpointConfig(seg, startNode).trim : 6.0;
      const endTrim = endNode ? this.getSegmentEndpointConfig(seg, endNode).trim : 6.0;

      if (!spec.isOneWay && !spec.isInternal) {
        const treeStartMargin = startTrim + 3.0;
        const treeEndMargin = endTrim + 3.0;
        for (let d = treeStartMargin; d <= seg.length - treeEndMargin; d += 16) {
          const s = findSampleAtS(samples, d);
          if (!s) {
            continue;
          }
          const nx = -s.tangent.z;
          const nz = s.tangent.x;
          const rotY = Math.atan2(s.tangent.x, s.tangent.z);
          const txA = s.pos.x + nx * 4.25;
          const tzA = s.pos.z + nz * 4.25;
          if (isClearOfSignals(txA, tzA) && !this.isBlockedByDriveway?.(txA, tzA, 1.6)) {
            trees.push({
              x: txA,
              y: PIT_Y,
              z: tzA,
              rotY: rotY + (colorIdx % 3) * 0.7,
              scale: 0.94 + (colorIdx % 4) * 0.05,
              colorIndex: colorIdx++ % CANOPY_GREEN_PALETTE.length,
            });
          }
          const txB = s.pos.x - nx * 4.25;
          const tzB = s.pos.z - nz * 4.25;
          if (isClearOfSignals(txB, tzB) && !this.isBlockedByDriveway?.(txB, tzB, 1.6)) {
            trees.push({
              x: txB,
              y: PIT_Y,
              z: tzB,
              rotY: rotY + ((colorIdx + 1) % 3) * 0.7,
              scale: 0.94 + ((colorIdx + 1) % 4) * 0.05,
              colorIndex: colorIdx++ % CANOPY_GREEN_PALETTE.length,
            });
          }
        }
      }

      const drainMargin = 9.0;
      const drainOffset = halfCW - 0.35;
      for (let d = drainMargin + 6; d <= seg.length - drainMargin; d += 28) {
        const s = findSampleAtS(samples, d);
        if (!s) {
          continue;
        }
        const nx = -s.tangent.z;
        const nz = s.tangent.x;
        const rotY = Math.atan2(s.tangent.x, s.tangent.z);
        const dxA = s.pos.x + nx * drainOffset;
        const dzA = s.pos.z + nz * drainOffset;
        if (!this.isBlockedByDriveway?.(dxA, dzA, 0.9)) {
          drains.push({
            x: dxA,
            y: DRAIN_Y,
            z: dzA,
            rotY,
            scale: 1,
            colorIndex: 0,
          });
        }
        const dxB = s.pos.x - nx * drainOffset;
        const dzB = s.pos.z - nz * drainOffset;
        if (!this.isBlockedByDriveway?.(dxB, dzB, 0.9)) {
          drains.push({
            x: dxB,
            y: DRAIN_Y,
            z: dzB,
            rotY,
            scale: 1,
            colorIndex: 0,
          });
        }
      }

      const lampStartMargin = startTrim + 3.0;
      const lampEndMargin = endTrim + 3.0;
      const lampStep = spec.isOneWay ? 14 : spec.isInternal ? 16 : 24;
      const lampOffset = halfTot - (spec.isInternal ? 0.25 : 0.35);
      for (let d = lampStartMargin; d <= seg.length - lampEndMargin; d += lampStep) {
        const s = findSampleAtS(samples, d);
        if (!s) {
          continue;
        }
        const side = lampToggle++ % 2 === 0 ? 1 : -1;
        const nx = -s.tangent.z * side;
        const nz = s.tangent.x * side;
        const lx = s.pos.x + nx * lampOffset;
        const lz = s.pos.z + nz * lampOffset;
        if (!isClearOfSignals(lx, lz) || this.isBlockedByDriveway?.(lx, lz, 0.9)) {
          continue;
        }
        const inwardRotY = Math.atan2(-nx, -nz);
        lamps.push({
          x: lx,
          y: SIDEWALK_Y,
          z: lz,
          rotY: inwardRotY,
          scale: 1,
          colorIndex: 0,
        });
      }

      if (spec.isOneWay) {
        const dirSign = seg.directionSign ?? 1;
        const arrowStart = startTrim + 4.5;
        const arrowEnd = seg.length - endTrim - 4.5;
        for (let d = arrowStart; d <= arrowEnd; d += 11.0) {
          const s = findSampleAtS(samples, d);
          if (!s) {
            continue;
          }
          const nx = -s.tangent.z;
          const nz = s.tangent.x;
          const flowTx = s.tangent.x * dirSign;
          const flowTz = s.tangent.z * dirSign;
          const flowRotY = Math.atan2(flowTx, flowTz);
          for (const laneOff of [-spec.carLaneOffset, spec.carLaneOffset]) {
            oneWayArrows.push({
              x: s.pos.x + nx * laneOff,
              y: ARROW_Y,
              z: s.pos.z + nz * laneOff,
              rotY: flowRotY,
              scale: 1,
              colorIndex: 0,
            });
          }
        }

        // ONE WAY -> sign near entry
        const entryS = dirSign === 1 ? startTrim + 2.4 : seg.length - endTrim - 2.4;
        const sEntry = findSampleAtS(samples, entryS);
        if (sEntry) {
          const nx = -sEntry.tangent.z * dirSign;
          const nz = sEntry.tangent.x * dirSign;
          const sx = sEntry.pos.x + nx * (halfCW + 0.55);
          const sz = sEntry.pos.z + nz * (halfCW + 0.55);
          if (isClearOfSignals(sx, sz) && !this.isBlockedByDriveway?.(sx, sz, 0.9)) {
            const faceStreetRotY = Math.atan2(-nx, -nz);
            signPosts.push({ x: sx, y: SIDEWALK_Y, z: sz, rotY: faceStreetRotY, scale: 1, colorIndex: 0 });
            oneWaySigns.push({ x: sx, y: SIDEWALK_Y, z: sz, rotY: faceStreetRotY, scale: 1, colorIndex: 0 });
          }
        }

        // DO NOT ENTER sign at exit corner facing wrong-way oncoming traffic
        const exitNode = dirSign === 1 ? endNode : startNode;
        if (exitNode && exitNode.connectedSegmentIds.length >= 2) {
          const exitS = dirSign === 1 ? seg.length - endTrim - 1.8 : startTrim + 1.8;
          const sExit = findSampleAtS(samples, exitS);
          if (sExit) {
            const nx = -sExit.tangent.z * dirSign;
            const nz = sExit.tangent.x * dirSign;
            const ex = sExit.pos.x + nx * (halfCW + 0.55);
            const ez = sExit.pos.z + nz * (halfCW + 0.55);
            if (isClearOfSignals(ex, ez) && !this.isBlockedByDriveway?.(ex, ez, 0.9)) {
              const faceOutRotY = Math.atan2(sExit.tangent.x * dirSign, sExit.tangent.z * dirSign);
              signPosts.push({ x: ex, y: SIDEWALK_Y, z: ez, rotY: faceOutRotY, scale: 1, colorIndex: 0 });
              doNotEnterSigns.push({ x: ex, y: SIDEWALK_Y, z: ez, rotY: faceOutRotY, scale: 1, colorIndex: 0 });
            }
          }
        }
      }

      if (spec.isInternal) {
        if (!seg.controlPoint && seg.length > 10.0) {
          const stallStart = startTrim + 3.5;
          const stallEnd = seg.length - endTrim - 3.5;
          let stepIdx = 0;
          for (let d = stallStart; d <= stallEnd; d += 2.6) {
            const s = findSampleAtS(samples, d);
            if (!s) {
              continue;
            }
            const nx = -s.tangent.z;
            const nz = s.tangent.x;
            const baseRot = Math.atan2(s.tangent.x, s.tangent.z);
            const isHatch = stepIdx % 11 === 5;
            stepIdx++;
            for (const side of [-1, 1]) {
              const sx = s.pos.x + nx * side * (halfCW - 0.85);
              const sz = s.pos.z + nz * side * (halfCW - 0.85);
              if (this.isBlockedByDriveway?.(sx, sz, 1.4)) {
                continue;
              }
              if (isHatch) {
                internalHatches.push({
                  x: sx,
                  y: ARROW_Y,
                  z: sz,
                  rotY: baseRot,
                  scale: 1,
                  colorIndex: 0,
                });
              } else {
                internalStalls.push({
                  x: sx,
                  y: ARROW_Y,
                  z: sz,
                  rotY: baseRot + side * (Math.PI / 4),
                  scale: 1,
                  colorIndex: 0,
                });
              }
            }
          }
        }

        const bolStart = startTrim + 2.5;
        const bolEnd = seg.length - endTrim - 2.5;
        for (let d = bolStart; d <= bolEnd; d += 3.2) {
          const s = findSampleAtS(samples, d);
          if (!s) {
            continue;
          }
          const nx = -s.tangent.z;
          const nz = s.tangent.x;
          for (const side of [-1, 1]) {
            const bx = s.pos.x + nx * side * (halfCW + 0.32);
            const bz = s.pos.z + nz * side * (halfCW + 0.32);
            if (!isClearOfSignals(bx, bz) || this.isBlockedByDriveway?.(bx, bz, 0.9)) {
              continue;
            }
            internalBollards.push({
              x: bx,
              y: SIDEWALK_Y,
              z: bz,
              rotY: 0,
              scale: 1,
              colorIndex: 0,
            });
          }
        }
      }

      if (!spec.isOneWay && !spec.isInternal && !seg.controlPoint && seg.length >= 36) {
        const benchMargin = 11.0;
        for (let d = benchMargin + 10; d <= seg.length - benchMargin; d += 40) {
          const s = findSampleAtS(samples, d);
          if (!s) {
            continue;
          }
          const side = benchToggle++ % 2 === 0 ? 1 : -1;
          const nx = -s.tangent.z * side;
          const nz = s.tangent.x * side;
          const bx = s.pos.x + nx * 4.55;
          const bz = s.pos.z + nz * 4.55;
          if (!isClearOfSignals(bx, bz) || this.isBlockedByDriveway?.(bx, bz, 0.9)) {
            continue;
          }
          const faceStreetRotY = Math.atan2(-nx, -nz);
          benches.push({
            x: bx,
            y: SIDEWALK_Y,
            z: bz,
            rotY: faceStreetRotY,
            scale: 1,
            colorIndex: 0,
          });
        }
      }
    }

    const treeCount = Math.min(trees.length, MAX_TREES);
    for (let i = 0; i < treeCount; i++) {
      const t = trees[i];
      if (!t) {
        continue;
      }
      ScratchMath.dummyObj.position.set(t.x, t.y, t.z);
      ScratchMath.dummyObj.rotation.set(0, t.rotY, 0);
      ScratchMath.dummyObj.scale.setScalar(t.scale);
      ScratchMath.dummyObj.updateMatrix();
      this.treeTrunkMesh.setMatrixAt(i, ScratchMath.dummyObj.matrix);
      this.treeCanopyMesh.setMatrixAt(i, ScratchMath.dummyObj.matrix);

      const canopyHex = CANOPY_GREEN_PALETTE[t.colorIndex] ?? 0x6f9e52;
      ScratchMath.colorA.setHex(canopyHex);
      this.treeCanopyMesh.setColorAt(i, ScratchMath.colorA);
    }
    this.treeTrunkMesh.count = treeCount;
    this.treeCanopyMesh.count = treeCount;
    this.treeTrunkMesh.instanceMatrix.needsUpdate = true;
    this.treeCanopyMesh.instanceMatrix.needsUpdate = true;
    if (this.treeCanopyMesh.instanceColor) {
      this.treeCanopyMesh.instanceColor.needsUpdate = true;
    }

    writeInstancedMatrices(this.drainMesh, drains, MAX_DRAINS);
    writeInstancedMatrices(this.lampMesh, lamps, MAX_LAMPS);
    writeInstancedMatrices(this.benchMesh, benches, MAX_BENCHES);
    writeInstancedMatrices(this.oneWayArrowMesh, oneWayArrows, MAX_ONEWAY_ARROWS);
    writeInstancedMatrices(this.signPostMesh, signPosts, MAX_ONEWAY_SIGNS * 2);
    writeInstancedMatrices(this.oneWaySignMesh, oneWaySigns, MAX_ONEWAY_SIGNS);
    writeInstancedMatrices(this.doNotEnterSignMesh, doNotEnterSigns, MAX_ONEWAY_SIGNS);
    writeInstancedMatrices(this.internalStallMesh, internalStalls, MAX_INTERNAL_STALLS);
    writeInstancedMatrices(this.internalHatchMesh, internalHatches, MAX_INTERNAL_HATCHES);
    writeInstancedMatrices(this.internalBollardMesh, internalBollards, MAX_INTERNAL_BOLLARDS);
  }

  private updateSignalLensColors(): void {
    let changed = false;
    for (let i = 0; i < this.signalEntries.length; i++) {
      const entry = this.signalEntries[i];
      if (!entry) {
        continue;
      }
      const sig = this.state.signals[entry.nodeId];
      const phase = sig ? sig.phase : 'NS_GREEN';
      if (phase === entry.lastPhase) {
        continue;
      }
      entry.lastPhase = phase;
      changed = true;

      let activeLens = 0; // 0 = Red, 1 = Amber, 2 = Green
      if (entry.isNS) {
        if (phase === 'NS_GREEN') activeLens = 2;
        else if (phase === 'NS_YELLOW') activeLens = 1;
        else activeLens = 0;
      } else {
        if (phase === 'EW_GREEN') activeLens = 2;
        else if (phase === 'EW_YELLOW') activeLens = 1;
        else activeLens = 0;
      }

      const litColors = [0xff4b4b, 0xffbe3b, 0x4be37a];
      const unlitColors = [0x3a1c1c, 0x3a2f18, 0x183823];
      for (let l = 0; l < 3; l++) {
        const hex =
          l === activeLens ? (litColors[l] ?? 0xff4b4b) : (unlitColors[l] ?? 0x3a1c1c);
        ScratchMath.colorA.setHex(hex);
        this.signalLensMesh.setColorAt(i * 3 + l, ScratchMath.colorA);
      }
    }
    if (changed && this.signalLensMesh.instanceColor) {
      this.signalLensMesh.instanceColor.needsUpdate = true;
    }
  }

  private getSegmentDirectionAtNode(seg: RoadSegment, nodeId: string): Vec2 {
    const startNode = this.state.nodes[seg.startNodeId];
    const endNode = this.state.nodes[seg.endNodeId];
    if (!startNode || !endNode) {
      return { x: 1, z: 0 };
    }
    const isStart = seg.startNodeId === nodeId;
    const fromPos = isStart ? startNode.position : endNode.position;
    const targetPos = seg.controlPoint
      ? seg.controlPoint
      : isStart
        ? endNode.position
        : startNode.position;
    const dx = targetPos.x - fromPos.x;
    const dz = targetPos.z - fromPos.z;
    const len = Math.hypot(dx, dz) || 1;
    return { x: dx / len, z: dz / len };
  }
}

function writeInstancedMatrices(
  mesh: THREE.InstancedMesh,
  transforms: PropTransform[],
  maxCount: number,
): void {
  const count = Math.min(transforms.length, maxCount);
  for (let i = 0; i < count; i++) {
    const item = transforms[i];
    if (!item) {
      continue;
    }
    ScratchMath.dummyObj.position.set(item.x, item.y, item.z);
    ScratchMath.dummyObj.rotation.set(0, item.rotY, 0);
    ScratchMath.dummyObj.scale.setScalar(item.scale);
    ScratchMath.dummyObj.updateMatrix();
    mesh.setMatrixAt(i, ScratchMath.dummyObj.matrix);
  }
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
}

// ============================================================================
// Pure Geometry Builders (Guaranteed Upward CCW Normals (0, +1, 0))
// ============================================================================

function addMergedMesh(
  parent: THREE.Group,
  geometries: THREE.BufferGeometry[],
  material: THREE.Material,
  castShadow: boolean,
  receiveShadow: boolean,
): void {
  if (geometries.length === 0) {
    return;
  }
  const merged = mergeGeometries(geometries, false);
  for (const g of geometries) {
    g.dispose();
  }
  if (!merged) {
    return;
  }
  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
}

function disposeGroupGeometries(group: THREE.Group): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
    }
  });
}

function trimSamples(samples: SampledPoint[], trimStart: number, trimEnd: number): SampledPoint[] {
  const last = samples[samples.length - 1];
  if (!last) {
    return [];
  }
  const maxS = last.s - trimEnd;
  if (maxS - trimStart < 0.5) {
    return [];
  }
  return sliceSamplesByRange(samples, trimStart, maxS);
}

function sliceSamplesByRange(samples: SampledPoint[], minS: number, maxS: number): SampledPoint[] {
  const out: SampledPoint[] = [];
  const startPt = findSampleAtS(samples, minS);
  if (startPt) {
    out.push(startPt);
  }
  for (const s of samples) {
    if (s.s > minS && s.s < maxS) {
      out.push(s);
    }
  }
  const endPt = findSampleAtS(samples, maxS);
  if (endPt) {
    out.push(endPt);
  }
  return out;
}

function findSampleAtS(samples: SampledPoint[], targetS: number): SampledPoint | null {
  if (samples.length === 0) {
    return null;
  }
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last) {
    return null;
  }
  if (targetS <= first.s) {
    return first;
  }
  if (targetS >= last.s) {
    return last;
  }
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    if (!a || !b) {
      continue;
    }
    if (targetS <= b.s) {
      const span = b.s - a.s || 1;
      const t = (targetS - a.s) / span;
      const tx = a.tangent.x + (b.tangent.x - a.tangent.x) * t;
      const tz = a.tangent.z + (b.tangent.z - a.tangent.z) * t;
      const tLen = Math.hypot(tx, tz) || 1;
      return {
        pos: {
          x: a.pos.x + (b.pos.x - a.pos.x) * t,
          z: a.pos.z + (b.pos.z - a.pos.z) * t,
        },
        tangent: { x: tx / tLen, z: tz / tLen },
        s: targetS,
      };
    }
  }
  return last;
}

/**
 * Guaranteed upward CCW winding:
 * If (v1 - v0) x (v2 - v0) has y < 0, automatically swaps v1 and v2.
 */
function pushUpwardTri(
  positions: number[],
  normals: number[],
  uvs: number[],
  v0: Vec2,
  v1: Vec2,
  v2: Vec2,
  y: number,
  uv0: [number, number],
  uv1: [number, number],
  uv2: [number, number],
): void {
  // Cross product Y of (v1 - v0) x (v2 - v0) in XZ: (v1.z - v0.z)*(v2.x - v0.x) - (v1.x - v0.x)*(v2.z - v0.z)
  const crossY = (v1.z - v0.z) * (v2.x - v0.x) - (v1.x - v0.x) * (v2.z - v0.z);
  if (crossY >= 0) {
    positions.push(v0.x, y, v0.z, v1.x, y, v1.z, v2.x, y, v2.z);
    uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
  } else {
    positions.push(v0.x, y, v0.z, v2.x, y, v2.z, v1.x, y, v1.z);
    uvs.push(uv0[0], uv0[1], uv2[0], uv2[1], uv1[0], uv1[1]);
  }
  normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
}

function buildUpwardTriangle(a: Vec2, b: Vec2, c: Vec2, y: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  pushUpwardTri(positions, normals, uvs, a, b, c, y, [0.25, 0.5], [0.25, 0.5], [0.25, 0.5]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function buildUpwardQuad(
  a0: Vec2,
  a1: Vec2,
  b0: Vec2,
  b1: Vec2,
  y: number,
  uMin: number,
  uMax: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  pushUpwardTri(positions, normals, uvs, a0, a1, b0, y, [uMin, 0], [uMax, 0], [uMin, 1]);
  pushUpwardTri(positions, normals, uvs, a1, b1, b0, y, [uMax, 0], [uMax, 1], [uMin, 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function buildCurbQuad(a: Vec2, b: Vec2, yBottom: number, yTop: number): THREE.BufferGeometry {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len;
  const nz = dx / len;
  const positions = [
    a.x, yBottom, a.z, b.x, yBottom, b.z, a.x, yTop, a.z,
    a.x, yTop, a.z, b.x, yBottom, b.z, b.x, yTop, b.z,
    // Backface-safe double-sided curb strip so low-angle orbit never culls thin curbs
    a.x, yBottom, a.z, a.x, yTop, a.z, b.x, yBottom, b.z,
    a.x, yTop, a.z, b.x, yTop, b.z, b.x, yBottom, b.z,
  ];
  const normals = [
    nx, 0, nz, nx, 0, nz, nx, 0, nz,
    nx, 0, nz, nx, 0, nz, nx, 0, nz,
    -nx, 0, -nz, -nx, 0, -nz, -nx, 0, -nz,
    -nx, 0, -nz, -nx, 0, -nz, -nx, 0, -nz,
  ];
  const uvs = [
    0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1,
    0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 0,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function resolveRibbonPoint(
  sample: SampledPoint,
  offset: number,
  miter?: MiterSnap,
): Vec2 {
  const nx = -sample.tangent.z;
  const nz = sample.tangent.x;
  if (miter) {
    const sign = nx * miter.dir.x + nz * miter.dir.z >= 0 ? 1 : -1;
    const dist = offset * sign * miter.scale;
    return {
      x: miter.center.x + miter.dir.x * dist,
      z: miter.center.z + miter.dir.z * dist,
    };
  }
  return {
    x: sample.pos.x + nx * offset,
    z: sample.pos.z + nz * offset,
  };
}

function buildRibbonGeometry(
  samples: SampledPoint[],
  offsetLeft: number,
  offsetRight: number,
  y: number,
  uvRepeatMeters: number,
  startMiter?: MiterSnap,
  endMiter?: MiterSnap,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const lastIdx = samples.length - 1;

  for (let i = 0; i < lastIdx; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    if (!a || !b) {
      continue;
    }

    const miterA = i === 0 ? startMiter : undefined;
    const miterB = i + 1 === lastIdx ? endMiter : undefined;

    const al = resolveRibbonPoint(a, offsetLeft, miterA);
    const ar = resolveRibbonPoint(a, offsetRight, miterA);
    const bl = resolveRibbonPoint(b, offsetLeft, miterB);
    const br = resolveRibbonPoint(b, offsetRight, miterB);

    const va = a.s / uvRepeatMeters;
    const vb = b.s / uvRepeatMeters;

    pushUpwardTri(positions, normals, uvs, al, ar, bl, y, [0, va], [1, va], [0, vb]);
    pushUpwardTri(positions, normals, uvs, ar, br, bl, y, [1, va], [1, vb], [0, vb]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function buildVerticalCurbStrip(
  samples: SampledPoint[],
  offset: number,
  yBottom: number,
  yTop: number,
  faceSign: 1 | -1,
  startMiter?: MiterSnap,
  endMiter?: MiterSnap,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const lastIdx = samples.length - 1;

  for (let i = 0; i < lastIdx; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    if (!a || !b) {
      continue;
    }

    const nax = -a.tangent.z;
    const naz = a.tangent.x;
    const pa = resolveRibbonPoint(a, offset, i === 0 ? startMiter : undefined);
    const pb = resolveRibbonPoint(b, offset, i + 1 === lastIdx ? endMiter : undefined);

    if (faceSign > 0) {
      positions.push(pa.x, yBottom, pa.z, pb.x, yBottom, pb.z, pa.x, yTop, pa.z);
      positions.push(pa.x, yTop, pa.z, pb.x, yBottom, pb.z, pb.x, yTop, pb.z);
    } else {
      positions.push(pa.x, yBottom, pa.z, pa.x, yTop, pa.z, pb.x, yBottom, pb.z);
      positions.push(pa.x, yTop, pa.z, pb.x, yTop, pb.z, pb.x, yBottom, pb.z);
    }

    for (let k = 0; k < 6; k++) {
      normals.push(nax * faceSign, 0, naz * faceSign);
    }
    uvs.push(0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function appendRibbonInkEdges(
  samples: SampledPoint[],
  offset: number,
  y: number,
  outPositions: number[],
  startMiter?: MiterSnap,
  endMiter?: MiterSnap,
): void {
  const lastIdx = samples.length - 1;
  for (let i = 0; i < lastIdx; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    if (!a || !b) {
      continue;
    }
    const pa = resolveRibbonPoint(a, offset, i === 0 ? startMiter : undefined);
    const pb = resolveRibbonPoint(b, offset, i + 1 === lastIdx ? endMiter : undefined);

    outPositions.push(pa.x, y, pa.z, pb.x, y, pb.z);
  }
}

function buildCulDeSacAsphaltFan(
  center: Vec2,
  startAngle: number,
  endAngle: number,
  radius: number,
  y: number,
  steps: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  for (let i = 0; i < steps; i++) {
    const a0 = startAngle + ((endAngle - startAngle) * i) / steps;
    const a1 = startAngle + ((endAngle - startAngle) * (i + 1)) / steps;

    const p0 = { x: center.x + Math.cos(a0) * radius, z: center.z + Math.sin(a0) * radius };
    const p1 = { x: center.x + Math.cos(a1) * radius, z: center.z + Math.sin(a1) * radius };

    pushUpwardTri(positions, normals, uvs, center, p1, p0, y, [0.25, 0.5], [0.25, 0.6], [0.25, 0.4]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function buildAnnulusSectorGeometry(
  center: Vec2,
  startAngle: number,
  endAngle: number,
  innerR: number,
  outerR: number,
  y: number,
  steps: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  for (let i = 0; i < steps; i++) {
    const a0 = startAngle + ((endAngle - startAngle) * i) / steps;
    const a1 = startAngle + ((endAngle - startAngle) * (i + 1)) / steps;

    const i0 = { x: center.x + Math.cos(a0) * innerR, z: center.z + Math.sin(a0) * innerR };
    const o0 = { x: center.x + Math.cos(a0) * outerR, z: center.z + Math.sin(a0) * outerR };
    const i1 = { x: center.x + Math.cos(a1) * innerR, z: center.z + Math.sin(a1) * innerR };
    const o1 = { x: center.x + Math.cos(a1) * outerR, z: center.z + Math.sin(a1) * outerR };

    const u0 = (i / steps) * 4;
    const u1 = ((i + 1) / steps) * 4;

    pushUpwardTri(positions, normals, uvs, i0, i1, o0, y, [0, u0], [0, u1], [1, u0]);
    pushUpwardTri(positions, normals, uvs, o0, i1, o1, y, [1, u0], [0, u1], [1, u1]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function buildArcCurbStrip(
  center: Vec2,
  startAngle: number,
  endAngle: number,
  radius: number,
  yBottom: number,
  yTop: number,
  steps: number,
  faceSign: 1 | -1,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  for (let i = 0; i < steps; i++) {
    const a0 = startAngle + ((endAngle - startAngle) * i) / steps;
    const a1 = startAngle + ((endAngle - startAngle) * (i + 1)) / steps;

    const x0 = center.x + Math.cos(a0) * radius;
    const z0 = center.z + Math.sin(a0) * radius;
    const x1 = center.x + Math.cos(a1) * radius;
    const z1 = center.z + Math.sin(a1) * radius;

    if (faceSign < 0) {
      positions.push(x0, yBottom, z0, x1, yBottom, z1, x0, yTop, z0);
      positions.push(x0, yTop, z0, x1, yBottom, z1, x1, yTop, z1);
    } else {
      positions.push(x0, yBottom, z0, x0, yTop, z0, x1, yBottom, z1);
      positions.push(x0, yTop, z0, x1, yTop, z1, x1, yBottom, z1);
    }

    const nx = Math.cos(a0) * faceSign;
    const nz = Math.sin(a0) * faceSign;
    for (let k = 0; k < 6; k++) {
      normals.push(nx, 0, nz);
    }
    uvs.push(0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function appendArcInkEdges(
  center: Vec2,
  startAngle: number,
  endAngle: number,
  radius: number,
  y: number,
  steps: number,
  outPositions: number[],
): void {
  for (let i = 0; i < steps; i++) {
    const a0 = startAngle + ((endAngle - startAngle) * i) / steps;
    const a1 = startAngle + ((endAngle - startAngle) * (i + 1)) / steps;
    outPositions.push(
      center.x + Math.cos(a0) * radius,
      y,
      center.z + Math.sin(a0) * radius,
      center.x + Math.cos(a1) * radius,
      y,
      center.z + Math.sin(a1) * radius,
    );
  }
}

function buildCrosswalkQuad(
  cx: number,
  cz: number,
  dir: Vec2,
  width: number,
  depth: number,
  y: number,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const angle = Math.atan2(dir.x, dir.z);
  geo.rotateY(angle);
  geo.translate(cx, y, cz);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  return nonIndexed;
}

function buildTreePitGeometry(x: number, z: number, rotY: number): THREE.BufferGeometry {
  const border = new THREE.BoxGeometry(1.1, 0.03, 1.1).toNonIndexed();
  applyVertexColor(border, URBANIA_THEME.trees.pitBorder);

  const earth = new THREE.BoxGeometry(0.84, 0.035, 0.84).toNonIndexed();
  applyVertexColor(earth, URBANIA_THEME.trees.pitEarth);

  const merged = mergeGeometries([border, earth], false);
  border.dispose();
  earth.dispose();

  merged.rotateY(rotY);
  merged.translate(x, PIT_Y, z);
  return merged;
}

function buildTreeTrunkGeometry(): THREE.BufferGeometry {
  const cyl = new THREE.CylinderGeometry(0.11, 0.16, 1.65, 7);
  cyl.translate(0, 0.825, 0);
  const nonIndexed = cyl.toNonIndexed();
  cyl.dispose();
  return nonIndexed;
}

function buildTreeCanopyGeometry(): THREE.BufferGeometry {
  const c1 = new THREE.IcosahedronGeometry(0.95, 1).toNonIndexed();
  c1.translate(0, 2.2, 0);
  applyCanopyCreaseShading(c1, 2.2);

  const c2 = new THREE.IcosahedronGeometry(0.68, 1).toNonIndexed();
  c2.translate(0.45, 1.92, 0.25);
  applyCanopyCreaseShading(c2, 1.92);

  const c3 = new THREE.IcosahedronGeometry(0.64, 1).toNonIndexed();
  c3.translate(-0.42, 1.98, -0.2);
  applyCanopyCreaseShading(c3, 1.98);

  const merged = mergeGeometries([c1, c2, c3], false);
  c1.dispose();
  c2.dispose();
  c3.dispose();
  return merged;
}

function applyCanopyCreaseShading(geo: THREE.BufferGeometry, centerY: number): void {
  const pos = geo.getAttribute('position');
  if (!pos) {
    return;
  }
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const shade = y < centerY ? 0.78 : 1.0;
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function buildDrainGrateGeometry(): THREE.BufferGeometry {
  const frame = new THREE.BoxGeometry(0.35, 0.014, 0.65).toNonIndexed();
  applyVertexColor(frame, 0x2c3036);

  const slot1 = new THREE.BoxGeometry(0.24, 0.016, 0.08).toNonIndexed();
  slot1.translate(0, 0.002, -0.18);
  applyVertexColor(slot1, 0x1a1d21);

  const slot2 = new THREE.BoxGeometry(0.24, 0.016, 0.08).toNonIndexed();
  slot2.translate(0, 0.002, 0.0);
  applyVertexColor(slot2, 0x1a1d21);

  const slot3 = new THREE.BoxGeometry(0.24, 0.016, 0.08).toNonIndexed();
  slot3.translate(0, 0.002, 0.18);
  applyVertexColor(slot3, 0x1a1d21);

  const merged = mergeGeometries([frame, slot1, slot2, slot3], false);
  frame.dispose();
  slot1.dispose();
  slot2.dispose();
  slot3.dispose();
  return merged;
}

function buildArchedLampGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const post = new THREE.CylinderGeometry(0.055, 0.085, 4.1, 6).toNonIndexed();
  post.translate(0, 2.05, 0);
  applyVertexColor(post, URBANIA_THEME.trees.lampPole);
  parts.push(post);

  const arch = new THREE.BoxGeometry(0.07, 0.07, 0.95).toNonIndexed();
  arch.translate(0, 4.12, 0.42);
  applyVertexColor(arch, URBANIA_THEME.trees.lampPole);
  parts.push(arch);

  const lantern = new THREE.SphereGeometry(0.14, 7, 5).toNonIndexed();
  lantern.translate(0, 3.96, 0.85);
  applyVertexColor(lantern, 0xffe8a3);
  parts.push(lantern);

  const merged = mergeGeometries(parts, false);
  for (const p of parts) {
    p.dispose();
  }
  return merged;
}

function buildSignalPoleGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addColoredPart = (raw: THREE.BufferGeometry, hex: number) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    raw.dispose();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    applyVertexColor(g, hex);
    parts.push(g);
  };

  // 1. Concrete & Steel Base Plinth (rBottom 0.19, rTop 0.15, h 0.28m, #4a5058)
  const plinth = new THREE.CylinderGeometry(0.15, 0.19, 0.28, 8);
  plinth.translate(0, 0.14, 0);
  addColoredPart(plinth, 0x4a5058);

  // 2. Vertical Steel Mast Pole (y = 0.25..4.90m, #2a2e33) + top cap sphere
  const mast = new THREE.CylinderGeometry(0.075, 0.095, 4.65, 8);
  mast.translate(0, 2.575, 0);
  addColoredPart(mast, 0x2a2e33);

  const cap = new THREE.SphereGeometry(0.08, 8, 6);
  cap.translate(0, 4.9, 0);
  addColoredPart(cap, 0x2a2e33);

  // 3. Pedestrian Push-Button & Secondary Low Signal Box (0.14, 2.45, 0)
  const pedBox = new THREE.BoxGeometry(0.22, 0.34, 0.18);
  pedBox.translate(0.14, 2.45, 0);
  addColoredPart(pedBox, 0x23272b);

  const pedLens = new THREE.BoxGeometry(0.12, 0.14, 0.02);
  pedLens.translate(0.14, 2.48, 0.095);
  addColoredPart(pedLens, 0xfff0c2);

  // 4. Horizontal Cantilever Mast Arm (x = 0..2.65m at y = 4.62m) & Gusset Brace
  const arm = new THREE.CylinderGeometry(0.065, 0.065, 2.65, 8);
  arm.rotateZ(Math.PI / 2);
  arm.translate(1.325, 4.62, 0);
  addColoredPart(arm, 0x2a2e33);

  const brace = new THREE.BoxGeometry(0.72, 0.055, 0.055);
  brace.rotateZ(Math.PI / 4);
  brace.translate(0.28, 4.38, 0);
  addColoredPart(brace, 0x2a2e33);

  // 5. Main Overhead Signal Housing Box (2.45, 4.12, 0) + Golden Backplate Trim
  const housing = new THREE.BoxGeometry(0.36, 1.02, 0.3);
  housing.translate(2.45, 4.12, 0);
  addColoredPart(housing, 0x23272b);

  const backplate = new THREE.BoxGeometry(0.42, 1.08, 0.04);
  backplate.translate(2.45, 4.12, -0.14);
  addColoredPart(backplate, 0xe0b84c);

  // 6. Three Curved Sun-Visor Hoods above Red (4.41), Amber (4.12), Green (3.83)
  for (const ly of [4.41, 4.12, 3.83]) {
    const visor = new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8, 1, true, 0, Math.PI);
    visor.rotateZ(Math.PI / 2);
    visor.rotateY(Math.PI / 2);
    visor.translate(2.45, ly + 0.02, 0.16);
    addColoredPart(visor, 0x1e2226);
  }

  const merged = mergeGeometries(parts, false);
  for (const p of parts) {
    p.dispose();
  }
  return merged;
}

function buildSidewalkBenchGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const seat = new THREE.BoxGeometry(1.4, 0.07, 0.42).toNonIndexed();
  seat.translate(0, 0.44, 0);
  applyVertexColor(seat, URBANIA_THEME.buildings.honeyCedar);
  parts.push(seat);

  const back = new THREE.BoxGeometry(1.4, 0.34, 0.07).toNonIndexed();
  back.translate(0, 0.66, -0.18);
  applyVertexColor(back, URBANIA_THEME.buildings.honeyCedar);
  parts.push(back);

  const legL = new THREE.BoxGeometry(0.08, 0.44, 0.38).toNonIndexed();
  legL.translate(-0.56, 0.22, 0);
  applyVertexColor(legL, 0x2c2824);
  parts.push(legL);

  const legR = new THREE.BoxGeometry(0.08, 0.44, 0.38).toNonIndexed();
  legR.translate(0.56, 0.22, 0);
  applyVertexColor(legR, 0x2c2824);
  parts.push(legR);

  const merged = mergeGeometries(parts, false);
  for (const p of parts) {
    p.dispose();
  }
  return merged;
}

function applyVertexColor(geo: THREE.BufferGeometry, hex: number): void {
  const pos = geo.getAttribute('position');
  if (!pos) {
    return;
  }
  ScratchMath.colorA.setHex(hex);
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    colors[i * 3] = ScratchMath.colorA.r;
    colors[i * 3 + 1] = ScratchMath.colorA.g;
    colors[i * 3 + 2] = ScratchMath.colorA.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

let cachedOneWaySignTex: THREE.CanvasTexture | null = null;
function getOneWaySignTexture(): THREE.CanvasTexture {
  if (cachedOneWaySignTex) {
    return cachedOneWaySignTex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 108;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1d2228';
    ctx.fillRect(0, 0, 256, 108);
    ctx.strokeStyle = '#f4f1ea';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 96);

    ctx.fillStyle = '#f4f1ea';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ONE WAY', 110, 42);

    // Bold right-pointing arrow
    ctx.fillRect(36, 72, 134, 12);
    ctx.beginPath();
    ctx.moveTo(168, 56);
    ctx.lineTo(222, 78);
    ctx.lineTo(168, 100);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedOneWaySignTex = tex;
  return tex;
}

let cachedDoNotEnterTex: THREE.CanvasTexture | null = null;
function getDoNotEnterSignTexture(): THREE.CanvasTexture {
  if (cachedDoNotEnterTex) {
    return cachedDoNotEnterTex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fillStyle = '#f4f1ea';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(64, 64, 54, 0, Math.PI * 2);
    ctx.fillStyle = '#c83b32';
    ctx.fill();

    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(20, 52, 88, 24);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedDoNotEnterTex = tex;
  return tex;
}

function buildOneWayArrowGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Local +Z = forward travel direction (rotated -PI/2 around X)
  shape.moveTo(-0.18, -1.25);
  shape.lineTo(0.18, -1.25);
  shape.lineTo(0.18, 0.35);
  shape.lineTo(0.56, 0.35);
  shape.lineTo(0, 1.35);
  shape.lineTo(-0.56, 0.35);
  shape.lineTo(-0.18, 0.35);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  return nonIndexed;
}

function buildSignPostGeometry(): THREE.BufferGeometry {
  const post = new THREE.CylinderGeometry(0.035, 0.04, 2.55, 8).toNonIndexed();
  post.translate(0, 1.275, 0);
  return post;
}

function buildSignFaceGeometry(width: number, height: number, centerY: number): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(width, height, 0.045).toNonIndexed();
  box.translate(0, centerY, 0.045);
  return box;
}

function buildInternalStallGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.09, 2.0);
  geo.rotateX(-Math.PI / 2);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  return nonIndexed;
}

function buildInternalHatchGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.PlaneGeometry(0.11, 1.45);
    bar.rotateX(-Math.PI / 2);
    bar.rotateY(Math.PI / 4);
    bar.translate(0, 0, i * 0.42);
    parts.push(bar.toNonIndexed());
    bar.dispose();
  }
  const merged = mergeGeometries(parts, false);
  for (const p of parts) {
    p.dispose();
  }
  return merged;
}

function buildInternalBollardGeometry(): THREE.BufferGeometry {
  const post = new THREE.CylinderGeometry(0.065, 0.075, 0.72, 8).toNonIndexed();
  post.translate(0, 0.36, 0);
  return post;
}
