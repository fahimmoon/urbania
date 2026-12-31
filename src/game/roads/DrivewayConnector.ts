import * as THREE from 'three';
import { BUILDING_SPECS } from '../../assets/buildings';
import type { PlacedBuilding } from '../../buildings/BuildingTypes';
import type { CityState } from '../../core/types';
import {
  ROAD_2LANE_CARRIAGEWAY_WIDTH,
  chunkKeyForPoint,
  getRoadSpec,
  sampleSegmentCenterline,
} from '../../roads/RoadGraph';
import { URBANIA_THEME } from '../../theme/UrbaniaTheme';
import { optimizeStaticGroup } from '../utils/StaticBatcher';

const ASPHALT_Y = 0.06;
const SIDEWALK_Y = 0.11;

export interface ActiveDrivewayApron {
  centerX: number;
  centerZ: number;
  dirX: number;
  dirZ: number;
  halfWidth: number;
  length: number;
  roadSegmentId: string;
  chunkKey: string;
}

/**
 * Automatically connects building `drivewayEntries` across adjacent road
 * sidewalks into the carriageway with flared stone curb returns, while
 * exposing spatial clearance queries so road trees/drains/lamps never block gates.
 */
export class DrivewayConnector {
  readonly group = new THREE.Group();
  private readonly aprons: ActiveDrivewayApron[] = [];
  private readonly previousChunkKeys = new Set<string>();

  private readonly asphaltMat: THREE.MeshStandardMaterial;
  private readonly curbMat: THREE.MeshStandardMaterial;
  private readonly whiteLineMat: THREE.MeshStandardMaterial;
  private readonly yellowLineMat: THREE.MeshStandardMaterial;
  private readonly inkMat: THREE.LineBasicMaterial;

