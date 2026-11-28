import { AnimationState, CollisionType, PlayerId } from "./enums";
import type { InventoryState } from "./items";

export type PlayerStatKey = "health" | "maxHealth" | "mana" | "maxMana" | "stamina" | "maxStamina";

export interface ICharacterIdentity {
  characterId?: "valen" | "aurelia";
  characterName?: string;
  characterTier?: 1 | 2 | 3;
  levelGroup?: 1 | 2 | 3;
}

export interface ITransform2D {
  x: number;
  y: number;
  prevX?: number;
  prevY?: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facingLeft: boolean;
}

export interface IJumpPhysicsState {
  isGrounded: boolean;
  isCrouching: boolean;
  isJumping: boolean;
  wasGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpHoldTimer: number;
  squashStretchScaleX: number;
  squashStretchScaleY: number;
  standingPlatformId?: string | null;
  platformVelocityX?: number;
  platformVelocityY?: number;
}

export interface IVitalResources {
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  isDead: boolean;
}

export interface ICombatTimers {
  attackCooldown: number;
  dashCooldown: number;
  isDashing: boolean;
  isBackstepping: boolean;
  dashTime: number;
  isAttacking: boolean;
  attackTime: number;
}

export interface ISpellcasterState {
  magicCooldown: number;
  isCasting: boolean;
  castTime: number;
  shieldActiveTime: number;
  primarySpellId: string;
  secondarySpellId: string;
}

export interface CharacterProgressionProfile {
  characterId: "valen" | "aurelia";
  unlockedSkills: string[];
  skillPoints: number;
  primarySpellId: string;
  secondarySpellId: string;
  inventory: InventoryState;
}

export interface IPlayerProgression {
  skillPoints: number;
  score: number;
  unlockedSkills: string[];
  autoSkillTimer: number;
  inventory: InventoryState;
  characterProfiles?: Partial<Record<"valen" | "aurelia", CharacterProgressionProfile>>;
}

export interface Player
  extends ICharacterIdentity,
    ITransform2D,
    IJumpPhysicsState,
    IVitalResources,
    ICombatTimers,
    ISpellcasterState,
    IPlayerProgression {
  id: PlayerId;
  animationState: AnimationState;
  /** True during the death animation phase (VC-212); the defeat flow starts when it ends. */
  isDying?: boolean;
  /** Remaining simulation ticks of the dying phase. */
  dyingTicksRemaining?: number;
  /** Remaining post-hit invulnerability ticks; damage is ignored while above zero (VC-151). */
  invulnTicks?: number;
}

export interface Enemy {
  id: string;
  x: number;
  y: number;
  prevX?: number;
  prevY?: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  health: number;
  maxHealth: number;
  isDead: boolean;
  patrolMinX: number;
  patrolMaxX: number;
  facingLeft: boolean;
  isDummy: boolean;
  damageTimer: number;
  isAerial?: boolean;
  nameKey?: string;
  defaultName?: string;
  templateId?: string;
  atlasId?: string;
  category?: string;
  fallbackColors?: {
    body: string;
    accent: string;
    eyes: string;
  };
  /** Written by the simulation: "hit" | "fly" | "move" | "idle". */
  animationState?: string;
  /** Animation clock in 60-per-second units, reset to 0 whenever animationState changes. */
  animationTicks?: number;
}

export interface Entity {
  id: string;
  type: CollisionType;
  x: number;
  y: number;
  prevX?: number;
  prevY?: number;
  width: number;
  height: number;
  color?: string;
  borderColor?: string;
  isActivated?: boolean;
  label?: string;
  labelKey?: string;
  triggerId?: string;
  /** Lever only: id of the Solid gate this lever opens. */
  targetGateId?: string;
  structureId?: string;
  /** Platform tileset id (`src/assets/tiles/<id>`); absent or unloaded means procedural drawing. */
  tileset?: string;
  animationState?: string;
  animationTicks?: number;
  /** Gate only: closed height, set once the gate starts opening; `height` then carries the collision height. */
  gateBaseHeight?: number;
  targetLocationId?: string;
  targetSpawnPoint?: { x: number; y: number };
  portalActivation?: "touch" | "interact";
  particleEffect?: "leaf" | "dust" | "spark" | "magic" | "shield";
  portalColors?: {
    inner: string;
    outer: string;
    border: string;
  };
  vx?: number;
  vy?: number;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}
