import React from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import json from './edl.json';
import {makeEdl, END_CARD, SAFE} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Check, Checklist, Chip, CtaLink, EndCard, GLASS, HookTitle, Stamp, YELLOW} from '../engine/ui';
import {Cover, COVERS} from '../covers/Covers';

export const COVER_FRAMES = 9;
const ACCENT = '#FF8A3D'; // warm orange
export const edl = makeEdl(json);
const {seg, word, end, total} = edl;

/*
 * FACE SAFETY: in the seated clip (hook, height, tilt) the face stays in
 * y 0-1000 and the seat lever in y 1250-1500 near centre/right, so text goes
 * on the torso band (~1010) or bottom-LEFT (x 70-500, y 1380+).
 * Chair-only clips (price, intro, head, cta) have no face.
 */

/** Pulsing hotspot + label pointing at a part of the chair. */
const Hotspot: React.FC<{at: number; to: number; dot: [number, number]; label: [number, number]; text: string; side: 'l' | 'r'}> = ({at, to, dot, label, text, side}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < at || f >= to) return null;
  const p = spring({frame: f - at, fps, config: {damping: 14, stiffness: 220}});
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  const pulse = 1 + 0.35 * Math.abs(Math.sin((f - at) / 8));
  const lx = side === 'l' ? label[0] + 300 : label[0];
  const ly = label[1] + 32;
  const line = interpolate(f - at, [0, 10], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{opacity: out}}>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <line x1={dot[0]} y1={dot[1]} x2={dot[0] + (lx - dot[0]) * line} y2={dot[1] + (ly - dot[1]) * line} stroke="white" strokeWidth={4} strokeDasharray="10 8" />
        <circle cx={dot[0]} cy={dot[1]} r={22 * pulse} fill={ACCENT} opacity={0.3} />
        <circle cx={dot[0]} cy={dot[1]} r={12} fill={ACCENT} stroke="white" strokeWidth={4} />
      </svg>
      <div style={{position: 'absolute', left: label[0], top: label[1], width: 300, display: 'flex', justifyContent: side === 'l' ? 'flex-end' : 'flex-start', transform: `scale(${p})`, transformOrigin: side === 'l' ? 'right center' : 'left center'}}>
        <div style={{...GLASS, borderRadius: 16, padding: '10px 18px', color: 'white', fontWeight: 900, fontSize: 32, whiteSpace: 'nowrap', borderColor: ACCENT}}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Animated double arrow (up/down or rocking) inside a chip. */
const MoveChip: React.FC<{from: number; to: number; text: string; kind: 'updown' | 'tilt'; x?: number; y: number}> = ({from, to, text, kind, x = SAFE.left, y}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const p = spring({frame: f - from, fps, config: {damping: 13, stiffness: 220}});
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  const t = Math.sin((f - from) / 6);
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: Math.min(p, out), transform: `translateY(${(1 - p) * 40}px)`}}>
      <Chip style={{fontSize: 40, padding: '14px 24px', borderColor: ACCENT}}>
        <svg width={54} height={54} viewBox="0 0 24 24" style={{transform: kind === 'updown' ? `translateY(${t * 4}px)` : `rotate(${t * 18}deg)`}}>
          {kind === 'updown' ? (
            <path d="M12 2l5 6h-3.5v8H17l-5 6-5-6h3.5V8H7z" fill={ACCENT} />
          ) : (
            <path d="M4 14a8 8 0 0116 0M4 14l-2-4M4 14l4-2M20 14l2-4M20 14l-4-2" stroke={ACCENT} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          )}
        </svg>
        {text}
      </Chip>
    </div>
  );
};

