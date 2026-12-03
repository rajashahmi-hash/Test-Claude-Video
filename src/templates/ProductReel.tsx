import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Edl, EdlJson, END_CARD, makeEdl} from '../engine/edl';
import {Cue, ReelBase} from '../engine/Reel';
import {Badge, Check, Checklist, Chip, CtaLink, EndCard, Headphones, HookTitle, MicIcon, Minus, Plug, SpeedBadge, Stamp, TitleCard, Warn, YELLOW} from '../engine/ui';
import {CheckPill, PillRow, Slam, TypeLabel} from '../engine/graphics';
import {Cover, CoverProps} from '../covers/Covers';
import {Anchor, Color, Graphic, IconSpec, ProductConfig, SfxCue} from './types';

/*
 * Generic config-driven product video.
 * Everything below delegates to the existing engine: ReelBase (cuts, zoom, grade,
 * music ducking, voice, ambient, SFX playback), Captions (via ReelBase), ui.tsx and
 * graphics.tsx components, and the Cover component. This file only maps JSON to props.
 */

const TOKENS: Record<string, string> = {$yellow: YELLOW, $green: '#2EE59D', $red: '#E5383B'};

/** Default cues per graphic kind (offsets relative to the graphic's `from`). Override with `sfx`. */
const DEFAULT_SFX: Record<Graphic['kind'], {file: string; vol: number; offset?: number}[]> = {
  pill: [{file: 'pop', vol: 0.24}],
  pillRow: [],
  slam: [{file: 'impact', vol: 0.46, offset: -1}],
  stamp: [
    {file: 'riser', vol: 0.2, offset: -43},
    {file: 'impact', vol: 0.42},
  ],
  typeLabel: [],
  speedBadge: [],
  ctaLink: [{file: 'k_click_002', vol: 0.38}],
  endCard: [
    {file: 'whoosh_long', vol: 0.3, offset: -4},
    {file: 'pop', vol: 0.26, offset: 8},
  ],
  hookTitle: [],
  titleCard: [
    {file: 'pop', vol: 0.3, offset: 14},
    {file: 'pop', vol: 0.3, offset: 20},
    {file: 'pop', vol: 0.3, offset: 26},
  ],
  checklist: [],
  badge: [{file: 'pop', vol: 0.3}],
};
const DEFAULT_ITEM_SFX: Partial<Record<Graphic['kind'], {file: string; vol: number}>> = {
  pillRow: {file: 'pop', vol: 0.26},
  checklist: {file: 'ding', vol: 0.26},
};

export type BuiltProduct = {id: string; cfg: ProductConfig; edl: Edl; frames: number; Comp: React.FC; CoverComp: React.FC};

