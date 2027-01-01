/**
 * 博客文章 → 最相关的 AI 工具。
 * 之前所有文章的 CTA 都指向 /try（默认工具），读「眼镜选择」的人落地后看到的却是通用色彩分析，转化链路断了一环。
 * 这里按文章 slug（各语种相同）判断主题，CTA 直接带 ?type= 预选对应工具。
 */
import { cdn } from "./cdn";
import { personaForSeason, type DemoPersonaId } from "./demo-personas";

export type ToolType =
  | "color_analysis"
  | "makeup"
  | "face_shape"
  | "hair_preview"
  | "outfit_color"
  | "glasses_match"
  | "occasion_makeup"
  | "jewelry_guide"
  | "glow_up_report"
  | "style_personality"
  | "celebrity_match"
  | "seasonal_outfit"
  | "holiday_look"
  | "aesthetic_style";

const TOOL_TYPES: readonly string[] = [
  "color_analysis",
  "makeup",
  "face_shape",
  "hair_preview",
  "outfit_color",
  "glasses_match",
  "occasion_makeup",
  "jewelry_guide",
  "glow_up_report",
  "style_personality",
  "celebrity_match",
  "seasonal_outfit",
  "holiday_look",
  "aesthetic_style",
];

/** 分享页等处拿到的是后端返回的字符串类型，先判断是不是这 14 个工具之一再去取对应文案 */
export function isToolType(value: string): value is ToolType {
  return TOOL_TYPES.includes(value);
}

/**
 * 专为某个工具写的文章：CTA 必须指向它自己的工具，不依赖下面的正则（slug 里带 outfit 的文章很容易被通用的穿搭配色规则抢走）。
 * 以后给新工具写专题文章，先在这里登记一行。
 */
const BLOG_TOOL_OVERRIDES: Record<string, ToolType> = {
  "seasonal-outfit-ideas-color-season": "seasonal_outfit",
  "holiday-outfit-colors-color-season": "holiday_look",
  "what-fashion-aesthetic-am-i": "aesthetic_style",
};

/** 顺序即优先级：越具体的越靠前（例如 occasion-makeup 要先于 makeup，face-shape-hairstyle 要先于 hair） */
const SLUG_RULES: Array<[RegExp, ToolType]> = [
  // 新的三个工具的主题最具体，放在最前面：节日穿搭不能被下面的 outfit 规则抢走，胶囊衣橱 / 四季穿搭也一样
  [/holiday|christmas|new-years?-eve|valentine|lunar-new-year/, "holiday_look"],
  [/aesthetic/, "aesthetic_style"],
  [/seasonal-outfit|four-season|year-round|capsule/, "seasonal_outfit"],
  [/glasses|sunglasses|frames/, "glasses_match"],
  [/jewelry|earring|accessor|necklace|metals/, "jewelry_guide"],
  [/celebrity/, "celebrity_match"],
  [/glow-?up/, "glow_up_report"],
  [/occasion/, "occasion_makeup"],
  [/face-shape|eyebrow/, "face_shape"],
  [/hair|blonde|brunette|highlight|balayage/, "hair_preview"],
  [/makeup|lipstick|lip-color|foundation|blush|eyeshadow|contour|concealer/, "makeup"],
  [/outfit|wardrobe|clothes|wedding|capsule|shopping|dress/, "outfit_color"],
  [/personality|style-type/, "style_personality"],
];

export function detectToolType(slug: string): ToolType {
  const s = slug.toLowerCase();
  const pinned = BLOG_TOOL_OVERRIDES[s];
  if (pinned) return pinned;
  for (const [pattern, type] of SLUG_RULES) {
    if (pattern.test(s)) return type;
  }
  return "color_analysis";
}

