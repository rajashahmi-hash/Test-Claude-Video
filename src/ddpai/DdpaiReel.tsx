import React from 'react';
import {AbsoluteFill, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {EdlJson, makeEdl, SAFE} from '../engine/edl';
import {Cue, PANEL_Y, ReelBase} from '../engine/Reel';
import {Badge, Chip, CtaLink, EndCard, GLASS, HookTitle, Stamp, TitleCard, YELLOW} from '../engine/ui';

const ACCENT = '#4FC3FF'; // cool tech blue
const N = '20261126205902_0060';
const D = '20261128081333_0060';
const P = '20261128_093732';

const RecDot: React.FC = () => {
  const f = useCurrentFrame();
  return <span style={{width: 18, height: 18, borderRadius: 9, background: '#FF3B3B', opacity: Math.floor(f / 15) % 2 ? 0.3 : 1}} />;
};

/** Small REC label pinned inside the dashcam panel (top-left, inside safe area). */
const PanelTag: React.FC<{from: number; to: number; text: string; top?: number; left?: number}> = ({from, to, text, top = PANEL_Y + 22, left = SAFE.left + 20}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  return (
    <div style={{position: 'absolute', top, left}}>
      <Chip style={{fontSize: 30, padding: '8px 18px', gap: 10}}>
        <RecDot /> {text}
      </Chip>
    </div>
  );
};

/** Big section header above the panel (moon / sun). */
const SectionHead: React.FC<{from: number; to: number; title: string; sub: string; icon: 'moon' | 'sun'}> = ({from, to, title, sub, icon}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const p = spring({frame: f - from, fps, config: {damping: 14, stiffness: 200}});
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <div style={{position: 'absolute', top: SAFE.top + 60, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(p, out), transform: `translateY(${(1 - p) * -40}px)`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        <svg width={86} height={86} viewBox="0 0 24 24">
          {icon === 'moon' ? (
            <path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" fill="#CFE3FF" />
          ) : (
            <g>
              <circle cx="12" cy="12" r="5" fill={YELLOW} />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <rect key={a} x="11.2" y="1" width="1.6" height="4" rx="0.8" fill={YELLOW} transform={`rotate(${a} 12 12)`} />
              ))}
            </g>
          )}
        </svg>
        <div style={{color: 'white', fontWeight: 900, fontSize: 92, letterSpacing: -1, WebkitTextStroke: '4px rgba(0,0,0,0.85)', paintOrder: 'stroke fill'}}>{title}</div>
      </div>
      <div style={{color: 'rgba(255,255,255,0.85)', fontWeight: 700, fontSize: 36, marginTop: 4}}>{sub}</div>
    </div>
  );
};

/** Night vs day split screen for the verdict line. */
const Split: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const local = f - from;
  const p = spring({frame: local, fps, config: {damping: 16, stiffness: 200}});
  const panel = (clip: string, trim: number, y: number, label: string, dir: number) => (
    <div style={{position: 'absolute', top: y, left: 60, width: 960, height: 540, borderRadius: 26, overflow: 'hidden', transform: `translateX(${(1 - p) * 1100 * dir}px)`, boxShadow: '0 18px 50px rgba(0,0,0,0.6)', border: '2px solid rgba(255,255,255,0.18)'}}>
      <OffthreadVideo src={staticFile(`footage/${clip}.mp4`)} trimBefore={trim} muted style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.07) saturate(1.12) brightness(1.03)'}} />
      <div style={{position: 'absolute', top: 18, left: 18}}>
        <Chip style={{fontSize: 32, padding: '8px 18px'}}>{label}</Chip>
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #18202c 0%, #07090c 100%)'}}>
      {panel(N, Math.round(31 * 30), 390, 'MALAM', -1)}
      {panel(D, Math.round(52 * 30), 955, 'SIANG', 1)}
    </AbsoluteFill>
  );
};

