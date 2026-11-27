import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {SAFE, TOTAL, segByTag} from './data';

const CX = (SAFE.left + SAFE.right) / 2;
const ACCENT = '#FFD84A';
const GLASS: React.CSSProperties = {
  background: 'rgba(14,14,18,0.62)',
  border: '1.5px solid rgba(255,255,255,0.16)',
  backdropFilter: 'blur(14px)',
  boxShadow: '0 18px 40px rgba(0,0,0,0.35)',
};

/** Spring in / ease out wrapper. */
const Appear: React.FC<{
  from: number;
  to: number;
  children: (p: number, local: number) => React.ReactNode;
}> = ({from, to, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const inP = spring({frame: f - from, fps, config: {damping: 15, stiffness: 180}});
  const outP = interpolate(f, [to - 8, to], [1, 0], {extrapolateLeft: 'clamp', easing: Easing.in(Easing.quad)});
  return <>{children(Math.min(inP, outP), f - from)}</>;
};

// ---------- icons ----------
const Check: React.FC<{size?: number; color?: string}> = ({size = 44, color = '#2EE59D'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="11" fill={color} />
    <path d="M6.5 12.5l3.5 3.5 7.5-8" stroke="#0b0b0b" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Warn: React.FC<{size?: number}> = ({size = 44}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 2L23 21H1z" fill="#FFB020" />
    <path d="M12 9v5" stroke="#111" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="12" cy="17.5" r="1.5" fill="#111" />
  </svg>
);
const Gift: React.FC<{size?: number}> = ({size = 56}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <rect x="3" y="9" width="18" height="12" rx="2" fill={ACCENT} />
    <rect x="2" y="6" width="20" height="4" rx="1.2" fill="#FFE98A" />
    <rect x="11" y="6" width="2" height="15" fill="#E04848" />
    <path d="M12 6C10 2 6 3 7.5 5.5 8.3 6.6 12 6 12 6zM12 6c2-4 6-3 4.5-.5C15.7 6.6 12 6 12 6z" fill="#E04848" />
  </svg>
);
const Bolt: React.FC<{size?: number}> = ({size = 46}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M13 2L4 14h7l-1 8 9-12h-7z" fill={ACCENT} />
  </svg>
);
const FastFwd: React.FC = () => (
  <svg width={40} height={40} viewBox="0 0 24 24">
    <path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="white" />
  </svg>
);
const ArrowDown: React.FC = () => (
  <svg width={70} height={70} viewBox="0 0 24 24">
    <path d="M12 3v15M5 12l7 7 7-7" stroke={ACCENT} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Chip: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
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

const Center: React.FC<{y: number; children: React.ReactNode; style?: React.CSSProperties}> = ({y, children, style}) => (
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

// ---------- HOOK ----------
const Hook: React.FC = () => {
  const s = segByTag('hook');
  const {fps} = useVideoConfig();
  const f = useCurrentFrame();
  const rmWord = s.words!.find((w) => w.w.startsWith('RM'))!;
  const line = (txt: string, at: number, size: number, color = 'white') => {
    const p = spring({frame: f - at, fps, config: {damping: 11, stiffness: 260}});
    return (
      <div
        style={{
          fontSize: size,
          fontWeight: 900,
          color,
          lineHeight: 1.0,
          letterSpacing: -1,
          opacity: p > 0.01 ? 1 : 0,
          transform: `scale(${interpolate(p, [0, 1], [1.8, 1])}) translateY(${(1 - p) * -30}px)`,
          WebkitTextStroke: '4px rgba(0,0,0,0.9)',
          paintOrder: 'stroke fill',
          textShadow: '0 10px 30px rgba(0,0,0,0.6)',
        }}
      >
        {txt}
      </div>
    );
  };
  return (
    <Appear from={0} to={s.start + s.dur}>
      {() => (
        <Center y={SAFE.top + 20}>
          {line('LENS BAWAH', 0, 92)}
          <div style={{height: 8}} />
          {line('RM2000', rmWord.s - 2, 170, ACCENT)}
          <div style={{height: 14}} />
          <div style={{transform: `rotate(-2deg)`}}>
            {(() => {
              const at = rmWord.e + 4;
              const p = spring({frame: f - at, fps, config: {damping: 12, stiffness: 200}});
              return (
                <div
                  style={{
                    background: '#E5383B',
                    color: 'white',
                    fontWeight: 900,
                    fontSize: 64,
                    padding: '8px 26px',
                    borderRadius: 14,
                    transform: `scaleX(${p})`,
                    transformOrigin: 'left',
                    boxShadow: '0 12px 30px rgba(0,0,0,0.4)',
                  }}
                >
                  BERBALOI KE TAK?
                </div>
              );
            })()}
          </div>
        </Center>
      )}
    </Appear>
  );
};

// ---------- TITLE CARD ----------
const TitleCard: React.FC = () => {
  const s = segByTag('title');
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <Appear from={s.start} to={s.start + s.dur + 70}>
      {(p, local) => {
        const chips = ['AUTOFOCUS', 'SONY E', '< RM2000'];
        return (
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
              <div style={{color: ACCENT, fontWeight: 600, fontSize: 30, letterSpacing: 14}}>
                {'VILTROX'.slice(0, Math.min(7, Math.floor(local / 1.5)))}
              </div>
              <div style={{color: 'white', fontWeight: 900, fontSize: 86, lineHeight: 1.05, letterSpacing: -1}}>
                50mm F1.4 <span style={{color: ACCENT}}>PRO</span>
              </div>
              <div
                style={{
                  height: 3,
                  width: interpolate(local, [6, 22], [0, 520], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
                  background: `linear-gradient(90deg, transparent, ${ACCENT}, transparent)`,
                  margin: '14px 0 18px',
                }}
              />
              <div style={{display: 'flex', gap: 14}}>
                {chips.map((c, i) => {
                  const cp = spring({frame: f - s.start - 14 - i * 6, fps, config: {damping: 13, stiffness: 220}});
                  return (
                    <div
                      key={c}
                      style={{
                        transform: `scale(${cp})`,
                        background: i === 2 ? ACCENT : 'rgba(255,255,255,0.12)',
                        color: i === 2 ? '#111' : 'white',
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
        );
      }}
    </Appear>
  );
};

// ---------- small badges ----------
const Badge: React.FC<{from: number; to: number; y?: number; children: React.ReactNode; rot?: number}> = ({
  from,
  to,
  y = SAFE.top + 30,
  children,
  rot = 0,
}) => (
  <Appear from={from} to={to}>
    {(p) => (
      <Center y={y}>
        <div style={{transform: `scale(${0.6 + 0.4 * p}) rotate(${rot}deg)`, opacity: p}}>{children}</div>
      </Center>
    )}
  </Appear>
);

const SpeedBadge: React.FC<{tag: string; label: string}> = ({tag, label}) => {
  const s = segByTag(tag);
  return (
    <Badge from={s.start} to={s.start + s.dur}>
      <Chip>
        <FastFwd /> {label}
      </Chip>
    </Badge>
  );
};

// ---------- VIEWFINDER (AF test) ----------
const Viewfinder: React.FC = () => {
  const a = segByTag('body');
  const b = segByTag('afgood');
  const f = useCurrentFrame();
  return (
    <Appear from={a.start + 4} to={b.start + b.dur}>
      {(p) => {
        const L = 70;
        const corner = (x: number, y: number, sx: number, sy: number) => (
          <div
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: L,
              height: L,
              borderLeft: sx > 0 ? '5px solid white' : undefined,
              borderRight: sx < 0 ? '5px solid white' : undefined,
              borderTop: sy > 0 ? '5px solid white' : undefined,
              borderBottom: sy < 0 ? '5px solid white' : undefined,
              opacity: 0.85,
            }}
          />
        );
        const inset = (1 - p) * 40;
        const blink = Math.floor(f / 15) % 2 === 0;
        return (
          <AbsoluteFill style={{opacity: p}}>
            {corner(SAFE.left + inset, SAFE.top + 140 + inset, 1, 1)}
            {corner(SAFE.right - L - inset, SAFE.top + 140 + inset, -1, 1)}
            {corner(SAFE.left + inset, SAFE.bottom - L - inset, 1, -1)}
            {corner(SAFE.right - L - inset, SAFE.bottom - L - inset, -1, -1)}
            <div
              style={{
                position: 'absolute',
                top: SAFE.top + 40,
                left: SAFE.left,
                width: SAFE.right - SAFE.left,
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <Chip style={{fontSize: 36}}>
                <span style={{width: 20, height: 20, borderRadius: 10, background: '#FF3B3B', opacity: blink ? 1 : 0.25}} />
                AUTOFOCUS TEST
              </Chip>
            </div>
          </AbsoluteFill>
        );
      }}
    </Appear>
  );
};

// ---------- VERDICT SCORECARD ----------
const Scorecard: React.FC = () => {
  const sharp = segByTag('v_sharp');
  const bokeh = segByTag('v_bokeh');
  const heavy = segByTag('v_heavy');
  const ok = segByTag('v_ok');
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sharpWord = sharp.words!.find((w) => w.w.toLowerCase().startsWith('sharp'))!;
  const rows = [
    {at: sharp.start + 4, txt: 'Autofocus laju', icon: <Check />},
    {at: sharpWord.s, txt: 'Gambar sharp', icon: <Check />},
    {at: bokeh.start + 2, txt: 'Bokeh cantik', icon: <Check />},
    {at: heavy.words!.find((w) => w.w.startsWith('berat'))!.s, txt: 'Agak berat sikit', icon: <Warn />},
  ];
  return (
    <Appear from={sharp.start} to={ok.start + ok.dur}>
      {(p) => (
        <div
          style={{
            position: 'absolute',
            top: SAFE.top + 10,
            left: CX - 300,
            width: 600,
            ...GLASS,
            borderRadius: 30,
            padding: '20px 30px 16px',
            opacity: p,
            transform: `translateY(${(1 - p) * -50}px)`,
          }}
        >
          <div style={{color: ACCENT, fontWeight: 800, fontSize: 28, letterSpacing: 8, marginBottom: 6}}>VERDICT</div>
          {rows.map((r, i) => {
            const rp = spring({frame: f - r.at, fps, config: {damping: 14, stiffness: 220}});
            if (f < r.at) return <div key={i} style={{height: 0}} />;
            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  height: 68 * rp,
                  overflow: 'hidden',
                  opacity: rp,
                  transform: `translateX(${(1 - rp) * -40}px)`,
                }}
              >
                <div style={{transform: `scale(${rp})`}}>{r.icon}</div>
                <div style={{color: 'white', fontWeight: 800, fontSize: 44}}>{r.txt}</div>
              </div>
            );
          })}
        </div>
      )}
    </Appear>
  );
};

// ---------- BERBALOI STAMP ----------
const Stamp: React.FC = () => {
  const s = segByTag('worth');
  const w = s.words!.find((x) => x.w.toLowerCase().startsWith('berbaloi'))!;
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <Appear from={w.s - 1} to={s.start + s.dur}>
      {(p, local) => {
        const slam = spring({frame: local, fps, config: {damping: 9, stiffness: 320, mass: 0.7}});
        const shake = local < 8 ? Math.sin(local * 2.4) * (8 - local) * 1.6 : 0;
        return (
          <Center y={SAFE.top + 30} style={{opacity: p}}>
            <div
              style={{
                transform: `translate(${shake}px, ${shake * 0.6}px) scale(${interpolate(slam, [0, 1], [2.6, 1])}) rotate(-6deg)`,
                border: `10px solid ${ACCENT}`,
                borderRadius: 24,
                padding: '10px 40px 14px',
                color: ACCENT,
                fontWeight: 900,
                fontSize: 130,
                letterSpacing: 2,
                lineHeight: 1,
                background: 'rgba(10,10,10,0.55)',
                boxShadow: `0 0 60px rgba(255,216,74,${0.35 * p})`,
                textShadow: '0 6px 20px rgba(0,0,0,0.5)',
              }}
            >
              BERBALOI!
            </div>
            <div style={{height: 26}} />
            <Chip style={{opacity: interpolate(f - w.s, [10, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
              <Check size={40} /> BUILD PREMIUM
            </Chip>
          </Center>
        );
      }}
    </Appear>
  );
};

// ---------- CTA + END CARD ----------
const Cta: React.FC = () => {
  const s = segByTag('cta');
  const f = useCurrentFrame();
  const linkW = s.words!.find((w) => w.w.toLowerCase().startsWith('link'))!;
  return (
    <Appear from={linkW.s - 6} to={TOTAL}>
      {(p) => (
        <Center y={SAFE.top + 40} style={{opacity: p}}>
          <Chip style={{fontSize: 46, padding: '18px 34px', transform: `scale(${0.7 + 0.3 * p})`}}>
            <svg width={44} height={44} viewBox="0 0 24 24">
              <path
                d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"
                stroke={ACCENT}
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
            LINK DEKAT BAWAH
          </Chip>
          <div style={{transform: `translateY(${Math.abs(Math.sin(f / 6)) * 22}px)`, marginTop: 10}}>
            <ArrowDown />
          </div>
        </Center>
      )}
    </Appear>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < TOTAL) return null;
  const local = f - TOTAL;
  const p = spring({frame: local, fps, config: {damping: 14, stiffness: 160}});
  return (
    <AbsoluteFill style={{background: `rgba(0,0,0,${0.55 * p})`, backdropFilter: `blur(${10 * p}px)`}}>
      <Center y={640} style={{opacity: p, transform: `scale(${0.85 + 0.15 * p})`}}>
        <div style={{color: 'white', fontWeight: 600, fontSize: 44}}>Nak review lens lain?</div>
        <div
          style={{
            marginTop: 18,
            background: ACCENT,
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

export const Overlays: React.FC = () => {
  const unbox = segByTag('unbox');
  const gift = segByTag('gift');
  const body = segByTag('body');
  const afgood = segByTag('afgood');
  const reco = segByTag('reco');
  return (
    <AbsoluteFill>
      <Hook />
      <TitleCard />
      <Badge from={unbox.start + 40} to={unbox.start + unbox.dur}>
        <Chip>UNBOXING</Chip>
      </Badge>
      <SpeedBadge tag="ramp0" label="x4" />
      <Badge from={gift.start + 4} to={gift.start + gift.dur + 6} rot={-3}>
        <Chip style={{fontSize: 44, padding: '16px 30px'}}>
          <Gift /> <span style={{color: ACCENT}}>FREE</span> KENKO FILTER
        </Chip>
      </Badge>
      <SpeedBadge tag="ramp" label="x9" />
      <SpeedBadge tag="ramp2" label="x11" />
      <Viewfinder />
      <Badge from={body.start + 14} to={body.start + body.dur} y={SAFE.top + 140}>
        <Chip style={{fontSize: 36, background: 'rgba(255,255,255,0.9)', color: '#111'}}>SONY A7C</Chip>
      </Badge>
      <Badge from={afgood.start + 30} to={afgood.start + afgood.dur} y={SAFE.top + 140}>
        <Chip style={{fontSize: 46}}>
          <Bolt /> AF LAJU
        </Chip>
      </Badge>
      <Scorecard />
      <Stamp />
      <Badge from={reco.start + 4} to={reco.start + reco.dur} rot={-2}>
        <div
          style={{
            background: ACCENT,
            color: '#111',
            fontWeight: 900,
            fontSize: 62,
            padding: '12px 34px',
            borderRadius: 18,
            boxShadow: '0 14px 34px rgba(0,0,0,0.4)',
          }}
        >
          RECOMMENDED
        </div>
        <div style={{color: 'white', fontWeight: 700, fontSize: 38, textAlign: 'center', marginTop: 10, textShadow: '0 4px 14px rgba(0,0,0,.7)'}}>
          untuk photographer
        </div>
      </Badge>
      <Cta />
      <EndCard />
    </AbsoluteFill>
  );
};
