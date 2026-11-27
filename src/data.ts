import edl from './edl.json';

export type Word = {w: string; s: number; e: number};
export type Piece = {src: number; dur: number; start: number};
export type Seg = {
  kind: 'talk' | 'broll';
  tag: string;
  clip: string;
  start: number;
  dur: number;
  pieces?: Piece[];
  words?: Word[];
  videoClip?: string;
  videoFrom?: number;
  from_?: number;
  speed?: number;
};

export const SEGS = edl.segments as Seg[];
export const TOTAL: number = edl.total;
export const END_CARD = 45;
export const segByTag = (tag: string) => {
  const s = SEGS.find((x) => x.tag === tag);
  if (!s) throw new Error(`no segment ${tag}`);
  return s;
};
export const wordAt = (tag: string, prefix: string) => {
  const w = segByTag(tag).words!.find((x) => x.w.toLowerCase().startsWith(prefix.toLowerCase()));
  if (!w) throw new Error(`no word ${prefix} in ${tag}`);
  return w;
};

/**
 * TikTok + IG Reels safe area for 1080x1920:
 * top ~250 (status/tabs), bottom ~420 (caption/username/audio),
 * right ~150 (like/comment/share rail), left ~70.
 */
export const SAFE = {top: 250, bottom: 1500, left: 70, right: 930};
