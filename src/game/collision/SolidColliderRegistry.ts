import type * as THREE from 'three';
import type { PlacedBuilding } from '../../buildings/BuildingTypes';
import type { Vec2 } from '../../core/types';
import { ROAD_2LANE_TOTAL_WIDTH, evalQuadBezier, evalQuadBezierTangent } from '../../roads/RoadGraph';

export interface SolidBox3D {
  id: string;
  buildingId: string;
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  minY: number;
  maxY: number;
  cosY: number;
  sinY: number;
  cameraSolid?: boolean;
}

export interface SolidCylinder2D {
  id: string;
  buildingId: string;
  cx: number;
  cz: number;
  radius: number;
}

export interface LotBox2D {
  buildingId: string;
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  rotY: number;
  cosY: number;
  sinY: number;
}

interface LocalBoxSpec {
  suffix: string;
  lx: number;
  lz: number;
  halfW: number;
  halfD: number;
  minY: number;
  maxY: number;
  cameraSolid?: boolean;
}

interface LocalCylinderSpec {
  suffix: string;
  lx: number;
  lz: number;
  radius: number;
}

export const WHITE_HOUSE_LOCAL_CYLINDERS: readonly LocalCylinderSpec[] = [
  // South Portico semicircular drum + curved twin stairs (+0.35m margin)
  { suffix: 'south_portico', lx: 0, lz: -5.3, radius: 5.25 },
  // Oval Office curved bay
  { suffix: 'oval_office', lx: 25.9, lz: -2.2, radius: 3.1 },
  // North Lawn Fountain
  { suffix: 'north_fountain', lx: 0, lz: 18.6, radius: 3.4 },
  // Southeast Fountain Plaza basin
  { suffix: 'se_fountain', lx: -26.5, lz: -18.5, radius: 3.0 },
  // Children's Garden Pond (SW corner)
  { suffix: 'childrens_pond', lx: 31.5, lz: -21.0, radius: 2.4 },
];

