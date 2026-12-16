"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ShareQuizResult } from "@/components/ShareQuizResult";
import { QuizCta } from "@/components/QuizCta";
import { PaletteCardImage } from "@/components/PaletteCardImage";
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
import {
  BlushVisual,
  ContrastVisual,
  EyeVisual,
  FabricVisual,
  HairVisual,
  MetalDisc,
  SunVisual,
  SwatchRow,
  VeinVisual,
} from "@/components/quiz-visuals";
import { Link } from "@/i18n/navigation";
import { trackEvent } from "@/lib/analytics";
import { PARENT_SEASON_COLORS, type ParentSeason } from "@/lib/parent-season-data";

/** 结果页里「大类色板卡片」和 12 季型子型的文案：由服务端页面取好传进来（见 tools/color-quiz/page.tsx） */
export type ParentCardTexts = Record<string, { alt: string; link: string; subs: { slug: string; name: string }[] }>;

/** 每个大类「要避开」的代表色，对应结果文案 result_<season>_avoid 里列的那几类颜色（颜色本身不分语种，名字在文案里） */
const AVOID_SWATCHES: Record<ParentSeason, string[]> = {
  spring: ["#000000", "#1B1B3A", "#9AA5B1", "#800020", "#D6E6F5"],
  summer: ["#FF8C00", "#FFE600", "#E2402A", "#000000", "#8B5A2B"],
  autumn: ["#F8C8DC", "#CFE8FF", "#FFFFFF", "#FF1493", "#9AA5B1"],
  winter: ["#8B5A2B", "#FF8C00", "#A59B8F", "#C19A6B", "#E3CBA5"],
};

/** 首屏的四张拱形照：每个大类挑一个代表性的子季型（lookbook 里已有的妆容照） */
const START_ARCHES: { season: ParentSeason; photo: string }[] = [
  { season: "spring", photo: "warm-spring" },
  { season: "summer", photo: "cool-summer" },
  { season: "autumn", photo: "warm-autumn" },
  { season: "winter", photo: "cool-winter" },
];

type Question = {
  id: string;
  question: string;
  options: { label: string; scores: Record<string, number>; visual: ReactNode }[];
};

/**
 * embedded：在别人网站的 iframe 里显示（/embed 路由）。去掉大留白、照片和分享按钮，转化入口改为新标签页。
 * parentCards：结果页的色板卡片的图片说明、链接文字和子季型名称。这几条文案在 paletteHub / colorGuide / sd 命名空间里，
 * 而这些命名空间不在客户端的语言包里（colorGuide 有十几 KB，放进去会让每个页面都变大），所以不在这里取。
 * cta：结果页的转化卡（服务端渲染好的 FeatureCta，按季型分开，示例报告挑同一色彩家族的人物）；FeatureCta 依赖 next-intl/server，不能在客户端组件里直接引用。
 */
