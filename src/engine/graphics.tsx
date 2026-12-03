import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {SAFE} from './edl';
import {Check, Chip, YELLOW} from './ui';

/*
 * Graphics promoted from src/bag2/BagV2.tsx so config-driven products can use them.
 * Markup and animation are kept identical to the BagV2 originals (which still have their
 * own local copies — that file is intentionally left untouched). Only the hard-coded
 * accent colour and y position became props.
 */

export const PILL_Y = 392;

/** One-line pill that slides up, holds, and fades. */
export const Pill: React.FC<{from: number; to: number; accent: string; children: React.ReactNode; y?: number}> = ({
  from,
  to,
  accent,
  children,
  y = PILL_Y,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const p = spring({frame: f - from, fps, config: {damping: 16, stiffness: 220}});
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <div style={{position: 'absolute', top: y, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', justifyContent: 'center', opacity: Math.min(p, out), transform: `translateY(${(1 - p) * 26}px)`}}>
      <Chip style={{fontSize: 38, padding: '12px 26px', borderColor: accent}}>{children}</Chip>
    </div>
  );
};

/** Pill with a check icon and text (the common BagV2 usage). */
export const CheckPill: React.FC<{from: number; to: number; accent: string; text: string; check?: boolean; y?: number}> = ({
  from,
  to,
  accent,
  text,
  check = true,
  y,
}) => (
  <Pill from={from} to={to} accent={accent} y={y}>
    {check && <Check size={36} color={accent} />} {text}
  </Pill>
);

/** Several small pills in a row, each popping in at its own frame. */
export const PillRow: React.FC<{to: number; accent: string; items: {at: number; t: string}[]; y?: number}> = ({to, accent, items, y = PILL_Y}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < items[0].at - 1 || f >= to) return null;
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <div style={{position: 'absolute', top: y, left: SAFE.left, width: SAFE.right - SAFE.left, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, opacity: out}}>
      {items.map((it) => {
        if (f < it.at) return null;
        const p = spring({frame: f - it.at, fps, config: {damping: 11, stiffness: 280}});
        return (
          <div key={it.t} style={{transform: `scale(${p})`}}>
            <Chip style={{fontSize: 30, padding: '9px 18px', gap: 8, borderColor: accent}}>
              <Check size={28} color={accent} /> {it.t}
            </Chip>
          </div>
        );
      })}
    </div>
  );
};

/** Big one-line statement that slams in (BagV2 "1 BEG JE?!"). */
export const Slam: React.FC<{from: number; to: number; text: string; y?: number; size?: number; color?: string}> = ({
  from,
  to,
  text,
  y = 1150,
  size = 150,
  color = YELLOW,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < from || f >= to) return null;
  const big = spring({frame: f - from, fps, config: {damping: 9, stiffness: 260, mass: 0.8}});
  return (
    <div style={{position: 'absolute', top: y, left: SAFE.left, width: SAFE.right - SAFE.left, textAlign: 'center'}}>
      <div style={{display: 'inline-block', fontWeight: 900, fontSize: size, color, lineHeight: 1, letterSpacing: -2, transform: `scale(${interpolate(big, [0, 1], [2.2, 1])})`, opacity: big > 0.02 ? 1 : 0, WebkitTextStroke: '6px rgba(0,0,0,0.9)', paintOrder: 'stroke fill', textShadow: '0 12px 36px rgba(0,0,0,0.6)', whiteSpace: 'nowrap'}}>
        {text}
      </div>
    </div>
  );
};

/** Pill whose label types itself in, with a blinking cursor (BagV2 brand reveal). */
export const TypeLabel: React.FC<{from: number; to: number; accent: string; text: string; y?: number}> = ({from, to, accent, text, y}) => {
  const f = useCurrentFrame();
  const n = Math.floor(interpolate(f - from, [4, 26], [0, text.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)}));
  return (
    <Pill from={from} to={to} accent={accent} y={y}>
      <span style={{color: accent, letterSpacing: 2}}>{text.slice(0, n)}</span>
      <span style={{opacity: Math.floor(f / 8) % 2 ? 0 : 1}}>|</span>
    </Pill>
  );
};
