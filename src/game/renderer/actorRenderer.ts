import { Player, Enemy } from "@game/types";
import { SpriteAnimator } from "@game/engine/spriteAnimator";
import { assetLoader } from "@game/engine/assetLoader";
import type { ISpriteSourceFactory } from "@game/engine/sprites";
import { ViewCuller } from "./viewCulling";
import { getPlayerDyingProgress } from "@game/logic/playerDeath";
import { isPlayerInvulnerable } from "@game/logic/playerInvulnerability";
import { interpolateCoord } from "@game/utils/interpolation";

/** Death fallback proportions at the end of the dying phase (width grows, height shrinks). */
const DYING_WIDEN = 0.25;
const DYING_COLLAPSE = 0.75;

/** Invulnerability blink: the hero is drawn faded for one window and solid for the next. */
const INVULN_BLINK_TICKS = 4;
const INVULN_BLINK_ALPHA = 0.4;
import { IEnemyRenderer, defaultEnemyRenderer } from "./enemyRenderer";

export interface IActorRenderer {
  renderPlayers(
    ctx: CanvasRenderingContext2D,
    players: Player[],
    tickCount: number,
    interpolationAlpha?: number
  ): void;

  renderEnemies(
    ctx: CanvasRenderingContext2D,
    enemies: Enemy[],
    tickCount?: number,
    view?: ViewCuller,
    interpolationAlpha?: number
  ): void;
}

/**
 * Dedicated renderer for animated characters: players (with shield, squash & stretch)
 * and enemies (delegated via composition to EnemyRenderer).
 */
export class ActorRenderer implements IActorRenderer {
  private readonly enemyRenderer: IEnemyRenderer;
  private readonly spriteSources: ISpriteSourceFactory;

  constructor(
    enemyRenderer: IEnemyRenderer = defaultEnemyRenderer,
    spriteSources: ISpriteSourceFactory = assetLoader.spriteSources
  ) {
    this.enemyRenderer = enemyRenderer;
    this.spriteSources = spriteSources;
  }

  public renderPlayers(
    ctx: CanvasRenderingContext2D,
    players: Player[],
    tickCount: number,
    interpolationAlpha: number = 1.0
  ): void {
    for (let i = 0; i < players.length; i++) {
      const player = players[i];
      const renderX = interpolateCoord(player.prevX, player.x, interpolationAlpha);
      const renderY = interpolateCoord(player.prevY, player.y, interpolationAlpha);

      if (player.isDead && !player.isDying) {
        ctx.fillStyle =
          player.id === "player1" ? "rgba(239, 68, 68, 0.4)" : "rgba(6, 182, 212, 0.4)";
        ctx.fillRect(Math.round(renderX), Math.round(renderY + player.height - 12), player.height, 12);
        continue;
      }

      ctx.save();

      // Apply Squash & Stretch animation rooted at feet
      const feetX = Math.round(renderX + player.width / 2);
      const feetY = Math.round(renderY + player.height);
      let scaleX = player.squashStretchScaleX ?? 1;
      let scaleY = player.squashStretchScaleY ?? 1;

      // Death fallback (VC-212): no atlas has a death track, so the hero collapses and fades
      // over the dying phase. Works on every art tier because it wraps the same sprite draw.
      if (player.isDying) {
        const dyingProgress = getPlayerDyingProgress(player);
        scaleX *= 1 + DYING_WIDEN * dyingProgress;
        scaleY *= 1 - DYING_COLLAPSE * dyingProgress;
        ctx.globalAlpha = 1 - dyingProgress;
      } else if (isPlayerInvulnerable(player) && Math.floor(tickCount / INVULN_BLINK_TICKS) % 2 === 0) {
        ctx.globalAlpha = INVULN_BLINK_ALPHA;
      }

      ctx.translate(feetX, feetY);
      ctx.scale(scaleX, scaleY);
      ctx.translate(-feetX, -feetY);

      // Render character with Engine SpriteAnimator & loaded PNG Sprite Maps
      SpriteAnimator.renderPlayer(ctx, player, this.spriteSources.getQuality(), tickCount, interpolationAlpha);

      // Prismatic Shield Active Aura
      if (player.shieldActiveTime > 0 && !player.isDying) {
        ctx.save();
        const cx = Math.round(renderX + player.width / 2);
        const cy = Math.round(renderY + player.height / 2);

        const shieldPulse = Math.sin(tickCount * 0.1) * 3;
        ctx.strokeStyle =
          player.id === "player1" ? "rgba(245, 158, 11, 0.85)" : "rgba(168, 85, 247, 0.8)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 28 + shieldPulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle =
          player.id === "player1" ? "rgba(245, 158, 11, 0.15)" : "rgba(168, 85, 247, 0.15)";
        ctx.beginPath();
        ctx.arc(cx, cy, 28 + shieldPulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  public renderEnemies(
    ctx: CanvasRenderingContext2D,
    enemies: Enemy[],
    tickCount: number = 0,
    view?: ViewCuller,
    interpolationAlpha: number = 1.0
  ): void {
    this.enemyRenderer.render(ctx, enemies, tickCount, view, interpolationAlpha);
  }
}

export const defaultActorRenderer = new ActorRenderer();

