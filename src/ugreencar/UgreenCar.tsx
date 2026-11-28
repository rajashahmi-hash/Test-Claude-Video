import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '../fonts';
import {SAFE} from '../engine/edl';
import {Check, Chip, GLASS, YELLOW} from '../engine/ui';

/**
 * Pure motion-graphics product video (no camera footage).
 * Every claim on screen comes from the Shopee listing screenshot.
 */
const BLUE = '#3FA9FF';
const W = SAFE.right - SAFE.left;
export const UGREEN_CAR_FRAMES = 740;

const S = {hook: 0, title: 75, ports: 165, fast: 270, safe: 375, cable: 465, proof: 555, cta: 645};

const ease = (f: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(f, [a, b], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

const T: React.FC<{size: number; color?: string; children: React.ReactNode; style?: React.CSSProperties}> = ({size, color = 'white', children, style}) => (
  <div
    style={{
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1.02,
      letterSpacing: -1,
      color,
      WebkitTextStroke: '3px rgba(0,0,0,0.6)',
      paintOrder: 'stroke fill',
      textShadow: '0 10px 30px rgba(0,0,0,0.5)',
      textAlign: 'center',
      ...style,
    }}
  >
    {children}
  </div>
);

/** Night-road background: dark gradient + streaking light lines. */
const Background: React.FC = () => {
  const f = useCurrentFrame();
  const streaks = Array.from({length: 14}, (_, i) => {
    const speed = 18 + (i * 7) % 23;
    const x = (i * 137) % 1080;
    const y = ((f * speed + i * 400) % 2600) - 400;
    const len = 160 + (i * 53) % 220;
    const col = i % 3 === 0 ? '#FFB84D' : BLUE;
    return <div key={i} style={{position: 'absolute', left: x, top: y, width: 4, height: len, borderRadius: 2, background: `linear-gradient(180deg, transparent, ${col})`, opacity: 0.35}} />;
  });
  const hue = interpolate(f, [0, UGREEN_CAR_FRAMES], [0, 40]);
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse 120% 80% at 50% 45%, hsl(${212 + hue},60%,16%) 0%, #05070b 70%)`}}>
      <AbsoluteFill style={{transform: 'skewX(-12deg)'}}>{streaks}</AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 40% at 50% 60%, rgba(63,169,255,0.18), transparent 70%)'}} />
    </AbsoluteFill>
  );
};

/** The product cut-out with float, light sweep and glow. */
const Product: React.FC<{x: number; y: number; h: number; rot?: number; opacity?: number}> = ({x, y, h, rot = 0, opacity = 1}) => {
  const f = useCurrentFrame();
  const bob = Math.sin(f / 18) * 10;
  const sweep = ((f * 9) % 1600) - 400;
  const w = h * (513 / 600);
  return (
    <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2 + bob, width: w, height: h, transform: `rotate(${rot}deg)`, opacity}}>
      <div style={{position: 'absolute', inset: '15% 10% -5% 10%', background: 'radial-gradient(ellipse, rgba(63,169,255,0.45), transparent 65%)', filter: 'blur(30px)'}} />
      <Img src={staticFile('images/ugreen_car_charger.png')} style={{width: '100%', height: '100%', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.6)) contrast(1.05)'}} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          WebkitMaskImage: `url(${staticFile('images/ugreen_car_charger.png')})`,
          WebkitMaskSize: '100% 100%',
          background: `linear-gradient(115deg, transparent ${sweep / 16}%, rgba(255,255,255,0.35) ${sweep / 16 + 6}%, transparent ${sweep / 16 + 12}%)`,
        }}
      />
    </div>
  );
};

