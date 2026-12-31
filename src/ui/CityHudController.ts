import type { BuildingPlacementSystem } from '../buildings/BuildingPlacementSystem';
import type { WhiteHouseSecurityController } from '../buildings/models/whitehouse/SecurityCheckpoints';
import type { AirportTerminalController } from '../game/buildings/AirportTerminalBuilding';
import type { EventBus } from '../core/EventBus';
import type {
  CityState,
  InfoViewMode,
  LifecycleModule,
  RoadDrawMode,
  SimSpeed,
  ToolMode,
} from '../core/types';
import type { RoadCheckpointManager } from '../game/props/RoadCheckpointManager';
import type { SecurityWallManager } from '../game/props/SecurityWallProp';
import {
  isVehiclePropId,
  VEHICLE_PROP_SPECS,
  type VehiclePropManager,
} from '../game/props/VehiclePropManager';
import type {
  AircraftCameraController,
  AircraftCameraPreset,
} from '../game/vehicles/AircraftCameraController';
import type { WatchtowerManager } from '../game/props/WatchtowerManager';
import type { RoadChunkRenderer } from '../roads/RoadChunkRenderer';
import type { RoadGraph } from '../roads/RoadGraph';

type DockTab = 'roads' | 'homes' | 'shops' | 'services' | 'vehicles' | null;

/**
 * Diff-only 2 Hz HUD controller for Urbania's Cozy Parchment & Ink interface.
 * Caches every rendered string/state and mutates the DOM strictly on change.
 */
export class CityHudController implements LifecycleModule {
  private readonly state: CityState;
  private readonly eventBus: EventBus;
  private readonly buildingPlacement: BuildingPlacementSystem;
  private readonly checkpointManager: RoadCheckpointManager | null;
  private readonly watchtowerManager: WatchtowerManager | null;
  private readonly securityWallManager: SecurityWallManager | null;
  private readonly vehiclePropManager: VehiclePropManager | null;
  private readonly aircraftCamera: AircraftCameraController | null;
  private readonly roadGraph: RoadGraph | null;
  private readonly roadChunks: RoadChunkRenderer | null;

  private accumSec = 0;
  private infoMenuOpen = false;
  private activeDockTab: DockTab = null;
  private drawMode: RoadDrawMode = 'straight';
  private angleSnap = false;

  // Cached previous-frame DOM values for zero-waste diffing
  private lastTool: ToolMode | null = null;
  private lastSimSpeed: SimSpeed | null = null;
  private lastInfoView: InfoViewMode | null = null;
  private lastInfoMenuOpen = false;
  private lastDockTab: DockTab = null;
  private lastDrawMode: RoadDrawMode | null = null;
  private lastAngleSnap: boolean | null = null;
  private lastFundsStr = '';
  private lastPopStr = '';
  private lastClockStr = '';
  private inspectedBuildingId: string | null = null;
  private lastInspectOpen = false;
  private lastInspectTitle = '';
  private lastInspectStatus = '';
  private lastInspectResidents = '';
  private lastInspectRow2Label = '';
  private lastInspectRow3Label = '';
  private lastInspectEnergy = '';
  private lastInspectIsCivic: boolean | null = null;
  private lastInspectTax: number | null = null;

