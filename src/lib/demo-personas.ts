/**
 * 示例人物：示例报告 / 示例 Lookbook 用的 AI 生成模特（不是真人）。
 * 每位人物都是「真实跑完整套流程」得到的结果：色彩分析季型是模型实测的，不是手填的。
 * 素材在 public/demo/personas/<id>/：selfie.webp（示例自拍）、avatar.webp（选择条头像）、report.json（色彩报告，9 种语言文案）、
 * <语言>.json（完整 Lookbook）、tiles/*.webp（40 张小图；色彩试穿 7 张是 drape_v2_0..6：0 是对比主图，旧的 drape_0..5 已弃用；
 * 首饰的金属色 3 张是 jewelry_v2_0..2（夸张款项圈 + 大圈耳环），旧的 jewelry_0..2 已弃用，耳环款式仍是 jewelry_3..5；
 * 换新文件名是因为 CDN 缓存 7 天，覆盖同名文件会让用户一周内还看到旧图）。
 *
 * 这个文件服务端、客户端都能用（不含 hooks）；读取数据的 hooks 在 demo-report.ts / demo-lookbook.ts。
 *
 * 图片（selfie / avatar / tiles 下的 webp）在 OSS 上，经 cdn() 映射成 CDN 地址；
 * JSON 数据（report.json、<语言>.json）由浏览器 fetch 读取，CDN 域名没有 CORS 头，所以仍是本站同源的 public/demo/ 文件。
 */
import { cdn } from "./cdn";

export const DEMO_PERSONAS = [
  { id: "p1", season: "soft-autumn" }, // 东亚，暖调
  { id: "p2", season: "soft-summer" }, // 北欧，冷柔
  { id: "p3", season: "warm-spring" }, // 草莓金发，暖亮
  { id: "p4", season: "deep-winter" }, // 东亚，瓷白肌黑发，冷深
  { id: "p5", season: "soft-summer" }, // 银发 50+
  { id: "p6", season: "deep-autumn" }, // 中东 / 南亚，暖深
  { id: "p7", season: "deep-autumn" }, // 拉丁裔 40 岁，暖深
] as const;

export type DemoPersonaId = (typeof DEMO_PERSONAS)[number]["id"];

const IDS = new Set<string>(DEMO_PERSONAS.map((p) => p.id));

export function isPersonaId(value: unknown): value is DemoPersonaId {
  return typeof value === "string" && IDS.has(value);
}

/**
 * 每种语言默认展示的人物：中日韩用东亚人物，其余语言各用不同的人物，整站看起来不是同一张脸。
 * 用户可以在示例页上方的选择条里换成「更像自己」的人物，也可以用 ?persona= 直接指定。
 */
const DEFAULT_BY_LOCALE: Record<string, DemoPersonaId> = {
  zh: "p1",
  ja: "p1",
  ko: "p1",
  en: "p3",
  es: "p7",
  fr: "p2",
  de: "p5",
  it: "p4",
  ru: "p2",
  tr: "p6",
};

/**
 * 首页、试用页预览条里那几张静态成品图（自拍 + 四页报告截图）：只做了两套。
 * 中日韩用东亚人物，其余语言用欧美人物（付费用户主要在美国和欧洲）；首页这张自拍同时是搜索结果缩略图。
 */
const SHOWCASE = {
  p1: {
    persona: "p1",
    season: "soft-autumn",
    parent: "autumn",
    selfie: "/images/showcase/before-color.webp",
    cover: "/images/examples/color_thumb_season_v2.webp",
    palette: "/images/examples/color_palette.webp",
    avoid: "/images/examples/color_thumb_avoid.webp",
    lookbook: "/images/examples/color_lookbook.webp",
  },
  p3: {
    persona: "p3",
    season: "warm-spring",
    parent: "spring",
    selfie: "/images/showcase/before-color-p3.webp",
    cover: "/images/examples/color_thumb_season_p3.webp",
    palette: "/images/examples/color_palette_p3.webp",
    avoid: "/images/examples/color_thumb_avoid_p3.webp",
    lookbook: "/images/examples/color_lookbook_p3.webp",
  },
} as const;

export function showcaseFor(locale: string) {
  return SHOWCASE[DEFAULT_BY_LOCALE[locale] === "p1" ? "p1" : "p3"];
}

export function defaultPersona(locale: string): DemoPersonaId {
  return DEFAULT_BY_LOCALE[locale] ?? "p3";
}

/** 季型 → 同一个色彩家族（春夏秋冬）里最合适的示例人物：季型完全一致优先，其次同家族，都没有就用第一位 */
export function personaForSeason(season: string | null | undefined): DemoPersonaId {
  if (!season) return DEMO_PERSONAS[0].id;
  const exact = DEMO_PERSONAS.find((p) => p.season === season);
  if (exact) return exact.id;
  const family = season.split("-").pop();
  const sameFamily = DEMO_PERSONAS.find((p) => p.season.split("-").pop() === family);
  return (sameFamily ?? DEMO_PERSONAS[0]).id;
}

/** 解析 ?persona= / 默认值：不认识的值回落到该语言的默认人物 */
export function resolvePersona(requested: string | null | undefined, locale: string): DemoPersonaId {
  return isPersonaId(requested) ? requested : defaultPersona(locale);
}

export function personaSeason(id: DemoPersonaId): string {
  return DEMO_PERSONAS.find((p) => p.id === id)?.season ?? DEMO_PERSONAS[0].season;
}

/** 人物素材的逻辑路径前缀（本站同源）：直接拿来 fetch JSON 可以；图片要经 personaImage / cdn() 取 CDN 地址 */
export function personaBase(id: DemoPersonaId): string {
  return `/demo/personas/${id}`;
}

/** 人物目录下某张图片的 CDN 地址，如 personaImage("p1", "tiles/drape_v2_0.webp") */
export function personaImage(id: DemoPersonaId, file: string): string {
  return cdn(`${personaBase(id)}/${file}`);
}

export function personaPhoto(id: DemoPersonaId): string {
  return personaImage(id, "selfie.webp");
}

export function personaAvatar(id: DemoPersonaId): string {
  return personaImage(id, "avatar.webp");
}
