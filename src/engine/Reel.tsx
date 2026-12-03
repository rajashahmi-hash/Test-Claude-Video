import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import '../fonts';
import {Edl, END_CARD} from './edl';
import {Captions} from './Captions';

export type Cue = {at: number; file: string; vol: number};
export type ReelProps = {
  edl: Edl;
  overlays: React.ReactNode;
  cues: Cue[];
  music: string;
  accent: string;
  endShot: {clip: string; from: number};
  /** caption top (px) per segment tag; default 700 */
  captionY?: Record<string, number>;
  hideCaptions?: string[];
  /** music gain per segment tag (default: 0.15 talk, 0.85 broll) */
  musicByTag?: Record<string, number>;
  flashTags?: string[];
  /** volume for b-roll segments that keep their original (ambient) sound */
  ambVolume?: number;
  extraFlashes?: number[];
  /** clips shot in landscape (shown as a 16:9 panel over a blurred fill) */
  landscape?: string[];
  /** max characters per subtitle page (lower = always one line) */
  captionMaxChars?: number;
  /** CSS filter used as the colour grade */
  grade?: string;
  /** focused zoom-ins: scale toward (ox, oy) between frames at..to (eased in/out) */
  zooms?: {at: number; to: number; scale: number; ox: number; oy: number}[];
};

const DEFAULT_GRADE = 'contrast(1.07) saturate(1.12) brightness(1.03)';
let GRADE = DEFAULT_GRADE;
const footage = (c: string) => staticFile(`footage/${c}.mp4`);
const voice = (c: string) => staticFile(`voice/${c}.wav`);

/** Clips recorded in landscape (e.g. dashcam) are shown as a 16:9 panel over a blurred fill. */
const LANDSCAPE = new Set<string>();
export const PANEL_Y = 656;

const Shot: React.FC<{clip: string; trim: number; dur: number; zoom: number; rate?: number}> = ({
  clip,
  trim,
  dur,
  zoom,
  rate = 1,
}) => {
  const f = useCurrentFrame();
  const push = interpolate(f, [0, dur], [0, 0.025], {extrapolateRight: 'clamp'});
  if (LANDSCAPE.has(clip)) {
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{transform: 'scale(1.25)'}}>
          <OffthreadVideo
            src={footage(clip)}
            trimBefore={trim}
            playbackRate={rate}
            muted
            style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(28px) brightness(0.45) saturate(1.2)'}}
          />
        </AbsoluteFill>
        <div
          style={{
            position: 'absolute',
            top: PANEL_Y,
            left: 0,
            width: 1080,
            height: 608,
            overflow: 'hidden',
            boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
          }}
        >
          <OffthreadVideo
            src={footage(clip)}
            trimBefore={trim}
            playbackRate={rate}
            muted
            style={{width: '100%', height: '100%', objectFit: 'cover', filter: GRADE, transform: `scale(${1 + push})`}}
          />
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{transform: `scale(${zoom + push})`, transformOrigin: '50% 62%'}}>
      <OffthreadVideo
        src={footage(clip)}
        trimBefore={trim}
        playbackRate={rate}
        muted
        style={{width: '100%', height: '100%', objectFit: 'cover', filter: GRADE}}
      />
    </AbsoluteFill>
  );
};

