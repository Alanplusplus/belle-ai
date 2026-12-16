"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ShareQuizResult } from "@/components/ShareQuizResult";
import { QuizCta } from "@/components/QuizCta";
import {
  InfoCard,
  onTryLinkClick,
  optionVisualClass,
  QuizColumn,
  QuizOption,
  QuizProgress,
  QuizStage,
  QuizStart,
  ResultHeader,
  ResultSurface,
  useOptionPicker,
} from "@/components/QuizKit";
import {
  CheekVisual,
  ChinVisual,
  FaceShapeGlyph,
  ForeheadJawVisual,
  JawVisual,
  LengthWidthVisual,
  WidestPartVisual,
} from "@/components/quiz-visuals";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";
import { FACE_SHAPE_KEYS, type FaceShapeKey } from "@/lib/face-shape-paths";

type FaceShape = FaceShapeKey;

type Question = {
  question: string;
  options: { label: string; scores: Record<string, number>; visual: ReactNode }[];
};

/**
 * embedded：在别人网站的 iframe 里显示（/embed 路由）。去掉大留白和分享按钮，转化入口改为新标签页。
 * shapeLinks：结果页「脸型详细指南」链接的文案（各脸型页的标题，已按语种取好，key 是脸型）；meta 命名空间不在客户端语言包里，由服务端页面传进来。
 * cta：结果页的转化卡（服务端渲染好的 FeatureCta；FeatureCta 依赖 next-intl/server，不能在客户端组件里直接引用）。
 */