const Overlays: React.FC = () => {
  const intro = seg('intro');
  const iS = intro.start;
  return (
    <AbsoluteFill>
      {/* HOOK — bottom band, face stays clear */}
      <HookTitle
        to={end('hook2')}
        y={1060}
        lines={[
          {text: 'BADAN BESAR?', at: 0, size: 96},
          {text: 'SELESA KE?', at: 7, size: 124, color: YELLOW},
        ]}
        banner={{text: '100KG PUN SELESA ✓', at: seg('hook2').start, color: '#2EB872'}}
      />
      <Stamp from={word('price', 'rm300').s - 1} to={end('price')} text="BAWAH RM300!" size={104} color={YELLOW} />
      {/* CHAIR ANATOMY on the static chair shot */}
      <Hotspot at={iS + 6} to={end('intro')} dot={[560, 390]} label={[SAFE.left, 270]} text="HEADREST" side="l" />
      <Hotspot at={iS + 26} to={end('intro')} dot={[650, 600]} label={[630, 470]} text="BACKREST MESH" side="r" />
      <Hotspot at={iS + 46} to={end('intro')} dot={[500, 880]} label={[SAFE.left, 720]} text="SOKONG PINGGANG" side="l" />
      <Hotspot at={iS + 66} to={end('intro')} dot={[880, 880]} label={[630, 1000]} text="ARMREST" side="r" />
      <Hotspot at={iS + 86} to={end('intro')} dot={[470, 1240]} label={[SAFE.left, 1110]} text="KUSYEN DUDUK" side="l" />
      {/* ADJUSTMENTS — bottom-left, away from face and the lever */}
      <MoveChip from={word('height', 'naikkan').s - 4} to={end('height')} text="TINGGI KERUSI" kind="updown" y={1390} />
      <MoveChip from={seg('tilt').start + 4} to={end('tilt')} text="DEPAN / BELAKANG" kind="tilt" x={560} y={1390} />
      <MoveChip from={word('head', 'tinggi').s - 4} to={end('head')} text="HEADREST NAIK / TURUN" kind="updown" y={1390} />
      <MoveChip from={seg('head2').start + 4} to={end('head2')} text="HEADREST DEPAN / BELAKANG" kind="tilt" y={1390} />
      {/* SUMMARY + CTA */}
      <Checklist
        from={seg('cta').start}
        to={end('cta') - 30}
        title="KESIMPULAN"
        accent={ACCENT}
        width={600}
        rows={['Selesa untuk badan besar', 'Tinggi boleh adjust', 'Tilt depan / belakang', 'Headrest adjustable', 'Bawah RM300'].map((txt, i) => ({
          at: seg('cta').start + 4 + i * 10,
          txt,
          icon: <Check />,
        }))}
      />
      <CtaLink from={end('cta') - 30} to={total} accent={ACCENT} text="LINK DEKAT BAWAH" />
      <EndCard at={total} accent={ACCENT} line="Nak review barang lain?" />
    </AbsoluteFill>
  );
};

const c: Cue[] = [];
const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
add(0, 'impact', 0.48);
add(7, 'whoosh_b', 0.4);
add(seg('hook2').start, 'k_confirmation_002', 0.35);
add(word('price', 'rm300').s - 44, 'riser', 0.24);
add(word('price', 'rm300').s - 1, 'impact', 0.5);
add(word('price', 'rm300').s + 2, 'chaching', 0.3);
add(seg('intro').start - 4, 'whoosh_long', 0.38);
for (let i = 0; i < 5; i++) add(seg('intro').start + 6 + i * 20, 'pop', 0.28);
add(seg('height').start - 3, 'whoosh_a', 0.4);
add(word('height', 'naikkan').s - 4, 'k_click_002', 0.38);
add(seg('tilt').start + 4, 'k_click_002', 0.38);
add(seg('head').start - 3, 'whoosh_b', 0.4);
add(word('head', 'tinggi').s - 4, 'k_click_002', 0.38);
add(seg('head2').start + 4, 'k_click_002', 0.38);
add(seg('cta').start - 3, 'whoosh_long', 0.36);
for (let i = 0; i < 5; i++) add(seg('cta').start + 4 + i * 10, i === 4 ? 'ding_hi' : 'ding', 0.24);
add(end('cta') - 30, 'k_click_002', 0.42);
add(total - 4, 'whoosh_long', 0.32);
add(total + 8, 'pop', 0.3);

const Body: React.FC = () => (
  <ReelBase
    edl={edl}
    overlays={<Overlays />}
    cues={c}
    music="music/bgm_rk.mp3"
    accent={ACCENT}
    endShot={{clip: '20261130_170146', from: 60}}
    hideCaptions={['hook', 'hook2']}
    captionY={{price: 1380, intro: 1400, height: 1010, tilt: 1010, head: 1230, head2: 1230, cta: 1250}}
    musicByTag={Object.fromEntries(edl.segs.map((s) => [s.tag, 0.22]))}
    flashTags={['price', 'intro', 'height', 'head', 'cta']}
  />
);

export const ChairReel: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={COVER_FRAMES}>
      <Cover {...COVERS.chair} />
    </Sequence>
    <Sequence from={COVER_FRAMES}>
      <Body />
    </Sequence>
  </AbsoluteFill>
);
export const CHAIR_FRAMES = COVER_FRAMES + total + END_CARD;
