import type { Player } from "@game/types";

/** Length of the hero dying phase in simulation ticks (about 1 s at 60 Hz). */
export const PLAYER_DYING_TICKS = 60;

/**
 * Puts a hero into the dying phase after HP reached 0.
 * Melee, cast and dash actions are cancelled so the hero stays in place while dying.
 */
export function beginPlayerDying(player: Player): void {
  player.health = 0;
  player.isDead = true;
  player.isDying = true;
  player.dyingTicksRemaining = PLAYER_DYING_TICKS;
  player.isAttacking = false;
  player.isCasting = false;
  player.isDashing = false;
  player.isBackstepping = false;
}

/**
 * Advances the dying timer by one simulation step (scaled by the step's dt, like other engine timers).
 * Returns true only on the step the dying phase ends, so the caller starts the defeat flow once.
 */
export function advancePlayerDying(player: Player, dt: number): boolean {
  if (!player.isDying) return false;

  player.dyingTicksRemaining = (player.dyingTicksRemaining ?? 0) - dt;
  if (player.dyingTicksRemaining > 0) return false;

  player.isDying = false;
  player.dyingTicksRemaining = 0;
  return true;
}

/** True for a hero that is neither dead, nor dying, nor at 0 HP. */
export function isPlayerAlive(player: Player): boolean {
  return !player.isDead && !player.isDying && player.health > 0;
}

/** Dying progress in [0, 1]: 0 at the moment of death, 1 when the phase ends. */
export function getPlayerDyingProgress(player: Player): number {
  if (!player.isDying) return 0;
  const remaining = Math.max(0, player.dyingTicksRemaining ?? 0);
  return Math.min(1, 1 - remaining / PLAYER_DYING_TICKS);
}
