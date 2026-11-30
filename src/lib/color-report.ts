/**
 * 结构化色彩报告：后端（视觉模型）只返回 JSON，页面由前端按这份数据渲染。
 * 未解锁时后端在数据层剔除个性化字段（avoid_note / 肤发瞳色描述 / scores / runner_up；explanation 对未付费用户开放），
 * 所以这些字段在类型里都是可选的——拿不到就是真的没有。
 */
import { SEASON_PALETTES } from "./color-palette-data";

export const SEASON_SLUGS = [
  "light-spring", "warm-spring", "bright-spring",
  "light-summer", "cool-summer", "soft-summer",
  "soft-autumn", "warm-autumn", "deep-autumn",
  "deep-winter", "cool-winter", "bright-winter",
] as const;

export type SeasonSlug = (typeof SEASON_SLUGS)[number];

export type Undertone = "cool" | "neutral-cool" | "neutral" | "neutral-warm" | "warm" | "olive";

export interface ReportProse {
  headline: string;
  traits: string[];
  /** 以下字段仅解锁后才有 */
  explanation?: string;
  avoid_note?: string;
  skin_tone?: string;
  hair?: string;
  eyes?: string;
}

export interface ReportScores {
  warmth: number;
  depth: number;
  chroma: number;
  contrast: number;
}

export interface PhotoQuality {
  lighting: "good" | "acceptable" | "poor";
  color_cast: "none" | "warm" | "cool" | "green" | "magenta" | "mixed";
  makeup_or_filter: "none" | "light" | "heavy";
  issues: string[];
  /** 后端已对偏色照片做过白平衡校正再分析（此时 color_cast 记的是校正前的偏色类型） */
  cast_corrected?: boolean;
}

export interface ColorReportData {
  version: number;
  season: SeasonSlug;
  undertone?: Undertone;
  /** [ymin, xmin, ymax, xmax]，0-1000 归一化 */
  face_box?: [number, number, number, number] | null;
  photo_quality?: PhotoQuality;
  primary_language?: string;
  /** 后端标记：未解锁，个性化字段已被剔除 */
  locked?: boolean;
  prose: Record<string, ReportProse>;
  /** 冷暖交界：第二选择和第一选择分属冷暖两边，换一张照片容易翻到另一边。后端现算，锁定与否都带 */
  borderline?: boolean;
  /** 第二选择：解锁后才有；锁定时只有 borderline 为真才带（「介于 A 与 B 之间」要说出 B） */
  runner_up?: SeasonSlug;
  /** 以下字段仅解锁后才有 */
  scores?: ReportScores;
  hair_looks_dyed?: boolean;
  /** 专属代表色：后端用这个人的评分给本季型 10 个推荐色排的顺序（解锁后才有） */
  signature?: ReportSignature;
  /** 锁定时免费露出的 3 个推荐色（色板下标）：就是专属代表色的前 3 个，和色彩试穿用的是同一批；完整排序仍然只有解锁后才有 */
  free_colors?: number[];
}

export interface ReportSignature {
  /** 推荐色下标，最适合这个人的在前（10 个的一个排列） */
  order: number[];
  /** 前 3 个颜色各自呼应的特点，如 "depth_high"；没有就是 null */
  echo: (string | null)[];
}

/** 专属代表色的排序：数据不完整或不是合法排列时返回 null，调用方退回色板原有顺序 */
export function signatureOrder(signature: ReportSignature | undefined, count: number): number[] | null {
  const order = signature?.order;
  if (!order || order.length !== count) return null;
  const seen = new Set(order);
  if (seen.size !== count || order.some((i) => !Number.isInteger(i) || i < 0 || i >= count)) return null;
  return order;
}

/**
 * 锁定的报告免费露出几个推荐色（和后端 color_report.LOCKED_FREE_COLORS 一致）。
 * 本季型色板是公开数据，所以「只露 3 个」是页面层面的悬念；真正被后端剔除的是个性化字段。
 */
export const FREE_COLOR_COUNT = 3;

/**
 * 这份报告免费露出的推荐色（色板下标，FREE_COLOR_COUNT 个）。
 * 锁定的报告取后端下发的 free_colors，已解锁的取专属代表色的前 3 个——都是「按这个人的评分排好的前 3 个」，
 * 和色彩试穿（后端按同一个排序取最适合的前 3 个）是同一批颜色；老数据 / 示例报告没有这两个字段，退回色板前 3 个。
 * 不要再直接 bestColors.slice(0, FREE_COLOR_COUNT)：那样露出的颜色会和色彩试穿里披的布对不上。
 */
