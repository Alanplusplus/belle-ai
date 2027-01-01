import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FeatureCta, FeatureHeroActions, getFeatureCtaCopy } from "@/components/FeatureCta";
import { FeatureHero } from "@/components/FeatureHero";
import { QuickAnswerSection } from "@/components/QuickAnswer";
import { DaylightVisual } from "@/components/quiz-visuals";
import { ToolFaq, ToolGuide, ToolRelated, type GuideBlock } from "@/components/ToolPageSections";
import { getSeasonsByParent } from "@/lib/color-palette-data";
import { PARENT_SEASON_COLORS } from "@/lib/parent-season-data";
import {
  buildAlternatesForLocales,
  buildBreadcrumbJsonLd,
  canonicalUrl,
  ogLocale,
  OG_IMAGES,
  TWITTER_IMAGES,
} from "@/lib/seo";

/**
 * 「パーソナルカラー診断 カメラ / 写真」专用落地页：只做日语版。
 * 这组搜索词（カメラ / 写真 / 当たる / 無料 / アプリ）是日本特有的搜索说法，别的语种没有对应需求，
 * 所以只生成 ja 一个语种；其他语种访问直接 404，也不进 sitemap / hreflang。
 */
const PAGE_LOCALE = "ja";
const PAGE_PATH = "/personal-color-camera";

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: PAGE_LOCALE }];
}

