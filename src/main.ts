import { BuildingConstructionSystem } from './buildings/BuildingConstructionSystem';
import { BuildingPlacementSystem } from './buildings/BuildingPlacementSystem';
import { EventBus } from './core/EventBus';
import type { Vec2 } from './core/types';
import { CameraInputController } from './engine/CameraInputController';
import { SceneManager } from './engine/SceneManager';
import { SolidColliderRegistry } from './game/collision/SolidColliderRegistry';
import { KeyboardManager } from './game/input/KeyboardManager';
import { RoadCheckpointManager } from './game/props/RoadCheckpointManager';
import { SecurityWallManager } from './game/props/SecurityWallProp';
import { isVehiclePropId, VehiclePropManager } from './game/props/VehiclePropManager';
import { WatchtowerManager } from './game/props/WatchtowerManager';
import { DrivewayConnector } from './game/roads/DrivewayConnector';
import { AircraftCameraController } from './game/vehicles/AircraftCameraController';
import { EnvironmentBackdrop } from './game/world/EnvironmentBackdrop';
import { RoadChunkRenderer } from './roads/RoadChunkRenderer';
import { RoadGraph } from './roads/RoadGraph';
import { CitySimulation } from './simulation/CitySimulation';
import { PedestrianRenderer } from './simulation/PedestrianRenderer';
import { VehicleTrafficSystem } from './traffic/VehicleTrafficSystem';
import { CityHudController } from './ui/CityHudController';

