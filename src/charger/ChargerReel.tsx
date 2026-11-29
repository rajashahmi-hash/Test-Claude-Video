import React from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import json from './edl.json';
import {makeEdl, END_CARD, SAFE} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Badge, Check, Chip, CtaLink, EndCard, GLASS, HookTitle, Stamp, TitleCard, YELLOW} from '../engine/ui';
import {Cover, COVERS} from '../covers/Covers';

export const COVER_FRAMES = 9;
const ACCENT = '#3BD671';
export const edl = makeEdl(json);
const {seg, word, end, total} = edl;

/** Four device tiles that light up one by one ("4 device serentak"). */
const FourDevices: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const items = ['LAPTOP', 'PHONE', 'TABLET', 'EARBUD'];
  return (
    <div style={{position: 'absolute', top: SAFE.top + 20, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
      <div style={{color: YELLOW, fontWeight: 900, fontSize: 84, WebkitTextStroke: '4px rgba(0,0,0,0.85)', paintOrder: 'stroke fill'}}>4 DEVICE SERENTAK</div>
      <div style={{display: 'flex', gap: 12}}>
        {items.map((t, i) => {
          const p = spring({frame: f - from - 6 - i * 7, fps, config: {damping: 12, stiffness: 260}});
          return (
            <div key={t} style={{...GLASS, transform: `scale(${p})`, borderRadius: 18, padding: '12px 16px', color: 'white', fontWeight: 800, fontSize: 28, display: 'flex', alignItems: 'center', gap: 8, border: `2px solid ${ACCENT}`}}>
              <Check size={28} /> {t}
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
      to={seg('hook3').start}
      lines={[
        {text: 'CHARGER CEPAT', at: 0, size: 100},
        {text: 'ROSAK?', at: 7, size: 150, color: YELLOW},
      ]}
    />
    <Stamp
      from={word('hook3', '2').s - 1}
      to={end('hook3')}
      text="2 TAHUN"
      size={140}
      color={ACCENT}
      sub={
        <Chip style={{fontSize: 40}}>
          <Check size={38} /> MASIH ELOK
        </Chip>
      }
    />
    <TitleCard
      from={seg('spec').start}
      to={end('spec')}
      brand="UGREEN"
      name={<>NEXODE 100W</>}
      chips={['3× USB-C', '1× USB-A', '100W']}
      accent={ACCENT}
    />
    <FourDevices from={seg('four').start} to={end('four')} />
    <Badge from={word('size', 'kecil').s - 2} to={end('size')}>
      <Chip style={{fontSize: 44}}>
        <Check size={40} /> SAIZ KECIL
      </Chip>
    </Badge>
    <Badge from={seg('one').start + 2} to={end('one')}>
      <Chip style={{fontSize: 42}}>
        <span style={{color: YELLOW}}>1</span> CHARGER UNTUK SEMUA
      </Chip>
    </Badge>
    <Badge from={seg('cable').start} to={end('cable')}>
      <Chip style={{fontSize: 42}}>+ KABEL UGREEN</Chip>
    </Badge>
    <Badge from={word('solid', 'solid').s - 2} to={end('solid')}>
      <Chip style={{fontSize: 44}}>
        <Check size={40} /> SOLID & BERKUALITI
      </Chip>
    </Badge>
    <Stamp from={word('reco', 'recommend').s - 1} to={end('reco')} text="RECOMMENDED!" size={96} color={ACCENT} />
    <CtaLink from={word('cta', 'link').s - 6} to={total} accent={ACCENT} text="LINK DEKAT BAWAH" />
    <EndCard at={total} accent={ACCENT} line="Nak review gadget lain?" />
  </AbsoluteFill>
);

const c: Cue[] = [];
const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
add(0, 'impact', 0.5);
add(7, 'warn', 0.3);
add(seg('hook2').start, 'whoosh_b', 0.4);
add(word('hook3', '2').s - 44, 'riser', 0.24);
add(word('hook3', '2').s - 1, 'impact', 0.5);
add(seg('spec').start - 4, 'whoosh_a', 0.42);
add(seg('spec').start + 14, 'pop', 0.3);
add(seg('spec').start + 20, 'pop', 0.3);
add(seg('spec').start + 26, 'pop', 0.3);
add(seg('four').start - 3, 'whoosh_b', 0.4);
for (let i = 0; i < 4; i++) add(seg('four').start + 6 + i * 7, i === 3 ? 'ding_hi' : 'k_click_002', 0.32);
add(word('size', 'kecil').s - 2, 'pop', 0.3);
add(seg('one').start + 2, 'sparkle', 0.3);
add(seg('cable').start - 3, 'whoosh_long', 0.36);
add(word('solid', 'solid').s - 2, 'k_confirmation_002', 0.35);
add(word('reco', 'recommend').s - 44, 'riser', 0.24);
add(word('reco', 'recommend').s - 1, 'impact', 0.48);
add(word('cta', 'link').s - 6, 'k_click_002', 0.45);
add(total - 4, 'whoosh_long', 0.32);
add(total + 8, 'pop', 0.3);

const Body: React.FC = () => (
  <ReelBase
    edl={edl}
    overlays={<Overlays />}
    cues={c}
    music="music/bgm_viva.mp3"
    accent={ACCENT}
    endShot={{clip: '20261129_224422', from: 200}}
    musicByTag={{...Object.fromEntries(edl.segs.map((s) => [s.tag, 0.12])), cable: 0.85}}
    flashTags={['spec', 'four', 'cable']}
  />
);

export const ChargerReel: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={COVER_FRAMES}>
      <Cover {...COVERS.charger} />
    </Sequence>
    <Sequence from={COVER_FRAMES}>
      <Body />
    </Sequence>
  </AbsoluteFill>
);
export const CHARGER_FRAMES = COVER_FRAMES + total + END_CARD;
