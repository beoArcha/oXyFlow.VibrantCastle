import { Player, Enemy, Entity, Projectile, InputMap, PlayerId } from "@game/types";
import { ICombatSystem } from "../engine/combatSystem";
import { GamePhysicsEngine } from "../physics/physics";
import { CameraManager } from "../engine/cameraManager";
import { ParticleSystem } from "../engine/particleSystem";
import { ICollisionEngine } from "../physics/collisions";
import { GameAudioEngine } from "@game/engine/audioEngine";
import { IEnemyAISystem } from "../engine/enemyAISystem";
import { IEnvironmentCollisionSystem } from "../physics/environmentCollisionSystem";
import { ILevelLifecycleManager } from "../locations/levelLifecycleManager";
import { INarrationSystem } from "../engine/narrationSystem";
import { debugManager } from "../debug/debugManager";
import { LocationDefinition } from "../locations";

export interface IEngineSimulationContext {
  getPlayers(): Player[];
  getInputs(playerId: string): InputMap;
  getEnemies(): Enemy[];
  getEntities(): Entity[];
  getProjectiles(): Projectile[];
  setProjectiles(projectiles: Projectile[]): void;
  combatSystem: ICombatSystem;
  physics: GamePhysicsEngine;
  cameraManager: CameraManager;
  particleSystem: ParticleSystem;
  collisions: ICollisionEngine;
  audio: GameAudioEngine;
  enemyAISystem: IEnemyAISystem;
  environmentCollisionSystem: IEnvironmentCollisionSystem;
  levelLifecycleManager: ILevelLifecycleManager;
  narrationSystem: INarrationSystem;
  getLevelDimensions(): { width: number; height: number };
  getPortalCooldownTimer(): number;
  getCurrentLocation(): LocationDefinition | undefined;
  triggerNarration(key: string): void;
  notifyReact(): void;
}

/**
 * Coordinates world simulation step: combat resolution, enemy AI, platform kinematics,
 * environmental collisions, adaptive audio scoring, and particle/narration timers.
 */
export class EngineSimulationStep {
  /** Per-player interact (Up) state from the previous tick, for press-edge detection (VC-157). */
  private readonly upHeldLastTick: Map<string, boolean> = new Map();

  constructor(private readonly context: IEngineSimulationContext) {}

  /**
   * Level load: records the current Up state as already held, so an Up held through a load
   * does not count as a press on the first tick (VC-157).
   */
  public resetInteractEdges(): void {
    this.upHeldLastTick.clear();
    this.upHeldLastTick.set(PlayerId.Player1, this.context.getInputs(PlayerId.Player1).up);
    this.upHeldLastTick.set(PlayerId.Player2, this.context.getInputs(PlayerId.Player2).up);
  }

  public execute(
    effectiveDt: number,
    stepMultiplier: number,
    anyPlayerAttacking: boolean
  ): boolean {
    const players = this.context.getPlayers();
    const enemies = this.context.getEnemies();
    const entities = this.context.getEntities();
    let projectiles = this.context.getProjectiles();
    const { width: levelWidth } = this.context.getLevelDimensions();

    this.context.combatSystem.processAutoSkills(
      players,
      enemies,
      projectiles,
      stepMultiplier,
      this.context.audio
    );

    if (players.length > 1) {
      this.context.physics.resolvePlayerPlayerCollision(players, stepMultiplier);
    }

    const combatContext = {
      cameraManager: this.context.cameraManager,
      particleSystem: this.context.particleSystem,
      audio: this.context.audio,
      triggerNarration: (id: string) => this.context.triggerNarration(id),
      onLeverActivated: (id: string, lever: Entity) =>
        this.context.levelLifecycleManager.handleLeverUnlocks(id, lever),
    };

    if (anyPlayerAttacking) {
      this.context.combatSystem.processMeleeAttacks(players, enemies, entities, combatContext);
    }

    projectiles = this.context.combatSystem.updateProjectiles(
      projectiles,
      players,
      enemies,
      entities,
      effectiveDt,
      levelWidth,
      this.context.getLevelDimensions().height,
      combatContext
    );
    this.context.setProjectiles(projectiles);

    let anyEnemyAggro = false;
    if (!debugManager.state.freezeAI) {
      anyEnemyAggro = this.context.enemyAISystem.update(
        enemies,
        players,
        this.context.physics,
        effectiveDt
      );
    }

    this.context.physics.updateEntities(entities, effectiveDt, players);

    const interactPortalInReach = this.resolveCollisions(players, entities, levelWidth);

    if (this.context.levelLifecycleManager.consumeLevelTransitionPending()) {
      return true;
    }

    this.context.levelLifecycleManager.setInteractPromptVisible(interactPortalInReach);

    this.modulateMusic(anyEnemyAggro, anyPlayerAttacking, projectiles.length > 0);

    this.context.particleSystem.update(this.context.cameraManager.x);

    if (this.context.narrationSystem.update(stepMultiplier)) {
      this.context.notifyReact();
    }

    return false;
  }

  private resolveCollisions(players: Player[], entities: Entity[], levelWidth: number): boolean {
    const interactPortalInReach = this.context.environmentCollisionSystem.resolveEnvironmentCollisions(
      players,
      entities,
      levelWidth,
      this.context.getPortalCooldownTimer(),
      {
        collisionEngine: this.context.collisions,
        isInteractPressed: (playerId: string) =>
          this.context.getInputs(playerId).up && !this.upHeldLastTick.get(playerId),
        triggerNarration: (id: string) => this.context.triggerNarration(id),
        onGoalReached: (goalEntity?: Entity) =>
          this.context.levelLifecycleManager.handleGoalCompletion(goalEntity),
        onLeverActivated: (id: string, lever: Entity) =>
          this.context.levelLifecycleManager.handleLeverUnlocks(id, lever),
        spawnBurst: (x, y, color, type, count) =>
          this.context.particleSystem.spawnBurst(x, y, color, type, count),
        isNoClip: () => !!debugManager.state.noClip,
        isLevelTransitionPending: () => this.context.levelLifecycleManager.isLevelTransitionPending,
      }
    );

    // Remember Up for the next tick so interact portals fire on a press edge only (VC-157).
    for (let i = 0; i < players.length; i++) {
      this.upHeldLastTick.set(players[i].id, this.context.getInputs(players[i].id).up);
    }

    return interactPortalInReach;
  }

  private modulateMusic(hasAggro: boolean, isAttacking: boolean, hasProjectiles: boolean): void {
    if (hasAggro || isAttacking || hasProjectiles) {
      this.context.audio.setMusicIntensity(0.7);
    } else {
      const location = this.context.getCurrentLocation();
      this.context.audio.setMusicIntensity(location?.theme.musicIntensity || 0.1);
    }
  }
}