export function ColorQuizClient({
  embedded = false,
  parentCards,
  cta,
}: {
  embedded?: boolean;
  parentCards?: ParentCardTexts;
  cta?: Record<string, ReactNode>;
}) {
  const t = useTranslations("quiz");
  const cq = useTranslations("colorQuiz");
  const [currentQ, setCurrentQ] = useState(-1);
  // 每题选了第几个选项（而不是累加分数），点「上一题」重选时不会重复计分，回到上一题也能看到当时的选择
  const [picks, setPicks] = useState<number[]>([]);
  const [season, setSeason] = useState<ParentSeason | null>(null);
  const { pending, choose } = useOptionPicker();

  const vs = optionVisualClass("square", embedded);

  const questions: Question[] = [
    {
      id: "vein",
      question: cq("q1"),
      options: [
        { label: cq("q1a"), scores: { cool: 2 }, visual: <VeinVisual kind="blue" className={vs} /> },
        { label: cq("q1b"), scores: { warm: 2 }, visual: <VeinVisual kind="green" className={vs} /> },
        { label: cq("q1c"), scores: { neutral: 2 }, visual: <VeinVisual kind="mix" className={vs} /> },
      ],
    },
    {
      id: "jewelry",
      question: cq("q2"),
      options: [
        { label: cq("q2a"), scores: { cool: 2 }, visual: <MetalDisc kind="silver" className={vs} /> },
        { label: cq("q2b"), scores: { warm: 2 }, visual: <MetalDisc kind="gold" className={vs} /> },
        { label: cq("q2c"), scores: { neutral: 2 }, visual: <MetalDisc kind="both" className={vs} /> },
      ],
    },
    {
      id: "sunReaction",
      question: cq("q3"),
      options: [
        { label: cq("q3a"), scores: { cool: 1, light: 1 }, visual: <SunVisual level={0} className={vs} /> },
        { label: cq("q3b"), scores: { cool: 1 }, visual: <SunVisual level={1} className={vs} /> },
        { label: cq("q3c"), scores: { warm: 1, deep: 1 }, visual: <SunVisual level={2} className={vs} /> },
        { label: cq("q3d"), scores: { warm: 1, deep: 2 }, visual: <SunVisual level={3} className={vs} /> },
      ],
    },
    {
      id: "whiteVsCream",
      question: cq("q4"),
      options: [
        { label: cq("q4a"), scores: { cool: 2, bright: 1 }, visual: <FabricVisual kind="white" className={vs} /> },
        { label: cq("q4b"), scores: { warm: 2, soft: 1 }, visual: <FabricVisual kind="ivory" className={vs} /> },
        { label: cq("q4c"), scores: { neutral: 1 }, visual: <FabricVisual kind="both" className={vs} /> },
      ],
    },
    {
      id: "eyeColor",
      question: cq("q5"),
      options: [
        { label: cq("q5a"), scores: { light: 2, cool: 1 }, visual: <EyeVisual kind="light" className={vs} /> },
        { label: cq("q5b"), scores: { deep: 2 }, visual: <EyeVisual kind="dark" className={vs} /> },
        { label: cq("q5c"), scores: { warm: 1, soft: 1 }, visual: <EyeVisual kind="warm" className={vs} /> },
        { label: cq("q5d"), scores: { cool: 1 }, visual: <EyeVisual kind="cool" className={vs} /> },
      ],
    },
    {
      id: "hairColor",
      question: cq("q6"),
      options: [
        { label: cq("q6a"), scores: { light: 2 }, visual: <HairVisual kind="blonde" className={vs} /> },
        { label: cq("q6b"), scores: { warm: 2 }, visual: <HairVisual kind="auburn" className={vs} /> },
        { label: cq("q6c"), scores: { deep: 1, soft: 1 }, visual: <HairVisual kind="brown" className={vs} /> },
        { label: cq("q6d"), scores: { deep: 2, cool: 1 }, visual: <HairVisual kind="black" className={vs} /> },
        { label: cq("q6e"), scores: { cool: 1, soft: 1 }, visual: <HairVisual kind="ash" className={vs} /> },
      ],
    },
    {
      id: "contrast",
      question: cq("q7"),
      options: [
        { label: cq("q7a"), scores: { bright: 2, deep: 1 }, visual: <ContrastVisual level="high" className={vs} /> },
        { label: cq("q7b"), scores: { neutral: 1 }, visual: <ContrastVisual level="medium" className={vs} /> },
        { label: cq("q7c"), scores: { soft: 2, light: 1 }, visual: <ContrastVisual level="low" className={vs} /> },
      ],
    },
    {
      id: "blush",
      question: cq("q8"),
      options: [
        { label: cq("q8a"), scores: { cool: 1 }, visual: <BlushVisual kind="pink" className={vs} /> },
        { label: cq("q8b"), scores: { warm: 1 }, visual: <BlushVisual kind="peach" className={vs} /> },
        { label: cq("q8c"), scores: { deep: 1 }, visual: <BlushVisual kind="none" className={vs} /> },
      ],
    },
  ];

  function seasonFromPicks(selected: number[]): ParentSeason {
    const scores: Record<string, number> = {};
    selected.forEach((optionIndex, questionIndex) => {
      const option = questions[questionIndex]?.options[optionIndex];
      if (!option) return;
      for (const [key, val] of Object.entries(option.scores)) scores[key] = (scores[key] || 0) + val;
    });
    const warm = scores.warm || 0;
    const cool = scores.cool || 0;
    const light = scores.light || 0;
    const deep = scores.deep || 0;

    if (warm > cool && light >= deep) return "spring";
    if (cool >= warm && light >= deep) return "summer";
    if (warm > cool && deep > light) return "autumn";
    return "winter";
  }

  function handleAnswer(optionIndex: number) {
    choose(optionIndex, () => {
      const next = [...picks.slice(0, currentQ), optionIndex];
      setPicks(next);
      if (currentQ < questions.length - 1) {
        setCurrentQ(currentQ + 1);
        return;
      }
      const finalSeason = seasonFromPicks(next);
      setSeason(finalSeason);
      trackEvent("color_quiz_completed", { result: finalSeason });
    });
  }

  function start() {
    setCurrentQ(0);
    trackEvent("color_quiz_started");
  }

  function reset() {
    setCurrentQ(-1);
    setPicks([]);
    setSeason(null);
  }

  if (season) {
    const parentCard = parentCards?.[season];
    const best = PARENT_SEASON_COLORS[season].map((c) => c.hex);
    const avoid = AVOID_SWATCHES[season];
    const ctaCard = cta?.[season];

    const bestCard = (
      <InfoCard tone="good" label={cq("bestColors")}>
        <SwatchRow colors={best} size="md" />
        <p className="text-sm leading-relaxed text-foreground/90">{cq(`result_${season}_best`)}</p>
      </InfoCard>
    );
    const avoidCard = (
      <InfoCard tone="bad" label={cq("avoidColors")}>
        <SwatchRow colors={avoid} size="md" crossed />
        <p className="text-sm leading-relaxed text-foreground/90">{cq(`result_${season}_avoid`)}</p>
      </InfoCard>
    );

    if (embedded) {
      return (
        <QuizStage embedded>
          <div className="quiz-step-in">
            <ResultSurface embedded>
              <ResultHeader embedded eyebrow={t("resultTitle")} title={cq(`result_${season}_title`)} description={cq(`result_${season}_desc`)} />
              <div className="mt-4 grid gap-3 text-left sm:grid-cols-2">
                {bestCard}
                {avoidCard}
              </div>
              <button type="button" onClick={reset} className="mt-3 text-sm text-muted-foreground underline">
                {t("retakeQuiz")}
              </button>
            </ResultSurface>
            <QuizCta quiz="color-quiz" />
          </div>
        </QuizStage>
      );
    }

    return (
      <QuizStage>
        <QuizColumn size="lg" className="quiz-step-in">
          <ResultSurface>
            <div className="bg-gradient-to-b from-primary/[0.08] to-transparent px-5 pb-2 pt-8 sm:px-10 sm:pt-10">
              <ResultHeader eyebrow={t("resultTitle")} title={cq(`result_${season}_title`)} description={cq(`result_${season}_desc`)} />
            </div>

            {/*
              手机上的顺序：推荐色 / 避开色 → 转化卡 → 色板卡片 → 季型链接 → 分享；
              桌面（md 起）：左边色板卡片、右边推荐 / 避开，下面依次是季型链接、转化卡、分享。
            */}
            <div className="grid gap-5 px-5 pb-7 pt-5 sm:px-8 sm:pb-9 md:grid-cols-[13.5rem_1fr] md:gap-x-5 md:gap-y-6">
              {parentCard && (
                // 结果页是用户的「高光时刻」：给一张可以保存、转发的大类色板卡片，点开是该季型的完整说明
                <Link
                  href={`/color-palette/${season}`}
                  className="order-3 mx-auto block w-44 md:order-none md:col-start-1 md:row-start-1 md:w-full"
                >
                  <PaletteCardImage slug={season} alt={parentCard.alt} sizes="(min-width: 768px) 216px, 176px" className="w-full shadow-lg" />
                </Link>
              )}
              <div
                className={`order-1 space-y-3.5 md:order-none md:row-start-1 ${
                  parentCard ? "md:col-start-2" : "md:col-span-2 md:col-start-1 md:grid md:grid-cols-2 md:gap-3.5 md:space-y-0"
                }`}
              >
                {bestCard}
                {avoidCard}
              </div>

              {parentCard && (
                <div className="order-4 text-center md:order-none md:col-span-2 md:row-start-2">
                  <Link
                    href={`/color-palette/${season}`}
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {parentCard.link} →
                  </Link>
                  {parentCard.subs.length > 0 && (
                    <ul className="mt-3 flex flex-wrap justify-center gap-2">
                      {parentCard.subs.map((sub) => (
                        <li key={sub.slug}>
                          <Link
                            href={`/color-palette/${sub.slug}`}
                            className="inline-block rounded-full border border-gold/50 bg-white px-3.5 py-1.5 text-sm font-medium text-foreground transition hover:border-primary/50 hover:text-primary"
                          >
                            {sub.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {ctaCard && (
                <div
                  className="order-2 md:order-none md:col-span-2 md:row-start-3"
                  onClickCapture={(e) => onTryLinkClick(e, "color_quiz_cta_clicked", season)}
                >
                  {ctaCard}
                </div>
              )}

              <div className="order-5 text-center md:order-none md:col-span-2 md:row-start-4">
                <ShareQuizResult resultLabel={cq(`result_${season}_title`)} campaign="color-quiz" cardKey={`season-${season}`} />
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
      <QuizArches items={START_ARCHES.map((a) => ({ slug: a.photo, label: cq(`result_${a.season}_title`) }))} />
    );
    return (
      <QuizStage embedded={embedded}>
        <QuizStart
          embedded={embedded}
          title={cq("title")}
          description={cq.has("description") ? cq("description") : undefined}
          startLabel={t("startQuiz")}
          note={cq("noAccount")}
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