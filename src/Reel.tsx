import React, {useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  Easing,
} from 'remotion';
import './fonts';
import {Captions} from './Captions';
import {Overlays} from './Overlays';
import {SFX_CUES} from './sfx';


export {SEGS, TOTAL, END_CARD, segByTag} from './data';
import {SEGS, TOTAL, END_CARD, segByTag} from './data';

const footage = (c: string) => staticFile(`footage/${c}.mp4`);
const voice = (c: string) => staticFile(`voice/${c}.wav`);

// subtle grade: a touch of contrast + warmth, keeps skin/wood natural
const GRADE = 'contrast(1.07) saturate(1.12) brightness(1.02)';

/** Video layer with punch-in (hides jump cuts) and a slow push. */
const Shot: React.FC<{
  clip: string;
  trim: number;
  dur: number;
  zoom: number;
  rate?: number;
}> = ({clip, trim, dur, zoom, rate = 1}) => {
  const f = useCurrentFrame();
  const push = interpolate(f, [0, dur], [0, 0.025], {extrapolateRight: 'clamp'});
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

const VideoTrack: React.FC = () => {
  let k = 0;
  const out: React.ReactNode[] = [];
  for (const s of SEGS) {
    if (s.kind === 'broll') {
      out.push(
        <Sequence key={`b${s.start}`} from={s.start} durationInFrames={s.dur}>
          <Shot clip={s.clip} trim={s.from_!} dur={s.dur} zoom={1.04} rate={s.speed} />
        </Sequence>,
      );
      continue;
    }
    for (const p of s.pieces!) {
      const zoom = k++ % 2 === 0 ? 1.0 : 1.09;
      const vClip = s.videoClip ?? s.clip;
      const trim = s.videoClip ? s.videoFrom! + (p.start - s.start) : p.src;
      out.push(
        <Sequence key={`v${p.start}`} from={p.start} durationInFrames={p.dur}>
          <Shot clip={vClip} trim={trim} dur={p.dur} zoom={zoom} />
        </Sequence>,
      );
    }
  }
  // end card: lens b-roll continues under the follow card
  out.push(
    <Sequence key="end" from={TOTAL} durationInFrames={END_CARD}>
      <Shot clip="20261127_150417" trim={Math.round(4.2 * 30)} dur={END_CARD} zoom={1.05} />
    </Sequence>,
  );
  return <>{out}</>;
};

const VoiceTrack: React.FC = () => (
  <>
    {SEGS.filter((s) => s.kind === 'talk').flatMap((s) =>
      s.pieces!.map((p) => (
        <Sequence key={`a${p.start}`} from={p.start} durationInFrames={p.dur}>
          <Audio src={voice(s.clip)} trimBefore={p.src} volume={1} />
        </Sequence>
      )),
    )}
  </>
);

/** Music: low under speech, lifts in speech-free b-roll, fades at end. */
const Music: React.FC = () => {
  const curve = useMemo(() => {
    const n = TOTAL + END_CARD;
    const target = new Array(n).fill(0.085);
    for (const s of SEGS)
      if (s.kind === 'broll') for (let i = s.start; i < s.start + s.dur; i++) target[i] = 0.32;
    for (let i = TOTAL; i < n; i++) target[i] = 0.3;
    // smooth (~0.3 s) so the ducking breathes instead of jumping
    const sm: number[] = [];
    const W = 9;
    for (let i = 0; i < n; i++) {
      let a = 0;
      let c = 0;
      for (let j = i - W; j <= i + W; j++) if (j >= 0 && j < n) (a += target[j]), c++;
      sm.push(a / c);
    }
    return sm;
  }, []);
  return (
    <Audio
      src={staticFile('music/bgm.mp3')}
      trimBefore={0}
      volume={(f) => {
        const v = curve[Math.min(f, curve.length - 1)];
        const fadeIn = interpolate(f, [0, 6], [0, 1], {extrapolateRight: 'clamp'});
        const fadeOut = interpolate(f, [TOTAL + END_CARD - 30, TOTAL + END_CARD], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return v * fadeIn * fadeOut;
      }}
    />
  );
};

const SfxTrack: React.FC = () => (
  <>
    {SFX_CUES.map((c, i) => (
      <Sequence key={i} from={Math.max(0, c.at)} durationInFrames={90}>
        <Audio src={staticFile(`sfx/${c.file}.wav`)} volume={c.vol} />
      </Sequence>
    ))}
  </>
);

/** Quick white flash + zoom kick on section changes. */
const Flashes: React.FC = () => {
  const f = useCurrentFrame();
  const marks = ['title', 'ramp0', 'reveal', 'body', 'v_sharp', 'worth'].map((t) => segByTag(t).start);
  const shutter = segByTag('shutter');
  const sw = shutter.words!.find((w) => w.w.startsWith('3'))!;
  const flashes = [...marks.map((m) => ({at: m, a: 0.35})), {at: sw.e + 2, a: 0.9}, {at: sw.e + 9, a: 0.6}];
  let op = 0;
  for (const m of flashes) {
    const d = f - m.at;
    if (d >= 0 && d < 8) op = Math.max(op, m.a * interpolate(d, [0, 8], [1, 0], {easing: Easing.out(Easing.quad)}));
  }
  return <AbsoluteFill style={{background: 'white', opacity: op, pointerEvents: 'none'}} />;
};

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        'radial-gradient(ellipse 85% 70% at 50% 58%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%),' +
        'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.0) 38%)',
    }}
  />
);

export const Reel: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: 'black', fontFamily: 'Poppins'}}>
      <VideoTrack />
      <Vignette />
      <Overlays />
      <Captions />
      <Flashes />
      <VoiceTrack />
      <Music />
      <SfxTrack />
    </AbsoluteFill>
  );
};
