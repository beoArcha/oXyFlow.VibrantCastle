import {
  Player,
  Enemy,
  Entity,
  SoundType,
  ParticleBurstType,
  PlayerId,
  Vector2D,
} from "../types";
import { LocationId, LocationDefinition, getLocation, getNextLocation } from "./index";
import { LevelDesigner } from "./levels";
import { statsManager } from "../logic/stats";
import { advanceStructureAnimations } from "./structureAnimationClock";
import { isValidIndex } from "../utils/isValidIndex";
import { unlockLeverGates } from "./leverGateUnlock";
import { hasCrossedCheckpointX } from "./checkpoints";
import { isPlayerAlive } from "../logic/playerDeath";

/**
 * Context interface provided by GameEngine to LevelLifecycleManager.
 * Allows level lifecycle operations without hard coupling to engine internals.
 */
export interface ILevelLifecycleContext {
  getPlayers(): Player[];
  setPlayers(players: Player[]): void;
  getEnemies(): Enemy[];
  setEnemies(enemies: Enemy[]): void;
  getEntities(): Entity[];
  setEntities(entities: Entity[]): void;
  clearProjectiles(): void;
  getIsTwoPlayer(): boolean;
  setIsTwoPlayer(enabled: boolean): void;
  getDefaultPrimaryCharacter?(): "valen" | "aurelia";
  getViewportSize(): { width: number; height: number };
  snapCamera(players: Player[], levelWidth: number, levelHeight: number): void;
  triggerNarration(key: string): void;
  resetNarration(): void;
  playSFX(type: SoundType): void;
  setMusicIntensity(intensity: number): void;
  spawnBurst(x: number, y: number, color: string, type: ParticleBurstType, count: number): void;
  stopEngine(): void;
  startEngine(): void;
  isRunning(): boolean;
  notifyReact(): void;
  /** Called on every level reset (load, reset, portal, two-player toggle) to restart simulation randomness. */
  onLevelReset(): void;
}

/**
 * Interface contract for Level Lifecycle management.
 */
export interface ILevelLifecycleManager {
  currentLocationId: LocationId;
  currentLocation: LocationDefinition;
  levelWidth: number;
  levelHeight: number;
  spawnPoint: { x: number; y: number };
  isVictory: boolean;
  isDefeat: boolean;
  isLevelTransitionPending: boolean;
  portalCooldownTimer: number;
  /** True while a hero overlaps an `activation: "interact"` portal (HUD prompt badge, VC-157). */
  isInteractPromptVisible: boolean;
  /** Mid-map checkpoint passed on this location (VC-157); null until a hero passes it. Cleared on every level reset. */
  readonly activeCheckpoint: Vector2D | null;

  setInteractPromptVisible(visible: boolean): void;

  /** Activates the location's `checkpoint_mid` when a living hero crosses its x. Runs once per simulation step. */
  updateCheckpointProgress(players: Player[]): void;

  /** Defeat restart: respawns at the active checkpoint (or the map start) with full vitals and kept progression. */
  restartFromCheckpoint(): void;

  loadLocation(
    locationId: LocationId,
    targetSpawnPoint?: { x: number; y: number },
    preservePlayerStats?: boolean
  ): void;

  resetLevel(
    locationId?: LocationId,
    customSpawnPoint?: { x: number; y: number },
    preservePlayerStats?: boolean,
    p1CharacterId?: "valen" | "aurelia"
  ): void;

  setTwoPlayerMode(enabled: boolean, preserveStats?: boolean): void;

  advanceToNextLocation(): void;

  handleLeverUnlocks(triggerId: string, lever?: Entity): void;

  handleGoalCompletion(portalEntity?: Entity): void;

  decrementCooldowns(stepDt?: number): void;

  advanceStructureAnimations(dt: number): void;

  consumeLevelTransitionPending(): boolean;
}

/**
 * LevelLifecycleManager encapsulates level loading, state transitions,
 * portal teleportation, lever gates, and two-player spawn positioning.
 */
export class LevelLifecycleManager implements ILevelLifecycleManager {
  public currentLocationId: LocationId = "courtyard";
  public currentLocation: LocationDefinition = getLocation("courtyard");
  public levelWidth: number = 2400;
  public levelHeight: number = 800;
  public spawnPoint: { x: number; y: number } = { x: 100, y: 400 };
  public isVictory: boolean = false;
  public isDefeat: boolean = false;
  public isLevelTransitionPending: boolean = false;
  public portalCooldownTimer: number = 0;
  public isInteractPromptVisible: boolean = false;
  public activeCheckpoint: Vector2D | null = null;
  /**
   * Hero x at the previous simulation step, per player slot (P1, P2). Seeded from the spawn positions on every
   * reset so a crossing on the first step is detected; null for an empty slot.
   */
  private readonly checkpointProbeX: (number | null)[] = [null, null];

