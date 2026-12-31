/**
 * Pure, zero-Three.js plain-object TypeScript contracts for Urbania.
 * All simulation state is decoupled from rendering and trivially serializable.
 */

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Shared lifecycle contract for engine and simulation modules. */
export interface LifecycleModule {
  init(): void;
  update(dt: number): void;
  dispose(): void;
}

// ============================================================================
// Road & Lane Graph Contracts
// ============================================================================

export type RoadType = 'road_2lane' | 'road_4lane' | 'road_one_way_01' | 'road_internal_campus';

export type SignalPhase = 'NS_GREEN' | 'NS_YELLOW' | 'EW_GREEN' | 'EW_YELLOW' | 'ALL_RED';

export interface RoadNode {
  id: string;
  position: Vec2;
  connectedSegmentIds: string[];
  hasSignal: boolean;
  isDeadEnd: boolean;
}

export interface RoadSegment {
  id: string;
  roadType: RoadType;
  directionSign?: 1 | -1;
  startNodeId: string;
  endNodeId: string;
  controlPoint?: Vec2;
  length: number;
  width: number;
  speedLimit: number;
  laneEdgeIds: string[];
  sidewalkEdgeIds: string[];
  chunkKey: string;
}

export type LaneEdgeKind = 'TRAVEL' | 'CONNECTOR' | 'UTURN';

export interface DirectedLaneEdge {
  id: string;
  kind: LaneEdgeKind;
  segmentId: string | null;
  fromNodeId: string;
  toNodeId: string;
  laneIndex: number;
  length: number;
  speedLimit: number;
  controlPoints: Vec2[];
  nextEdgeIds: string[];
}

export interface SidewalkEdge {
  id: string;
  segmentId: string | null;
  fromNodeId: string;
  toNodeId: string;
  isCrosswalk: boolean;
  length: number;
  start: Vec2;
  end: Vec2;
  nextEdgeIds: string[];
}

export interface IntersectionSignalState {
  nodeId: string;
  phase: SignalPhase;
  elapsedSec: number;
  greenDurationSec: number;
  yellowDurationSec: number;
}

// ============================================================================
// Building & Lot Contracts
// ============================================================================

export type BuildingCategory =
  | 'RESIDENTIAL'
  | 'COMMERCIAL'
  | 'POLICE'
  | 'FIRE'
  | 'HOSPITAL'
  | 'CIVIC';

export type BuildingLevel = 1 | 2 | 3;

export interface BuildingCatalogEntry {
  id: string;
  name: string;
  category: BuildingCategory;
  footprintWidth: number;
  footprintDepth: number;
  buildCost: number;
  upkeepPerTick: number;
  maxLevel: BuildingLevel;
  baseCapacity: number;
  serviceRadius: number;
  holdingCellCapacity?: number;
  patientBedCapacity?: number;
  garageSlots?: number;
}

export interface BuildingInstanceState {
  id: string;
  catalogId: string;
  category: BuildingCategory;
  position: Vec3;
  rotationY: number;
  level: BuildingLevel;
  roadSegmentId: string | null;
  drivewayNodeId: string | null;
  occupantIds: string[];
  maxOccupancy: number;
  crimeLevel: number;
  fireIntensity: number;
  structuralDamage: number;
  isRuin: boolean;
  holdingCellsOccupied: number;
  holdingCellsTotal: number;
  patientBedsOccupied: number;
  patientBedsTotal: number;
  activeIncidentId: string | null;
}

// ============================================================================
// Vehicle & Traffic Contracts
// ============================================================================

export type VehicleRole = 'CIVILIAN' | 'POLICE' | 'FIRE' | 'AMBULANCE' | 'HEARSE';

export type VehicleFsmState =
  | 'IDLE_AT_STATION'
  | 'PATROLLING'
  | 'DISPATCHING'
  | 'ON_SCENE'
  | 'RETURNING_TO_STATION'
  | 'COMMUTING';

export interface VehicleCatalogEntry {
  id: string;
  name: string;
  role: VehicleRole;
  length: number;
  halfLength: number;
  width: number;
  maxSpeed: number;
  acceleration: number;
  braking: number;
  passengerCapacity: number;
}

