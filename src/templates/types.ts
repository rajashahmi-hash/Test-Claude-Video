/**
 * TypeScript view of products/product.schema.json.
 * The schema is the source of truth; scripts/build_product.py validates against it.
 */
export type AnchorRef = number | string;
export type Anchor = AnchorRef | {at: AnchorRef; offset?: number};
export type Color = string; // '#RRGGBB' or '$accent' | '$yellow' | '$green' | '$red'

export type IconName = 'check' | 'warn' | 'minus' | 'mic' | 'headphones' | 'plug';
export type IconSpec = {name: IconName; size?: number; color?: Color};
export type TextPart = string | {text: string; color: Color};

export type SfxCue = {file: string; vol: number; at?: Anchor; offset?: number};
type WithSfx = {id?: string; sfx?: SfxCue[]};
type ItemSfx = {file: string; vol: number} | null;

export type Graphic = WithSfx &
  (
    | {kind: 'pill'; from: Anchor; to: Anchor; text: string; check?: boolean; y?: number}
    | {kind: 'pillRow'; to: Anchor; y?: number; itemSfx?: ItemSfx; items: {at: Anchor; text: string}[]}
    | {kind: 'slam'; from: Anchor; to: Anchor; text: string; y?: number; size?: number; color?: Color}
    | {kind: 'stamp'; from: Anchor; to: Anchor; text: string; size?: number; color?: Color; y?: number; sub?: string}
    | {kind: 'typeLabel'; from: Anchor; to: Anchor; text: string; y?: number}
    | {kind: 'speedBadge'; segment: string}
    | {kind: 'ctaLink'; from: Anchor; to?: Anchor; text?: string}
    | {kind: 'endCard'; line: string}
    | {kind: 'hookTitle'; to: Anchor; y?: number; lines: {text: string; at: Anchor; size: number; color?: Color}[]; banner?: {text: string; at: Anchor; color: Color}}
    | {kind: 'titleCard'; from: Anchor; to: Anchor; brand: string; name: string; chips: string[]}
    | {kind: 'checklist'; from: Anchor; to: Anchor; title: string; width?: number; icon?: IconSpec; itemSfx?: ItemSfx; rows: {at: Anchor; text: string; icon?: 'check' | 'warn' | 'minus'}[]}
    | {kind: 'badge'; from: Anchor; to: Anchor; text?: string; parts?: TextPart[]; icon?: IconSpec; y?: number; rot?: number; size?: number; padding?: string}
  );

export type ProductSegment = {
  tag: string;
  role?: string;
  type: 'talk' | 'broll';
  clip: string;
  a: number;
  b: number;
  caption?: string;
  showCaption?: boolean;
  raw?: boolean;
  speed?: number;
  amb?: boolean;
  video?: {clip: string; a: number};
  captionY?: number;
};

export type ProductConfig = {
  id: string;
  title: string;
  notes?: string;
  format: {width: number; height: number; fps: number; maxSeconds?: number};
  source?: {workDir?: string; landscape?: string[]};
  media: {footageDir: string; voiceDir: string; ambDir: string};
  transcript: string;
  edl?: string;
  clips: Record<string, string>;
  segments: ProductSegment[];
  style: {accent: string; grade?: string; captionMaxChars?: number; subtitleTiming?: 'legacy' | 'aligned'};
  layout: {captionY: number; keepOut?: {label?: string; x: number; y: number; w: number; h: number; segments?: string[]}[]};
  audio: {music: string; musicDefault?: number; musicBySegment?: Record<string, number>; ambVolume?: number};
  edit: {
    coverFrames?: number;
    flashSegments?: string[];
    extraFlashes?: Anchor[];
    zooms?: {from: Anchor; to: Anchor; scale: number; ox: number; oy: number}[];
    endShot: {clip: string; from: number};
  };
  sfx?: (SfxCue & {at: Anchor})[];
  graphics: Graphic[];
  cover: {
    image: string;
    y: number;
    chip?: {text: string; color: Color};
    lines: {text: string; size: number; color?: Color}[];
    banner?: {text: string; color: Color};
  };
};
