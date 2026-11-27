import React from 'react';
import {AbsoluteFill} from 'remotion';
import {EdlJson, makeEdl} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {
  Badge,
  Check,
  Checklist,
  Chip,
  CtaLink,
  EndCard,
  Headphones,
  HookTitle,
  Minus,
  SpeedBadge,
  Stamp,
  TitleCard,
  YELLOW,
} from '../engine/ui';

export const makeUgreenReel = (json: EdlJson) => {
  const edl = makeEdl(json);
  const has = edl.has;
  const ACCENT = '#3BD671';
  const {seg, word, end, total} = edl;

  const Overlays: React.FC = () => (
    <AbsoluteFill>
      <HookTitle
        to={end('hook')}
        lines={[
          {text: 'EARBUD', at: 0, size: 100},
          {text: 'RM30', at: 7, size: 190, color: YELLOW},
        ]}
        banner={{text: 'BERBALOI KE TAK?', at: 16, color: '#E5383B'}}
      />
      <TitleCard
        from={seg('title').start}
        to={end('title') + 8}
        brand="UGREEN"
        name={<>EARBUDS</>}
        chips={['WIRELESS', 'BLUETOOTH', 'RM30']}
        accent={ACCENT}
      />
      {has('ramp0') && <SpeedBadge seg={seg('ramp0')} />}
      <Badge from={seg('unbox').start} to={end('unbox')}>
        <Chip>UNBOXING</Chip>
      </Badge>
      {has('ramp') && <SpeedBadge seg={seg('ramp')} />}
      <Badge from={word('small', 'kecil').s} to={end('small')} rot={-3}>
        <Chip style={{fontSize: 46}}>
          <Check /> COMPACT
        </Chip>
      </Badge>
      <Checklist
        from={seg('test').start}
        to={end('t_clear')}
        title="SOUND TEST"
        icon={<Headphones size={34} color={ACCENT} />}
        accent={ACCENT}
        rows={[
          {at: word('t_delay', 'delay').s, txt: 'Tak ada delay', icon: <Check />},
          {at: word('t_clear', 'clear').s, txt: 'Bunyi clear', icon: <Check />},
          {at: word('t_clear', 'ikut').s, txt: 'Sync dengan video', icon: <Check />},
        ]}
      />
      <Checklist
        from={seg('pro').start}
        to={seg('verdict').start + 4}
        title="PROS & CONS"
        accent={ACCENT}
        rows={[
          {at: word('pro', 'poket').s, txt: 'Kecil, muat poket', icon: <Check />},
          {at: word('pro', 'mudah').s, txt: 'Senang bawa', icon: <Check />},
          {at: word('con1', 'premium').s, txt: 'Kurang clear vs premium', icon: <Minus />},
          {at: word('con2', 'bass').s, txt: 'Bass kurang padu', icon: <Minus />},
        ]}
      />
      <Stamp
        from={word('verdict', 'bajet').s - 1}
        to={end('verdict')}
        text="BAJET-FRIENDLY"
        size={92}
        color={ACCENT}
        sub={<Chip style={{fontSize: 40}}>RM30 je — jangan expect lebih</Chip>}
      />
      <CtaLink from={word('cta', 'tekan').s - 6} to={total} accent={ACCENT} />
      <EndCard at={total} accent={ACCENT} line="Nak review gadget bajet lain?" />
    </AbsoluteFill>
  );

  const c: Cue[] = [];
  const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
  add(0, 'impact', 0.5);
  add(7, 'chaching', 0.3);
  add(16, 'impact_soft', 0.38);
  add(seg('title').start - 4, 'whoosh_a', 0.45);
  add(seg('title').start + 14, 'pop', 0.3);
  add(seg('title').start + 20, 'pop', 0.3);
  add(seg('title').start + 26, 'chaching', 0.22);
  if (has('ramp0')) add(seg('ramp0').start - 3, 'whoosh_b', 0.45);
  add(seg('unbox').start, 'k_select_002', 0.4);
  if (has('ramp')) add(seg('ramp').start - 3, 'whoosh_a', 0.42);
  add(seg('small').start - 8, 'swoosh_down', 0.3);
  add(word('small', 'kecil').s, 'sparkle', 0.35);
  add(seg('test').start - 4, 'whoosh_long', 0.38);
  add(seg('test').start + 2, 'k_click_002', 0.4);
  add(word('t_delay', 'delay').s, 'ding', 0.3);
  add(word('t_clear', 'clear').s, 'ding', 0.3);
  add(word('t_clear', 'ikut').s, 'ding_hi', 0.3);
  add(seg('pro').start - 4, 'whoosh_a', 0.4);
  add(word('pro', 'poket').s, 'ding', 0.3);
  add(word('pro', 'mudah').s, 'ding_hi', 0.28);
  add(word('con1', 'premium').s, 'warn', 0.3);
  add(word('con2', 'bass').s, 'warn', 0.3);
  add(word('verdict', 'bajet').s - 44, 'riser', 0.28);
  add(word('verdict', 'bajet').s - 1, 'impact', 0.5);
  add(word('cta', 'tekan').s - 6, 'k_click_002', 0.45);
  add(word('cta', 'tekan').s - 4, 'pop', 0.3);
  add(total - 4, 'whoosh_long', 0.35);
  add(total + 8, 'pop', 0.3);

  const Comp: React.FC = () => (
    <ReelBase
      edl={edl}
      overlays={<Overlays />}
      cues={c}
      music="music/bgm_ugreen.mp3"
      accent={ACCENT}
      endShot={{clip: '20261127_155927', from: 300}}
      hideCaptions={['hook']}
      flashTags={['title', 'ramp0', 'test', 'pro']}
    />
  );

  return {edl, Comp};
};
