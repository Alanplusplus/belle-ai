import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FeatureHero } from "@/components/FeatureHero";
import { SITE_URL } from "@/lib/constants";
import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  canonicalUrl,
  ogLocale,
  OG_IMAGES,
  TWITTER_IMAGES,
} from "@/lib/seo";
import {
  SEASON_PALETTES,
  PARENT_SEASON_ORDER,
  getSeasonsByParent,
} from "@/lib/color-palette-data";
import { PARENT_SEASON_COLORS } from "@/lib/parent-season-data";
import { SwatchRow } from "@/components/quiz-visuals";
import { ATTRIBUTES } from "@/lib/color-analysis-for-data";
import { FACE_SHAPE_SLUGS, FACE_SHAPES } from "@/lib/face-shape-data";
import { CELEBRITY_SLUGS, CELEBRITY_DATA } from "@/lib/celebrity-data";
import { COMPARISON_SLUGS } from "@/lib/season-compare-data";
import { getPostBySlug } from "@/lib/blog";
import { PaletteCardImage } from "@/components/PaletteCardImage";
import type { Metadata } from "next";
import { FeatureCta, FeatureHeroActions, getFeatureCtaCopy } from "@/components/FeatureCta";

/**
 * 专题页内容的真实最近更新日期（页面可见 + Article schema 的 dateModified 共用）。
 * 以前 dateModified 每次渲染都取当前时间，属于虚假新鲜度；改内容时请同步修改这个日期。
 */
const LAST_UPDATED = "2026-10-17";

/** 个别语种的文案单独改过时，在这里登记它自己的更新日期；没登记的语种沿用 LAST_UPDATED */
const LAST_UPDATED_BY_LOCALE: Record<string, string> = {
  de: "2026-12-08",
  ja: "2026-12-19",
};

/** 12 季型对比表的单元格只取「—」/「:」之前的要点，去掉括号里的补充说明 */
function briefTrait(value: string): string {
  return value
    .split(/\s—\s|:\s/)[0]
    .replace(/\s*[（(].*$/, "")
    .trim();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, "/color-analysis");
  return {
    title: messages.meta.colorGuideTitle,
    description: messages.meta.colorGuideDescription,
    alternates,
    openGraph: {
      images: OG_IMAGES,
      title: messages.meta.colorGuideTitle,
      description: messages.meta.colorGuideDescription,
      type: "website",
      locale: ogLocale(locale),
      url: alternates.canonical,
    },
    twitter: {
      images: TWITTER_IMAGES,
      card: "summary_large_image",
      title: messages.meta.colorGuideTitle,
      description: messages.meta.colorGuideDescription,
    },
  };
}