export const WHITE_HOUSE_COMPOUND_BOXES: readonly LocalBoxSpec[] = [
  // Main Executive Residence + North/South Porticos
  { suffix: 'residence', lx: 0, lz: 0, halfW: 9.2, halfD: 5.8, minY: 0, maxY: 11.4 },
  // North Portico plinth & Ionic columns
  { suffix: 'north_portico', lx: 0, lz: 9.5, halfW: 4.1, halfD: 0.65, minY: 0, maxY: 8.5 },
  // West Wing & West Colonnade
  { suffix: 'west_wing', lx: 20.5, lz: 0.4, halfW: 11.2, halfD: 4.8, minY: 0, maxY: 5.6 },
  // East Wing & East Colonnade
  { suffix: 'east_wing', lx: -20.5, lz: 0.4, halfW: 11.2, halfD: 4.8, minY: 0, maxY: 5.6 },
  // North-East Security Command Pavilion
  { suffix: 'ne_pavilion', lx: -31.8, lz: 21.8, halfW: 3.4, halfD: 2.8, minY: 0, maxY: 4.2 },
  // North-West Covered Parking Pavilion
  { suffix: 'nw_pavilion', lx: 31.8, lz: 21.8, halfW: 4.2, halfD: 3.0, minY: 0, maxY: 4.2 },
  // Southwest Tennis Pavilion & Tennis Court enclosure
  { suffix: 'tennis_pavilion', lx: -24.5, lz: -18.5, halfW: 2.8, halfD: 2.4, minY: 0, maxY: 3.8 },
  { suffix: 'tennis_court', lx: 24.5, lz: -14.5, halfW: 4.8, halfD: 7.5, minY: 0, maxY: 3.0, cameraSolid: false },
  // Rose Garden & Jacqueline Kennedy Garden walls/pergola
  { suffix: 'rose_garden', lx: 15.0, lz: -5.0, halfW: 4.5, halfD: 3.2, minY: 0, maxY: 2.8, cameraSolid: false },
  { suffix: 'kennedy_garden', lx: -15.0, lz: -5.0, halfW: 4.5, halfD: 3.2, minY: 0, maxY: 2.8, cameraSolid: false },
  // Presidential Memorial Exedra & Reflecting Pool
  { suffix: 'memorial_courtyard', lx: -26.5, lz: -9.5, halfW: 4.8, halfD: 3.6, minY: 0, maxY: 3.2, cameraSolid: false },
  // Guardhouses (NW, NE, West, East)
  { suffix: 'gh_nw', lx: 25.7, lz: 25.6, halfW: 1.1, halfD: 1.2, minY: 0, maxY: 3.0, cameraSolid: false },
  { suffix: 'gh_ne', lx: -25.7, lz: 25.6, halfW: 1.1, halfD: 1.2, minY: 0, maxY: 3.0, cameraSolid: false },
  { suffix: 'gh_west', lx: 36.3, lz: 7.8, halfW: 1.3, halfD: 1.6, minY: 0, maxY: 3.0, cameraSolid: false },
  { suffix: 'gh_east', lx: -36.8, lz: 15.2, halfW: 1.2, halfD: 1.4, minY: 0, maxY: 3.0, cameraSolid: false },
  // Southwest & Southeast Corner Watchtowers
  { suffix: 'sw_tower', lx: 35.8, lz: -24.8, halfW: 1.8, halfD: 1.8, minY: 0, maxY: 6.2 },
  { suffix: 'se_tower', lx: -35.8, lz: -24.8, halfW: 1.8, halfD: 1.8, minY: 0, maxY: 6.2 },
  // Perimeter Fence Walls
  { suffix: 'fence_south', lx: 0, lz: -27.4, halfW: 38.6, halfD: 0.35, minY: 0, maxY: 3.2, cameraSolid: false },
  { suffix: 'fence_west', lx: 38.4, lz: 0, halfW: 0.35, halfD: 27.6, minY: 0, maxY: 3.2, cameraSolid: false },
  { suffix: 'fence_east', lx: -38.4, lz: 0, halfW: 0.35, halfD: 27.6, minY: 0, maxY: 3.2, cameraSolid: false },
  { suffix: 'fence_north_mid', lx: 0, lz: 27.4, halfW: 20.8, halfD: 0.35, minY: 0, maxY: 3.2, cameraSolid: false },
  // Parked Vehicles (The Beast, Marine One, Secret Service Suburbans)
  { suffix: 'the_beast', lx: 25.9, lz: 9.4, halfW: 1.0, halfD: 2.6, minY: 0, maxY: 1.6, cameraSolid: false },
  { suffix: 'marine_one', lx: 0, lz: -16.8, halfW: 1.6, halfD: 4.3, minY: 0, maxY: 3.2, cameraSolid: false },
  { suffix: 'suburbans_erv', lx: -32.0, lz: 15.7, halfW: 2.4, halfD: 2.3, minY: 0, maxY: 1.9, cameraSolid: false },
];

export const EEOB_COMPOUND_BOXES: readonly LocalBoxSpec[] = [
  { suffix: 'front_wing', lx: 0, lz: 13.9, halfW: 25.2, halfD: 3.2, minY: 0, maxY: 16.5 },
  { suffix: 'rear_wing', lx: 0, lz: -13.9, halfW: 25.2, halfD: 3.2, minY: 0, maxY: 16.5 },
  { suffix: 'west_wing', lx: -21.9, lz: 0, halfW: 3.2, halfD: 10.8, minY: 0, maxY: 16.5 },
  { suffix: 'east_wing', lx: 21.9, lz: 0, halfW: 3.2, halfD: 10.8, minY: 0, maxY: 16.5 },
  { suffix: 'center_spine', lx: 0, lz: 0, halfW: 3.4, halfD: 10.8, minY: 0, maxY: 16.5 },
  { suffix: 'sec_pavilion', lx: -19.2, lz: 19.5, halfW: 2.6, halfD: 1.7, minY: 0, maxY: 3.0 },
];

