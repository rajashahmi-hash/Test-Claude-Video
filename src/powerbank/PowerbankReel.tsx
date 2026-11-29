import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import json from './edl.json';
import {makeEdl, END_CARD} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Badge, Check, Checklist, Chip, CtaLink, EndCard, HookTitle, Stamp, TitleCard, Warn, YELLOW} from '../engine/ui';
import {Cover, COVERS} from '../covers/Covers';

export const COVER_FRAMES = 9; // 0.3 s cover as the first frames (pick it as the Shopee cover)
const ACCENT = '#3BD671';
export const edl = makeEdl(json);
const {seg, word, end, total} = edl;

const Overlays: React.FC = () => (
  <AbsoluteFill>
    <HookTitle
      to={end('hook2')}
      lines={[
        {text: 'POWER BANK', at: 0, size: 104},
        {text: 'CAS LAPTOP?!', at: 7, size: 112, color: YELLOW},
      ]}
      banner={{text: 'DAH PAKAI 2 TAHUN', at: word('hook2', '2').s - 2, color: '#E5383B'}}
    />
    <TitleCard
      from={seg('title').start}
      to={end('title') + 6}
      brand="UGREEN"
      name={<>POWER BANK</>}
      chips={['200W', '25000mAh', 'SKRIN']}
      accent={ACCENT}
    />
    <Badge from={seg('screen').start + 4} to={end('screen')}>
      <Chip style={{fontSize: 42}}>
        SKRIN TUNJUK <span style={{color: ACCENT}}>%</span> BATERI
      </Chip>
    </Badge>
    <Badge from={word('ports', '1').s - 2} to={end('ports')}>
      <Chip style={{fontSize: 42}}>
        <span style={{color: ACCENT}}>2×</span> TYPE-C + <span style={{color: ACCENT}}>1×</span> USB-A
      </Chip>
    </Badge>
    <Checklist
      from={seg('demo').start}
      to={end('demo4')}
      title="TEST: CAS REALME PAD"
      accent={ACCENT}
      width={640}
      rows={[
        {at: word('demo2', '68w').s, txt: 'Output: 6.8W', icon: <Check />},
        {at: word('demo3', '7').s, txt: 'Full charge: 7j 50m', icon: <Check />},
        {at: word('demo4', 'cable').s, txt: 'Ikut kabel & device', icon: <Warn />},
      ]}
    />
    <Stamp
      from={word('cap', '25000mah').s - 1}
      to={end('cap')}
      text="25000mAh"
      size={120}
      color={YELLOW}
      sub={<Chip style={{fontSize: 38}}>iPad • Handphone • Laptop</Chip>}
    />
    <Badge from={word('con', 'berat').s - 2} to={word('con', 'berbaloi').s - 2}>
      <Chip style={{fontSize: 44}}>
        <Warn size={42} /> BERAT SIKIT
      </Chip>
    </Badge>
    <Badge from={word('con', 'berbaloi').s - 2} to={end('con')}>
      <Chip style={{fontSize: 44}}>
        <Check size={42} /> BERBALOI UNTUK TRAVEL
      </Chip>
    </Badge>
    <CtaLink from={seg('cta').start + 4} to={total} accent={ACCENT} text="LINK DEKAT BAWAH" />
    <EndCard at={total} accent={ACCENT} line="Nak review gadget lain?" />
  </AbsoluteFill>
);

const c: Cue[] = [];
const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
add(0, 'impact', 0.5);
add(7, 'whoosh_b', 0.4);
add(word('hook2', '2').s - 2, 'impact_soft', 0.38);
add(seg('title').start - 4, 'whoosh_a', 0.42);
add(seg('title').start + 14, 'pop', 0.3);
add(seg('title').start + 20, 'pop', 0.3);
add(seg('title').start + 26, 'pop', 0.3);
add(seg('screen').start + 4, 'k_select_002', 0.35);
add(word('ports', '1').s - 2, 'k_click_002', 0.4);
add(seg('demo').start - 4, 'whoosh_long', 0.38);
add(word('demo2', '68w').s, 'ding', 0.3);
add(word('demo3', '7').s, 'ding', 0.3);
add(word('demo4', 'cable').s, 'warn', 0.28);
add(word('cap', '25000mah').s - 44, 'riser', 0.25);
add(word('cap', '25000mah').s - 1, 'impact', 0.5);
add(word('con', 'berat').s - 2, 'warn', 0.3);
add(word('con', 'berbaloi').s - 2, 'k_confirmation_002', 0.35);
add(seg('cta').start + 4, 'k_click_002', 0.45);
add(total - 4, 'whoosh_long', 0.32);
add(total + 8, 'pop', 0.3);

const Body: React.FC = () => (
  <ReelBase
    edl={edl}
    overlays={<Overlays />}
    cues={c}
    music="music/bgm_viva.mp3"
    accent={ACCENT}
    endShot={{clip: '20261129_223914', from: 200}}
    hideCaptions={['hook']}
    musicByTag={Object.fromEntries(edl.segs.map((s) => [s.tag, 0.12]))}
    flashTags={['title', 'demo', 'cap']}
  />
);

export const PowerbankReel: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={COVER_FRAMES}>
      <Cover {...COVERS.powerbank} />
    </Sequence>
    <Sequence from={COVER_FRAMES}>
      <Body />
    </Sequence>
  </AbsoluteFill>
);
export const POWERBANK_FRAMES = COVER_FRAMES + total + END_CARD;
