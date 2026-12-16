import { SectionNav } from "@/components/SectionNav";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ResultCta } from "@/components/ResultCta";
import { StickyTryCta } from "@/components/StickyTryCta";
import { useFeatureCtaCopy } from "@/components/FeatureCta";
import { routing } from "@/i18n/routing";
import { buildBreadcrumbJsonLd, canonicalUrl, ogLocale } from "@/lib/seo";
import { localizedPageSeo } from "@/lib/untranslated";
import { PaletteCardDownload, PaletteCardImage, PaletteCardLarge } from "@/components/PaletteCardImage";
import { ColorTextList } from "@/components/ColorTextList";
import { celebrityCardKey, isColorNote, paletteImageJsonLd } from "@/lib/palette-card";
import {
  CELEBRITY_DATA,
  CELEBRITY_SLUGS,
} from "@/lib/celebrity-data";
import { SEASON_PALETTES } from "@/lib/color-palette-data";
import type { Metadata } from "next";

export function generateStaticParams() {
  const params: { locale: string; name: string }[] = [];
  for (const locale of routing.locales) {
    for (const slug of CELEBRITY_SLUGS) {
      params.push({ locale, name: slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; name: string }>;
}): Promise<Metadata> {
  const { locale, name } = await params;
  const data = CELEBRITY_DATA[name];
  if (!data) return {};

  const messages = (await import(`@/messages/${locale}.json`)).default;
  const seasonData = SEASON_PALETTES[data.season];
  const seasonName =
    messages.sd?.[data.season]?.name ?? seasonData?.name ?? data.season;

  const title = messages.meta.celebrityPseoTitle
    .replace(/\{name\}/g, data.name)
    .replace(/\{season\}/g, seasonName);
  const description = messages.meta.celebrityPseoDescription
    .replace(/\{name\}/g, data.name)
    .replace(/\{season\}/g, seasonName);
  const { alternates, robots } = localizedPageSeo(locale, "celeb", name, `/celebrity/${name}`);

  return {
    title,
    description,
    alternates,
    robots,
    openGraph: {
      title,
      description,
      type: "website",
      locale: ogLocale(locale),
      url: alternates.canonical,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function CelebrityPage({
  params,
}: {
  params: Promise<{ locale: string; name: string }>;
}) {
  const { locale, name } = await params;
  setRequestLocale(locale);
  const data = CELEBRITY_DATA[name];
  if (!data) notFound();

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [
    { name: "Color Analysis", path: "/color-analysis" },
    { name: data.name, path: `/celebrity/${name}` },
  ]);

  // 页面上真实嵌入了这位明星的色板卡片：写明授权和署名，授权说明在 /color-palette#license
  const imageJsonLd = paletteImageJsonLd({
    slug: celebrityCardKey(name),
    name: data.name,
    licenseUrl: `${canonicalUrl(locale, "/color-palette")}#license`,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(imageJsonLd) }}
      />
      <CelebrityContent slug={name} />
    </>
  );
}

function CelebrityContent({ slug }: { slug: string }) {
  const cta = useFeatureCtaCopy("color_analysis");
  const tp = useTranslations("tryPage");
  const t = useTranslations("celebrityPseo");
  const ct = useTranslations(`celeb.${slug}`);
  const bt = useTranslations("blogTitles");

  const data = CELEBRITY_DATA[slug];
  const seasonData = SEASON_PALETTES[data.season];
  const sd = useTranslations(`sd.${data.season}`);
  const sdAll = useTranslations("sd");
  const ctAll = useTranslations("celeb");
  const ph = useTranslations("paletteHub");
  const st = useTranslations("seasonPalette");
  const seasonName = sd.has("name") ? sd("name") : seasonData.name;

  const hasDeepContent = !!data.detailedAnalysis;
  const otherCelebrities = CELEBRITY_SLUGS.filter((s) => s !== slug);

  // 正文文案在 messages 的 celeb.<slug>.* 里（每个语言一份，含英文）；缺 key 时回退到 celebrity-data.ts 的英文原文
  const txt = (key: string, fallback: string) => (ct.has(key) ? ct(key) : fallback);
  const description = txt("desc", data.description);
  const bestColors = data.bestColors.map((c, i) => ({
    name: txt(`bc${i}`, c.name),
    hex: c.hex,
    note: isColorNote(c.name),
  }));
  const styleInsights = data.styleInsights.map((tip, i) => txt(`si${i}`, tip));
  const analysisParagraphs: string[] = !data.detailedAnalysis
    ? []
    : ct.has("analysis")
      ? ct("analysis").split("\n\n")
      : data.detailedAnalysis.split(". ").reduce((acc: string[][], sentence, i, arr) => {
          const groupSize = Math.ceil(arr.length / 3);
          const groupIdx = Math.floor(i / groupSize);
          if (!acc[groupIdx]) acc[groupIdx] = [];
          acc[groupIdx].push(sentence + (i < arr.length - 1 ? "." : ""));
          return acc;
        }, []).map((group) => group.join(" "));
  const iconicLooks = (data.iconicLooks ?? []).map((look, i) => ({
    event: txt(`il${i}Event`, look.event),
    description: txt(`il${i}Desc`, look.description),
    whyItWorks: txt(`il${i}Why`, look.whyItWorks),
  }));
  const colorMistakes = (data.colorMistakes ?? []).map((m, i) => ({
    description: txt(`cm${i}Desc`, m.description),
    whyItClashed: txt(`cm${i}Why`, m.whyItClashed),
  }));
  const getTheLook = (data.getTheLook ?? []).map((tip, i) => txt(`tip${i}`, tip));

  const faqItems = [
    { q: ct("faq1Q"), a: ct("faq1A") },
    { q: ct("faq2Q"), a: ct("faq2A") },
    { q: ct("faq3Q"), a: ct("faq3A") },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Hero */}
      <section className="hero-soft py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="text-sm font-medium text-primary">
            <Link href="/color-analysis" className="hover:underline">
              {t("guideLink")}
            </Link>
          </p>
          <h1 className="mt-3 font-serif text-4xl font-bold sm:text-5xl">
            {data.name}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            {description}
          </p>
          <ResultCta type="color_analysis" from="celebrity" season={data.season} className="mx-auto mt-8 max-w-3xl text-left" />
        </div>
      </section>

      <SectionNav />

      <div className="content-page mx-auto max-w-4xl px-4">
        {/* Color Season */}
        <section className="py-12">
          <h2 className="text-2xl font-bold">
            {t("seasonLabel")} — {data.name}
          </h2>
          <div className="mt-6 card-soft p-6">
            <Link
              href={`/color-palette/${data.season}`}
              className="group inline-flex items-center gap-3"
            >
              <PaletteCardImage
                slug={data.season}
                alt={ph("cardAlt", { season: seasonName })}
                sizes="72px"
                className="w-[72px] shrink-0 shadow-sm"
              />
              <div>
                <p className="font-semibold group-hover:text-primary">
                  {seasonName}
                </p>
                <p className="text-sm text-muted-foreground">
                  {sd.has("tagline") ? sd("tagline") : seasonData.tagline}
                </p>
              </div>
            </Link>
          </div>
        </section>

        {/* Best Colors */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("bestColors")} — {data.name}
          </h2>
          <div className="mt-8 grid items-start gap-8 md:grid-cols-[minmax(0,26rem)_1fr]">
            <PaletteCardLarge
              slug={celebrityCardKey(slug)}
              alt={ph("cardAltCelebrity", { name: data.name })}
            />
            <div className="space-y-8">
              <ColorTextList colors={bestColors} className="mt-0" />
              <PaletteCardDownload
                slug={celebrityCardKey(slug)}
                pagePath={`/celebrity/${slug}`}
                label={st("downloadPalette")}
                termsLabel={st("downloadTerms")}
              />
            </div>
          </div>
        </section>

        {/* Style Insights */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("styleInsights")} — {data.name}
          </h2>
          <ul className="mt-6 space-y-3">
            {styleInsights.map((tip) => (
              <li
                key={tip}
                className="flex items-start gap-3 text-sm text-muted-foreground"
              >
                <span className="mt-0.5 text-primary">✓</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Detailed Analysis (deep content) */}
        {hasDeepContent && analysisParagraphs.length > 0 && (
          <section className="border-t border-border py-12">
            <h2 className="text-2xl font-bold">
              {t("detailedAnalysisTitle", { name: data.name })}
            </h2>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted-foreground">
              {analysisParagraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </section>
        )}

        {/* Iconic Looks (deep content) */}
        {hasDeepContent && iconicLooks.length > 0 && (
          <section className="border-t border-border py-12">
            <h2 className="text-2xl font-bold">
              {t("iconicLooksTitle", { name: data.name })}
            </h2>
            <div className="mt-6 space-y-6">
              {iconicLooks.map((look) => (
                <div
                  key={look.event}
                  className="card-soft p-6"
                >
                  <h3 className="font-semibold">{look.event}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {look.description}
                  </p>
                  <div className="mt-3 rounded-lg bg-primary/5 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {t("whyItWorks")}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {look.whyItWorks}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Color Mistakes (deep content) */}
        {hasDeepContent && colorMistakes.length > 0 && (
          <section className="border-t border-border py-12">
            <h2 className="text-2xl font-bold">
              {t("colorMistakesTitle", { name: data.name })}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("colorMistakesDesc")}
            </p>
            <div className="mt-6 space-y-4">
              {colorMistakes.map((mistake) => (
                <div
                  key={mistake.description}
                  className="card-soft p-6"
                >
                  <p className="text-sm text-muted-foreground">
                    {mistake.description}
                  </p>
                  <div className="mt-3 rounded-lg bg-red-500/5 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-red-500">
                      {t("whyItClashed")}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {mistake.whyItClashed}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Get the Look (deep content) */}
        {hasDeepContent && getTheLook.length > 0 && (
          <section className="border-t border-border py-12">
            <h2 className="text-2xl font-bold">
              {t("getTheLookTitle", { name: data.name, season: seasonName })}
            </h2>
            <ul className="mt-6 space-y-3">
              {getTheLook.map((tip) => (
                <li
                  key={tip}
                  className="flex items-start gap-3 text-sm text-muted-foreground"
                >
                  <span className="mt-0.5 text-primary">★</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Season Peers (deep content) */}
        {hasDeepContent && data.seasonPeers && data.seasonPeers.length > 0 && (
          <section className="border-t border-border py-12">
            <h2 className="text-2xl font-bold">
              {t("seasonPeersTitle", { season: seasonName })}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("seasonPeersDesc", { name: data.name, season: seasonName })}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {data.seasonPeers.map((peer) => {
                const peerSlug = peer
                  .toLowerCase()
                  .replace(/[()]/g, "")
                  .replace(/\s+/g, "-")
                  .replace(/é/g, "e");
                const peerData = CELEBRITY_DATA[peerSlug];
                return peerData ? (
                  <Link
                    key={peer}
                    href={`/celebrity/${peerSlug}`}
                    className="rounded-full border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
                  >
                    {peer}
                  </Link>
                ) : (
                  <span
                    key={peer}
                    className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium"
                  >
                    {peer}
                  </span>
                );
              })}
            </div>
          </section>
        )}

        {/* FAQ */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("faqTitle", { name: data.name })}
          </h2>
          <div className="mt-6 space-y-6">
            {faqItems.map((item) => (
              <div key={item.q}>
                <h3 className="font-semibold">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        <ResultCta type="celebrity_match" from="celebrity" season={data.season} variant="band" />

        {/* Other Celebrities */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">{t("otherCelebrities")}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {otherCelebrities.map((s) => {
              const celeb = CELEBRITY_DATA[s];
              const celebSeason = SEASON_PALETTES[celeb.season];
              const celebDesc = ctAll.has(`${s}.desc`) ? ctAll(`${s}.desc`) : celeb.description;
              return (
                <Link
                  key={s}
                  href={`/celebrity/${s}`}
                  className="group card-soft p-5 transition hover:border-primary/40 hover:shadow-md"
                >
                  <PaletteCardImage
                    slug={celebrityCardKey(s)}
                    alt={ph("cardAltCelebrity", { name: celeb.name })}
                    sizes="64px"
                    className="w-16 shadow-sm"
                  />
                  <h3 className="mt-3 font-semibold group-hover:text-primary">
                    {celeb.name}
                  </h3>
                  <p className="mt-1 text-xs text-primary">
                    {sdAll.has(`${celeb.season}.name`) ? sdAll(`${celeb.season}.name`) : celebSeason.name}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {celebDesc}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Related Articles */}
        <section className="mb-10 border-t border-border py-12">
          <h2 className="text-2xl font-bold">{t("relatedArticles")}</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {data.relatedSlugs.map((s) => (
              <Link
                key={s}
                href={`/blog/${s}`}
                className="rounded-lg border border-border px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-muted"
              >
                {bt.has(s)
                  ? bt(s)
                  : s
                      .replace(/-/g, " ")
                      .replace(/\b\w/g, (c) => c.toUpperCase())}
              </Link>
            ))}
            <Link
              href="/color-analysis"
              className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-medium text-primary transition hover:bg-primary/10"
            >
              ← {t("backToGuide")}
            </Link>
          </div>
        </section>
      </div>
      <StickyTryCta tool="color_analysis" from="celebrity" button={cta.button} close={tp("close")} />
    </>
  );
}
