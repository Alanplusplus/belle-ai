/** 底调测试的结果类型和每种底调配的代表色（测试页和分享卡共用） */
export type Undertone = "warm" | "cool" | "neutral";

export const UNDERTONES: Undertone[] = ["warm", "cool", "neutral"];

export const UNDERTONE_SWATCHES: Record<Undertone, string[]> = {
  warm: ["#F2A07B", "#E8B04A", "#8A8F3C", "#C4623A", "#D9A066", "#B5651D"],
  cool: ["#B7A6D9", "#E58FB1", "#1F2F5C", "#2E8B6E", "#8E2F5B", "#9AA5B1"],
  neutral: ["#5FA8A0", "#C9909C", "#4FA58A", "#A89080", "#C8403F", "#E0709C"],
};

export type UndertoneOption = { key: string; score?: Undertone };
export type UndertoneQuestion = { key: string; options: UndertoneOption[] };

/**
 * 底调测试的 4 道题：题干与选项复用色彩测验（colorQuiz 命名空间）里已有的底调相关题——
 * 手腕血管、首饰金属、白色 vs 米白、脸颊泛红。独立测试页和博客里的内嵌小测共用同一份。
 */
export const UNDERTONE_QUESTIONS: UndertoneQuestion[] = [
  { key: "q1", options: [{ key: "q1a", score: "cool" }, { key: "q1b", score: "warm" }, { key: "q1c", score: "neutral" }] },
  { key: "q2", options: [{ key: "q2a", score: "cool" }, { key: "q2b", score: "warm" }, { key: "q2c", score: "neutral" }] },
  { key: "q4", options: [{ key: "q4a", score: "cool" }, { key: "q4b", score: "warm" }, { key: "q4c", score: "neutral" }] },
  { key: "q8", options: [{ key: "q8a", score: "cool" }, { key: "q8b", score: "warm" }, { key: "q8c" }] },
];

/** 暖 / 冷哪个多就是哪个；中性分最高、或暖冷打平，结果是中性 */
export function pickUndertone(scores: Record<Undertone, number>): Undertone {
  const { warm, cool, neutral } = scores;
  if (neutral > warm && neutral > cool) return "neutral";
  if (warm > cool) return "warm";
  if (cool > warm) return "cool";
  return "neutral";
}

/** 把每题的选择（没选 / 不计分的是 null）汇总成结果 */
export function undertoneFromPicks(picks: (Undertone | null)[]): Undertone {
  const scores: Record<Undertone, number> = { warm: 0, cool: 0, neutral: 0 };
  for (const pick of picks) if (pick) scores[pick] += 1;
  return pickUndertone(scores);
}

/** 内嵌小测要用到的 colorQuiz / undertoneTest 文案 key：博客页只注入这几条，不把整个命名空间塞进每篇文章 */
export const UNDERTONE_QUIZ_COLOR_KEYS = UNDERTONE_QUESTIONS.flatMap((q) => [q.key, ...q.options.map((o) => o.key)]);
export const UNDERTONE_QUIZ_RESULT_KEYS = [
  "metalsLabel",
  ...(["warm", "cool", "neutral"] as const).flatMap((u) => [`${u}_title`, `${u}_desc`, `${u}_metals`]),
];
