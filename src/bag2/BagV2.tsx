import React from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import json from './edl.json';
import {makeEdl, END_CARD, SAFE} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Check, Chip, CtaLink, EndCard, SpeedBadge, Stamp, YELLOW} from '../engine/ui';
import {Cover, COVERS} from '../covers/Covers';

/*
 * Ulanzi BC08 — v2 ("pro" pass).
 * Layout rule for this footage: the bag lives in y≈500-1500 and hands below,
 * the wall above (y 250-480) is empty. So subtitles sit on the wall (y≈285)
 * and every graphic is a one-line pill at y≈390 — nothing covers the product.
 * No face appears in this footage.
 */
export const COVER_FRAMES = 9;
const ACCENT = '#4FC3FF';
const PILL_Y = 392;
export const edl = makeEdl(json);
const {seg, word, end, total} = edl;

/** One-line pill that slides up, holds, and fades. */
const Pill: React.FC<{from: number; to: number; children: React.ReactNode; y?: number}> = ({from, to, children, y = PILL_Y}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const p = spring({frame: f - from, fps, config: {damping: 16, stiffness: 220}});
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <div style={{position: 'absolute', top: y, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', justifyContent: 'center', opacity: Math.min(p, out), transform: `translateY(${(1 - p) * 26}px)`}}>
      <Chip style={{fontSize: 38, padding: '12px 26px', borderColor: ACCENT}}>{children}</Chip>
    </div>
  );
};

/** Several pills in a row, each popping in at its own frame. */
const PillRow: React.FC<{to: number; items: {at: number; t: string}[]; y?: number}> = ({to, items, y = PILL_Y}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < items[0].at - 1 || f >= to) return null;
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <div style={{position: 'absolute', top: y, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, opacity: out}}>
      {items.map((it) => {
        if (f < it.at) return null;
        const p = spring({frame: f - it.at, fps, config: {damping: 11, stiffness: 280}});
        return (
          <div key={it.t} style={{transform: `scale(${p})`}}>
            <Chip style={{fontSize: 30, padding: '9px 18px', gap: 8, borderColor: ACCENT}}>
              <Check size={28} color={ACCENT} /> {it.t}
            </Chip>
          </div>
        );
      })}
    </div>
  );
};

/** Hook: gear pills on the wall + "1 BEG JE?!" on the empty desk below the gear. */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const muat = word('hook', 'muat').s;
  const big = spring({frame: f - muat, fps, config: {damping: 9, stiffness: 260, mass: 0.8}});
  return (
    <>
      <PillRow
        to={end('hook')}
        y={SAFE.top + 12}
        items={[
          {at: word('hook', 'kamera').s, t: 'KAMERA'},
          {at: word('hook', 'lens').s, t: 'LENS'},
          {at: word('hook', 'bateri').s, t: 'BATERI'},
          {at: word('hook', 'ipad').s, t: 'iPAD'},
          {at: word('hook', 'charger').s, t: 'CHARGER'},
        ]}
      />
      {f >= muat && f < end('hook') && (
        <div style={{position: 'absolute', top: 1150, left: SAFE.left, width: SAFE.right - SAFE.left, textAlign: 'center'}}>
          <div style={{display: 'inline-block', fontWeight: 900, fontSize: 150, color: YELLOW, lineHeight: 1, letterSpacing: -2, transform: `scale(${interpolate(big, [0, 1], [2.2, 1])})`, opacity: big > 0.02 ? 1 : 0, WebkitTextStroke: '6px rgba(0,0,0,0.9)', paintOrder: 'stroke fill', textShadow: '0 12px 36px rgba(0,0,0,0.6)', whiteSpace: 'nowrap'}}>
            1 BEG JE?!
          </div>
        </div>
      )}
    </>
  );
};

/** Brand reveal: a pill whose label types itself in. */
const Brand: React.FC = () => {
  const f = useCurrentFrame();
  const from = seg('open').start;
  const label = 'ULANZI BC08 • CAMERA SLING BAG';
  const n = Math.floor(interpolate(f - from, [4, 26], [0, label.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)}));
  return (
    <Pill from={from} to={end('open')}>
      <span style={{color: ACCENT, letterSpacing: 2}}>{label.slice(0, n)}</span>
      <span style={{opacity: Math.floor(f / 8) % 2 ? 0 : 1}}>|</span>
    </Pill>
  );
};