  constructor(private readonly context: ILevelLifecycleContext) {}

  /** Updates the interact prompt flag and notifies React only when it actually changes. */
  public setInteractPromptVisible(visible: boolean): void {
    if (this.isInteractPromptVisible === visible) return;
    this.isInteractPromptVisible = visible;
    this.context.notifyReact();
  }

  public updateCheckpointProgress(players: Player[]): void {
    const checkpoint = this.currentLocation.checkpointMid;
    for (let i = 0; i < this.checkpointProbeX.length && i < players.length; i++) {
      const player = players[i];
      const previousX = this.checkpointProbeX[i];
      this.checkpointProbeX[i] = player.x;
      if (!checkpoint || previousX === null || !isPlayerAlive(player)) continue;
      if (hasCrossedCheckpointX(previousX, player.x, checkpoint.x)) {
        this.activeCheckpoint = checkpoint;
      }
    }
  }

  /** Records each hero's spawn x as the previous-step x, so a checkpoint crossing on the first step counts. */
  private seedCheckpointProbe(players: Player[]): void {
    for (let i = 0; i < this.checkpointProbeX.length; i++) {
      this.checkpointProbeX[i] = isValidIndex(i, players.length) ? players[i].x : null;
    }
  }

  public restartFromCheckpoint(): void {
    const checkpoint = this.activeCheckpoint;
    this.resetLevel(undefined, checkpoint ?? undefined, true);
    // The reset clears the checkpoint; the defeat restart keeps it for the next death.
    this.activeCheckpoint = checkpoint;
    for (const player of this.context.getPlayers()) {
      player.health = player.maxHealth;
      player.mana = player.maxMana;
      player.stamina = player.maxStamina;
      player.invulnTicks = 0;
    }
    this.context.notifyReact();
  }

  public loadLocation(
    locationId: LocationId,
    targetSpawnPoint?: { x: number; y: number },
    preservePlayerStats: boolean = true
  ): void {
    this.currentLocationId = locationId;
    this.resetLevel(locationId, targetSpawnPoint, preservePlayerStats);
    if (!this.context.isRunning()) {
      this.context.startEngine();
    }
  }

  /** Character of the first live player, or undefined when no player exists yet. */
  private firstPlayerCharacterId(): "valen" | "aurelia" | undefined {
    const players = this.context.getPlayers();
    return isValidIndex(0, players.length) ? players[0].characterId : undefined;
  }

  public resetLevel(
    locationId?: LocationId,
    customSpawnPoint?: { x: number; y: number },
    preservePlayerStats: boolean = false,
    p1CharacterId?: "valen" | "aurelia"
  ): void {
    if (locationId) {
      this.currentLocationId = locationId;
    }
    this.context.onLevelReset();
    const targetLocId = this.currentLocationId || "courtyard";
    const resolvedP1Char =
      p1CharacterId ??
      (preservePlayerStats ? this.firstPlayerCharacterId() : undefined) ??
      this.context.getDefaultPrimaryCharacter?.() ??
      this.firstPlayerCharacterId() ??
      "valen";

    const data = LevelDesigner.createLocationState(
      targetLocId,
      this.context.getIsTwoPlayer(),
      customSpawnPoint,
      preservePlayerStats ? this.context.getPlayers() : undefined,
      resolvedP1Char
    );

    this.context.setPlayers(data.players);
    this.context.setEnemies(data.enemies);
    for (let i = 0; i < data.entities.length; i++) {
      const ent = data.entities[i];
      if (ent.vx !== undefined || ent.vy !== undefined) {
        ent.prevX = ent.x;
        ent.prevY = ent.y;
      }
    }
    this.context.setEntities(data.entities);
    this.context.clearProjectiles();

    this.levelWidth = data.levelWidth;
    this.levelHeight = data.levelHeight;
    this.spawnPoint = data.spawnPoint;
    this.currentLocation = data.location;

    // Explicitly maintain engine settings in sync with active player session
    this.context.setIsTwoPlayer(data.players.length > 1);

    this.isVictory = false;
    this.isDefeat = false;
    this.isLevelTransitionPending = false;
    this.portalCooldownTimer = 45;
    this.isInteractPromptVisible = false;
    this.activeCheckpoint = null;
    this.seedCheckpointProbe(data.players);
    this.context.resetNarration();

    this.context.snapCamera(data.players, this.levelWidth, this.levelHeight);

    this.context.triggerNarration(this.currentLocation.openingNarrationKey || "narrationOpening");
    this.context.setMusicIntensity(this.currentLocation.theme.musicIntensity);
    this.context.notifyReact();
  }

