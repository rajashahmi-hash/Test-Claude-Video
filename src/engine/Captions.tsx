import React, {useMemo} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Edl, SAFE, Word} from './edl';

type Page = {words: Word[]; start: number; end: number; y: number};
const KEY = /^(RM\d+|UGREEN|TNW|FREE|NOISE|CLEAR|DELAY|BASS|PADU|KECIL|POKET|BAJET|PREMIUM|DUA|IPHONE|LIGHTNING|TYPE|BERBALOI|BAG|CASING|LINK|PRODUK)/;

export const Captions: React.FC<{edl: Edl; accent: string; yByTag: Record<string, number>; hidden: Set<string>; maxChars?: number}> = ({
  edl,
  accent,
  yByTag,
  hidden,
  maxChars = 20,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pages = useMemo(() => {
    const out: Page[] = [];
    for (const s of edl.segs) {
      if (s.kind !== 'talk' || hidden.has(s.tag)) continue;
      const y = yByTag[s.tag] ?? 700;
      let cur: Word[] = [];
      const flush = () => {
        if (cur.length) out.push({words: cur, start: cur[0].s, end: cur[cur.length - 1].e, y});
        cur = [];
      };
      for (const w of s.words!) {
        const chars = cur.reduce((a, x) => a + x.w.length + 1, 0);
        if (cur.length >= 4 || chars + w.w.length > maxChars) flush();
        cur.push(w);
        if (/[.,?!]$/.test(w.w) && cur.length >= 2) flush();
      }
      flush();
    }
    for (let i = 0; i < out.length; i++) {
      const n = out[i + 1];
      out[i].end = n ? Math.min(n.start, out[i].end + 12) : out[i].end + 12;
    }
    return out;
  }, [edl, yByTag, hidden, maxChars]);

  const page = pages.find((p) => f >= p.start && f < p.end);
  if (!page) return null;
  const enter = spring({frame: f - page.start, fps, config: {damping: 14, stiffness: 220}});
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          width: SAFE.right - SAFE.left,
          top: page.y,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0 18px',
          transform: `translateY(${(1 - enter) * 24}px) scale(${0.9 + enter * 0.1})`,
          opacity: enter,
        }}
      >
        {page.words.map((w, i) => {
          const active = f >= w.s && f < Math.max(w.e, w.s + 4);
          const pop = spring({frame: f - w.s, fps, config: {damping: 12, stiffness: 300}});
          const txt = w.w.toUpperCase();
          const key = KEY.test(txt.replace(/[^\w]/g, ''));
          return (
            <span
              key={i}
              style={{
                fontWeight: 900,
                fontSize: 68,
                lineHeight: 1.12,
                letterSpacing: -0.5,
                color: active ? '#FFD84A' : key ? accent : 'white',
                opacity: f >= w.s ? 1 : 0.55,
                transform: `scale(${active ? 1 + 0.08 * pop : 1}) translateY(${active ? -4 * pop : 0}px)`,
                display: 'inline-block',
                WebkitTextStroke: '3px rgba(0,0,0,0.85)',
                paintOrder: 'stroke fill',
                textShadow: '0 6px 18px rgba(0,0,0,0.55)',
              }}
            >
              {txt}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
