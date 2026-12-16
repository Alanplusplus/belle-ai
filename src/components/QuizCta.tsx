"use client";

import { useLocale, useTranslations } from "next-intl";
import { embedOutboundUrl, type EmbedQuiz } from "@/lib/embed";

/** 测验做完直接带到对应的分析：脸型测验 → 脸型与发型，色彩测验 / 底调测试 → 色彩分析（不再落到默认页让人自己再选一次） */
const TRY_TYPE: Record<EmbedQuiz, "color_analysis" | "face_shape"> = {
  "color-quiz": "color_analysis",
  "undertone-test": "color_analysis",
  "face-shape-quiz": "face_shape",
};

/**
 * 嵌入版（别人网站的 iframe 里）测验结果页底部的「试试 AI 分析」卡片，三个测验共用。
 * 文案不说「更准确」——嵌入页会出现在别人的网站上，而我们不公布准确率；
 * 链接用普通 <a> 在新标签页打开，并带 embed 的 UTM。
 *
 * 站内的转化卡不在这里：由各测验页（服务端）用 FeatureCta 渲染好，再作为 prop 交给测验组件，
 * 和功能页 / 季型页 / 博客用同一套「示例报告缩略图 + 结果型按钮 + 先看示例」。
 */
export function QuizCta({ quiz }: { quiz: EmbedQuiz }) {
  const t = useTranslations("quiz");
  const e = useTranslations("embed");
  const locale = useLocale();
  const type = TRY_TYPE[quiz];

  return (
    <div className="mt-4 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-gold/10 p-4 text-center">
      <h3 className="font-serif text-lg font-bold">{e("ctaTitle")}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{e("ctaDesc")}</p>
      <a
        href={embedOutboundUrl(locale, "/try", quiz, { type })}
        target="_blank"
        rel="noopener"
        className="mt-3 inline-block rounded-full bg-gradient-to-r from-primary to-primary-dark px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary/25 transition hover:shadow-lg"
      >
        {t("tryAiAnalysis")}
      </a>
    </div>
  );
}
