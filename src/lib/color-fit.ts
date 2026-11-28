/**
 * 颜色适合度（纯前端）：和后端 item_scan.score_color / season_data 是同一套算法和同一批季型参数，
 * 这样「图片取色」页在浏览器里算出来的分数、档位和理由，与「买前扫一扫」后端给出的完全一致。
 * 改这里的数值或公式时，必须同步改后端（MakeUp-backend/app/services/item_scan.py、season_data.py、app/data/season_palettes.json）。
 */
import { SEASON_PALETTES } from "@/lib/color-palette-data";
import { SEASON_SLUGS, type SeasonSlug } from "@/lib/color-report";

export type Rgb = [number, number, number];
export type Lab = [number, number, number];
export type ColorTier = "great" | "ok" | "avoid";

/** 与后端 item_scan.TIER_GREAT / TIER_OK 一致 */
export const TIER_GREAT = 72;
export const TIER_OK = 48;

interface SeasonProfile {
  warmth: number;
  tol: number;
  L: [number, number];
  C: [number, number];
}

/** 与后端 app/data/season_palettes.json 里每个季型的 profile 一致 */
const PROFILES: Record<SeasonSlug, SeasonProfile> = {
  "light-spring": { warmth: 0.35, tol: 0.55, L: [62, 92], C: [18, 55] },
  "warm-spring": { warmth: 0.6, tol: 0.45, L: [50, 85], C: [35, 100] },
  "bright-spring": { warmth: 0.3, tol: 0.6, L: [48, 88], C: [45, 110] },
  "light-summer": { warmth: -0.3, tol: 0.55, L: [62, 92], C: [8, 45] },
  "cool-summer": { warmth: -0.45, tol: 0.45, L: [38, 75], C: [12, 55] },
  "soft-summer": { warmth: -0.1, tol: 0.6, L: [42, 75], C: [6, 32] },
  "soft-autumn": { warmth: 0.55, tol: 0.5, L: [42, 75], C: [10, 45] },
  "warm-autumn": { warmth: 0.75, tol: 0.4, L: [28, 70], C: [28, 75] },
  "deep-autumn": { warmth: 0.4, tol: 0.6, L: [8, 55], C: [0, 55] },
  "deep-winter": { warmth: -0.15, tol: 0.7, L: [0, 42], C: [0, 70] },
  "cool-winter": { warmth: -0.5, tol: 0.5, L: [12, 85], C: [30, 100] },
  "bright-winter": { warmth: -0.2, tol: 0.7, L: [25, 95], C: [40, 125] },
};

// ───────────────────────── 色彩数学 ─────────────────────────

export function hexToRgb(value: string): Rgb | null {
  let v = value.trim().replace(/^#/, "");
  if (v.length === 3) v = v.split("").map((ch) => ch + ch).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(v)) return null;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]: Rgb): string {
  const part = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(value: number): number {
  const c = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, c * 255));
}