export function FaceShapeQuizClient({
  embedded = false,
  shapeLinks,
  cta,
}: {
  embedded?: boolean;
  shapeLinks?: Record<string, string>;
  cta?: ReactNode;
}) {
  const t = useTranslations("quiz");
  const fq = useTranslations("faceQuiz");
  const [currentQ, setCurrentQ] = useState(-1);
  // 每题选了第几个选项（而不是累加分数），点「上一题」重选时不会重复计分，回到上一题也能看到当时的选择
  const [picks, setPicks] = useState<number[]>([]);
  const [result, setResult] = useState<FaceShape | null>(null);
  const { pending, choose } = useOptionPicker();

  const vt = optionVisualClass("tall", embedded);

  const questions: Question[] = [
    {
      question: fq("q1"),
      options: [
        { label: fq("q1a"), scores: { square: 2, round: 1 }, visual: <ForeheadJawVisual kind="equal" className={vt} /> },
        { label: fq("q1b"), scores: { heart: 2, diamond: 1 }, visual: <ForeheadJawVisual kind="forehead" className={vt} /> },
        { label: fq("q1c"), scores: { triangle: 2 }, visual: <ForeheadJawVisual kind="jaw" className={vt} /> },
        { label: fq("q1d"), scores: { diamond: 2 }, visual: <ForeheadJawVisual kind="cheek" className={vt} /> },
      ],
    },
    {
      question: fq("q2"),
      options: [
        { label: fq("q2a"), scores: { square: 2 }, visual: <JawVisual kind="angular" className={vt} /> },
        { label: fq("q2b"), scores: { round: 2, oval: 1 }, visual: <JawVisual kind="round" className={vt} /> },
        { label: fq("q2c"), scores: { heart: 2 }, visual: <JawVisual kind="pointed" className={vt} /> },
        { label: fq("q2d"), scores: { oval: 1, oblong: 1 }, visual: <JawVisual kind="narrow" className={vt} /> },
      ],
    },
    {
      question: fq("q3"),
      options: [
        { label: fq("q3a"), scores: { round: 2, square: 1 }, visual: <LengthWidthVisual kind="equal" className={vt} /> },
        { label: fq("q3b"), scores: { oval: 2 }, visual: <LengthWidthVisual kind="slightly" className={vt} /> },
        { label: fq("q3c"), scores: { oblong: 2 }, visual: <LengthWidthVisual kind="long" className={vt} /> },
        { label: fq("q3d"), scores: { diamond: 1, heart: 1 }, visual: <LengthWidthVisual kind="wideSpots" className={vt} /> },
      ],
    },
    {
      question: fq("q4"),
      options: [
        { label: fq("q4a"), scores: { heart: 2 }, visual: <WidestPartVisual kind="forehead" className={vt} /> },
        { label: fq("q4b"), scores: { oval: 1, diamond: 2 }, visual: <WidestPartVisual kind="cheek" className={vt} /> },
        { label: fq("q4c"), scores: { triangle: 2 }, visual: <WidestPartVisual kind="jaw" className={vt} /> },
        { label: fq("q4d"), scores: { square: 1, round: 1, oblong: 1 }, visual: <WidestPartVisual kind="even" className={vt} /> },
      ],
    },
    {
      question: fq("q5"),
      options: [
        { label: fq("q5a"), scores: { heart: 2, diamond: 1 }, visual: <ChinVisual kind="pointed" className={vt} /> },
        { label: fq("q5b"), scores: { round: 2, oval: 1 }, visual: <ChinVisual kind="rounded" className={vt} /> },
        { label: fq("q5c"), scores: { square: 2 }, visual: <ChinVisual kind="flat" className={vt} /> },
        { label: fq("q5d"), scores: { oblong: 1, oval: 1 }, visual: <ChinVisual kind="narrow" className={vt} /> },
      ],
    },
    {
      question: fq("q6"),
      options: [
        { label: fq("q6a"), scores: { diamond: 2 }, visual: <CheekVisual kind="high" className={vt} /> },
        { label: fq("q6b"), scores: { oval: 1, heart: 1 }, visual: <CheekVisual kind="medium" className={vt} /> },
        { label: fq("q6c"), scores: { round: 1, square: 1 }, visual: <CheekVisual kind="low" className={vt} /> },
      ],
    },
  ];

  function shapeFromPicks(selected: number[]): FaceShape {
    const scores: Record<string, number> = {};
    selected.forEach((optionIndex, questionIndex) => {
      const option = questions[questionIndex]?.options[optionIndex];
      if (!option) return;
      for (const [key, val] of Object.entries(option.scores)) scores[key] = (scores[key] || 0) + val;
    });
    const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    return (best?.[0] as FaceShape) || "oval";
  }

  function handleAnswer(optionIndex: number) {
    choose(optionIndex, () => {
      const next = [...picks.slice(0, currentQ), optionIndex];
      setPicks(next);
      if (currentQ < questions.length - 1) {
        setCurrentQ(currentQ + 1);
        return;
      }
      const finalShape = shapeFromPicks(next);
      setResult(finalShape);
      trackEvent("face_quiz_completed", { result: finalShape });
    });
  }

  function start() {
    setCurrentQ(0);
    trackEvent("face_quiz_started");
  }

  function reset() {
    setCurrentQ(-1);
    setPicks([]);
    setResult(null);
  }

  if (result) {
    const bestCard = (
      <InfoCard tone="good" label={fq("bestStyles")}>
        <p className="text-sm leading-relaxed text-foreground/90">{fq(`result_${result}_best`)}</p>
      </InfoCard>
    );
    const avoidCard = (
      <InfoCard tone="bad" label={fq("avoidStyles")}>
        <p className="text-sm leading-relaxed text-foreground/90">{fq(`result_${result}_avoid`)}</p>
      </InfoCard>
    );
    const bangsCard = (
      <InfoCard tone="tip" label={fq("bangsGuide")}>
        <p className="text-sm leading-relaxed text-foreground/90">{fq(`result_${result}_bangs`)}</p>
      </InfoCard>
    );

    if (embedded) {
      return (
        <QuizStage embedded>
          <div className="quiz-step-in">
            <ResultSurface embedded>
              <ResultHeader embedded eyebrow={t("resultFaceTitle")} title={fq(`result_${result}_title`)} description={fq(`result_${result}_desc`)} />
              <div className="mt-3 flex justify-center" aria-hidden="true">
                <FaceShapeGlyph shape={result} active className="h-20 w-[3.85rem]" />
              </div>
              <div className="mt-3 grid gap-3 text-left sm:grid-cols-2">
                {bestCard}
                {avoidCard}
                <div className="sm:col-span-2">{bangsCard}</div>
              </div>
              <button type="button" onClick={reset} className="mt-3 text-sm text-muted-foreground underline">
                {t("retakeQuiz")}
              </button>
            </ResultSurface>
            <QuizCta quiz="face-shape-quiz" />
          </div>
        </QuizStage>
      );
    }

    const guideLabel = shapeLinks?.[result];

    return (
      <QuizStage>
        <QuizColumn size="lg" className="quiz-step-in">
          <ResultSurface>
            <div className="bg-gradient-to-b from-primary/[0.08] to-transparent px-5 pb-2 pt-8 sm:px-10 sm:pt-10">
              <ResultHeader eyebrow={t("resultFaceTitle")} title={fq(`result_${result}_title`)} description={fq(`result_${result}_desc`)} />
              <div className="mt-6 flex justify-center drop-shadow-md" aria-hidden="true">
                <FaceShapeGlyph shape={result} active measure className="h-40 w-[7.7rem] sm:h-48 sm:w-[9.25rem]" />
              </div>
              {/* 7 种脸型里你在哪一个 */}
              <ul className="mx-auto mt-5 flex max-w-sm items-end justify-center gap-2 sm:gap-3" aria-hidden="true">
                {FACE_SHAPE_KEYS.map((shape) => (
                  <li key={shape} className={`transition ${shape === result ? "scale-110" : "opacity-45"}`}>
                    <FaceShapeGlyph shape={shape} active={shape === result} className="h-9 w-7 sm:h-11 sm:w-8" />
                  </li>
                ))}
              </ul>
            </div>

            {/* 手机上的顺序：推荐 / 避开 → 转化卡 → 刘海 → 指南链接 → 分享；桌面（md 起）恢复成 DOM 顺序：卡片 → 刘海 → 指南 → 转化卡 → 分享 */}
            <div className="grid gap-x-3.5 gap-y-5 px-5 pb-7 pt-6 sm:px-8 sm:pb-9 md:grid-cols-2 md:gap-y-6">
              <div className="order-1 md:order-none">{bestCard}</div>
              <div className="order-2 md:order-none">{avoidCard}</div>
              <div className="order-4 md:order-none md:col-span-2">{bangsCard}</div>

              {guideLabel && (
                <p className="order-5 text-center md:order-none md:col-span-2">
                  <Link href={`/face-shape/${result}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                    {guideLabel} →
                  </Link>
                </p>
              )}

              {cta && (
                <div className="order-3 md:order-none md:col-span-2" onClickCapture={(e) => onTryLinkClick(e, "face_quiz_cta_clicked", result)}>
                  {cta}
                </div>
              )}

              <div className="order-6 text-center md:order-none md:col-span-2">
                <ShareQuizResult resultLabel={fq(`result_${result}_title`)} campaign="face-shape-quiz" cardKey={`face-${result}`} />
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

  if (currentQ === -1) {
    const visual = embedded ? undefined : (
      <div className="mx-auto w-full max-w-md rounded-3xl border border-white bg-white/80 p-4 shadow-xl shadow-primary/10 backdrop-blur sm:p-5 lg:max-w-none">
        <ul className="flex flex-wrap justify-center gap-y-4" aria-hidden="true">
          {FACE_SHAPE_KEYS.map((shape) => (
            <li key={shape} className="flex w-1/4 flex-col items-center gap-1.5 text-center">
              <FaceShapeGlyph shape={shape} className="h-16 w-12 sm:h-[4.5rem] sm:w-14" />
              <span className="px-0.5 text-[11px] font-medium leading-tight text-muted-foreground sm:text-xs">{fq(`result_${shape}_title`)}</span>
            </li>
          ))}
        </ul>
      </div>
    );
    return (
      <QuizStage embedded={embedded}>
        <QuizStart
          embedded={embedded}
          title={fq("title")}
          description={fq.has("description") ? fq("description") : undefined}
          startLabel={t("startQuiz")}
          note={fq("noAccount")}
          onStart={start}
          visual={visual}
        />
      </QuizStage>
    );
  }

  const q = questions[currentQ];
  const selected = pending ?? picks[currentQ] ?? null;

  return (
    <QuizStage embedded={embedded}>
      <QuizColumn>
        <QuizProgress
          index={currentQ}
          total={questions.length}
          label={t("question")}
          backLabel={t("prevQuestion")}
          onBack={
            currentQ > 0
              ? () => {
                  // 选项停留的 0.2 秒里不响应返回，否则定时器提交时会按旧的题号翻页
                  if (pending === null) setCurrentQ(currentQ - 1);
                }
              : undefined
          }
        />
        <div key={currentQ} className="quiz-step-in">
          <h2 className={`font-serif font-bold leading-snug ${embedded ? "text-xl" : "text-2xl sm:text-3xl"}`}>{q.question}</h2>
          <div className="mt-5 space-y-3 sm:mt-6">
            {q.options.map((option, i) => (
              <QuizOption
                key={i}
                label={option.label}
                visual={option.visual}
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
