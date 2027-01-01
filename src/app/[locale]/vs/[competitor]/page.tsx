import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ResultCta } from "@/components/ResultCta";
import { routing } from "@/i18n/routing";
import { buildBreadcrumbJsonLd, ogLocale } from "@/lib/seo";
import { localizedPageSeo } from "@/lib/untranslated";
import { pricingFacts } from "@/components/PricingFacts";
import { VS_SLUGS } from "@/lib/vs";
import type { Metadata } from "next";

const VS_COUNTS: Record<
  string,
  { features: number; belleAdv: number; compAdv: number }
> = {
  dressika: { features: 9, belleAdv: 5, compAdv: 4 },
  colorwise: { features: 7, belleAdv: 5, compAdv: 3 },
  "professional-stylist": { features: 8, belleAdv: 6, compAdv: 4 },
  mycoloranalysis: { features: 9, belleAdv: 5, compAdv: 3 },
  "color-analysis-app": { features: 8, belleAdv: 6, compAdv: 4 },
  palettehunt: { features: 8, belleAdv: 5, compAdv: 3 },
};

export function generateStaticParams() {
  const params: { locale: string; competitor: string }[] = [];
  for (const locale of routing.locales) {
    for (const slug of VS_SLUGS) {
      params.push({ locale, competitor: slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; competitor: string }>;
}): Promise<Metadata> {
  const { locale, competitor } = await params;
  if (!VS_COUNTS[competitor]) return {};

  const messages = (await import(`@/messages/${locale}.json`)).default;
  const name = messages.vs?.[competitor]?.name ?? competitor;
  const description = messages.vs?.[competitor]?.desc ?? "";
  const title = (messages.meta?.vsTitle ?? "Belle AI vs {competitor}").replace(
    /\{competitor\}/g,
    name
  );
  const { alternates, robots } = localizedPageSeo(locale, "vs", competitor, `/vs/${competitor}`);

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

export default async function ComparisonPage({
  params,
}: {
  params: Promise<{ locale: string; competitor: string }>;
}) {
  const { locale, competitor } = await params;
  setRequestLocale(locale);
  if (!VS_COUNTS[competitor]) notFound();

  const messages = (await import(`@/messages/${locale}.json`)).default;
  const name = messages.vs?.[competitor]?.name ?? competitor;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [
    { name: messages.vsPage?.indexTitle ?? "Comparisons", path: "/vs" },
    { name, path: `/vs/${competitor}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <VsContent slug={competitor} locale={locale} />
    </>
  );
}

function VsContent({ slug, locale }: { slug: string; locale: string }) {
  const t = useTranslations("vsPage");
  const v = useTranslations(`vs.${slug}`);
  const vAll = useTranslations("vs");
  const guide = useTranslations("pricingGuide");
  const kit = useTranslations("kit");
  const color = useTranslations("color");
  const pricing = pricingFacts(locale, guide, kit);
  const counts = VS_COUNTS[slug];
  const name = v("name");

  // 只替换 Belle 自己的报价；竞品价格保留原始币种和核实日期。
  const pick = (key: string) => v(key, {
    reportPrices: `${pricing.free} ${pricing.compact}`,
    payment: kit("billingNote"),
    bellePricing: pricing.summary,
  });

  const comparison = Array.from({ length: counts.features }, (_, i) => ({
    feature: v(`feat${i}`),
    belle: pick(`belle${i}`),
    competitor: v(`comp${i}`),
  }));

  const belleAdvantages = Array.from({ length: counts.belleAdv }, (_, i) =>
    pick(`ba${i}`)
  );

  const competitorAdvantages = Array.from({ length: counts.compAdv }, (_, i) =>
    v(`ca${i}`)
  );

  const faqItems = [
    { q: v("faq1Q"), a: pick("faq1A") },
    { q: v("faq2Q"), a: pick("faq2A") },
    { q: v("faq3Q"), a: pick("faq3A") },
  ];
  if (slug === "professional-stylist") faqItems.push({ q: guide("faq1Q"), a: pricing.summary });

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: pricing.plain(f.a) },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="py-20">
        <div className="mx-auto max-w-4xl px-4">
          <h1 className="text-3xl font-bold sm:text-4xl">
            {t("title", { competitor: name })}
          </h1>

          <ResultCta type="color_analysis" from="vs" className="mt-8" />

          <div className="mt-10 overflow-x-auto">
            <h2 className="mb-4 text-xl font-semibold">{t("comparisonTitle")}</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-3 text-left font-semibold">
                    {t("featureColumn")}
                  </th>
                  <th className="py-3 text-left font-semibold text-primary">
                    {t("belleColumn")}
                  </th>
                  <th className="py-3 text-left font-semibold">{name}</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row.feature} className="border-b border-border/50">
                    <td className="py-3 font-medium">{row.feature}</td>
                    <td className="py-3">{pricing.render(row.belle)}</td>
                    <td className="py-3 text-muted-foreground">
                      {row.competitor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6">
              <h3 className="font-semibold text-primary">
                {t("belleAdvantages")}
              </h3>
              <ul className="mt-3 space-y-2">
                {belleAdvantages.map((adv) => (
                  <li key={adv} className="flex items-start gap-2 text-sm">
                    <svg
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {adv}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <h3 className="font-semibold">
                {t("competitorAdvantages", { competitor: name })}
              </h3>
              <ul className="mt-3 space-y-2">
                {competitorAdvantages.map((adv) => (
                  <li
                    key={adv}
                    className="flex items-start gap-2 text-sm text-muted-foreground"
                  >
                    <svg
                      className="mt-0.5 h-4 w-4 shrink-0"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {adv}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-10 rounded-2xl border border-border bg-muted/50 p-6">
            <h3 className="font-semibold">{t("verdictTitle")}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {v("verdict")}
            </p>
          </div>

          <section className="mt-10">
            <h2 className="text-xl font-semibold">{color("faqTitle")}</h2>
            <div className="mt-3 divide-y divide-border">
              {faqItems.map(({ q, a }) => (
                <details key={q} className="py-4">
                  <summary className="cursor-pointer font-medium">{q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pricing.render(a)}</p>
                </details>
              ))}
            </div>
          </section>

          {/* 其余对比页互链：让 /vs/* 之间形成内链网，不再只有两个入口 */}
          <nav className="mt-10" aria-label={t("moreComparisons")}>
            <h2 className="text-lg font-semibold">{t("moreComparisons")}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {VS_SLUGS.filter((s) => s !== slug).map((s) => (
                <li key={s}>
                  <Link
                    href={`/vs/${s}`}
                    className="inline-block rounded-full border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
                  >
                    {t("title", { competitor: vAll(`${s}.name`) })}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ResultCta type="color_analysis" from="vs" variant="band" className="mt-10" />
        </div>
      </section>
    </>
  );
}
