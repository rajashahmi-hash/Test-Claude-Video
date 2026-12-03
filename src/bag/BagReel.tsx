import React from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import json from './edl.json';
import {makeEdl, END_CARD, SAFE} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Badge, Check, Checklist, Chip, CtaLink, EndCard, SpeedBadge, Stamp, TitleCard, YELLOW} from '../engine/ui';
import {Cover, COVERS} from '../covers/Covers';

export const COVER_FRAMES = 9;
const ACCENT = '#4FC3FF';
export const edl = makeEdl(json);
const {seg, word, end, total} = edl;

/** Gear items popping in as they are named, then "1 BEG JE?!" */
const GearHook: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const to = end('hook');
  if (f >= to) return null;
  const items = [
    {k: 'kamera', t: 'KAMERA'},
    {k: 'lens', t: 'LENS'},
    {k: 'bateri', t: 'BATERI'},
    {k: 'ipad', t: 'iPAD'},
    {k: 'charger', t: 'CHARGER'},
  ];
  const muat = word('hook', 'muat').s;
  const big = spring({frame: f - muat, fps, config: {damping: 9, stiffness: 260, mass: 0.8}});
  return (
    <div style={{position: 'absolute', top: SAFE.top + 10, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12}}>
        {items.map((it) => {
          const at = word('hook', it.k).s;
          if (f < at) return null;
          const p = spring({frame: f - at, fps, config: {damping: 11, stiffness: 280}});
          return (
            <div key={it.t} style={{transform: `scale(${p})`}}>
              <Chip style={{fontSize: 38, padding: '10px 20px', borderColor: ACCENT}}>
                <Check size={32} color={ACCENT} /> {it.t}
              </Chip>
            </div>
          );
        })}
      </div>
      {f >= muat && (
        <div style={{marginTop: 18, fontWeight: 900, fontSize: 130, color: YELLOW, lineHeight: 1, transform: `scale(${2 - big})`, opacity: Math.min(1, big * 2), WebkitTextStroke: '5px rgba(0,0,0,0.9)', paintOrder: 'stroke fill', textShadow: '0 10px 30px rgba(0,0,0,0.6)', whiteSpace: 'nowrap'}}>
          1 BEG JE?!
        </div>
      )}
    </div>
  );
};

const Overlays: React.FC = () => (
  <AbsoluteFill>
    <GearHook />
    <SpeedBadge seg={seg('pack')} />
    <Stamp from={seg('fits').start + 2} to={end('fits')} text="MUAT! ✓" size={140} color="#2EE59D" />
    <TitleCard from={seg('open').start} to={end('open') + 6} brand="ULANZI" name={<>BC08 SLING BAG</>} chips={['CAMERA BAG', 'SLING', 'PARTITION']} accent={ACCENT} />
    <Badge from={word('part', 'partition').s - 2} to={end('part')}>
      <Chip style={{fontSize: 42}}>
        <Check size={40} color={ACCENT} /> PARTITION BOLEH SET
      </Chip>
    </Badge>
    <Badge from={word('gear', 'fujifilm').s - 2} to={end('gear')} rot={-2}>
      <Chip style={{fontSize: 42}}>
        FUJIFILM X-T3 + LENS <Check size={40} />
      </Chip>
    </Badge>
    <Badge from={word('sling', 'adjust').s - 2} to={end('sling')}>
      <Chip style={{fontSize: 42}}>
        <Check size={40} color={ACCENT} /> TALI BOLEH ADJUST
      </Chip>
    </Badge>
    <Badge from={word('zip', 'zip').s - 2} to={end('zip')}>
      <Chip style={{fontSize: 42}}>
        <Check size={40} color={ACCENT} /> ZIP BELAKANG
      </Chip>
    </Badge>
    <Checklist
      from={seg('travel').start}
      to={end('travel')}
      title="SESUAI UNTUK"
      accent={ACCENT}
      width={520}
      rows={[
        {at: word('travel', 'travel').s, txt: 'Travel', icon: <Check />},
        {at: word('travel', 'kamera').s, txt: 'Bawa kamera', icon: <Check />},
        {at: word('travel', 'jalan').s, txt: 'Jalan-jalan', icon: <Check />},
      ]}
    />
    <Stamp from={word('cta', 'recommend').s - 1} to={word('cta', 'link').s - 6} text="RECOMMENDED!" size={96} color={ACCENT} />
    <CtaLink from={word('cta', 'link').s - 6} to={total} accent={ACCENT} text="LINK DEKAT BAWAH" />
    <EndCard at={total} accent={ACCENT} line="Nak review gear kamera lain?" />
  </AbsoluteFill>
);

const c: Cue[] = [];
const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
add(0, 'whoosh_b', 0.35);
for (const k of ['kamera', 'lens', 'bateri', 'ipad', 'charger']) add(word('hook', k).s, 'pop', 0.3);
add(word('hook', 'muat').s - 1, 'impact', 0.5);
add(seg('pack').start - 3, 'whoosh_long', 0.4);
add(seg('fits').start + 2, 'k_confirmation_002', 0.38);
add(seg('fits').start + 3, 'impact_soft', 0.35);
add(seg('open').start - 4, 'whoosh_a', 0.42);
add(seg('open').start + 14, 'pop', 0.3);
add(seg('open').start + 20, 'pop', 0.3);
add(seg('open').start + 26, 'pop', 0.3);
add(word('part', 'partition').s - 2, 'k_click_002', 0.38);
add(word('gear', 'fujifilm').s - 2, 'sparkle', 0.3);
add(word('sling', 'adjust').s - 2, 'k_click_002', 0.38);
add(word('zip', 'zip').s - 2, 'k_click_002', 0.38);
add(seg('travel').start - 3, 'whoosh_b', 0.38);
for (const k of ['travel', 'kamera', 'jalan']) add(word('travel', k).s, 'ding', 0.26);
add(word('cta', 'recommend').s - 44, 'riser', 0.24);
add(word('cta', 'recommend').s - 1, 'impact', 0.48);
add(word('cta', 'link').s - 6, 'k_click_002', 0.42);
add(total - 4, 'whoosh_long', 0.32);
add(total + 8, 'pop', 0.3);

const Body: React.FC = () => (
  <ReelBase
    edl={edl}
    overlays={<Overlays />}
    cues={c}
    music="music/bgm_viva.mp3"
    accent={ACCENT}
    endShot={{clip: '20261203_204131', from: 30}}
    hideCaptions={['hook']}
    captionY={{}}
    musicByTag={{...Object.fromEntries(edl.segs.map((s) => [s.tag, 0.12])), pack: 0.85}}
    flashTags={['pack', 'open', 'travel']}
  />
);

export const BagReel: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={COVER_FRAMES}>
      <Cover {...COVERS.bag} />
    </Sequence>
    <Sequence from={COVER_FRAMES}>
      <Body />
    </Sequence>
  </AbsoluteFill>
);
export const BAG_FRAMES = COVER_FRAMES + total + END_CARD;
