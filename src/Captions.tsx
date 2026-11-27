import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {SEGS, SAFE, Word} from './data';

// Caption band sits between the top graphics zone and the subject
// (hands/lens live in the lower half of every shot).
const DEFAULT_Y = 700;
const Y_BY_TAG: Record<string, number> = {reveal: 330, heavy: 330};
const HIDDEN = new Set(['hook']); // hook title already carries the words

// words that get the accent colour regardless of timing
const KEYWORDS = /^(RM2000|VILTROX|50MM|F1\.4|PRO|FREE|KENKO|BERAT|GM|SONY|A7C|LAJU!?|SHARP|BOKEH|CANTIK|BERBALOI\.?|PREMIUM|RECOMMEND|LINK|1,|2,|3!)/;

type Page = {words: Word[]; start: number; end: number; y: number};

const pages: Page[] = [];
for (const s of SEGS) {
  if (s.kind !== 'talk' || HIDDEN.has(s.tag)) continue;
  const y = Y_BY_TAG[s.tag] ?? DEFAULT_Y;
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) pages.push({words: cur, start: cur[0].s, end: cur[cur.length - 1].e, y});
    cur = [];
  };
  for (const w of s.words!) {
    const chars = cur.reduce((a, x) => a + x.w.length + 1, 0);
    if (cur.length >= 4 || chars + w.w.length > 20) flush();
    cur.push(w);
    if (/[.,?!]$/.test(w.w) && cur.length >= 2) flush();
  }
  flush();
}
// each page stays until the next one starts (no flicker), max +12 frames tail
for (let i = 0; i < pages.length; i++) {
  const next = pages[i + 1];
  pages[i].end = next ? Math.min(next.start, pages[i].end + 12) : pages[i].end + 12;
}

export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const page = pages.find((p) => f >= p.start && f < p.end);
  if (!page) return null;
  const local = f - page.start;
  const enter = spring({frame: local, fps, config: {damping: 14, stiffness: 220}});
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
          const spoken = f >= w.s;
          const pop = spring({frame: f - w.s, fps, config: {damping: 12, stiffness: 300}});
          const key = KEYWORDS.test(w.w.toUpperCase());
          const clean = w.w.toUpperCase();
          return (
            <span
              key={i}
              style={{
                fontWeight: 900,
                fontSize: 68,
                lineHeight: 1.12,
                letterSpacing: -0.5,
                color: active || key ? '#FFD84A' : 'white',
                opacity: spoken ? 1 : 0.55,
                transform: `scale(${active ? 1 + 0.08 * pop : 1}) translateY(${active ? -4 * pop : 0}px)`,
                display: 'inline-block',
                WebkitTextStroke: '3px rgba(0,0,0,0.85)',
                paintOrder: 'stroke fill',
                textShadow: '0 6px 18px rgba(0,0,0,0.55)',
              }}
            >
              {clean}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

