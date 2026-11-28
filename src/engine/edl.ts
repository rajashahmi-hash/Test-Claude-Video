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
  amb?: boolean;
};
export type EdlJson = {fps: number; total: number; segments: unknown[]};

export type Edl = {
  segs: Seg[];
  total: number;
  seg: (tag: string) => Seg;
  word: (tag: string, prefix: string) => Word;
  end: (tag: string) => number;
  has: (tag: string) => boolean;
};

export const makeEdl = (json: EdlJson): Edl => {
  const segs = json.segments as Seg[];
  const seg = (tag: string) => {
    const s = segs.find((x) => x.tag === tag);
    if (!s) throw new Error(`no segment ${tag}`);
    return s;
  };
  return {
    segs,
    total: json.total,
    seg,
    end: (tag) => seg(tag).start + seg(tag).dur,
    has: (tag) => segs.some((x) => x.tag === tag),
    word: (tag, prefix) => {
      const w = seg(tag).words!.find((x) => x.w.toLowerCase().replace(/[^\w]/g, '').startsWith(prefix.toLowerCase()));
      if (!w) throw new Error(`no word ${prefix} in ${tag}`);
      return w;
    },
  };
};

/** TikTok + IG Reels safe area (1080x1920). */
export const SAFE = {top: 250, bottom: 1500, left: 70, right: 930};
export const CX = (SAFE.left + SAFE.right) / 2;
export const END_CARD = 45;
