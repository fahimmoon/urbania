import type { EventBus } from '../core/EventBus';
import type {
  CityState,
  DirectedLaneEdge,
  LifecycleModule,
  RoadNode,
  RoadSegment,
  RoadType,
  SidewalkEdge,
  Vec2,
} from '../core/types';

export const ROAD_2LANE_TOTAL_WIDTH = 10.0;
export const ROAD_2LANE_CARRIAGEWAY_WIDTH = 6.4;
export const ROAD_2LANE_SIDEWALK_WIDTH = 1.8;
export const ROAD_2LANE_CAR_LANE_OFFSET = 1.6;
export const ROAD_2LANE_PED_LANE_OFFSET = 4.05;

export const ROAD_ONEWAY_TOTAL_WIDTH = 10.4;
export const ROAD_ONEWAY_CARRIAGEWAY_WIDTH = 7.2;
export const ROAD_ONEWAY_SIDEWALK_WIDTH = 1.6;
export const ROAD_ONEWAY_CAR_LANE_OFFSET = 1.8;
export const ROAD_ONEWAY_PED_LANE_OFFSET = 4.4;

export const ROAD_INTERNAL_TOTAL_WIDTH = 8.6;
export const ROAD_INTERNAL_CARRIAGEWAY_WIDTH = 6.4;
export const ROAD_INTERNAL_SIDEWALK_WIDTH = 1.1;
export const ROAD_INTERNAL_CAR_LANE_OFFSET = 1.6;
export const ROAD_INTERNAL_PED_LANE_OFFSET = 3.75;

export interface RoadTypeSpec {
  totalWidth: number;
  carriagewayWidth: number;
  sidewalkWidth: number;
  carLaneOffset: number;
  pedLaneOffset: number;
  isOneWay: boolean;
  isInternal: boolean;
}

export function getRoadSpec(roadType: RoadType): RoadTypeSpec {
  if (roadType === 'road_one_way_01') {
    return {
      totalWidth: ROAD_ONEWAY_TOTAL_WIDTH,
      carriagewayWidth: ROAD_ONEWAY_CARRIAGEWAY_WIDTH,
      sidewalkWidth: ROAD_ONEWAY_SIDEWALK_WIDTH,
      carLaneOffset: ROAD_ONEWAY_CAR_LANE_OFFSET,
      pedLaneOffset: ROAD_ONEWAY_PED_LANE_OFFSET,
      isOneWay: true,
      isInternal: false,
    };
  }
  if (roadType === 'road_internal_campus') {
    return {
      totalWidth: ROAD_INTERNAL_TOTAL_WIDTH,
      carriagewayWidth: ROAD_INTERNAL_CARRIAGEWAY_WIDTH,
      sidewalkWidth: ROAD_INTERNAL_SIDEWALK_WIDTH,
      carLaneOffset: ROAD_INTERNAL_CAR_LANE_OFFSET,
      pedLaneOffset: ROAD_INTERNAL_PED_LANE_OFFSET,
      isOneWay: false,
      isInternal: true,
    };
  }
  return {
    totalWidth: ROAD_2LANE_TOTAL_WIDTH,
    carriagewayWidth: ROAD_2LANE_CARRIAGEWAY_WIDTH,
    sidewalkWidth: ROAD_2LANE_SIDEWALK_WIDTH,
    carLaneOffset: ROAD_2LANE_CAR_LANE_OFFSET,
    pedLaneOffset: ROAD_2LANE_PED_LANE_OFFSET,
    isOneWay: false,
    isInternal: false,
  };
}
export const ROAD_CHUNK_SIZE = 64;
export const NODE_SNAP_RADIUS_M = 6.0;
export const MIN_ROAD_LENGTH_M = 12.0;
export const MIN_CORNER_ANGLE_RAD = (38 * Math.PI) / 180;
export const MITER_THRESHOLD_RAD = (165 * Math.PI) / 180;

export interface SegmentValidationResult {
  valid: boolean;
  reason?: 'Road too short' | 'Angle too sharp';
}

export interface SampledPoint {
  pos: Vec2;
  tangent: Vec2;
  s: number;
}

export interface SegmentHitResult {
  segment: RoadSegment;
  t: number;
  point: Vec2;
  dist: number;
}

let idCounter = 1;
function nextId(prefix: string): string {
  return `${prefix}_${idCounter++}`;
}

export function chunkKeyForPoint(p: Vec2): string {
  const cx = Math.floor(p.x / ROAD_CHUNK_SIZE);
  const cz = Math.floor(p.z / ROAD_CHUNK_SIZE);
  return `${cx}_${cz}`;
}

export function evalQuadBezier(p0: Vec2, cp: Vec2, p1: Vec2, t: number): Vec2 {
  const inv = 1 - t;
  return {
    x: inv * inv * p0.x + 2 * inv * t * cp.x + t * t * p1.x,
    z: inv * inv * p0.z + 2 * inv * t * cp.z + t * t * p1.z,
  };
}

export function evalQuadBezierTangent(p0: Vec2, cp: Vec2, p1: Vec2, t: number): Vec2 {
  const dx = 2 * (1 - t) * (cp.x - p0.x) + 2 * t * (p1.x - cp.x);
  const dz = 2 * (1 - t) * (cp.z - p0.z) + 2 * t * (p1.z - cp.z);
  const len = Math.hypot(dx, dz) || 1;
  return { x: dx / len, z: dz / len };
}