export interface VehicleAgentState {
  id: string;
  catalogId: string;
  role: VehicleRole;
  fsmState: VehicleFsmState;
  length: number;
  halfLength: number;
  currentEdgeId: string;
  /** Arc-length distance along currentEdgeId in meters. */
  s: number;
  speed: number;
  maxSpeed: number;
  routeEdgeIds: string[];
  routeIndex: number;
  homeBuildingId: string | null;
  targetBuildingId: string | null;
  targetIncidentId: string | null;
  cargoCount: number;
  stuckSeconds: number;
  despawnTimer: number;
  pendingDespawn: boolean;
}

// ============================================================================
// Citizen & Emergency Incident Contracts
// ============================================================================

export type CitizenAgeGroup = 'CHILD' | 'YOUNG_ADULT' | 'ADULT' | 'SENIOR';

export type CitizenActivityState =
  | 'AT_HOME'
  | 'AT_SHOP'
  | 'WALKING'
  | 'DRIVING'
  | 'IN_HOSPITAL'
  | 'ARRESTED'
  | 'DECEASED';

export interface CitizenRecord {
  id: string;
  name: string;
  ageGroup: CitizenAgeGroup;
  homeId: string;
  shopId: string | null;
  health: number;
  happiness: number;
  state: CitizenActivityState;
  pedestrianPosition: Vec3 | null;
  pedestrianHeading: number;
  routeSidewalkIds: string[];
  routeEdgeIndex: number;
  routeS: number;
}

export type IncidentType = 'FIRE' | 'CRIME' | 'MEDICAL' | 'DEATHCARE';

export interface EmergencyIncident {
  id: string;
  type: IncidentType;
  buildingId: string;
  position: Vec3;
  intensity: number;
  assignedVehicleIds: string[];
  createdAtSimTime: number;
  resolved: boolean;
}

// ============================================================================
// Tooling, UI & Root City State Contracts
// ============================================================================

export type ToolMode = 'hand' | 'inspect' | 'road' | 'build' | 'bulldoze';

export type InfoViewMode = 'NONE' | 'TRAFFIC' | 'CRIME' | 'FIRE' | 'HEALTH';

export type SimSpeed = 0 | 1 | 2 | 3;

export interface CityMetrics {
  population: number;
  funds: number;
  happinessAvg: number;
  activeVehicles: number;
  activePedestrians: number;
  activeIncidents: number;
}

export type VehiclePropType =
  | 'prop_vehicle_beast_01'
  | 'prop_vehicle_suburban_01'
  | 'prop_vehicle_marine_one_01'
  | 'prop_aircraft_atr72_01'
  | 'prop_aircraft_a320_01'
  | 'prop_aircraft_c130_01'
  | 'prop_aircraft_private_jet_01'
  | 'prop_aircraft_charter_01';

export interface PlacedVehiclePropRecord {
  id: string;
  type: VehiclePropType;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  strobesOn: boolean;
  enginesOn?: boolean;
  navLightsOn?: boolean;
  boardingOpen?: boolean;
}

export interface CityState {
  version: number;
  simTimeSeconds: number;
  simSpeed: SimSpeed;
  toolMode: ToolMode;
  infoView: InfoViewMode;
  selectedRoadType: RoadType;
  selectedBuildingCatalogId: string | null;
  inspectedEntityId: string | null;
  nodes: Record<string, RoadNode>;
  segments: Record<string, RoadSegment>;
  laneEdges: Record<string, DirectedLaneEdge>;
  sidewalkEdges: Record<string, SidewalkEdge>;
  signals: Record<string, IntersectionSignalState>;
  buildings: Record<string, BuildingInstanceState>;
  vehicles: Record<string, VehicleAgentState>;
  placedVehicles?: Record<string, PlacedVehiclePropRecord>;
  citizens: Record<string, CitizenRecord>;
  incidents: Record<string, EmergencyIncident>;
  metrics: CityMetrics;
}

export type RoadDrawMode = 'straight' | 'curve';

export interface CityEventMap {
  'tool:changed': { toolMode: ToolMode };
  'road:drawOptionsChanged': { drawMode: RoadDrawMode; angleSnap: boolean };
  'sim:speedChanged': { simSpeed: SimSpeed };
  'sim:tick': { simTimeSeconds: number };
  'entity:inspected': { entityId: string | null; worldPos: Vec3 | null };
  'road:graphRebuilt': { nodeCount: number; segmentCount: number; edgeCount: number };
  'incident:created': { incidentId: string; type: IncidentType; buildingId: string };
  'incident:resolved': { incidentId: string; type: IncidentType };
  'state:loaded': { version: number };
}