/**
 * Lightweight, zero-allocation 3D OBB collision registry for solid buildings,
 * camera anti-clipping, road/building placement blocking, and agent obstacle queries.
 */
export class SolidColliderRegistry {
  readonly boxes: SolidBox3D[] = [];
  readonly cylinders: SolidCylinder2D[] = [];
  readonly lotBoxes: LotBox2D[] = [];

  registerBuilding(building: PlacedBuilding): void {
    this.unregisterBuilding(building.id);

    const cosY = Math.cos(building.rotationY);
    const sinY = Math.sin(building.rotationY);

    this.lotBoxes.push({
      buildingId: building.id,
      cx: building.position.x,
      cz: building.position.z,
      halfW: building.lotWidth * 0.5,
      halfD: building.lotDepth * 0.5,
      rotY: building.rotationY,
      cosY,
      sinY,
    });

    if (building.specId === 'civic_airport_terminal_01') {
      // Register ONLY the terminal hall + rear concourse as solid 3D boxes so aircraft
      // can park freely on the airside apron, taxiways, and runway!
      const boxes: Array<{ lx: number; lz: number; hw: number; hd: number; maxY: number }> = [
        { lx: 0, lz: 17.5, hw: 23.2, hd: 5.8, maxY: 14.2 },
        { lx: 0, lz: 8.0, hw: 21.6, hd: 3.6, maxY: 7.6 },
      ];
      for (let i = 0; i < boxes.length; i++) {
        const spec = boxes[i]!;
        this.boxes.push({
          id: `${building.id}_term_${i}`,
          buildingId: building.id,
          cx: building.position.x + spec.lx * cosY + spec.lz * sinY,
          cz: building.position.z - spec.lx * sinY + spec.lz * cosY,
          halfW: spec.hw,
          halfD: spec.hd,
          minY: 0,
          maxY: spec.maxY,
          cosY,
          sinY,
          cameraSolid: true,
        });
      }
      return;
    }

    if (building.specId === 'civic_blair_house_01') {
      this.boxes.push({
        id: `${building.id}_blair_main`,
        buildingId: building.id,
        cx: building.position.x,
        cz: building.position.z,
        halfW: 17.8,
        halfD: 12.8,
        minY: 0,
        maxY: 12.5,
        cosY,
        sinY,
        cameraSolid: true,
      });
      return;
    }

    if (building.specId === 'civic_eeob_01') {
      for (const spec of EEOB_COMPOUND_BOXES) {
        this.boxes.push({
          id: `${building.id}_${spec.suffix}`,
          buildingId: building.id,
          cx: building.position.x + spec.lx * cosY + spec.lz * sinY,
          cz: building.position.z - spec.lx * sinY + spec.lz * cosY,
          halfW: spec.halfW,
          halfD: spec.halfD,
          minY: spec.minY,
          maxY: spec.maxY,
          cosY,
          sinY,
          cameraSolid: true,
        });
      }
      return;
    }

    if (building.specId === 'civic_town_hall_01') {
      for (const spec of WHITE_HOUSE_COMPOUND_BOXES) {
        this.boxes.push({
          id: `${building.id}_${spec.suffix}`,
          buildingId: building.id,
          cx: building.position.x + spec.lx * cosY + spec.lz * sinY,
          cz: building.position.z - spec.lx * sinY + spec.lz * cosY,
          halfW: spec.halfW,
          halfD: spec.halfD,
          minY: spec.minY,
          maxY: spec.maxY,
          cosY,
          sinY,
          cameraSolid: spec.cameraSolid ?? true,
        });
      }
      for (const cyl of WHITE_HOUSE_LOCAL_CYLINDERS) {
        this.cylinders.push({
          id: `${building.id}_${cyl.suffix}`,
          buildingId: building.id,
          cx: building.position.x + cyl.lx * cosY + cyl.lz * sinY,
          cz: building.position.z - cyl.lx * sinY + cyl.lz * cosY,
          radius: cyl.radius,
        });
      }
      return;
    }

    this.boxes.push({
      id: `${building.id}_main`,
      buildingId: building.id,
      cx: building.position.x,
      cz: building.position.z,
      halfW: building.lotWidth * 0.5,
      halfD: building.lotDepth * 0.5,
      minY: 0,
      maxY: 6.2,
      cosY,
      sinY,
    });
  }