export const makeProductReel = (cfg: ProductConfig, edlJson: EdlJson): BuiltProduct => {
  const edl = makeEdl(edlJson);
  const accent = cfg.style.accent;
  const color = (c: Color | undefined, fallback: string) => (c === undefined ? fallback : c === '$accent' ? accent : TOKENS[c] ?? c);

  // ---------- anchors (same grammar as scripts/build_product.py) ----------
  const at = (a: Anchor): number => {
    let ref = a;
    let offset = 0;
    if (typeof a === 'object') {
      ref = a.at;
      offset = a.offset ?? 0;
    }
    if (typeof ref === 'number') return ref + offset;
    if (ref === 'total') return edl.total + offset;
    const [kind, tag, prefix] = (ref as string).split(':');
    if (kind === 'start') return edl.seg(tag).start + offset;
    if (kind === 'end') return edl.end(tag) + offset;
    const w = edl.word(tag, prefix);
    return (kind === 'word' ? w.s : w.e) + offset;
  };
  const startOf = (g: Graphic): number => {
    switch (g.kind) {
      case 'pillRow':
        return at(g.items[0].at);
      case 'hookTitle':
        return 0;
      case 'speedBadge':
        return edl.seg(g.segment).start;
      case 'endCard':
        return edl.total;
      default:
        return at(g.from);
    }
  };

  // ---------- SFX ----------
  const cues: Cue[] = [];
  const add = (frame: number, file: string, vol: number) => cues.push({at: Math.round(frame), file, vol});
  for (const c of cfg.sfx ?? []) add(at(c.at) + (c.offset ?? 0), c.file, c.vol);
  for (const g of cfg.graphics) {
    const base = startOf(g);
    const list: SfxCue[] = g.sfx ?? DEFAULT_SFX[g.kind];
    for (const c of list) add((c.at !== undefined ? at(c.at) : base) + (c.offset ?? 0), c.file, c.vol);
    const itemSfx = 'itemSfx' in g && g.itemSfx !== undefined ? g.itemSfx : DEFAULT_ITEM_SFX[g.kind];
    if (itemSfx) {
      if (g.kind === 'pillRow') for (const it of g.items) add(at(it.at), itemSfx.file, itemSfx.vol);
      if (g.kind === 'checklist') for (const r of g.rows) add(at(r.at), itemSfx.file, itemSfx.vol);
    }
  }
  cues.sort((a, b) => a.at - b.at);

  // ---------- graphics ----------
  const icon = (i?: 'check' | 'warn' | 'minus') => (i === 'warn' ? <Warn /> : i === 'minus' ? <Minus /> : <Check />);
  /** Named icon -> existing ui.tsx icon component; unset size/colour keep the component's own defaults. */
  const namedIcon = (spec: IconSpec): React.ReactNode => {
    const c = spec.color === undefined ? undefined : color(spec.color, accent);
    switch (spec.name) {
      case 'check':
        return <Check size={spec.size} color={c} />;
      case 'warn':
        return <Warn size={spec.size} />;
      case 'minus':
        return <Minus size={spec.size} />;
      case 'mic':
        return <MicIcon size={spec.size} color={c} />;
      case 'headphones':
        return <Headphones size={spec.size} color={c} />;
      case 'plug':
        return <Plug size={spec.size} color={c} />;
    }
  };
  const renderGraphic = (g: Graphic, i: number): React.ReactNode => {
    switch (g.kind) {
      case 'pill':
        return <CheckPill key={i} from={at(g.from)} to={at(g.to)} accent={accent} text={g.text} check={g.check} y={g.y} />;
      case 'pillRow':
        return <PillRow key={i} to={at(g.to)} accent={accent} y={g.y} items={g.items.map((it) => ({at: at(it.at), t: it.text}))} />;
      case 'slam':
        return <Slam key={i} from={at(g.from)} to={at(g.to)} text={g.text} y={g.y} size={g.size} color={color(g.color, YELLOW)} />;
      case 'stamp':
        return (
          <Stamp
            key={i}
            from={at(g.from)}
            to={at(g.to)}
            text={g.text}
            size={g.size}
            color={color(g.color, accent)}
            y={g.y}
            sub={g.sub ? <Chip style={{fontSize: 40}}>{g.sub}</Chip> : undefined}
          />
        );
      case 'typeLabel':
        return <TypeLabel key={i} from={at(g.from)} to={at(g.to)} accent={accent} text={g.text} y={g.y} />;
      case 'speedBadge':
        return <SpeedBadge key={i} seg={edl.seg(g.segment)} />;
      case 'ctaLink':
        return <CtaLink key={i} from={at(g.from)} to={g.to !== undefined ? at(g.to) : edl.total} accent={accent} text={g.text} />;
      case 'endCard':
        return <EndCard key={i} at={edl.total} accent={accent} line={g.line} />;
      case 'hookTitle':
        return (
          <HookTitle
            key={i}
            to={at(g.to)}
            y={g.y}
            lines={g.lines.map((l) => ({text: l.text, at: at(l.at), size: l.size, color: l.color ? color(l.color, 'white') : undefined}))}
            banner={g.banner ? {text: g.banner.text, at: at(g.banner.at), color: color(g.banner.color, '#E5383B')} : undefined}
          />
        );
      case 'titleCard':
        return <TitleCard key={i} from={at(g.from)} to={at(g.to)} brand={g.brand} name={<>{g.name}</>} chips={g.chips} accent={accent} />;
      case 'checklist':
        return (
          <Checklist
            key={i}
            from={at(g.from)}
            to={at(g.to)}
            title={g.title}
            accent={accent}
            width={g.width}
            icon={g.icon ? namedIcon(g.icon) : undefined}
            rows={g.rows.map((r) => ({at: at(r.at), txt: r.text, icon: icon(r.icon)}))}
          />
        );
      case 'badge': {
        // Same markup as the hand-written products: <Badge><Chip style>{icon} {text}</Chip></Badge>
        const style: React.CSSProperties = {};
        if (g.size !== undefined) style.fontSize = g.size;
        if (g.padding !== undefined) style.padding = g.padding;
        const iconEl = g.icon ? namedIcon(g.icon) : null;
        const body = g.parts
          ? g.parts.map((pt, k) =>
              typeof pt === 'string' ? <React.Fragment key={k}>{pt}</React.Fragment> : <span key={k} style={{color: color(pt.color, accent)}}>{pt.text}</span>,
            )
          : iconEl
            ? ` ${g.text ?? ''}`
            : g.text;
        return (
          <Badge key={i} from={at(g.from)} to={at(g.to)} y={g.y} rot={g.rot}>
            <Chip style={Object.keys(style).length ? style : undefined}>
              {iconEl}
              {body}
            </Chip>
          </Badge>
        );
      }
    }
  };
  const overlays = <AbsoluteFill>{cfg.graphics.map(renderGraphic)}</AbsoluteFill>;

  // ---------- engine props ----------
  const clipId = (alias: string) => {
    const id = cfg.clips[alias];
    if (!id) throw new Error(`${cfg.id}: unknown clip alias ${alias}`);
    return id;
  };
  const captionY = Object.fromEntries(cfg.segments.map((s) => [s.tag, s.captionY ?? cfg.layout.captionY]));
  const hideCaptions = cfg.segments.filter((s) => s.showCaption === false).map((s) => s.tag);
  const musicByTag =
    cfg.audio.musicDefault === undefined && !cfg.audio.musicBySegment
      ? undefined
      : {
          ...(cfg.audio.musicDefault === undefined ? {} : Object.fromEntries(edl.segs.map((s) => [s.tag, cfg.audio.musicDefault as number]))),
          ...(cfg.audio.musicBySegment ?? {}),
        };
  const zooms = (cfg.edit.zooms ?? []).map((z) => ({at: at(z.from), to: at(z.to), scale: z.scale, ox: z.ox, oy: z.oy}));
  const coverFrames = cfg.edit.coverFrames ?? 9;
  const coverProps: CoverProps = {
    bg: 'img',
    img: cfg.cover.image.replace(/^covers\//, ''),
    y: cfg.cover.y,
    chip: cfg.cover.chip ? {t: cfg.cover.chip.text, color: color(cfg.cover.chip.color, accent)} : undefined,
    lines: cfg.cover.lines.map((l) => ({t: l.text, size: l.size, color: l.color ? color(l.color, 'white') : undefined})),
    banner: cfg.cover.banner ? {t: cfg.cover.banner.text, color: color(cfg.cover.banner.color, '#E5383B')} : undefined,
  };

  const Body: React.FC = () => (
    <ReelBase
      edl={edl}
      overlays={overlays}
      cues={cues}
      music={cfg.audio.music}
      accent={accent}
      endShot={{clip: clipId(cfg.edit.endShot.clip), from: cfg.edit.endShot.from}}
      grade={cfg.style.grade}
      zooms={zooms}
      hideCaptions={hideCaptions}
      captionMaxChars={cfg.style.captionMaxChars}
      captionY={captionY}
      musicByTag={musicByTag}
      ambVolume={cfg.audio.ambVolume}
      landscape={(cfg.source?.landscape ?? []).map(clipId)}
      flashTags={cfg.edit.flashSegments}
      extraFlashes={(cfg.edit.extraFlashes ?? []).map(at)}
    />
  );

  const Comp: React.FC = () => (
    <AbsoluteFill>
      {coverFrames > 0 && (
        <Sequence durationInFrames={coverFrames}>
          <Cover {...coverProps} />
        </Sequence>
      )}
      <Sequence from={coverFrames}>
        <Body />
      </Sequence>
    </AbsoluteFill>
  );
  const CoverComp: React.FC = () => <Cover {...coverProps} />;

  return {id: cfg.id, cfg, edl, frames: coverFrames + edl.total + END_CARD, Comp, CoverComp};
};
