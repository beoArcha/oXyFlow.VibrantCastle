import { Enemy } from "@game/types";
import { ViewCuller } from "./viewCulling";
import { IAtlasSpriteRenderer, defaultAtlasSpriteRenderer } from "./atlasSpriteRenderer";
import { pickEnemyAtlasId, resolveEnemyAnimation } from "./enemyAtlasSelection";
import { interpolateCoord } from "@game/utils/interpolation";

export interface IEnemyRenderer {
  render(
    ctx: CanvasRenderingContext2D,
    enemies: Enemy[],
    tickCount: number,
    view?: ViewCuller,
    interpolationAlpha?: number
  ): void;
}

/**
 * Dedicated EnemyRenderer (Single Responsibility Principle & Open-Closed Principle).
 * Polymorphically renders enemies using high-resolution sprite sheet atlases
 * (e.g. Training Dummy, Clockwork Owl Gargoyle) with procedural fallback rendering
 * for non-atlas adversaries.
 */
export class EnemyRenderer implements IEnemyRenderer {
  private readonly atlasRenderer: IAtlasSpriteRenderer;

  constructor(atlasRenderer: IAtlasSpriteRenderer = defaultAtlasSpriteRenderer) {
    this.atlasRenderer = atlasRenderer;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    enemies: Enemy[],
    tickCount: number,
    view?: ViewCuller,
    interpolationAlpha: number = 1.0
  ): void {
    let drawn = 0;
    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (enemy.isDead) continue;
      const renderX = interpolateCoord(enemy.prevX, enemy.x, interpolationAlpha);
      const renderY = interpolateCoord(enemy.prevY, enemy.y, interpolationAlpha);
      if (view && !view.intersects(renderX, renderY, enemy.width, enemy.height)) continue;
      drawn++;

      // 1. Determine Atlas ID
      const atlasId = pickEnemyAtlasId(this.atlasRenderer, enemy);

      // 2. Attempt Atlas Rendering
      let renderedWithAtlas = false;
      if (atlasId) {
        const requested = enemy.animationState || (enemy.isAerial ? "fly" : "idle");
        const tint = enemy.damageTimer > 0 ? "rgba(239, 68, 68, 0.65)" : undefined;
        renderedWithAtlas = this.atlasRenderer.render(ctx, {
          atlasId,
          animationName: resolveEnemyAnimation(this.atlasRenderer, atlasId, requested, enemy),
          ticks: enemy.animationTicks !== undefined ? enemy.animationTicks : tickCount,
          x: renderX,
          y: renderY,
          width: enemy.width,
          height: enemy.height,
          facingLeft: enemy.facingLeft,
          tintColor: tint,
        });
      }

      // 3. Procedural Fallback if no atlas available or texture not ready
      if (!renderedWithAtlas) {
        this.renderProceduralEnemy(ctx, enemy, tickCount, renderX, renderY);
      }

      // 4. Mini Overhead Health Bar (when damaged)
      if (enemy.health < enemy.maxHealth && enemy.health > 0) {
        this.renderHealthBar(ctx, enemy, renderX, renderY);
      }
    }
    if (view) {
      view.enemiesTotal = enemies.length;
      view.enemiesDrawn = drawn;
    }
  }

  /**
   * Procedural vector rendering fallback for enemies without an active sprite atlas
   */
  private renderProceduralEnemy(
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    tickCount: number,
    renderX: number,
    renderY: number
  ): void {
    const isFlashing = enemy.damageTimer > 0;

    if (enemy.isDummy) {
      // Procedural Training Dummy
      const cx = renderX + enemy.width / 2;

      ctx.fillStyle = "#78350f";
      ctx.fillRect(cx - 4, renderY + enemy.height - 12, 8, 12);
      ctx.fillRect(renderX, renderY + 24, enemy.width, 6);

      ctx.fillStyle = isFlashing ? "#ef4444" : "#eab308";
      ctx.fillRect(renderX + 4, renderY + 8, enemy.width - 8, enemy.height - 20);

      ctx.fillStyle = "#5c2512";
      ctx.fillRect(renderX + 4, renderY + 14, enemy.width - 8, 3);
      ctx.fillRect(renderX + 4, renderY + 32, enemy.width - 8, 3);

      ctx.fillStyle = "#6b7280";
      ctx.fillRect(cx - 10, renderY - 12, 20, 20);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(cx - 2, renderY - 20, 6, 8);
    } else if (enemy.isAerial) {
      // Procedural Flying Gargoyle
      const cy = renderY + enemy.height / 2;
      const hoverOffset = Math.sin((tickCount + renderX) * 0.08) * 6;
      const flapAngle = Math.sin((tickCount + renderX) * 0.2) * 15;

      ctx.fillStyle = "#b45309";

      // Left Wing
      ctx.save();
      ctx.translate(renderX, cy + hoverOffset);
      ctx.rotate((-flapAngle * Math.PI) / 180);
      ctx.fillRect(-22, -10, 22, 14);
      ctx.restore();

      // Right Wing
      ctx.save();
      ctx.translate(renderX + enemy.width, cy + hoverOffset);
      ctx.rotate((flapAngle * Math.PI) / 180);
      ctx.fillRect(0, -10, 22, 14);
      ctx.restore();

      ctx.fillStyle = isFlashing ? "#ef4444" : "#c29547";
      ctx.fillRect(renderX, renderY + hoverOffset, enemy.width, enemy.height);

      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(
        enemy.facingLeft ? renderX + 4 : renderX + enemy.width - 12,
        renderY + hoverOffset + 6,
        4,
        4
      );
      ctx.fillRect(
        enemy.facingLeft ? renderX + 12 : renderX + enemy.width - 20,
        renderY + hoverOffset + 6,
        4,
        4
      );
    } else {
      const bodyColor = isFlashing ? "#ef4444" : enemy.fallbackColors?.body || "#334155";
      const accentColor = enemy.fallbackColors?.accent || "#f59e0b";
      const eyeColor = isFlashing ? "#fca5a5" : enemy.fallbackColors?.eyes || "#38bdf8";
      const cx = renderX + enemy.width / 2;
      const eyeX = enemy.facingLeft ? renderX + 6 : renderX + enemy.width - 14;
      const cat = enemy.category;

      if (cat === "spirit") {
        const hover = Math.sin((tickCount + renderX) * 0.08) * 4;
        const cy = renderY + enemy.height / 2 + hover;
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.moveTo(cx, renderY + hover);
        ctx.lineTo(renderX + enemy.width, cy);
        ctx.lineTo(cx, renderY + enemy.height + hover);
        ctx.lineTo(renderX, cy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = eyeColor;
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
      } else if (cat === "beast" || enemy.height <= 32) {
        // Low skittering silhouette (gear_mite, chasm_crawler, chrono_hound)
        ctx.fillStyle = bodyColor;
        ctx.fillRect(renderX + 2, renderY + 4, enemy.width - 4, enemy.height - 8);
        ctx.fillStyle = accentColor;
        ctx.fillRect(renderX + 6, renderY, enemy.width - 12, 4);
        ctx.fillRect(renderX + 4, renderY + enemy.height - 4, 4, 4);
        ctx.fillRect(renderX + enemy.width - 8, renderY + enemy.height - 4, 4, 4);
        ctx.fillStyle = eyeColor;
        ctx.fillRect(eyeX, renderY + Math.max(4, Math.floor(enemy.height * 0.35)), 6, 4);
      } else {
        // Upright armored / boss / flora silhouette
        ctx.fillStyle = bodyColor;
        ctx.fillRect(renderX + 2, renderY + 4, enemy.width - 4, enemy.height - 4);
        ctx.fillStyle = accentColor;
        ctx.fillRect(renderX, renderY + 4, enemy.width, 5);
        ctx.fillRect(renderX + 2, renderY + enemy.height - 6, enemy.width - 4, 6);
        if (cat === "boss" || cat === "elite") {
          ctx.fillRect(cx - 8, renderY - 2, 4, 6);
          ctx.fillRect(cx - 2, renderY - 4, 4, 8);
          ctx.fillRect(cx + 4, renderY - 2, 4, 6);
        }
        ctx.fillStyle = eyeColor;
        ctx.fillRect(eyeX, renderY + 12, 8, 4);
      }
    }
  }

  private renderHealthBar(
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    renderX: number,
    renderY: number
  ): void {
    const barWidth = Math.max(30, enemy.width);
    const barHeight = 4;
    const barX = renderX + (enemy.width - barWidth) / 2;
    const barY = renderY - 12;

    const hpRatio = Math.max(0, Math.min(1, enemy.health / enemy.maxHealth));

    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(barX - 1, barY - 1, barWidth + 2, barHeight + 2);

    ctx.fillStyle = hpRatio > 0.5 ? "#22c55e" : hpRatio > 0.25 ? "#f59e0b" : "#ef4444";
    ctx.fillRect(barX, barY, Math.round(barWidth * hpRatio), barHeight);
  }
}

export const defaultEnemyRenderer = new EnemyRenderer();
