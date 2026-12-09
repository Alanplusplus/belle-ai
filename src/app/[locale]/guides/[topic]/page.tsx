import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "@/components/SiteImage";
import { PageHero } from "@/components/PageHero";
import { SectionNav } from "@/components/SectionNav";
import { Link } from "@/i18n/navigation";
import { ResultCta } from "@/components/ResultCta";
import { routing } from "@/i18n/routing";
import { buildAlternates, buildBreadcrumbJsonLd, ogLocale } from "@/lib/seo";
import { GUIDE_TOPICS, GUIDE_SLUGS } from "@/lib/guide-data";
import type { ToolType } from "@/lib/blogTools";
import type { Metadata } from "next";

export function generateStaticParams() {
  const params: { locale: string; topic: string }[] = [];
  for (const locale of routing.locales) {
    for (const slug of GUIDE_SLUGS) {
      params.push({ locale, topic: slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; topic: string }>;
}): Promise<Metadata> {
  const { locale, topic } = await params;
  const data = GUIDE_TOPICS.find((g) => g.slug === topic);
  if (!data) return {};

  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, `/guides/${topic}`);

  // 名称和简介取各语种的译文（data.* 是英文，直接代入会得到「12-Season Color Cheat Sheet——视觉风格指南」这种中英混排）
  const topicName: string = messages.guides?.[`guide_${data.i18nKey}_name`] ?? data.name;
  const topicDesc: string = messages.guides?.[`guide_${data.i18nKey}_desc`] ?? data.description;
  const title = messages.meta.guideTopicTitle.replace(/\{topic\}/g, topicName);
  const description = messages.meta.guideTopicDescription.replace(/\{description\}/g, topicDesc);

  return {
    title,
    description,
    alternates,
    openGraph: { title, description, type: "website", locale: ogLocale(locale), url: alternates.canonical },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function GuideTopicPage({
  params,
}: {
  params: Promise<{ locale: string; topic: string }>;
}) {
  const { locale, topic } = await params;
  setRequestLocale(locale);

  const data = GUIDE_TOPICS.find((g) => g.slug === topic);
  if (!data) notFound();

  const tName = await getTranslations({ locale, namespace: "guides" });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [
    { name: "Visual Style Guides", path: "/guides" },
    { name: tName.has(`guide_${data.i18nKey}_name`) ? tName(`guide_${data.i18nKey}_name`) : data.name, path: `/guides/${topic}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <GuideTopicContent slug={topic} />
    </>
  );
}

/** 每个指南主题最贴近的工具：CTA 直达它，而不是一律落到色彩分析 */
const GUIDE_TOOL: Record<string, ToolType> = {
  "12-season-color-cheat-sheet": "color_analysis",
  "face-shape-glasses-guide": "glasses_match",
  "skin-tone-hair-color-guide": "hair_preview",
};

const SEASON_LABEL_TO_SLUG: Record<string, string> = {
  "Light Spring": "light-spring", "Warm Spring": "warm-spring", "Bright Spring": "bright-spring",
  "Light Summer": "light-summer", "Cool Summer": "cool-summer", "Soft Summer": "soft-summer",
  "Soft Autumn": "soft-autumn", "Warm Autumn": "warm-autumn", "Deep Autumn": "deep-autumn",
  "Deep Winter": "deep-winter", "Cool Winter": "cool-winter", "Bright Winter": "bright-winter",
};

function GuideTopicContent({ slug }: { slug: string }) {
  const t = useTranslations("guides");
  const bt = useTranslations("blogTitles");
  const sdRoot = useTranslations("sd");

  const data = GUIDE_TOPICS.find((g) => g.slug === slug)!;
  const otherGuides = GUIDE_TOPICS.filter((g) => g.slug !== slug);
  const tool = GUIDE_TOOL[slug] ?? "color_analysis";

  return (
    <>
      {/* Hero */}
      <PageHero
        crumb={
          <Link href="/guides" className="hover:underline">
            {t("backToAll").replace("← ", "")}
          </Link>
        }
        title={t.has(`guide_${data.i18nKey}_name`) ? t(`guide_${data.i18nKey}_name`) : data.name}
      />
      <SectionNav />

      <div className="content-page mx-auto max-w-4xl px-4">
        <ResultCta type={tool} from="guide" className="mt-8" />

        {/* Sections */}
        {data.sections.map((section, idx) => (
          <section key={idx} className={`py-12 ${idx > 0 ? "border-t border-border" : ""}`}>
            <h2 className="text-2xl font-bold">{t.has(`guide_${data.i18nKey}_s${idx}_title`) ? t(`guide_${data.i18nKey}_s${idx}_title`) : section.title}</h2>
            <p className="mt-2 text-muted-foreground">{t.has(`guide_${data.i18nKey}_s${idx}_desc`) ? t(`guide_${data.i18nKey}_s${idx}_desc`) : section.description}</p>

            {section.image && (
              <div className="mt-6 overflow-hidden rounded-xl border border-border">
                <div className={`relative bg-muted ${guideImageAspect(section.image)}`}>
                  <Image
                    src={section.image}
                    alt={`${t.has(`guide_${data.i18nKey}_name`) ? t(`guide_${data.i18nKey}_name`) : data.name} — ${t.has(`guide_${data.i18nKey}_s${idx}_title`) ? t(`guide_${data.i18nKey}_s${idx}_title`) : section.title}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 768px"
                  />
                </div>
              </div>
            )}

            {section.items && section.items.length > 0 && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {section.items.map((item, i) => (
                  <div
                    key={i}
                    className="card-soft flex items-start gap-3 p-4"
                  >
                    {item.hex && (
                      <div
                        className="mt-0.5 h-8 w-8 shrink-0 rounded-lg border border-border/50 shadow-sm"
                        style={{ backgroundColor: item.hex }}
                        role="img"
                        aria-label={`${item.label} color: ${item.hex}`}
                      />
                    )}
                    <GuideItemText t={t} sdRoot={sdRoot} guideKey={data.i18nKey} sIdx={idx} iIdx={i} item={item} />
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}

        <ResultCta type={tool} from="guide" variant="band" />

        {/* Related Articles */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">{t("relatedArticles")}</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {data.relatedBlogSlugs.map((s) => (
              <Link
                key={s}
                href={`/blog/${s}`}
                className="rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-muted"
              >
                {bt.has(s)
                  ? bt(s)
                  : s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
              </Link>
            ))}
          </div>
        </section>

        {/* Other Guides */}
        <section className="border-t border-border py-12 mb-10">
          <h2 className="text-2xl font-bold">{t("otherGuides")}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {otherGuides.map((g) => (
              <Link
                key={g.slug}
                href={`/guides/${g.slug}`}
                className="group rounded-xl border border-border bg-card p-4 transition hover:border-primary/40 hover:shadow-md"
              >
                <h3 className="font-semibold group-hover:text-primary">{t.has(`guide_${g.i18nKey}_name`) ? t(`guide_${g.i18nKey}_name`) : g.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t.has(`guide_${g.i18nKey}_tagline`) ? t(`guide_${g.i18nKey}_tagline`) : g.tagline}</p>
              </Link>
            ))}
          </div>
          <div className="mt-4">
            <Link href="/guides" className="text-sm font-medium text-primary hover:underline">
              {t("backToAll")}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

function GuideItemText({ t, sdRoot, guideKey, sIdx, iIdx, item }: {
  t: ReturnType<typeof useTranslations>;
  sdRoot: ReturnType<typeof useTranslations>;
  guideKey: string;
  sIdx: number;
  iIdx: number;
  item: { label: string; detail: string };
}) {
  const labelKey = `guide_${guideKey}_s${sIdx}_i${iIdx}_label`;
  const detailKey = `guide_${guideKey}_s${sIdx}_i${iIdx}_detail`;
  const shortKey = `guide_${guideKey}_s${sIdx}_i${iIdx}`;
  const bestKey = `guide_${guideKey}_s${sIdx}_best`;
  const avoidKey = `guide_${guideKey}_s${sIdx}_avoid`;
  const tipKey = `guide_${guideKey}_s${sIdx}_tip`;
  const bestLabelKey = `guide_${guideKey}_bestFrames`;
  const avoidLabelKey = `guide_${guideKey}_avoid`;
  const tipLabelKey = `guide_${guideKey}_tipLabel`;
  const avoidHairLabelKey = `guide_${guideKey}_avoidLabel`;

  let label = item.label;
  let detail = item.detail;

  if (t.has(labelKey)) {
    label = t(labelKey);
    detail = t.has(detailKey) ? t(detailKey) : item.detail;
  } else if (item.label === "Best Frames" && t.has(bestLabelKey)) {
    label = t(bestLabelKey);
    detail = t.has(bestKey) ? t(bestKey) : item.detail;
  } else if (item.label === "Avoid" && t.has(avoidLabelKey)) {
    label = t(avoidLabelKey);
    detail = t.has(avoidKey) ? t(avoidKey) : item.detail;
  } else if (item.label === "Avoid" && t.has(avoidHairLabelKey)) {
    label = t(avoidHairLabelKey);
    detail = t.has(avoidKey) ? t(avoidKey) : item.detail;
  } else if (item.label === "Tip" && t.has(tipLabelKey)) {
    label = t(tipLabelKey);
    detail = t.has(tipKey) ? t(tipKey) : item.detail;
  } else if (t.has(shortKey)) {
    detail = t(shortKey);
  }

  const seasonSlug = SEASON_LABEL_TO_SLUG[item.label];
  if (seasonSlug) {
    const sdNameKey = `${seasonSlug}.name` as Parameters<typeof sdRoot>[0];
    if (sdRoot.has(sdNameKey)) label = sdRoot(sdNameKey);
  }

  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

function guideImageAspect(src: string): string {
  if (src.includes("season_") || src.includes("guide_hair_")) return "aspect-[4/3]";
  return "aspect-[16/9]";
}