export function revealedColorIndexes(report: Pick<ColorReportData, "free_colors" | "signature"> | null | undefined, count: number): number[] {
  const free = report?.free_colors;
  if (
    Array.isArray(free) &&
    free.length === FREE_COLOR_COUNT &&
    new Set(free).size === FREE_COLOR_COUNT &&
    free.every((i) => Number.isInteger(i) && i >= 0 && i < count)
  ) {
    return free;
  }
  const order = signatureOrder(report?.signature, count);
  if (order) return order.slice(0, FREE_COLOR_COUNT);
  return Array.from({ length: Math.min(FREE_COLOR_COUNT, count) }, (_, i) => i);
}

/** 浏览器里记住用户的季型（报告页写入，买前扫一扫读取） */
export const MY_SEASON_KEY = "belle_my_season";
/** 浏览器里记住用户那份报告免费露出的 3 个推荐色（{ season, idx }）：额度用完的弹窗展示「上次结果」时和报告里看到的是同一批 */
export const MY_COLORS_KEY = "belle_my_colors";

export function isSeasonSlug(value: unknown): value is SeasonSlug {
  return typeof value === "string" && (SEASON_SLUGS as readonly string[]).includes(value);
}

/** 该语言的文案；没有就退回报告原始语言，再退回任意一种 */
export function proseFor(report: ColorReportData, lang: string): ReportProse | null {
  return (
    report.prose[lang] ??
    (report.primary_language ? report.prose[report.primary_language] : undefined) ??
    Object.values(report.prose)[0] ??
    null
  );
}

export function seasonPalette(slug: string) {
  return SEASON_PALETTES[slug];
}

/** 报告语言代码 → 站点 locale */
const LANG_TO_LOCALE: Record<string, string> = {
  en: "en", "zh-Hans": "zh", ja: "ja", ko: "ko", es: "es", fr: "fr", de: "de", it: "it", ru: "ru", tr: "tr",
};

export function localeOfReportLang(lang: string): string {
  return LANG_TO_LOCALE[lang] ?? "en";
}

export const REPORT_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "中文" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "ru", label: "Русский" },
  { code: "tr", label: "Türkçe" },
] as const;

export const LOCALE_TO_REPORT_LANG: Record<string, string> = {
  en: "en", zh: "zh-Hans", ja: "ja", ko: "ko", es: "es", fr: "fr", de: "de", it: "it", ru: "ru", tr: "tr",
};

/**
 * 脸部特写的裁剪参数：以脸框为中心裁出 aspect（宽/高）比例的区域，全部用源图像素坐标计算，
 * 渲染时把整张图放大到 100%/cropW 宽，再按 -cropL/cropW、-cropT/cropH 平移即可。
 */
export interface FaceCrop {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function faceCrop(
  box: [number, number, number, number] | null | undefined,
  imgW: number,
  imgH: number,
  aspect = 0.8,
  zoom = 2.3,
): FaceCrop {
  if (!box || imgW <= 0 || imgH <= 0) {
    // 没有脸框：取图片上半部分居中（半身照里脸通常在上方）
    const h = Math.min(imgH, imgW / aspect);
    const w = h * aspect;
    return { left: (imgW - w) / 2, top: Math.max(0, imgH * 0.08), width: w, height: Math.min(h, imgH * 0.84) };
  }
  const [ymin, xmin, ymax, xmax] = box;
  const x0 = (xmin / 1000) * imgW;
  const x1 = (xmax / 1000) * imgW;
  const y0 = (ymin / 1000) * imgH;
  const y1 = (ymax / 1000) * imgH;
  const cx = (x0 + x1) / 2;
  // 略微下移：脸框是额头到下巴，下移一点能带上脖颈和肩线，更像杂志封面
  const cy = (y0 + y1) / 2 + (y1 - y0) * 0.12;
  let h = (y1 - y0) * zoom;
  let w = h * aspect;
  if (w > imgW) { w = imgW; h = w / aspect; }
  if (h > imgH) { h = imgH; w = h * aspect; }
  const left = Math.min(Math.max(cx - w / 2, 0), imgW - w);
  const top = Math.min(Math.max(cy - h / 2, 0), imgH - h);
  return { left, top, width: w, height: h };
}
