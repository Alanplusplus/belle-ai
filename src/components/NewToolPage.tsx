import { getTranslations, setRequestLocale } from "next-intl/server";
import { FeatureCta, FeatureHeroActions, getFeatureCtaCopy } from "@/components/FeatureCta";
import { FeatureHero } from "@/components/FeatureHero";
import { FeatureWhy, type FeatureWhyTool } from "@/components/FeatureWhy";
import { ClampedIntro } from "@/components/ClampedIntro";
import { ToolFaq, ToolGuide, ToolRelated } from "@/components/ToolPageSections";
import { getPostBySlug } from "@/lib/blog";
import type { ToolType } from "@/lib/blogTools";
import { buildAlternates, buildBreadcrumbJsonLd, ogLocale, OG_IMAGES, TWITTER_IMAGES } from "@/lib/seo";
import type { Metadata } from "next";

/**
 * 「四季穿搭 / 节日造型 / 风格美学」三个功能页共用的页面骨架（结构和 jewelry / glasses 页一致：
 * Hero → 为什么值得试 → 中段 CTA → 简介 → 答案块（对照表）→ FAQ → 结尾 CTA → 相关入口）。
 * 三个页面只是配置不同，所以不各写一份。文案全部在 messages 的 <ns>（seasonalPage / holidayPage / aestheticPage）和 meta、featureWhy 里。
 */
export interface NewToolPageConfig {
  /** 页面路径（不含语言前缀） */
  path: string;
  /** messages.<ns>：title / faq1Q.. / seoIntro / guide* */
  ns: "seasonalPage" | "holidayPage" | "aestheticPage";
  /** messages.meta 里 <metaKey>Title / <metaKey>Description */
  metaKey: "seasonal" | "holiday" | "aesthetic";
  tool: ToolType;
  why: FeatureWhyTool;
  /** 面包屑名称（英文，和其它功能页一致） */
  breadcrumb: string;
  /** 对照表：第一行是表头 key，之后每行是这一行各列的 key */
  guide: { head: string[]; rows: string[][] };
  /** 相关入口：nav.<navKey> 作为文字 */
  related: { href: string; navKey: string }[];
  /** 对应的博客文章 slug：该语种有这篇文章才显示 */
  blogSlug?: string;
}

const FAQ_COUNT = 6;

export async function newToolMetadata(locale: string, cfg: NewToolPageConfig): Promise<Metadata> {
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const title = messages.meta[`${cfg.metaKey}Title`];
  const description = messages.meta[`${cfg.metaKey}Description`];
  const alternates = buildAlternates(locale, cfg.path);
  return {
    title,
    description,
    alternates,
    openGraph: { images: OG_IMAGES, title, description, type: "website", locale: ogLocale(locale), url: alternates.canonical },
    twitter: { images: TWITTER_IMAGES, card: "summary_large_image", title, description },
  };
}

export async function NewToolPage({ locale, cfg }: { locale: string; cfg: NewToolPageConfig }) {
  setRequestLocale(locale);
  const cta = await getFeatureCtaCopy(locale, cfg.tool);
  const t = await getTranslations({ locale, namespace: cfg.ns });
  const tp = await getTranslations({ locale, namespace: "tryPage" });
  const w = await getTranslations({ locale, namespace: "featureWhy" });
  const bt = await getTranslations({ locale, namespace: "blog" });
  const ft = await getTranslations({ locale, namespace: "features" });
  const nt = await getTranslations({ locale, namespace: "nav" });

  const faqs = Array.from({ length: FAQ_COUNT }, (_, i) => ({ q: t(`faq${i + 1}Q`), a: t(`faq${i + 1}A`) }));
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [{ name: cfg.breadcrumb, path: cfg.path }]);

  const guideSections = [
    {
      title: t("guideTitle"),
      blocks: [
        { type: "text" as const, paragraphs: [t("guideLead")] },
        {
          type: "table" as const,
          head: cfg.guide.head.map((k) => t(k)),
          rows: cfg.guide.rows.map((keys) => ({ cells: keys.map((k) => t(k)) })),
        },
      ],
    },
  ];

  const related = cfg.related.map((r) => ({ href: r.href, label: nt(r.navKey) }));
  const post = cfg.blogSlug ? getPostBySlug(locale, cfg.blogSlug) : null;
  if (post) related.push({ href: `/blog/${post.slug}`, label: post.title });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <FeatureHero
        title={t("title")}
        description={w(`${cfg.why}.hero`)}
        image={`/images/examples/report_${cfg.tool}.webp`}
        sampleLabel={tp("demoBadge")}
        actions={<FeatureHeroActions tool={cfg.tool} copy={cta} />}
      />

      <FeatureWhy locale={locale} tool={cfg.why} kitLink />

      <section className="bg-muted/30 py-10">
        <div className="mx-auto max-w-4xl px-4">
          <FeatureCta tool={cfg.tool} copy={cta} from="feature_mid" />
        </div>
      </section>

      <ClampedIntro text={t("seoIntro")} moreLabel={bt("readMore")} />

      <ToolGuide sections={guideSections} />

      <ToolFaq title={t("faqTitle")} faqs={faqs} />

      <FeatureCta variant="end" tool={cfg.tool} copy={cta} from="feature_end" />

      <ToolRelated title={ft("relatedTools")} links={related} />
    </>
  );
}
