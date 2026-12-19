import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  ogLocale,
  OG_IMAGES,
  TWITTER_IMAGES,
} from "@/lib/seo";
import type { Metadata } from "next";
import { ColorQuizClient, type ParentCardTexts } from "./ColorQuizClient";
import { ClampedIntro } from "@/components/ClampedIntro";
import { ExtraMessages } from "@/components/ExtraMessages";
import { FeatureCta, getFeatureCtaCopy } from "@/components/FeatureCta";
import Image from "@/components/SiteImage";
import { ChromaVisual, DaylightVisual, DepthVisual, MetalDisc } from "@/components/quiz-visuals";
import { ToolFaq, ToolGuide, ToolRelated, type GuideBlock } from "@/components/ToolPageSections";
import { cdn } from "@/lib/cdn";
import { getSeasonsByParent } from "@/lib/color-palette-data";
import { PARENT_SEASONS, PARENT_SEASON_COLORS } from "@/lib/parent-season-data";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, "/tools/color-quiz");
  return {
    title: messages.meta.colorQuizTitle,
    description: messages.meta.colorQuizDescription,
    alternates,
    openGraph: {
      images: OG_IMAGES,
      title: messages.meta.colorQuizTitle,
      description: messages.meta.colorQuizDescription,
      type: "website",
      locale: ogLocale(locale),
      url: alternates.canonical,
    },
    twitter: {
      images: TWITTER_IMAGES,
      card: "summary_large_image",
      title: messages.meta.colorQuizTitle,
      description: messages.meta.colorQuizDescription,
    },
  };
}

export default async function ColorQuizPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const t = await getTranslations({ locale, namespace: "colorQuiz" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const quiz = await getTranslations({ locale, namespace: "quiz" });
  const bt = await getTranslations({ locale, namespace: "blog" });
  const embed = await getTranslations({ locale, namespace: "embed" });
  const ph = await getTranslations({ locale, namespace: "paletteHub" });
  const cg = await getTranslations({ locale, namespace: "colorGuide" });
  const sd = await getTranslations({ locale, namespace: "sd" });
  // 结果页的色板卡片文案和 12 季型子型的名称：这几个命名空间不在客户端语言包里，由这里取好传下去
  const parentCards: ParentCardTexts = Object.fromEntries(
    PARENT_SEASONS.map((season) => {
      const name = cg(`${season}Name`);
      return [
        season,
        {
          alt: ph("cardAltParent", { season: name }),
          link: ph("viewParent", { season: name }),
          subs: getSeasonsByParent(season).map((s) => ({ slug: s.slug, name: sd.has(`${s.slug}.name`) ? sd(`${s.slug}.name`) : s.name })),
        },
      ];
    }),
  );
  // 结果页的转化卡：和功能页 / 季型页 / 博客同一套；按季型各渲染一张，「先看示例」会挑同一色彩家族的示例人物
  const ctaCopy = await getFeatureCtaCopy(locale, "color_analysis");
  const cta = Object.fromEntries(
    PARENT_SEASONS.map((season) => [
      season,
      <FeatureCta key={season} tool="color_analysis" copy={ctaCopy} from="color_quiz" season={season} variant="card" />,
    ]),
  );
  const related = [
    { href: "/color-analysis", label: nav("colorAnalysisGuide") },
    { href: "/personal-color-analysis", label: nav("colorAnalysis") },
    { href: "/tools/undertone-test", label: nav("undertoneTest") },
    // 写真・カメラ診断の専用ページ（只有日语版有，哪个语种写了链接文案就显示）
    ...(t.has("relatedCamera") ? [{ href: "/personal-color-camera", label: t("relatedCamera") }] : []),
    { href: "/lookbook", label: nav("lookbook") },
    { href: "/tools/embed", label: embed("linkLabel") },
  ];

  // 前 4 条所有语种都有；第 5 条起是按搜索问句补的问答，哪个语种写了就显示哪条
  const faqs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    .filter((n) => t.has(`faq${n}Q`))
    .map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));

  // 答案块（怎么判断 / 4 种色型一览 / 测验还是照片）：哪个语种写了就显示；色型名称和推荐色直接读结果页已有文案
  const guideSections: { title: string; blocks: GuideBlock[] }[] = [];
  if (t.has("guideStepsTitle")) {
    const seasons = [
      { key: "spring", under: "guideSpringUndertone", look: "guideSpringLook" },
      { key: "summer", under: "guideSummerUndertone", look: "guideSummerLook" },
      { key: "autumn", under: "guideAutumnUndertone", look: "guideAutumnLook" },
      { key: "winter", under: "guideWinterUndertone", look: "guideWinterLook" },
    ] as const;
    // 四步各配一个小图：自然光下的镜子 → 金银对比 → 深浅 → 清透 / 柔和（和测验里的题目图示同一套画法）
    const stepIcons = [
      <DaylightVisual key="daylight" className="h-12 w-12" />,
      <MetalDisc key="metal" kind="both" className="h-12 w-12" />,
      <DepthVisual key="depth" className="h-12 w-12" />,
      <ChromaVisual key="chroma" className="h-12 w-12" />,
    ];
    // 一览表第一列放该色型的妆容照头像（lookbook 已有素材），最后一列上方放它的代表色块
    const avatarSlug = { spring: "warm-spring", summer: "cool-summer", autumn: "warm-autumn", winter: "cool-winter" } as const;
    guideSections.push(
      { title: t("guideStepsTitle"), blocks: [{ type: "steps", items: [1, 2, 3, 4].map((n) => t(`guideStep${n}`)), icons: stepIcons }] },
      {
        title: t("guideTableTitle"),
        blocks: [
          {
            type: "table",
            head: [t("guideColType"), t("guideColUndertone"), t("guideColLook"), t("guideColColors")],
            rows: seasons.map((s) => ({
              cells: [t(`result_${s.key}_title`), t(s.under), t(s.look), t(`result_${s.key}_best`)],
              lead: (
                <Image
                  src={`${cdn("/images/lookbook")}/${avatarSlug[s.key]}/makeup-natural.webp`}
                  alt=""
                  width={96}
                  height={96}
                  sizes="48px"
                  className="h-12 w-12 rounded-full border-2 border-white object-cover object-top shadow-md ring-1 ring-black/5"
                />
              ),
              swatches: PARENT_SEASON_COLORS[s.key].slice(0, 5).map((c) => c.hex),
            })),
          },
        ],
      },
      { title: t("guideCompareTitle"), blocks: [{ type: "text", paragraphs: [t("guideCompareText")] }] },
    );
  }

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [
    { name: "Color Quiz", path: "/tools/color-quiz" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* colorQuiz 命名空间只在这个页面的客户端组件里用，不放进 layout 的全站语言包（见 layout.tsx 的 CLIENT_NAMESPACES） */}
      <ExtraMessages messages={{ colorQuiz: messages.colorQuiz }}>
        <ColorQuizClient parentCards={parentCards} cta={cta} />
      </ExtraMessages>

      <ClampedIntro text={t("seoIntro")} moreLabel={bt("readMore")} />
      <ToolGuide sections={guideSections} />
      <ToolFaq title={quiz("faqTitle")} faqs={faqs} />
      <ToolRelated title={t("relatedTitle")} links={related} />
    </>
  );
}
