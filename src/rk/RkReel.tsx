import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {EdlJson, makeEdl, SAFE} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Badge, Check, Checklist, Chip, CtaLink, EndCard, GLASS, HookTitle, LiveWave, Stamp, TitleCard, YELLOW} from '../engine/ui';

const ACCENT = '#B98CFF'; // RGB-ish violet, reads well on both wood and dark shots

/** Chips that pop one by one (used for the TFT screen info, bottom zone). */
const PopChips: React.FC<{y: number; to: number; items: {at: number; label: string}[]}> = ({y, to, items}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < items[0].at - 2 || f >= to) return null;
  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        left: SAFE.left,
        width: SAFE.right - SAFE.left,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 14,
      }}
    >
      {items.map((it) => {
        if (f < it.at) return null;
        const p = spring({frame: f - it.at, fps, config: {damping: 12, stiffness: 240}});
        return (
          <div key={it.label} style={{transform: `scale(${p})`}}>
            <Chip style={{fontSize: 38, padding: '12px 24px'}}>
              <Check size={34} color={ACCENT} /> {it.label}
            </Chip>
          </div>
        );
      })}
    </div>
  );
};

/** Three connection tiles that light up as each mode is named. */
const TriMode: React.FC<{from: number; to: number; marks: number[]; bigAt: number}> = ({from, to, marks, bigAt}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const inP = spring({frame: f - from, fps, config: {damping: 15, stiffness: 180}});
  const labels = [
    {t: '2.4G', s: 'Dongle'},
    {t: 'WIRED', s: 'Kabel USB'},
    {t: 'BT', s: 'Bluetooth'},
  ];
  const big = f >= bigAt ? spring({frame: f - bigAt, fps, config: {damping: 10, stiffness: 260}}) : 0;
  return (
    <div style={{position: 'absolute', top: SAFE.top + 6, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', justifyContent: 'center', opacity: inP}}>
      <div style={{...GLASS, borderRadius: 30, padding: '16px 22px', display: 'flex', gap: 14, alignItems: 'center', transform: `translateY(${(1 - inP) * -40}px)`}}>
        {labels.map((l, i) => {
          const on = f >= marks[i];
          const p = on ? spring({frame: f - marks[i], fps, config: {damping: 12, stiffness: 260}}) : 0;
          return (
            <div
              key={l.t}
              style={{
                width: 170,
                padding: '12px 0',
                borderRadius: 20,
                textAlign: 'center',
                background: on ? ACCENT : 'rgba(255,255,255,0.08)',
                color: on ? '#140A24' : 'rgba(255,255,255,0.55)',
                transform: `scale(${1 + 0.12 * p * (1 - p)})`,
                boxShadow: on ? `0 0 ${30 * p}px ${ACCENT}` : undefined,
              }}
            >
              <div style={{fontWeight: 900, fontSize: 48, lineHeight: 1.05}}>{l.t}</div>
              <div style={{fontWeight: 700, fontSize: 24}}>{l.s}</div>
            </div>
          );
        })}
        {big > 0 && (
          <div style={{fontWeight: 900, fontSize: 52, color: YELLOW, transform: `scale(${big})`, marginLeft: 6, lineHeight: 1, textAlign: 'center'}}>
            3<div style={{fontSize: 26}}>MOD</div>
          </div>
        )}
      </div>
    </div>
  );
};

export const makeRkReel = (json: EdlJson) => {
  const edl = makeEdl(json);
  const {seg, word, end, total} = edl;

  const ctaStart = seg('cta').start;
  const STAMP_LEN = 50;

  const Overlays: React.FC = () => (
    <AbsoluteFill>
      <HookTitle
        to={end('hook')}
        y={1010}
        lines={[
          {text: 'KEYBOARD ADA', at: 0, size: 84},
          {text: 'SKRIN!', at: 7, size: 170, color: YELLOW},
        ]}
        banner={{text: 'BAWAH RM300. BERBALOI?', at: word('hook', 'rm300').s - 2, color: '#E5383B'}}
      />
      <TitleCard
        from={seg('title').start}
        to={end('title') + 6}
        brand="ROYAL KLUDGE"
        name={
          <>
            RK N99 <span style={{color: ACCENT}}>PHANTOM</span>
          </>
        }
        chips={['TRI-MODE', 'TFT SCREEN', '< RM300']}
        accent={ACCENT}
      />
      <PopChips
        y={1250}
        to={end('screen2')}
        items={[
          {at: word('screen2', 'bateri').s, label: 'BATERI %'},
          {at: word('screen2', 'jam').s, label: 'JAM'},
          {at: word('screen2', 'hari').s, label: 'TARIKH & HARI'},
        ]}
      />
      <TriMode
        from={seg('tri').start}
        to={end('tri2')}
        marks={[word('tri', 'usb').s, word('tri', 'cable').s, word('tri', 'direct').s]}
        bigAt={word('tri2', 'tiga').s}
      />
      <Badge from={word('volume', 'volume').s - 2} to={end('volume')} y={SAFE.top + 20}>
        <Chip style={{fontSize: 42}}>VOLUME KNOB</Chip>
      </Badge>
      <Badge from={seg('asmr_in').start + 4} to={seg('asmr1').start + 4} y={SAFE.top} rot={-2}>
        <Chip style={{fontSize: 44, background: 'rgba(255,255,255,0.92)', color: '#111'}}>KUATKAN VOLUME!</Chip>
      </Badge>
      {['asmr1', 'asmr2'].map((t) => (
        <LiveWave key={t} seg={seg(t)} from={seg(t).start} to={end(t)} accent={ACCENT} label="ASMR • BUNYI ASLI" y={SAFE.top} />
      ))}
      <Badge from={word('rgb', 'custom').s - 2} to={end('rgb')} y={SAFE.top + 10}>
        <Chip style={{fontSize: 42}}>CUSTOM RGB GUNA APP</Chip>
      </Badge>
      <Checklist
        from={seg('rgb_roll').start}
        to={end('rgb_roll') + 4}
        title="KESIMPULAN"
        accent={ACCENT}
        width={560}
        rows={['Skrin TFT', 'Tri-mode', 'Volume knob', 'Bunyi soft & sedap', 'RGB custom'].map((txt, i) => ({
          at: seg('rgb_roll').start + 6 + i * 16,
          txt,
          icon: <Check />,
        }))}
      />
      <Stamp from={ctaStart} to={ctaStart + STAMP_LEN} text="BAWAH RM300!" size={104} color={YELLOW} />
      <CtaLink from={ctaStart + STAMP_LEN - 4} to={total} accent={ACCENT} text="LINK DEKAT BAWAH" />
      <EndCard at={total} accent={ACCENT} line="Nak review gadget lain?" />
    </AbsoluteFill>
  );

  const c: Cue[] = [];
  const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
  add(0, 'impact', 0.45);
  add(7, 'sparkle', 0.4);
  add(word('hook', 'rm300').s - 2, 'chaching', 0.3);
  add(seg('title').start - 4, 'whoosh_long', 0.4);
  add(seg('title').start + 14, 'pop', 0.3);
  add(seg('title').start + 20, 'pop', 0.3);
  add(seg('title').start + 26, 'chaching', 0.2);
  add(seg('screen').start - 3, 'whoosh_a', 0.4);
  add(word('screen', 'cantik').s, 'sparkle', 0.32);
  add(word('screen2', 'bateri').s, 'pop', 0.3);
  add(word('screen2', 'jam').s, 'pop', 0.3);
  add(word('screen2', 'hari').s, 'pop', 0.3);
  add(seg('tri').start - 3, 'whoosh_b', 0.4);
  add(word('tri', 'usb').s, 'ding', 0.28);
  add(word('tri', 'cable').s, 'ding', 0.28);
  add(word('tri', 'direct').s, 'ding_hi', 0.28);
  add(word('tri2', 'tiga').s, 'impact_soft', 0.38);
  add(word('volume', 'volume').s - 2, 'k_click_002', 0.4);
  add(seg('asmr_in').start - 3, 'whoosh_a', 0.38);
  add(seg('asmr_in').start + 4, 'k_select_002', 0.35);
  add(seg('rgb').start - 4, 'whoosh_long', 0.38);
  add(word('rgb', 'custom').s - 2, 'sparkle', 0.32);
  for (let i = 0; i < 5; i++) add(seg('rgb_roll').start + 6 + i * 16, i === 4 ? 'ding_hi' : 'ding', 0.26);
  add(ctaStart - 42, 'riser', 0.26);
  add(ctaStart - 1, 'impact', 0.48);
  add(ctaStart + 2, 'chaching', 0.26);
  add(ctaStart + STAMP_LEN - 4, 'k_click_002', 0.45);
  add(total - 4, 'whoosh_long', 0.35);
  add(total + 8, 'pop', 0.3);

  const Comp: React.FC = () => (
    <ReelBase
      edl={edl}
      overlays={<Overlays />}
      cues={c}
      music="music/bgm_rk.mp3"
      accent={ACCENT}
      endShot={{clip: '20261128_070943', from: 0}}
      hideCaptions={['hook']}
      captionY={{
        screen: 300,
        screen2: 300,
        tri: 1240,
        tri2: 1240,
        volume: 1240,
        asmr_in: 375,
        sound: 300,
        comfy: 300,
        rgb: 380,
        cta: 640,
        bye: 640,
      }}
      // ASMR: music fully out so only the real typing sound is heard
      musicByTag={{asmr_in: 0.1, asmr1: 0, asmr2: 0, sound: 0.1, comfy: 0.1}}
      flashTags={['title', 'screen', 'tri', 'asmr_in', 'rgb']}
    />
  );
  return {edl, Comp};
};
