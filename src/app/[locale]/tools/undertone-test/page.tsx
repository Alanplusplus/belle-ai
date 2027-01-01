import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  canonicalUrl,
  ogLocale,
  OG_IMAGES,
  TWITTER_IMAGES,
} from "@/lib/seo";
import type { Metadata } from "next";
import { UndertoneTestClient } from "./UndertoneTestClient";
import { ClampedIntro } from "@/components/ClampedIntro";
import { ExtraMessages } from "@/components/ExtraMessages";
import { FeatureCta, getFeatureCtaCopy } from "@/components/FeatureCta";
import { FabricVisual, MetalDisc, ToneDot, VeinVisual } from "@/components/quiz-visuals";
import { ToolFaq, ToolGuide, ToolRelated, type GuideBlock } from "@/components/ToolPageSections";
import { VideoSection } from "@/components/VideoEmbed";
import { getVideoForTool } from "@/lib/videos";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, "/tools/undertone-test");
  return {
    title: messages.meta.undertoneTitle,
    description: messages.meta.undertoneDescription,
    alternates,
    openGraph: {
      images: OG_IMAGES,
      title: messages.meta.undertoneTitle,
      description: messages.meta.undertoneDescription,
      type: "website",
      locale: ogLocale(locale),
      url: alternates.canonical,
    },
    twitter: {
      images: TWITTER_IMAGES,
      card: "summary_large_image",
      title: messages.meta.undertoneTitle,
      description: messages.meta.undertoneDescription,
    },
  };
}

export default async function UndertoneTestPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const t = await getTranslations({ locale, namespace: "undertoneTest" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const cq = await getTranslations({ locale, namespace: "colorQuiz" });
  const quiz = await getTranslations({ locale, namespace: "quiz" });
  const bt = await getTranslations({ locale, namespace: "blog" });
  const embed = await getTranslations({ locale, namespace: "embed" });

  // 结果页的转化卡：和功能页 / 季型页 / 博客同一套。刚做完底调测试的人，下一步最顺的是「用自拍看自己的肤色和底调」，
  // 所以标题和按钮用博客里肤色类文章的那一句（blog.cta.skin），落地仍是 /try?type=color_analysis
  const baseCta = await getFeatureCtaCopy(locale, "color_analysis");
  const ctaCopy = { ...baseCta, title: bt("cta.skin.title"), button: bt("cta.skin.button") };

  // 前 3 条所有语种都有；第 4 条起是按搜索问句补的问答，哪个语种写了就显示哪条
  const faqs = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    .filter((n) => t.has(`faq${n}Q`))
    .map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));

  // 答案块（3 个自查对照表 / 肤色 vs 底色 / 橄榄色）：哪个语种写了就显示
  const guideSections: { title: string; blocks: GuideBlock[] }[] = [];
  if (t.has("guideChecksTitle")) {
    const icon = "h-9 w-9";
    const checkIcons = [
      {
        lead: <VeinVisual kind="mix" className="h-10 w-10" />,
        cells: [<VeinVisual key="c" kind="blue" className={icon} />, <VeinVisual key="w" kind="green" className={icon} />, <VeinVisual key="n" kind="mix" className={icon} />],
      },
      {
        lead: <MetalDisc kind="both" className="h-10 w-10" />,
        cells: [<MetalDisc key="c" kind="silver" className={icon} />, <MetalDisc key="w" kind="gold" className={icon} />, <MetalDisc key="n" kind="both" className={icon} />],
      },
      {
        lead: <FabricVisual kind="both" className="h-10 w-10" />,
        cells: [<ToneDot key="c" hex="#F3C6CF" />, <ToneDot key="w" hex="#F1D487" />, <ToneDot key="n" hex="#E7D8C6" />],
      },
    ];
    guideSections.push(
      {
        title: t("guideChecksTitle"),
        blocks: [
          {
            type: "table",
            head: [t("guideChecksColCheck"), t("guideChecksColCool"), t("guideChecksColWarm"), t("guideChecksColNeutral")],
            // 每个检查项配图：手腕血管 / 首饰金属 / 白纸旁的肤色，冷 · 暖 · 中性三列各一个小图
            rows: [1, 2, 3].map((n) => ({
              cells: [
                t(`guideRow${n}Label`),
                t(`guideRow${n}Cool`),
                t(`guideRow${n}Warm`),
                t(`guideRow${n}Neutral`),
              ],
              lead: checkIcons[n - 1].lead,
              cellVisuals: [undefined, ...checkIcons[n - 1].cells],
            })),
            note: t("guideChecksNote"),
          },
        ],
      },
      {
        title: t("guideToneTitle"),
        blocks: [
          {
            type: "text",
            paragraphs: [t("guideToneText")],
            // 5 种在家自测的博客：哪个语种写了链接文案就显示
            link: t.has("guideCoolWarmLink")
              ? { href: "/blog/cool-tone-vs-warm-tone", label: t("guideCoolWarmLink") }
              : undefined,
          },
        ],
      },
      {
        title: t("guideOliveTitle"),
        blocks: [
          {
            type: "text",
            paragraphs: [t("guideOliveText")],
            link: { href: "/blog/olive-undertone-guide", label: t("guideOliveLink") },
          },
        ],
      },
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
    { name: nav("undertoneTest"), path: "/tools/undertone-test" },
  ]);

  // 免费网页工具：用 WebApplication 描述，不带任何评分（没有真实评价数据，不能编造）
  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t("title"),
    description: t("description"),
    url: canonicalUrl(locale, "/tools/undertone-test"),
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Any (web browser)",
    inLanguage: locale,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  // 配套的英文教程视频（已发布才有值）
  const video = getVideoForTool("/tools/undertone-test");

  const related = [
    { href: "/tools/color-quiz", label: nav("colorQuiz") },
    { href: "/tools/image-color-picker", label: nav("imageColorPicker") },
    { href: "/color-analysis", label: nav("colorAnalysisGuide") },
    { href: "/personal-color-analysis", label: nav("colorAnalysis") },
    { href: "/hair-color-analysis", label: nav("hairPreview") },
    // 写真・カメラ診断の専用ページ（只有日语版有，哪个语种写了链接文案就显示）
    ...(t.has("relatedCamera") ? [{ href: "/personal-color-camera", label: t("relatedCamera") }] : []),
    { href: "/try?type=color_analysis", label: bt("cta.color_analysis.button") },
    { href: "/tools/embed", label: embed("linkLabel") },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }} />

      {/* 题干复用 colorQuiz 里的 4 道底调题，所以两个命名空间都要；它们只在这个页面的客户端组件里用，不放进 layout 的全站语言包（见 layout.tsx 的 CLIENT_NAMESPACES） */}
      <ExtraMessages messages={{ colorQuiz: messages.colorQuiz, undertoneTest: messages.undertoneTest }}>
        <UndertoneTestClient cta={<FeatureCta tool="color_analysis" copy={ctaCopy} from="undertone_test" variant="card" />} />
      </ExtraMessages>

      <ClampedIntro text={t("seoIntro")} moreLabel={bt("readMore")} />
      {video && <VideoSection video={video} page="tool:undertone-test" contained />}
      <ToolGuide sections={guideSections} />
      <ToolFaq title={quiz("faqTitle")} faqs={faqs} />
      <ToolRelated title={cq("relatedTitle")} links={related} />
    </>
  );
}