  // Top-left elements
  private readonly btnInfoViews = document.getElementById('btn-info-views');
  private readonly infoMenuEl = document.getElementById('info-views-menu');
  private readonly infoPillBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.info-pill-btn'),
  );

  // Bottom-left status elements
  private readonly speedBtns: Record<SimSpeed, HTMLElement | null> = {
    0: document.getElementById('speed-0'),
    1: document.getElementById('speed-1'),
    2: document.getElementById('speed-2'),
    3: document.getElementById('speed-3'),
  };
  private readonly clockEl = document.getElementById('hud-clock');
  private readonly fundsEl = document.getElementById('hud-funds');
  private readonly popEl = document.getElementById('hud-pop');

  // Bottom-center dock & roads/services drawers
  private readonly roadsDrawerEl = document.getElementById('roads-drawer');
  private readonly btnRoad2Lane = document.getElementById('road-asset-2lane');
  private readonly btnRoadOneWay = document.getElementById('road-asset-oneway');
  private readonly btnRoadInternal = document.getElementById('road-asset-internal');
  private readonly servicesDrawerEl = document.getElementById('services-drawer');
  private readonly btnServiceTownHall = document.getElementById('service-asset-townhall');
  private readonly btnServiceEeob = document.getElementById('service-asset-eeob');
  private readonly btnServiceBlair = document.getElementById('service-asset-blair');
  private readonly btnServiceAirport = document.getElementById('service-asset-airport');
  private readonly btnServiceCheckpoint = document.getElementById('service-asset-checkpoint');
  private readonly btnServiceWatchtower = document.getElementById('service-asset-watchtower');
  private readonly btnServiceWall = document.getElementById('service-asset-wall');
  private readonly vehiclesDrawerEl = document.getElementById('vehicles-drawer');
  private readonly btnVehicleBeast = document.getElementById('vehicle-asset-beast');
  private readonly btnVehicleSuburban = document.getElementById('vehicle-asset-suburban');
  private readonly btnVehicleMarineOne = document.getElementById('vehicle-asset-marine-one');
  private readonly btnVehicleAtr72 = document.getElementById('vehicle-asset-atr72');
  private readonly btnVehicleA320 = document.getElementById('vehicle-asset-a320');
  private readonly btnVehicleC130 = document.getElementById('vehicle-asset-c130');
  private readonly btnVehiclePrivateJet = document.getElementById('vehicle-asset-private-jet');
  private readonly btnVehicleCharter = document.getElementById('vehicle-asset-charter');
  private readonly btnStraight = document.getElementById('road-straight');
  private readonly btnCurve = document.getElementById('road-curve');
  private readonly btnSnap = document.getElementById('road-snap');
  private readonly dockBtns: Record<Exclude<DockTab, null>, HTMLElement | null> = {
    roads: document.getElementById('dock-roads'),
    homes: document.getElementById('dock-homes'),
    shops: document.getElementById('dock-shops'),
    services: document.getElementById('dock-services'),
    vehicles: document.getElementById('dock-vehicles'),
  };

  // Bottom-right tool cluster
  private readonly btnHand = document.getElementById('tool-hand');
  private readonly btnInspect = document.getElementById('tool-inspect');
  private readonly btnBulldoze = document.getElementById('tool-bulldoze');

  // Inspect card
  private readonly inspectCardEl = document.getElementById('inspect-card');
  private readonly inspectTitleEl = document.getElementById('inspect-title');
  private readonly inspectStatusEl = document.getElementById('inspect-status');
  private readonly inspectRow2LabelEl = document.getElementById('inspect-row2-label');
  private readonly inspectResidentsEl = document.getElementById('inspect-residents');
  private readonly inspectRow3LabelEl = document.getElementById('inspect-row3-label');
  private readonly inspectEnergyEl = document.getElementById('inspect-energy');
  private readonly inspectTaxRowEl = document.getElementById('inspect-tax-row');
  private readonly inspectSecurityRowEl = document.getElementById('inspect-security-row');
  private readonly inspectBarriersBtn = document.getElementById('inspect-barriers-btn');
  private readonly inspectScanBtn = document.getElementById('inspect-scan-btn');
  private readonly inspectLockdownBtn = document.getElementById('inspect-lockdown-btn');
  private readonly inspectAirportRowEl = document.getElementById('inspect-airport-row');
  private readonly airportLightingBtn = document.getElementById('airport-lighting-btn');
  private readonly airportBridgesBtn = document.getElementById('airport-bridges-btn');
  private readonly inspectCheckpointRowEl = document.getElementById('inspect-checkpoint-row');
  private readonly chkOpenBtn = document.getElementById('chk-mode-open');
  private readonly chkScreeningBtn = document.getElementById('chk-mode-screening');
  private readonly chkLockdownBtn = document.getElementById('chk-mode-lockdown');
  private readonly chkBoomBtn = document.getElementById('chk-toggle-boom');
  private readonly chkFlipBtn = document.getElementById('chk-flip-btn');
  private readonly inspectWatchtowerRowEl = document.getElementById('inspect-watchtower-row');
  private readonly wtSearchlightBtn = document.getElementById('wt-searchlight-btn');
  private readonly wtAlertBtn = document.getElementById('wt-alert-btn');
  private readonly inspectRoadRowEl = document.getElementById('inspect-road-row');
  private readonly roadFlipDirBtn = document.getElementById('road-flip-dir-btn');
  private readonly inspectVehicleRowEl = document.getElementById('inspect-vehicle-row');
  private readonly vehRotate90Btn = document.getElementById('veh-rotate-90-btn');
  private readonly vehRotate15Btn = document.getElementById('veh-rotate-15-btn');
  private readonly vehFlip180Btn = document.getElementById('veh-flip-180-btn');
  private readonly vehStrobesBtn = document.getElementById('veh-strobes-btn');
  private readonly airEnginesBtn = document.getElementById('air-engines-btn');
  private readonly airLightsBtn = document.getElementById('air-lights-btn');
  private readonly airBoardingBtn = document.getElementById('air-boarding-btn');
  private readonly airInteriorBtn = document.getElementById('air-interior-btn');
  private readonly airCockpitBtn = document.getElementById('air-cockpit-btn');
  private readonly aircraftCamBarEl = document.getElementById('aircraft-cam-bar');
  private readonly aircraftCamHintEl = document.getElementById('aircraft-cam-hint');
  private readonly aircraftCamBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('#aircraft-cam-bar .aircam-btn'),
  );
  private lastAirCamVisible: boolean | null = null;
  private lastAirCamPreset: AircraftCameraPreset | null = null;
  private lastAirCamHintVisible: boolean | null = null;
  private readonly inspectRotateBtn = document.getElementById('inspect-rotate-btn');
  private readonly placementPillEl = document.getElementById('placement-action-pill');
  private readonly btnPlaceRotate = document.getElementById('btn-place-rotate');
  private readonly btnPlaceFlip = document.getElementById('btn-place-flip');
  private readonly btnPlaceGrid = document.getElementById('btn-place-grid');
  private readonly btnPlaceCancel = document.getElementById('btn-place-cancel');
  private readonly taxBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.tax-btn'));
  private readonly inspectCloseBtn = document.getElementById('inspect-close');
  private readonly inspectBulldozeBtn = document.getElementById('inspect-bulldoze');
  private readonly hudRootEl = document.getElementById('hud-root');
  private readonly btnShortcutsHelp = document.getElementById('btn-shortcuts-help');
  private readonly shortcutsBackdropEl = document.getElementById('shortcuts-backdrop');
  private readonly shortcutsCloseBtn = document.getElementById('shortcuts-close');
  private shortcutsOpen = false;
  private photoMode = false;

  private unsubTool: (() => void) | null = null;
  private unsubSpeed: (() => void) | null = null;
  private unsubInspect: (() => void) | null = null;

  constructor(
    state: CityState,
    eventBus: EventBus,
    buildingPlacement: BuildingPlacementSystem,
    checkpointManager?: RoadCheckpointManager,
    watchtowerManager?: WatchtowerManager,
    securityWallManager?: SecurityWallManager,
    roadGraph?: RoadGraph,
    roadChunks?: RoadChunkRenderer,
    vehiclePropManager?: VehiclePropManager,
    aircraftCamera?: AircraftCameraController,
  ) {
    this.state = state;
    this.eventBus = eventBus;
    this.buildingPlacement = buildingPlacement;
    this.checkpointManager = checkpointManager ?? null;
    this.watchtowerManager = watchtowerManager ?? null;
    this.securityWallManager = securityWallManager ?? null;
    this.roadGraph = roadGraph ?? null;
    this.roadChunks = roadChunks ?? null;
    this.vehiclePropManager = vehiclePropManager ?? null;
    this.aircraftCamera = aircraftCamera ?? null;
  }

  init(): void {
    this.btnInfoViews?.addEventListener('click', () => {
      this.infoMenuOpen = !this.infoMenuOpen;
      this.syncDomIfChanged();
    });

    for (const btn of this.infoPillBtns) {
      btn.addEventListener('click', () => {
        const mode = btn.dataset['infoview'] as InfoViewMode | undefined;
        if (mode) {
          this.state.infoView = mode;
          this.infoMenuOpen = false;
          this.syncDomIfChanged();
        }
      });
    }

    ([0, 1, 2, 3] as SimSpeed[]).forEach((speed) => {
      this.speedBtns[speed]?.addEventListener('click', () => this.setSimSpeed(speed));
    });

    this.dockBtns.roads?.addEventListener('click', () => this.activateDockTab('roads'));
    this.dockBtns.homes?.addEventListener('click', () => this.activateDockTab('homes'));
    this.dockBtns.shops?.addEventListener('click', () => this.activateDockTab('shops'));
    this.dockBtns.services?.addEventListener('click', () => this.activateDockTab('services'));
    this.dockBtns.vehicles?.addEventListener('click', () => this.activateDockTab('vehicles'));

    this.setupHorizontalDrawerScroll(this.roadsDrawerEl);
    this.setupHorizontalDrawerScroll(this.servicesDrawerEl);
    this.setupHorizontalDrawerScroll(this.vehiclesDrawerEl);

    this.btnStraight?.addEventListener('click', () => this.setDrawMode('straight'));
    this.btnCurve?.addEventListener('click', () => this.setDrawMode('curve'));
    this.btnSnap?.addEventListener('click', () => this.toggleAngleSnap());

    this.btnRoad2Lane?.addEventListener('click', () => {
      this.state.selectedRoadType = 'road_2lane';
      this.selectTool('road');
      this.syncDomIfChanged();
    });
    this.btnRoadOneWay?.addEventListener('click', () => {
      this.state.selectedRoadType = 'road_one_way_01';
      this.selectTool('road');
      this.syncDomIfChanged();
    });
    this.btnRoadInternal?.addEventListener('click', () => {
      this.state.selectedRoadType = 'road_internal_campus';
      this.selectTool('road');
      this.syncDomIfChanged();
    });

    this.btnServiceTownHall?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'civic_town_hall_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnServiceEeob?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'civic_eeob_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnServiceBlair?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'civic_blair_house_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnServiceAirport?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'civic_airport_terminal_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnServiceCheckpoint?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_road_checkpoint_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnServiceWatchtower?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_security_watchtower_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnServiceWall?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_security_wall_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnVehicleBeast?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_vehicle_beast_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnVehicleSuburban?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_vehicle_suburban_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnVehicleMarineOne?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_vehicle_marine_one_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnVehicleAtr72?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_aircraft_atr72_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnVehicleA320?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_aircraft_a320_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnVehicleC130?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_aircraft_c130_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnVehiclePrivateJet?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_aircraft_private_jet_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });
    this.btnVehicleCharter?.addEventListener('click', () => {
      this.state.selectedBuildingCatalogId = 'prop_aircraft_charter_01';
      this.selectTool('build');
      this.syncDomIfChanged();
    });

    this.btnHand?.addEventListener('click', () => this.selectTool('hand'));
    this.btnInspect?.addEventListener('click', () => this.selectTool('inspect'));
    this.btnBulldoze?.addEventListener('click', () => this.selectTool('bulldoze'));

    this.inspectCloseBtn?.addEventListener('click', () => {
      this.inspectedBuildingId = null;
      this.syncDomIfChanged();
    });
    this.inspectBulldozeBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId) {
        if (this.inspectedBuildingId.startsWith('chk_')) {
          this.checkpointManager?.removeCheckpoint(this.inspectedBuildingId);
        } else if (this.inspectedBuildingId.startsWith('wt_')) {
          this.watchtowerManager?.removeTower(this.inspectedBuildingId);
        } else if (this.inspectedBuildingId.startsWith('wall_')) {
          this.securityWallManager?.removeWall(this.inspectedBuildingId);
        } else if (this.inspectedBuildingId.startsWith('vehprop_')) {
          this.vehiclePropManager?.removeVehicle(this.inspectedBuildingId);
        } else if (this.inspectedBuildingId.startsWith('seg_')) {
          const dirty = this.roadGraph?.removeRoadSegment(this.inspectedBuildingId) ?? [];
          for (const key of dirty) {
            this.roadChunks?.markChunkDirty(key);
          }
        } else {
          this.buildingPlacement.removeBuilding(this.inspectedBuildingId);
        }
        this.inspectedBuildingId = null;
        this.syncDomIfChanged();
      }
    });
    this.chkOpenBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('chk_')) {
        this.checkpointManager?.setMode(this.inspectedBuildingId, 'open');
        this.syncDomIfChanged();
      }
    });
    this.chkScreeningBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('chk_')) {
        this.checkpointManager?.setMode(this.inspectedBuildingId, 'screening');
        this.syncDomIfChanged();
      }
    });
    this.chkLockdownBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('chk_')) {
        this.checkpointManager?.setMode(this.inspectedBuildingId, 'lockdown');
        this.syncDomIfChanged();
      }
    });
    this.chkBoomBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('chk_')) {
        this.checkpointManager?.toggleBoom(this.inspectedBuildingId);
      }
    });
    this.chkFlipBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('chk_')) {
        this.checkpointManager?.flipCheckpoint180(this.inspectedBuildingId);
      }
    });
    this.inspectRotateBtn?.addEventListener('click', () => {
      if (!this.inspectedBuildingId) return;
      if (this.inspectedBuildingId.startsWith('wt_')) {
        this.watchtowerManager?.rotateTower90(this.inspectedBuildingId);
      } else if (!this.inspectedBuildingId.startsWith('chk_')) {
        this.buildingPlacement.rotateBuilding90(this.inspectedBuildingId);
      }
    });
    this.wtSearchlightBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('wt_')) {
        this.watchtowerManager?.toggleSearchlight(this.inspectedBuildingId);
        this.syncDomIfChanged();
      }
    });
    this.wtAlertBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('wt_')) {
        this.watchtowerManager?.toggleAlertMode(this.inspectedBuildingId);
        this.syncDomIfChanged();
      }
    });
    this.roadFlipDirBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('seg_') && this.roadGraph && this.roadChunks) {
        const dirty = this.roadGraph.flipOneWayDirection(this.inspectedBuildingId);
        for (const key of dirty) {
          this.roadChunks.markChunkDirty(key);
        }
        this.syncDomIfChanged();
      }
    });
    this.vehRotate90Btn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.vehiclePropManager?.rotateVehicle(this.inspectedBuildingId, Math.PI / 2);
      }
    });
    this.vehRotate15Btn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.vehiclePropManager?.rotateVehicle(this.inspectedBuildingId, (15 * Math.PI) / 180);
      }
    });
    this.vehFlip180Btn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.vehiclePropManager?.rotateVehicle(this.inspectedBuildingId, Math.PI);
      }
    });
    this.vehStrobesBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.vehiclePropManager?.toggleStrobes(this.inspectedBuildingId);
        this.syncDomIfChanged();
      }
    });
    this.airEnginesBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.vehiclePropManager?.toggleEngines(this.inspectedBuildingId);
        this.syncDomIfChanged();
      }
    });
    this.airLightsBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.vehiclePropManager?.toggleNavLights(this.inspectedBuildingId);
        this.syncDomIfChanged();
      }
    });
    this.airBoardingBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.vehiclePropManager?.toggleBoarding(this.inspectedBuildingId);
        this.syncDomIfChanged();
      }
    });
    this.airInteriorBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.vehiclePropManager?.toggleInteriorView(this.inspectedBuildingId);
        this.syncDomIfChanged();
      }
    });
    this.airCockpitBtn?.addEventListener('click', () => {
      if (this.inspectedBuildingId?.startsWith('vehprop_')) {
        this.aircraftCamera?.selectPreset(2, this.inspectedBuildingId);
        this.syncDomIfChanged();
      }
    });
    for (const btn of this.aircraftCamBtns) {
      btn.addEventListener('click', () => {
        const preset = Number(btn.dataset['aircam']) as AircraftCameraPreset;
        if (preset >= 1 && preset <= 5) {
          this.aircraftCamera?.selectPreset(preset, this.getInspectedOrFallbackATR72Id());
          this.syncDomIfChanged();
        }
      });
    }
    this.btnPlaceRotate?.addEventListener('click', () => {
      if (this.state.selectedBuildingCatalogId === 'prop_road_checkpoint_01') {
        this.checkpointManager?.toggleFlip();
      } else if (this.state.selectedBuildingCatalogId === 'prop_security_watchtower_01') {
        this.watchtowerManager?.rotatePreview(Math.PI / 2);
      } else if (isVehiclePropId(this.state.selectedBuildingCatalogId)) {
        this.vehiclePropManager?.rotatePreview(Math.PI / 2);
      } else {
        this.buildingPlacement.rotatePreview(Math.PI / 2);
      }
    });
    this.btnPlaceFlip?.addEventListener('click', () => {
      if (this.state.toolMode === 'road' && this.state.selectedRoadType === 'road_one_way_01') {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
      } else if (this.state.selectedBuildingCatalogId === 'prop_road_checkpoint_01') {
        this.checkpointManager?.toggleFlip();
      } else if (this.state.selectedBuildingCatalogId === 'prop_security_watchtower_01') {
        this.watchtowerManager?.rotatePreview(Math.PI);
      } else if (isVehiclePropId(this.state.selectedBuildingCatalogId)) {
        this.vehiclePropManager?.flipPreview180();
      } else {
        this.buildingPlacement.rotatePreview(Math.PI);
      }
    });
    this.btnPlaceGrid?.addEventListener('click', () => {
      this.toggleAngleSnap();
    });
    this.btnPlaceCancel?.addEventListener('click', () => {
      this.selectTool('hand');
    });
    for (const btn of this.taxBtns) {
      btn.addEventListener('click', () => {
        const rate = Number(btn.dataset['tax']) as 7 | 9 | 12;
        const b = this.inspectedBuildingId
          ? this.buildingPlacement.buildings.find((item) => item.id === this.inspectedBuildingId)
          : undefined;
        if (b && (rate === 7 || rate === 9 || rate === 12)) {
          b.taxRate = rate;
          this.syncDomIfChanged();
        }
      });
    }
    this.inspectBarriersBtn?.addEventListener('click', () => {
      const b = this.inspectedBuildingId
        ? this.buildingPlacement.buildings.find((item) => item.id === this.inspectedBuildingId)
        : undefined;
      const ctrl = b?.rootGroup.userData['securityController'] as WhiteHouseSecurityController | undefined;
      if (ctrl) {
        ctrl.setVehicleGateOpen('all', !ctrl.areVehicleGatesOpen());
      }
    });
    this.inspectScanBtn?.addEventListener('click', () => {
      const b = this.inspectedBuildingId
        ? this.buildingPlacement.buildings.find((item) => item.id === this.inspectedBuildingId)
        : undefined;
      const ctrl = b?.rootGroup.userData['securityController'] as WhiteHouseSecurityController | undefined;
      if (ctrl) {
        ctrl.triggerPedestrianScan('all');
      }
    });
    this.inspectLockdownBtn?.addEventListener('click', () => {
      const b = this.inspectedBuildingId
        ? this.buildingPlacement.buildings.find((item) => item.id === this.inspectedBuildingId)
        : undefined;
      const ctrl = b?.rootGroup.userData['securityController'] as WhiteHouseSecurityController | undefined;
      if (ctrl) {
        const next = !ctrl.isLockdownMode();
        ctrl.setLockdownMode(next);
        if (this.inspectLockdownBtn) {
          this.inspectLockdownBtn.textContent = next ? 'Security: Lockdown' : 'Security: Normal';
          this.inspectLockdownBtn.style.background = next ? 'var(--crimson)' : '';
          this.inspectLockdownBtn.style.color = next ? '#ffffff' : '';
        }
      }
    });

    this.airportLightingBtn?.addEventListener('click', () => {
      const b = this.inspectedBuildingId
        ? this.buildingPlacement.buildings.find((item) => item.id === this.inspectedBuildingId)
        : undefined;
      const ctrl = b?.rootGroup.userData['terminalController'] as AirportTerminalController | undefined;
      if (ctrl) {
        const next = ctrl.getLightingMode() === 'day' ? 'evening' : 'day';
        ctrl.setLightingMode(next);
        this.syncDomIfChanged();
      }
    });
    this.airportBridgesBtn?.addEventListener('click', () => {
      const b = this.inspectedBuildingId
        ? this.buildingPlacement.buildings.find((item) => item.id === this.inspectedBuildingId)
        : undefined;
      const ctrl = b?.rootGroup.userData['terminalController'] as AirportTerminalController | undefined;
      if (ctrl) {
        ctrl.setJetBridgesExtended(!ctrl.isJetBridgesExtended());
        this.syncDomIfChanged();
      }
    });
    this.btnShortcutsHelp?.addEventListener('click', () => this.toggleShortcutsHelp());
    this.shortcutsCloseBtn?.addEventListener('click', () => this.closeShortcutsHelp());
    this.shortcutsBackdropEl?.addEventListener('click', (e) => {
      if (e.target === this.shortcutsBackdropEl) {
        this.closeShortcutsHelp();
      }
    });

    this.unsubTool = this.eventBus.on('tool:changed', ({ toolMode }) => {
      this.state.toolMode = toolMode;
      if (toolMode === 'road') {
        this.activeDockTab = 'roads';
      } else if (toolMode === 'build') {
        this.activeDockTab =
          this.state.selectedBuildingCatalogId === 'civic_town_hall_01' ||
          this.state.selectedBuildingCatalogId === 'civic_eeob_01' ||
          this.state.selectedBuildingCatalogId === 'civic_blair_house_01' ||
          this.state.selectedBuildingCatalogId === 'civic_airport_terminal_01' ||
          this.state.selectedBuildingCatalogId === 'prop_road_checkpoint_01' ||
          this.state.selectedBuildingCatalogId === 'prop_security_watchtower_01' ||
          this.state.selectedBuildingCatalogId === 'prop_security_wall_01'
            ? 'services'
            : isVehiclePropId(this.state.selectedBuildingCatalogId)
              ? 'vehicles'
              : 'homes';
      } else if (toolMode === 'hand' || toolMode === 'inspect' || toolMode === 'bulldoze') {
        this.activeDockTab = null;
      }
      if (toolMode !== 'inspect') {
        this.inspectedBuildingId = null;
      }
      this.syncDomIfChanged();
    });

    this.unsubSpeed = this.eventBus.on('sim:speedChanged', () => {
      this.syncDomIfChanged();
    });

    this.unsubInspect = this.eventBus.on('entity:inspected', ({ entityId }) => {
      this.inspectedBuildingId = entityId;
      this.syncDomIfChanged();
    });

    this.syncDomIfChanged();
  }

  update(dt: number): void {
    this.accumSec += dt;
    if (this.accumSec < 0.5) {
      return;
    }
    this.accumSec = 0;
    this.syncDomIfChanged();
  }

  dispose(): void {
    this.unsubTool?.();
    this.unsubSpeed?.();
    this.unsubInspect?.();
    this.unsubTool = null;
    this.unsubSpeed = null;
    this.unsubInspect = null;
  }

  activateDockTabPublic(tab: Exclude<DockTab, null>): void {
    this.activateDockTab(tab);
  }

  selectToolPublic(toolMode: ToolMode): void {
    this.selectTool(toolMode);
  }

  toggleAngleSnapPublic(): void {
    this.toggleAngleSnap();
  }

  togglePausePublic(): void {
    this.setSimSpeed(this.state.simSpeed === 0 ? 1 : 0);
  }

  stepSimSpeedPublic(delta: -1 | 1): void {
    const next = Math.max(0, Math.min(3, this.state.simSpeed + delta)) as SimSpeed;
    this.setSimSpeed(next);
  }

  toggleInfoViews(): void {
    this.infoMenuOpen = !this.infoMenuOpen;
    this.syncDomIfChanged();
  }

  togglePhotoMode(): void {
    this.photoMode = !this.photoMode;
    this.hudRootEl?.classList.toggle('photo-mode', this.photoMode);
  }

  isShortcutsHelpOpen(): boolean {
    return this.shortcutsOpen;
  }

  toggleShortcutsHelp(): void {
    this.shortcutsOpen = !this.shortcutsOpen;
    this.shortcutsBackdropEl?.classList.toggle('open', this.shortcutsOpen);
    this.btnShortcutsHelp?.classList.toggle('active', this.shortcutsOpen);
  }

  closeShortcutsHelp(): void {
    if (!this.shortcutsOpen) return;
    this.shortcutsOpen = false;
    this.shortcutsBackdropEl?.classList.remove('open');
    this.btnShortcutsHelp?.classList.remove('active');
  }

  isATR72Inspected(): boolean {
    if (!this.inspectedBuildingId?.startsWith('vehprop_')) return false;
    const v = this.vehiclePropManager?.vehicles.find((item) => item.id === this.inspectedBuildingId);
    return v?.type === 'prop_aircraft_atr72_01';
  }

  getInspectedOrFallbackATR72Id(): string | null {
    if (this.isATR72Inspected() && this.inspectedBuildingId) {
      return this.inspectedBuildingId;
    }
    return this.vehiclePropManager?.getLatestATR72()?.id ?? null;
  }

  syncDomNow(): void {
    this.syncDomIfChanged();
  }

  rotateInspectedIfAny(fine15Deg: boolean): boolean {
    if (!this.inspectedBuildingId) return false;
    const rad = fine15Deg ? (15 * Math.PI) / 180 : Math.PI / 2;
    if (this.inspectedBuildingId.startsWith('vehprop_')) {
      this.vehiclePropManager?.rotateVehicle(this.inspectedBuildingId, rad);
      return true;
    }
    if (this.inspectedBuildingId.startsWith('wt_')) {
      this.watchtowerManager?.rotateTower90(this.inspectedBuildingId);
      return true;
    }
    if (!this.inspectedBuildingId.startsWith('chk_') && !this.inspectedBuildingId.startsWith('seg_') && !this.inspectedBuildingId.startsWith('wall_')) {
      this.buildingPlacement.rotateBuilding90(this.inspectedBuildingId);
      return true;
    }
    return false;
  }

  flipInspectedIfAny(): boolean {
    if (!this.inspectedBuildingId) return false;
    if (this.inspectedBuildingId.startsWith('vehprop_')) {
      this.vehiclePropManager?.rotateVehicle(this.inspectedBuildingId, Math.PI);
      return true;
    }
    if (this.inspectedBuildingId.startsWith('chk_')) {
      this.checkpointManager?.flipCheckpoint180(this.inspectedBuildingId);
      return true;
    }
    if (this.inspectedBuildingId.startsWith('seg_') && this.roadGraph && this.roadChunks) {
      const dirty = this.roadGraph.flipOneWayDirection(this.inspectedBuildingId);
      for (const key of dirty) {
        this.roadChunks.markChunkDirty(key);
      }
      this.syncDomIfChanged();
      return true;
    }
    return false;
  }

  private setSimSpeed(speed: SimSpeed): void {
    if (this.state.simSpeed !== speed) {
      this.state.simSpeed = speed;
      this.eventBus.emit('sim:speedChanged', { simSpeed: speed });
      this.syncDomIfChanged();
    }
  }

  private selectTool(toolMode: ToolMode): void {
    if (this.state.toolMode !== toolMode) {
      this.state.toolMode = toolMode;
      if (toolMode !== 'road') {
        this.activeDockTab = null;
      }
      this.eventBus.emit('tool:changed', { toolMode });
      this.syncDomIfChanged();
    }
  }

  private activateDockTab(tab: Exclude<DockTab, null>): void {
    this.activeDockTab = tab;
    if (tab === 'roads') {
      this.selectTool('road');
    } else if (tab === 'services') {
      if (
        this.state.selectedBuildingCatalogId !== 'civic_town_hall_01' &&
        this.state.selectedBuildingCatalogId !== 'civic_eeob_01' &&
        this.state.selectedBuildingCatalogId !== 'civic_blair_house_01' &&
        this.state.selectedBuildingCatalogId !== 'civic_airport_terminal_01' &&
        this.state.selectedBuildingCatalogId !== 'prop_road_checkpoint_01' &&
        this.state.selectedBuildingCatalogId !== 'prop_security_watchtower_01' &&
        this.state.selectedBuildingCatalogId !== 'prop_security_wall_01'
      ) {
        this.state.selectedBuildingCatalogId = 'civic_town_hall_01';
      }
      this.selectTool('build');
    } else if (tab === 'vehicles') {
      if (!isVehiclePropId(this.state.selectedBuildingCatalogId)) {
        this.state.selectedBuildingCatalogId = 'prop_vehicle_beast_01';
      }
      this.selectTool('build');
    } else {
      this.state.selectedBuildingCatalogId = 'urbania_home_01';
      this.selectTool('build');
    }
    this.syncDomIfChanged();
  }

  private setDrawMode(mode: RoadDrawMode): void {
    if (this.drawMode !== mode) {
      this.drawMode = mode;
      this.eventBus.emit('road:drawOptionsChanged', {
        drawMode: this.drawMode,
        angleSnap: this.angleSnap,
      });
      this.syncDomIfChanged();
    }
  }

  private toggleAngleSnap(): void {
    this.angleSnap = !this.angleSnap;
    this.eventBus.emit('road:drawOptionsChanged', {
      drawMode: this.drawMode,
      angleSnap: this.angleSnap,
    });
    this.syncDomIfChanged();
  }

  private syncDomIfChanged(): void {
    const tool = this.state.toolMode;
    if (tool !== this.lastTool) {
      this.lastTool = tool;
      this.btnHand?.classList.toggle('active', tool === 'hand');
      this.btnInspect?.classList.toggle('active', tool === 'inspect');
      this.btnBulldoze?.classList.toggle('active', tool === 'bulldoze');
    }

    const speed = this.state.simSpeed;
    if (speed !== this.lastSimSpeed) {
      this.lastSimSpeed = speed;
      ([0, 1, 2, 3] as SimSpeed[]).forEach((s) => {
        this.speedBtns[s]?.classList.toggle('active', s === speed);
      });
    }

    if (this.infoMenuOpen !== this.lastInfoMenuOpen) {
      this.lastInfoMenuOpen = this.infoMenuOpen;
      this.infoMenuEl?.classList.toggle('open', this.infoMenuOpen);
      this.btnInfoViews?.classList.toggle('active', this.infoMenuOpen);
    }

    if (this.state.infoView !== this.lastInfoView) {
      this.lastInfoView = this.state.infoView;
      for (const btn of this.infoPillBtns) {
        btn.classList.toggle('active', btn.dataset['infoview'] === this.lastInfoView);
      }
    }

    if (this.activeDockTab !== this.lastDockTab) {
      this.lastDockTab = this.activeDockTab;
      (Object.keys(this.dockBtns) as Exclude<DockTab, null>[]).forEach((tab) => {
        this.dockBtns[tab]?.classList.toggle('active', tab === this.activeDockTab);
      });
      this.roadsDrawerEl?.classList.toggle('open', this.activeDockTab === 'roads');
      this.servicesDrawerEl?.classList.toggle('open', this.activeDockTab === 'services');
      this.vehiclesDrawerEl?.classList.toggle('open', this.activeDockTab === 'vehicles');
    }
    if (this.activeDockTab === 'vehicles') {
      this.btnVehicleBeast?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_vehicle_beast_01',
      );
      this.btnVehicleSuburban?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_vehicle_suburban_01',
      );
      this.btnVehicleMarineOne?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_vehicle_marine_one_01',
      );
      this.btnVehicleAtr72?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_aircraft_atr72_01',
      );
      this.btnVehicleA320?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_aircraft_a320_01',
      );
      this.btnVehicleC130?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_aircraft_c130_01',
      );
      this.btnVehiclePrivateJet?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_aircraft_private_jet_01',
      );
      this.btnVehicleCharter?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_aircraft_charter_01',
      );
    }
    if (this.activeDockTab === 'services') {
      this.btnServiceTownHall?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'civic_town_hall_01',
      );
      this.btnServiceEeob?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'civic_eeob_01',
      );
      this.btnServiceBlair?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'civic_blair_house_01',
      );
      this.btnServiceAirport?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'civic_airport_terminal_01',
      );
      this.btnServiceCheckpoint?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_road_checkpoint_01',
      );
      this.btnServiceWatchtower?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_security_watchtower_01',
      );
      this.btnServiceWall?.classList.toggle(
        'active',
        this.state.selectedBuildingCatalogId === 'prop_security_wall_01',
      );
    }
    if (this.activeDockTab === 'roads') {
      this.btnRoad2Lane?.classList.toggle('active', this.state.selectedRoadType === 'road_2lane');
      this.btnRoadOneWay?.classList.toggle(
        'active',
        this.state.selectedRoadType === 'road_one_way_01',
      );
      this.btnRoadInternal?.classList.toggle(
        'active',
        this.state.selectedRoadType === 'road_internal_campus',
      );
    }

    if (this.drawMode !== this.lastDrawMode) {
      this.lastDrawMode = this.drawMode;
      this.btnStraight?.classList.toggle('active', this.drawMode === 'straight');
      this.btnCurve?.classList.toggle('active', this.drawMode === 'curve');
    }

    if (this.angleSnap !== this.lastAngleSnap) {
      this.lastAngleSnap = this.angleSnap;
      this.btnSnap?.classList.toggle('active', this.angleSnap);
      this.btnPlaceGrid?.classList.toggle('active', this.angleSnap);
    }

    const fundsStr = `$${this.state.metrics.funds.toLocaleString('en-US')}`;
    if (fundsStr !== this.lastFundsStr) {
      this.lastFundsStr = fundsStr;
      if (this.fundsEl) {
        this.fundsEl.textContent = fundsStr;
      }
    }

    let totalPop = 0;
    for (const b of this.buildingPlacement.buildings) {
      totalPop += b.residents;
    }
    this.state.metrics.population = totalPop;

    const popStr = totalPop.toLocaleString('en-US');
    if (popStr !== this.lastPopStr) {
      this.lastPopStr = popStr;
      if (this.popEl) {
        this.popEl.textContent = popStr;
      }
    }

    const placeDockOpen = this.state.toolMode === 'build' || this.state.toolMode === 'road';
    this.placementPillEl?.classList.toggle('open', placeDockOpen);
    if (placeDockOpen) {
      const showRotate =
        this.state.toolMode === 'build' &&
        this.state.selectedBuildingCatalogId !== 'prop_road_checkpoint_01' &&
        this.state.selectedBuildingCatalogId !== 'prop_security_wall_01';
      const showFlip =
        (this.state.toolMode === 'build' &&
          (this.state.selectedBuildingCatalogId === 'prop_road_checkpoint_01' ||
            isVehiclePropId(this.state.selectedBuildingCatalogId))) ||
        (this.state.toolMode === 'road' && this.state.selectedRoadType === 'road_one_way_01');
      if (this.btnPlaceRotate) this.btnPlaceRotate.style.display = showRotate ? 'flex' : 'none';
      if (this.btnPlaceFlip) this.btnPlaceFlip.style.display = showFlip ? 'flex' : 'none';
    }

    const inspectedRoad =
      this.inspectedBuildingId && this.inspectedBuildingId.startsWith('seg_')
        ? this.state.segments[this.inspectedBuildingId] ?? null
        : null;
    const inspectedWall =
      !inspectedRoad && this.inspectedBuildingId && this.inspectedBuildingId.startsWith('wall_')
        ? this.securityWallManager?.walls.find((w) => w.id === this.inspectedBuildingId) ?? null
        : null;
    const inspectedWt =
      !inspectedRoad && !inspectedWall && this.inspectedBuildingId && this.inspectedBuildingId.startsWith('wt_')
        ? this.watchtowerManager?.towers.find((t) => t.id === this.inspectedBuildingId) ?? null
        : null;
    const inspectedChk =
      !inspectedRoad && !inspectedWall && !inspectedWt && this.inspectedBuildingId && this.inspectedBuildingId.startsWith('chk_')
        ? this.checkpointManager?.checkpoints.find((c) => c.id === this.inspectedBuildingId) ?? null
        : null;
    const inspectedVeh =
      !inspectedRoad &&
      !inspectedWall &&
      !inspectedWt &&
      !inspectedChk &&
      this.inspectedBuildingId &&
      this.inspectedBuildingId.startsWith('vehprop_')
        ? this.vehiclePropManager?.vehicles.find((v) => v.id === this.inspectedBuildingId) ?? null
        : null;
    const inspected =
      !inspectedRoad &&
      !inspectedWall &&
      !inspectedWt &&
      !inspectedChk &&
      !inspectedVeh &&
      this.inspectedBuildingId
        ? this.buildingPlacement.buildings.find((b) => b.id === this.inspectedBuildingId) ?? null
        : null;
    const inspectOpen =
      inspected !== null ||
      inspectedChk !== null ||
      inspectedWt !== null ||
      inspectedWall !== null ||
      inspectedRoad !== null ||
      inspectedVeh !== null;
    if (inspectOpen !== this.lastInspectOpen) {
      this.lastInspectOpen = inspectOpen;
      this.inspectCardEl?.classList.toggle('open', inspectOpen);
    }
    if (this.inspectCheckpointRowEl) {
      this.inspectCheckpointRowEl.style.display = inspectedChk ? 'flex' : 'none';
    }
    if (this.inspectWatchtowerRowEl) {
      this.inspectWatchtowerRowEl.style.display = inspectedWt ? 'flex' : 'none';
    }
    if (this.inspectRoadRowEl) {
      this.inspectRoadRowEl.style.display =
        inspectedRoad && inspectedRoad.roadType === 'road_one_way_01' ? 'flex' : 'none';
    }
    if (this.inspectVehicleRowEl) {
      this.inspectVehicleRowEl.style.display = inspectedVeh ? 'flex' : 'none';
    }
    if (this.inspectAirportRowEl) {
      this.inspectAirportRowEl.style.display =
        inspected?.specId === 'civic_airport_terminal_01' ? 'flex' : 'none';
    }
    if (inspectedVeh) {
      const spec = VEHICLE_PROP_SPECS[inspectedVeh.type];
      if (this.inspectTitleEl && this.lastInspectTitle !== spec.label) {
        this.lastInspectTitle = spec.label;
        this.inspectTitleEl.textContent = spec.label;
      }
      if (this.inspectStatusEl && this.lastInspectStatus !== (spec.isFixedWingAircraft ? 'AIRCRAFT FLEET' : 'PRESIDENTIAL FLEET')) {
        this.lastInspectStatus = spec.isFixedWingAircraft ? 'AIRCRAFT FLEET' : 'PRESIDENTIAL FLEET';
        this.inspectStatusEl.textContent = this.lastInspectStatus;
      }
      if (this.inspectRow2LabelEl && this.lastInspectRow2Label !== 'Class') {
        this.lastInspectRow2Label = 'Class';
        this.inspectRow2LabelEl.textContent = 'Class';
      }
      if (this.inspectResidentsEl && this.lastInspectResidents !== spec.subtitle) {
        this.lastInspectResidents = spec.subtitle;
        this.inspectResidentsEl.textContent = spec.subtitle;
      }
      if (this.inspectRow3LabelEl && this.lastInspectRow3Label !== 'Heading') {
        this.lastInspectRow3Label = 'Heading';
        this.inspectRow3LabelEl.textContent = 'Heading';
      }
      const deg = Math.round((((inspectedVeh.rotationY * 180) / Math.PI) % 360 + 360) % 360);
      const degStr = `${deg}°`;
      if (this.inspectEnergyEl && this.lastInspectEnergy !== degStr) {
        this.lastInspectEnergy = degStr;
        this.inspectEnergyEl.textContent = degStr;
      }
      if (this.inspectTaxRowEl) this.inspectTaxRowEl.style.display = 'none';
      if (this.inspectSecurityRowEl) this.inspectSecurityRowEl.style.display = 'none';
      this.lastInspectIsCivic = null;
      if (this.vehStrobesBtn) {
        this.vehStrobesBtn.style.display = spec.supportsStrobes ? 'inline-flex' : 'none';
        this.vehStrobesBtn.textContent = inspectedVeh.strobesOn
          ? '🚨 Strobes: On'
          : '🚨 Strobes: Off';
        this.vehStrobesBtn.classList.toggle('active', inspectedVeh.strobesOn);
      }
      const isPlane = Boolean(spec.isFixedWingAircraft);
      if (this.airEnginesBtn) {
        this.airEnginesBtn.style.display = isPlane ? 'inline-flex' : 'none';
        this.airEnginesBtn.textContent = inspectedVeh.enginesOn
          ? 'Engines: Running'
          : 'Engines: Idle';
        this.airEnginesBtn.classList.toggle('active', inspectedVeh.enginesOn);
      }
      if (this.airLightsBtn) {
        this.airLightsBtn.style.display = isPlane ? 'inline-flex' : 'none';
        this.airLightsBtn.textContent = inspectedVeh.navLightsOn
          ? 'Lights: Nav & Strobe'
          : 'Lights: Off';
        this.airLightsBtn.classList.toggle('active', inspectedVeh.navLightsOn);
      }
      if (this.airBoardingBtn) {
        this.airBoardingBtn.style.display = isPlane ? 'inline-flex' : 'none';
        this.airBoardingBtn.textContent = inspectedVeh.boardingOpen
          ? 'Door: Open'
          : 'Door: Closed';
        this.airBoardingBtn.classList.toggle('active', inspectedVeh.boardingOpen);
      }
      if (this.airInteriorBtn) {
        const isAtr = inspectedVeh.type === 'prop_aircraft_atr72_01';
        this.airInteriorBtn.style.display = isAtr ? 'inline-flex' : 'none';
        this.airInteriorBtn.textContent = inspectedVeh.interiorView
          ? 'Cabin: Cutaway'
          : 'Cabin: Exterior';
        this.airInteriorBtn.classList.toggle('active', inspectedVeh.interiorView);
      }
      if (this.airCockpitBtn) {
        const isAtr = inspectedVeh.type === 'prop_aircraft_atr72_01';
        this.airCockpitBtn.style.display = isAtr ? 'inline-flex' : 'none';
        const inCockpit = Boolean(
          isAtr && this.aircraftCamera?.isInteriorMode(),
        );
        this.airCockpitBtn.classList.toggle('active', inCockpit);
      }
      if (this.inspectRotateBtn) this.inspectRotateBtn.style.display = 'none';
      if (this.inspectBulldozeBtn) this.inspectBulldozeBtn.textContent = 'Remove';
    } else if (inspectedWt) {
      const mode = inspectedWt.instance.getAlertMode();
      const slOn = inspectedWt.instance.isSearchlightEnabled();
      if (this.inspectTitleEl && this.lastInspectTitle !== 'Security Watchtower') {
        this.lastInspectTitle = 'Security Watchtower';
        this.inspectTitleEl.textContent = 'Security Watchtower';
      }
      const modeLabel = mode === 'high_alert' ? 'HIGH ALERT' : 'PATROL';
      if (this.inspectStatusEl && this.lastInspectStatus !== modeLabel) {
        this.lastInspectStatus = modeLabel;
        this.inspectStatusEl.textContent = modeLabel;
      }
      if (this.inspectRow2LabelEl && this.lastInspectRow2Label !== 'Footprint') {
        this.lastInspectRow2Label = 'Footprint';
        this.inspectRow2LabelEl.textContent = 'Footprint';
      }
      if (this.inspectResidentsEl && this.lastInspectResidents !== '4.0m × 4.0m') {
        this.lastInspectResidents = '4.0m × 4.0m';
        this.inspectResidentsEl.textContent = '4.0m × 4.0m';
      }
      if (this.inspectRow3LabelEl && this.lastInspectRow3Label !== 'Surveillance') {
        this.lastInspectRow3Label = 'Surveillance';
        this.inspectRow3LabelEl.textContent = 'Surveillance';
      }
      if (this.inspectEnergyEl && this.lastInspectEnergy !== 'Radar · Searchlight · PTZ') {
        this.lastInspectEnergy = 'Radar · Searchlight · PTZ';
        this.inspectEnergyEl.textContent = 'Radar · Searchlight · PTZ';
      }
      if (this.inspectTaxRowEl) this.inspectTaxRowEl.style.display = 'none';
      if (this.inspectSecurityRowEl) this.inspectSecurityRowEl.style.display = 'none';
      this.lastInspectIsCivic = null;
      if (this.wtSearchlightBtn) {
        this.wtSearchlightBtn.textContent = slOn ? 'Searchlight: On' : 'Searchlight: Off';
        this.wtSearchlightBtn.classList.toggle('active', slOn);
      }
      if (this.wtAlertBtn) {
        this.wtAlertBtn.textContent = mode === 'high_alert' ? 'Alert: High Alert' : 'Alert: Normal';
        this.wtAlertBtn.classList.toggle('active', mode === 'high_alert');
      }
      if (this.inspectRotateBtn) this.inspectRotateBtn.style.display = 'block';
      if (this.inspectBulldozeBtn) this.inspectBulldozeBtn.textContent = 'Remove';
    } else if (inspectedWall) {
      if (this.inspectTitleEl && this.lastInspectTitle !== 'Security Perimeter Wall') {
        this.lastInspectTitle = 'Security Perimeter Wall';
        this.inspectTitleEl.textContent = 'Security Perimeter Wall';
      }
      if (this.inspectStatusEl && this.lastInspectStatus !== 'ACTIVE') {
        this.lastInspectStatus = 'ACTIVE';
        this.inspectStatusEl.textContent = 'ACTIVE';
      }
      if (this.inspectRow2LabelEl && this.lastInspectRow2Label !== 'Length') {
        this.lastInspectRow2Label = 'Length';
        this.inspectRow2LabelEl.textContent = 'Length';
      }
      const lenStr = `${inspectedWall.length.toFixed(1)}m`;
      if (this.inspectResidentsEl && this.lastInspectResidents !== lenStr) {
        this.lastInspectResidents = lenStr;
        this.inspectResidentsEl.textContent = lenStr;
      }
      if (this.inspectRow3LabelEl && this.lastInspectRow3Label !== 'Construction') {
        this.lastInspectRow3Label = 'Construction';
        this.inspectRow3LabelEl.textContent = 'Construction';
      }
      if (this.inspectEnergyEl && this.lastInspectEnergy !== 'Limestone · Iron Pickets') {
        this.lastInspectEnergy = 'Limestone · Iron Pickets';
        this.inspectEnergyEl.textContent = 'Limestone · Iron Pickets';
      }
      if (this.inspectTaxRowEl) this.inspectTaxRowEl.style.display = 'none';
      if (this.inspectSecurityRowEl) this.inspectSecurityRowEl.style.display = 'none';
      this.lastInspectIsCivic = null;
      if (this.inspectRotateBtn) this.inspectRotateBtn.style.display = 'none';
      if (this.inspectBulldozeBtn) this.inspectBulldozeBtn.textContent = 'Remove Segment';
    } else if (inspectedRoad) {
      if (this.inspectTitleEl && this.lastInspectTitle !== 'One-Way Street') {
        this.lastInspectTitle = 'One-Way Street';
        this.inspectTitleEl.textContent = 'One-Way Street';
      }
      const dirStatus = inspectedRoad.directionSign === -1 ? 'ONE-WAY (REV)' : 'ONE-WAY (FWD)';
      if (this.inspectStatusEl && this.lastInspectStatus !== dirStatus) {
        this.lastInspectStatus = dirStatus;
        this.inspectStatusEl.textContent = dirStatus;
      }
      if (this.inspectRow2LabelEl && this.lastInspectRow2Label !== 'Length') {
        this.lastInspectRow2Label = 'Length';
        this.inspectRow2LabelEl.textContent = 'Length';
      }
      const lenStr = `${inspectedRoad.length.toFixed(1)}m`;
      if (this.inspectResidentsEl && this.lastInspectResidents !== lenStr) {
        this.lastInspectResidents = lenStr;
        this.inspectResidentsEl.textContent = lenStr;
      }
      if (this.inspectRow3LabelEl && this.lastInspectRow3Label !== 'Lanes') {
        this.lastInspectRow3Label = 'Lanes';
        this.inspectRow3LabelEl.textContent = 'Lanes';
      }
      if (this.inspectEnergyEl && this.lastInspectEnergy !== '2 Parallel Lanes · Clean') {
        this.lastInspectEnergy = '2 Parallel Lanes · Clean';
        this.inspectEnergyEl.textContent = '2 Parallel Lanes · Clean';
      }
      if (this.inspectTaxRowEl) this.inspectTaxRowEl.style.display = 'none';
      if (this.inspectSecurityRowEl) this.inspectSecurityRowEl.style.display = 'none';
      this.lastInspectIsCivic = null;
      if (this.inspectRotateBtn) this.inspectRotateBtn.style.display = 'none';
      if (this.inspectBulldozeBtn) this.inspectBulldozeBtn.textContent = 'Remove';
    } else if (inspectedChk) {
      const mode = inspectedChk.instance.getMode();
      if (this.inspectTitleEl && this.lastInspectTitle !== 'Street Security Checkpoint') {
        this.lastInspectTitle = 'Street Security Checkpoint';
        this.inspectTitleEl.textContent = 'Street Security Checkpoint';
      }
      const modeLabel = mode.toUpperCase();
      if (this.inspectStatusEl && this.lastInspectStatus !== modeLabel) {
        this.lastInspectStatus = modeLabel;
        this.inspectStatusEl.textContent = modeLabel;
      }
      if (this.inspectRow2LabelEl && this.lastInspectRow2Label !== 'Carriageway') {
        this.lastInspectRow2Label = 'Carriageway';
        this.inspectRow2LabelEl.textContent = 'Carriageway';
      }
      const widthStr = `${inspectedChk.asphaltWidth.toFixed(1)}m / ${inspectedChk.totalWidth.toFixed(1)}m`;
      if (this.inspectResidentsEl && this.lastInspectResidents !== widthStr) {
        this.lastInspectResidents = widthStr;
        this.inspectResidentsEl.textContent = widthStr;
      }
      if (this.inspectRow3LabelEl && this.lastInspectRow3Label !== 'Controls') {
        this.lastInspectRow3Label = 'Controls';
        this.inspectRow3LabelEl.textContent = 'Controls';
      }
      if (this.inspectEnergyEl && this.lastInspectEnergy !== 'Gates · Booms · Wedge · Bollards') {
        this.lastInspectEnergy = 'Gates · Booms · Wedge · Bollards';
        this.inspectEnergyEl.textContent = 'Gates · Booms · Wedge · Bollards';
      }
      if (this.inspectTaxRowEl) this.inspectTaxRowEl.style.display = 'none';
      if (this.inspectSecurityRowEl) this.inspectSecurityRowEl.style.display = 'none';
      this.lastInspectIsCivic = null;
      this.chkOpenBtn?.classList.toggle('active', mode === 'open');
      this.chkScreeningBtn?.classList.toggle('active', mode === 'screening');
      this.chkLockdownBtn?.classList.toggle('active', mode === 'lockdown');
      if (this.chkBoomBtn) {
        this.chkBoomBtn.style.display = mode === 'screening' ? 'inline-flex' : 'none';
      }
      if (this.inspectRotateBtn) this.inspectRotateBtn.style.display = 'none';
      if (this.inspectBulldozeBtn) this.inspectBulldozeBtn.textContent = 'Remove';
    } else if (inspected) {
      if (this.inspectRotateBtn) this.inspectRotateBtn.style.display = 'block';
      if (this.inspectBulldozeBtn) this.inspectBulldozeBtn.textContent = 'Bulldoze';
      const isTownHall = inspected.specId === 'civic_town_hall_01';
      const isEeob = inspected.specId === 'civic_eeob_01';
      const isBlair = inspected.specId === 'civic_blair_house_01';
      const isAirport = inspected.specId === 'civic_airport_terminal_01';
      const titleStr = isAirport
        ? 'Airport Terminal'
        : isBlair
          ? 'Blair House'
          : isEeob
            ? 'Eisenhower Executive Office Building'
            : isTownHall
              ? 'Urbania Town Hall'
              : 'Modern Stepped Home';
      if (titleStr !== this.lastInspectTitle) {
        this.lastInspectTitle = titleStr;
        if (this.inspectTitleEl) this.inspectTitleEl.textContent = titleStr;
      }

      const pct = Math.min(
        100,
        Math.round((inspected.constructionElapsedSec / inspected.constructionDurationSec) * 100),
      );
      const statusStr =
        inspected.stage === 'complete' && pct >= 100
          ? isAirport
            ? 'Gates G1–G3 Operational'
            : isBlair
              ? 'Presidential Guest House (1824)'
              : isEeob
                ? 'French Second Empire (1888)'
                : isTownHall
                  ? 'Active Local Government'
                  : 'Occupied'
          : `Under Construction (${pct}%)`;
      if (statusStr !== this.lastInspectStatus) {
        this.lastInspectStatus = statusStr;
        if (this.inspectStatusEl) this.inspectStatusEl.textContent = statusStr;
      }

      const row2Label = isAirport
        ? 'Footprint'
        : isBlair || isEeob
          ? 'Style'
          : isTownHall
            ? 'City Population'
            : 'Residents';
      if (row2Label !== this.lastInspectRow2Label) {
        this.lastInspectRow2Label = row2Label;
        if (this.inspectRow2LabelEl) this.inspectRow2LabelEl.textContent = row2Label;
      }

      const resStr = isAirport
        ? '96.0m × 58.0m'
        : isBlair
          ? 'Federal & Greek Revival Townhouses'
          : isEeob
            ? 'French Second Empire (1888)'
            : isTownHall
              ? totalPop.toLocaleString('en-US')
              : `${inspected.residents} / ${inspected.maxResidents}`;
      if (resStr !== this.lastInspectResidents) {
        this.lastInspectResidents = resStr;
        if (this.inspectResidentsEl) this.inspectResidentsEl.textContent = resStr;
      }

      const row3Label = isAirport || isBlair || isEeob ? 'Features' : isTownHall ? 'Helipad Status' : 'Energy';
      if (row3Label !== this.lastInspectRow3Label) {
        this.lastInspectRow3Label = row3Label;
        if (this.inspectRow3LabelEl) this.inspectRow3LabelEl.textContent = row3Label;
      }

      const energyStr = isAirport
        ? 'VIP Terrace · Lift · Runway 09/27 · 3 Gates'
        : isBlair
          ? 'Green Canopy · Twin Flags · Rear Garden'
          : isEeob
            ? 'Double Courtyards · Verdigris Copper Roofs · Executive Federal Offices'
            : isTownHall
              ? 'Ready (Civic Airpad)'
              : 'Solar Assisted';
      if (isAirport) {
        const termCtrl = inspected.rootGroup.userData['terminalController'] as AirportTerminalController | undefined;
        if (termCtrl) {
          const isEve = termCtrl.getLightingMode() === 'evening';
          const ext = termCtrl.isJetBridgesExtended();
          if (this.airportLightingBtn) {
            this.airportLightingBtn.textContent = isEve ? 'Lighting: Evening Glow' : 'Lighting: Day';
            this.airportLightingBtn.classList.toggle('active', isEve);
          }
          if (this.airportBridgesBtn) {
            this.airportBridgesBtn.textContent = ext ? 'Jet Bridges: Boarding Ready' : 'Jet Bridges: Retracted';
            this.airportBridgesBtn.classList.toggle('active', ext);
          }
        }
      }
      if (energyStr !== this.lastInspectEnergy) {
        this.lastInspectEnergy = energyStr;
        if (this.inspectEnergyEl) this.inspectEnergyEl.textContent = energyStr;
      }

      if (isTownHall !== this.lastInspectIsCivic) {
        this.lastInspectIsCivic = isTownHall;
        if (this.inspectTaxRowEl) {
          this.inspectTaxRowEl.style.display = isTownHall ? 'flex' : 'none';
        }
        if (this.inspectSecurityRowEl) {
          this.inspectSecurityRowEl.style.display = isTownHall ? 'flex' : 'none';
        }
      }

      if (isTownHall) {
        const rate = inspected.taxRate ?? 9;
        if (rate !== this.lastInspectTax) {
          this.lastInspectTax = rate;
          for (const btn of this.taxBtns) {
            btn.classList.toggle('active', Number(btn.dataset['tax']) === rate);
          }
        }
      }
    }

    // Format in-game clock: start at Day 1 • 09:00, 1 sim second = 1 in-game minute
    const totalMinutes = 9 * 60 + Math.floor(this.state.simTimeSeconds);
    const day = Math.floor(totalMinutes / (24 * 60)) + 1;
    const minsOfDay = totalMinutes % (24 * 60);
    const hh = String(Math.floor(minsOfDay / 60)).padStart(2, '0');
    const mm = String(minsOfDay % 60).padStart(2, '0');
    const clockStr = `Day ${day} • ${hh}:${mm}`;
    if (clockStr !== this.lastClockStr) {
      this.lastClockStr = clockStr;
      if (this.clockEl) {
        this.clockEl.textContent = clockStr;
      }
    }

    // Diff-only sync for Aircraft Multi-Camera Bar
    const hasAtr = Boolean(this.vehiclePropManager?.getLatestATR72());
    const camSession = Boolean(this.aircraftCamera?.isSessionActive());
    const showAirCam =
      hasAtr &&
      (camSession || this.state.toolMode === 'hand' || this.state.toolMode === 'inspect');
    if (showAirCam !== this.lastAirCamVisible) {
      this.lastAirCamVisible = showAirCam;
      if (this.aircraftCamBarEl) {
        this.aircraftCamBarEl.style.display = showAirCam ? 'flex' : 'none';
      }
    }
    const activePreset: AircraftCameraPreset = this.aircraftCamera?.getActivePreset() ?? 1;
    if (activePreset !== this.lastAirCamPreset) {
      this.lastAirCamPreset = activePreset;
      for (const btn of this.aircraftCamBtns) {
        const p = Number(btn.dataset['aircam']);
        btn.classList.toggle('active', p === activePreset);
      }
    }
    const showHint = showAirCam && Boolean(this.aircraftCamera?.isInteriorMode());
    if (showHint !== this.lastAirCamHintVisible) {
      this.lastAirCamHintVisible = showHint;
      if (this.aircraftCamHintEl) {
        this.aircraftCamHintEl.style.display = showHint ? 'block' : 'none';
      }
    }
  }

  private setupHorizontalDrawerScroll(el: HTMLElement | null): void {
    if (!el) return;

    // Convert vertical mouse wheel to horizontal tray scroll and stop zoom leak to 3D canvas.
    el.addEventListener(
      'wheel',
      (e: WheelEvent) => {
        e.stopPropagation();
        if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
          e.preventDefault();
          el.scrollLeft += e.deltaY;
        }
      },
      { passive: false },
    );

    let isDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let didDrag = false;
    let suppressClick = false;

    el.addEventListener('pointerdown', (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      isDown = true;
      didDrag = false;
      startX = e.clientX;
      startScrollLeft = el.scrollLeft;
    });

    window.addEventListener('pointermove', (e: PointerEvent) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (!didDrag && Math.abs(dx) > 6) {
        didDrag = true;
      }
      if (didDrag) {
        el.scrollLeft = startScrollLeft - dx;
      }
    });

    const endDrag = () => {
      if (!isDown) return;
      isDown = false;
      if (didDrag) {
        suppressClick = true;
        window.setTimeout(() => {
          suppressClick = false;
        }, 0);
      }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    el.addEventListener(
      'click',
      (e: MouseEvent) => {
        if (suppressClick) {
          e.preventDefault();
          e.stopPropagation();
          suppressClick = false;
        }
      },
      true,
    );
  }
}
