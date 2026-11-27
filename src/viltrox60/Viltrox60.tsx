import React from 'react';
import {AbsoluteFill} from 'remotion';
import json from './edl.json';
import {makeEdl, SAFE} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Badge, Check, Checklist, Chip, CtaLink, EndCard, HookTitle, SpeedBadge, Stamp, TitleCard, Warn, YELLOW} from '../engine/ui';

export const edl = makeEdl(json);
const {seg, word, end, total} = edl;
const ACCENT = YELLOW;

const Overlays: React.FC = () => (
  <AbsoluteFill>
    <HookTitle
      to={end('hook')}
      lines={[
        {text: 'LENS BAWAH', at: 0, size: 92},
        {text: 'RM2000', at: 7, size: 170, color: YELLOW},
      ]}
      banner={{text: 'BERBALOI KE TAK?', at: 16, color: '#E5383B'}}
    />
    <TitleCard
      from={seg('title').start}
      to={end('title') + 8}
      brand="VILTROX"
      name={
        <>
          50mm F1.4 <span style={{color: ACCENT}}>PRO</span>
        </>
      }
      chips={['AUTOFOCUS', 'SONY E', '< RM2000']}
      accent={ACCENT}
    />
    <SpeedBadge seg={seg('ramp0')} />
    <Badge from={seg('gift').start + 4} to={end('gift') + 6} rot={-3}>
      <Chip style={{fontSize: 44, padding: '16px 30px'}}>
        <span style={{color: ACCENT}}>FREE</span> KENKO FILTER
      </Chip>
    </Badge>
    <SpeedBadge seg={seg('ramp2')} />
    <Badge from={seg('shutter').start + 2} to={end('afgood')}>
      <Chip style={{fontSize: 36}}>
        <span style={{width: 20, height: 20, borderRadius: 10, background: '#FF3B3B'}} />
        AUTOFOCUS TEST
      </Chip>
    </Badge>
    <Badge from={seg('afgood').start + 30} to={end('afgood')} y={SAFE.top + 130}>
      <Chip style={{fontSize: 46}}>
        <Check /> AF LAJU
      </Chip>
    </Badge>
    <Checklist
      from={seg('v_sharp').start}
      to={end('v_ok2')}
      title="VERDICT"
      accent={ACCENT}
      width={600}
      rows={[
        {at: seg('v_sharp').start + 4, txt: 'Autofocus laju', icon: <Check />},
        {at: word('v_sharp', 'sharp').s, txt: 'Gambar sharp', icon: <Check />},
        {at: seg('v_bokeh').start + 2, txt: 'Bokeh cantik', icon: <Check />},
        {at: word('v_heavy', 'berat').s, txt: 'Agak berat sikit', icon: <Warn />},
      ]}
    />
    <Stamp
      from={word('worth', 'berbaloi').s - 1}
      to={end('worth')}
      text="BERBALOI!"
      size={130}
      color={ACCENT}
      sub={
        <Chip>
          <Check size={40} /> BUILD PREMIUM
        </Chip>
      }
    />
    <CtaLink from={word('cta', 'link').s - 6} to={total} accent={ACCENT} text="LINK DEKAT BAWAH" />
    <EndCard at={total} accent={ACCENT} line="Nak review lens lain?" />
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
add(seg('ramp0').start - 3, 'whoosh_b', 0.45);
add(seg('gift').start + 2, 'sparkle', 0.4);
add(seg('gift').start + 4, 'k_maximize_006', 0.35);
add(seg('ramp2').start - 3, 'whoosh_b', 0.42);
add(seg('reveal').start - 12, 'swoosh_down', 0.35);
add(seg('reveal').start, 'impact_soft', 0.4);
add(seg('reveal').start + 2, 'sparkle', 0.32);
add(word('heavy', 'berat').s, 'warn', 0.3);
add(seg('shutter').start - 4, 'whoosh_a', 0.4);
add(seg('shutter').start + 2, 'k_click_002', 0.45);
const three = word('shutter', '3');
add(three.e + 1, 'shutter', 0.7);
add(three.e + 8, 'shutter', 0.55);
add(seg('afgood').start + 30, 'k_confirmation_002', 0.4);
add(seg('v_sharp').start - 4, 'whoosh_long', 0.38);
add(seg('v_sharp').start + 4, 'ding', 0.3);
add(word('v_sharp', 'sharp').s, 'ding', 0.3);
add(seg('v_bokeh').start + 2, 'ding_hi', 0.3);
add(word('v_heavy', 'berat').s, 'warn', 0.32);
const w = word('worth', 'berbaloi');
add(w.s - 44, 'riser', 0.3);
add(w.s - 1, 'impact', 0.5);
add(word('cta', 'link').s - 6, 'k_click_002', 0.45);
add(word('cta', 'link').s - 4, 'pop', 0.3);
add(total - 4, 'whoosh_long', 0.35);
add(total + 8, 'pop', 0.3);

export const Viltrox60: React.FC = () => (
  <ReelBase
    edl={edl}
    overlays={<Overlays />}
    cues={c}
    music="music/bgm.mp3"
    accent={ACCENT}
    endShot={{clip: '20261127_150417', from: 126}}
    hideCaptions={['hook']}
    captionY={{reveal: 330, heavy: 330}}
    flashTags={['title', 'ramp0', 'reveal', 'shutter', 'v_sharp', 'worth']}
    extraFlashes={[three.e + 2, three.e + 9]}
  />
);
