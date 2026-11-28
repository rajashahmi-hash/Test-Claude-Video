import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {EdlJson, makeEdl, SAFE} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Badge, Check, Chip, EndCard, GLASS, HookTitle, Stamp, YELLOW} from '../engine/ui';

const ACCENT = '#FFB020'; // workshop amber

/** Numbered step card that slides in from the left (top zone). */
const StepCard: React.FC<{from: number; to: number; n: number; title: string; speed?: number}> = ({from, to, n, title, speed}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const p = spring({frame: f - from, fps, config: {damping: 16, stiffness: 200}});
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  const numPop = spring({frame: f - from - 3, fps, config: {damping: 9, stiffness: 300}});
  return (
    <div
      style={{
        position: 'absolute',
        top: SAFE.top + 10,
        left: SAFE.left,
        width: SAFE.right - SAFE.left,
        display: 'flex',
        justifyContent: 'center',
        opacity: Math.min(p, out),
        transform: `translateX(${(1 - p) * -120}px)`,
      }}
    >
      <div style={{...GLASS, display: 'flex', alignItems: 'center', gap: 20, padding: '14px 28px 14px 14px', borderRadius: 26}}>
        <div
          style={{
            width: 92,
            height: 92,
            borderRadius: 20,
            background: ACCENT,
            color: '#1a1200',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${numPop})`,
          }}
        >
          <div style={{fontSize: 18, fontWeight: 800, letterSpacing: 2, lineHeight: 1}}>STEP</div>
          <div style={{fontSize: 54, fontWeight: 900, lineHeight: 1}}>{n}</div>
        </div>
        <div style={{display: 'flex', flexDirection: 'column'}}>
          <div style={{color: 'white', fontWeight: 900, fontSize: 44, lineHeight: 1.1, maxWidth: 600}}>{title}</div>
          {speed && speed > 1 && <div style={{color: 'rgba(255,255,255,0.6)', fontWeight: 700, fontSize: 24, marginTop: 4}}>SPEED x{speed}</div>}
        </div>
      </div>
    </div>
  );
};

export const makeVivaReel = (json: EdlJson) => {
  const edl = makeEdl(json);
  const {seg, word, end, total} = edl;
  const catchAt = seg('alive').start;

  const Overlays: React.FC = () => (
    <AbsoluteFill>
      <HookTitle
        to={end('hook')}
        lines={[
          {text: 'BATERI VIVA', at: 0, size: 100},
          {text: 'TUKAR SENDIRI', at: 7, size: 108, color: YELLOW},
        ]}
        banner={{text: 'SIAP 7 MINIT JE!', at: 16, color: '#E5383B'}}
      />
      <StepCard from={seg('s1').start} to={end('s1')} n={1} title="Buka terminal bateri lama" speed={seg('s1').speed} />
      <Badge from={seg('s1').start + 20} to={end('s1')} y={SAFE.top + 150}>
        <Chip style={{fontSize: 32, padding: '10px 22px'}}>
          <span style={{color: ACCENT}}>TIP:</span> buka (−) dulu, pasang (+) dulu
        </Chip>
      </Badge>
      <StepCard from={seg('s2').start} to={end('s2')} n={2} title="Buka bracket, keluarkan bateri lama" speed={seg('s2').speed} />
      <StepCard from={seg('s3').start} to={end('alpha')} n={3} title="Pasang bateri baru" />
      <Badge from={word('s3', 'merah').s - 2} to={end('s3')} y={SAFE.top + 150}>
        <Chip style={{fontSize: 38}}>
          <span style={{width: 34, height: 34, borderRadius: 17, background: '#E5383B', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900}}>+</span>
          MERAH (POSITIF) DULU
        </Chip>
      </Badge>
      <Badge from={seg('alpha').start + 2} to={end('alpha')} y={SAFE.top + 150} rot={-2}>
        <Chip style={{fontSize: 40}}>
          <Check size={38} color={ACCENT} /> BATERI BARU: ALPHA
        </Chip>
      </Badge>
      <StepCard from={seg('s4').start} to={end('s4')} n={4} title="Ketatkan terminal" speed={seg('s4').speed} />
      <Badge from={seg('walk').start + 2} to={end('crank')} y={SAFE.top + 20}>
        <Chip style={{fontSize: 44}}>MOMENT OF TRUTH...</Chip>
      </Badge>
      <Stamp
        from={catchAt}
        to={total}
        y={1120}
        text="HIDUP!"
        size={150}
        color="#2EE59D"
        sub={
          <Chip style={{fontSize: 40}}>
            <Check size={38} /> SIAP DALAM 7 MINIT
          </Chip>
        }
      />
      <EndCard at={total} accent={ACCENT} line="Nak tutorial DIY kereta lain?" />
    </AbsoluteFill>
  );

  const c: Cue[] = [];
  const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
  add(0, 'impact', 0.5);
  add(7, 'whoosh_b', 0.4);
  add(16, 'impact_soft', 0.4);
  for (const t of ['s1', 's2', 's3', 's4']) {
    add(seg(t).start - 3, 'whoosh_a', 0.4);
    add(seg(t).start + 3, 'k_click_002', 0.4);
  }
  add(seg('s1').start + 20, 'pop', 0.28);
  add(word('s3', 'merah').s - 2, 'ding', 0.3);
  add(seg('alpha').start + 2, 'sparkle', 0.35);
  add(seg('done').start, 'k_confirmation_002', 0.35);
  add(seg('walk').start - 3, 'whoosh_long', 0.35);
  add(catchAt - 44, 'riser', 0.24);
  add(catchAt, 'impact', 0.55);
  add(catchAt + 3, 'ding_hi', 0.3);
  add(total - 4, 'whoosh_long', 0.32);
  add(total + 8, 'pop', 0.3);

  const Comp: React.FC = () => (
    <ReelBase
      edl={edl}
      overlays={<Overlays />}
      cues={c}
      music="music/bgm_viva.mp3"
      accent={ACCENT}
      endShot={{clip: '20261119_172707', from: 225}}
      hideCaptions={['hook']}
      captionY={{s3: 1300, done: 1300}}
      // music carries the silent montage; drops away during the crank so the engine is heard
      musicByTag={{hook: 0.12, s3: 0.1, done: 0.1, open: 0.75, s1: 0.85, s2: 0.85, alpha: 0.7, s4: 0.85, walk: 0.6, crank: 0.04, alive: 0.4}}
      ambVolume={1}
      flashTags={['s1', 's2', 's3', 's4']}
      extraFlashes={[catchAt]}
    />
  );
  return {edl, Comp};
};