  unregisterBuilding(buildingId: string): void {
    for (let i = this.boxes.length - 1; i >= 0; i--) {
      if (this.boxes[i]!.buildingId === buildingId) {
        this.boxes.splice(i, 1);
      }
    }
    for (let i = this.cylinders.length - 1; i >= 0; i--) {
      if (this.cylinders[i]!.buildingId === buildingId) {
        this.cylinders.splice(i, 1);
      }
    }
    for (let i = this.lotBoxes.length - 1; i >= 0; i--) {
      if (this.lotBoxes[i]!.buildingId === buildingId) {
        this.lotBoxes.splice(i, 1);
      }
    }
  }

  addBox(box: SolidBox3D): void {
    this.boxes.push(box);
  }

  removeBoxById(id: string): void {
    for (let i = this.boxes.length - 1; i >= 0; i--) {
      if (this.boxes[i]!.id === id) {
        this.boxes.splice(i, 1);
      }
    }
  }

  /**
   * Enforces ground clearance and pushes `pos` cleanly outside any intersecting
   * solid 3D building volume in place with zero heap allocations.
   */
  resolveCameraPosition(pos: THREE.Vector3, _target: THREE.Vector3, margin = 0.65): void {
    if (pos.y < 1.15) {
      pos.y = 1.15;
    }

    for (let i = 0; i < this.boxes.length; i++) {
      const box = this.boxes[i]!;
      if (box.cameraSolid === false) {
        continue;
      }
      const dx = pos.x - box.cx;
      const dz = pos.z - box.cz;
      const lx = dx * box.cosY - dz * box.sinY;
      const lz = dx * box.sinY + dz * box.cosY;

      const ex = box.halfW + margin;
      const ez = box.halfD + margin;
      const topY = box.maxY + margin;
      const botY = box.minY - margin;

      if (Math.abs(lx) < ex && Math.abs(lz) < ez && pos.y < topY && pos.y > botY) {
        const penX = ex - Math.abs(lx);
        const penZ = ez - Math.abs(lz);
        const penY = topY - pos.y;

        if (penY <= penX && penY <= penZ) {
          pos.y = topY;
        } else if (penX <= penZ) {
          const newLx = lx >= 0 ? ex : -ex;
          pos.x = box.cx + newLx * box.cosY + lz * box.sinY;
          pos.z = box.cz - newLx * box.sinY + lz * box.cosY;
        } else {
          const newLz = lz >= 0 ? ez : -ez;
          pos.x = box.cx + lx * box.cosY + newLz * box.sinY;
          pos.z = box.cz - lx * box.sinY + newLz * box.cosY;
        }
      }
    }
  }

