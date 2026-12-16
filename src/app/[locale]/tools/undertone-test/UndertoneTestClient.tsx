"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { trackEvent } from "@/lib/analytics";
import { ShareQuizResult } from "@/components/ShareQuizResult";
import { QuizCta } from "@/components/QuizCta";
import {
  InfoCard,
  onTryLinkClick,
  optionVisualClass,
  QuizArches,
  QuizColumn,
  QuizOption,
  QuizProgress,
  QuizStage,
  QuizStart,
  ResultHeader,
  ResultSurface,
  useOptionPicker,
} from "@/components/QuizKit";
import { BlushVisual, FabricVisual, MetalDisc, SwatchRow, VeinVisual } from "@/components/quiz-visuals";
import { UNDERTONE_QUESTIONS as QUESTIONS, UNDERTONE_SWATCHES as SWATCHES, undertoneFromPicks, type Undertone } from "@/lib/undertone-data";

/** 每题每个选项对应的图示（key 是 colorQuiz 里的选项 key：q1 手腕血管、q2 首饰、q4 白布 vs 米白布、q8 脸颊泛红） */
const OPTION_VISUALS: Record<string, (className: string) => ReactNode> = {
  q1a: (c) => <VeinVisual kind="blue" className={c} />,
  q1b: (c) => <VeinVisual kind="green" className={c} />,
  q1c: (c) => <VeinVisual kind="mix" className={c} />,
  q2a: (c) => <MetalDisc kind="silver" className={c} />,
  q2b: (c) => <MetalDisc kind="gold" className={c} />,
  q2c: (c) => <MetalDisc kind="both" className={c} />,
  q4a: (c) => <FabricVisual kind="white" className={c} />,
  q4b: (c) => <FabricVisual kind="ivory" className={c} />,
  q4c: (c) => <FabricVisual kind="both" className={c} />,
  q8a: (c) => <BlushVisual kind="pink" className={c} />,
  q8b: (c) => <BlushVisual kind="peach" className={c} />,
  q8c: (c) => <BlushVisual kind="none" className={c} />,
};

/** 结果里「适合的金属」：对应 <tone>_metals 文案里列的那几种（金属本身不分语种，名字在文案里） */
const METALS: Record<Undertone, ("gold" | "bronze" | "rose" | "silver" | "both")[]> = {
  warm: ["gold", "bronze", "rose"],
  cool: ["silver"],
  neutral: ["both", "rose"],
};

/** 「要避开的颜色」的代表色，对应 <tone>_avoid 文案 */
const AVOID_SWATCHES: Record<Undertone, string[]> = {
  warm: ["#D6E6F5", "#E3D9F2", "#9AA5B1", "#E052A0", "#FFFFFF"],
  cool: ["#FF8C00", "#E1AD01", "#8B5A2B", "#FFD700", "#B7410E"],
  neutral: ["#39FF14", "#FF2BD6", "#B9B2A8", "#9A948C"],
};

/** 首屏的三张拱形照（lookbook 已有的妆容照）：冷 → 中性 → 暖，右下角叠对应的金属圆片 */
const START_ARCHES: { tone: Undertone; photo: string; metal: "silver" | "both" | "gold" }[] = [
  { tone: "cool", photo: "cool-winter", metal: "silver" },
  { tone: "neutral", photo: "soft-summer", metal: "both" },
  { tone: "warm", photo: "warm-autumn", metal: "gold" },
];

/**
 * embedded：在别人网站的 iframe 里显示（/embed 路由）。去掉大留白、照片和分享按钮，转化入口改为新标签页。
 * cta：结果页的转化卡（服务端渲染好的 FeatureCta；FeatureCta 依赖 next-intl/server，不能在客户端组件里直接引用）。
 */