function bootstrap(): void {
  const appEl = document.getElementById('app');
  if (!appEl) {
    throw new Error('Missing #app container in index.html');
  }
  const perfOverlayEl = document.getElementById('perf-overlay');

  const eventBus = new EventBus();
  const sceneManager = new SceneManager({
    container: appEl,
    perfOverlayEl,
  });
  sceneManager.init();

  const simulation = new CitySimulation(eventBus);
  simulation.init();

  const roadGraph = new RoadGraph(simulation.state, eventBus);
  roadGraph.init();

  const roadChunks = new RoadChunkRenderer(sceneManager.scene, simulation.state);
  roadChunks.init();

  const construction = new BuildingConstructionSystem(sceneManager.scene);
  construction.init();

  const buildingPlacement = new BuildingPlacementSystem(
    sceneManager.scene,
    simulation.state,
    roadGraph,
    construction,
  );
  buildingPlacement.init();

  const solidRegistry = new SolidColliderRegistry();
  buildingPlacement.setSolidRegistry(solidRegistry);

  const checkpointManager = new RoadCheckpointManager(
    sceneManager.scene,
    simulation.state,
    roadGraph,
    solidRegistry,
  );
  checkpointManager.init();
  checkpointManager.setOnChanged((dirtyChunks) => {
    for (const key of dirtyChunks) {
      roadChunks.markChunkDirty(key);
    }
  });

  const watchtowerManager = new WatchtowerManager(
    sceneManager.scene,
    simulation.state,
    solidRegistry,
  );
  watchtowerManager.init();

  const vehiclePropManager = new VehiclePropManager(
    sceneManager.scene,
    simulation.state,
    solidRegistry,
    () => sceneManager.markShadowsDirty(),
  );
  vehiclePropManager.init();

  const securityWallManager = new SecurityWallManager(
    sceneManager.scene,
    simulation.state,
    solidRegistry,
    () => {
      const pts: Vec2[] = [];
      for (const cp of checkpointManager.checkpoints) {
        const halfW = cp.totalWidth * 0.5 + 0.15;
        const cos = Math.cos(cp.rotationY);
        const sin = Math.sin(cp.rotationY);
        pts.push({ x: cp.position.x + halfW * cos, z: cp.position.z - halfW * sin });
        pts.push({ x: cp.position.x - halfW * cos, z: cp.position.z + halfW * sin });
      }
      for (const tw of watchtowerManager.towers) {
        const cos = Math.cos(tw.rotationY);
        const sin = Math.sin(tw.rotationY);
        const corners = [
          [-1.9, -1.9],
          [1.9, -1.9],
          [1.9, 1.9],
          [-1.9, 1.9],
        ] as const;
        for (const [lx, lz] of corners) {
          pts.push({
            x: tw.position.x + lx * cos + lz * sin,
            z: tw.position.z - lx * sin + lz * cos,
          });
        }
      }
      return pts;
    },
  );
  securityWallManager.init();

  const drivewayConnector = new DrivewayConnector(sceneManager.scene);
  roadChunks.setDrivewayBlocker(
    (x, z, margin) =>
      drivewayConnector.isBlockedByDriveway(x, z, margin) ||
      checkpointManager.isBlockedByCheckpoint(x, z, margin),
  );
  const refreshDriveways = () => {
    const dirtyChunks = drivewayConnector.rebuild(
      buildingPlacement.buildings,
      simulation.state,
    );
    for (const key of dirtyChunks) {
      roadChunks.markChunkDirty(key);
    }
    sceneManager.markShadowsDirty();
  };
  buildingPlacement.setOnBuildingsChanged(refreshDriveways);
  const unsubRoadRebuild = eventBus.on('road:graphRebuilt', refreshDriveways);
  refreshDriveways();

  const cameraInput = new CameraInputController({
    camera: sceneManager.camera,
    domElement: sceneManager.renderer.domElement,
    eventBus,
    scene: sceneManager.scene,
    roadGraph,
    roadChunks,
    buildingPlacement,
    solidRegistry,
    checkpointManager,
    isCheckpointSelected: () => simulation.state.selectedBuildingCatalogId === 'prop_road_checkpoint_01',
    watchtowerManager,
    isWatchtowerSelected: () => simulation.state.selectedBuildingCatalogId === 'prop_security_watchtower_01',
    securityWallManager,
    isWallSelected: () => simulation.state.selectedBuildingCatalogId === 'prop_security_wall_01',
    vehiclePropManager,
    getSelectedVehiclePropType: () =>
      isVehiclePropId(simulation.state.selectedBuildingCatalogId)
        ? simulation.state.selectedBuildingCatalogId
        : null,
  });
  cameraInput.init();

  // Smart startup camera focus: frame existing city if saved, else flattering Day 1 3/4 angle
  const nodeList = Object.values(simulation.state.nodes);
  if (buildingPlacement.buildings.length > 0 || nodeList.length > 0) {
    let sumX = 0;
    let sumZ = 0;
    let count = 0;
    for (const b of buildingPlacement.buildings) {
      sumX += b.position.x;
      sumZ += b.position.z;
      count++;
    }
    for (const n of nodeList) {
      sumX += n.position.x;
      sumZ += n.position.z;
      count++;
    }
    if (count > 0) {
      const cx = sumX / count;
      const cz = sumZ / count;
      cameraInput.controls.target.set(cx, 0, cz);
      sceneManager.camera.position.set(cx + 64, 52, cz + 64);
      cameraInput.controls.update();
    }
  }

  const backdrop = new EnvironmentBackdrop(sceneManager.scene);
  backdrop.init(
    buildingPlacement.buildings.map((b) => ({
      minX: b.position.x - 45,
      maxX: b.position.x + 45,
      minZ: b.position.z - 45,
      maxZ: b.position.z + 45,
    })),
  );

  const traffic = new VehicleTrafficSystem(simulation.state);
  traffic.init();

  const pedestrians = new PedestrianRenderer(sceneManager.scene, simulation.state);
  pedestrians.init();

  let hudRef: CityHudController | null = null;
  const aircraftCamera = new AircraftCameraController({
    camera: sceneManager.camera,
    controls: cameraInput.controls,
    domElement: sceneManager.renderer.domElement,
    eventBus,
    vehiclePropManager,
    onStateChange: () => hudRef?.syncDomNow(),
  });
  aircraftCamera.init();
  cameraInput.setExternalCameraActiveCheck(() => aircraftCamera.isCameraOwned());

  const hud = new CityHudController(
    simulation.state,
    eventBus,
    buildingPlacement,
    checkpointManager,
    watchtowerManager,
    securityWallManager,
    roadGraph,
    roadChunks,
    vehiclePropManager,
    aircraftCamera,
  );
  hudRef = hud;
  hud.init();

  const keyboard = new KeyboardManager({
    onDockTab: (tab) => hud.activateDockTabPublic(tab),
    onSelectTool: (tool) => hud.selectToolPublic(tool),
    onEscape: () => {
      if (hud.isShortcutsHelpOpen()) {
        hud.closeShortcutsHelp();
      } else if (aircraftCamera.isSessionActive()) {
        aircraftCamera.exitSession();
      } else {
        cameraInput.cancelOrHand();
      }
    },
    isAircraftCameraKeysActive: () =>
      aircraftCamera.isSessionActive() || hud.isATR72Inspected(),
    onAircraftCameraPreset: (preset) => {
      aircraftCamera.selectPreset(preset, hud.getInspectedOrFallbackATR72Id());
      hud.syncDomNow();
    },
    onRotate: (fine15Deg) => {
      if (!hud.rotateInspectedIfAny(fine15Deg)) {
        cameraInput.rotateActivePreview(fine15Deg ? (15 * Math.PI) / 180 : Math.PI / 2);
      }
    },
    onFlip: () => {
      if (!hud.flipInspectedIfAny()) {
        cameraInput.flipActivePreview();
      }
    },
    onToggleGrid: () => hud.toggleAngleSnapPublic(),
    onOrbitKey: (dir, down) => cameraInput.setOrbitKey(dir, down),
    onCenterCamera: () => cameraInput.centerCameraOnOrigin(),
    onTogglePause: () => hud.togglePausePublic(),
    onStepSpeed: (delta) => hud.stepSimSpeedPublic(delta),
    onTogglePhotoMode: () => hud.togglePhotoMode(),
    onToggleShortcutsHelp: () => hud.toggleShortcutsHelp(),
    onInfoViewsToggle: () => hud.toggleInfoViews(),
    isBuildMode: () => cameraInput.isBuildMode(),
    onBuildOrbitRotate: (dir) => cameraInput.rotateActivePreview(dir * (Math.PI / 2)),
  });
  keyboard.init();
  cameraInput.setPanState(keyboard.panState);
  aircraftCamera.setPanState(keyboard.panState);

  let lastTimeMs = performance.now();
  let rafId = 0;

  const frame = (nowMs: number) => {
    const dt = Math.min((nowMs - lastTimeMs) / 1000, 0.05);
    lastTimeMs = nowMs;

    cameraInput.update(dt);
    aircraftCamera.update(dt);
    backdrop.update(dt);
    simulation.update(dt);
    construction.update(dt);
    buildingPlacement.update(dt);
    checkpointManager.update(dt);
    watchtowerManager.update(dt);
    securityWallManager.update(dt);
    vehiclePropManager.update(dt);
    traffic.update(dt);
    pedestrians.update(dt);
    roadChunks.update(dt);
    hud.update(dt);
    sceneManager.updateShadowTracking(
      cameraInput.controls.target.x,
      cameraInput.controls.target.z,
      dt,
      simulation.state.simSpeed > 0,
    );
    sceneManager.update(dt);

    rafId = window.requestAnimationFrame(frame);
  };

  rafId = window.requestAnimationFrame(frame);

  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    unsubRoadRebuild();
    keyboard.dispose();
    aircraftCamera.dispose();
    vehiclePropManager.dispose();
    securityWallManager.dispose();
    watchtowerManager.dispose();
    checkpointManager.dispose();
    drivewayConnector.dispose();
    solidRegistry.clear();
    hud.dispose();
    pedestrians.dispose();
    traffic.dispose();
    buildingPlacement.dispose();
    construction.dispose();
    roadChunks.dispose();
    roadGraph.dispose();
    simulation.dispose();
    cameraInput.dispose();
    backdrop.dispose();
    sceneManager.dispose();
    eventBus.clear();
  });
}

bootstrap();