export function rgbToLab([r, g, b]: Rgb): Lab {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const x = 0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb;
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.0721750 * lb;
  const z = 0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const fx = f(x / 0.95047);
  const fy = f(y);
  const fz = f(z / 1.08883);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function labToRgb([L, a, b]: Lab): Rgb {
  const fy = (L + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const inv = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const x = inv(fx) * 0.95047;
  const y = L > 8 ? fy ** 3 : L / (24389 / 27);
  const z = inv(fz) * 1.08883;
  const lr = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z;
  const lg = -0.969266 * x + 1.8760108 * y + 0.041556 * z;
  const lb = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z;
  return [linearToSrgb(lr), linearToSrgb(lg), linearToSrgb(lb)];
}

export function hexToLab(value: string): Lab {
  return rgbToLab(hexToRgb(value) ?? [0, 0, 0]);
}

export function chromaOf(lab: Lab): number {
  return Math.hypot(lab[1], lab[2]);
}

/** -1（冷）~ +1（暖）。偏黄、偏橙算暖，偏蓝、偏紫粉算冷；低饱和度的颜色趋近 0 */
export function warmthOf(lab: Lab): number {
  const [, a, b] = lab;
  const c = Math.hypot(a, b);
  if (c < 1e-6) return 0;
  const raw = Math.max(-1, Math.min(1, (b + 0.25 * a) / c));
  return raw * Math.min(1, c / 22);
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;

export function deltaE2000(lab1: Lab, lab2: Lab): number {
  const [L1, a1, b1] = lab1;
  const [L2, a2, b2] = lab2;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cbar = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cbar ** 7 / (Cbar ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const h1p = (deg(Math.atan2(b1, a1p)) + 360) % 360;
  const h2p = (deg(Math.atan2(b2, a2p)) + 360) % 360;
  const dLp = L2 - L1;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dhp / 2));
  const Lbarp = (L1 + L2) / 2;
  const Cbarp = (C1p + C2p) / 2;
  let hbarp: number;
  if (C1p * C2p === 0) hbarp = h1p + h2p;
  else if (Math.abs(h1p - h2p) <= 180) hbarp = (h1p + h2p) / 2;
  else hbarp = h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2;
  const T =
    1 -
    0.17 * Math.cos(rad(hbarp - 30)) +
    0.24 * Math.cos(rad(2 * hbarp)) +
    0.32 * Math.cos(rad(3 * hbarp + 6)) -
    0.2 * Math.cos(rad(4 * hbarp - 63));
  const dtheta = 30 * Math.exp(-(((hbarp - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cbarp ** 7 / (Cbarp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lbarp - 50) ** 2) / Math.sqrt(20 + (Lbarp - 50) ** 2);
  const Sc = 1 + 0.045 * Cbarp;
  const Sh = 1 + 0.015 * Cbarp * T;
  const Rt = -Math.sin(rad(2 * dtheta)) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

// ───────────────────────── 评分 ─────────────────────────

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
/** 与 Python 的 round()（四舍六入五成双）一致，保证和后端分数逐点相同 */
const roundHalfEven = (value: number) => {
  const floor = Math.floor(value);
  const diff = value - floor;
  if (diff < 0.5) return floor;
  if (diff > 0.5) return floor + 1;
  return floor % 2 === 0 ? floor : floor + 1;
};
const rangeGap = (value: number, low: number, high: number) => (value < low ? low - value : value > high ? value - high : 0);

export interface ColorFit {
  score: number;
  tier: ColorTier;
  /** 最多 3 条理由代码，对应 scan 命名空间里的 reason_* */
  reasons: string[];
  /** 本季型里最接近的推荐色 / 中性色 */
  nearest: { group: "best" | "neutral"; index: number; hex: string; deltaE: number };
  /** 不是「很合适」时，本季型里最接近的几个推荐色（色板下标 + 色值） */
  alternatives: { index: number; hex: string }[];
}

const labCache = new Map<string, Lab[]>();

function paletteLabs(season: SeasonSlug, group: "bestColors" | "neutrals" | "avoidColors"): Lab[] {
  const key = `${season}:${group}`;
  let labs = labCache.get(key);
  if (!labs) {
    labs = SEASON_PALETTES[season][group].map((c) => hexToLab(c.hex));
    labCache.set(key, labs);
  }
  return labs;
}

/** 一个颜色对某季型的适合度；和后端 score_color + score_item（单色）的结果一致 */
export function scoreColor(season: SeasonSlug, hex: string): ColorFit {
  const prof = PROFILES[season];
  const palette = SEASON_PALETTES[season];
  const lab = hexToLab(hex);
  const L = lab[0];
  const C = chromaOf(lab);
  const warmth = warmthOf(lab);

  const bestLabs = paletteLabs(season, "bestColors");
  const neutralLabs = paletteLabs(season, "neutrals");
  let nearest: ColorFit["nearest"] = { group: "best", index: 0, hex: palette.bestColors[0].hex, deltaE: Infinity };
  bestLabs.forEach((c, index) => {
    const d = deltaE2000(lab, c);
    if (d < nearest.deltaE) nearest = { group: "best", index, hex: palette.bestColors[index].hex, deltaE: d };
  });
  neutralLabs.forEach((c, index) => {
    const d = deltaE2000(lab, c);
    if (d < nearest.deltaE) nearest = { group: "neutral", index, hex: palette.neutrals[index].hex, deltaE: d };
  });
  const bestDe = nearest.deltaE;
  const avoidDe = Math.min(...paletteLabs(season, "avoidColors").map((c) => deltaE2000(lab, c)));

  const paletteFit = clamp01(1 - (bestDe - 5) / 25);
  // 低饱和度（黑白灰、裸色）本身没有冷暖，不拿冷暖去惩罚它
  const chromaWeight = clamp01(C / 18);
  const tempGap = Math.max(0, Math.abs(warmth - prof.warmth) - prof.tol * 0.5);
  const tempFit = 1 - clamp01(tempGap / 1.1) * chromaWeight;
  const depthFit = 1 - clamp01(rangeGap(L, prof.L[0], prof.L[1]) / 25);
  const chromaFit = 1 - clamp01(rangeGap(C, prof.C[0], prof.C[1]) / 30);
  const attrFit = 0.45 * tempFit + 0.3 * depthFit + 0.25 * chromaFit;

  let score = 100 * (0.5 * paletteFit + 0.5 * attrFit);
  const nearAvoid = avoidDe < 12 && avoidDe < bestDe;
  if (nearAvoid) score -= 25 * (1 - avoidDe / 12);
  score = roundHalfEven(Math.max(0, Math.min(100, score)));

  const pos: string[] = [];
  const neg: string[] = [];
  if (C >= 18) {
    if (tempGap <= 0) pos.push("tempMatch");
    else if (warmth > prof.warmth) neg.push("tooWarm");
    else neg.push("tooCool");
  }
  const gapL = rangeGap(L, prof.L[0], prof.L[1]);
  if (gapL <= 4) pos.push("depthMatch");
  else if (L > prof.L[1]) neg.push("tooLight");
  else neg.push("tooDark");
  const gapC = rangeGap(C, prof.C[0], prof.C[1]);
  if (gapC <= 5) pos.push("chromaMatch");
  else if (C > prof.C[1]) neg.push("tooBright");
  else neg.push("tooMuted");
  if (bestDe < 8) pos.unshift("paletteClose");
  if (nearAvoid) neg.unshift("nearAvoid");

  const tier: ColorTier = score >= TIER_GREAT ? "great" : score >= TIER_OK ? "ok" : "avoid";
  const ordered =
    tier === "great" ? [...pos, ...neg] : tier === "avoid" ? [...neg, ...pos] : [...neg.slice(0, 1), ...pos.slice(0, 1), ...neg.slice(1), ...pos.slice(1)];
  const reasons = [...new Set(ordered)].slice(0, 3);

  const alternatives =
    tier === "great"
      ? []
      : bestLabs
          .map((c, index) => ({ index, hex: palette.bestColors[index].hex, d: deltaE2000(lab, c) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, 5)
          .map(({ index, hex }) => ({ index, hex }));

  return { score, tier, reasons, nearest: { ...nearest, deltaE: Math.round(bestDe * 10) / 10 }, alternatives };
}

/** 这个颜色最适合哪几个季型（按分数从高到低）；用户还不知道自己季型时用 */
export function rankSeasons(hex: string): { season: SeasonSlug; score: number }[] {
  return SEASON_SLUGS.map((season) => ({ season, score: scoreColor(season, hex).score })).sort((a, b) => b.score - a.score);
}

// ───────────────────────── 白平衡 ─────────────────────────

export type Gains = [number, number, number];

/** 用户点了一块「本来是白色 / 灰色」的区域：让它变成中性（G 不动，调 R、B），增益限制在安全范围内 */
export function gainsFromNeutral([r, g, b]: Rgb): Gains | null {
  if (Math.min(r, g, b) < 30) return null; // 太暗，估出来的比例没有意义
  const clamp = (v: number) => Math.max(0.5, Math.min(2, v));
  return [clamp(g / r), 1, clamp(g / b)];
}

export function applyGains([r, g, b]: Rgb, gains: Gains | null): Rgb {
  if (!gains) return [r, g, b];
  return [Math.min(255, r * gains[0]), Math.min(255, g * gains[1]), Math.min(255, b * gains[2])];
}

// ───────────────────────── 主色提取 ─────────────────────────

export interface DominantColor {
  hex: string;
  /** 占画面的比例，0-1 */
  share: number;
}

/**
 * 从像素里提取主色：Lab 空间的 k-means（最远点初始化，结果稳定、不随机），再合并肉眼分不出的近似色。
 * data 是 canvas 的 RGBA 数据；传进来前应该已经缩小（几千个像素就够）。
 */
export function extractDominantColors(data: Uint8ClampedArray, count = 6, gains: Gains | null = null): DominantColor[] {
  const points: Lab[] = [];
  const rgbs: Rgb[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const rgb = applyGains([data[i], data[i + 1], data[i + 2]], gains);
    rgbs.push(rgb);
    points.push(rgbToLab(rgb));
  }
  if (points.length === 0) return [];

  // 最远点初始化：第一个取离整体均值最近的点，之后每次取离已选中心最远的点
  const mean: Lab = [0, 0, 0];
  for (const p of points) {
    mean[0] += p[0];
    mean[1] += p[1];
    mean[2] += p[2];
  }
  mean[0] /= points.length;
  mean[1] /= points.length;
  mean[2] /= points.length;
  const dist2 = (a: Lab, b: Lab) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const k = Math.min(count + 2, points.length);
  let first = 0;
  let best = Infinity;
  points.forEach((p, i) => {
    const d = dist2(p, mean);
    if (d < best) {
      best = d;
      first = i;
    }
  });
  const centers: Lab[] = [[...points[first]] as Lab];
  const nearestD = points.map((p) => dist2(p, centers[0]));
  while (centers.length < k) {
    let far = 0;
    let farD = -1;
    nearestD.forEach((d, i) => {
      if (d > farD) {
        farD = d;
        far = i;
      }
    });
    if (farD <= 0) break;
    centers.push([...points[far]] as Lab);
    const c = centers[centers.length - 1];
    points.forEach((p, i) => {
      const d = dist2(p, c);
      if (d < nearestD[i]) nearestD[i] = d;
    });
  }

  const assign = new Array<number>(points.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    let moved = false;
    points.forEach((p, i) => {
      let bi = 0;
      let bd = Infinity;
      centers.forEach((c, ci) => {
        const d = dist2(p, c);
        if (d < bd) {
          bd = d;
          bi = ci;
        }
      });
      if (assign[i] !== bi) {
        assign[i] = bi;
        moved = true;
      }
    });
    const sums = centers.map(() => [0, 0, 0, 0]);
    points.forEach((p, i) => {
      const s = sums[assign[i]];
      s[0] += p[0];
      s[1] += p[1];
      s[2] += p[2];
      s[3] += 1;
    });
    sums.forEach((s, ci) => {
      if (s[3] > 0) centers[ci] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    });
    if (!moved) break;
  }

  const sizes = centers.map(() => 0);
  assign.forEach((ci) => {
    sizes[ci] += 1;
  });
  let clusters = centers
    .map((lab, i) => ({ lab, size: sizes[i] }))
    .filter((c) => c.size > 0)
    .sort((a, b) => b.size - a.size);

  // 合并肉眼分不出的近似色（ΔE < 9）：保留大的，把小的并进去
  const merged: { lab: Lab; size: number }[] = [];
  for (const c of clusters) {
    const twin = merged.find((m) => deltaE2000(m.lab, c.lab) < 9);
    if (twin) {
      const total = twin.size + c.size;
      twin.lab = [
        (twin.lab[0] * twin.size + c.lab[0] * c.size) / total,
        (twin.lab[1] * twin.size + c.lab[1] * c.size) / total,
        (twin.lab[2] * twin.size + c.lab[2] * c.size) / total,
      ];
      twin.size = total;
    } else {
      merged.push({ lab: [...c.lab] as Lab, size: c.size });
    }
  }
  clusters = merged.sort((a, b) => b.size - a.size).slice(0, count);
  const total = points.length;
  return clusters
    .map((c) => ({ hex: rgbToHex(labToRgb(c.lab)), share: c.size / total }))
    .filter((c) => c.share >= 0.02);
}
