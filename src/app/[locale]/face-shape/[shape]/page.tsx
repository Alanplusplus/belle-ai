import { SectionNav } from "@/components/SectionNav";
import { notFound } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ResultCta } from "@/components/ResultCta";
import { routing } from "@/i18n/routing";
import { buildAlternates, buildBreadcrumbJsonLd, ogLocale } from "@/lib/seo";
import {
  FACE_SHAPES,
  FACE_SHAPE_SLUGS,
  inlineShapeName,
} from "@/lib/face-shape-data";
import type { Metadata } from "next";

export function generateStaticParams() {
  const params: { locale: string; shape: string }[] = [];
  for (const locale of routing.locales) {
    for (const slug of FACE_SHAPE_SLUGS) {
      params.push({ locale, shape: slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; shape: string }>;
}): Promise<Metadata> {
  const { locale, shape } = await params;
  const data = FACE_SHAPES[shape];
  if (!data) return {};

  const messages = (await import(`@/messages/${locale}.json`)).default;
  const shapeName = inlineShapeName(locale, messages.face?.[`shape${data.name}`] ?? data.name);

  const title = messages.meta.faceShapeTitle.replace(/\{shape\}/g, shapeName);
  const description = messages.meta.faceShapeDescription.replace(
    /\{shape\}/g,
    shapeName
  );
  const alternates = buildAlternates(locale, `/face-shape/${shape}`);

  return {
    title,
    description,
    alternates,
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

export default async function FaceShapePage({
  params,
}: {
  params: Promise<{ locale: string; shape: string }>;
}) {
  const { locale, shape } = await params;
  setRequestLocale(locale);
  const data = FACE_SHAPES[shape];
  if (!data) notFound();

  const messages = (await import(`@/messages/${locale}.json`)).default;
  const shapeName = messages.face?.[`shape${data.name}`] ?? data.name;
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [
    { name: messages.face.title, path: "/face-shape-analysis" },
    { name: shapeName, path: `/face-shape/${shape}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <FaceShapeContent slug={shape} />
    </>
  );
}

function FaceShapeContent({ slug }: { slug: string }) {
  const t = useTranslations("faceShapePage");
  const fs = useTranslations(`fs.${slug}`);
  const fsAll = useTranslations("fs");
  const fc = useTranslations("face");
  const bt = useTranslations("blogTitles");

  const data = FACE_SHAPES[slug];
  // 正文以英文数据为底，各语言译文放在 messages 的 fs.<slug> 下；缺哪条就退回英文，不会整页报错
  const pick = (key: string, fallback: string) => (fs.has(key) ? fs(key) : fallback);
  const shapeLabel = (s: string) => {
    const key = `shape${FACE_SHAPES[s].name}`;
    return fc.has(key) ? fc(key) : FACE_SHAPES[s].name;
  };
  const displayName = shapeLabel(slug);
  const inlineName = inlineShapeName(useLocale(), displayName);

  const otherShapes = FACE_SHAPE_SLUGS.filter((s) => s !== slug);

  const faqItems = [
    { q: fs("faq1Q"), a: fs("faq1A") },
    { q: fs("faq2Q"), a: fs("faq2A") },
    { q: fs("faq3Q"), a: fs("faq3A") },
    { q: fs("faq4Q"), a: fs("faq4A") },
    { q: fs("faq5Q"), a: fs("faq5A") },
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
            <Link href="/face-shape-analysis" className="hover:underline">
              {t("guideLink")}
            </Link>
          </p>
          <h1 className="mt-3 font-serif text-4xl font-bold sm:text-5xl">
            {displayName}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            {pick("desc", data.description)}
          </p>
          <ResultCta type="face_shape" from="face_shape_page" className="mx-auto mt-8 max-w-3xl text-left" />
        </div>
      </section>

      <SectionNav />

      <div className="content-page mx-auto max-w-4xl px-4">
        {/* Characteristics */}
        <section className="py-12">
          <h2 className="text-2xl font-bold">
            {t("characteristics")} — {displayName}
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {(
              [
                ["proportions", data.characteristics.proportions],
                ["jawline", data.characteristics.jawline],
                ["forehead", data.characteristics.forehead],
                ["cheekbones", data.characteristics.cheekbones],
              ] as const
            ).map(([key, val]) => (
              <div
                key={key}
                className="card-soft p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  {t(key)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{pick(key, val)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Best Hairstyles */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("bestHairstyles", { shape: inlineName })}
          </h2>
          <ul className="mt-6 space-y-3">
            {data.bestHairstyles.map((tip, i) => (
              <li
                key={i}
                className="flex items-start gap-3 text-sm text-muted-foreground"
              >
                <span className="mt-0.5 text-primary">✓</span>
                <span>{pick(`best${i}`, tip)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Avoid Hairstyles */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("avoidHairstyles", { shape: inlineName })}
          </h2>
          <ul className="mt-6 space-y-3">
            {data.avoidHairstyles.map((tip, i) => (
              <li
                key={i}
                className="flex items-start gap-3 text-sm text-muted-foreground"
              >
                <span className="mt-0.5 text-red-400">✕</span>
                <span>{pick(`avoid${i}`, tip)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Bangs Guide */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("bangsGuide", { shape: inlineName })}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {pick("bangs", data.bangsGuide)}
          </p>
        </section>

        {/* Glasses */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("glassesTitle", { shape: inlineName })}
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="card-soft p-5">
              <h3 className="font-semibold text-primary">{t("bestFrames")}</h3>
              <ul className="mt-3 space-y-1.5">
                {data.glassesFrames.best.map((f, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <span className="text-primary">✓</span> {pick(`glassBest${i}`, f)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card-soft p-5">
              <h3 className="font-semibold">{t("avoidFrames")}</h3>
              <ul className="mt-3 space-y-1.5">
                {data.glassesFrames.avoid.map((f, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <span className="text-red-400">✕</span> {pick(`glassAvoid${i}`, f)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <Link
            href="/glasses-analysis"
            className="mt-5 inline-block font-medium text-primary underline underline-offset-4"
          >
            {t("glassesAnalysisLink")} <span aria-hidden="true">→</span>
          </Link>
        </section>

        {/* Makeup Tips */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("makeupTitle", { shape: inlineName })}
          </h2>
          <ul className="mt-6 space-y-3">
            {data.makeupTips.map((tip, i) => (
              <li
                key={i}
                className="flex items-start gap-3 text-sm text-muted-foreground"
              >
                <span className="mt-0.5 text-primary">→</span>
                <span>{pick(`makeup${i}`, tip)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Earring Tips */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("earringTitle", { shape: inlineName })}
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="card-soft p-5">
              <h3 className="font-semibold text-primary">
                {t("bestEarrings")}
              </h3>
              <ul className="mt-3 space-y-1.5">
                {data.earringTips.best.map((tip, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <span className="text-primary">✓</span> {pick(`earBest${i}`, tip)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card-soft p-5">
              <h3 className="font-semibold">{t("avoidEarrings")}</h3>
              <ul className="mt-3 space-y-1.5">
                {data.earringTips.avoid.map((tip, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <span className="text-red-400">✕</span> {pick(`earAvoid${i}`, tip)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Facial Hair Tips (for men) */}
        {data.facialHairTips && data.facialHairTips.length > 0 && (
          <section className="border-t border-border py-12">
            <h2 className="text-2xl font-bold">
              {t("facialHairTitle", { shape: inlineName })}
            </h2>
            <ul className="mt-6 space-y-3">
              {data.facialHairTips.map((tip, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 text-sm text-muted-foreground"
                >
                  <span className="mt-0.5 text-primary">→</span>
                  <span>{pick(`facial${i}`, tip)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Celebrities */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("celebrityTitle", { shape: inlineName })}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.celebrities.map((c) => (
              <span
                key={c}
                className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium"
              >
                {c}
              </span>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">
            {t("faqTitle", { shape: inlineName })}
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

        <ResultCta type="face_shape" from="face_shape_page" variant="band" />

        {/* Other Shapes */}
        <section className="border-t border-border py-12">
          <h2 className="text-2xl font-bold">{t("otherShapes")}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {otherShapes.map((s) => {
              const shapeData = FACE_SHAPES[s];
              return (
                <Link
                  key={s}
                  href={`/face-shape/${s}`}
                  className="group card-soft p-5 transition hover:border-primary/40 hover:shadow-md"
                >
                  <h3 className="font-semibold group-hover:text-primary">
                    {shapeLabel(s)}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {fsAll.has(`${s}.desc`) ? fsAll(`${s}.desc`) : shapeData.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Related Articles */}
        <section className="border-t border-border mb-10 py-12">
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
              href="/face-shape-analysis"
              className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-medium text-primary transition hover:bg-primary/10"
            >
              ← {t("backToGuide")}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