export const makeDdpaiReel = (json: EdlJson) => {
  const edl = makeEdl(json);
  const {seg, word, end, total} = edl;

  const Overlays: React.FC = () => (
    <AbsoluteFill>
      <Split from={seg('verdict').start} to={end('verdict')} />
      <HookTitle
        to={end('hook')}
        y={SAFE.top + 10}
        lines={[
          {text: 'DASHCAM BAJET', at: 0, size: 92},
          {text: 'MALAM TERANG?', at: 7, size: 104, color: YELLOW},
        ]}
      />
      <PanelTag from={0} to={end('hook')} text="RAKAMAN SEBENAR • MALAM" />
      <TitleCard
        from={seg('dual').start}
        to={end('dual') + 6}
        brand="DDPAI"
        name={<>DASH CAM N1 DUAL</>}
        chips={['DEPAN + BELAKANG', '1296P', '135°']}
        accent={ACCENT}
      />
      <Badge from={seg('sample').start + 6} to={end('sample')} y={SAFE.top + 20}>
        <Chip style={{fontSize: 44}}>
          <RecDot /> SAMPLE VIDEO
        </Chip>
      </Badge>
      <SectionHead from={seg('night').start} to={end('night')} title="MALAM" sub="8:59 PM • jalan taman" icon="moon" />
      <PanelTag from={seg('night').start} to={end('night')} text="REC • x2" />
      <SectionHead from={seg('day').start} to={end('day')} title="SIANG" sub="8:13 AM • jalan bandar" icon="sun" />
      <PanelTag from={seg('day').start} to={end('day')} text="REC • x2" />
      <Stamp
        from={word('cta', 'recommend').s - 1}
        to={end('cta')}
        text="RECOMMENDED!"
        size={96}
        color={ACCENT}
        sub={<Chip style={{fontSize: 40}}>Harga berpatutan</Chip>}
      />
      <CtaLink from={end('cta') - 6} to={total + 1} accent={ACCENT} text="LINK DEKAT BAWAH" />
      <EndCard at={total} accent={ACCENT} line="Nak review gadget kereta lain?" />
    </AbsoluteFill>
  );

  const c: Cue[] = [];
  const add = (at: number, file: string, vol: number) => c.push({at: Math.round(at), file, vol});
  add(0, 'impact', 0.5);
  add(2, 'k_select_002', 0.35);
  add(7, 'whoosh_b', 0.4);
  add(seg('dual').start - 4, 'whoosh_a', 0.42);
  add(seg('dual').start + 14, 'pop', 0.3);
  add(seg('dual').start + 20, 'pop', 0.3);
  add(seg('dual').start + 26, 'pop', 0.3);
  add(seg('sample').start + 6, 'k_click_002', 0.4);
  add(seg('night').start - 4, 'whoosh_long', 0.4);
  add(seg('night').start + 2, 'impact_soft', 0.32);
  add(seg('day').start - 4, 'whoosh_long', 0.4);
  add(seg('day').start + 2, 'sparkle', 0.32);
  add(seg('verdict').start - 3, 'whoosh_a', 0.42);
  add(seg('verdict').start + 6, 'ding', 0.3);
  add(word('cta', 'recommend').s - 44, 'riser', 0.25);
  add(word('cta', 'recommend').s - 1, 'impact', 0.5);
  add(end('cta') - 6, 'k_click_002', 0.42);
  add(total - 2, 'whoosh_long', 0.32);
  add(total + 8, 'pop', 0.3);

  const Comp: React.FC = () => (
    <ReelBase
      edl={edl}
      overlays={<Overlays />}
      cues={c}
      music="music/bgm_ddpai.mp3"
      accent={ACCENT}
      endShot={{clip: P, from: 20}}
      landscape={[N, D]}
      captionY={{hook: 1300, dual: 1370, sample: 1370, verdict: 268, cta: 1370}}
      musicByTag={{hook: 0.12, dual: 0.12, sample: 0.12, verdict: 0.12, cta: 0.12, night: 0.85, day: 0.85}}
      flashTags={['dual', 'night', 'day', 'verdict']}
    />
  );
  return {edl, Comp};
};