// ---------------- scenes (frames are local to each Sequence) ----------------
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const l1 = spring({frame: f, fps, config: {damping: 12, stiffness: 240}});
  const big = spring({frame: f - 8, fps, config: {damping: 8, stiffness: 260, mass: 0.8}});
  const ban = spring({frame: f - 22, fps, config: {damping: 12, stiffness: 200}});
  const fly = spring({frame: f - 4, fps, config: {damping: 14, stiffness: 120}});
  return (
    <AbsoluteFill>
      <Product x={540} y={interpolate(fly, [0, 1], [2300, 1100])} h={620} rot={interpolate(fly, [0, 1], [-40, -8])} />
      <div style={{position: 'absolute', top: SAFE.top + 10, left: SAFE.left, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <T size={88} style={{transform: `translateY(${(1 - l1) * -40}px)`, opacity: l1}}>CHARGER KERETA</T>
        <T
          size={205}
          style={{
            transform: `scale(${interpolate(big, [0, 1], [2.4, 1])})`,
            opacity: big > 0.01 ? 1 : 0,
            background: `linear-gradient(180deg, #FFFFFF 10%, ${BLUE} 90%)`,
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            WebkitTextStroke: '0px',
          }}
        >
          130W?!
        </T>
        <div style={{marginTop: 6, transform: `rotate(-3deg) scaleX(${ban})`, background: '#E5383B', color: 'white', fontWeight: 900, fontSize: 60, padding: '6px 28px', borderRadius: 14}}>
          CAS LAJU GILA!
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Title: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f, fps, config: {damping: 15, stiffness: 180}});
  const chips = ['METAL GREY', 'PD3.0', 'QC4.0'];
  return (
    <AbsoluteFill>
      <Product x={540} y={1080} h={720} rot={-8} />
      <div style={{position: 'absolute', top: SAFE.top + 10, left: SAFE.left, width: W, display: 'flex', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * -50}px)`}}>
        <div style={{...GLASS, borderRadius: 34, padding: '24px 40px 28px', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{color: BLUE, fontWeight: 600, fontSize: 30, letterSpacing: 14}}>{'UGREEN'.slice(0, Math.floor(f / 1.5))}</div>
          <div style={{color: 'white', fontWeight: 900, fontSize: 62, lineHeight: 1.05, whiteSpace: 'nowrap'}}>130W CAR CHARGER</div>
          <div style={{height: 3, width: ease(f, 6, 22, 0, 520), background: `linear-gradient(90deg, transparent, ${BLUE}, transparent)`, margin: '14px 0 18px'}} />
          <div style={{display: 'flex', gap: 14}}>
            {chips.map((c, i) => {
              const cp = spring({frame: f - 14 - i * 6, fps, config: {damping: 13, stiffness: 220}});
              return (
                <div key={c} style={{transform: `scale(${cp})`, background: i === 0 ? 'rgba(255,255,255,0.14)' : BLUE, color: i === 0 ? 'white' : '#03121f', fontWeight: 800, fontSize: 30, padding: '10px 22px', borderRadius: 999}}>
                  {c}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const PortIcon: React.FC<{kind: 'c' | 'a'}> = ({kind}) =>
  kind === 'c' ? (
    <div style={{width: 64, height: 22, borderRadius: 11, border: '5px solid white'}} />
  ) : (
    <div style={{width: 72, height: 26, borderRadius: 4, border: '5px solid white', position: 'relative'}}>
      <div style={{position: 'absolute', left: 8, right: 8, top: 4, height: 6, background: BLUE, borderRadius: 2}} />
    </div>
  );

const Ports: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const zoom = ease(f, 0, 25, 0, 1);
  const ports = [
    {k: 'c' as const, name: 'USB-C1', sub: 'Type-C'},
    {k: 'a' as const, name: 'USB-A', sub: 'Type-A'},
    {k: 'c' as const, name: 'USB-C2', sub: '100W'},
  ];
  return (
    <AbsoluteFill>
      <Product x={interpolate(zoom, [0, 1], [540, 470])} y={interpolate(zoom, [0, 1], [1080, 1000])} h={interpolate(zoom, [0, 1], [720, 860])} rot={-8} />
      <div style={{position: 'absolute', top: SAFE.top + 20, left: SAFE.left, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <T size={110} style={{opacity: ease(f, 0, 8)}}>
          <span style={{color: YELLOW}}>3 PORT</span>
        </T>
        <T size={64} style={{opacity: ease(f, 6, 14)}}>CAS SERENTAK</T>
      </div>
      <div style={{position: 'absolute', top: 1290, left: SAFE.left, width: W, display: 'flex', justifyContent: 'center', gap: 18}}>
        {ports.map((p, i) => {
          const pp = spring({frame: f - 22 - i * 10, fps, config: {damping: 12, stiffness: 240}});
          return (
            <div key={p.name} style={{...GLASS, width: 250, borderRadius: 24, padding: '20px 0 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, transform: `scale(${pp})`, border: i === 2 ? `2px solid ${YELLOW}` : GLASS.border}}>
              <PortIcon kind={p.k} />
              <div style={{color: 'white', fontWeight: 900, fontSize: 38}}>{p.name}</div>
              <div style={{color: i === 2 ? YELLOW : 'rgba(255,255,255,0.7)', fontWeight: 800, fontSize: 28}}>{p.sub}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Battery: React.FC<{pct: number}> = ({pct}) => (
  <div style={{position: 'relative', width: 300, height: 520, borderRadius: 46, border: '10px solid rgba(255,255,255,0.9)', padding: 14}}>
    <div style={{position: 'absolute', top: -34, left: 100, width: 80, height: 26, borderRadius: '10px 10px 0 0', background: 'rgba(255,255,255,0.9)'}} />
    <div style={{position: 'absolute', left: 14, right: 14, bottom: 14, height: `calc(${pct}% - 28px * ${pct / 100})`, borderRadius: 28, background: `linear-gradient(0deg, #2EE59D, ${BLUE})`, boxShadow: `0 0 40px ${BLUE}`}} />
    <svg width={140} height={200} viewBox="0 0 24 24" style={{position: 'absolute', left: 70, top: 150}}>
      <path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="white" />
    </svg>
    <div style={{position: 'absolute', bottom: -96, width: '100%', textAlign: 'center', color: 'white', fontWeight: 900, fontSize: 64}}>{Math.round(pct)}%</div>
  </div>
);

const Fast: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tags = ['PD3.0', 'QC4.0', 'SAMSUNG SFC 2.0', 'PPS 45W'];
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: SAFE.top + 20, left: SAFE.left, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <T size={104} color={YELLOW} style={{opacity: ease(f, 0, 8)}}>
          FAST CHARGING
        </T>
      </div>
      <div style={{position: 'absolute', top: 520, left: 140}}>
        <Battery pct={ease(f, 8, 85, 8, 100)} />
      </div>
      <div style={{position: 'absolute', top: 560, left: 520, display: 'flex', flexDirection: 'column', gap: 22}}>
        {tags.map((t, i) => {
          const p = spring({frame: f - 12 - i * 12, fps, config: {damping: 13, stiffness: 220}});
          return (
            <div key={t} style={{transform: `translateX(${(1 - p) * 200}px)`, opacity: p}}>
              <Chip style={{fontSize: 40, padding: '14px 24px'}}>
                <Check size={38} color={BLUE} /> {t}
              </Chip>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Safe: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = spring({frame: f - 6, fps, config: {damping: 13, stiffness: 200}});
  const b = spring({frame: f - 26, fps, config: {damping: 13, stiffness: 200}});
  return (
    <AbsoluteFill>
      <Product x={540} y={1160} h={560} rot={-8} opacity={0.9} />
      <div style={{position: 'absolute', top: SAFE.top + 20, left: SAFE.left, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
        <T size={96} style={{opacity: ease(f, 0, 8)}}>
          SEJUK & <span style={{color: '#2EE59D'}}>SELAMAT</span>
        </T>
        <div style={{display: 'flex', gap: 18}}>
          <div style={{transform: `scale(${a})`}}>
            <Chip style={{fontSize: 38, padding: '16px 26px'}}>
              <svg width={44} height={44} viewBox="0 0 24 24" style={{transform: `rotate(${f * 12}deg)`}}>
                {[0, 120, 240].map((r) => (
                  <path key={r} d="M12 12c0-5 4-7 6-5s-1 5-6 5z" fill={BLUE} transform={`rotate(${r} 12 12)`} />
                ))}
                <circle cx="12" cy="12" r="2" fill="white" />
              </svg>
              COOLING AIR VENT
            </Chip>
          </div>
        </div>
        <div style={{transform: `scale(${b})`}}>
          <Chip style={{fontSize: 38, padding: '16px 26px'}}>
            <svg width={44} height={44} viewBox="0 0 24 24">
              <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="#2EE59D" />
              <path d="M8 12l3 3 5-6" stroke="#06210f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </svg>
            MULTI PROTECTION
          </Chip>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Cable: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const draw = ease(f, 6, 50);
  const stamp = spring({frame: f - 4, fps, config: {damping: 9, stiffness: 300, mass: 0.7}});
  const L = 1800;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: SAFE.top + 20, left: SAFE.left, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div style={{transform: `scale(${interpolate(stamp, [0, 1], [2.4, 1])}) rotate(-4deg)`, background: YELLOW, color: '#111', fontWeight: 900, fontSize: 92, padding: '6px 36px', borderRadius: 20, boxShadow: '0 16px 40px rgba(0,0,0,0.5)'}}>
          FREE!
        </div>
        <T size={76} style={{marginTop: 24}}>
          KABEL <span style={{color: BLUE}}>100W</span>
        </T>
        <T size={44} style={{marginTop: 8, opacity: ease(f, 14, 24)}}>
          USB-C ke USB-C (1m)
        </T>
      </div>
      <svg width={1080} height={900} viewBox="0 0 1080 900" style={{position: 'absolute', top: 640, left: 0}}>
        <path
          d="M150 650 C 150 300, 500 250, 540 420 S 900 640, 930 260"
          stroke="#1b1f24"
          strokeWidth={46}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={L}
          strokeDashoffset={L * (1 - draw)}
        />
        <path d="M150 650 C 150 300, 500 250, 540 420 S 900 640, 930 260" stroke="rgba(255,255,255,0.12)" strokeWidth={10} fill="none" strokeDasharray={L} strokeDashoffset={L * (1 - draw)} />
        {draw > 0.02 && <rect x={115} y={650} width={70} height={130} rx={16} fill="#2a3038" stroke={BLUE} strokeWidth={4} />}
        {draw > 0.98 && <rect x={895} y={130} width={70} height={130} rx={16} fill="#2a3038" stroke={BLUE} strokeWidth={4} />}
        {draw > 0.02 && <rect x={132} y={770} width={36} height={40} rx={6} fill="#cfd6de" />}
        {draw > 0.98 && <rect x={912} y={90} width={36} height={40} rx={6} fill="#cfd6de" />}
      </svg>
    </AbsoluteFill>
  );
};

const Proof: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = Math.round(ease(f, 4, 40, 0, 10000));
  const variants = ['130W', '75W', '63W'];
  return (
    <AbsoluteFill>
      <Product x={540} y={1200} h={480} rot={-8} opacity={ease(f, 40, 60)} />
      <div style={{position: 'absolute', top: SAFE.top + 30, left: SAFE.left, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <T size={150} color={YELLOW}>
          {n >= 10000 ? '10K+' : n.toLocaleString('en-US')}
        </T>
        <T size={64}>TERJUAL</T>
        <div style={{display: 'flex', gap: 10, marginTop: 40}}>
          {[0, 1, 2, 3, 4].map((i) => {
            const p = spring({frame: f - 30 - i * 5, fps, config: {damping: 10, stiffness: 300}});
            return (
              <svg key={i} width={84} height={84} viewBox="0 0 24 24" style={{transform: `scale(${p}) rotate(${(1 - p) * 90}deg)`}}>
                <path d="M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z" fill={YELLOW} />
              </svg>
            );
          })}
        </div>
        <T size={46} style={{marginTop: 12, opacity: ease(f, 50, 58)}}>
          1K+ REVIEWS
        </T>
        <div style={{display: 'flex', gap: 14, marginTop: 50, opacity: ease(f, 58, 66)}}>
          <div style={{color: 'rgba(255,255,255,0.75)', fontWeight: 700, fontSize: 32, alignSelf: 'center'}}>Pilihan:</div>
          {variants.map((v, i) => (
            <div key={v} style={{background: i === 0 ? BLUE : 'rgba(255,255,255,0.12)', color: i === 0 ? '#03121f' : 'white', fontWeight: 900, fontSize: 36, padding: '10px 24px', borderRadius: 999}}>
              {v}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f - 4, fps, config: {damping: 11, stiffness: 220}});
  const bounce = Math.abs(Math.sin(f / 6)) * 20;
  return (
    <AbsoluteFill>
      <Product x={540} y={1060} h={620} rot={-8} />
      <div style={{position: 'absolute', top: SAFE.top + 20, left: SAFE.left, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <T size={70} style={{opacity: ease(f, 0, 8)}}>NAK UPGRADE CAS KERETA?</T>
        <div style={{marginTop: 26, transform: `scale(${p})`, display: 'flex', alignItems: 'center', gap: 18, background: YELLOW, color: '#111', fontWeight: 900, fontSize: 64, padding: '18px 38px', borderRadius: 24, boxShadow: '0 16px 40px rgba(0,0,0,0.45)'}}>
          <svg width={64} height={64} viewBox="0 0 24 24">
            <path d="M6 7h12l-1 13H7z" fill="#111" />
            <path d="M9 7a3 3 0 016 0" stroke="#111" strokeWidth="2" fill="none" />
          </svg>
          TEKAN BEG KUNING
        </div>
        <T size={40} style={{marginTop: 18, opacity: ease(f, 14, 22)}}>
          Cek harga 12.12 terkini
        </T>
      </div>
      <div style={{position: 'absolute', top: 1400 - bounce, left: 0, width: 1080, display: 'flex', justifyContent: 'center', opacity: ease(f, 18, 26)}}>
        <svg width={80} height={80} viewBox="0 0 24 24">
          <path d="M12 3v15M5 12l7 7 7-7" stroke={YELLOW} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

type Cue = {at: number; file: string; vol: number};
const cues: Cue[] = [
  {at: 0, file: 'whoosh_long', vol: 0.4},
  {at: 8, file: 'impact', vol: 0.55},
  {at: 22, file: 'whoosh_b', vol: 0.4},
  {at: S.title - 3, file: 'whoosh_a', vol: 0.42},
  {at: S.title + 14, file: 'pop', vol: 0.3},
  {at: S.title + 20, file: 'pop', vol: 0.3},
  {at: S.title + 26, file: 'pop', vol: 0.3},
  {at: S.ports - 3, file: 'whoosh_b', vol: 0.42},
  {at: S.ports + 2, file: 'impact_soft', vol: 0.35},
  {at: S.ports + 22, file: 'k_click_002', vol: 0.4},
  {at: S.ports + 32, file: 'k_click_002', vol: 0.4},
  {at: S.ports + 42, file: 'ding_hi', vol: 0.3},
  {at: S.fast - 3, file: 'whoosh_long', vol: 0.4},
  {at: S.fast + 8, file: 'riser', vol: 0.22},
  ...[0, 1, 2, 3].map((i) => ({at: S.fast + 12 + i * 12, file: 'ding', vol: 0.26})),
  {at: S.fast + 85, file: 'k_confirmation_002', vol: 0.35},
  {at: S.safe - 3, file: 'whoosh_a', vol: 0.4},
  {at: S.safe + 6, file: 'pop', vol: 0.3},
  {at: S.safe + 26, file: 'pop', vol: 0.3},
  {at: S.cable - 2, file: 'impact', vol: 0.45},
  {at: S.cable + 6, file: 'swoosh_down', vol: 0.3},
  {at: S.cable + 50, file: 'k_select_002', vol: 0.35},
  {at: S.proof - 3, file: 'whoosh_long', vol: 0.4},
  {at: S.proof + 4, file: 'riser', vol: 0.2},
  {at: S.proof + 40, file: 'chaching', vol: 0.3},
  ...[0, 1, 2, 3, 4].map((i) => ({at: S.proof + 30 + i * 5, file: 'pop', vol: 0.18})),
  {at: S.cta - 3, file: 'whoosh_a', vol: 0.42},
  {at: S.cta + 4, file: 'impact_soft', vol: 0.4},
  {at: S.cta + 18, file: 'k_click_002', vol: 0.45},
];

const Flash: React.FC = () => {
  const f = useCurrentFrame();
  let op = 0;
  for (const m of [8, S.title, S.ports, S.fast, S.safe, S.cable, S.proof, S.cta]) {
    const d = f - m;
    if (d >= 0 && d < 8) op = Math.max(op, (m === 8 ? 0.6 : 0.3) * (1 - d / 8));
  }
  return <AbsoluteFill style={{background: 'white', opacity: op}} />;
};

export const UgreenCar: React.FC = () => {
  const scenes: [number, number, React.FC][] = [
    [S.hook, S.title, Hook],
    [S.title, S.ports, Title],
    [S.ports, S.fast, Ports],
    [S.fast, S.safe, Fast],
    [S.safe, S.cable, Safe],
    [S.cable, S.proof, Cable],
    [S.proof, S.cta, Proof],
    [S.cta, UGREEN_CAR_FRAMES, Cta],
  ];
  return (
    <AbsoluteFill style={{fontFamily: 'Poppins', background: 'black'}}>
      <Background />
      {scenes.map(([a, b, C]) => (
        <Sequence key={a} from={a} durationInFrames={b - a}>
          <SceneFade len={b - a}>
            <C />
          </SceneFade>
        </Sequence>
      ))}
      <Flash />
      <Audio
        src={staticFile('music/bgm_viva.mp3')}
        volume={(fr) =>
          1.0 *
          interpolate(fr, [0, 6], [0, 1], {extrapolateRight: 'clamp'}) *
          interpolate(fr, [UGREEN_CAR_FRAMES - 30, UGREEN_CAR_FRAMES], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
        }
      />
      {cues.map((c, i) => (
        <Sequence key={i} from={c.at} durationInFrames={90}>
          <Audio src={staticFile(`sfx/${c.file}.wav`)} volume={c.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const SceneFade: React.FC<{len: number; children: React.ReactNode}> = ({len, children}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 5, len - 6, len], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const s = interpolate(f, [0, 8], [1.06, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return <AbsoluteFill style={{opacity: o, transform: `scale(${s})`}}>{children}</AbsoluteFill>;
};
