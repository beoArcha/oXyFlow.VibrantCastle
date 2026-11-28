import { describe, it, expect } from "bun:test";
import { hasCrossedCheckpointX } from "../checkpoints";

describe("hasCrossedCheckpointX", () => {
  it("is true when the hero steps across the checkpoint x going right", () => {
    // Arrange
    const checkpointX = 2100;

    // Act
    const crossed = hasCrossedCheckpointX(2090, 2110, checkpointX);

    // Assert
    expect(crossed).toBe(true);
  });

  it("is true when the hero steps back across the checkpoint x going left", () => {
    // Arrange
    const checkpointX = 2100;

    // Act
    const crossed = hasCrossedCheckpointX(2110, 2090, checkpointX);

    // Assert
    expect(crossed).toBe(true);
  });

  it("is false while the hero stays on the same side of the checkpoint x", () => {
    // Arrange
    const checkpointX = 2100;

    // Act
    const crossed = hasCrossedCheckpointX(1800, 1900, checkpointX);

    // Assert
    expect(crossed).toBe(false);
  });
});