export function sampleSegmentCenterline(
  segment: RoadSegment,
  nodes: Record<string, RoadNode>,
  stepMeters = 2.0,
): SampledPoint[] {
  const startNode = nodes[segment.startNodeId];
  const endNode = nodes[segment.endNodeId];
  if (!startNode || !endNode) {
    return [];
  }

  const p0 = startNode.position;
  const p1 = endNode.position;
  const cp = segment.controlPoint;

  if (!cp) {
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz) || 1;
    const tangent = { x: dx / len, z: dz / len };
    const steps = Math.max(2, Math.ceil(len / stepMeters) + 1);
    const out: SampledPoint[] = [];
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      out.push({
        pos: { x: p0.x + dx * t, z: p0.z + dz * t },
        tangent,
        s: len * t,
      });
    }
    return out;
  }

  const approxLen =
    Math.hypot(cp.x - p0.x, cp.z - p0.z) + Math.hypot(p1.x - cp.x, p1.z - cp.z);
  const steps = Math.max(8, Math.ceil(approxLen / stepMeters) + 1);
  const out: SampledPoint[] = [];
  let accumS = 0;
  let prev = p0;

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const pos = evalQuadBezier(p0, cp, p1, t);
    if (i > 0) {
      accumS += Math.hypot(pos.x - prev.x, pos.z - prev.z);
    }
    prev = pos;
    out.push({
      pos,
      tangent: evalQuadBezierTangent(p0, cp, p1, t),
      s: accumS,
    });
  }
  return out;
}

/**
 * Maintains the topological road network, 1D directed car lane graph (including
 * Degree-1 dead-end and mid-road U-turn edges), and outer sidewalk pedestrian graph.
 */
export class RoadGraph implements LifecycleModule {
  private readonly state: CityState;
  private readonly eventBus: EventBus;
  private signalAccumSec = 0;

  constructor(state: CityState, eventBus: EventBus) {
    this.state = state;
    this.eventBus = eventBus;
  }

  init(): void {
    // Initial empty graph; segments are added via road tools or deserialization.
  }

  update(dt: number): void {
    if (this.state.simSpeed === 0 || dt <= 0) {
      return;
    }
    this.signalAccumSec += dt * this.state.simSpeed;
    while (this.signalAccumSec >= 1.0) {
      this.signalAccumSec -= 1.0;
      this.tickSignalsOneSecond();
    }
  }

  private tickSignalsOneSecond(): void {
    for (const sig of Object.values(this.state.signals)) {
      sig.elapsedSec += 1;
      if (sig.phase === 'NS_GREEN' && sig.elapsedSec >= sig.greenDurationSec) {
        sig.phase = 'NS_YELLOW';
        sig.elapsedSec = 0;
      } else if (sig.phase === 'NS_YELLOW' && sig.elapsedSec >= sig.yellowDurationSec) {
        sig.phase = 'EW_GREEN';
        sig.elapsedSec = 0;
      } else if (sig.phase === 'EW_GREEN' && sig.elapsedSec >= sig.greenDurationSec) {
        sig.phase = 'EW_YELLOW';
        sig.elapsedSec = 0;
      } else if (sig.phase === 'EW_YELLOW' && sig.elapsedSec >= sig.yellowDurationSec) {
        sig.phase = 'NS_GREEN';
        sig.elapsedSec = 0;
      }
    }
  }

  dispose(): void {
    // No GPU resources owned directly by topology graph.
  }

  getNode(nodeId: string): RoadNode | undefined {
    return this.state.nodes[nodeId];
  }

  getSegment(segmentId: string): RoadSegment | undefined {
    return this.state.segments[segmentId];
  }

  getLaneEdge(edgeId: string): DirectedLaneEdge | undefined {
    return this.state.laneEdges[edgeId];
  }

  getSidewalkEdge(edgeId: string): SidewalkEdge | undefined {
    return this.state.sidewalkEdges[edgeId];
  }