const Overlays: React.FC = () => (
  <AbsoluteFill>
    <Hook />
    <SpeedBadge seg={seg('pack')} />
    <Stamp from={seg('fits').start + 2} to={end('fits')} text="MUAT! ✓" size={140} color="#2EE59D" />
    <Brand />
    <Pill from={word('part', 'partition').s - 2} to={end('part')}>
      <Check size={36} color={ACCENT} /> PARTITION BOLEH SET
    </Pill>
    <Pill from={word('pocket', 'pocket').s - 2} to={end('pocket')}>
      <Check size={36} color={ACCENT} /> POCKET DALAM
    </Pill>
    <Pill from={word('gear', 'fujifilm').s - 2} to={end('gear')}>
      <Check size={36} color={ACCENT} /> FUJIFILM X-T3 + LENS
    </Pill>
    <Pill from={word('sling', 'adjust').s - 2} to={end('sling')}>
      <Check size={36} color={ACCENT} /> TALI SLING BOLEH ADJUST
    </Pill>
    <Pill from={word('zip', 'zip').s - 2} to={end('zip')}>
      <Check size={36} color={ACCENT} /> ZIP BELAKANG
    </Pill>
    <PillRow
      to={end('pbank')}
      items={[
        {at: word('travel', 'travel').s, t: 'TRAVEL'},
        {at: word('travel', 'kamera').s, t: 'KAMERA'},
        {at: word('travel', 'jalan').s, t: 'JALAN-JALAN'},
        {at: word('pbank', 'power').s, t: 'POWER BANK'},
      ]}
    />
    <Stamp from={word('cta', 'recommend').s - 1} to={word('cta', 'link').s + 4} text="RECOMMENDED!" size={84} color={ACCENT} y={380} />
    <CtaLink from={end('cta') - 8} to={total} accent={ACCENT} text="LINK DEKAT BAWAH" />
    <EndCard at={total} accent={ACCENT} line="Nak review gear kamera lain?" />
  </AbsoluteFill>
);

const c: Cue[] = [];
const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
// hook: one soft pop per item, a hit on the promise
for (const k of ['kamera', 'lens', 'bateri', 'ipad', 'charger']) add(word('hook', k).s, 'pop', 0.26);
add(word('hook', 'muat').s - 1, 'impact', 0.46);
// proof
add(seg('pack').start - 3, 'whoosh_long', 0.36);
add(seg('fits').start + 2, 'impact_soft', 0.34);
add(seg('fits').start + 4, 'k_confirmation_002', 0.32);
// product
add(seg('open').start - 3, 'whoosh_a', 0.36);
add(seg('open').start + 2, 'k_click_002', 0.34); // buckle
add(word('part', 'partition').s - 2, 'pop', 0.24);
add(word('pocket', 'pocket').s - 2, 'pop', 0.24);
add(word('gear', 'fujifilm').s - 4, 'whoosh_b', 0.3); // zoom-in swish
add(word('gear', 'fujifilm').s - 2, 'sparkle', 0.24);
// carry
add(seg('sling').start - 3, 'whoosh_a', 0.34);
add(word('sling', 'adjust').s - 2, 'k_click_002', 0.32);
add(word('zip', 'zip').s - 6, 'zipper', 0.42);
// use + cta
add(seg('travel').start - 3, 'whoosh_b', 0.34);
for (const [t, k] of [['travel', 'travel'], ['travel', 'kamera'], ['travel', 'jalan'], ['pbank', 'power']] as const) add(word(t, k).s, 'ding', 0.2);
add(word('cta', 'recommend').s - 44, 'riser', 0.2);
add(word('cta', 'recommend').s - 1, 'impact', 0.42);
add(end('cta') - 8, 'k_click_002', 0.38);
add(total - 4, 'whoosh_long', 0.3);
add(total + 8, 'pop', 0.26);

// Focused zoom-ins (output frames; origins in 1080x1920 coords on the product)
const zooms = [
  {at: seg('fits').start, to: end('fits'), scale: 1.12, ox: 600, oy: 820},
  {at: word('gear', 'fujifilm').s - 4, to: end('gear'), scale: 1.22, ox: 470, oy: 1010},
  {at: seg('pocket').start, to: end('pocket'), scale: 1.1, ox: 540, oy: 1000},
  {at: seg('zip').start, to: end('zip'), scale: 1.12, ox: 560, oy: 1000},
];

const Body: React.FC = () => (
  <ReelBase
    edl={edl}
    overlays={<Overlays />}
    cues={c}
    music="music/bgm_viva.mp3"
    accent={ACCENT}
    endShot={{clip: '20261203_204131', from: 30}}
    // natural grade: lift exposure a touch, gentle contrast, no colour push on wood/skin
    grade="contrast(1.06) saturate(1.03) brightness(1.05)"
    zooms={zooms}
    hideCaptions={['hook', 'fits']}
    captionMaxChars={15}
    captionY={Object.fromEntries(edl.segs.map((s) => [s.tag, 282]))}
    musicByTag={{...Object.fromEntries(edl.segs.map((s) => [s.tag, 0.12])), pack: 0.8}}
    flashTags={['pack', 'open', 'sling', 'travel']}
  />
);

export const BagV2: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={COVER_FRAMES}>
      <Cover {...COVERS.bag} />
    </Sequence>
    <Sequence from={COVER_FRAMES}>
      <Body />
    </Sequence>
  </AbsoluteFill>
);
export const BAGV2_FRAMES = COVER_FRAMES + total + END_CARD;
