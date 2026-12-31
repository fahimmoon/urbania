import type { LifecycleModule, ToolMode } from '../../core/types';

export type ShortcutDockTab = 'roads' | 'homes' | 'shops' | 'services' | 'vehicles';

export interface KeyboardManagerCallbacks {
  onDockTab: (tab: ShortcutDockTab) => void;
  onSelectTool: (tool: ToolMode) => void;
  onEscape: () => void;
  onRotate: (fine15Deg: boolean) => void;
  onFlip: () => void;
  onToggleGrid: () => void;
  onOrbitKey: (dir: -1 | 1, down: boolean) => void;
  onCenterCamera: () => void;
  onTogglePause: () => void;
  onStepSpeed: (delta: -1 | 1) => void;
  onTogglePhotoMode: () => void;
  onToggleShortcutsHelp: () => void;
  onInfoViewsToggle: () => void;
  onStepFloor?: (delta: -1 | 1) => void;
  isAircraftCameraKeysActive?: () => boolean;
  onAircraftCameraPreset?: (preset: 1 | 2 | 3 | 4 | 5) => void;
  isBuildMode: () => boolean;
  onBuildOrbitRotate: (dir: -1 | 1) => void;
}

export interface PanKeyState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
}

/**
 * Centralized keyboard shortcut manager across City Mode, Build/Placement Tools,
 * Camera Navigation, Simulation Speed, Photo Mode, and Shortcuts Help.
 */
export class KeyboardManager implements LifecycleModule {
  readonly panState: PanKeyState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
  };

  private readonly cb: KeyboardManagerCallbacks;
  private readonly onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);
  private readonly onKeyUpBound = (e: KeyboardEvent) => this.handleKeyUp(e);
  private readonly onBlurBound = () => this.resetHeldKeys();

  constructor(callbacks: KeyboardManagerCallbacks) {
    this.cb = callbacks;
  }

  init(): void {
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  update(_dt: number): void {}

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
  }

  private resetHeldKeys(): void {
    this.panState.forward = false;
    this.panState.backward = false;
    this.panState.left = false;
    this.panState.right = false;
    this.panState.sprint = false;
    this.cb.onOrbitKey(-1, false);
    this.cb.onOrbitKey(1, false);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target?.isContentEditable
    ) {
      return;
    }

    const code = event.code;
    const key = event.key.toLowerCase();

    // Prevent browser scroll/focus hijacking on game navigation keys
    if (
      code === 'Space' ||
      code === 'Tab' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'PageUp' ||
      code === 'PageDown'
    ) {
      event.preventDefault();
    }

    if (event.key === 'Shift') {
      this.panState.sprint = true;
    }

    // Held camera pan keys (WASD + Arrows)
    if (key === 'w' || code === 'ArrowUp') {
      this.panState.forward = true;
      return;
    }
    if (key === 's' || code === 'ArrowDown') {
      this.panState.backward = true;
      return;
    }
    if (key === 'a' || code === 'ArrowLeft') {
      this.panState.left = true;
      return;
    }
    if (key === 'd' || code === 'ArrowRight') {
      this.panState.right = true;
      return;
    }

    // Aircraft multi-camera presets (1-5) take priority when an ATR-72 session/inspection is active
    if (key >= '1' && key <= '5') {
      if (this.cb.isAircraftCameraKeysActive?.()) {
        this.cb.onAircraftCameraPreset?.(Number(key) as 1 | 2 | 3 | 4 | 5);
        return;
      }
    }

    // Build Trays (1-5)
    if (key === '1') {
      this.cb.onDockTab('roads');
      return;
    }
    if (key === '2') {
      this.cb.onDockTab('homes');
      return;
    }
    if (key === '3') {
      this.cb.onDockTab('shops');
      return;
    }
    if (key === '4') {
      this.cb.onDockTab('services');
      return;
    }
    if (key === '5' || key === 'v') {
      this.cb.onDockTab('vehicles');
      return;
    }

    // Tools
    if (key === 'i') {
      this.cb.onSelectTool('inspect');
      return;
    }
    if (key === 'x' || code === 'Delete' || key === 'b') {
      this.cb.onSelectTool('bulldoze');
      return;
    }
    if (code === 'Escape') {
      this.cb.onEscape();
      return;
    }

    // Precision Placement & Road Editing
    if (key === 'r') {
      if (this.cb.isBuildMode()) {
        this.cb.onRotate(event.shiftKey);
      } else {
        this.cb.onSelectTool('road');
      }
      return;
    }
    if (key === 'f') {
      this.cb.onFlip();
      return;
    }
    if (key === 'g') {
      this.cb.onToggleGrid();
      return;
    }

    // Camera Orbit & Center
    if (key === 'q') {
      if (this.cb.isBuildMode()) {
        this.cb.onBuildOrbitRotate(-1);
      } else {
        this.cb.onOrbitKey(1, true);
      }
      return;
    }
    if (key === 'e') {
      if (this.cb.isBuildMode()) {
        this.cb.onBuildOrbitRotate(1);
      } else {
        this.cb.onOrbitKey(-1, true);
      }
      return;
    }
    if (code === 'Home' || key === 'c') {
      this.cb.onCenterCamera();
      return;
    }

    // Interior Cutaway Step (when supported)
    if (code === 'PageUp' || event.key === ']') {
      this.cb.onStepFloor?.(1);
      return;
    }
    if (code === 'PageDown' || event.key === '[') {
      this.cb.onStepFloor?.(-1);
      return;
    }

    // Simulation Speed, Photo Mode & Help
    if (key === 'p' || code === 'Space') {
      this.cb.onTogglePause();
      return;
    }
    if (event.key === '=' || event.key === '+') {
      this.cb.onStepSpeed(1);
      return;
    }
    if (event.key === '-' || event.key === '_') {
      this.cb.onStepSpeed(-1);
      return;
    }
    if (code === 'Tab') {
      this.cb.onTogglePhotoMode();
      return;
    }
    if (key === 'h' || event.key === '?') {
      this.cb.onToggleShortcutsHelp();
      return;
    }
    if (key === 'n') {
      this.cb.onInfoViewsToggle();
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const code = event.code;
    const key = event.key.toLowerCase();
    if (event.key === 'Shift') {
      this.panState.sprint = false;
    }
    if (key === 'w' || code === 'ArrowUp') this.panState.forward = false;
    if (key === 's' || code === 'ArrowDown') this.panState.backward = false;
    if (key === 'a' || code === 'ArrowLeft') this.panState.left = false;
    if (key === 'd' || code === 'ArrowRight') this.panState.right = false;
    if (key === 'q') this.cb.onOrbitKey(1, false);
    if (key === 'e') this.cb.onOrbitKey(-1, false);
  }
}