  /**
   * 2D SAT overlap test against all registered solid 3D boxes (walls/buildings).
   */
  overlapsAnyBox2D(
    cx: number,
    cz: number,
    rotY: number,
    halfW: number,
    halfD: number,
  ): boolean {
    const cosA = Math.cos(rotY);
    const sinA = Math.sin(rotY);
    for (let i = 0; i < this.boxes.length; i++) {
      const box = this.boxes[i]!;
      if (
        satOverlap2D(
          cx,
          cz,
          cosA,
          sinA,
          halfW,
          halfD,
          box.cx,
          box.cz,
          box.cosY,
          box.sinY,
          box.halfW,
          box.halfD,
        )
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * 2D SAT overlap test against all registered building lot footprints.
   */
  overlapsAnyLot2D(
    cx: number,
    cz: number,
    rotY: number,
    halfW: number,
    halfD: number,
  ): boolean {
    const cosA = Math.cos(rotY);
    const sinA = Math.sin(rotY);
    for (let i = 0; i < this.lotBoxes.length; i++) {
      const lot = this.lotBoxes[i]!;
      if (
        satOverlap2D(
          cx,
          cz,
          cosA,
          sinA,
          halfW,
          halfD,
          lot.cx,
          lot.cz,
          lot.cosY,
          lot.sinY,
          lot.halfW + 0.075,
          lot.halfD + 0.075,
        )
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Tests a candidate straight or curved road ribbon against all registered building lots.
   */
  overlapsRoadRibbon(
    p0: Vec2,
    p1: Vec2,
    cp?: Vec2,
    roadHalfW = ROAD_2LANE_TOTAL_WIDTH * 0.5,
  ): boolean {
    if (this.lotBoxes.length === 0) {
      return false;
    }
    const chord = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    if (chord < 0.2) {
      return false;
    }

    const steps = cp ? 16 : Math.max(4, Math.ceil(chord / 4.0));
    const stepLen = chord / steps;
    const segHalfD = Math.max(0.5, stepLen * 0.5);
    const testHalfW = roadHalfW - 0.15;

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const pt = cp
        ? evalQuadBezier(p0, cp, p1, t)
        : { x: p0.x + (p1.x - p0.x) * t, z: p0.z + (p1.z - p0.z) * t };
      const tan = cp
        ? evalQuadBezierTangent(p0, cp, p1, t)
        : { x: (p1.x - p0.x) / chord, z: (p1.z - p0.z) / chord };
      const rotY = Math.atan2(tan.x, tan.z);
      if (this.overlapsAnyLot2D(pt.x, pt.z, rotY, testHalfW, segHalfD)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Checks whether a 2D point + radius lies inside any solid 3D building volume or cylinder.
   */
  containsPoint2D(x: number, z: number, radius = 0.35): boolean {
    for (let i = 0; i < this.boxes.length; i++) {
      const box = this.boxes[i]!;
      const dx = x - box.cx;
      const dz = z - box.cz;
      const lx = dx * box.cosY - dz * box.sinY;
      const lz = dx * box.sinY + dz * box.cosY;
      if (Math.abs(lx) < box.halfW + radius && Math.abs(lz) < box.halfD + radius) {
        return true;
      }
    }
    for (let i = 0; i < this.cylinders.length; i++) {
      const cyl = this.cylinders[i]!;
      const rSum = cyl.radius + radius;
      const dx = x - cyl.cx;
      const dz = z - cyl.cz;
      if (dx * dx + dz * dz < rSum * rSum) {
        return true;
      }
    }
    return false;
  }

  /**
   * Pushes a moving 2D circle agent cleanly outside every overlapping SolidBox3D
   * and SolidCylinder2D in 2 iterative passes (zero per-frame allocations).
   */
  resolveCircle2D(pos: { x: number; z: number }, radius = 0.45): boolean {
    let pushed = false;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.boxes.length; i++) {
        const box = this.boxes[i]!;
        const dx = pos.x - box.cx;
        const dz = pos.z - box.cz;
        const lx = dx * box.cosY - dz * box.sinY;
        const lz = dx * box.sinY + dz * box.cosY;
        const ex = box.halfW + radius;
        const ez = box.halfD + radius;
        if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
          const penX = ex - Math.abs(lx);
          const penZ = ez - Math.abs(lz);
          if (penX <= penZ) {
            const newLx = lx >= 0 ? ex : -ex;
            pos.x = box.cx + newLx * box.cosY + lz * box.sinY;
            pos.z = box.cz - newLx * box.sinY + lz * box.cosY;
          } else {
            const newLz = lz >= 0 ? ez : -ez;
            pos.x = box.cx + lx * box.cosY + newLz * box.sinY;
            pos.z = box.cz - lx * box.sinY + newLz * box.cosY;
          }
          pushed = true;
        }
      }
      for (let i = 0; i < this.cylinders.length; i++) {
        const cyl = this.cylinders[i]!;
        const dx = pos.x - cyl.cx;
        const dz = pos.z - cyl.cz;
        const distSq = dx * dx + dz * dz;
        const rSum = cyl.radius + radius;
        if (distSq < rSum * rSum) {
          const dist = Math.sqrt(distSq) || 1e-4;
          const inv = rSum / dist;
          pos.x = cyl.cx + dx * inv;
          pos.z = cyl.cz + dz * inv;
          pushed = true;
        }
      }
    }
    return pushed;
  }

  clear(): void {
    this.boxes.length = 0;
    this.cylinders.length = 0;
    this.lotBoxes.length = 0;
  }
}

/**
 * Zero-allocation local-space 2-pass collision resolver for White House NPCs/guards
 * against all compound boxes and curved cylinders.
 */
export function resolveWhiteHouseLocalCircle2D(
  pos: { x: number; z: number },
  radius = 0.45,
): boolean {
  let pushed = false;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < WHITE_HOUSE_COMPOUND_BOXES.length; i++) {
      const box = WHITE_HOUSE_COMPOUND_BOXES[i]!;
      const lx = pos.x - box.lx;
      const lz = pos.z - box.lz;
      const ex = box.halfW + radius;
      const ez = box.halfD + radius;
      if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
        const penX = ex - Math.abs(lx);
        const penZ = ez - Math.abs(lz);
        if (penX <= penZ) {
          pos.x = box.lx + (lx >= 0 ? ex : -ex);
        } else {
          pos.z = box.lz + (lz >= 0 ? ez : -ez);
        }
        pushed = true;
      }
    }
    for (let i = 0; i < WHITE_HOUSE_LOCAL_CYLINDERS.length; i++) {
      const cyl = WHITE_HOUSE_LOCAL_CYLINDERS[i]!;
      const dx = pos.x - cyl.lx;
      const dz = pos.z - cyl.lz;
      const distSq = dx * dx + dz * dz;
      const rSum = cyl.radius + radius;
      if (distSq < rSum * rSum) {
        const dist = Math.sqrt(distSq) || 1e-4;
        const inv = rSum / dist;
        pos.x = cyl.lx + dx * inv;
        pos.z = cyl.lz + dz * inv;
        pushed = true;
      }
    }
  }
  return pushed;
}

function satOverlap2D(
  ax: number,
  az: number,
  cosA: number,
  sinA: number,
  hwA: number,
  hdA: number,
  bx: number,
  bz: number,
  cosB: number,
  sinB: number,
  hwB: number,
  hdB: number,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;

  // 4 separating axes: A_x, A_z, B_x, B_z
  const a0x = cosA;
  const a0z = -sinA;
  const a1x = sinA;
  const a1z = cosA;
  const b0x = cosB;
  const b0z = -sinB;
  const b1x = sinB;
  const b1z = cosB;

  const axes: readonly [number, number][] = [
    [a0x, a0z],
    [a1x, a1z],
    [b0x, b0z],
    [b1x, b1z],
  ];

  for (let i = 0; i < 4; i++) {
    const axis = axes[i]!;
    const ux = axis[0];
    const uz = axis[1];
    const dist = Math.abs(dx * ux + dz * uz);
    const projA = hwA * Math.abs(a0x * ux + a0z * uz) + hdA * Math.abs(a1x * ux + a1z * uz);
    const projB = hwB * Math.abs(b0x * ux + b0z * uz) + hdB * Math.abs(b1x * ux + b1z * uz);
    if (dist >= projA + projB) {
      return false;
    }
  }
  return true;
}
