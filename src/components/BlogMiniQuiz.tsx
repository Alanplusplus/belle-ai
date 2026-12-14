"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";
import { markExposed, useExperiment } from "@/lib/experiments";
import { UNDERTONE_QUESTIONS, UNDERTONE_SWATCHES, undertoneFromPicks, type Undertone } from "@/lib/undertone-data";

/**
 * 底调 / 肤色类文章里的内嵌小测（实验 blog_quiz，实验组才显示）。
 *
 * 为什么放在文章里：这类文章（亚洲肤色色卡、olive 簇）占谷歌博客点击的约 75%，读者多半是来查一个答案、还没打算上传自拍；
 * 原来给他们的低门槛入口是「底调测试」页的链接，要离开文章、再做完、再点一次才到 /try。
 * 这里把 4 道题直接放在文章里，30 秒做完，结果页再给一个去 /try 的按钮——做完小测的人已经对「自己是什么色」有了答案和兴趣。
 * 题目、结果文案、代表色和独立测试页（/tools/undertone-test）共用同一份（undertone-data + colorQuiz / undertoneTest 文案）。
 *
 * 曝光 = 打开了一篇带这个位置的文章（实验组和对照组同一时刻记）；事件：
 * blog_quiz_shown（卡片滚进视野）/ blog_quiz_started / blog_quiz_completed / blog_quiz_cta_clicked，
 * 点结果里的按钮同时记 blog_cta_click（cta_location: mini_quiz），和其它博客入口放在同一个报表里对比。
 * 不上传、不收集任何照片或个人信息。
 */
export function BlogMiniQuiz({
  slug,
  tool,
  href,
  buttonLabel,
}: {
  slug: string;
  tool: string;
  /** 结果页的主按钮去哪（本篇文章对应工具的 /try?type=…） */
  href: string;
  /** 主按钮文案：和文章顶部 / 底部 CTA 同一句（blog.cta.<工具>.button） */
  buttonLabel: string;
}) {
  const variant = useExperiment("blog_quiz");
  useEffect(() => {
    markExposed("blog_quiz");
  }, []);
  if (variant !== "test") return null;
  return <QuizCard slug={slug} tool={tool} href={href} buttonLabel={buttonLabel} />;
}

function QuizCard({ slug, tool, href, buttonLabel }: { slug: string; tool: string; href: string; buttonLabel: string }) {
  const t = useTranslations("miniQuiz");
  const q = useTranslations("quiz");
  const cq = useTranslations("colorQuiz");
  const ut = useTranslations("undertoneTest");
  const b = useTranslations("blog");
  const rootRef = useRef<HTMLElement>(null);
  const [step, setStep] = useState(-1);
  // 每题的选择单独记录（而不是累加分数），点「上一题」重选时不会重复计分
  const [picks, setPicks] = useState<(Undertone | null)[]>([]);
  const [result, setResult] = useState<Undertone | null>(null);

  // 卡片真正滚进视野才记「看到了」（曝光是打开文章，这里是更严格的「看到了模块」，用来算参与率的分母）
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          trackEvent("blog_quiz_shown", { post: slug });
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [slug]);

  const start = () => {
    trackEvent("blog_quiz_started", { post: slug });
    setStep(0);
  };

  const answer = (score?: Undertone) => {
    const next = [...picks.slice(0, step), score ?? null];
    setPicks(next);
    if (step < UNDERTONE_QUESTIONS.length - 1) {
      setStep(step + 1);
      return;
    }
    const finalResult = undertoneFromPicks(next);
    setResult(finalResult);
    trackEvent("blog_quiz_completed", { post: slug, result: finalResult });
  };

  const reset = () => {
    setStep(-1);
    setPicks([]);
    setResult(null);
  };

  const shell = "not-prose my-10 rounded-2xl border border-primary/25 bg-white p-5 sm:p-6";

  if (result) {
    return (
      <aside ref={rootRef} aria-label={ut(`${result}_title`)} className={shell}>
        <div aria-live="polite">
          <p className="text-lg font-bold leading-snug">{ut(`${result}_title`)}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ut(`${result}_desc`)}</p>
          <div className="mt-4 flex gap-2" aria-hidden="true">
            {UNDERTONE_SWATCHES[result].map((color) => (
              <span key={color} className="h-9 w-9 rounded-full border border-border" style={{ backgroundColor: color }} />
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground/80">{ut("metalsLabel")}: </span>
            {ut(`${result}_metals`)}
          </p>
        </div>
        <div className="mt-5 rounded-xl bg-primary/5 p-4">
          <p className="text-sm font-semibold leading-snug">{t("ctaTitle")}</p>
          <div className="mt-3 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-4">
            <Link
              href={href}
              onClick={() => {
                trackEvent("blog_quiz_cta_clicked", { post: slug, result });
                trackEvent("blog_cta_click", { cta_location: "mini_quiz", post: slug, tool });
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 py-2.5 text-center text-sm font-semibold leading-tight text-white shadow-md shadow-primary/25 transition hover:bg-primary-dark sm:whitespace-nowrap"
            >
              {buttonLabel} →
            </Link>
            <span className="text-center text-[11px] text-muted-foreground sm:text-left">{b("sidebarCtaFree")}</span>
          </div>
        </div>
        <button type="button" onClick={reset} className="mt-3 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
          {q("retakeQuiz")}
        </button>
      </aside>
    );
  }

  if (step < 0) {
    return (
      <aside ref={rootRef} aria-label={t("title")} className={shell}>
        <p className="text-base font-bold leading-snug sm:text-lg">{t("title")}</p>
        <p className="mt-1.5 text-sm text-muted-foreground">{t("desc")}</p>
        <button
          type="button"
          onClick={start}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary/25 transition hover:bg-primary-dark"
        >
          {q("startQuiz")}
        </button>
      </aside>
    );
  }

  const question = UNDERTONE_QUESTIONS[step];
  return (
    <aside ref={rootRef} aria-label={t("title")} className={shell}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {q("question")} {step + 1} / {UNDERTONE_QUESTIONS.length}
        </span>
        <div className="mx-3 h-1.5 flex-1 rounded-full bg-muted" aria-hidden="true">
          <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${((step + 1) / UNDERTONE_QUESTIONS.length) * 100}%` }} />
        </div>
      </div>
      <div aria-live="polite">
        <p className="mt-4 text-base font-semibold leading-snug">{cq(question.key)}</p>
        <div className="mt-3 space-y-2.5">
          {question.options.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => answer(option.score)}
              className="w-full rounded-xl border border-border bg-card px-4 py-3 text-left text-sm transition hover:border-primary/50 hover:bg-primary/5"
            >
              {cq(option.key)}
            </button>
          ))}
        </div>
      </div>
      {step > 0 && (
        <button type="button" onClick={() => setStep(step - 1)} className="mt-3 text-xs text-muted-foreground hover:text-foreground">
          &larr; {q("prevQuestion")}
        </button>
      )}
    </aside>
  );
}
