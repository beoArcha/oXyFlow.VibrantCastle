import { Player, Enemy, Entity, Projectile, GameSettings } from "@game/types";
import { CameraManager } from "../engine/cameraManager";
import { ParticleSystem } from "../engine/particleSystem";
import { GameRenderer } from "../renderer/renderer";
import { LocationDefinition } from "../locations";
import { fpsManager } from "../engine/fpsManager";
import { debugManager } from "../debug/debugManager";
import { defaultLocationAssetLifecycle } from "../locations/locationAssetLifecycle";

export interface IEngineFrameRenderHost {
  getRenderer(): GameRenderer | null;
  cameraManager: CameraManager;
  particleSystem: ParticleSystem;
  players: Player[];
  enemies: Enemy[];
  entities: Entity[];
  projectiles: Projectile[];
  levelWidth: number;
  levelHeight: number;
  currentLocation?: LocationDefinition;
  settings: GameSettings;
  simulationTicks: number;
  isPaused: boolean;
}

/**
 * Executes decoupled Canvas 2D scene rendering pass with camera tracking and sub-pixel interpolation.
 * Holds per-engine frame buffers only; location entry state lives in the shared asset lifecycle.
 */
export class EngineFrameRenderer {
  private readonly fpsInfoBuffer = {
    targetFps: 60,
    measuredFps: 60,
    showFps: false,
  };

  public render(host: IEngineFrameRenderHost, interpolationAlpha: number = 1.0): void {
    const renderer = host.getRenderer();
    if (!renderer) return;

    // Starts layer preload/eviction only when the lifecycle's current location differs (allocation-free check).
    const locationId = host.currentLocation?.id;
    if (locationId !== undefined && locationId !== defaultLocationAssetLifecycle.currentLocationId) {
      void defaultLocationAssetLifecycle.enterLocation(locationId);
    }

    const cameraState = host.cameraManager.update(
      host.players,
      renderer.viewportWidth,
      renderer.viewportHeight,
      host.levelWidth,
      host.levelHeight
    );

    const continuousTick =
      host.simulationTicks +
      (host.isPaused ? 0 : interpolationAlpha * (debugManager.state.timeScale || 1.0));

    const fpsInfo = this.fpsInfoBuffer;
    fpsInfo.targetFps = fpsManager.getTargetFps();
    fpsInfo.measuredFps = fpsManager.getMeasuredFps();
    fpsInfo.showFps = !!host.settings.display.showFpsCounter;

    renderer.render(
      host.players,
      host.enemies,
      host.entities,
      host.projectiles,
      host.particleSystem.getParticles(),
      cameraState,
      host.levelWidth,
      host.levelHeight,
      host.currentLocation,
      host.settings.language,
      continuousTick,
      fpsInfo
    );
  }
}
