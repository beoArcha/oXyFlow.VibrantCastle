import { AssetQuality } from "../types";
export type {
  IMetaInfo,
  IAtlasGrid,
  IVariantTier,
  IVariantsConfig,
  IAnimationTrackMeta,
  IAnimationTracks,
  ISpatialOrigin,
  ISpatialLayout,
  IPortraitMatrix,
  IStateMapping,
  IInfoFrames,
  IInteractionTrigger,
  IInteractionEffects,
  IInteractionConfig,
  IRenderDirectives,
  IValidationConstraints,
  ICharacterMetaDocument,
  ICreatureMetaDocument,
  IStructureMetaDocument,
  IPortraitMetaDocument,
  IUniversalMetaDocument,
  AtlasOriginDefinition,
  AtlasMetaDoc,
} from "./meta";

export type CharacterProgressionTier = 1 | 2 | 3;

export type AnimationName =
  | "idle"
  | "run"
  | "move"
  | "jump"
  | "fall"
  | "attack"
  | "dash"
  | "cast"
  | "crouch";

export interface SpriteInset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * v3.0 Atlas Configuration
 */
export interface CharacterAtlasConfigV3 {
  spacing?: number;
  background?: string;
  safeMargin?: number;
  noOverflow?: boolean;
  noOverlap?: boolean;
}

/**
 * v3.0 Variant Dimension & Scaling
 */
export interface CharacterVariantConfigV3 {
  cellWidth: number;
  cellHeight: number;
  scale: number;
}

/**
 * v3.0 Animation Definition
 */
export interface CharacterAnimationMetaV3 {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
  cells: number[];
  supportsWide?: boolean;
  description?: string;
}

/**
 * Schema Interface enforcing mandatory Idle and Move / Run animations in v3.0 standard.
 * Every character definition must provide at least `idle` and either `move` or `run`.
 */
export interface CharacterBaseRequiredAnimationsV3 {
  /** Idle stance animation (mandatory) */
  idle: CharacterAnimationMetaV3;
  /** Primary locomotion animation (either `move` or `run` is mandatory) */
  run?: CharacterAnimationMetaV3;
  /** Primary locomotion animation alias (either `move` or `run` is mandatory) */
  move?: CharacterAnimationMetaV3;
}

export type CharacterAnimationsMapV3 = CharacterBaseRequiredAnimationsV3 & {
  idle: CharacterAnimationMetaV3;
  jump?: CharacterAnimationMetaV3;
  fall?: CharacterAnimationMetaV3;
  attack?: CharacterAnimationMetaV3;
  dash?: CharacterAnimationMetaV3;
  cast?: CharacterAnimationMetaV3;
  crouch?: CharacterAnimationMetaV3;
  [key: string]: CharacterAnimationMetaV3 | undefined;
};

/**
 * v3.0 Layout Configuration
 */
export interface CharacterLayoutConfigV3 {
  ordering: AnimationName[];
  origin: {
    type: string;
    normalized: { x: number; y: number };
  };
}

/**
 * v3.0 Portraits Grid Configuration (5x5 matrix = 25 moods)
 */
export interface CharacterPortraitsConfigV3 {
  cellWidth: number;
  cellHeight: number;
  spacing?: number;
  columns: number;
  rows: number;
  map: string[][];
}

/**
 * Full v3.0 Character Metadata Schema
 */
export interface CharacterMetaV3 {
  characterId: string;
  version: string;
  description: string;
  atlas: CharacterAtlasConfigV3;
  variants: {
    low: CharacterVariantConfigV3;
    mid: CharacterVariantConfigV3;
    high: CharacterVariantConfigV3;
  };
  /** Mandatory animations requiring at least `idle` and `move`/`run` */
  animations: CharacterAnimationsMapV3;
  layout: CharacterLayoutConfigV3;
  portraits: CharacterPortraitsConfigV3;
  generationConstraints?: {
    style?: string;
    noPainterly?: boolean;
    hair?: Record<string, unknown>;
    fx?: Record<string, unknown>;
    cloth?: Record<string, unknown>;
  };
  validation?: {
    strictGrid?: boolean;
    noOverlap?: boolean;
    noOverflow?: boolean;
    respectSpacing?: boolean;
    respectSafeMargin?: boolean;
  };
}

