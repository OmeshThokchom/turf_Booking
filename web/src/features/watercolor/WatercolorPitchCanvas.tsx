import { useEffect, useRef } from 'react';

export type WatercolorMood = 'morning' | 'golden' | 'floodlights';

interface MoodPalette {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  skyAlpha: number;
  sunOrMoon: string;
  farHill: string;
  nearHill: string;
  mist: string;
  mistAlpha: number;
  turfLight: string;
  turfMid: string;
  turfShade: string;
  foliageLight: string;
  foliageDeep: string;
  ink: string;
  umber: string;
  beamColor: string;
  beamAlpha: number;
  lampGlow: number;
  starsAlpha: number;
  birdsAlpha: number;
  houseLightsAlpha: number;
  nightVeilAlpha: number;
  accent: string;
  caption: string;
}

export const WATERCOLOR_MOODS: Record<WatercolorMood, MoodPalette> = {
  morning: {
    skyTop: '#9ec8de',
    skyMid: '#d9eae6',
    skyBot: '#f4efe2',
    skyAlpha: 0.84,
    sunOrMoon: '#f0be59',
    farHill: '#8caea8',
    nearHill: '#5f8b67',
    mist: '#f6f2e7',
    mistAlpha: 0.78,
    turfLight: '#8ab87a',
    turfMid: '#4f8f5e',
    turfShade: '#346c47',
    foliageLight: '#76a164',
    foliageDeep: '#446d49',
    ink: '#24201b',
    umber: '#625648',
    beamColor: '#fff0bd',
    beamAlpha: 0.0,
    lampGlow: 0.0,
    starsAlpha: 0.0,
    birdsAlpha: 0.85,
    houseLightsAlpha: 0.0,
    nightVeilAlpha: 0.0,
    accent: '#c8442a',
    caption: '06:30 · Crisp morning mist, birds & floodlights off',
  },
  golden: {
    skyTop: '#c95c34',
    skyMid: '#eb9d52',
    skyBot: '#f5d69b',
    skyAlpha: 0.9,
    sunOrMoon: '#e85a2a',
    farHill: '#8c695a',
    nearHill: '#635d42',
    mist: '#f6d4a0',
    mistAlpha: 0.42,
    turfLight: '#97a658',
    turfMid: '#567a44',
    turfShade: '#335231',
    foliageLight: '#9b8347',
    foliageDeep: '#4b4e33',
    ink: '#281c15',
    umber: '#6b4a36',
    beamColor: '#ffc86b',
    beamAlpha: 0.0,
    lampGlow: 0.0,
    starsAlpha: 0.0,
    birdsAlpha: 0.35,
    houseLightsAlpha: 0.35,
    nightVeilAlpha: 0.05,
    accent: '#c8442a',
    caption: '17:20 · Sunset over the valley hills, warm dusk glow',
  },
  floodlights: {
    skyTop: '#16233a',
    skyMid: '#263a57',
    skyBot: '#3c506b',
    skyAlpha: 0.95,
    sunOrMoon: '#f5f0e1',
    farHill: '#253548',
    nearHill: '#1d2e33',
    mist: '#2a3c52',
    mistAlpha: 0.25,
    turfLight: '#5a9c6d',
    turfMid: '#2f7a4f',
    turfShade: '#1c4d35',
    foliageLight: '#28453c',
    foliageDeep: '#162826',
    ink: '#15181c',
    umber: '#31373d',
    beamColor: '#fff1b5',
    beamAlpha: 0.56,
    lampGlow: 1.0,
    starsAlpha: 0.95,
    birdsAlpha: 0.0,
    houseLightsAlpha: 0.95,
    nightVeilAlpha: 0.38,
    accent: '#c8442a',
    caption: '19:45 · Starry valley night & 4-tower LED floodlights ON',
  },
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x) * (1 - x);
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(a: string, b: string, t: number): string {
  const k = clamp01(t);
  const [r1, g1, b1] = parseHex(a);
  const [r2, g2, b2] = parseHex(b);
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const bl = Math.round(b1 + (b2 - b1) * k);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function lerpPalette(a: MoodPalette, b: MoodPalette, t: number): MoodPalette {
  const k = clamp01(t);
  if (k <= 0.001) return a;
  if (k >= 0.999) return b;
  const lerpNum = (x: number, y: number) => x + (y - x) * k;
  return {
    skyTop: lerpHex(a.skyTop, b.skyTop, k),
    skyMid: lerpHex(a.skyMid, b.skyMid, k),
    skyBot: lerpHex(a.skyBot, b.skyBot, k),
    skyAlpha: lerpNum(a.skyAlpha, b.skyAlpha),
    sunOrMoon: lerpHex(a.sunOrMoon, b.sunOrMoon, k),
    farHill: lerpHex(a.farHill, b.farHill, k),
    nearHill: lerpHex(a.nearHill, b.nearHill, k),
    mist: lerpHex(a.mist, b.mist, k),
    mistAlpha: lerpNum(a.mistAlpha, b.mistAlpha),
    turfLight: lerpHex(a.turfLight, b.turfLight, k),
    turfMid: lerpHex(a.turfMid, b.turfMid, k),
    turfShade: lerpHex(a.turfShade, b.turfShade, k),
    foliageLight: lerpHex(a.foliageLight, b.foliageLight, k),
    foliageDeep: lerpHex(a.foliageDeep, b.foliageDeep, k),
    ink: lerpHex(a.ink, b.ink, k),
    umber: lerpHex(a.umber, b.umber, k),
    beamColor: lerpHex(a.beamColor, b.beamColor, k),
    beamAlpha: lerpNum(a.beamAlpha, b.beamAlpha),
    lampGlow: lerpNum(a.lampGlow, b.lampGlow),
    starsAlpha: lerpNum(a.starsAlpha, b.starsAlpha),
    birdsAlpha: lerpNum(a.birdsAlpha, b.birdsAlpha),
    houseLightsAlpha: lerpNum(a.houseLightsAlpha, b.houseLightsAlpha),
    nightVeilAlpha: lerpNum(a.nightVeilAlpha, b.nightVeilAlpha),
    accent: lerpHex(a.accent, b.accent, k),
    caption: b.caption,
  };
}

const MOOD_ORB_POS: Record<WatercolorMood, { xFrac: number; yFrac: number }> = {
  morning: { xFrac: 0.77, yFrac: 0.22 },
  golden: { xFrac: 0.64, yFrac: 0.31 },
  floodlights: { xFrac: 0.83, yFrac: 0.17 },
};

/**
 * Draws an expressive mobile-game style watercolor-pencil scratching & wet brush
 * redraw sweep across the canvas as the time-of-day mood transitions live.
 */
function drawMoodScratchSweep(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rawT: number,
  targetPal: MoodPalette,
  compact: boolean,
  nonce: number
) {
  if (rawT <= 0.001 || rawT >= 0.999) return;

  // Envelope: crisp ramp in, full expressive scratch mid-sweep, gentle dissolve out
  const envelope = Math.sin(clamp01(rawT) * Math.PI);
  const sweepProg = easeOutCubic(rawT);
  const startX = compact ? -w * 0.1 : w * 0.28;
  const endX = w * 1.12;
  const frontX = startX + (endX - startX) * sweepProg;
  const bandW = compact ? w * 0.28 : w * 0.22;

  const rand = mulberry32(nonce * 97 + 1337);

  ctx.save();

  // 1. Broad diagonal wet watercolor brush ribbons sweeping the new pigment across
  const ribbonCount = compact ? 5 : 7;
  for (let i = 0; i < ribbonCount; i++) {
    const rowY = h * (0.14 + (i / (ribbonCount - 1)) * 0.72);
    const localDelay = (i % 3) * 0.06;
    const localP = clamp01((rawT - localDelay) / (1 - localDelay));
    const rx = startX + (endX - startX) * easeOutCubic(localP);
    const len = bandW * (0.75 + rand() * 0.55);
    const tilt = -22 - rand() * 24;
    const strokeAlpha = envelope * (0.22 + (i % 2) * 0.09);
    const col = i < 2 ? targetPal.skyTop : i < 4 ? targetPal.beamColor : targetPal.turfMid;

    drawBrushStroke(
      ctx,
      [
        [rx - len, rowY - tilt],
        [rx - len * 0.45, rowY - tilt * 0.35 + (rand() - 0.5) * 14],
        [rx, rowY + tilt * 0.3],
      ],
      compact ? 16 : 24,
      col,
      strokeAlpha,
      clamp01(localP * 1.35),
      nonce * 31 + i * 17,
      5
    );
  }

  // 2. Expressive rapid diagonal graphite / sepia pencil scratching strokes along the moving front
  const scratchCount = compact ? 12 : 18;
  ctx.lineCap = 'round';
  for (let s = 0; s < scratchCount; s++) {
    const sy = h * (0.12 + rand() * 0.76);
    const phase = s * 1.37 + rawT * 18;
    const jitterX = (rand() - 0.5) * bandW * 0.95 + Math.sin(phase) * 16;
    const sx = frontX + jitterX;
    const scratchLen = (compact ? 26 : 44) * (0.55 + 0.45 * Math.abs(Math.sin(phase * 0.7)));
    const angle = -0.68 + (rand() - 0.5) * 0.34; // Sketchy ~-38 deg artist cross-hatch angle
    const dx = Math.cos(angle) * scratchLen;
    const dy = Math.sin(angle) * scratchLen;

    // Back-and-forth zig-zag pencil scratch gesture
    const zig = (rand() - 0.5) * 7;
    ctx.strokeStyle = s % 4 === 0 ? targetPal.accent : s % 2 === 0 ? targetPal.ink : targetPal.umber;
    ctx.globalAlpha = envelope * (0.16 + rand() * 0.24);
    ctx.lineWidth = s % 3 === 0 ? 1.5 : 0.95;
    ctx.beginPath();
    ctx.moveTo(sx - dx * 0.5, sy - dy * 0.5);
    ctx.lineTo(sx + dx * 0.5, sy + dy * 0.5);
    ctx.lineTo(sx - dx * 0.25 + zig, sy - dy * 0.25 + 6);
    ctx.lineTo(sx + dx * 0.4 + zig, sy + dy * 0.4 + 5);
    ctx.stroke();
  }

  // 3. Delicate flying wet pigment droplets popping near the brush front
  const dropCount = compact ? 8 : 14;
  for (let d = 0; d < dropCount; d++) {
    const dx = frontX + (rand() - 0.65) * bandW;
    const dy = h * (0.14 + rand() * 0.72);
    const dr = 1.2 + rand() * 2.6;
    ctx.fillStyle = d % 3 === 0 ? targetPal.sunOrMoon : d % 2 === 0 ? targetPal.turfMid : targetPal.skyTop;
    ctx.globalAlpha = envelope * (0.35 + rand() * 0.3);
    ctx.beginPath();
    ctx.arc(dx, dy, dr * envelope, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Generates an offscreen warm cotton paper sheet with fine tooth,
 * thousands of short curved fibres, and gentle vignette.
 */
function buildPaperCanvas(w: number, h: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Base warm cotton paper (#f4efe2)
  ctx.fillStyle = '#f4efe2';
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(202607);

  // Subtle multi-scale pigment clouding in warm ivory/ochre (±3%)
  for (let i = 0; i < 42; i++) {
    const cx = rand() * w;
    const cy = rand() * h;
    const r = (0.14 + rand() * 0.25) * Math.max(w, h);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const warm = i % 2 === 0 ? 'rgba(218, 205, 178, 0.09)' : 'rgba(255, 252, 244, 0.14)';
    grad.addColorStop(0, warm);
    grad.addColorStop(1, 'rgba(244, 239, 226, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Curved short cotton fibres
  const fibreCount = Math.min(1800, Math.floor((w * h) / 380));
  ctx.lineWidth = 0.7;
  for (let i = 0; i < fibreCount; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 4 + rand() * 11;
    const ang = rand() * Math.PI * 2;
    const bend = (rand() - 0.5) * 4;
    const mx = x + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend;
    const my = y + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;

    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(130, 114, 92, 0.07)' : 'rgba(255, 250, 238, 0.18)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
  }

  // Soft cotton-edge vignette
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.46,
    Math.min(w, h) * 0.34,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.76
  );
  vig.addColorStop(0, 'rgba(244, 239, 226, 0)');
  vig.addColorStop(1, 'rgba(206, 193, 168, 0.24)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  return off;
}

/**
 * 3-pass jittered translucent polygon wash: edges naturally darken where passes disagree.
 */
function drawWashPoly(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  color: string,
  alpha: number,
  jitterPx: number,
  seed: number
) {
  if (points.length < 3 || alpha <= 0.002) return;
  const rand = mulberry32(seed);
  ctx.save();
  ctx.fillStyle = color;

  for (let pass = 0; pass < 3; pass++) {
    ctx.globalAlpha = alpha * (0.34 + pass * 0.06);
    ctx.beginPath();
    points.forEach(([x, y], idx) => {
      const jx = x + (rand() - 0.5) * jitterPx * (1 + pass * 0.35);
      const jy = y + (rand() - 0.5) * jitterPx * (1 + pass * 0.35);
      if (idx === 0) ctx.moveTo(jx, jy);
      else ctx.lineTo(jx, jy);
    });
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Watercolor brush stroke with variable width, ±22% roughness,
 * translucent body wash, and flying-white bristle tracks.
 */
function drawBrushStroke(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  width: number,
  color: string,
  alpha: number,
  progress: number,
  seed: number,
  bristles = 5
) {
  const p = clamp01(progress);
  if (p <= 0.01 || pts.length < 2) return;

  const rand = mulberry32(seed);
  const segCount = pts.length - 1;
  const maxFloat = segCount * p;
  const fullSegs = Math.floor(maxFloat);
  const frac = maxFloat - fullSegs;

  const activePts: Array<[number, number]> = pts.slice(0, fullSegs + 1);
  if (fullSegs < segCount && frac > 0.001) {
    const [x0, y0] = pts[fullSegs];
    const [x1, y1] = pts[fullSegs + 1];
    activePts.push([x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac]);
  }
  if (activePts.length < 2) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Primary translucent ribbon wash
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha * 0.54;
  ctx.lineWidth = width;
  ctx.beginPath();
  activePts.forEach(([x, y], idx) => {
    const j = (rand() - 0.5) * width * 0.16;
    if (idx === 0) ctx.moveTo(x + j, y + j * 0.6);
    else ctx.lineTo(x + j, y + j * 0.6);
  });
  ctx.stroke();

  // Individual flying-white bristle tracks (broken dashes, staggered early endings)
  for (let b = 0; b < bristles; b++) {
    const offsetFrac = (b / Math.max(1, bristles - 1) - 0.5) * 0.85;
    const earlyEnd = 0.68 + rand() * 0.32;
    const bLen = Math.max(2, Math.floor(activePts.length * earlyEnd));
    const dashA = 8 + rand() * 22;
    const dashB = 3 + rand() * 10;

    ctx.globalAlpha = alpha * (0.32 + rand() * 0.45);
    ctx.lineWidth = Math.max(0.8, width * (0.12 + rand() * 0.14));
    ctx.setLineDash([dashA, dashB]);
    ctx.beginPath();
    for (let i = 0; i < bLen; i++) {
      const [x, y] = activePts[i];
      const next = activePts[Math.min(i + 1, activePts.length - 1)];
      const dx = next[0] - x;
      const dy = next[1] - y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const off = offsetFrac * width + (rand() - 0.5) * width * 0.14;
      const px = x + nx * off;
      const py = y + ny * off;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.setLineDash([]);
  ctx.restore();
}

function drawTreeClump(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  pal: MoodPalette,
  progress: number,
  sway: number,
  seed: number
) {
  const p = clamp01(progress);
  if (p <= 0.01) return;
  const rand = mulberry32(seed);

  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, sway, 1, 0, 0);

  // Trunk first (structure before detail)
  const trunkP = smoothstep(0, 0.42, p);
  drawBrushStroke(
    ctx,
    [
      [0, 0],
      [(rand() - 0.5) * 4 * scale, -14 * scale],
      [(rand() - 0.5) * 6 * scale, -28 * scale],
    ],
    3.6 * scale,
    pal.umber,
    0.72,
    trunkP,
    seed + 1,
    3
  );

  // Leafy watercolor blobs
  const leafP = easeOutCubic(smoothstep(0.28, 1, p));
  if (leafP > 0.02) {
    const blobs = 5;
    for (let i = 0; i < blobs; i++) {
      const bx = (rand() - 0.5) * 26 * scale;
      const by = (-24 - rand() * 18) * scale;
      const br = (9 + rand() * 9) * scale * leafP;
      const poly: Array<[number, number]> = [];
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const rr = br * (0.78 + rand() * 0.36);
        poly.push([bx + Math.cos(a) * rr, by + Math.sin(a) * rr]);
      }
      drawWashPoly(
        ctx,
        poly,
        i % 2 === 0 ? pal.foliageLight : pal.foliageDeep,
        0.52 * leafP,
        2.5 * scale,
        seed + 20 + i * 7
      );
    }
  }

  ctx.restore();
}

interface PlayerActor {
  id: number;
  team: 'home' | 'away' | 'gk';
  baseU: number;
  baseV: number;
  ampU: number;
  ampV: number;
  freqU: number;
  freqV: number;
  phase: number;
}

const MATCH_PLAYERS: PlayerActor[] = [
  // Goalkeepers
  { id: 1, team: 'gk', baseU: 0.08, baseV: 0.5, ampU: 0.015, ampV: 0.09, freqU: 0.7, freqV: 1.3, phase: 0.2 },
  { id: 2, team: 'gk', baseU: 0.92, baseV: 0.5, ampU: 0.015, ampV: 0.1, freqU: 0.8, freqV: 1.45, phase: 2.1 },
  // Home team (Chalk-cream jerseys + emerald shorts — crisp contrast on green turf)
  { id: 3, team: 'home', baseU: 0.28, baseV: 0.34, ampU: 0.09, ampV: 0.09, freqU: 0.72, freqV: 0.95, phase: 0.4 },
  { id: 4, team: 'home', baseU: 0.46, baseV: 0.62, ampU: 0.11, ampV: 0.1, freqU: 0.85, freqV: 0.78, phase: 1.7 },
  { id: 5, team: 'home', baseU: 0.68, baseV: 0.42, ampU: 0.1, ampV: 0.12, freqU: 0.92, freqV: 0.88, phase: 3.0 },
  // Away team (Vermilion-clay jerseys + warm ink shorts)
  { id: 6, team: 'away', baseU: 0.36, baseV: 0.7, ampU: 0.09, ampV: 0.09, freqU: 0.8, freqV: 0.92, phase: 1.1 },
  { id: 7, team: 'away', baseU: 0.58, baseV: 0.28, ampU: 0.1, ampV: 0.09, freqU: 0.88, freqV: 0.82, phase: 2.6 },
  { id: 8, team: 'away', baseU: 0.76, baseV: 0.64, ampU: 0.09, ampV: 0.11, freqU: 0.76, freqV: 1.05, phase: 4.1 },
];

// Pass targets cycle through real player indices so the ball visibly passes from foot to foot!
const BALL_PASS_CHAIN = [3, 4, 5, 1, 7, 6, 3, 5, 2, 8, 6, 4];

function drawPaintedGoal(
  ctx: CanvasRenderingContext2D,
  topPost: [number, number],
  botPost: [number, number],
  depthDir: number,
  goalH: number,
  progress: number,
  seed: number
) {
  const p = clamp01(progress);
  if (p <= 0.02) return;
  const chalk = '#f4efe2';
  const depthX = depthDir * (goalH * 0.52);

  // Subtle translucent net wash
  drawWashPoly(
    ctx,
    [
      [topPost[0], topPost[1]],
      [topPost[0] + depthX, topPost[1] - goalH * 0.72],
      [botPost[0] + depthX, botPost[1] - goalH * 0.72],
      [botPost[0], botPost[1]],
    ],
    chalk,
    0.2 * p,
    1.2,
    seed + 9
  );

  // Back frame + net ribs
  drawBrushStroke(
    ctx,
    [
      [topPost[0], topPost[1] - goalH],
      [topPost[0] + depthX, topPost[1] - goalH * 0.72],
      [botPost[0] + depthX, botPost[1] - goalH * 0.72],
      [botPost[0], botPost[1] - goalH],
    ],
    1.1,
    chalk,
    0.45,
    p,
    seed + 2,
    1
  );

  // Front posts & crossbar
  drawBrushStroke(
    ctx,
    [
      [topPost[0], topPost[1]],
      [topPost[0], topPost[1] - goalH],
      [botPost[0], botPost[1] - goalH],
      [botPost[0], botPost[1]],
    ],
    2.1,
    chalk,
    0.9,
    p,
    seed,
    2
  );
}

function drawWatercolorPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  team: PlayerActor['team'],
  stridePhase: number,
  facingRight: boolean,
  speedNorm: number,
  alpha: number,
  inkColor: string
) {
  if (alpha <= 0.02) return;
  const dir = facingRight ? 1 : -1;
  const stride = Math.sin(stridePhase) * (0.35 + speedNorm * 0.65);
  const bob = Math.abs(Math.cos(stridePhase)) * 1.4 * scale * (0.25 + speedNorm * 0.75);

  const jersey =
    team === 'home' ? '#f5f0e3' : team === 'away' ? '#c8442a' : '#d89b38';
  const shorts =
    team === 'home' ? '#1f5237' : team === 'away' ? '#2c2520' : '#2c2520';

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // Soft watercolor ground shadow under boots
  ctx.fillStyle = inkColor;
  ctx.globalAlpha = alpha * 0.24;
  ctx.beginPath();
  ctx.ellipse(0, 1.5 * scale, 6.2 * scale, 2.3 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const hipY = -8.5 * scale - bob;
  const shoulderY = -17.5 * scale - bob;
  const leanX = dir * (1.2 + speedNorm * 1.6) * scale;

  // Back leg & front leg (animated running/kicking stride in warm ink)
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.0 * scale;
  ctx.beginPath();
  ctx.moveTo(-1 * scale, hipY);
  ctx.lineTo(-stride * 5.2 * scale, -1 * scale);
  ctx.moveTo(1 * scale, hipY);
  ctx.lineTo(stride * 5.6 * scale, -0.5 * scale);
  ctx.stroke();

  // Shorts dab
  ctx.fillStyle = shorts;
  ctx.beginPath();
  ctx.ellipse(0, hipY + 1.2 * scale, 3.6 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hand-painted jersey torso (2 slightly offset organic passes for watercolor feel)
  ctx.fillStyle = jersey;
  ctx.beginPath();
  ctx.moveTo(-3.4 * scale, hipY + 0.5 * scale);
  ctx.lineTo(3.4 * scale, hipY + 0.5 * scale);
  ctx.lineTo(leanX + 4.1 * scale, shoulderY);
  ctx.lineTo(leanX - 4.1 * scale, shoulderY);
  ctx.closePath();
  ctx.fill();

  // Subtle ink brush outline on jersey edge
  ctx.strokeStyle = inkColor;
  ctx.globalAlpha = alpha * 0.45;
  ctx.lineWidth = 0.9 * scale;
  ctx.stroke();

  // Swinging arms
  ctx.globalAlpha = alpha * 0.85;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(leanX - 3.2 * scale, shoulderY + 1.5 * scale);
  ctx.lineTo(leanX - 3.2 * scale + stride * 4.5 * scale, shoulderY + 6.5 * scale);
  ctx.moveTo(leanX + 3.2 * scale, shoulderY + 1.5 * scale);
  ctx.lineTo(leanX + 3.2 * scale - stride * 4.5 * scale, shoulderY + 6.5 * scale);
  ctx.stroke();

  // Head
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#382c24';
  ctx.beginPath();
  ctx.arc(leanX + dir * 0.4 * scale, shoulderY - 3.6 * scale, 3.0 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

interface WatercolorPitchCanvasProps {
  mood: WatercolorMood;
  compact?: boolean;
  className?: string;
}

export function WatercolorPitchCanvas({
  mood,
  compact = false,
  className = '',
}: WatercolorPitchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paperRef = useRef<{ w: number; h: number; canvas: HTMLCanvasElement } | null>(null);

  // Continuous mood state ref so changing morning / golden / floodlights NEVER resets the scene or players!
  const moodTransitionRef = useRef<{
    fromPal: MoodPalette;
    fromOrb: { xFrac: number; yFrac: number };
    toMood: WatercolorMood;
    currentPal: MoodPalette;
    currentOrb: { xFrac: number; yFrac: number };
    startTime: number;
    duration: number;
    nonce: number;
  }>({
    fromPal: WATERCOLOR_MOODS[mood],
    fromOrb: MOOD_ORB_POS[mood],
    toMood: mood,
    currentPal: WATERCOLOR_MOODS[mood],
    currentOrb: MOOD_ORB_POS[mood],
    startTime: -10000,
    duration: 1150,
    nonce: 1,
  });

  useEffect(() => {
    const tr = moodTransitionRef.current;
    if (tr.toMood === mood) return;
    tr.fromPal = tr.currentPal;
    tr.fromOrb = { ...tr.currentOrb };
    tr.toMood = mood;
    tr.startTime = performance.now();
    tr.nonce += 1;
  }, [mood]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const startTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      if (!paperRef.current || paperRef.current.w !== w || paperRef.current.h !== h) {
        paperRef.current = { w, h, canvas: buildPaperCanvas(w, h) };
      }
      return { w, h, dpr };
    };

    let dims = resize();
    const onResize = () => {
      dims = resize();
    };
    window.addEventListener('resize', onResize);

    const renderFrame = (now: number) => {
      const elapsed = prefersReduced ? 6.0 : (now - startTs) / 1000;
      const { w, h, dpr } = dims;

      // Compute smoothly blended palette & celestial orb position during mood transitions
      const moodTr = moodTransitionRef.current;
      const targetPal = WATERCOLOR_MOODS[moodTr.toMood];
      const targetOrb = MOOD_ORB_POS[moodTr.toMood];
      const rawTransT = prefersReduced
        ? 1
        : clamp01((now - moodTr.startTime) / moodTr.duration);
      const easedTransT = easeOutCubic(rawTransT);
      const pal = lerpPalette(moodTr.fromPal, targetPal, easedTransT);
      const orbPos = {
        xFrac: moodTr.fromOrb.xFrac + (targetOrb.xFrac - moodTr.fromOrb.xFrac) * easedTransT,
        yFrac: moodTr.fromOrb.yFrac + (targetOrb.yFrac - moodTr.fromOrb.yFrac) * easedTransT,
      };
      moodTr.currentPal = pal;
      moodTr.currentOrb = orbPos;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Warm cotton paper base
      if (paperRef.current) {
        ctx.drawImage(paperRef.current.canvas, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#f4efe2';
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Sky wash (paints in 0.0s -> 0.85s) + Stars / Birds / Drifting Clouds / Celestial Orb
      const skyP = easeOutCubic(smoothstep(0.0, 0.85, elapsed));
      if (skyP > 0.01) {
        const skyH = h * 0.64;
        const skyGrad = ctx.createLinearGradient(0, 0, 0, skyH);
        skyGrad.addColorStop(0, pal.skyTop);
        skyGrad.addColorStop(0.55, pal.skyMid);
        skyGrad.addColorStop(0.86, pal.skyBot);
        skyGrad.addColorStop(1, 'rgba(244, 239, 226, 0)');
        ctx.save();
        ctx.globalAlpha = pal.skyAlpha * skyP;
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, skyH);
        ctx.restore();

        // Nocturnal watercolor stars twinkling in Floodlights Night sky
        if (pal.starsAlpha > 0.02) {
          const starRand = mulberry32(4049);
          ctx.save();
          const starCount = compact ? 28 : 54;
          for (let s = 0; s < starCount; s++) {
            const sx = (compact ? 0.05 : 0.36) * w + starRand() * (compact ? 0.9 : 0.62) * w;
            const sy = 0.05 * h + starRand() * 0.34 * h;
            const sr = 0.7 + starRand() * 1.4;
            const tw = 0.65 + 0.35 * Math.sin(elapsed * (1.8 + starRand() * 2.2) + s * 1.9);
            ctx.globalAlpha = pal.starsAlpha * skyP * tw * 0.9;
            ctx.fillStyle = '#faf6ec';
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Sun / Crescent Moon bloom smoothly gliding along sky arc as mood changes!
        const orbX = compact ? w * (0.2 + orbPos.xFrac * 0.75) : w * orbPos.xFrac;
        const orbY = h * orbPos.yFrac;
        const orbR = compact ? 24 : 36;
        // Soft atmospheric halo around sun/moon
        ctx.save();
        const halo = ctx.createRadialGradient(orbX, orbY, orbR * 0.3, orbX, orbY, orbR * 3.1);
        halo.addColorStop(0, pal.sunOrMoon);
        halo.addColorStop(1, 'rgba(244, 239, 226, 0)');
        ctx.globalAlpha = (pal.starsAlpha > 0.4 ? 0.28 : 0.36) * skyP;
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(orbX, orbY, orbR * 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const orbPts: Array<[number, number]> = [];
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          orbPts.push([orbX + Math.cos(a) * orbR * skyP, orbY + Math.sin(a) * orbR * skyP]);
        }
        drawWashPoly(ctx, orbPts, pal.sunOrMoon, 0.78 * skyP, 2.6, 101);

        // Crescent shadow bite when Moon is up in Floodlights Night!
        if (pal.starsAlpha > 0.08) {
          ctx.save();
          ctx.globalAlpha = pal.starsAlpha * skyP * 0.92;
          ctx.fillStyle = pal.skyTop;
          ctx.beginPath();
          ctx.arc(orbX - orbR * 0.34, orbY - orbR * 0.14, orbR * 0.86 * skyP, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Drifting ink birds in Morning / early Golden sky
        if (pal.birdsAlpha > 0.02) {
          ctx.save();
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1.25;
          ctx.lineCap = 'round';
          const birds = [
            { bx: 0.56, by: 0.16, sp: 14, ph: 0.2, sc: 1.0 },
            { bx: 0.61, by: 0.19, sp: 11, ph: 1.7, sc: 0.82 },
            { bx: 0.68, by: 0.14, sp: 13, ph: 3.1, sc: 0.72 },
            { bx: 0.84, by: 0.25, sp: 10, ph: 4.5, sc: 0.9 },
          ];
          birds.forEach((b) => {
            const x = ((b.bx * w + elapsed * b.sp) % (w * 0.72)) + (compact ? 0 : w * 0.32);
            const y = b.by * h + Math.sin(elapsed * 1.4 + b.ph) * 4;
            const wing = Math.sin(elapsed * 6.5 + b.ph) * 3.5 * b.sc;
            ctx.globalAlpha = pal.birdsAlpha * skyP * 0.65;
            ctx.beginPath();
            ctx.moveTo(x - 6 * b.sc, y - wing);
            ctx.quadraticCurveTo(x - 2 * b.sc, y - 3 * b.sc, x, y);
            ctx.quadraticCurveTo(x + 2 * b.sc, y - 3 * b.sc, x + 6 * b.sc, y - wing);
            ctx.stroke();
          });
          ctx.restore();
        }
      }

      // 3. Manipur Valley Foothills + Valley Mist + Distant Lit Hillside Houses (paints in 0.22s -> 1.15s)
      const hillP = easeOutCubic(smoothstep(0.22, 1.15, elapsed));
      if (hillP > 0.01) {
        const farPoly: Array<[number, number]> = [
          [-20, h * 0.58],
          [w * 0.14, h * 0.36],
          [w * 0.33, h * 0.42],
          [w * 0.55, h * 0.31],
          [w * 0.76, h * 0.39],
          [w * 0.94, h * 0.32],
          [w + 20, h * 0.44],
          [w + 20, h * 0.66],
          [-20, h * 0.66],
        ];
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w * hillP + 20, h);
        ctx.clip();
        drawWashPoly(ctx, farPoly, pal.farHill, 0.72, 4.5, 202);

        // Drifting morning/dusk valley mist band between far and near ridges
        if (pal.mistAlpha > 0.02) {
          const mistShift = Math.sin(elapsed * 0.35) * 10;
          const mistGrad = ctx.createLinearGradient(0, h * 0.39 + mistShift, 0, h * 0.58 + mistShift);
          mistGrad.addColorStop(0, 'rgba(244, 239, 226, 0)');
          mistGrad.addColorStop(0.5, pal.mist);
          mistGrad.addColorStop(1, 'rgba(244, 239, 226, 0)');
          ctx.save();
          ctx.globalAlpha = pal.mistAlpha;
          ctx.fillStyle = mistGrad;
          ctx.fillRect(0, h * 0.38, w, h * 0.24);
          ctx.restore();
        }

        const nearPoly: Array<[number, number]> = [
          [-20, h * 0.64],
          [w * 0.12, h * 0.49],
          [w * 0.28, h * 0.53],
          [w * 0.48, h * 0.47],
          [w * 0.72, h * 0.51],
          [w * 0.89, h * 0.46],
          [w + 20, h * 0.54],
          [w + 20, h * 0.92],
          [-20, h * 0.92],
        ];
        drawWashPoly(ctx, nearPoly, pal.nearHill, 0.78, 4.5, 303);

        // Subtle nocturnal ground atmospheric veil in Floodlights Night so the lit turf POPS!
        if (pal.nightVeilAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = pal.nightVeilAlpha;
          ctx.fillStyle = '#131d2c';
          ctx.fillRect(0, h * 0.46, w, h * 0.54);
          ctx.restore();
        }

        // Distant Mayang Imphal valley houses with warm glowing windows at dusk/night!
        if (pal.houseLightsAlpha > 0.02) {
          const houses = [
            { hx: 0.46, hy: 0.5, s: 1.0 },
            { hx: 0.53, hy: 0.485, s: 0.9 },
            { hx: 0.78, hy: 0.505, s: 1.05 },
            { hx: 0.86, hy: 0.48, s: 0.95 },
            { hx: 0.92, hy: 0.52, s: 1.1 },
          ];
          ctx.save();
          houses.forEach((hs, idx) => {
            const x = hs.hx * w;
            const y = hs.hy * h;
            const flicker = 0.85 + 0.15 * Math.sin(elapsed * 2.1 + idx * 1.7);
            // Tiny warm window halo
            ctx.globalAlpha = pal.houseLightsAlpha * 0.35 * flicker;
            ctx.fillStyle = '#ffcf70';
            ctx.beginPath();
            ctx.arc(x, y, 7 * hs.s, 0, Math.PI * 2);
            ctx.fill();
            // Warm lit window squares
            ctx.globalAlpha = pal.houseLightsAlpha * 0.92 * flicker;
            ctx.fillStyle = '#ffe6a3';
            ctx.fillRect(x - 3 * hs.s, y - 2 * hs.s, 2.4 * hs.s, 2.4 * hs.s);
            ctx.fillRect(x + 1 * hs.s, y - 2 * hs.s, 2.4 * hs.s, 2.4 * hs.s);
          });
          ctx.restore();
        }

        ctx.restore();
      }

      // 4. Perspective ILSA Football Turf Pitch (paints in 0.65s -> 1.85s)
      const pitchP = easeOutCubic(smoothstep(0.6, 1.85, elapsed));
      // Position pitch slightly right-balanced on desktop so left editorial headline breathes over open cotton paper!
      const pitchCenterX = compact ? w * 0.52 : w * 0.66;
      const pitchTopY = compact ? h * 0.52 : h * 0.49;
      const pitchBotY = compact ? h * 0.87 : h * 0.86;
      const topHalfW = compact ? w * 0.36 : Math.min(w * 0.25, 320);
      const botHalfW = compact ? w * 0.48 : Math.min(w * 0.34, 445);

      const tl: [number, number] = [pitchCenterX - topHalfW, pitchTopY];
      const tr: [number, number] = [pitchCenterX + topHalfW, pitchTopY];
      const br: [number, number] = [pitchCenterX + botHalfW, pitchBotY];
      const bl: [number, number] = [pitchCenterX - botHalfW, pitchBotY];

      if (pitchP > 0.01) {
        // Clip to wavy reveal across pitch
        ctx.save();
        ctx.beginPath();
        ctx.rect(bl[0] - 40, pitchTopY - 24, (br[0] - bl[0] + 80) * pitchP, pitchBotY - pitchTopY + 60);
        ctx.clip();

        // Underlying turf watercolor wash
        drawWashPoly(ctx, [tl, tr, br, bl], pal.turfLight, 0.62, 5, 404);

        // Alternating mown turf grass stripes painted as sweeping wet brush ribbons
        const stripes = 8;
        for (let s = 0; s < stripes; s++) {
          const u0 = s / stripes;
          const u1 = (s + 1) / stripes;
          const stripeP = smoothstep(s * 0.08, s * 0.08 + 0.45, pitchP);
          if (stripeP <= 0.01) continue;
          const sx0 = tl[0] + (tr[0] - tl[0]) * u0;
          const sx1 = tl[0] + (tr[0] - tl[0]) * u1;
          const bx1 = bl[0] + (br[0] - bl[0]) * u1;
          const bx0 = bl[0] + (br[0] - bl[0]) * u0;

          drawWashPoly(
            ctx,
            [
              [sx0, pitchTopY],
              [sx1, pitchTopY],
              [bx1, pitchBotY],
              [bx0, pitchBotY],
            ],
            s % 2 === 0 ? pal.turfMid : pal.turfShade,
            s % 2 === 0 ? 0.56 * stripeP : 0.44 * stripeP,
            2.6,
            500 + s * 13
          );
        }

        // Expressive diagonal dry-brush turf texture strokes
        for (let i = 0; i < 6; i++) {
          const frac = (i + 0.5) / 6;
          const y = pitchTopY + (pitchBotY - pitchTopY) * frac;
          const hw = topHalfW + (botHalfW - topHalfW) * frac;
          drawBrushStroke(
            ctx,
            [
              [pitchCenterX - hw * 0.94, y + 3],
              [pitchCenterX, y - 2],
              [pitchCenterX + hw * 0.94, y + 2],
            ],
            compact ? 11 : 15,
            i % 2 === 0 ? pal.turfShade : pal.turfMid,
            0.34,
            smoothstep(i * 0.09, 0.95, pitchP),
            610 + i * 19,
            6
          );
        }

        // Unpainted-paper chalk lines (paper is the white: #f4efe2)
        const lineP = smoothstep(0.45, 1.0, pitchP);
        if (lineP > 0.02) {
          const chalk = '#f4efe2';
          const inset = 0.05;
          const il = (a: [number, number], b: [number, number], t: number): [number, number] => [
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t,
          ];
          const pTL = il(tl, br, inset);
          const pTR = il(tr, bl, inset);
          const pBR = il(br, tl, inset);
          const pBL = il(bl, tr, inset);

          drawBrushStroke(ctx, [pTL, pTR, pBR, pBL, pTL], 2.2, chalk, 0.88, lineP, 701, 2);

          // Halfway line
          const midTop = il(pTL, pTR, 0.5);
          const midBot = il(pBL, pBR, 0.5);
          drawBrushStroke(ctx, [midTop, midBot], 2.0, chalk, 0.85, lineP, 702, 2);

          // Center circle (perspective ellipse in dry-brush chalk)
          const cx = (midTop[0] + midBot[0]) * 0.5;
          const cy = (midTop[1] + midBot[1]) * 0.5;
          const rx = (pBR[0] - pBL[0]) * 0.11;
          const ry = (pBR[1] - pTR[1]) * 0.14;
          const circPts: Array<[number, number]> = [];
          for (let k = 0; k <= 18; k++) {
            const a = (k / 18) * Math.PI * 2;
            circPts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
          }
          drawBrushStroke(ctx, circPts, 1.9, chalk, 0.85, lineP, 703, 2);
        }

        ctx.restore();

        // Soft ink-wash shadow edge along bottom touchline
        drawBrushStroke(
          ctx,
          [
            [bl[0] - 8, pitchBotY + 4],
            [pitchCenterX, pitchBotY + 6],
            [br[0] + 8, pitchBotY + 3],
          ],
          6.5,
          pal.ink,
          0.22,
          pitchP,
          750,
          4
        );
      }

      // 5. Valley Trees around the perimeter (paint in 1.1s -> 2.1s, then gentle wind sway)
      const treeP = smoothstep(1.05, 2.05, elapsed);
      const swayBase =
        elapsed > 1.8 && !prefersReduced
          ? (Math.sin(1.15 * elapsed) + 0.4 * Math.sin(2.7 * elapsed)) * 0.016
          : 0;

      const trees: Array<{ x: number; y: number; s: number; phase: number; seed: number }> = [
        { x: tl[0] - 26, y: pitchTopY + 18, s: compact ? 0.72 : 1.05, phase: 0.4, seed: 801 },
        { x: tl[0] + 24, y: pitchTopY - 4, s: compact ? 0.62 : 0.85, phase: 1.5, seed: 802 },
        { x: tr[0] - 18, y: pitchTopY - 6, s: compact ? 0.65 : 0.9, phase: 2.3, seed: 803 },
        { x: tr[0] + 28, y: pitchTopY + 22, s: compact ? 0.76 : 1.12, phase: 3.1, seed: 804 },
      ];

      trees.forEach((trItem, i) => {
        const localSway =
          elapsed > 1.8 && !prefersReduced
            ? (Math.sin(1.15 * elapsed + trItem.phase) +
                0.4 * Math.sin(2.7 * elapsed + trItem.phase * 2)) *
              0.014
            : swayBase;
        drawTreeClump(
          ctx,
          trItem.x,
          trItem.y,
          trItem.s,
          pal,
          smoothstep(i * 0.14, 1, treeP),
          localSway,
          trItem.seed
        );
      });

      // 5.5 Painted Goalposts + Live Animated Watercolor Footballers & Ball (1.65s -> 2.4s reveal, continuous 60fps match!)
      const matchReveal = easeOutCubic(smoothstep(1.6, 2.35, elapsed));
      if (matchReveal > 0.01) {
        const pitchToScreen = (u: number, v: number): [number, number, number] => {
          const y = pitchTopY + (pitchBotY - pitchTopY) * v;
          const halfW = topHalfW + (botHalfW - topHalfW) * v;
          const x = pitchCenterX + (u - 0.5) * 2 * halfW;
          const perspScale = (compact ? 0.68 : 0.94) * (0.76 + 0.38 * v);
          return [x, y, perspScale];
        };

        // Left & Right hand-painted goalposts
        const [lgTopX, lgTopY] = pitchToScreen(0.055, 0.36);
        const [lgBotX, lgBotY] = pitchToScreen(0.055, 0.64);
        const [rgTopX, rgTopY] = pitchToScreen(0.945, 0.36);
        const [rgBotX, rgBotY] = pitchToScreen(0.945, 0.64);
        const goalH = compact ? 16 : 23;
        drawPaintedGoal(ctx, [lgTopX, lgTopY], [lgBotX, lgBotY], -1, goalH, matchReveal, 860);
        drawPaintedGoal(ctx, [rgTopX, rgTopY], [rgBotX, rgBotY], 1, goalH, matchReveal, 870);

        const matchTime = prefersReduced ? 3.2 : Math.max(0, elapsed - 1.5);

        // Compute live player positions on the pitch
        const actorStates = MATCH_PLAYERS.map((p) => {
          const u =
            p.baseU +
            Math.sin(matchTime * p.freqU + p.phase) * p.ampU +
            Math.cos(matchTime * p.freqU * 0.45 + p.phase) * (p.ampU * 0.35);
          const v =
            p.baseV + Math.cos(matchTime * p.freqV + p.phase * 1.3) * p.ampV;
          const du =
            Math.cos(matchTime * p.freqU + p.phase) * p.ampU * p.freqU;
          const dv =
            -Math.sin(matchTime * p.freqV + p.phase * 1.3) * p.ampV * p.freqV;
          const speed = Math.min(1, Math.hypot(du, dv) * 8.5);
          return {
            actor: p,
            u: Math.max(0.07, Math.min(0.93, u)),
            v: Math.max(0.14, Math.min(0.88, v)),
            du,
            speed,
          };
        });

        // Choreographed ball passing smoothly between teammates with parabolic arc
        const passDur = 1.55;
        const passTotal = matchTime / passDur;
        const segIdx = Math.floor(passTotal) % BALL_PASS_CHAIN.length;
        const nextSegIdx = (segIdx + 1) % BALL_PASS_CHAIN.length;
        const localT = easeOutCubic(passTotal - Math.floor(passTotal));

        const fromActor = actorStates[BALL_PASS_CHAIN[segIdx]] ?? actorStates[2];
        const toActor = actorStates[BALL_PASS_CHAIN[nextSegIdx]] ?? actorStates[4];

        const ballU = fromActor.u + (toActor.u - fromActor.u) * localT;
        const ballV = fromActor.v + (toActor.v - fromActor.v) * localT;
        const [bx, by, bScale] = pitchToScreen(ballU, ballV);
        const passDist = Math.hypot(toActor.u - fromActor.u, toActor.v - fromActor.v);
        const arcLift = Math.sin(localT * Math.PI) * passDist * (compact ? 26 : 44);

        // Subtle nudge: players closest to the ball lean & face toward the ball
        const renderEntities = actorStates.map((st) => {
          const distToBall = Math.hypot(ballU - st.u, ballV - st.v);
          const pull = st.actor.team === 'gk' ? 0.08 : distToBall < 0.28 ? 0.14 : 0.04;
          const u = Math.max(0.07, Math.min(0.93, st.u + (ballU - st.u) * pull));
          const v = Math.max(0.14, Math.min(0.88, st.v + (ballV - st.v) * pull));
          const [sx, sy, scale] = pitchToScreen(u, v);
          const facingRight = Math.abs(st.du) > 0.015 ? st.du > 0 : ballU >= u;
          return {
            ...st,
            sx,
            sy,
            v,
            scale,
            facingRight,
          };
        });

        // Depth sort by v so closer players naturally overlap farther players
        renderEntities.sort((a, b) => a.v - b.v);

        // Draw delicate dry-brush pass trail behind moving ball
        if (localT > 0.06 && localT < 0.94) {
          const prevT = Math.max(0, localT - 0.22);
          const prevU = fromActor.u + (toActor.u - fromActor.u) * prevT;
          const prevV = fromActor.v + (toActor.v - fromActor.v) * prevT;
          const [px, py] = pitchToScreen(prevU, prevV);
          const prevArc = Math.sin(prevT * Math.PI) * passDist * (compact ? 26 : 44);
          drawBrushStroke(
            ctx,
            [
              [px, py - prevArc],
              [(px + bx) * 0.5, (py - prevArc + by - arcLift) * 0.5 - 2],
              [bx, by - arcLift],
            ],
            1.6 * bScale,
            '#f4efe2',
            0.55 * matchReveal,
            1,
            888 + segIdx,
            2
          );
        }

        let ballDrawn = false;
        const drawBall = () => {
          if (ballDrawn) return;
          ballDrawn = true;
          ctx.save();
          ctx.globalAlpha = matchReveal;
          // Ground shadow directly beneath arcing ball
          ctx.fillStyle = pal.ink;
          ctx.globalAlpha = matchReveal * Math.max(0.12, 0.34 - arcLift * 0.006);
          ctx.beginPath();
          ctx.ellipse(bx, by + 1.5, 4.2 * bScale, 1.7 * bScale, 0, 0, Math.PI * 2);
          ctx.fill();

          // Painted chalk-white football with ink stitching dot
          const ballR = 3.5 * bScale;
          ctx.globalAlpha = matchReveal;
          ctx.fillStyle = '#faf6ec';
          ctx.beginPath();
          ctx.arc(bx, by - arcLift - ballR * 0.6, ballR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1.0 * bScale;
          ctx.stroke();

          ctx.fillStyle = pal.ink;
          ctx.beginPath();
          ctx.arc(
            bx + Math.cos(matchTime * 8) * ballR * 0.32,
            by - arcLift - ballR * 0.6 + Math.sin(matchTime * 8) * ballR * 0.25,
            ballR * 0.36,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.restore();
        };

        renderEntities.forEach((ent) => {
          if (!ballDrawn && ballV < ent.v) {
            drawBall();
          }
          drawWatercolorPlayer(
            ctx,
            ent.sx,
            ent.sy,
            ent.scale,
            ent.actor.team,
            matchTime * (7.2 + ent.speed * 4.5) + ent.actor.phase * 2,
            ent.facingRight,
            ent.speed,
            matchReveal,
            pal.ink
          );
        });
        drawBall();
      }

      // 6. Four Corner Floodlight Towers + Translucent Beams (1.45s -> 2.45s)
      const towerP = easeOutCubic(smoothstep(1.4, 2.35, elapsed));
      const beamP = easeOutCubic(smoothstep(1.85, 2.75, elapsed));
      const towerH = compact ? 76 : 112;
      const towers: Array<{ x: number; y: number; h: number; dir: number; seed: number }> = [
        { x: tl[0] - 6, y: pitchTopY + 4, h: towerH * 0.86, dir: 1, seed: 901 },
        { x: tr[0] + 6, y: pitchTopY + 4, h: towerH * 0.86, dir: -1, seed: 902 },
        { x: bl[0] - 10, y: pitchBotY - 12, h: towerH * 1.02, dir: 1, seed: 903 },
        { x: br[0] + 10, y: pitchBotY - 12, h: towerH * 1.02, dir: -1, seed: 904 },
      ];

      if (towerP > 0.01) {
        towers.forEach((tw, idx) => {
          const lp = smoothstep(idx * 0.12, 1, towerP);
          // Pole stroke in warm ink
          drawBrushStroke(
            ctx,
            [
              [tw.x, tw.y],
              [tw.x, tw.y - tw.h * 0.5],
              [tw.x, tw.y - tw.h],
            ],
            compact ? 2.4 : 3.0,
            pal.ink,
            0.78,
            lp,
            tw.seed,
            3
          );

          // Floodlight LED crossbar
          if (lp > 0.72) {
            const headX = tw.x;
            const headY = tw.y - tw.h;
            drawBrushStroke(
              ctx,
              [
                [headX - 8, headY],
                [headX + 8, headY],
              ],
              4.2,
              pal.ink,
              0.85,
              1,
              tw.seed + 5,
              2
            );

            // Translucent watercolor light cones & LED cores — ONLY illuminated when floodlights are ON (OFF in morning!)
            if (beamP > 0.02 && (pal.beamAlpha > 0.005 || pal.lampGlow > 0.005)) {
              const pulse = prefersReduced ? 1 : 0.94 + Math.sin(elapsed * 1.4 + idx) * 0.06;
              const targetX = pitchCenterX + tw.dir * (idx < 2 ? -24 : -10);
              const targetY = pitchTopY + (pitchBotY - pitchTopY) * (idx < 2 ? 0.45 : 0.65);
              const spread = compact ? 52 : 88;

              if (pal.beamAlpha > 0.005) {
                drawWashPoly(
                  ctx,
                  [
                    [headX - 4, headY + 2],
                    [headX + 4, headY + 2],
                    [targetX + spread, targetY],
                    [targetX - spread, targetY],
                  ],
                  pal.beamColor,
                  pal.beamAlpha * beamP * pulse,
                  4,
                  tw.seed + 30
                );
              }

              // Glowing LED lamp core + bloom scaled strictly by pal.lampGlow (0 in Morning!)
              if (pal.lampGlow > 0.005) {
                ctx.save();
                const lampHalo = ctx.createRadialGradient(headX, headY + 1, 1, headX, headY + 1, 20);
                lampHalo.addColorStop(0, '#fffce8');
                lampHalo.addColorStop(0.45, pal.beamColor);
                lampHalo.addColorStop(1, 'rgba(255, 241, 181, 0)');
                ctx.globalAlpha = 0.72 * pal.lampGlow * beamP * pulse;
                ctx.fillStyle = lampHalo;
                ctx.beginPath();
                ctx.arc(headX, headY + 1, 20, 0, Math.PI * 2);
                ctx.fill();

                ctx.globalAlpha = 0.95 * pal.lampGlow * beamP;
                ctx.fillStyle = '#fffdf0';
                ctx.beginPath();
                ctx.ellipse(headX, headY + 1, 7.5, 3.2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            }
          }
        });
      }

      // 7. Hand-written Field-Journal Leader Notes (2.15s -> 3.0s, desktop & larger viewports)
      const noteP = easeOutCubic(smoothstep(2.1, 3.0, elapsed));
      if (noteP > 0.02 && !compact) {
        const drawAnnotation = (
          fromX: number,
          fromY: number,
          toX: number,
          toY: number,
          label: string,
          align: CanvasTextAlign,
          seed: number
        ) => {
          // Growing ink leader line
          drawBrushStroke(
            ctx,
            [
              [fromX, fromY],
              [(fromX + toX) * 0.5, fromY],
              [toX, toY],
            ],
            1.1,
            pal.umber,
            0.55,
            noteP,
            seed,
            1
          );

          // Tiny vermilion specimen dot at anchor
          ctx.save();
          ctx.globalAlpha = 0.82 * noteP;
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(toX, toY, 2.8, 0, Math.PI * 2);
          ctx.fill();

          // Handwritten Caveat note with soft paper halo
          ctx.font = '500 18px "Caveat", cursive';
          ctx.textAlign = align;
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(244, 239, 226, 0.88)';
          ctx.strokeText(label, fromX + (align === 'right' ? -8 : 8), fromY);
          ctx.fillStyle = pal.ink;
          ctx.fillText(label, fromX + (align === 'right' ? -8 : 8), fromY);
          ctx.restore();
        };

        drawAnnotation(
          tr[0] - 42,
          pitchTopY - towerH * 0.72,
          tr[0] + 4,
          pitchTopY - towerH * 0.84,
          '4-tower LEDs · from 5 PM',
          'right',
          951
        );

        drawAnnotation(
          pitchCenterX + botHalfW * 0.34,
          pitchBotY + 26,
          pitchCenterX + botHalfW * 0.12,
          pitchBotY - 14,
          'FIFA-grade artificial turf',
          'left',
          952
        );
      }

      // 8. Expressive brush-stroke & pencil-scratching sweep during live mood transitions
      if (rawTransT > 0.001 && rawTransT < 0.999) {
        drawMoodScratchSweep(ctx, w, h, rawTransT, targetPal, compact, moodTr.nonce);
      }

      // Soft paper gradient fade along the left side on desktop so typography stays razor legible
      if (!compact) {
        const leftFade = ctx.createLinearGradient(0, 0, w * 0.52, 0);
        leftFade.addColorStop(0, 'rgba(244, 239, 226, 0.94)');
        leftFade.addColorStop(0.58, 'rgba(244, 239, 226, 0.76)');
        leftFade.addColorStop(1, 'rgba(244, 239, 226, 0)');
        ctx.fillStyle = leftFade;
        ctx.fillRect(0, 0, w * 0.56, h);
      }

      // Gentle bottom fade into the warm cotton paper below
      const botFade = ctx.createLinearGradient(0, h * 0.86, 0, h);
      botFade.addColorStop(0, 'rgba(244, 239, 226, 0)');
      botFade.addColorStop(1, '#f4efe2');
      ctx.fillStyle = botFade;
      ctx.fillRect(0, h * 0.84, w, h * 0.16);

      ctx.restore();

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [compact]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={`Hand-painted watercolor illustration of ILSA football turf — ${WATERCOLOR_MOODS[mood].caption}`}
      className={`block h-full w-full ${className}`}
    />
  );
}