export function UndertoneTestClient({ embedded = false, cta }: { embedded?: boolean; cta?: ReactNode }) {
  const t = useTranslations("quiz");
  const cq = useTranslations("colorQuiz");
  const ut = useTranslations("undertoneTest");
  const [current, setCurrent] = useState(-1);
  // 每题选了第几个选项；结果由这些选择现算，点「上一题」重选时不会重复计分，回到上一题也能看到当时的选择
  const [choices, setChoices] = useState<number[]>([]);
  const [result, setResult] = useState<Undertone | null>(null);
  const { pending, choose } = useOptionPicker();

  const vs = optionVisualClass("square", embedded);

  function handleAnswer(optionIndex: number) {
    choose(optionIndex, () => {
      const next = [...choices.slice(0, current), optionIndex];
      setChoices(next);
      if (current < QUESTIONS.length - 1) {
        setCurrent(current + 1);
        return;
      }
      const finalResult = undertoneFromPicks(next.map((opt, qi) => QUESTIONS[qi].options[opt]?.score ?? null));
      setResult(finalResult);
      trackEvent("undertone_test_completed", { result: finalResult });
    });
  }

  function start() {
    setCurrent(0);
    trackEvent("undertone_test_started");
  }

  function reset() {
    setCurrent(-1);
    setChoices([]);
    setResult(null);
  }

  if (result) {
    const metalsCard = (
      <InfoCard tone="gold" label={ut("metalsLabel")}>
        <div className="flex items-center gap-3">
          <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            {METALS[result].map((kind, i) => (
              <MetalDisc key={`${kind}-${i}`} kind={kind} className={embedded ? "h-9 w-9" : "h-11 w-11"} />
            ))}
          </div>
          <p className="text-sm leading-relaxed text-foreground/90">{ut(`${result}_metals`)}</p>
        </div>
      </InfoCard>
    );
    const bestCard = (
      <InfoCard tone="good" label={cq("bestColors")}>
        <SwatchRow colors={SWATCHES[result].slice(0, 5)} size={embedded ? "sm" : "md"} />
        <p className="text-sm leading-relaxed text-foreground/90">{ut(`${result}_best`)}</p>
      </InfoCard>
    );
    const avoidCard = (
      <InfoCard tone="bad" label={cq("avoidColors")}>
        <SwatchRow colors={AVOID_SWATCHES[result]} size={embedded ? "sm" : "md"} crossed />
        <p className="text-sm leading-relaxed text-foreground/90">{ut(`${result}_avoid`)}</p>
      </InfoCard>
    );

    if (embedded) {
      return (
        <QuizStage embedded>
          <div className="quiz-step-in">
            <ResultSurface embedded>
              <ResultHeader embedded eyebrow={t("resultTitle")} title={ut(`${result}_title`)} description={ut(`${result}_desc`)} />
              <div className="mt-4 space-y-3 text-left">
                {metalsCard}
                <div className="grid gap-3 sm:grid-cols-2">
                  {bestCard}
                  {avoidCard}
                </div>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">{ut("resultNote")}</p>
              <button type="button" onClick={reset} className="mt-3 text-sm text-muted-foreground underline">
                {t("retakeQuiz")}
              </button>
            </ResultSurface>
            <QuizCta quiz="undertone-test" />
          </div>
        </QuizStage>
      );
    }

    return (
      <QuizStage>
        <QuizColumn size="lg" className="quiz-step-in">
          <ResultSurface>
            <div className="bg-gradient-to-b from-primary/[0.08] to-transparent px-5 pb-2 pt-8 sm:px-10 sm:pt-10">
              <ResultHeader eyebrow={t("resultTitle")} title={ut(`${result}_title`)} description={ut(`${result}_desc`)} />
              <SwatchRow colors={SWATCHES[result]} size="lg" className="mt-6 justify-center" />
            </div>

            <div className="space-y-6 px-5 pb-7 pt-6 sm:px-8 sm:pb-9">
              <div className="grid gap-3.5 md:grid-cols-2">
                <div className="md:col-span-2">{metalsCard}</div>
                {bestCard}
                {avoidCard}
              </div>

              <p className="text-center text-xs text-muted-foreground">{ut("resultNote")}</p>

              {cta && <div onClickCapture={(e) => onTryLinkClick(e, "undertone_test_cta_clicked", result)}>{cta}</div>}

              <div className="text-center">
                <ShareQuizResult resultLabel={ut(`${result}_title`)} campaign="undertone-test" cardKey={`undertone-${result}`} />
                <button type="button" onClick={reset} className="mt-4 text-sm text-muted-foreground underline">
                  {t("retakeQuiz")}
                </button>
              </div>
            </div>
          </ResultSurface>
        </QuizColumn>
      </QuizStage>
    );
  }

  if (current === -1) {
    const visual = embedded ? undefined : (
      <QuizArches
        labelsBelow
        items={START_ARCHES.map((a) => ({
          slug: a.photo,
          label: ut(`${a.tone}_title`),
          badge: <MetalDisc kind={a.metal} className="h-10 w-10 sm:h-11 sm:w-11" />,
        }))}
      />
    );
    return (
      <QuizStage embedded={embedded}>
        <QuizStart
          embedded={embedded}
          title={ut("title")}
          description={ut.has("description") ? ut("description") : undefined}
          startLabel={t("startQuiz")}
          note={ut("noAccount")}
          onStart={start}
          visual={visual}
        />
      </QuizStage>
    );
  }

  const q = QUESTIONS[current];
  const selected = pending ?? choices[current] ?? null;

  return (
    <QuizStage embedded={embedded}>
      <QuizColumn>
        <QuizProgress
          index={current}
          total={QUESTIONS.length}
          label={t("question")}
          backLabel={t("prevQuestion")}
          onBack={
            current > 0
              ? () => {
                  // 选项停留的 0.2 秒里不响应返回，否则定时器提交时会按旧的题号翻页
                  if (pending === null) setCurrent(current - 1);
                }
              : undefined
          }
        />
        <div key={current} className="quiz-step-in">
          <h2 className={`font-serif font-bold leading-snug ${embedded ? "text-xl" : "text-2xl sm:text-3xl"}`}>{cq(q.key)}</h2>
          <div className="mt-5 space-y-3 sm:mt-6">
            {q.options.map((option, i) => (
              <QuizOption
                key={option.key}
                label={cq(option.key)}
                visual={OPTION_VISUALS[option.key]?.(vs)}
                selected={selected === i}
                disabled={pending !== null && pending !== i}
                compact={embedded}
                onSelect={() => handleAnswer(i)}
              />
            ))}
          </div>
        </div>
      </QuizColumn>
    </QuizStage>
  );
}