export interface SpriteFrame {
  /** X coordinate inside the spritesheet texture */
  x: number;
  /** Y coordinate inside the spritesheet texture */
  y: number;
  /** Width of the frame slice */
  w: number;
  /** Height of the frame slice */
  h: number;
  /** Anchor origin X relative to frame (typically center of feet) */
  originX: number;
  /** Anchor origin Y relative to frame (typically bottom of feet) */
  originY: number;
  /** Optional wide frame indicator */
  isWide?: boolean;
  /** Multiplier of base cell width (e.g. 1, 2, 3) */
  widthMultiplier?: number;
}

export interface SpriteAnimationTrack {
  name: AnimationName;
  frameCount: number;
  frameDuration: number;
  loop: boolean;
  row: number;
  fps: number;
  supportsWide?: boolean;
  frameWidths?: number[];
  description?: string;
  frames: SpriteFrame[];
}

/** Art style of a hero sheet: painted PNG tiers or compiled hi-8bit / hi-16bit pixel SVG tiers. */
export type SpriteArt = "painted" | "pixel";

/** Drawable hero sheet with explicit pixel size (canvases have no naturalWidth). */
export interface SpriteSheetTexture {
  readonly source: CanvasImageSource;
  readonly width: number;
  readonly height: number;
  /** Pixel-art raster: draw with image smoothing disabled. */
  readonly crisp: boolean;
}

export interface SpriteAtlasMeta {
  characterId: string;
  quality: AssetQuality;
  tier?: CharacterProgressionTier;
  imageUrl: string;
  sheetWidth: number;
  sheetHeight: number;
  cellWidth: number;
  cellHeight: number;
  inset?: SpriteInset;
  innerPadding?: number;
  characterSize?: number;
  scale: number;
  originX: number;
  originY: number;
  offsetX?: number;
  offsetY?: number;
  /** Absent means painted. Pixel maps are sliced by compiled frame rects and never by the pixel scanner. */
  art?: SpriteArt;
  /**
   * Pixel maps only: height in sheet pixels of one painted `mid` row, so every tier is drawn at the
   * same world size. Painted maps derive it from the loaded image (`naturalHeight / 8`).
   */
  referenceRowHeight?: number;
  /** Pixel maps only: sheet columns, needed to pick the SVG raster scale. */
  columns?: number;
}

export interface SpriteAtlasMap {
  meta: SpriteAtlasMeta;
  /** Partial: a sheet may lack a track, so lookups by animation name can miss. */
  animations: Partial<Record<AnimationName, SpriteAnimationTrack>>;
}

export type CharacterSpriteQuality = AssetQuality;

export interface CharacterPortraitMood {
  id: string;
  row: number;
  col: number;
  mood: string;
  description: string;
  name?: string;
  gridX?: number;
  gridY?: number;
  gridWidth?: number;
  gridHeight?: number;
}

export type CharacterAnimationFrame = SpriteFrame;
export type CharacterAnimationTrack = SpriteAnimationTrack;

export interface CharacterTierManifest {
  tier: CharacterProgressionTier;
  tierName: string;
  title: string;
  portraitUrl: string;
  portraitThumbUrl: string;
  portraitsGridUrl?: string;
  spriteMaps: Record<AssetQuality, SpriteAtlasMap>;
}

export interface CharacterAssetManifest {
  id: string;
  name: string;
  title: string;
  /** Main character portrait from *_main.png */
  portraitUrl: string;
  portraitThumbUrl: string;
  /** Moods & expressions grid from *_portraits.png */
  portraitsGridUrl: string;
  portraitsGridCellWidth: number;
  portraitsGridCellHeight: number;
  portraitsGridColumns: number;
  portraitsGridRows: number;
  portraitsGridSpacing?: number;
  portraits: CharacterPortraitMood[];
  spriteMaps: Record<AssetQuality, SpriteAtlasMap>;
  tiers?: Record<CharacterProgressionTier, CharacterTierManifest>;
  meta?: unknown;
}
