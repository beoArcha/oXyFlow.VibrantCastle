import { describe, it, expect } from "bun:test";
import { ActorRenderer } from "../actorRenderer";
import { EnemyRenderer } from "../enemyRenderer";
import { FxRenderer } from "../fxRenderer";
import { StructureRenderer } from "../structureRenderer";
import { HitboxRenderer } from "../hitboxRenderer";
import { IAtlasSpriteRenderer } from "../atlasSpriteRenderer";
import { CollisionType, Enemy, Entity, Player, Projectile, PlayerId } from "@game/types";
import { createMockContext2D } from "@test-utils";

describe("Renderer Sub-Pixel Interpolation", () => {
  it("should draw player at prev + (cur - prev) * alpha for alpha 0, 0.5, and 1", () => {
    // Arrange
    const actorRenderer = new ActorRenderer();
    const ctx = createMockContext2D();
    const translateXs: number[] = [];
    const originalTranslate = ctx.translate;
    ctx.translate = (x: number, y: number) => {
      translateXs.push(x);
      originalTranslate(x, y);
    };

    const player = {
      id: PlayerId.Player1,
      x: 120,
      y: 200,
      prevX: 100,
      prevY: 200,
      vx: 20,
      vy: 0,
      width: 32,
      height: 48,
      isDead: false,
      isDying: false,
      isAttacking: false,
      isDashing: false,
      isCrouching: false,
      isGrounded: true,
      facingLeft: false,
      attackTime: 0,
      shieldActiveTime: 0,
    } as unknown as Player;

    // Act
    actorRenderer.renderPlayers(ctx, [player], 10, 0);
    const firstFeetXAlpha0 = translateXs[0];

    translateXs.length = 0;
    actorRenderer.renderPlayers(ctx, [player], 10, 0.5);
    const firstFeetXAlphaHalf = translateXs[0];

    translateXs.length = 0;
    actorRenderer.renderPlayers(ctx, [player], 10, 1);
    const firstFeetXAlpha1 = translateXs[0];

    // Assert (feetX = renderX + width / 2 = renderX + 16)
    expect(firstFeetXAlpha0).toBe(116);
    expect(firstFeetXAlphaHalf).toBe(126);
    expect(firstFeetXAlpha1).toBe(136);
  });

  it("should draw enemy at prev + (cur - prev) * alpha for alpha 0, 0.5, and 1", () => {
    // Arrange
    const renderedCoords: Array<{ x: number; y: number }> = [];
    const mockAtlasRenderer = {
      hasAtlas: () => true,
      hasAnimation: () => true,
      render: (_ctx: CanvasRenderingContext2D, opts: { x: number; y: number }) => {
        renderedCoords.push({ x: opts.x, y: opts.y });
        return true;
      },
    } as unknown as IAtlasSpriteRenderer;
    const enemyRenderer = new EnemyRenderer(mockAtlasRenderer);
    const ctx = createMockContext2D();
    const enemy = {
      id: "enemy_1",
      atlasId: "training_dummy",
      x: 340,
      y: 220,
      prevX: 300,
      prevY: 200,
      vx: 0,
      vy: 0,
      width: 32,
      height: 48,
      health: 100,
      maxHealth: 100,
      isDead: false,
      isDummy: true,
      damageTimer: 0,
    } as unknown as Enemy;

    // Act
    enemyRenderer.render(ctx, [enemy], 10, undefined, 0);
    enemyRenderer.render(ctx, [enemy], 10, undefined, 0.5);
    enemyRenderer.render(ctx, [enemy], 10, undefined, 1);

    // Assert
    expect(renderedCoords).toEqual([
      { x: 300, y: 200 },
      { x: 320, y: 210 },
      { x: 340, y: 220 },
    ]);
  });

  it("should draw projectile at prev + (cur - prev) * alpha for alpha 0, 0.5, and 1", () => {
    // Arrange
    const fxRenderer = new FxRenderer();
    const ctx = createMockContext2D();
    const translations: Array<{ x: number; y: number }> = [];
    ctx.translate = (x: number, y: number) => {
      translations.push({ x, y });
    };
    const projectile = {
      id: "proj_1",
      ownerId: PlayerId.Player1,
      x: 240,
      y: 160,
      prevX: 200,
      prevY: 140,
      vx: 40,
      vy: 20,
      radius: 8,
      damage: 10,
      color: "#f59e0b",
      life: 1,
      maxLife: 60,
      skillId: "solar_flare",
    } as Projectile;

    // Act
    fxRenderer.renderProjectiles(ctx, [projectile], 0);
    fxRenderer.renderProjectiles(ctx, [projectile], 0.5);
    fxRenderer.renderProjectiles(ctx, [projectile], 1);

    // Assert
    expect(translations).toEqual([
      { x: 200, y: 140 },
      { x: 220, y: 150 },
      { x: 240, y: 160 },
    ]);
  });

  it("should draw at exact snapped position across all alpha values when prev equals cur after a teleport", () => {
    // Arrange
    const fxRenderer = new FxRenderer();
    const ctx = createMockContext2D();
    const translations: Array<{ x: number; y: number }> = [];
    ctx.translate = (x: number, y: number) => {
      translations.push({ x, y });
    };
    const snappedProjectile = {
      id: "proj_snap",
      ownerId: PlayerId.Player1,
      x: 900,
      y: 450,
      prevX: 900,
      prevY: 450,
      vx: 0,
      vy: 0,
      radius: 8,
      damage: 10,
      color: "#38bdf8",
      life: 0,
      maxLife: 60,
      skillId: "solar_flare",
    } as Projectile;

    // Act
    fxRenderer.renderProjectiles(ctx, [snappedProjectile], 0);
    fxRenderer.renderProjectiles(ctx, [snappedProjectile], 0.5);
    fxRenderer.renderProjectiles(ctx, [snappedProjectile], 1);

    // Assert
    expect(translations).toEqual([
      { x: 900, y: 450 },
      { x: 900, y: 450 },
      { x: 900, y: 450 },
    ]);
  });

  it("should keep a rider on a moving platform at the same render offset at alpha 0.5 as at alpha 0 and 1", () => {
    // Arrange
    const structureRenderer = new StructureRenderer();
    const actorRenderer = new ActorRenderer();
    const hitboxRenderer = new HitboxRenderer();
    const ctx = createMockContext2D();

    const platformRectXs: number[] = [];
    const originalFillRect = ctx.fillRect;
    ctx.fillRect = (x: number, y: number, w: number, h: number) => {
      if (w === 120 && h === 24) {
        platformRectXs.push(x);
      }
      originalFillRect(x, y, w, h);
    };

    const translateXs: number[] = [];
    const originalTranslate = ctx.translate;
    ctx.translate = (x: number, y: number) => {
      translateXs.push(x);
      originalTranslate(x, y);
    };

    const platform = {
      id: "moving_plat_1",
      type: CollisionType.Solid,
      x: 204,
      y: 300,
      prevX: 200,
      prevY: 300,
      width: 120,
      height: 24,
      vx: 4,
      vy: 0,
    } as Entity;

    const rider = {
      id: PlayerId.Player1,
      x: 224,
      y: 252,
      prevX: 220,
      prevY: 252,
      vx: 0,
      vy: 0,
      width: 32,
      height: 48,
      isDead: false,
      isDying: false,
      isAttacking: false,
      isDashing: false,
      isCrouching: false,
      isGrounded: true,
      facingLeft: false,
      attackTime: 0,
      shieldActiveTime: 0,
    } as unknown as Player;

    const playerFeetXs: number[] = [];
    const hitboxPlatformXs: number[] = [];
    const hitboxPlayerXs: number[] = [];

    // Act
    for (const alpha of [0, 0.5, 1]) {
      structureRenderer.render(ctx, [platform], "en", 10, undefined, alpha);
      translateXs.length = 0;
      actorRenderer.renderPlayers(ctx, [rider], 10, alpha);
      playerFeetXs.push(translateXs[0]);
    }

    ctx.fillRect = (x: number, _y: number, w: number, _h: number) => {
      if (w === 120) hitboxPlatformXs.push(x);
      if (w === 32) hitboxPlayerXs.push(x);
    };
    for (const alpha of [0, 0.5, 1]) {
      hitboxRenderer.renderHitboxes(ctx, [rider], [], [platform], [], undefined, alpha);
    }

    // Assert
    const structureOffsets = platformRectXs.map((px, idx) => (playerFeetXs.at(idx) ?? NaN) - px);
    const hitboxOffsets = hitboxPlatformXs.map((px, idx) => (hitboxPlayerXs.at(idx) ?? NaN) - px);
    expect(structureOffsets).toEqual([36, 36, 36]);
    expect(hitboxOffsets).toEqual([20, 20, 20]);
  });
});