  constructor(parentScene: THREE.Scene) {
    this.group.name = 'driveway-connectors';
    parentScene.add(this.group);

    this.asphaltMat = new THREE.MeshStandardMaterial({
      color: URBANIA_THEME.roads.asphalt,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.curbMat = new THREE.MeshStandardMaterial({
      color: 0xddd6c8,
      roughness: 0.88,
      metalness: 0.02,
    });
    this.whiteLineMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.78,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this.yellowLineMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.74,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this.inkMat = new THREE.LineBasicMaterial({
      color: 0x2c2824,
      opacity: 0.65,
      transparent: true,
      depthWrite: false,
    });
  }

  /**
   * Rebuilds all driveway aprons from current buildings and road segments.
   * Returns all chunk keys whose sidewalk props should be refreshed.
   */
  rebuild(buildings: readonly PlacedBuilding[], state: CityState): Set<string> {
    const affectedChunks = new Set<string>(this.previousChunkKeys);
    this.previousChunkKeys.clear();
    this.aprons.length = 0;
    this.clearMeshes();

    const segments = Object.values(state.segments);
    if (buildings.length === 0 || segments.length === 0) {
      return affectedChunks;
    }

    const rawGroup = new THREE.Group();
    const asphaltPos: number[] = [];
    const curbPos: number[] = [];
    const whiteLinePos: number[] = [];
    const yellowLinePos: number[] = [];
    const inkPositions: number[] = [];

    // Pre-sample road segments once for fast closest-point queries
    const sampledSegs = segments.map((seg) => ({
      seg,
      samples: sampleSegmentCenterline(seg, state.nodes, 1.5),
    }));

    for (const building of buildings) {
      const spec = BUILDING_SPECS[building.specId];
      const entries = spec?.drivewayEntries;
      if (!entries || entries.length === 0) {
        continue;
      }

      const cos = Math.cos(building.rotationY);
      const sin = Math.sin(building.rotationY);

      for (const entry of entries) {
        // Transform local gate position & outward direction into world space
        const gx = building.position.x + entry.localX * cos + entry.localZ * sin;
        const gz = building.position.z - entry.localX * sin + entry.localZ * cos;

        const rawDirX = entry.dirX * cos + entry.dirZ * sin;
        const rawDirZ = -entry.dirX * sin + entry.dirZ * cos;
        const dirLen = Math.hypot(rawDirX, rawDirZ) || 1;
        const gdx = rawDirX / dirLen;
        const gdz = rawDirZ / dirLen;

        // Find nearest aligned road segment in front of the gate (up to 18m across grass)
        let bestSegId: string | null = null;
        let bestChunkKey = '';
        let bestSegWidth = 10.0;
        let bestCx = 0;
        let bestCz = 0;
        let bestDist = Infinity;

        for (const { seg, samples } of sampledSegs) {
          if (samples.length < 2) {
            continue;
          }
          const roadHalfW = seg.width * 0.5;
          for (let i = 0; i < samples.length - 1; i++) {
            const a = samples[i]!;
            const b = samples[i + 1]!;
            const abx = b.pos.x - a.pos.x;
            const abz = b.pos.z - a.pos.z;
            const segLen = Math.hypot(abx, abz);
            if (segLen < 1e-4) {
              continue;
            }
            const tx = abx / segLen;
            const tz = abz / segLen;
            // Perpendicular unit normal to road sub-segment
            const nx = -tz;
            const nz = tx;
            const align = Math.abs(gdx * nx + gdz * nz);
            if (align < 0.75) {
              continue;
            }

            // Project origin onto [A, B] with 1.5m endpoint tolerance
            const proj = (gx - a.pos.x) * tx + (gz - a.pos.z) * tz;
            if (proj < -1.5 || proj > segLen + 1.5) {
              continue;
            }
            const clamped = Math.max(0, Math.min(segLen, proj));
            const cx = a.pos.x + tx * clamped;
            const cz = a.pos.z + tz * clamped;

            const dx = cx - gx;
            const dz = cz - gz;
            const distToCenter = dx * gdx + dz * gdz;
            if (distToCenter <= 0) {
              continue;
            }
            const distToSidewalkEdge = distToCenter - roadHalfW;
            if (distToSidewalkEdge < -1.5 || distToSidewalkEdge > 18.0) {
              continue;
            }
            const dist = Math.hypot(dx, dz);
            if (dist < bestDist) {
              bestDist = dist;
              bestSegId = seg.id;
              bestChunkKey = seg.chunkKey;
              bestSegWidth = seg.width;
              bestCx = cx;
              bestCz = cz;
            }
          }
        }

        if (!bestSegId) {
          continue;
        }

        // Direction from gate toward road centerline
        const fwdX = (bestCx - gx) / bestDist;
        const fwdZ = (bestCz - gz) / bestDist;
        const rightX = -fwdZ;
        const rightZ = fwdX;

        const kind = entry.kind ?? 'driveway';
        const roadHalfWidth = bestSegWidth * 0.5;
        const bestSeg = state.segments[bestSegId];
        const roadEdgeDist = bestSeg
          ? getRoadSpec(bestSeg.roadType).carriagewayWidth * 0.5
          : ROAD_2LANE_CARRIAGEWAY_WIDTH * 0.5;

        // Distance from gatePos to road outer sidewalk edge and carriageway edge
        const distToSidewalkOuter = Math.max(0.0, bestDist - roadHalfWidth);
        const distToRoadEdge = Math.max(distToSidewalkOuter + 0.5, bestDist - roadEdgeDist);
        const overlapIntoGate = -0.18;
        const halfW = entry.width * 0.5;

        const pt = (s: number, r: number, y: number): [number, number, number] => [
          gx + fwdX * s + rightX * r,
          y,
          gz + fwdZ * s + rightZ * r,
        ];

        if (kind === 'walkway') {
          // Pedestrian entrance walkway: cream-stone tiled path connecting cleanly to road sidewalk
          const endS = distToSidewalkOuter + 0.35;
          const totalLen = endS - overlapIntoGate;
          this.aprons.push({
            centerX: gx + fwdX * (overlapIntoGate + totalLen * 0.5),
            centerZ: gz + fwdZ * (overlapIntoGate + totalLen * 0.5),
            dirX: fwdX,
            dirZ: fwdZ,
            halfWidth: halfW + 0.15,
            length: totalLen,
            roadSegmentId: bestSegId,
            chunkKey: bestChunkKey,
          });
          affectedChunks.add(bestChunkKey);
          this.previousChunkKeys.add(bestChunkKey);
          const gateChunk = chunkKeyForPoint({ x: gx, z: gz });
          affectedChunks.add(gateChunk);
          this.previousChunkKeys.add(gateChunk);

          const w00 = pt(overlapIntoGate, -halfW, 0.048);
          const w01 = pt(overlapIntoGate, halfW, 0.048);
          const w10 = pt(endS, -halfW, SIDEWALK_Y + 0.008);
          const w11 = pt(endS, halfW, SIDEWALK_Y + 0.008);
          pushQuadCCW(curbPos, w00, w01, w11, w10);
          pushLine(inkPositions, w00, w10);
          pushLine(inkPositions, w01, w11);
          continue;
        }

        const overlapIntoRoad = distToRoadEdge + 0.25;
        const totalLen = overlapIntoRoad - overlapIntoGate;
        const hasFillet = (entry.filletRadius ?? 0) > 0.6;
        const flareExtra = hasFillet ? entry.filletRadius! : 0.55;

        this.aprons.push({
          centerX: gx + fwdX * (overlapIntoGate + totalLen * 0.5),
          centerZ: gz + fwdZ * (overlapIntoGate + totalLen * 0.5),
          dirX: fwdX,
          dirZ: fwdZ,
          halfWidth: halfW + (hasFillet ? flareExtra : 0.25),
          length: totalLen,
          roadSegmentId: bestSegId,
          chunkKey: bestChunkKey,
        });

        affectedChunks.add(bestChunkKey);
        this.previousChunkKeys.add(bestChunkKey);
        const gateChunk = chunkKeyForPoint({ x: gx, z: gz });
        affectedChunks.add(gateChunk);
        this.previousChunkKeys.add(gateChunk);

        // Keep apron strictly above sidewalk (SIDEWALK_Y + 0.014) across the entire sidewalk width,
        // then drop cleanly onto the road carriageway outside the curb line.
        const flareStart = Math.max(
          distToSidewalkOuter,
          distToRoadEdge - (hasFillet ? flareExtra : 0.55),
        );
        const sStations = [
          { s: overlapIntoGate, y: 0.062, hw: halfW },
          ...(distToSidewalkOuter > 0.08
            ? [{ s: distToSidewalkOuter, y: SIDEWALK_Y + 0.014, hw: halfW }]
            : []),
          ...(flareStart > distToSidewalkOuter + 0.05
            ? [{ s: flareStart, y: SIDEWALK_Y + 0.014, hw: halfW }]
            : []),
          ...(hasFillet
            ? [{ s: distToRoadEdge, y: ASPHALT_Y + 0.008, hw: halfW }]
            : [{ s: distToRoadEdge, y: SIDEWALK_Y + 0.014, hw: halfW + flareExtra }]),
          { s: overlapIntoRoad, y: ASPHALT_Y + 0.005, hw: hasFillet ? halfW : halfW + flareExtra },
        ];

        for (let i = 0; i < sStations.length - 1; i++) {
          const a = sStations[i]!;
          const b = sStations[i + 1]!;
          const p00 = pt(a.s, -a.hw, a.y);
          const p01 = pt(a.s, a.hw, a.y);
          const p10 = pt(b.s, -b.hw, b.y);
          const p11 = pt(b.s, b.hw, b.y);
          pushQuadCCW(asphaltPos, p00, p01, p11, p10);
        }

        // Sloped cream-stone curb returns flanking the apron across the sidewalk
        const curbW = 0.22;
        if (hasFillet) {
          // Smooth multi-segment quarter-circle asphalt turnout fillets + curved curb returns
          const arcSteps = 10;
          const sFilletStart = Math.max(overlapIntoGate, distToRoadEdge - flareExtra);
          const R = Math.max(0.8, distToRoadEdge - sFilletStart);
          const yFillet = ASPHALT_Y + 0.008;
          for (const side of [-1, 1] as const) {
            const innerPt = pt(sFilletStart, side * halfW, yFillet);
            const roadCorner = pt(distToRoadEdge, side * halfW, yFillet);
            for (let i = 0; i < arcSteps; i++) {
              const t0 = (i / arcSteps) * (Math.PI * 0.5);
              const t1 = ((i + 1) / arcSteps) * (Math.PI * 0.5);
              const s0 = sFilletStart + R * Math.sin(t0);
              const r0 = side * (halfW + R * (1 - Math.cos(t0)));
              const s1 = sFilletStart + R * Math.sin(t1);
              const r1 = side * (halfW + R * (1 - Math.cos(t1)));
              const a0 = pt(s0, r0, yFillet);
              const a1 = pt(s1, r1, yFillet);
              if (side > 0) {
                pushQuadCCW(asphaltPos, roadCorner, a0, a1, roadCorner);
              } else {
                pushQuadCCW(asphaltPos, roadCorner, a1, a0, roadCorner);
              }

              // Curved raised concrete curb return
              const o0 = pt(s0, r0 + side * curbW, SIDEWALK_Y + 0.015);
              const o1 = pt(s1, r1 + side * curbW, SIDEWALK_Y + 0.015);
              if (side > 0) {
                pushQuadCCW(curbPos, a0, o0, o1, a1);
              } else {
                pushQuadCCW(curbPos, o0, a0, a1, o1);
              }
              pushLine(inkPositions, a0, a1);
              pushLine(inkPositions, o0, o1);
            }
            pushLine(inkPositions, innerPt, pt(sFilletStart, side * (halfW + curbW), SIDEWALK_Y + 0.015));
          }
        } else {
          const curbStartS = Math.max(overlapIntoGate, distToSidewalkOuter - 0.1);
          const curbMidS = flareStart;
          const curbEndS = distToRoadEdge;
          const curbStartY = SIDEWALK_Y + 0.015;
          const curbMidY = SIDEWALK_Y + 0.014;
          const curbEndY = ASPHALT_Y + 0.012;

          for (const side of [-1, 1]) {
            const c0In = pt(curbStartS, side * halfW, curbStartY);
            const c0Out = pt(curbStartS, side * (halfW + curbW), curbStartY);
            const c1In = pt(curbMidS, side * halfW, curbMidY);
            const c1Out = pt(curbMidS, side * (halfW + curbW), curbMidY);
            const c2In = pt(curbEndS, side * (halfW + flareExtra), curbEndY);
            const c2Out = pt(curbEndS, side * (halfW + flareExtra + curbW), curbEndY);

            if (side > 0) {
              pushQuadCCW(curbPos, c0In, c0Out, c1Out, c1In);
              pushQuadCCW(curbPos, c1In, c1Out, c2Out, c2In);
            } else {
              pushQuadCCW(curbPos, c0Out, c0In, c1In, c1Out);
              pushQuadCCW(curbPos, c1Out, c1In, c2In, c2Out);
            }

            pushLine(inkPositions, c0In, c1In);
            pushLine(inkPositions, c1In, c2In);
            pushLine(inkPositions, c0Out, c1Out);
            pushLine(inkPositions, c1Out, c2Out);
            pushLine(inkPositions, c0In, c0Out);
            pushLine(inkPositions, c2In, c2Out);
          }
        }

        // Solid white edge lines + dashed yellow centerline for VIP marked slip-roads
        if (entry.markedSlipRoad) {
          const lineY = Math.max(SIDEWALK_Y + 0.018, ASPHALT_Y + 0.016);
          const sEnd = distToRoadEdge - 0.5;
          for (const side of [-1, 1] as const) {
            const rOff = side * (halfW - 0.34);
            pushQuadCCW(
              whiteLinePos,
              pt(overlapIntoGate, rOff - 0.07, lineY),
              pt(overlapIntoGate, rOff + 0.07, lineY),
              pt(sEnd, rOff + 0.07, lineY),
              pt(sEnd, rOff - 0.07, lineY),
            );
          }
          for (let s = overlapIntoGate + 0.4; s < sEnd; s += 2.7) {
            const segEnd = Math.min(s + 1.5, sEnd);
            pushQuadCCW(
              yellowLinePos,
              pt(s, -0.07, lineY),
              pt(s, 0.07, lineY),
              pt(segEnd, 0.07, lineY),
              pt(segEnd, -0.07, lineY),
            );
          }
        }
      }
    }

    if (asphaltPos.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(asphaltPos, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.asphaltMat);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      rawGroup.add(mesh);
    }

    if (curbPos.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.curbMat);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      rawGroup.add(mesh);
    }

    if (whiteLinePos.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(whiteLinePos, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.whiteLineMat);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      rawGroup.add(mesh);
    }

    if (yellowLinePos.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(yellowLinePos, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.yellowLineMat);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      rawGroup.add(mesh);
    }

    if (rawGroup.children.length > 0) {
      const batched = optimizeStaticGroup(rawGroup);
      rawGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      this.group.add(batched);
    }

    if (inkPositions.length > 0) {
      const inkGeo = new THREE.BufferGeometry();
      inkGeo.setAttribute('position', new THREE.Float32BufferAttribute(inkPositions, 3));
      const lines = new THREE.LineSegments(inkGeo, this.inkMat);
      lines.castShadow = false;
      this.group.add(lines);
    }

    return affectedChunks;
  }

  /**
   * Fast spatial query checking if a sidewalk prop at (worldX, worldZ) falls
   * within `apronHalfWidth + extraMargin` of any active driveway apron corridor.
   */
  isBlockedByDriveway(worldX: number, worldZ: number, extraMargin: number): boolean {
    for (let i = 0; i < this.aprons.length; i++) {
      const apron = this.aprons[i]!;
      const dx = worldX - apron.centerX;
      const dz = worldZ - apron.centerZ;
      const alongDir = dx * apron.dirX + dz * apron.dirZ;
      const alongWidth = Math.abs(-dx * apron.dirZ + dz * apron.dirX);
      if (
        alongWidth <= apron.halfWidth + extraMargin &&
        Math.abs(alongDir) <= apron.length * 0.5 + 2.5 + extraMargin
      ) {
        return true;
      }
    }
    return false;
  }

  private clearMeshes(): void {
    for (let i = this.group.children.length - 1; i >= 0; i--) {
      const child = this.group.children[i];
      if (!child) continue;
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
        }
      });
      child.removeFromParent();
    }
  }

  dispose(): void {
    this.clearMeshes();
    this.group.removeFromParent();
    this.asphaltMat.dispose();
    this.curbMat.dispose();
    this.whiteLineMat.dispose();
    this.yellowLineMat.dispose();
    this.inkMat.dispose();
    this.aprons.length = 0;
  }
}

function pushQuadCCW(
  buf: number[],
  p00: [number, number, number],
  p01: [number, number, number],
  p11: [number, number, number],
  p10: [number, number, number],
): void {
  buf.push(
    p00[0], p00[1], p00[2],
    p01[0], p01[1], p01[2],
    p11[0], p11[1], p11[2],
    p00[0], p00[1], p00[2],
    p11[0], p11[1], p11[2],
    p10[0], p10[1], p10[2],
  );
}

function pushLine(
  buf: number[],
  a: [number, number, number],
  b: [number, number, number],
): void {
  buf.push(a[0], a[1], a[2], b[0], b[1], b[2]);
}
