/**
 * 博客文章 → 最相关的 AI 工具。
 * 之前所有文章的 CTA 都指向 /try（默认工具），读「眼镜选择」的人落地后看到的却是通用色彩分析，转化链路断了一环。
 * 这里按文章 slug（各语种相同）判断主题，CTA 直接带 ?type= 预选对应工具。
 */
import { cdn } from "./cdn";
import { personaForSeason } from "./demo-personas";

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
  | "celebrity_match";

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
];

/** 分享页等处拿到的是后端返回的字符串类型，先判断是不是这 11 个工具之一再去取对应文案 */
export function isToolType(value: string): value is ToolType {
  return TOOL_TYPES.includes(value);
}

/** 顺序即优先级：越具体的越靠前（例如 occasion-makeup 要先于 makeup，face-shape-hairstyle 要先于 hair） */
const SLUG_RULES: Array<[RegExp, ToolType]> = [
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
  outfit_color: ["color_analysis", "jewelry_guide", "style_personality"],
  glasses_match: ["face_shape", "color_analysis", "jewelry_guide"],
  occasion_makeup: ["makeup", "outfit_color", "color_analysis"],
  jewelry_guide: ["color_analysis", "outfit_color", "makeup"],
  glow_up_report: ["color_analysis", "makeup", "hair_preview"],
  style_personality: ["outfit_color", "color_analysis", "jewelry_guide"],
  celebrity_match: ["color_analysis", "makeup", "hair_preview"],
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
export function sampleHref(type: ToolType, season?: string | null): string {
  const base = `/try?type=${type}&sample=1`;
  // 页面讲的是哪个季型，示例就挑同一个色彩家族的示例人物：访客点进去先看到「和这页说的是同一类人」
  return season ? `${base}&persona=${personaForSeason(season)}` : base;
}

/** 名人匹配已并入色彩报告的「同季名人」一章，所以示例图是那一章的截图；其余工具是 report_<type>.webp */
const EXAMPLE_REPORT_FILE: Record<ToolType, string> = {
  color_analysis: "report_color_analysis",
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
};

/** 该工具的示例报告缩略图（OSS 上 images/examples 下，每个 ToolType 一张）；返回 CDN 绝对地址 */
export function exampleReportImage(type: ToolType): string {
  return cdn(`/images/examples/${EXAMPLE_REPORT_FILE[type]}.webp`);
}
