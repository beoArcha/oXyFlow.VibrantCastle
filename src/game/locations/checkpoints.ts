/**
 * Mid-map checkpoint helpers (VC-157 part 2, maps-contract section 3).
 *
 * A location may declare a `checkpoint_mid` spawn entry. The hero activates it by passing its x
 * while alive. The active checkpoint is cleared on every level reset (location change, restart
 * from the settings) and is used only by the defeat restart.
 */

/** True when the hero's x moved across the checkpoint x between two simulation steps, in either direction. */
export function hasCrossedCheckpointX(previousX: number, currentX: number, checkpointX: number): boolean {
  return (previousX < checkpointX && currentX >= checkpointX) || (previousX >= checkpointX && currentX < checkpointX);
}
