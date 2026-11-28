/** 颜色适合度的展示约定：买前扫一扫（ScanClient）和图片取色（ImageColorPickerClient）共用 */

export type FitTier = "great" | "ok" | "avoid";

/** 评分理由里哪些是「合适」的信号（其余都是减分项） */
export const POSITIVE_REASONS = new Set(["paletteClose", "tempMatch", "depthMatch", "chromaMatch"]);

export const TIER_STYLE: Record<FitTier, { chip: string; bar: string; ring: string }> = {
  great: { chip: "bg-emerald-50 text-emerald-800 border-emerald-200", bar: "bg-emerald-500", ring: "border-emerald-200" },
  ok: { chip: "bg-amber-50 text-amber-800 border-amber-200", bar: "bg-amber-500", ring: "border-amber-200" },
  avoid: { chip: "bg-rose-50 text-rose-800 border-rose-200", bar: "bg-rose-500", ring: "border-rose-200" },
};