/** 步骤卡片左边的线条小图：和测验页的步骤图同一尺寸（h-12 w-12），只是装饰，文字仍是页面上的真实文本 */
function StepIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-12 w-12 text-primary"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const STEP_ICONS = [
  // 相机
  <StepIcon key="camera">
    <path d="M8 17h6l3-4h14l3 4h6a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V19a2 2 0 0 1 2-2z" />
    <circle cx="24" cy="27" r="7" />
  </StepIcon>,
  // 自然光下的镜子（测验页同款）
  <DaylightVisual key="daylight" className="h-12 w-12" />,
  // AI 解析
  <StepIcon key="ai">
    <path d="M22 7l4 10.5L36.5 21.5 26 25.5 22 36l-4-10.5L7.5 21.5 18 17.5 22 7z" />
    <path d="M38 31l1.6 4.2L44 37l-4.4 1.8L38 43l-1.6-4.2L32 37l4.4-1.8L38 31z" />
  </StepIcon>,
  // 色板
  <StepIcon key="palette">
    <path d="M24 6C14 6 6 14 6 24s8 18 18 18c3 0 4-2 4-4 0-2-1-3-1-5 0-2 2-3 4-3h5c4 0 6-3 6-6 0-8-8-14-20-14z" />
    <circle cx="16" cy="23" r="2" />
    <circle cx="24" cy="15" r="2" />
    <circle cx="33" cy="20" r="2" />
  </StepIcon>,
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== PAGE_LOCALE) notFound();
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternatesForLocales(locale, PAGE_PATH, [PAGE_LOCALE]);
  const title: string = messages.meta.cameraTitle;
  const description: string = messages.meta.cameraDescription;
  return {
    title,
    description,
    alternates,
    openGraph: {
      images: OG_IMAGES,
      title,
      description,
      type: "website",
      locale: ogLocale(locale),
      url: alternates.canonical,
    },
    twitter: {
      images: TWITTER_IMAGES,
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PersonalColorCameraPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== PAGE_LOCALE) notFound();
  setRequestLocale(locale);

  const cta = await getFeatureCtaCopy(locale, "color_analysis");
  const t = await getTranslations({ locale, namespace: "cameraPage" });
  const tp = await getTranslations({ locale, namespace: "tryPage" });
  const sd = await getTranslations({ locale, namespace: "sd" });
  const cg = await getTranslations({ locale, namespace: "colorGuide" });
  const cq = await getTranslations({ locale, namespace: "colorQuiz" });

  const faqs = [5, 2, 1, 3, 4, 6, 7, 8].map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));
  const steps = [1, 2, 3, 4].map((n) => ({ name: t(`step${n}Name`), text: t(`step${n}`) }));

  // 结果怎么看：イエベ / ブルベ → 春夏秋冬 → 12 タイプ。季型名、印象文案都直接读已有文案，色块取各大类的代表色
  const seasonRows = [
    { parent: "spring", nameKey: "ybSeasonSpring", baseKey: "ybBaseWarm", lookKey: "guideSpringLook" },
    { parent: "summer", nameKey: "ybSeasonSummer", baseKey: "ybBaseCool", lookKey: "guideSummerLook" },
    { parent: "autumn", nameKey: "ybSeasonAutumn", baseKey: "ybBaseWarm", lookKey: "guideAutumnLook" },
    { parent: "winter", nameKey: "ybSeasonWinter", baseKey: "ybBaseCool", lookKey: "guideWinterLook" },
  ] as const;

  const guideSections: { title: string; blocks: GuideBlock[] }[] = [
    {
      title: t("howTitle"),
      blocks: [{ type: "text", paragraphs: [t("howP1"), t("howP2"), t("howP3")] }],
    },
    {
      title: t("stepsTitle"),
      blocks: [{ type: "steps", items: steps.map((s) => s.text), icons: STEP_ICONS }],
    },
    {
      title: t("tipsTitle"),
      blocks: [
        {
          type: "table",
          head: [t("tipsColPoint"), t("tipsColGood"), t("tipsColBad")],
          // 第一列带一个编号小圆点：表格会用「带图」版式，手机上每行变成一张小卡（列标题显示在每格上方），不用左右滑动
          rows: [1, 2, 3, 4, 5, 6].map((n) => ({
            cells: [t(`tipsRow${n}Label`), t(`tipsRow${n}Good`), t(`tipsRow${n}Bad`)],
            lead: (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {n}
              </span>
            ),
          })),
          note: t("tipsNote"),
        },
      ],
    },
    {
      title: t("accuracyTitle"),
      blocks: [{ type: "text", paragraphs: [t("accuracyP1"), t("accuracyP2"), t("accuracyP3")] }],
    },
    {
      // 「写真 危険」「写真 安全」の検索に答える節。実際のプライバシーポリシー / データ管理ページの記載と同じ内容だけを書く
      title: t("safetyTitle"),
      blocks: [
        {
          type: "text",
          paragraphs: [t("safetyP1"), t("safetyP2"), t("safetyP3"), t("safetyP4"), t("safetyP5"), t("safetyP6")],
          link: { href: "/data-controls", label: t("safetyLink") },
        },
      ],
    },
    {
      title: t("noPhotoTitle"),
      blocks: [
        { type: "text", paragraphs: [t("noPhotoP1")], link: { href: "/tools/undertone-test", label: t("noPhotoLink1") } },
        { type: "text", paragraphs: [t("noPhotoP2")], link: { href: "/tools/color-quiz", label: t("noPhotoLink2") } },
      ],
    },
    {
      title: t("resultTitle"),
      blocks: [
        { type: "text", paragraphs: [t("resultP1")] },
        {
          type: "table",
          head: [t("resultColSeason"), t("resultColBase"), t("resultColLook"), t("resultColTypes")],
          rows: seasonRows.map((s) => ({
            cells: [
              cg(s.nameKey),
              cg(s.baseKey),
              cq(s.lookKey),
              getSeasonsByParent(s.parent)
                .map((season) => sd(`${season.slug}.name`))
                .join("、"),
            ],
            href: `/color-palette/${s.parent}`,
            swatches: PARENT_SEASON_COLORS[s.parent].map((c) => c.hex),
          })),
        },
        { type: "text", paragraphs: [], link: { href: "/color-analysis#yb", label: t("resultLink") } },
      ],
    },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  // 「写真 1 枚で診断する手順」：页面上的 4 步原文
  const howToJsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: t("stepsTitle"),
    description: t("description"),
    step: steps.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };

  // 免费网页工具：免费起步，没有真实评分数据，不写 aggregateRating
  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t("breadcrumb"),
    description: t("description"),
    url: canonicalUrl(locale, PAGE_PATH),
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Any (web browser)",
    inLanguage: locale,
    offers: { "@type": "Offer", name: t("previewName"), price: "0", priceCurrency: "USD" },
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [{ name: t("breadcrumb"), path: PAGE_PATH }]);

  const related = [
    { href: "/color-analysis", label: t("relGuide") },
    { href: "/personal-color-analysis", label: t("relPca") },
    { href: "/tools/undertone-test", label: t("relUndertone") },
    { href: "/tools/color-quiz", label: t("relQuiz") },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }} />

      <FeatureHero
        title={t("title")}
        description={t("description")}
        image="/images/examples/report_color_analysis_v2.webp"
        sampleLabel={tp("demoBadge")}
        actions={<FeatureHeroActions tool="color_analysis" copy={cta} from="camera_hero" />}
      />

      {/* 要点卡：费用、限制、仕組み、写真の行き先（全站一致的事实，折叠在首屏下面） */}
      <QuickAnswerSection locale={locale} variant="home" collapsed />

      <div className="mx-auto max-w-3xl px-4 py-6">
        <FeatureCta tool="color_analysis" copy={cta} from="camera_mid" />
      </div>

      <ToolGuide sections={guideSections} />

      <ToolFaq title={t("faqTitle")} faqs={faqs} />

      <FeatureCta variant="end" tool="color_analysis" copy={cta} from="camera_end" />

      <ToolRelated title={t("relatedTitle")} links={related} />
    </>
  );
}