/** 每个工具互补的「下一步」工具，用在文章底部的相关工具模块 */
const COMPLEMENTS: Record<ToolType, ToolType[]> = {
  color_analysis: ["makeup", "hair_preview", "outfit_color"],
  makeup: ["color_analysis", "face_shape", "occasion_makeup"],
  face_shape: ["hair_preview", "glasses_match", "color_analysis"],
  hair_preview: ["color_analysis", "face_shape", "makeup"],
  outfit_color: ["color_analysis", "seasonal_outfit", "style_personality"],
  glasses_match: ["face_shape", "color_analysis", "jewelry_guide"],
  occasion_makeup: ["makeup", "holiday_look", "color_analysis"],
  jewelry_guide: ["color_analysis", "outfit_color", "makeup"],
  glow_up_report: ["color_analysis", "makeup", "hair_preview"],
  style_personality: ["aesthetic_style", "outfit_color", "color_analysis"],
  celebrity_match: ["color_analysis", "makeup", "hair_preview"],
  seasonal_outfit: ["color_analysis", "outfit_color", "holiday_look"],
  holiday_look: ["color_analysis", "makeup", "seasonal_outfit"],
  aesthetic_style: ["style_personality", "seasonal_outfit", "color_analysis"],
};

export function getComplementaryTools(type: ToolType): ToolType[] {
  return COMPLEMENTS[type];
}

/** 免费的肤色底调测试（网页工具，不用上传照片） */
export const UNDERTONE_TEST_HREF = "/tools/undertone-test";

/**
 * 这类文章的读者多半是来查一个答案（「哪个民族是橄榄肤色」「亚洲肤色色卡」），还没打算上传自拍；
 * 这时给一条不用照片的低门槛路（底调测试）。GA4 里 olive 簇通过底调测试进 /try 的比例约 25%，比文章里直接点 CTA 的 11% 还高。
 * 只在底调 / 肤色相关的主题上推荐，别的主题（发色、穿搭、眼镜…）推底调测试是文不对题。
 */
export function hasUndertoneQuiz(slug: string): boolean {
  return /undertone|skin-tone|cool-tone|warm-tone|olive|ethnicity|foundation|lip-color/.test(slug.toLowerCase());
}

/** 站内路径（交给 next-intl 的 Link 处理语言前缀）。站内链接不加 UTM，否则会覆盖 GA 里的真实来源。 */
export function toolHref(type: ToolType): string {
  return `/try?type=${type}`;
}

/**
 * 「先看示例」入口：落地 /try 后直接展示该工具的完整示例（用示例照片，不用上传、不扣额度）。
 * 内容页（对比 / 季型 / 名人 / 脸型 / 博客）用它给「还没想好要不要传照片」的访客一条一步到位的路。
 */
export function sampleHref(type: ToolType, season?: string | null, persona?: DemoPersonaId | null): string {
  const base = `/try?type=${type}&sample=1`;
  // 文章讲的是某类人群 / 肤色（见 BLOG_CTA_VARIANTS）：直接指定示例人物
  if (persona) return `${base}&persona=${persona}`;
  // 页面讲的是哪个季型，示例就挑同一个色彩家族的示例人物：访客点进去先看到「和这页说的是同一类人」
  return season ? `${base}&persona=${personaForSeason(season)}` : base;
}

/**
 * 个别文章的 CTA 变体：读者带着具体问题来（「亚洲肤色色卡」「哪个民族是橄榄肤色」），
 * 通用的「Find my color season」和他的问题对不上，示例报告默认又是按语种挑的人物（英文默认 p3，一位草莓金发的白人模特）。
 * 变体做两件事：① 标题 / 按钮换成和肤色问题相连的一句（messages 的 blog.cta.<copy>；报告里确实有 skin_tone 和 undertone 两项结论）；
 * ② 示例报告换成和文章讲的人群对得上的示例人物。
 * 只对数据里证明「CTA 与问题不连」的文章开，别的文章不动；要扩到别的文章在这里加一行即可。
 */
export interface BlogCtaVariant {
  /** 文案：blog.cta.<copy>.title / .button */
  copy: "skin";
  /** 示例报告里用哪位示例人物 */
  persona: DemoPersonaId;
  /** CTA 缩略图（OSS 上 images/examples 下的文件名，不带扩展名）；不写就用全站通用的示例报告图（东亚人物 p1） */
  thumb?: string;
}