  public setTwoPlayerMode(enabled: boolean, preserveStats: boolean = true): void {
    this.context.setIsTwoPlayer(enabled);
    const players = this.context.getPlayers();
    if (preserveStats && players.length > 0) {
      if (enabled && players.length === 1) {
        const p1 = players[0];
        const p2Offset = this.currentLocation?.p2SpawnOffset || { x: 40, y: 0 };
        const p2X = Math.max(0, Math.min(this.levelWidth - 32, p1.x + p2Offset.x));
        const p2Y = p1.y;
        const p1CharacterId = p1.characterId || "valen";
        const p2CharacterId: "valen" | "aurelia" = p1CharacterId === "valen" ? "aurelia" : "valen";
        players.push(LevelDesigner.createPlayerEntity(PlayerId.Player2, p2CharacterId, p2X, p2Y));
      } else if (!enabled && players.length > 1) {
        this.context.setPlayers([players[0]]);
      }
      this.context.notifyReact();
    } else {
      this.resetLevel(undefined, undefined, preserveStats);
    }
  }

  public advanceToNextLocation(): void {
    const nextLoc = getNextLocation(this.currentLocationId);
    this.loadLocation(nextLoc.id, undefined, true);
    if (!this.context.isRunning()) {
      this.context.startEngine();
    }
    this.context.notifyReact();
  }

  public handleLeverUnlocks(triggerId: string, lever?: Entity): void {
    unlockLeverGates(this.context, triggerId, lever);
  }

  /**
   * Advances per-entity structure animation clocks in simulation time.
   * @param dt fixed-step multiplier (1.0 == one 60 Hz tick)
   */
  public advanceStructureAnimations(dt: number): void {
    advanceStructureAnimations(this.context.getEntities(), dt);
  }

  public handleGoalCompletion(portalEntity?: Entity): void {
    statsManager.recordLevelCompleted();
    this.context.playSFX(SoundType.SFX_SAVE);

    // If portal specifies targetLocationId, transition seamlessly across the interconnected location network!
    const targetLocId = (portalEntity?.targetLocationId || this.currentLocation?.nextLocationId) as
      | LocationId
      | undefined;
    const targetSpawn = portalEntity?.targetSpawnPoint;

    // Conquering Grand Bastion mastery portal rewards victory screen!
    if (
      this.currentLocationId === "grand_bastion" &&
      (portalEntity?.id === "grand_portal" || !targetLocId || targetLocId === "courtyard")
    ) {
      if (portalEntity) {
        this.context.spawnBurst(
          portalEntity.x + portalEntity.width / 2,
          portalEntity.y + portalEntity.height / 2,
          "#f59e0b",
          "magic",
          35
        );
      }
      this.isVictory = true;
      this.context.triggerNarration("trainingGoalSuccess");
      this.context.stopEngine();
      this.context.notifyReact();
      return;
    }

    if (targetLocId && targetLocId !== this.currentLocationId) {
      if (portalEntity) {
        const pColor = portalEntity.portalColors?.outer || "#06b6d4";
        const pEffect =
          portalEntity.particleEffect === "dust" || portalEntity.particleEffect === "spark"
            ? portalEntity.particleEffect
            : "magic";
        this.context.spawnBurst(
          portalEntity.x + portalEntity.width / 2,
          portalEntity.y + portalEntity.height / 2,
          pColor,
          pEffect,
          30
        );
      }
      this.loadLocation(targetLocId, targetSpawn, true);
      this.isLevelTransitionPending = true;
      this.portalCooldownTimer = 45;
      this.context.notifyReact();
      return;
    }

    // Final victory if no further location
    this.isVictory = true;
    this.context.triggerNarration("trainingGoalSuccess");
    this.context.stopEngine();
    this.context.notifyReact();
  }

  public decrementCooldowns(stepDt: number = 1): void {
    this.advanceStructureAnimations(stepDt);
    if (this.portalCooldownTimer > 0) {
      this.portalCooldownTimer = Math.max(0, this.portalCooldownTimer - stepDt);
    }
  }

  public consumeLevelTransitionPending(): boolean {
    if (this.isLevelTransitionPending) {
      this.isLevelTransitionPending = false;
      return true;
    }
    return false;
  }
}