  findClosestNode(pos: Vec2, maxDist = NODE_SNAP_RADIUS_M): RoadNode | null {
    let best: RoadNode | null = null;
    let bestDist = maxDist;
    for (const node of Object.values(this.state.nodes)) {
      const d = Math.hypot(node.position.x - pos.x, node.position.z - pos.z);
      if (d <= bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }

  findClosestSegment(pos: Vec2, maxDist = NODE_SNAP_RADIUS_M): SegmentHitResult | null {
    let best: SegmentHitResult | null = null;
    let bestDist = maxDist;

    for (const seg of Object.values(this.state.segments)) {
      const samples = sampleSegmentCenterline(seg, this.state.nodes, 3.0);
      if (samples.length < 2) {
        continue;
      }
      for (let i = 0; i < samples.length - 1; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        if (!a || !b) {
          continue;
        }
        const abx = b.pos.x - a.pos.x;
        const abz = b.pos.z - a.pos.z;
        const abLenSq = abx * abx + abz * abz;
        if (abLenSq <= 1e-6) {
          continue;
        }
        const apx = pos.x - a.pos.x;
        const apz = pos.z - a.pos.z;
        const localT = Math.max(0, Math.min(1, (apx * abx + apz * abz) / abLenSq));
        const projX = a.pos.x + abx * localT;
        const projZ = a.pos.z + abz * localT;
        const dist = Math.hypot(pos.x - projX, pos.z - projZ);
        if (dist <= bestDist) {
          bestDist = dist;
          const segT = (i + localT) / (samples.length - 1);
          best = {
            segment: seg,
            t: segT,
            point: { x: projX, z: projZ },
            dist,
          };
        }
      }
    }

    return best;
  }

  /**
   * Adds a straight or quadratic-Bezier road segment, snapping to existing nodes
   * or splitting existing segments at T-junctions. Returns dirty chunk keys.
   */
  addRoadSegment(
    rawStart: Vec2,
    rawEnd: Vec2,
    roadType: RoadType = 'road_2lane',
    controlPoint?: Vec2,
    directionSign: 1 | -1 = 1,
  ): { segment: RoadSegment | null; dirtyChunkKeys: string[] } {
    const dirty = new Set<string>();

    const startNode = this.resolveOrCreateNode(rawStart, dirty);
    const endNode = this.resolveOrCreateNode(rawEnd, dirty);

    if (startNode.id === endNode.id) {
      return { segment: null, dirtyChunkKeys: Array.from(dirty) };
    }

    const chordLen = Math.hypot(
      endNode.position.x - startNode.position.x,
      endNode.position.z - startNode.position.z,
    );
    if (chordLen < MIN_ROAD_LENGTH_M) {
      return { segment: null, dirtyChunkKeys: Array.from(dirty) };
    }

    const segmentId = nextId('seg');
    const mid: Vec2 = controlPoint
      ? evalQuadBezier(startNode.position, controlPoint, endNode.position, 0.5)
      : {
          x: (startNode.position.x + endNode.position.x) * 0.5,
          z: (startNode.position.z + endNode.position.z) * 0.5,
        };
    const chunkKey = chunkKeyForPoint(mid);

    const spec = getRoadSpec(roadType);
    const segment: RoadSegment = {
      id: segmentId,
      roadType,
      directionSign: spec.isOneWay ? directionSign : undefined,
      startNodeId: startNode.id,
      endNodeId: endNode.id,
      controlPoint,
      length: chordLen,
      width: spec.totalWidth,
      speedLimit: 13.9,
      laneEdgeIds: [],
      sidewalkEdgeIds: [],
      chunkKey,
    };

    const samples = sampleSegmentCenterline(segment, {
      ...this.state.nodes,
      [startNode.id]: startNode,
      [endNode.id]: endNode,
    });
    const lastSample = samples[samples.length - 1];
    if (lastSample) {
      segment.length = lastSample.s;
    }

    this.state.segments[segmentId] = segment;
    startNode.connectedSegmentIds.push(segmentId);
    endNode.connectedSegmentIds.push(segmentId);

    this.collectNodeAndConnectedChunks(startNode, dirty);
    this.collectNodeAndConnectedChunks(endNode, dirty);
    this.deduplicateNearbyNodes(3.5, dirty);
    this.rebuildTopology();

    return { segment, dirtyChunkKeys: Array.from(dirty) };
  }

  removeRoadSegment(segmentId: string): string[] {
    const seg = this.state.segments[segmentId];
    if (!seg) {
      return [];
    }

    const dirty = new Set<string>();
    this.collectSegmentChunkKeys(seg, dirty);

    const startNode = this.state.nodes[seg.startNodeId];
    const endNode = this.state.nodes[seg.endNodeId];

    delete this.state.segments[segmentId];

    for (const node of [startNode, endNode]) {
      if (!node) {
        continue;
      }
      node.connectedSegmentIds = node.connectedSegmentIds.filter((id) => id !== segmentId);
      if (node.connectedSegmentIds.length === 0) {
        delete this.state.nodes[node.id];
      }
    }

    this.rebuildTopology();
    return Array.from(dirty);
  }

  flipOneWayDirection(segmentId: string): string[] {
    const seg = this.state.segments[segmentId];
    if (!seg || seg.roadType !== 'road_one_way_01') {
      return [];
    }
    seg.directionSign = seg.directionSign === -1 ? 1 : -1;
    const dirty = new Set<string>();
    this.collectSegmentChunkKeys(seg, dirty);
    this.rebuildTopology();
    return Array.from(dirty);
  }

  rebuildTopology(): void {
    this.state.laneEdges = {};
    this.state.sidewalkEdges = {};

    for (const node of Object.values(this.state.nodes)) {
      const deg = node.connectedSegmentIds.length;
      node.isDeadEnd = deg === 1;
      node.hasSignal = deg >= 3;

      if (node.hasSignal) {
        if (!this.state.signals[node.id]) {
          this.state.signals[node.id] = {
            nodeId: node.id,
            phase: 'NS_GREEN',
            elapsedSec: 0,
            greenDurationSec: 8,
            yellowDurationSec: 2,
          };
        }
      } else {
        delete this.state.signals[node.id];
      }
    }

    for (const sigId of Object.keys(this.state.signals)) {
      if (!this.state.nodes[sigId]) {
        delete this.state.signals[sigId];
      }
    }

    const incomingLanesByNode = new Map<string, DirectedLaneEdge[]>();
    const outgoingLanesByNode = new Map<string, DirectedLaneEdge[]>();

    for (const seg of Object.values(this.state.segments)) {
      seg.laneEdgeIds = [];
      seg.sidewalkEdgeIds = [];

      const samples = sampleSegmentCenterline(seg, this.state.nodes, 2.5);
      if (samples.length < 2) {
        continue;
      }

      const spec = getRoadSpec(seg.roadType);
      const carOffset = spec.carLaneOffset;
      const pedOffset = spec.pedLaneOffset;
      const dirSign = seg.directionSign ?? 1;

      const rightPts: Vec2[] = [];
      const leftPts: Vec2[] = [];
      const rightSidewalkPts: Vec2[] = [];
      const leftSidewalkPts: Vec2[] = [];

      for (const s of samples) {
        const nx = -s.tangent.z;
        const nz = s.tangent.x;
        rightPts.push({
          x: s.pos.x + nx * carOffset,
          z: s.pos.z + nz * carOffset,
        });
        leftPts.push({
          x: s.pos.x - nx * carOffset,
          z: s.pos.z - nz * carOffset,
        });
        rightSidewalkPts.push({
          x: s.pos.x + nx * pedOffset,
          z: s.pos.z + nz * pedOffset,
        });
        leftSidewalkPts.push({
          x: s.pos.x - nx * pedOffset,
          z: s.pos.z - nz * pedOffset,
        });
      }

      leftSidewalkPts.reverse();

      if (spec.isOneWay) {
        const fromId = dirSign === 1 ? seg.startNodeId : seg.endNodeId;
        const toId = dirSign === 1 ? seg.endNodeId : seg.startNodeId;
        if (dirSign === -1) {
          rightPts.reverse();
          leftPts.reverse();
        }
        const lane0Id = `${seg.id}_lane_ow0`;
        const lane1Id = `${seg.id}_lane_ow1`;
        const lane0: DirectedLaneEdge = {
          id: lane0Id,
          kind: 'TRAVEL',
          segmentId: seg.id,
          fromNodeId: fromId,
          toNodeId: toId,
          laneIndex: 0,
          length: polylineLength(rightPts),
          speedLimit: seg.speedLimit,
          controlPoints: rightPts,
          nextEdgeIds: [],
        };
        const lane1: DirectedLaneEdge = {
          id: lane1Id,
          kind: 'TRAVEL',
          segmentId: seg.id,
          fromNodeId: fromId,
          toNodeId: toId,
          laneIndex: 1,
          length: polylineLength(leftPts),
          speedLimit: seg.speedLimit,
          controlPoints: leftPts,
          nextEdgeIds: [],
        };
        this.state.laneEdges[lane0Id] = lane0;
        this.state.laneEdges[lane1Id] = lane1;
        seg.laneEdgeIds.push(lane0Id, lane1Id);

        pushMapArray(outgoingLanesByNode, fromId, lane0);
        pushMapArray(outgoingLanesByNode, fromId, lane1);
        pushMapArray(incomingLanesByNode, toId, lane0);
        pushMapArray(incomingLanesByNode, toId, lane1);
      } else {
        const fwdPoints = rightPts;
        const revPoints = leftPts;
        revPoints.reverse();

        const fwdLaneId = `${seg.id}_lane_fwd`;
        const revLaneId = `${seg.id}_lane_rev`;

        const fwdLane: DirectedLaneEdge = {
          id: fwdLaneId,
          kind: 'TRAVEL',
          segmentId: seg.id,
          fromNodeId: seg.startNodeId,
          toNodeId: seg.endNodeId,
          laneIndex: 0,
          length: polylineLength(fwdPoints),
          speedLimit: seg.speedLimit,
          controlPoints: fwdPoints,
          nextEdgeIds: [],
        };

        const revLane: DirectedLaneEdge = {
          id: revLaneId,
          kind: 'TRAVEL',
          segmentId: seg.id,
          fromNodeId: seg.endNodeId,
          toNodeId: seg.startNodeId,
          laneIndex: 1,
          length: polylineLength(revPoints),
          speedLimit: seg.speedLimit,
          controlPoints: revPoints,
          nextEdgeIds: [],
        };

        this.state.laneEdges[fwdLaneId] = fwdLane;
        this.state.laneEdges[revLaneId] = revLane;
        seg.laneEdgeIds.push(fwdLaneId, revLaneId);

        pushMapArray(outgoingLanesByNode, seg.startNodeId, fwdLane);
        pushMapArray(incomingLanesByNode, seg.endNodeId, fwdLane);
        pushMapArray(outgoingLanesByNode, seg.endNodeId, revLane);
        pushMapArray(incomingLanesByNode, seg.startNodeId, revLane);

        // Mid-road U-turn breaks every ~80m on segments >= 90m (keeping >= 25m clear of junctions).
        if (seg.length >= 90) {
          const margin = 25;
          const interval = 80;
          for (let dist = margin + interval * 0.5; dist <= seg.length - margin; dist += interval) {
            const sample = findSampleAtDistance(samples, dist);
            if (!sample) {
              continue;
            }
            const nx = -sample.tangent.z;
            const nz = sample.tangent.x;
            const pRight = {
              x: sample.pos.x + nx * carOffset,
              z: sample.pos.z + nz * carOffset,
            };
            const pLeft = {
              x: sample.pos.x - nx * carOffset,
              z: sample.pos.z - nz * carOffset,
            };
            const uturnAId = `${seg.id}_mid_uturn_${Math.round(dist)}_a`;
            const uturnBId = `${seg.id}_mid_uturn_${Math.round(dist)}_b`;

            this.state.laneEdges[uturnAId] = {
              id: uturnAId,
              kind: 'UTURN',
              segmentId: seg.id,
              fromNodeId: seg.startNodeId,
              toNodeId: seg.startNodeId,
              laneIndex: 0,
              length: Math.PI * carOffset,
              speedLimit: 5.5,
              controlPoints: [pRight, sample.pos, pLeft],
              nextEdgeIds: [revLaneId],
            };
            this.state.laneEdges[uturnBId] = {
              id: uturnBId,
              kind: 'UTURN',
              segmentId: seg.id,
              fromNodeId: seg.endNodeId,
              toNodeId: seg.endNodeId,
              laneIndex: 1,
              length: Math.PI * carOffset,
              speedLimit: 5.5,
              controlPoints: [pLeft, sample.pos, pRight],
              nextEdgeIds: [fwdLaneId],
            };
            seg.laneEdgeIds.push(uturnAId, uturnBId);
          }
        }
      }

      // Outer sidewalk pedestrian lanes.
      const swRightStart = rightSidewalkPts[0];
      const swRightEnd = rightSidewalkPts[rightSidewalkPts.length - 1];
      const swLeftStart = leftSidewalkPts[0];
      const swLeftEnd = leftSidewalkPts[leftSidewalkPts.length - 1];

      if (swRightStart && swRightEnd && swLeftStart && swLeftEnd) {
        const swRId = `${seg.id}_sw_r`;
        const swLId = `${seg.id}_sw_l`;
        this.state.sidewalkEdges[swRId] = {
          id: swRId,
          segmentId: seg.id,
          fromNodeId: seg.startNodeId,
          toNodeId: seg.endNodeId,
          isCrosswalk: false,
          length: polylineLength(rightSidewalkPts),
          start: swRightStart,
          end: swRightEnd,
          nextEdgeIds: [],
        };
        this.state.sidewalkEdges[swLId] = {
          id: swLId,
          segmentId: seg.id,
          fromNodeId: seg.endNodeId,
          toNodeId: seg.startNodeId,
          isCrosswalk: false,
          length: polylineLength(leftSidewalkPts),
          start: swLeftStart,
          end: swLeftEnd,
          nextEdgeIds: [],
        };
        seg.sidewalkEdgeIds.push(swRId, swLId);
      }
    }

    // Build intersection connectors and Degree-1 cul-de-sac U-turns.
    for (const node of Object.values(this.state.nodes)) {
      const incoming = incomingLanesByNode.get(node.id) ?? [];
      const outgoing = outgoingLanesByNode.get(node.id) ?? [];

      if (node.isDeadEnd && incoming.length === 1 && outgoing.length === 1) {
        const inc = incoming[0];
        const out = outgoing[0];
        if (inc && out) {
          const pIn = inc.controlPoints[inc.controlPoints.length - 1];
          const pOut = out.controlPoints[0];
          if (pIn && pOut) {
            const uturnId = `uturn_${node.id}`;
            const dirX = pIn.x - node.position.x;
            const dirZ = pIn.z - node.position.z;
            const perpLen = Math.hypot(dirX, dirZ) || 1;
            // Semicircular cul-de-sac U-turn apex extending 3.2m past the node center.
            const apex = {
              x: node.position.x + (pIn.z - pOut.z > 0 ? -1 : 1) * 0,
              z: node.position.z,
            };
            const seg = inc.segmentId ? this.state.segments[inc.segmentId] : undefined;
            const segDir = seg ? this.getSegmentDirectionAtNode(seg, node.id) : { x: 1, z: 0 };
            apex.x = node.position.x + segDir.x * 3.2;
            apex.z = node.position.z + segDir.z * 3.2;

            const arcPts = sampleQuadBezierArray(pIn, apex, pOut, 8);
            const uturnEdge: DirectedLaneEdge = {
              id: uturnId,
              kind: 'UTURN',
              segmentId: null,
              fromNodeId: node.id,
              toNodeId: node.id,
              laneIndex: 0,
              length: Math.max(polylineLength(arcPts), perpLen * Math.PI),
              speedLimit: 5.5,
              controlPoints: arcPts,
              nextEdgeIds: [out.id],
            };
            this.state.laneEdges[uturnId] = uturnEdge;
            inc.nextEdgeIds.push(uturnId);
          }
        }
        continue;
      }

      // Degree >= 5: generate counterclockwise roundabout ring arcs around central island.
      if (node.connectedSegmentIds.length >= 5) {
        const ringRadius = 6.2;
        const armAngles = node.connectedSegmentIds
          .map((segId) => {
            const seg = this.state.segments[segId];
            if (!seg) {
              return null;
            }
            const dir = this.getSegmentDirectionAtNode(seg, node.id);
            return { segId, angle: Math.atan2(dir.z, dir.x) };
          })
          .filter((a): a is NonNullable<typeof a> => a !== null)
          .sort((a, b) => a.angle - b.angle);

        const ringEdges: DirectedLaneEdge[] = [];
        for (let i = 0; i < armAngles.length; i++) {
          const a = armAngles[i];
          const b = armAngles[(i + 1) % armAngles.length];
          if (!a || !b) {
            continue;
          }
          let span = b.angle - a.angle;
          if (span <= 0) {
            span += Math.PI * 2;
          }
          const arcPts: Vec2[] = [];
          const steps = 6;
          for (let s = 0; s <= steps; s++) {
            const ang = a.angle + (span * s) / steps;
            arcPts.push({
              x: node.position.x + Math.cos(ang) * ringRadius,
              z: node.position.z + Math.sin(ang) * ringRadius,
            });
          }
          const ringId = `rb_ring_${node.id}_${i}`;
          const ringEdge: DirectedLaneEdge = {
            id: ringId,
            kind: 'CONNECTOR',
            segmentId: null,
            fromNodeId: node.id,
            toNodeId: node.id,
            laneIndex: 0,
            length: ringRadius * span,
            speedLimit: 7.5,
            controlPoints: arcPts,
            nextEdgeIds: [],
          };
          this.state.laneEdges[ringId] = ringEdge;
          ringEdges.push(ringEdge);
        }

        for (let i = 0; i < ringEdges.length; i++) {
          const curr = ringEdges[i];
          const next = ringEdges[(i + 1) % ringEdges.length];
          if (curr && next) {
            curr.nextEdgeIds.push(next.id);
          }
        }

        for (const inc of incoming) {
          const segIdx = armAngles.findIndex((a) => a.segId === inc.segmentId);
          const enterRing = segIdx >= 0 ? ringEdges[segIdx] : ringEdges[0];
          if (enterRing) {
            inc.nextEdgeIds.push(enterRing.id);
          }
        }
        for (const out of outgoing) {
          const segIdx = armAngles.findIndex((a) => a.segId === out.segmentId);
          const exitRing = segIdx >= 0 ? ringEdges[(segIdx - 1 + ringEdges.length) % ringEdges.length] : ringEdges[0];
          if (exitRing) {
            exitRing.nextEdgeIds.push(out.id);
          }
        }
      } else {
        // Degree 2 / 3 / 4: connect each incoming lane to outgoing lanes on other segments.
        for (const inc of incoming) {
          const pIn = inc.controlPoints[inc.controlPoints.length - 1];
          if (!pIn) {
            continue;
          }
          for (const out of outgoing) {
            if (inc.segmentId === out.segmentId) {
              continue;
            }
            const pOut = out.controlPoints[0];
            if (!pOut) {
              continue;
            }
            const connId = `conn_${node.id}_${inc.id}_to_${out.id}`;
            const connPts = sampleQuadBezierArray(pIn, node.position, pOut, 6);
            const connEdge: DirectedLaneEdge = {
              id: connId,
              kind: 'CONNECTOR',
              segmentId: null,
              fromNodeId: node.id,
              toNodeId: node.id,
              laneIndex: 0,
              length: polylineLength(connPts),
              speedLimit: 8.5,
              controlPoints: connPts,
              nextEdgeIds: [out.id],
            };
            this.state.laneEdges[connId] = connEdge;
            inc.nextEdgeIds.push(connId);
          }
        }
      }

      // Degree >= 3: register crosswalk connectors across each connected leg.
      if (node.connectedSegmentIds.length >= 3) {
        for (const segId of node.connectedSegmentIds) {
          const seg = this.state.segments[segId];
          if (!seg) {
            continue;
          }
          const dir = this.getSegmentDirectionAtNode(seg, node.id);
          const nx = -dir.z;
          const nz = dir.x;
          const base = {
            x: node.position.x + dir.x * 5.2,
            z: node.position.z + dir.z * 5.2,
          };
          const pedOffset = getRoadSpec(seg.roadType).pedLaneOffset;
          const cwId = `cw_${node.id}_${segId}`;
          const start = {
            x: base.x + nx * pedOffset,
            z: base.z + nz * pedOffset,
          };
          const end = {
            x: base.x - nx * pedOffset,
            z: base.z - nz * pedOffset,
          };
          this.state.sidewalkEdges[cwId] = {
            id: cwId,
            segmentId: segId,
            fromNodeId: node.id,
            toNodeId: node.id,
            isCrosswalk: true,
            length: pedOffset * 2,
            start,
            end,
            nextEdgeIds: [],
          };
        }
      }
    }

    this.eventBus.emit('road:graphRebuilt', {
      nodeCount: Object.keys(this.state.nodes).length,
      segmentCount: Object.keys(this.state.segments).length,
      edgeCount: Object.keys(this.state.laneEdges).length,
    });
  }

  validateCandidateSegment(
    rawStart: Vec2,
    rawEnd: Vec2,
    controlPoint?: Vec2,
  ): SegmentValidationResult {
    const startSnapNode = this.findClosestNode(rawStart, NODE_SNAP_RADIUS_M);
    const endSnapNode = this.findClosestNode(rawEnd, NODE_SNAP_RADIUS_M);
    const p0 = startSnapNode ? startSnapNode.position : rawStart;
    const p1 = endSnapNode ? endSnapNode.position : rawEnd;

    const chordLen = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    if (chordLen < MIN_ROAD_LENGTH_M) {
      return { valid: false, reason: 'Road too short' };
    }

    const startTarget = controlPoint ?? p1;
    const endTarget = controlPoint ?? p0;
    const sdx = startTarget.x - p0.x;
    const sdz = startTarget.z - p0.z;
    const sLen = Math.hypot(sdx, sdz) || 1;
    const candStartDir = { x: sdx / sLen, z: sdz / sLen };

    const edx = endTarget.x - p1.x;
    const edz = endTarget.z - p1.z;
    const eLen = Math.hypot(edx, edz) || 1;
    const candEndDir = { x: edx / eLen, z: edz / eLen };

    if (startSnapNode && !this.checkNodeAngles(startSnapNode, candStartDir)) {
      return { valid: false, reason: 'Angle too sharp' };
    }
    if (endSnapNode && !this.checkNodeAngles(endSnapNode, candEndDir)) {
      return { valid: false, reason: 'Angle too sharp' };
    }

    if (!startSnapNode) {
      const segHit = this.findClosestSegment(rawStart, NODE_SNAP_RADIUS_M);
      if (segHit && segHit.t > 0.08 && segHit.t < 0.92) {
        if (!this.checkSplitSegmentAngles(segHit.segment, segHit.point, candStartDir)) {
          return { valid: false, reason: 'Angle too sharp' };
        }
      }
    }
    if (!endSnapNode) {
      const segHit = this.findClosestSegment(rawEnd, NODE_SNAP_RADIUS_M);
      if (segHit && segHit.t > 0.08 && segHit.t < 0.92) {
        if (!this.checkSplitSegmentAngles(segHit.segment, segHit.point, candEndDir)) {
          return { valid: false, reason: 'Angle too sharp' };
        }
      }
    }

    return { valid: true };
  }

  private checkNodeAngles(node: RoadNode, candDir: Vec2): boolean {
    for (const segId of node.connectedSegmentIds) {
      const seg = this.state.segments[segId];
      if (!seg) {
        continue;
      }
      const existingDir = this.getSegmentDirectionAtNode(seg, node.id);
      const dot = Math.max(-1, Math.min(1, candDir.x * existingDir.x + candDir.z * existingDir.z));
      const angle = Math.acos(dot);
      if (angle < MIN_CORNER_ANGLE_RAD) {
        return false;
      }
    }
    return true;
  }

  private checkSplitSegmentAngles(seg: RoadSegment, splitPos: Vec2, candDir: Vec2): boolean {
    const startNode = this.state.nodes[seg.startNodeId];
    const endNode = this.state.nodes[seg.endNodeId];
    if (!startNode || !endNode) {
      return true;
    }
    for (const target of [startNode.position, endNode.position]) {
      const dx = target.x - splitPos.x;
      const dz = target.z - splitPos.z;
      const len = Math.hypot(dx, dz) || 1;
      const dir = { x: dx / len, z: dz / len };
      const dot = Math.max(-1, Math.min(1, candDir.x * dir.x + candDir.z * dir.z));
      if (Math.acos(dot) < MIN_CORNER_ANGLE_RAD) {
        return false;
      }
    }
    return true;
  }

  /**
   * Returns unit vector pointing FROM nodeId INTO the given connected segment.
   */
  getSegmentDirectionAtNode(seg: RoadSegment, nodeId: string): Vec2 {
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

  private resolveOrCreateNode(pos: Vec2, dirty: Set<string>): RoadNode {
    const existingNode = this.findClosestNode(pos, NODE_SNAP_RADIUS_M);
    if (existingNode) {
      this.collectNodeAndConnectedChunks(existingNode, dirty);
      return existingNode;
    }

    const segHit = this.findClosestSegment(pos, NODE_SNAP_RADIUS_M);
    if (segHit && segHit.t > 0.08 && segHit.t < 0.92) {
      return this.splitSegmentAtPoint(segHit.segment, segHit.point, segHit.t, dirty);
    }

    const nodeId = nextId('node');
    const node: RoadNode = {
      id: nodeId,
      position: { x: pos.x, z: pos.z },
      connectedSegmentIds: [],
      hasSignal: false,
      isDeadEnd: true,
    };
    this.state.nodes[nodeId] = node;
    dirty.add(chunkKeyForPoint(node.position));
    return node;
  }

  private collectNodeAndConnectedChunks(node: RoadNode, dirty: Set<string>): void {
    dirty.add(chunkKeyForPoint(node.position));
    for (const segId of node.connectedSegmentIds) {
      const seg = this.state.segments[segId];
      if (seg) {
        this.collectSegmentChunkKeys(seg, dirty);
      }
    }
  }

  private deduplicateNearbyNodes(maxDist: number, dirty: Set<string>): void {
    const nodeIds = Object.keys(this.state.nodes);
    for (let i = 0; i < nodeIds.length; i++) {
      const idA = nodeIds[i];
      const nodeA = idA ? this.state.nodes[idA] : undefined;
      if (!nodeA) {
        continue;
      }
      for (let j = i + 1; j < nodeIds.length; j++) {
        const idB = nodeIds[j];
        const nodeB = idB ? this.state.nodes[idB] : undefined;
        if (!nodeB) {
          continue;
        }
        const dist = Math.hypot(nodeB.position.x - nodeA.position.x, nodeB.position.z - nodeA.position.z);
        if (dist > maxDist) {
          continue;
        }

        // Merge nodeB into nodeA
        this.collectNodeAndConnectedChunks(nodeA, dirty);
        this.collectNodeAndConnectedChunks(nodeB, dirty);

        for (const segId of [...nodeB.connectedSegmentIds]) {
          const seg = this.state.segments[segId];
          if (!seg) {
            continue;
          }
          if (seg.startNodeId === nodeB.id) {
            seg.startNodeId = nodeA.id;
          }
          if (seg.endNodeId === nodeB.id) {
            seg.endNodeId = nodeA.id;
          }
          if (seg.startNodeId === seg.endNodeId) {
            delete this.state.segments[seg.id];
            nodeA.connectedSegmentIds = nodeA.connectedSegmentIds.filter((id) => id !== seg.id);
            continue;
          }
          if (!nodeA.connectedSegmentIds.includes(seg.id)) {
            nodeA.connectedSegmentIds.push(seg.id);
          }
        }
        delete this.state.nodes[nodeB.id];
      }
    }
  }

  private splitSegmentAtPoint(
    seg: RoadSegment,
    splitPos: Vec2,
    t: number,
    dirty: Set<string>,
  ): RoadNode {
    const startNode = this.state.nodes[seg.startNodeId];
    const endNode = this.state.nodes[seg.endNodeId];
    this.collectSegmentChunkKeys(seg, dirty);

    const junctionId = nextId('node');
    const junctionNode: RoadNode = {
      id: junctionId,
      position: { x: splitPos.x, z: splitPos.z },
      connectedSegmentIds: [],
      hasSignal: true,
      isDeadEnd: false,
    };
    this.state.nodes[junctionId] = junctionNode;

    // Remove old segment from endpoints.
    delete this.state.segments[seg.id];
    if (startNode) {
      startNode.connectedSegmentIds = startNode.connectedSegmentIds.filter((id) => id !== seg.id);
    }
    if (endNode) {
      endNode.connectedSegmentIds = endNode.connectedSegmentIds.filter((id) => id !== seg.id);
    }

    // Split quadratic Bezier control points via de Casteljau if curved.
    let cpA: Vec2 | undefined;
    let cpB: Vec2 | undefined;
    if (seg.controlPoint && startNode && endNode) {
      cpA = {
        x: (1 - t) * startNode.position.x + t * seg.controlPoint.x,
        z: (1 - t) * startNode.position.z + t * seg.controlPoint.z,
      };
      cpB = {
        x: (1 - t) * seg.controlPoint.x + t * endNode.position.x,
        z: (1 - t) * seg.controlPoint.z + t * endNode.position.z,
      };
    }

    if (startNode) {
      const segAId = nextId('seg');
      const segA: RoadSegment = {
        id: segAId,
        roadType: seg.roadType,
        startNodeId: startNode.id,
        endNodeId: junctionId,
        controlPoint: cpA,
        length: seg.length * t,
        width: seg.width,
        speedLimit: seg.speedLimit,
        laneEdgeIds: [],
        sidewalkEdgeIds: [],
        chunkKey: chunkKeyForPoint(splitPos),
      };
      this.state.segments[segAId] = segA;
      startNode.connectedSegmentIds.push(segAId);
      junctionNode.connectedSegmentIds.push(segAId);
      this.collectSegmentChunkKeys(segA, dirty);
    }

    if (endNode) {
      const segBId = nextId('seg');
      const segB: RoadSegment = {
        id: segBId,
        roadType: seg.roadType,
        startNodeId: junctionId,
        endNodeId: endNode.id,
        controlPoint: cpB,
        length: seg.length * (1 - t),
        width: seg.width,
        speedLimit: seg.speedLimit,
        laneEdgeIds: [],
        sidewalkEdgeIds: [],
        chunkKey: chunkKeyForPoint(splitPos),
      };
      this.state.segments[segBId] = segB;
      junctionNode.connectedSegmentIds.push(segBId);
      endNode.connectedSegmentIds.push(segBId);
      this.collectSegmentChunkKeys(segB, dirty);
    }

    return junctionNode;
  }

  private collectSegmentChunkKeys(seg: RoadSegment, dirty: Set<string>): void {
    dirty.add(seg.chunkKey);
    const startNode = this.state.nodes[seg.startNodeId];
    const endNode = this.state.nodes[seg.endNodeId];
    if (startNode) {
      dirty.add(chunkKeyForPoint(startNode.position));
    }
    if (endNode) {
      dirty.add(chunkKeyForPoint(endNode.position));
    }
  }
}

function pushMapArray<K, V>(map: Map<K, V[]>, key: K, val: V): void {
  let list = map.get(key);
  if (!list) {
    list = [];
    map.set(key, list);
  }
  list.push(val);
}

function polylineLength(pts: Vec2[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (a && b) {
      len += Math.hypot(b.x - a.x, b.z - a.z);
    }
  }
  return len;
}

function sampleQuadBezierArray(p0: Vec2, cp: Vec2, p1: Vec2, steps: number): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i <= steps; i++) {
    out.push(evalQuadBezier(p0, cp, p1, i / steps));
  }
  return out;
}

function findSampleAtDistance(samples: SampledPoint[], dist: number): SampledPoint | null {
  for (const s of samples) {
    if (s.s >= dist) {
      return s;
    }
  }
  return null;
}