export const BLOG_CTA_VARIANTS: Record<string, BlogCtaVariant> = {
  // 亚洲肤色色卡：示例用东亚人物 p1（暖调），缩略图本来就是 p1 的封面
  "asian-skin-tone-chart": { copy: "skin", persona: "p1" },
  // 各民族的橄榄肤色：示例用 p6（中东 / 南亚，报告里写着 golden-olive undertone）；缩略图是 p6 的封面（深森林绿 vs 浅粉的披布对比）
  "olive-skin-by-ethnicity": { copy: "skin", persona: "p6", thumb: "color_thumb_p6_v2" },
  "olive-skin-tone-chart": { copy: "skin", persona: "p6", thumb: "color_thumb_p6_v2" },
};

export function blogCtaVariant(slug: string): BlogCtaVariant | null {
  return BLOG_CTA_VARIANTS[slug] ?? null;
}

/**
 * 「答案刚给完」的卡片默认插在 Quick answer 之后。但读者是来看表的文章（色卡 / 色值），
 * 在表之前插一张卡片正好挡在他要看的东西前面——这种文章把卡片放到表之后（第 beforeH2 个二级标题之前），
 * 并换成和表相连的文案（messages 的 blog.answerCta.<copy>）。
 * 各语种译文的二级标题个数一致（asian-skin-tone-chart 的 10 个语种都是 10 个），按序号切是稳的；加减章节时记得同步这里。
 */
export interface BlogAnswerSlot {
  beforeH2: number;
  copy: "chart" | "lip";
}

export const BLOG_ANSWER_SLOTS: Record<string, BlogAnswerSlot> = {
  // 第 3 节是 12 色色卡表，第 4 节「How to Find Your Depth」之前就是表刚看完的地方
  "asian-skin-tone-chart": { beforeH2: 4, copy: "chart" },
  "olive-skin-tone-chart": { beforeH2: 4, copy: "chart" },
  "olive-skin-lip-color-guide": { beforeH2: 5, copy: "lip" },
};

export function blogAnswerSlot(slug: string): BlogAnswerSlot | null {
  return BLOG_ANSWER_SLOTS[slug] ?? null;
}

/** 名人匹配已并入色彩报告的「同季名人」一章，所以示例图是那一章的截图；其余工具是 report_<type>.webp */
const EXAMPLE_REPORT_FILE: Record<ToolType, string> = {
  // _v2：报告封面换成披布对比图后重截的（CDN 缓存 7 天，换文件名才能立刻生效）；其余工具的示例图还是旧文件名
  color_analysis: "report_color_analysis_v2",
  makeup: "report_makeup",
  face_shape: "report_face_shape",
  hair_preview: "report_hair_preview",
  outfit_color: "report_outfit_color",
  glasses_match: "report_glasses_match",
  occasion_makeup: "report_occasion_makeup",
  jewelry_guide: "report_jewelry_guide",
  glow_up_report: "report_glow_up_report",
  style_personality: "report_style_personality",
  celebrity_match: "report_celebrity_season",
  seasonal_outfit: "report_seasonal_outfit",
  holiday_look: "report_holiday_look",
  aesthetic_style: "report_aesthetic_style",
};

/** 该工具的示例报告缩略图（OSS 上 images/examples 下，每个 ToolType 一张）；返回 CDN 绝对地址 */
export function exampleReportImage(type: ToolType, variant?: BlogCtaVariant | null): string {
  return cdn(`/images/examples/${variant?.thumb ?? EXAMPLE_REPORT_FILE[type]}.webp`);
}

/**
 * 很多文章正文里已经把 frontmatter 的问题写成小标题或加粗行（自带 FAQ 小节），文末再列一遍就成了两套 FAQ。
 * 只返回正文里没出现过的问题；结构化数据仍用全部问答（其余的在正文里可见）。
 */
export function faqNotInBody<T extends { q: string }>(content: string, faq: T[]): T[] {
  const norm = (text: string) => text.toLowerCase().replace(/[\p{P}\p{S}\s]+/gu, "");
  const asked = [...content.matchAll(/^#{2,4}\s+(.+)$|\*\*([^*\n]+?)\*\*/gm)].map((m) => norm(m[1] ?? m[2]));
  return faq.filter(({ q }) => !asked.some((line) => line.includes(norm(q))));
}