export const ReelBase: React.FC<ReelProps> = (p) => {
  const {edl} = p;
  const f = useCurrentFrame();
  for (const c of p.landscape ?? []) LANDSCAPE.add(c);
  GRADE = p.grade ?? DEFAULT_GRADE;
  let zScale = 1;
  let zOrigin = '50% 50%';
  for (const z of p.zooms ?? []) {
    if (f < z.at || f >= z.to) continue;
    const k = Math.min(
      interpolate(f, [z.at, z.at + 10], [0, 1], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)}),
      interpolate(f, [z.to - 10, z.to], [1, 0], {extrapolateLeft: 'clamp', easing: Easing.inOut(Easing.cubic)}),
    );
    zScale = 1 + (z.scale - 1) * k;
    zOrigin = `${z.ox}px ${z.oy}px`;
  }
  const N = edl.total + END_CARD;

  const video: React.ReactNode[] = [];
  let k = 0;
  for (const s of edl.segs) {
    if (s.kind === 'broll') {
      video.push(
        <Sequence key={`b${s.start}`} from={s.start} durationInFrames={s.dur}>
          <Shot clip={s.clip} trim={s.from_!} dur={s.dur} zoom={1.04} rate={s.speed} />
        </Sequence>,
      );
      continue;
    }
    for (const pc of s.pieces!) {
      const zoom = k++ % 2 === 0 ? 1.0 : 1.09;
      const trim = s.videoClip ? s.videoFrom! + (pc.start - s.start) : pc.src;
      video.push(
        <Sequence key={`v${pc.start}`} from={pc.start} durationInFrames={pc.dur}>
          <Shot clip={s.videoClip ?? s.clip} trim={trim} dur={pc.dur} zoom={zoom} />
        </Sequence>,
      );
    }
  }
  video.push(
    <Sequence key="end" from={edl.total} durationInFrames={END_CARD}>
      <Shot clip={p.endShot.clip} trim={p.endShot.from} dur={END_CARD} zoom={1.05} />
    </Sequence>,
  );

  const curve = useMemo(() => {
    const t = new Array(N).fill(0.15);
    for (const s of edl.segs) {
      const v = p.musicByTag?.[s.tag] ?? (s.kind === 'broll' ? 0.85 : 0.15);
      for (let i = s.start; i < s.start + s.dur; i++) t[i] = v;
    }
    for (let i = edl.total; i < N; i++) t[i] = 0.7;
    const W = 9;
    return t.map((_, i) => {
      let a = 0;
      let c = 0;
      for (let j = i - W; j <= i + W; j++) if (j >= 0 && j < N) (a += t[j]), c++;
      return a / c;
    });
  }, [edl, N, p.musicByTag]);

  const flashes = [
    ...(p.flashTags ?? []).filter(edl.has).map((t) => ({at: edl.seg(t).start, a: 0.35})),
    ...(p.extraFlashes ?? []).map((at) => ({at, a: 0.8})),
  ];
  let flash = 0;
  for (const m of flashes) {
    const d = f - m.at;
    if (d >= 0 && d < 8) flash = Math.max(flash, m.a * interpolate(d, [0, 8], [1, 0], {easing: Easing.out(Easing.quad)}));
  }

  return (
    <AbsoluteFill style={{backgroundColor: 'black', fontFamily: 'Poppins'}}>
      <AbsoluteFill style={{transform: `scale(${zScale})`, transformOrigin: zOrigin}}>{video}</AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 85% 70% at 50% 58%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%),' +
            'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 38%)',
        }}
      />
      {p.overlays}
      <Captions edl={edl} accent={p.accent} yByTag={p.captionY ?? {}} hidden={new Set(p.hideCaptions ?? [])} maxChars={p.captionMaxChars} />
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
      {edl.segs
        .filter((s) => s.kind === 'talk')
        .flatMap((s) =>
          s.pieces!.map((pc) => (
            <Sequence key={`a${pc.start}`} from={pc.start} durationInFrames={pc.dur}>
              <Audio src={voice(s.clip)} trimBefore={pc.src} />
            </Sequence>
          )),
        )}
      <Audio
        src={staticFile(p.music)}
        volume={(fr) =>
          curve[Math.min(fr, N - 1)] *
          interpolate(fr, [0, 6], [0, 1], {extrapolateRight: 'clamp'}) *
          interpolate(fr, [N - 30, N], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
        }
      />
      {edl.segs
        .filter((s) => s.kind === 'broll' && s.amb)
        .map((s) => (
          <Sequence key={`amb${s.start}`} from={s.start} durationInFrames={s.dur}>
            <Audio src={staticFile(`amb/${s.clip}.wav`)} trimBefore={s.from_} playbackRate={s.speed} volume={p.ambVolume ?? 0.9} />
          </Sequence>
        ))}
      {p.cues
        .filter((c) => c.at >= 0)
        .map((c, i) => (
          <Sequence key={`s${i}`} from={c.at} durationInFrames={90}>
            <Audio src={staticFile(`sfx/${c.file}.wav`)} volume={c.vol} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};
