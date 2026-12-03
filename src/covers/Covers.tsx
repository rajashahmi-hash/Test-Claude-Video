import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import '../fonts';

/**
 * Shopee / TikTok cover images (1080x1920 stills).
 * Shopee's profile grid centre-crops covers to ~3:4 (y 240-1680),
 * so the headline lives inside that window and away from the
 * bag icon (top-right) and view counter (bottom-left).
 */
type Line = {t: string; size: number; color?: string};
export type CoverProps = {
  bg: 'img' | 'split';
  img?: string;
  y: number;
  chip?: {t: string; color: string};
  lines: Line[];
  banner?: {t: string; color: string};
  darkTop?: boolean;
};

const STROKE: React.CSSProperties = {
  WebkitTextStroke: '6px rgba(0,0,0,0.92)',
  paintOrder: 'stroke fill',
  textShadow: '0 14px 40px rgba(0,0,0,0.65)',
};

export const Cover: React.FC<CoverProps> = ({bg, img, y, chip, lines, banner, darkTop = true}) => (
  <AbsoluteFill style={{background: '#06080c', fontFamily: 'Poppins'}}>
    {bg === 'img' && (
      <Img src={staticFile(`covers/${img}`)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.1) saturate(1.2) brightness(1.04)'}} />
    )}
    {bg === 'split' && (
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, #1a2433 0%, #05070a 80%)'}}>
        {[
          {src: 'dd_night.jpg', y: 820, label: 'MALAM', f: 'brightness(1.35) contrast(1.1) saturate(1.2)'},
          {src: 'dd_day.jpg', y: 1250, label: 'SIANG', f: 'contrast(1.1) saturate(1.25)'},
        ].map((p) => (
          <div key={p.src} style={{position: 'absolute', top: p.y, left: 60, width: 960, height: 400, borderRadius: 28, overflow: 'hidden', border: '3px solid rgba(255,255,255,0.25)', boxShadow: '0 20px 50px rgba(0,0,0,0.6)'}}>
            <Img src={staticFile(`covers/${p.src}`)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: p.f}} />
            <div style={{position: 'absolute', top: 16, left: 16, background: 'rgba(0,0,0,0.65)', color: 'white', fontWeight: 900, fontSize: 40, padding: '6px 20px', borderRadius: 14}}>{p.label}</div>
          </div>
        ))}
      </AbsoluteFill>
    )}
    {darkTop && (
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(0,0,0,0) ${y - 300}px, rgba(0,0,0,0.45) ${y - 60}px, rgba(0,0,0,0.45) ${y + 520}px, rgba(0,0,0,0) ${y + 760}px)`,
        }}
      />
    )}
    <div style={{position: 'absolute', top: y, left: 60, width: 960, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {chip && (
        <div style={{background: chip.color, color: '#0b0b0b', fontWeight: 900, fontSize: 40, letterSpacing: 4, padding: '8px 26px', borderRadius: 999, marginBottom: 18, boxShadow: '0 10px 30px rgba(0,0,0,0.4)'}}>
          {chip.t}
        </div>
      )}
      {lines.map((l, i) => (
        <div key={i} style={{fontWeight: 900, fontSize: l.size, lineHeight: 1.0, letterSpacing: -2, color: l.color ?? 'white', textAlign: 'center', whiteSpace: 'nowrap', marginBottom: 6, ...STROKE}}>
          {l.t}
        </div>
      ))}
      {banner && (
        <div style={{marginTop: 18, transform: 'rotate(-3deg)', background: banner.color, color: 'white', fontWeight: 900, fontSize: 70, padding: '10px 34px', borderRadius: 18, boxShadow: '0 16px 40px rgba(0,0,0,0.5)', whiteSpace: 'nowrap'}}>
          {banner.t}
        </div>
      )}
    </div>
  </AbsoluteFill>
);

const Y = '#FFD84A';
const RED = '#E5383B';
export const COVERS: Record<string, CoverProps> = {
  viltrox: {
    bg: 'img',
    img: 'viltrox.jpg',
    y: 330,
    chip: {t: 'VILTROX 50mm f1.4', color: Y},
    lines: [
      {t: 'LENS BAWAH', size: 120},
      {t: 'RM2000', size: 230, color: Y},
    ],
    banner: {t: 'BERBALOI KE TAK?', color: RED},
  },
  ugreen: {
    bg: 'img',
    img: 'ugreen.jpg',
    y: 330,
    chip: {t: 'UGREEN EARBUD', color: '#3BD671'},
    lines: [
      {t: 'EARBUD', size: 150},
      {t: 'RM30', size: 250, color: Y},
    ],
    banner: {t: 'BERBALOI KE TAK?', color: RED},
  },
  tnw: {
    bg: 'img',
    img: 'tnw.jpg',
    y: 330,
    chip: {t: 'TNW WIRELESS MIC', color: '#FF6A3D'},
    lines: [
      {t: 'MIC BAJET', size: 150},
      {t: 'BUANG NOISE?', size: 128, color: Y},
    ],
    banner: {t: 'DENGAR SENDIRI!', color: RED},
  },
  viva: {
    bg: 'img',
    img: 'viva.jpg',
    y: 760,
    chip: {t: 'DIY KERETA', color: '#FFB020'},
    lines: [
      {t: 'TUKAR BATERI', size: 124},
      {t: 'VIVA SENDIRI', size: 124, color: Y},
    ],
    banner: {t: 'SIAP 7 MINIT!', color: RED},
  },
  powerbank: {
    bg: 'img',
    img: 'powerbank.jpg',
    y: 300,
    chip: {t: 'UGREEN 200W POWER BANK', color: '#3BD671'},
    lines: [
      {t: 'POWER BANK', size: 128},
      {t: 'CAS LAPTOP?!', size: 118, color: Y},
    ],
    banner: {t: 'DAH PAKAI 2 TAHUN', color: RED},
  },
  charger: {
    bg: 'img',
    img: 'charger.jpg',
    y: 300,
    chip: {t: 'UGREEN 100W CHARGER', color: '#3BD671'},
    lines: [
      {t: 'CHARGER TAHAN', size: 110},
      {t: '2 TAHUN?!', size: 176, color: Y},
    ],
    banner: {t: '4 DEVICE SERENTAK', color: RED},
  },
  chair: {
    bg: 'img',
    img: 'chair.jpg',
    y: 1030,
    chip: {t: 'KERUSI ERGONOMIK', color: '#FF8A3D'},
    lines: [
      {t: 'BADAN 100KG,', size: 120},
      {t: 'SELESA KE?', size: 150, color: Y},
    ],
    banner: {t: 'BAWAH RM300!', color: RED},
  },
  bag: {
    bg: 'img',
    img: 'bag.jpg',
    y: 290,
    chip: {t: 'ULANZI BC08 SLING BAG', color: '#4FC3FF'},
    lines: [
      {t: 'SEMUA NI', size: 130},
      {t: 'MUAT 1 BEG?!', size: 128, color: Y},
    ],
    banner: {t: 'KAMERA • LENS • iPAD', color: RED},
  },
  drill: {
    bg: 'img',
    img: 'drill.jpg',
    y: 280,
    chip: {t: 'CORDLESS DRILL SET', color: '#FFB020'},
    lines: [
      {t: 'SET DRILL', size: 136},
      {t: 'BAWAH RM90?!', size: 124, color: Y},
    ],
    banner: {t: 'SIAP 2 BATERI', color: RED},
  },
  ddpai: {
    bg: 'split',
    y: 300,
    darkTop: false,
    chip: {t: 'DDPAI N1 DUAL', color: '#4FC3FF'},
    lines: [
      {t: 'DASHCAM BAJET', size: 118},
      {t: 'MALAM TERANG?', size: 118, color: Y},
    ],
  },
};
