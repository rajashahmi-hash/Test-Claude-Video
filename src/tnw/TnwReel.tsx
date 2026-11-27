import React from 'react';
import {AbsoluteFill} from 'remotion';
import {EdlJson, makeEdl} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {
  Badge,
  Check,
  Chip,
  CtaLink,
  EndCard,
  HookTitle,
  LiveWave,
  MicIcon,
  Plug,
  SpeedBadge,
  Stamp,
  TitleCard,
  YELLOW,
} from '../engine/ui';

export const makeTnwReel = (json: EdlJson) => {
  const edl = makeEdl(json);
  const has = edl.has;
  const ACCENT = '#FF6A3D';
  const {seg, word, end, total} = edl;

  const Overlays: React.FC = () => (
    <AbsoluteFill>
      <HookTitle
        to={end('hook2')}
        lines={[
          {text: 'MIC BAJET', at: 0, size: 100},
          {text: 'BUANG NOISE?', at: 7, size: 104, color: YELLOW},
        ]}
        banner={{text: 'DENGAR SENDIRI', at: seg('hook2').start, color: '#E5383B'}}
      />
      <TitleCard
        from={seg('title').start}
        to={end('title') + 8}
        brand="TNW"
        name={<>WIRELESS MIC</>}
        chips={['2 MIC', 'NOISE CANCEL', 'RM68']}
        accent={ACCENT}
      />
      {has('ramp0') && <SpeedBadge seg={seg('ramp0')} />}
      <Badge from={word('bag', 'bag').s} to={end('bag')} rot={-3}>
        <Chip style={{fontSize: 44}}>
          <Check /> FREE POUCH
        </Chip>
      </Badge>
      {has('case') && (
<Badge from={word('case', 'casing').s - 4} to={end('case')}>
        <Chip style={{fontSize: 44}}>CHARGING CASE</Chip>
      </Badge>)}
      <Badge from={word('twomic', 'dua').s - 2} to={end('twomic')}>
        <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
          <div style={{background: ACCENT, borderRadius: 22, padding: '6px 26px', color: 'white', fontWeight: 900, fontSize: 110, lineHeight: 1.1, boxShadow: '0 14px 34px rgba(0,0,0,.4)'}}>
            2×
          </div>
          <MicIcon size={110} />
        </div>
        <div style={{marginTop: 16}}>
          <Chip style={{fontSize: 36}}>Interview • Collab • Podcast</Chip>
        </div>
      </Badge>
      <Badge from={word('charge', 'charge').s - 4} to={end('charge')}>
        <Chip style={{fontSize: 42}}>
          <Plug color={ACCENT} /> Charge dalam casing
        </Chip>
      </Badge>
      {has('clip') && (
<Badge from={word('clip', 'klip').s - 2} to={end('clip')}>
        <Chip style={{fontSize: 42}}>
          <MicIcon size={40} color={ACCENT} /> Klip ke baju
        </Chip>
      </Badge>)}
      <LiveWave seg={seg('live')} from={seg('live').start} to={end('live')} accent={ACCENT} label="LIVE • GUNA TNW MIC" />
      <Badge from={seg('ask').start + 4} to={end('ask')}>
        <Chip style={{fontSize: 44, background: 'rgba(255,255,255,0.92)', color: '#111'}}>KOMEN: CLEAR ATAU TAK?</Chip>
      </Badge>
      <Stamp
        from={word('price', 'rm68').s - 1}
        to={end('price')}
        text="RM68"
        size={150}
        color={YELLOW}
        sub={<Chip style={{fontSize: 40}}>SAHAJA — 2 MIC + CASE</Chip>}
      />
      <CtaLink from={(has('cta') ? seg('cta').start : seg('cta2').start) + 6} to={seg('port').start} accent={ACCENT} />
      <Badge from={seg('port').start} to={end('port')}>
        <Chip style={{fontSize: 40, marginBottom: 16}}>
          iPhone → <span style={{color: ACCENT}}>Lightning</span>
        </Chip>
        <Chip style={{fontSize: 40}}>
          Android → <span style={{color: ACCENT}}>Type-C</span>
        </Chip>
      </Badge>
      <EndCard at={total} accent={ACCENT} line="Nak review gadget bajet lain?" />
    </AbsoluteFill>
  );

  const c: Cue[] = [];
  const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
  add(0, 'impact', 0.5);
  add(7, 'impact_soft', 0.35);
  add(seg('hook2').start, 'k_select_002', 0.35);
  add(seg('title').start - 4, 'whoosh_a', 0.45);
  add(seg('title').start + 14, 'pop', 0.3);
  add(seg('title').start + 20, 'pop', 0.3);
  add(seg('title').start + 26, 'chaching', 0.22);
  if (has('ramp0')) add(seg('ramp0').start - 3, 'whoosh_b', 0.45);
  add(word('bag', 'bag').s, 'sparkle', 0.32);
  if (has('case')) add(word('case', 'casing').s - 4, 'pop', 0.3);
  add(seg('twomic').start - 4, 'whoosh_a', 0.4);
  add(word('twomic', 'dua').s - 2, 'impact_soft', 0.35);
  add(word('charge', 'charge').s - 4, 'k_click_002', 0.4);
  if (has('clip')) add(word('clip', 'klip').s - 2, 'pop', 0.3);
  add(seg('live').start - 4, 'whoosh_long', 0.35);
  add(seg('live').start, 'k_maximize_006', 0.3);
  add(seg('ask').start + 4, 'pop', 0.3);
  add(word('price', 'rm68').s - 44, 'riser', 0.28);
  add(word('price', 'rm68').s - 1, 'impact', 0.5);
  add(word('price', 'rm68').s + 2, 'chaching', 0.3);
  add((has('cta') ? seg('cta').start : seg('cta2').start) + 6, 'k_click_002', 0.45);
  add(seg('port').start, 'pop', 0.3);
  add(seg('port').start + 10, 'pop', 0.28);
  add(total - 4, 'whoosh_long', 0.35);
  add(total + 8, 'pop', 0.3);

  const Comp: React.FC = () => (
    <ReelBase
      edl={edl}
      overlays={<Overlays />}
      cues={c}
      music="music/bgm_tnw.mp3"
      accent={ACCENT}
      endShot={{clip: '20261127_161004', from: 700}}
      hideCaptions={['hook', 'hook2']}
      // keep music very low while the mic itself is being judged
      musicByTag={{hook2: 0.06, live: 0.05, ask: 0.07, setup: 0.12, clip: 0.12}}
      flashTags={['title', 'ramp0', 'twomic', 'live']}
    />
  );

  return {edl, Comp};
};
