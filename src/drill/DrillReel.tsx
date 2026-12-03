import React from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import json from './edl.json';
import {makeEdl, END_CARD, SAFE} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Badge, Check, Checklist, Chip, CtaLink, EndCard, GLASS, HookTitle, LiveWave, SpeedBadge, Stamp, YELLOW} from '../engine/ui';
import {Cover, COVERS} from '../covers/Covers';

/*
 * The kit is sold as "Makita" on Shopee but is very likely not genuine,
 * so on-screen text never names a brand or the listing's "128V" claim.
 */
export const COVER_FRAMES = 9;
const ACCENT = '#FFB020';
export const edl = makeEdl(json);
const {seg, word, end, total} = edl;

/** Mode tiles lighting up as each use is named. */
const Modes: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = seg('modes');
  if (f < s.start || f >= end('modes')) return null;
  const tiles = [
    {at: word('modes', 'skru').s, t: 'SKRU'},
    {at: word('modes', 'dinding').s, t: 'DINDING'},
    {at: word('modes', 'batu').s, t: 'BATU'},
  ];
  const inP = spring({frame: f - s.start, fps, config: {damping: 15, stiffness: 180}});
  return (
    <div style={{position: 'absolute', top: SAFE.top + 10, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', justifyContent: 'center', opacity: inP}}>
      <div style={{...GLASS, borderRadius: 28, padding: '16px 22px', display: 'flex', gap: 14}}>
        {tiles.map((t) => {
          const on = f >= t.at;
          const p = on ? spring({frame: f - t.at, fps, config: {damping: 12, stiffness: 260}}) : 0;
          return (
            <div key={t.t} style={{width: 220, padding: '16px 0', borderRadius: 18, textAlign: 'center', background: on ? ACCENT : 'rgba(255,255,255,0.08)', color: on ? '#1a1200' : 'rgba(255,255,255,0.5)', fontWeight: 900, fontSize: 44, transform: `scale(${1 + 0.12 * p * (1 - p)})`, boxShadow: on ? `0 0 ${26 * p}px ${ACCENT}` : undefined}}>
              {t.t}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Overlays: React.FC = () => (
  <AbsoluteFill>
    <HookTitle
      to={end('hook')}
      lines={[
        {text: 'SET DRILL', at: 0, size: 110},
        {text: 'BAWAH RM90?!', at: 7, size: 120, color: YELLOW},
      ]}
      banner={{text: 'SIAP 2 BATERI', at: word('hook', '2').s - 2, color: '#E5383B'}}
    />
    <SpeedBadge seg={seg('unbox')} />
    <Checklist
      from={seg('contents').start}
      to={end('drill')}
      title="DALAM KOTAK"
      accent={ACCENT}
      width={560}
      rows={[
        {at: word('contents', 'mata').s, txt: 'Set mata drill', icon: <Check />},
        {at: word('contents', 'skru').s, txt: 'Set skru', icon: <Check />},
        {at: word('contents', 'dua').s, txt: '2 bateri', icon: <Check />},
        {at: word('charger', 'charger').s, txt: 'Charger', icon: <Check />},
        {at: word('drill', 'cordless').s, txt: 'Cordless drill', icon: <Check />},
      ]}
    />
    <Badge from={word('bit', 'pulas').s - 2} to={end('bit')}>
      <Chip style={{fontSize: 42}}>PASANG MATA DRILL: PULAS JE</Chip>
    </Badge>
    {['spin1', 'spin2', 'spin3'].map((t) => (
      <LiveWave key={t} seg={seg(t)} from={seg(t).start} to={end(t)} accent={ACCENT} label="BUNYI MOTOR ASLI" />
    ))}
    <Badge from={word('light', 'lampu').s - 2} to={end('light')}>
      <Chip style={{fontSize: 44}}>
        <svg width={44} height={44} viewBox="0 0 24 24">
          <path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z" stroke={YELLOW} strokeWidth="2" fill="rgba(255,216,74,0.25)" />
        </svg>
        LAMPU LED
      </Chip>
    </Badge>
    <Modes />
    <Badge from={seg('power').start} to={end('power') + 8}>
      <Chip style={{fontSize: 44}}>ADJUST POWER</Chip>
    </Badge>
    <Stamp
      from={word('verdict', 'berpuas').s - 1}
      to={end('verdict')}
      text="PUAS HATI ✓"
      size={110}
      color="#2EE59D"
      sub={<Chip style={{fontSize: 38}}>Dah guna beberapa bulan</Chip>}
    />
    <CtaLink from={seg('cta').start + 2} to={total} accent={ACCENT} text="LINK DEKAT BAWAH" />
    <EndCard at={total} accent={ACCENT} line="Nak review barang DIY lain?" />
  </AbsoluteFill>
);

const c: Cue[] = [];
const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
add(0, 'impact', 0.5);
add(7, 'chaching', 0.3);
add(word('hook', '2').s - 2, 'impact_soft', 0.38);
add(seg('unbox').start - 3, 'whoosh_long', 0.4);
add(word('contents', 'mata').s, 'ding', 0.26);
add(word('contents', 'skru').s, 'ding', 0.26);
add(word('contents', 'dua').s, 'ding', 0.26);
add(word('charger', 'charger').s, 'ding', 0.26);
add(word('drill', 'cordless').s, 'ding_hi', 0.28);
add(word('bit', 'pulas').s - 2, 'k_click_002', 0.38);
add(word('light', 'lampu').s - 2, 'sparkle', 0.3);
add(seg('modes').start - 3, 'whoosh_a', 0.4);
add(word('modes', 'skru').s, 'k_click_002', 0.36);
add(word('modes', 'dinding').s, 'k_click_002', 0.36);
add(word('modes', 'batu').s, 'impact_soft', 0.32);
add(seg('power').start, 'pop', 0.3);
add(word('verdict', 'berpuas').s - 44, 'riser', 0.24);
add(word('verdict', 'berpuas').s - 1, 'impact', 0.48);
add(seg('cta').start + 2, 'k_click_002', 0.42);
add(total - 4, 'whoosh_long', 0.32);
add(total + 8, 'pop', 0.3);

const Body: React.FC = () => (
  <ReelBase
    edl={edl}
    overlays={<Overlays />}
    cues={c}
    music="music/bgm_viva.mp3"
    accent={ACCENT}
    endShot={{clip: '20261203_204939', from: 30}}
    hideCaptions={['hook']}
    // motor sound bites: music fully out so the real motor is heard
    musicByTag={{...Object.fromEntries(edl.segs.map((s) => [s.tag, 0.12])), unbox: 0.85, spin1: 0, spin2: 0, spin3: 0}}
    flashTags={['unbox', 'contents', 'modes']}
  />
);

export const DrillReel: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={COVER_FRAMES}>
      <Cover {...COVERS.drill} />
    </Sequence>
    <Sequence from={COVER_FRAMES}>
      <Body />
    </Sequence>
  </AbsoluteFill>
);
export const DRILL_FRAMES = COVER_FRAMES + total + END_CARD;
