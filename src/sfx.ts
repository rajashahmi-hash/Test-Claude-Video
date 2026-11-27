import {TOTAL, segByTag, wordAt} from './data';

export type Cue = {at: number; file: string; vol: number};

const s = segByTag;
const cues: Cue[] = [];
const add = (at: number, file: string, vol: number) => cues.push({at: Math.round(at), file, vol});

// HOOK — boom on frame 0, cha-ching on the price, hit on the question
add(0, 'impact', 0.55);
add(wordAt('hook', 'RM').s - 2, 'chaching', 0.32);
add(wordAt('hook', 'RM').e + 4, 'impact_soft', 0.4);

// TITLE CARD
add(s('title').start - 4, 'whoosh_a', 0.45);
add(s('title').start + 14, 'pop', 0.3);
add(s('title').start + 20, 'pop', 0.3);
add(s('title').start + 26, 'chaching', 0.22);

// UNBOXING
add(s('unbox').start + 40, 'k_select_002', 0.4);
add(s('ramp0').start - 3, 'whoosh_b', 0.45);
add(s('gift').start + 2, 'sparkle', 0.4);
add(s('gift').start + 4, 'k_maximize_006', 0.35);
add(s('ramp').start - 3, 'whoosh_a', 0.42);
add(s('ramp2').start - 3, 'whoosh_b', 0.42);
add(s('reveal').start - 12, 'swoosh_down', 0.35);
add(s('reveal').start, 'impact_soft', 0.4);
add(s('reveal').start + 2, 'sparkle', 0.32);
add(wordAt('heavy', 'berat').s, 'warn', 0.3);

// AF TEST
add(s('body').start - 4, 'whoosh_a', 0.4);
add(s('body').start + 4, 'k_click_002', 0.45);
add(s('body').start + 14, 'pop', 0.3);
const three = wordAt('shutter', '3');
add(three.e + 1, 'shutter', 0.7);
add(three.e + 8, 'shutter', 0.55);
add(s('afgood').start + 30, 'k_confirmation_002', 0.4);

// VERDICT scorecard
add(s('v_sharp').start - 4, 'whoosh_long', 0.38);
add(s('v_sharp').start + 4, 'ding', 0.3);
add(wordAt('v_sharp', 'sharp').s, 'ding', 0.3);
add(s('v_bokeh').start + 2, 'ding_hi', 0.3);
add(wordAt('v_heavy', 'berat').s, 'warn', 0.32);

// BERBALOI stamp — riser builds into the slam
const worth = wordAt('worth', 'berbaloi');
add(worth.s - 44, 'riser', 0.3);
add(worth.s - 1, 'impact', 0.62);

// RECO + CTA
add(s('reco').start + 4, 'pop', 0.35);
add(s('reco').start + 6, 'ding_hi', 0.25);
add(wordAt('cta', 'link').s - 6, 'k_click_002', 0.45);
add(wordAt('cta', 'link').s - 4, 'pop', 0.3);

// END CARD
add(TOTAL - 4, 'whoosh_long', 0.35);
add(TOTAL + 8, 'pop', 0.3);

export const SFX_CUES = cues.filter((c) => c.at >= 0);