export default async function ColorAnalysisPillarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const lastUpdated = LAST_UPDATED_BY_LOCALE[locale] ?? LAST_UPDATED;
  const cta = await getFeatureCtaCopy(locale, "color_analysis");
  const t = await getTranslations({ locale, namespace: "colorGuide" });
  const tp = await getTranslations({ locale, namespace: "tryPage" });
  const sd = await getTranslations({ locale, namespace: "sd" });
  const adT = await getTranslations({ locale, namespace: "ad" });
  const ph = await getTranslations({ locale, namespace: "paletteHub" });
  const fc = await getTranslations({ locale, namespace: "face" });
  const cq = await getTranslations({ locale, namespace: "colorQuiz" });

  // 前 10 条所有语种都有；第 11 条起是按搜索问句补的问答，哪个语种写了就显示哪条
  const faqs = Array.from({ length: 16 }, (_, i) => i + 1)
    .filter((n) => t.has(`faq${n}Q`))
    .map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));

  // 「イエベ・ブルベ」「12 タイプと 16 タイプ」两节：哪个语种写了文案就显示（目前只有日语：日本搜索这组词的人要先拿到答案）
  const hasYb = t.has("ybTitle");
  const hasTypes = t.has("typesTitle");
  const ybSeasons = [
    { parent: "spring", nameKey: "ybSeasonSpring", baseKey: "ybBaseWarm", lookKey: "guideSpringLook" },
    { parent: "summer", nameKey: "ybSeasonSummer", baseKey: "ybBaseCool", lookKey: "guideSummerLook" },
    { parent: "autumn", nameKey: "ybSeasonAutumn", baseKey: "ybBaseWarm", lookKey: "guideAutumnLook" },
    { parent: "winter", nameKey: "ybSeasonWinter", baseKey: "ybBaseCool", lookKey: "guideWinterLook" },
  ] as const;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: t("heroTitle"),
    description: t("heroDesc"),
    author: { "@type": "Organization", name: "Belle AI" },
    publisher: {
      "@type": "Organization",
      name: "Belle AI",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-full.webp` },
    },
    datePublished: "2026-06-01T00:00:00+00:00",
    dateModified: `${lastUpdated}T00:00:00+00:00`,
    mainEntityOfPage: canonicalUrl(locale, "/color-analysis"),
  };

  const dimensions = [
    { titleKey: "dimUndertoneTitle" as const, descKey: "dimUndertoneDesc" as const, link: "/blog/cool-tone-vs-warm-tone" },
    { titleKey: "dimDepthTitle" as const, descKey: "dimDepthDesc" as const, link: "/blog/how-to-determine-skin-undertone" },
    { titleKey: "dimChromaTitle" as const, descKey: "dimChromaDesc" as const, link: "/blog/science-behind-personal-color-analysis" },
    { titleKey: "dimContrastTitle" as const, descKey: "dimContrastDesc" as const, link: "/blog/personal-color-analysis-guide" },
  ];

  const parentSeasonKeys: Record<string, { nameKey: string; descKey: string }> = {
    spring: { nameKey: "springName", descKey: "springDesc" },
    summer: { nameKey: "summerName", descKey: "summerDesc" },
    autumn: { nameKey: "autumnName", descKey: "autumnDesc" },
    winter: { nameKey: "winterName", descKey: "winterDesc" },
  };

  const methods = [
    {
      titleKey: "methodAITitle" as const,
      descKey: "methodAIDesc" as const,
      pros: [t("aiPro0"), t("aiPro1"), t("aiPro2"), t("aiPro3")],
      link: "/try?type=color_analysis",
      linkLabelKey: "tryFreeAnalysis" as const,
      // 专题页 → 首页：首页是「AI color analysis」这组词的落地页，用描述性锚文本回链
      extraLink: { href: "/" as const, labelKey: "aiToolLink" as const },
    },
    {
      titleKey: "methodQuizTitle" as const,
      descKey: "methodQuizDesc" as const,
      pros: [t("quizPro0"), t("quizPro1"), t("quizPro2"), t("quizPro3")],
      link: "/tools/color-quiz",
      linkLabelKey: "takeFreeQuiz" as const,
    },
    {
      titleKey: "methodProTitle" as const,
      descKey: "methodProDesc" as const,
      pros: [t("proPro0"), t("proPro1"), t("proPro2"), t("proPro3")],
      link: "/blog/ai-vs-professional-color-analysis",
      linkLabelKey: "aiVsPro" as const,
    },
  ];

  const useResults = [
    { titleKey: "useMakeupTitle" as const, descKey: "useMakeupDesc" as const, link: "/blog/best-makeup-colors-color-season" },
    { titleKey: "useWardrobeTitle" as const, descKey: "useWardrobeDesc" as const, link: "/blog/capsule-wardrobe-color-season" },
    { titleKey: "useHairTitle" as const, descKey: "useHairDesc" as const, link: "/blog/best-hair-color-for-color-season" },
    { titleKey: "useJewelryTitle" as const, descKey: "useJewelryDesc" as const, link: "/blog/accessorize-by-color-season" },
  ];

  const blogSlugs = [
    "what-is-color-analysis",
    "how-to-do-color-analysis-at-home",
    "what-color-season-am-i",
    "cool-tone-vs-warm-tone",
    "science-behind-personal-color-analysis",
    "ai-vs-professional-color-analysis",
    "why-color-analysis-quizzes-are-wrong",
    "how-to-determine-skin-undertone",
  ];

  // 「延伸阅读」后追加的文章：用各语种文章自己的标题；该语种没有这篇时不显示，避免链到 404
  const extraReading = ["free-ai-color-analysis-online", "best-ai-color-analysis-apps"].flatMap((slug) => {
    const post = getPostBySlug(locale, slug);
    return post ? [{ slug, title: post.title }] : [];
  });

  // 四个「Typ 专题」长文：只有语种文案里配了 typeGuidesTitle 才显示（目前只有德语），文章不存在时跳过，避免链到 404
  const typeGuides = t.has("typeGuidesTitle")
    ? (
        [
          { slug: "spring-color-palettes-decoded", labelKey: "typeGuideSpring" },
          { slug: "summer-color-palettes-decoded", labelKey: "typeGuideSummer" },
          { slug: "autumn-color-palettes-decoded", labelKey: "typeGuideAutumn" },
          { slug: "winter-color-palettes-decoded", labelKey: "typeGuideWinter" },
        ] as const
      ).flatMap((item) => (getPostBySlug(locale, item.slug) && t.has(item.labelKey) ? [{ slug: item.slug, label: t(item.labelKey) }] : []))
    : [];

  const toc = [
    { label: t("toc1"), anchor: "#what-is" },
    ...(hasYb ? [{ label: t("toc9"), anchor: "#yb" }] : []),
    { label: t("toc2"), anchor: "#how-it-works" },
    { label: t("toc3"), anchor: "#4-season" },
    { label: t("toc4"), anchor: "#12-season" },
    ...(hasTypes ? [{ label: t("toc10"), anchor: "#types" }] : []),
    { label: t("toc5"), anchor: "#find-your-season" },
    { label: t("toc6"), anchor: "#use-results" },
    { label: t("toc7"), anchor: "#by-skin-tone" },
    { label: t("toc8"), anchor: "#faq" },
  ];

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [
    { name: "Color Analysis", path: "/color-analysis" },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />

      {/* Hero：左文右图（真实示例报告），按钮和以前一致 */}
      <FeatureHero
        title={t("heroTitle")}
        image="/images/examples/report_color_analysis_v2.webp"
        sampleLabel={tp("demoBadge")}
        actions={<FeatureHeroActions tool="color_analysis" copy={cta} />}
      />

      {/* 一句话定义：搜索「color analysis」的人首屏就能拿到答案，也是精选摘要的候选段落 */}
      <section className="px-4 pt-8">
        <div className="mx-auto max-w-3xl rounded-2xl border border-primary/20 bg-card/80 p-5 text-left shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t("quickAnswerLabel")}</p>
          <p className="mt-2 leading-relaxed">{t("quickAnswer")}</p>
          <p className="mt-3 text-xs text-muted-foreground">
            {t("updatedLabel")} <time dateTime={lastUpdated}>{lastUpdated}</time>
          </p>
        </div>
      </section>

      {/* TOC */}
      <section className="border-b border-border bg-muted/30 py-8">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-lg font-semibold">{t("tocTitle")}</h2>
          <nav className="mt-4 grid gap-1 text-sm sm:grid-cols-2">
            {toc.map((item) => (
              <a key={item.anchor} href={item.anchor} className="rounded-lg px-3 py-2 transition hover:bg-muted">{item.label}</a>
            ))}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4">
        {/* What Is */}
        <section id="what-is" className="scroll-mt-20 py-16">
          <h2 className="text-3xl font-bold">{t("whatIsTitle")}</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed">
            {t.rich("whatIsP1", { b: (c) => <b>{c}</b> })}
          </p>
          <p className="mt-4 text-muted-foreground leading-relaxed">
            {t.rich("whatIsP2", { b: (c) => <b>{c}</b>, i: (c) => <i>{c}</i> })}
          </p>
          <p className="mt-4 text-muted-foreground leading-relaxed">
            {t.rich("whatIsP3Korea", {
              koreaLink: (chunks) => (
                <Link href="/blog/korean-personal-color-analysis" className="text-primary hover:underline">{chunks}</Link>
              ),
            })}
          </p>
        </section>

        {/* イエベ・ブルベ：日本搜索「イエベ ブルベ とは / 違い / 見分け方」的人在这里直接拿到答案（只有写了文案的语种显示） */}
        {hasYb && (
          <section id="yb" className="scroll-mt-20 border-t border-border py-16">
            <h2 className="text-3xl font-bold">{t("ybTitle")}</h2>
            <p className="mt-4 text-muted-foreground leading-relaxed">{t("ybLead")}</p>

            <h3 className="mt-10 text-xl font-semibold">{t("ybCheckTitle")}</h3>
            <div className="mt-4 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs tracking-wide text-muted-foreground">
                    <th scope="col" className="py-2 pr-3 font-semibold">{t("ybColCheck")}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{t("ybColWarm")}</th>
                    <th scope="col" className="py-2 font-semibold">{t("ybColCool")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[1, 2, 3, 4].map((n) => (
                    <tr key={n}>
                      <th scope="row" className="py-2 pr-3 align-top font-medium">{t(`ybRow${n}Label`)}</th>
                      <td className="py-2 pr-3 align-top text-muted-foreground">{t(`ybRow${n}Warm`)}</td>
                      <td className="py-2 align-top text-muted-foreground">{t(`ybRow${n}Cool`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{t("ybNote")}</p>
            <p className="mt-3">
              <Link href="/tools/undertone-test" className="text-sm font-medium text-primary hover:underline">{t("ybQuizLink")} →</Link>
            </p>

            <h3 className="mt-10 text-xl font-semibold">{t("ybSeasonTitle")}</h3>
            <p className="mt-4 text-muted-foreground leading-relaxed">{t("ybSeasonLead")}</p>
            <div className="mt-4 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs tracking-wide text-muted-foreground">
                    <th scope="col" className="py-2 pr-3 font-semibold">{t("ybColSeason")}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{t("ybColBase")}</th>
                    <th scope="col" className="py-2 pr-3 font-semibold">{t("ybColLook")}</th>
                    <th scope="col" className="py-2 font-semibold">{t("ybColColors")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ybSeasons.map((s) => (
                    <tr key={s.parent}>
                      <th scope="row" className="py-3 pr-3 align-middle font-medium">
                        <Link href={`/color-palette/${s.parent}`} className="text-primary hover:underline">{t(s.nameKey)}</Link>
                      </th>
                      <td className="py-3 pr-3 align-middle text-muted-foreground">{t(s.baseKey)}</td>
                      <td className="py-3 pr-3 align-middle text-muted-foreground">{cq(s.lookKey)}</td>
                      <td className="py-3 align-middle">
                        <SwatchRow colors={PARENT_SEASON_COLORS[s.parent].map((c) => c.hex)} size="sm" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* How It Works */}
        <section id="how-it-works" className="scroll-mt-20 border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("howWorksTitle")}</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed">{t("howWorksDesc")}</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {dimensions.map((dim) => (
              <div key={dim.titleKey} className="rounded-2xl border border-border bg-card p-6">
                <h3 className="text-lg font-semibold">{t(dim.titleKey)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(dim.descKey)}</p>
                <Link href={dim.link} className="mt-3 inline-block text-sm text-primary hover:underline">{t("learnMore")} →</Link>
              </div>
            ))}
          </div>
        </section>

        {/* 4-Season */}
        <section id="4-season" className="scroll-mt-20 border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("fourSeasonTitle")}</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed">{t("fourSeasonDesc")}</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {PARENT_SEASON_ORDER.map((parent) => {
              const seasons = getSeasonsByParent(parent);
              const keys = parentSeasonKeys[parent];
              const parentName = t(keys.nameKey);
              return (
                <Link
                  key={parent}
                  href={`/color-palette/${parent}`}
                  className="group flex gap-5 rounded-2xl border border-border bg-card p-6 transition hover:border-primary/40 hover:shadow-md"
                >
                  <PaletteCardImage
                    slug={parent}
                    alt={ph("cardAltParent", { season: parentName })}
                    sizes="112px"
                    className="w-28 shrink-0 self-start shadow-sm"
                  />
                  <div>
                    <h3 className="text-xl font-bold group-hover:text-primary">{parentName}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{t(keys.descKey)}</p>
                    <p className="mt-3 text-xs text-muted-foreground">
                      {t("subSeasons", { list: seasons.map((s) => sd(`${s.slug}.name`)).join(", ") })}
                    </p>
                    <span className="mt-3 inline-block text-sm font-medium text-primary">
                      {ph("viewParent", { season: parentName })} →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
          {typeGuides.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-semibold">{t("typeGuidesTitle")}</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {typeGuides.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/blog/${item.slug}`}
                    className="rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-muted"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Mid CTA：和功能页同一张成品示例卡 */}
        <FeatureCta tool="color_analysis" copy={cta} from="color_guide_mid" className="my-4" />

        {/* 12-Season */}
        <section id="12-season" className="scroll-mt-20 border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("twelveSeasonTitle")}</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed">{t("twelveSeasonDesc")}</p>

          {/* 12 季型一览：直接回答「各季型有什么区别」，数据来自各季型页同一份文案 */}
          <h3 className="mt-8 text-xl font-semibold">{t("seasonTableTitle")}</h3>
          <div className="mt-4 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-semibold">{t("tableSeason")}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{t("dimUndertoneTitle").replace(/\s*[（(].*$/, "")}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{t("dimDepthTitle").replace(/\s*[（(].*$/, "")}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{t("dimChromaTitle").replace(/\s*[（(].*$/, "")}</th>
                  <th scope="col" className="py-2 font-semibold">{t("dimContrastTitle")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {PARENT_SEASON_ORDER.flatMap((parent) => getSeasonsByParent(parent)).map((season) => (
                  <tr key={season.slug}>
                    <th scope="row" className="py-2 pr-3 font-medium">
                      <Link href={`/color-palette/${season.slug}`} className="text-primary hover:underline">
                        {sd(`${season.slug}.name`)}
                      </Link>
                    </th>
                    <td className="py-2 pr-3 text-muted-foreground">{briefTrait(sd(`${season.slug}.charUndertone`))}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{briefTrait(sd(`${season.slug}.charDepth`))}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{briefTrait(sd(`${season.slug}.charChroma`))}</td>
                    <td className="py-2 text-muted-foreground">{briefTrait(sd(`${season.slug}.charContrast`))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {PARENT_SEASON_ORDER.map((parent) => {
            const seasons = getSeasonsByParent(parent);
            const keys = parentSeasonKeys[parent];
            return (
              <div key={parent} className="mt-10">
                <h3 className="text-2xl font-bold">{t("subSeasonsOf", { season: t(keys.nameKey) })}</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {seasons.map((season) => (
                    <Link key={season.slug} href={`/color-palette/${season.slug}`} className="group flex gap-4 rounded-xl border border-border bg-card p-4 transition hover:border-primary/40 hover:shadow-md">
                      <PaletteCardImage
                        slug={season.slug}
                        alt={ph("cardAlt", { season: sd(`${season.slug}.name`) })}
                        sizes="72px"
                        className="w-[72px] shrink-0 self-start shadow-sm"
                      />
                      <div className="min-w-0">
                        <h4 className="font-semibold group-hover:text-primary">{sd(`${season.slug}.name`)}</h4>
                        <p className="mt-1 text-xs text-muted-foreground">{sd(`${season.slug}.tagline`)}</p>
                        <span className="mt-2 inline-block text-xs text-primary">{t("viewFullPalette")} →</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        {/* 12 タイプと 16 タイプ：サロンの体系との関係を先に説明しておく（只有写了文案的语种显示） */}
        {hasTypes && (
          <section id="types" className="scroll-mt-20 border-t border-border py-16">
            <h2 className="text-3xl font-bold">{t("typesTitle")}</h2>
            <p className="mt-4 text-muted-foreground leading-relaxed">{t("typesP1")}</p>
            <p className="mt-4 text-muted-foreground leading-relaxed">{t("typesP2")}</p>
            <p className="mt-4">
              <Link href="/personal-color-analysis" className="text-sm font-medium text-primary hover:underline">{t("typesLink")} →</Link>
            </p>
          </section>
        )}

        {/* Find Your Season */}
        <section id="find-your-season" className="scroll-mt-20 border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("findSeasonTitle")}</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed">{t("findSeasonDesc")}</p>
          <div className="mt-8 space-y-6">
            {methods.map((method) => (
              <div key={method.titleKey} className="rounded-2xl border border-border bg-card p-6">
                <h3 className="text-lg font-semibold">{t(method.titleKey)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(method.descKey)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {method.pros.map((pro) => (
                    <span key={pro} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{pro}</span>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Link href={method.link} className="inline-block text-sm font-medium text-primary hover:underline">{t(method.linkLabelKey)} →</Link>
                  {"extraLink" in method && method.extraLink && (
                    <Link href={method.extraLink.href} className="inline-block text-sm text-primary hover:underline">{t(method.extraLink.labelKey)}</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Use Results */}
        <section id="use-results" className="scroll-mt-20 border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("useResultsTitle")}</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed">{t("useResultsDesc")}</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {useResults.map((use) => (
              <div key={use.titleKey} className="rounded-2xl border border-border bg-card p-6">
                <h3 className="text-lg font-semibold">{t(use.titleKey)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(use.descKey)}</p>
                <Link href={use.link} className="mt-3 inline-block text-sm text-primary hover:underline">{t("readFullGuide")} →</Link>
              </div>
            ))}
          </div>
        </section>

        {/* By Skin Tone */}
        <section id="by-skin-tone" className="scroll-mt-20 border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("bySkinToneTitle")}</h2>
          <p className="mt-4 text-muted-foreground leading-relaxed">{t("bySkinToneDesc")}</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.values(ATTRIBUTES).map((attr) => (
              <Link key={attr.slug} href={`/color-analysis-for/${attr.slug}`} className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md">
                <h3 className="font-semibold group-hover:text-primary">
                  {t("colorAnalysisFor", { audience: adT(`${attr.slug}.name`) })}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {adT(`${attr.slug}.heroDesc`).slice(0, 120)}…
                </p>
                <span className="mt-2 inline-block text-xs text-primary">{t("readGuide")} →</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Further Reading */}
        <section className="border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("furtherReadingTitle")}</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {blogSlugs.map((slug, i) => (
              <Link key={slug} href={`/blog/${slug}`} className="rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-muted">
                {t(`fr${i}`)}
              </Link>
            ))}
            {extraReading.map((item) => (
              <Link key={item.slug} href={`/blog/${item.slug}`} className="rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-muted">
                {item.title}
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("faqTitle")}</h2>
          <div className="mt-8 space-y-6">
            {faqs.map((item) => (
              <div key={item.q}>
                <h3 className="text-lg font-semibold">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* More Guides */}
        <section className="border-t border-border py-16">
          <h2 className="text-3xl font-bold">{t("moreGuidesTitle")}</h2>

          <div className="mt-10 space-y-10">
            <div>
              <h3 className="text-xl font-semibold">{t("faceShapesTitle")}</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {FACE_SHAPE_SLUGS.map((slug) => (
                  <Link
                    key={slug}
                    href={`/face-shape/${slug}`}
                    className="rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-muted"
                  >
                    {fc.has(`shape${FACE_SHAPES[slug].name}`) ? fc(`shape${FACE_SHAPES[slug].name}`) : FACE_SHAPES[slug].name}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xl font-semibold">{t("celebrityMatchesTitle")}</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {CELEBRITY_SLUGS.slice(0, 9).map((slug) => (
                  <Link
                    key={slug}
                    href={`/celebrity/${slug}`}
                    className="rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-muted"
                  >
                    {CELEBRITY_DATA[slug].name}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xl font-semibold">{t("seasonComparisonsTitle")}</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {COMPARISON_SLUGS.slice(0, 8).map((slug) => {
                  // 季型名取当前语言的 sd.<slug>.name,查不到才退回英文标题
                  const label = slug
                    .split("-vs-")
                    .map((s) =>
                      sd.has(`${s}.name`)
                        ? sd(`${s}.name`)
                        : s
                            .split("-")
                            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                            .join(" ")
                    )
                    .join(" vs ");
                  return (
                    <Link
                      key={slug}
                      href={`/compare/${slug}`}
                      className="rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-muted"
                    >
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <FeatureCta variant="band" tool="color_analysis" copy={cta} from="color_guide_end" className="mb-16" />
      </div>
    </>
  );
}
