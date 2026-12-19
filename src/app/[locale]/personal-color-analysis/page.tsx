import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FeatureCta, FeatureHeroActions, getFeatureCtaCopy } from "@/components/FeatureCta";
import { FeatureHero } from "@/components/FeatureHero";
import { cdn } from "@/lib/cdn";
import { FeatureWhy } from "@/components/FeatureWhy";
import { ToolFaq, ToolGuide, type GuideBlock } from "@/components/ToolPageSections";
import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  ogLocale,
  OG_IMAGES,
  TWITTER_IMAGES,
} from "@/lib/seo";
import Image from "@/components/SiteImage";
import { LocalPrice } from "@/components/LocalPrice";
import { KIT_PERK_VALUES } from "@/lib/kit";
import { KIT_RETEST_DAYS } from "@/lib/constants";
import type { Metadata } from "next";
import {
  PARENT_SEASON_ORDER,
  getSeasonsByParent,
} from "@/lib/color-palette-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, "/personal-color-analysis");
  return {
    title: messages.meta.colorTitle,
    description: messages.meta.colorDescription,
    alternates,
    openGraph: {
      images: OG_IMAGES,
      title: messages.meta.colorTitle,
      description: messages.meta.colorDescription,
      type: "website",
      locale: ogLocale(locale),
      url: alternates.canonical,
    },
    twitter: {
      images: TWITTER_IMAGES,
      card: "summary_large_image",
      title: messages.meta.colorTitle,
      description: messages.meta.colorDescription,
    },
  };
}

