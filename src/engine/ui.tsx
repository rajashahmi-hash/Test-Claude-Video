import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {useAudioData, visualizeAudio} from '@remotion/media-utils';
import {CX, SAFE, Seg} from './edl';

export const YELLOW = '#FFD84A';
export const GLASS: React.CSSProperties = {
  background: 'rgba(14,14,18,0.62)',
  border: '1.5px solid rgba(255,255,255,0.16)',
  backdropFilter: 'blur(14px)',
  boxShadow: '0 18px 40px rgba(0,0,0,0.35)',
};
const STROKE: React.CSSProperties = {
  WebkitTextStroke: '4px rgba(0,0,0,0.9)',
  paintOrder: 'stroke fill',
  textShadow: '0 10px 30px rgba(0,0,0,0.6)',
};

export const Appear: React.FC<{from: number; to: number; children: (p: number, local: number) => React.ReactNode}> = ({
  from,
  to,
  children,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const inP = spring({frame: f - from, fps, config: {damping: 15, stiffness: 180}});
  const outP = interpolate(f, [to - 8, to], [1, 0], {extrapolateLeft: 'clamp', easing: Easing.in(Easing.quad)});
  return <>{children(Math.min(inP, outP), f - from)}</>;
};

export const Center: React.FC<{y: number; children: React.ReactNode; style?: React.CSSProperties}> = ({y, children, style}) => (
  <div
    style={{
      position: 'absolute',
      top: y,
      left: SAFE.left,
      width: SAFE.right - SAFE.left,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      ...style,
    }}
  >
    {children}
  </div>
);

export const Chip: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      ...GLASS,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 14,
      padding: '14px 26px',
      borderRadius: 999,
      color: 'white',
      fontWeight: 800,
      fontSize: 40,
      letterSpacing: 0.5,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Badge: React.FC<{from: number; to: number; y?: number; rot?: number; children: React.ReactNode}> = ({
  from,
  to,
  y = SAFE.top + 30,
  rot = 0,
  children,
}) => (
  <Appear from={from} to={to}>
    {(p) => (
      <Center y={y}>
        <div style={{transform: `scale(${0.6 + 0.4 * p}) rotate(${rot}deg)`, opacity: p, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          {children}
        </div>
      </Center>
    )}
  </Appear>
);

// ---------------- icons ----------------
export const Check: React.FC<{size?: number; color?: string}> = ({size = 44, color = '#2EE59D'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="11" fill={color} />
    <path d="M6.5 12.5l3.5 3.5 7.5-8" stroke="#0b0b0b" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Minus: React.FC<{size?: number}> = ({size = 44}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="11" fill="#FF6B5B" />
    <path d="M7 12h10" stroke="#111" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);
export const Warn: React.FC<{size?: number}> = ({size = 44}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 2L23 21H1z" fill="#FFB020" />
    <path d="M12 9v5" stroke="#111" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="12" cy="17.5" r="1.5" fill="#111" />
  </svg>
);
export const MicIcon: React.FC<{size?: number; color?: string}> = ({size = 44, color = 'white'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <rect x="8.5" y="2" width="7" height="12" rx="3.5" fill={color} />
    <path d="M5 11a7 7 0 0014 0M12 18v4M8.5 22h7" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
  </svg>
);
export const Headphones: React.FC<{size?: number; color?: string}> = ({size = 44, color = 'white'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M3 14v-2a9 9 0 0118 0v2" stroke={color} strokeWidth="2.2" fill="none" />
    <rect x="2" y="13" width="5" height="8" rx="2" fill={color} />
    <rect x="17" y="13" width="5" height="8" rx="2" fill={color} />
  </svg>
);
export const FastFwd: React.FC = () => (
  <svg width={40} height={40} viewBox="0 0 24 24">
    <path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="white" />
  </svg>
);
export const Plug: React.FC<{size?: number; color?: string}> = ({size = 40, color = 'white'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 01-12 0zM12 17v5" stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" />
  </svg>
);

// ---------------- composite widgets ----------------
export const HookTitle: React.FC<{
  to: number;
  lines: {text: string; at: number; size: number; color?: string}[];
  banner?: {text: string; at: number; color: string};
  y?: number;
}> = ({to, lines, banner, y = SAFE.top + 20}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <Appear from={0} to={to}>
      {() => (
        <Center y={y}>
          {lines.map((l, i) => {
            const p = spring({frame: f - l.at, fps, config: {damping: 11, stiffness: 260}});
            return (
              <div
                key={i}
                style={{
                  fontSize: l.size,
                  fontWeight: 900,
                  color: l.color ?? 'white',
                  lineHeight: 1.02,
                  letterSpacing: -1,
                  marginBottom: 8,
                  whiteSpace: 'nowrap',
                  opacity: p > 0.01 ? 1 : 0,
                  transform: `scale(${interpolate(p, [0, 1], [1.8, 1])}) translateY(${(1 - p) * -30}px)`,
                  ...STROKE,
                }}
              >
                {l.text}
              </div>
            );
          })}
          {banner &&
            (() => {
              const p = spring({frame: f - banner.at, fps, config: {damping: 12, stiffness: 200}});
              return (
                <div
                  style={{
                    marginTop: 10,
                    transform: `rotate(-2deg) scaleX(${p})`,
                    transformOrigin: 'left',
                    background: banner.color,
                    color: 'white',
                    fontWeight: 900,
                    fontSize: 54,
                    whiteSpace: 'nowrap',
                    padding: '8px 26px',
                    borderRadius: 14,
                    boxShadow: '0 12px 30px rgba(0,0,0,0.4)',
                  }}
                >
                  {banner.text}
                </div>
              );
            })()}
        </Center>
      )}
    </Appear>
  );
};

export const TitleCard: React.FC<{from: number; to: number; brand: string; name: React.ReactNode; chips: string[]; accent: string}> = ({
  from,
  to,
  brand,
  name,
  chips,
  accent,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <Appear from={from} to={to}>
      {(p, local) => (
        <Center y={SAFE.top + 10} style={{opacity: p}}>
          <div
            style={{
              ...GLASS,
              borderRadius: 34,
              padding: '26px 40px 30px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              transform: `translateY(${(1 - p) * -60}px)`,
            }}
          >
            <div style={{color: accent, fontWeight: 600, fontSize: 30, letterSpacing: 14}}>
              {brand.slice(0, Math.min(brand.length, Math.floor(local / 1.5)))}
            </div>
            <div style={{color: 'white', fontWeight: 900, fontSize: 80, lineHeight: 1.05, letterSpacing: -1}}>{name}</div>
            <div
              style={{
                height: 3,
                width: interpolate(local, [6, 22], [0, 520], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
                background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
                margin: '14px 0 18px',
              }}
            />
            <div style={{display: 'flex', gap: 14}}>
              {chips.map((c, i) => {
                const cp = spring({frame: f - from - 14 - i * 6, fps, config: {damping: 13, stiffness: 220}});
                const last = i === chips.length - 1;
                return (
                  <div
                    key={c}
                    style={{
                      transform: `scale(${cp})`,
                      background: last ? accent : 'rgba(255,255,255,0.12)',
                      color: last ? '#111' : 'white',
                      fontWeight: 800,
                      fontSize: 30,
                      padding: '10px 20px',
                      borderRadius: 999,
                    }}
                  >
                    {c}
                  </div>
                );
              })}
            </div>
          </div>
        </Center>
      )}
    </Appear>
  );
};

export const Checklist: React.FC<{
  from: number;
  to: number;
  title: string;
  accent: string;
  icon?: React.ReactNode;
  rows: {at: number; txt: string; icon: React.ReactNode}[];
  width?: number;
}> = ({from, to, title, accent, icon, rows, width = 640}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <Appear from={from} to={to}>
      {(p) => (
        <div
          style={{
            position: 'absolute',
            top: SAFE.top + 10,
            left: CX - width / 2,
            width,
            ...GLASS,
            borderRadius: 30,
            padding: '20px 30px 16px',
            opacity: p,
            transform: `translateY(${(1 - p) * -50}px)`,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 12, color: accent, fontWeight: 800, fontSize: 28, letterSpacing: 8, marginBottom: 6}}>
            {icon}
            {title}
          </div>
          {rows.map((r, i) => {
            if (f < r.at) return null;
            const rp = spring({frame: f - r.at, fps, config: {damping: 14, stiffness: 220}});
            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  height: 66 * rp,
                  overflow: 'hidden',
                  opacity: rp,
                  transform: `translateX(${(1 - rp) * -40}px)`,
                }}
              >
                <div style={{transform: `scale(${rp})`, display: 'flex'}}>{r.icon}</div>
                <div style={{color: 'white', fontWeight: 800, fontSize: 40, whiteSpace: 'nowrap'}}>{r.txt}</div>
              </div>
            );
          })}
        </div>
      )}
    </Appear>
  );
};

export const Stamp: React.FC<{from: number; to: number; text: string; sub?: React.ReactNode; color: string; size?: number; y?: number}> = ({
  from,
  to,
  text,
  sub,
  color,
  size = 120,
  y = SAFE.top + 30,
}) => {
  const {fps} = useVideoConfig();
  return (
    <Appear from={from} to={to}>
      {(p, local) => {
        const slam = spring({frame: local, fps, config: {damping: 9, stiffness: 320, mass: 0.7}});
        const shake = local < 8 ? Math.sin(local * 2.4) * (8 - local) * 1.6 : 0;
        return (
          <Center y={y} style={{opacity: p}}>
            <div
              style={{
                transform: `translate(${shake}px, ${shake * 0.6}px) scale(${interpolate(slam, [0, 1], [2.6, 1])}) rotate(-6deg)`,
                border: `10px solid ${color}`,
                borderRadius: 24,
                padding: '10px 36px 14px',
                color,
                fontWeight: 900,
                fontSize: size,
                lineHeight: 1,
                background: 'rgba(10,10,10,0.55)',
                boxShadow: `0 0 60px ${color}55`,
                textShadow: '0 6px 20px rgba(0,0,0,0.5)',
                whiteSpace: 'nowrap',
              }}
            >
              {text}
            </div>
            {sub && <div style={{marginTop: 26, opacity: interpolate(local, [10, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{sub}</div>}
          </Center>
        );
      }}
    </Appear>
  );
};

export const SpeedBadge: React.FC<{seg: Seg}> = ({seg}) => (
  <Badge from={seg.start} to={seg.start + seg.dur}>
    <Chip>
      <FastFwd /> x{seg.speed}
    </Chip>
  </Badge>
);

export const CtaLink: React.FC<{from: number; to: number; accent: string; text?: string}> = ({from, to, accent, text = 'LINK PRODUK DI BAWAH'}) => {
  const f = useCurrentFrame();
  return (
    <Appear from={from} to={to}>
      {(p) => (
        <Center y={SAFE.top + 40} style={{opacity: p}}>
          <Chip style={{fontSize: 44, padding: '18px 34px', transform: `scale(${0.7 + 0.3 * p})`}}>
            <svg width={44} height={44} viewBox="0 0 24 24">
              <path
                d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"
                stroke={accent}
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
            {text}
          </Chip>
          <div style={{transform: `translateY(${Math.abs(Math.sin(f / 6)) * 22}px)`, marginTop: 10}}>
            <svg width={70} height={70} viewBox="0 0 24 24">
              <path d="M12 3v15M5 12l7 7 7-7" stroke={accent} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </Center>
      )}
    </Appear>
  );
};

export const EndCard: React.FC<{at: number; accent: string; line: string}> = ({at, accent, line}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < at) return null;
  const p = spring({frame: f - at, fps, config: {damping: 14, stiffness: 160}});
  return (
    <AbsoluteFill style={{background: `rgba(0,0,0,${0.55 * p})`, backdropFilter: `blur(${10 * p}px)`}}>
      <Center y={640} style={{opacity: p, transform: `scale(${0.85 + 0.15 * p})`}}>
        <div style={{color: 'white', fontWeight: 600, fontSize: 44}}>{line}</div>
        <div
          style={{
            marginTop: 18,
            background: accent,
            color: '#111',
            fontWeight: 900,
            fontSize: 84,
            padding: '12px 50px',
            borderRadius: 22,
            boxShadow: '0 16px 40px rgba(0,0,0,0.4)',
          }}
        >
          FOLLOW
        </div>
      </Center>
    </AbsoluteFill>
  );
};

/** Audio-reactive bars driven by the real voice track of a segment. */
export const LiveWave: React.FC<{seg: Seg; from: number; to: number; accent: string; label: string; y?: number}> = ({
  seg,
  from,
  to,
  accent,
  label,
  y = SAFE.top + 20,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const data = useAudioData(staticFile(`voice/${seg.clip}.wav`));
  if (f < from || f >= to || !data) return null;
  // map output frame -> source frame of the voice clip
  let src = seg.pieces![0].src;
  for (const pc of seg.pieces!) if (f >= pc.start) src = pc.src + (f - pc.start);
  const inSeg = f >= seg.start && f < seg.start + seg.dur;
  const bars = inSeg ? visualizeAudio({fps, frame: src, audioData: data, numberOfSamples: 32, optimizeFor: 'speed'}) : new Array(32).fill(0);
  const p = Math.min(
    spring({frame: f - from, fps, config: {damping: 15, stiffness: 180}}),
    interpolate(f, [to - 8, to], [1, 0], {extrapolateLeft: 'clamp'}),
  );
  const blink = Math.floor(f / 15) % 2 === 0;
  return (
    <Center y={y} style={{opacity: p, transform: `translateY(${(1 - p) * -40}px)`}}>
      <div style={{...GLASS, borderRadius: 30, padding: '18px 30px 22px', width: 640}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 12, color: 'white', fontWeight: 800, fontSize: 32, letterSpacing: 3}}>
          <span style={{width: 18, height: 18, borderRadius: 9, background: '#FF3B3B', opacity: blink ? 1 : 0.25}} />
          {label}
        </div>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, height: 130, marginTop: 8}}>
          {[...bars.slice(0, 16).reverse(), ...bars.slice(0, 16)].map((v, i) => {
            const h = 8 + Math.min(1, Math.sqrt(v) * 2.2) * 120;
            return <div key={i} style={{width: 11, height: h, borderRadius: 6, background: i % 2 ? accent : YELLOW, opacity: 0.95}} />;
          })}
        </div>
      </div>
    </Center>
  );
};