export default async function PersonalColorAnalysisPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const cta = await getFeatureCtaCopy(locale, "color_analysis");
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "color" });
  const ft = await getTranslations({ locale, namespace: "features" });
  const tp = await getTranslations({ locale, namespace: "tryPage" });
  const w = await getTranslations({ locale, namespace: "featureWhy" });
  const cg = await getTranslations({ locale, namespace: "colorGuide" });
  // 文末相关文章：标题取各语种的 blogTitles，小标题复用已翻译的 seasonPalette.relatedArticles
  const bt = await getTranslations({ locale, namespace: "blogTitles" });
  const rt = await getTranslations({ locale, namespace: "seasonPalette" });
  const sd = await getTranslations({ locale, namespace: "sd" });
  const cp = await getTranslations({ locale, namespace: "colorPage" });
  const kt = await getTranslations({ locale, namespace: "kit" });

  // 前 5 条所有语种都有；第 6 条起是按搜索问句补的问答，哪个语种写了就显示哪条
  const faqs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    .filter((n) => t.has(`faq${n}Q`))
    .map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));

  // 答案块（AI / 测验 / 沙龙三种诊断方式的对照表）：哪个语种写了就显示。沙龙价格是各国市场的行情，目前只有日语版
  const guideSections: { title: string; blocks: GuideBlock[] }[] = [];
  if (t.has("cmpTitle")) {
    guideSections.push({
      title: t("cmpTitle"),
      blocks: [
        { type: "text", paragraphs: [t("cmpLead")] },
        {
          type: "table",
          head: [t("cmpColItem"), t("cmpColAi"), t("cmpColQuiz"), t("cmpColSalon")],
          rows: [1, 2, 3, 4, 5, 6].map((n) => ({
            cells: [t(`cmpRow${n}Label`), t(`cmpRow${n}Ai`), t(`cmpRow${n}Quiz`), t(`cmpRow${n}Salon`)],
          })),
          note: t("cmpNote"),
          nowrapFirst: true,
        },
      ],
    });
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
    { name: "Personal Color Analysis", path: "/personal-color-analysis" },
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
      <FeatureHero
        title={t("title")}
        description={w("color.hero")}
        image="/images/examples/report_color_analysis_v2.webp"
        sampleLabel={tp("demoBadge")}
        actions={<FeatureHeroActions tool="color_analysis" copy={cta} />}
      />

      {/* 先讲为什么值得试，再用真实报告截图证明「拿到的就是这样」 */}
      <FeatureWhy locale={locale} tool="color" note={null} />

      {/* 报告里有什么：真实报告截图 + 逐页说明 */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="text-center text-3xl font-bold">{cp("insideTitle")}</h2>
          <p className="mt-4 text-center">
            <span className="inline-block rounded-full border border-primary/20 bg-card px-3.5 py-1 text-xs font-semibold text-primary shadow-sm">
              {tp("demoBadge")}
            </span>
          </p>
          {/* 手机上是两列缩略图 + 标题（原来七页各占一屏半的大图加一段说明，是整站最长的一页）；
              md 以上还是左右交替的「图 + 编号 + 标题 + 说明」。同一份 DOM，靠断点切换，说明句始终在页面里 */}
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6 md:mt-10 md:block md:space-y-16">
            {REPORT_ROWS.map((row, i) => (
              <div key={row.key} className="md:grid md:grid-cols-2 md:items-center md:gap-14">
                <div className={i % 2 === 1 ? "md:order-2" : ""}>
                  <div className="mx-auto aspect-[3/4] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-md shadow-black/5 md:aspect-auto md:max-w-[340px] md:shadow-lg">
                    <Image
                      src={cdn(row.image)}
                      alt={cp(`${row.key}t`)}
                      width={row.width}
                      height={row.height}
                      sizes="(max-width: 768px) 50vw, 340px"
                      className="h-full w-full object-cover object-top md:h-auto"
                    />
                  </div>
                </div>
                <div className="mt-2.5 md:mx-0 md:mt-0 md:max-w-md">
                  <span className="hidden font-serif text-4xl text-primary/30 md:block">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="text-sm font-semibold leading-snug md:mt-1 md:text-2xl md:font-bold">{cp(`${row.key}t`)}</h3>
                  <p className="mt-3 hidden leading-relaxed text-muted-foreground md:block">{cp(`${row.key}d`)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 套装：价格 + 包含项 */}
      <section className="bg-muted/30 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4">
          <div className="rounded-3xl border border-primary/30 bg-card p-8 text-center shadow-xl shadow-primary/5 sm:p-10">
            <h2 className="text-2xl font-bold sm:text-3xl">{cp("kitTitle")}</h2>
            <p className="mt-4 text-5xl font-bold text-primary">
              <LocalPrice spec="kit" />
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{kt("billingNote")}</p>
            <ul className="mx-auto mt-8 max-w-xl space-y-3 text-left">
              {KIT_PAGE_PERKS.map((key) => (
                <li key={key} className="flex items-start gap-3 text-sm sm:text-base">
                  <span aria-hidden="true" className="mt-0.5 text-primary">✓</span>
                  <span>{kt(key, KIT_PERK_VALUES)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/try?type=color_analysis"
                className="rounded-full bg-gradient-to-r from-primary to-primary-dark px-8 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:shadow-xl"
              >
                {ft("tryItFree")}
              </Link>
              <Link
                href="/pricing"
                className="rounded-full border border-border px-8 py-3 font-medium transition hover:bg-muted"
              >
                {cp("kitSeePricing")}
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{cp("kitFreeFirst")}</p>
          </div>
        </div>
      </section>

      {/* 信服力：为什么可以相信结果 */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-center text-2xl font-bold">{cp("trustTitle")}</h2>
          {/* 手机上两列、只留标题（四个标题已经是四条理由）；说明句桌面再显示 */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="rounded-2xl border border-border bg-card p-3.5 sm:p-5">
                <h3 className="text-sm font-semibold leading-snug sm:text-base">{cp(`t${n}t`)}</h3>
                <p className="mt-1.5 hidden text-sm leading-relaxed text-muted-foreground sm:block">
                  {cp(`t${n}d`, { days: KIT_RETEST_DAYS })}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12 季型：同一风格的 12 张季型图，按四个季节分组，点进完整色板页 */}
      <section className="bg-muted/30 py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-8 text-center text-2xl font-bold sm:mb-10">{t("seasonsTitle")}</h2>
          {PARENT_SEASON_ORDER.map((parent) => (
            <div key={parent} className="mt-10 first:mt-0">
              <div className="mb-4 flex items-center gap-3">
                <h3 className="text-lg font-semibold">
                  <Link href={`/color-palette/${parent}`} className="hover:text-primary">
                    {cg(`${parent}Name`)}
                  </Link>
                </h3>
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </div>
              {/* 每个季节族 3 个季型：手机上三列排成一行（原来是 12 张单列卡片叠下去） */}
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {getSeasonsByParent(parent).map((season) => (
                  <Link
                    key={season.slug}
                    href={`/color-palette/${season.slug}`}
                    className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:border-primary/40 hover:shadow-lg"
                  >
                    <div className="relative aspect-[3/2] w-full overflow-hidden bg-white">
                      <Image
                        src={`/images/report/plate-${season.slug}.webp`}
                        alt={sd(`${season.slug}.name`)}
                        fill
                        sizes="33vw"
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex items-center justify-between px-2 py-2 sm:px-4 sm:py-3">
                      <span className="text-xs font-semibold leading-tight sm:text-sm">{sd(`${season.slug}.name`)}</span>
                      <span className="hidden text-xs text-muted-foreground transition group-hover:text-primary sm:inline">→</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <FeatureCta tool="color_analysis" copy={cta} from="feature_mid" className="mt-12" />
        </div>
      </section>

      <ToolGuide sections={guideSections} />

      <ToolFaq title={t("faqTitle")} faqs={faqs} />

      <FeatureCta variant="end" tool="color_analysis" copy={cta} from="feature_end" />

      {/* 落地页 → 专题页：「color analysis」这个词由 /color-analysis 承接，这里用描述性锚文本把权重导过去 */}
      <section className="mx-auto max-w-4xl px-4 pb-10">
        <Link
          href="/color-analysis"
          className="group flex items-center justify-between rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 to-gold/5 px-6 py-5 transition hover:border-primary/40 hover:shadow-md sm:px-8"
        >
          <div>
            <h2 className="font-serif text-lg font-bold group-hover:text-primary sm:text-xl">
              {cg("homeBannerTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{cg("homeBannerDesc")}</p>
          </div>
          <span className="ml-4 shrink-0 text-primary transition group-hover:translate-x-1">&rarr;</span>
        </Link>
      </section>

      {/* 写真・カメラ診断の専用ページ（只有日语版有，哪个语种写了横幅文案就显示） */}
      {t.has("cameraBannerTitle") && (
        <section className="mx-auto max-w-4xl px-4 pb-10">
          <Link
            href="/personal-color-camera"
            className="group flex items-center justify-between rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 to-gold/5 px-6 py-5 transition hover:border-primary/40 hover:shadow-md sm:px-8"
          >
            <div>
              <h2 className="font-serif text-lg font-bold group-hover:text-primary sm:text-xl">{t("cameraBannerTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("cameraBannerDesc")}</p>
            </div>
            <span className="ml-4 shrink-0 text-primary transition group-hover:translate-x-1">&rarr;</span>
          </Link>
        </section>
      )}

      <section className="max-w-4xl mx-auto px-4 pb-16">
        <h2 className="text-2xl font-bold mb-6">{rt("relatedArticles")}</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {RELATED_POST_SLUGS.map((slug) => (
            <Link
              key={slug}
              href={`/blog/${slug}`}
              className="block rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-sm"
            >
              <span className="font-medium text-foreground">{bt(slug)}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

const RELATED_POST_SLUGS = [
  "best-colors-for-warm-undertones",
  "cool-tone-vs-warm-tone",
  "best-makeup-colors-color-season",
] as const;

// 真实报告里每一页的截图（见 public/images/examples/color_*.webp），key 对应 messages.colorPage.r<N>t / r<N>d
const REPORT_ROWS = [
  // r1 是新封面（披布对比图 + 季型名）+ 第一条观察到的特征，所以比其他页高
  { key: "r1", image: "/images/examples/color_season_v2.webp", width: 800, height: 1636 },
  { key: "r2", image: "/images/examples/color_why.webp", width: 800, height: 1066 },
  { key: "r3", image: "/images/examples/color_palette.webp", width: 800, height: 1066 },
  { key: "r4", image: "/images/examples/color_avoid.webp", width: 800, height: 1314 },
  { key: "r5", image: "/images/examples/color_makeup.webp", width: 800, height: 1066 },
  { key: "r6", image: "/images/examples/color_hair.webp", width: 800, height: 1070 },
  { key: "r7", image: "/images/examples/color_lookbook.webp", width: 800, height: 999 },
] as const;

// 套装卡片只列前六条（第 7 条是买前扫一扫，与色彩报告无关）
const KIT_PAGE_PERKS = ["perk1", "perk2", "perk3", "perk4", "perk5", "perk6"] as const;
