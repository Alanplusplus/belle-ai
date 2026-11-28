import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  canonicalUrl,
  ogLocale,
  OG_IMAGES,
  TWITTER_IMAGES,
} from "@/lib/seo";
import type { Metadata } from "next";
import { ImageColorPickerClient } from "./ImageColorPickerClient";
import { ClampedIntro } from "@/components/ClampedIntro";
import { ExtraMessages } from "@/components/ExtraMessages";
import { ToolFaq, ToolRelated } from "@/components/ToolPageSections";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, "/tools/image-color-picker");
  return {
    title: messages.meta.imageColorPickerTitle,
    description: messages.meta.imageColorPickerDescription,
    alternates,
    openGraph: {
      images: OG_IMAGES,
      title: messages.meta.imageColorPickerTitle,
      description: messages.meta.imageColorPickerDescription,
      type: "website",
      locale: ogLocale(locale),
      url: alternates.canonical,
    },
    twitter: {
      images: TWITTER_IMAGES,
      card: "summary_large_image",
      title: messages.meta.imageColorPickerTitle,
      description: messages.meta.imageColorPickerDescription,
    },
  };
}

export default async function ImageColorPickerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const t = await getTranslations({ locale, namespace: "imageColorPicker" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const cq = await getTranslations({ locale, namespace: "colorQuiz" });
  const quiz = await getTranslations({ locale, namespace: "quiz" });
  const bt = await getTranslations({ locale, namespace: "blog" });

  const faqs = [1, 2, 3, 4].map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));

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
    { name: nav("imageColorPicker"), path: "/tools/image-color-picker" },
  ]);

  // 免费网页工具：用 WebApplication 描述，不带任何评分（没有真实评价数据，不能编造）
  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t("title"),
    description: t("subtitle"),
    url: canonicalUrl(locale, "/tools/image-color-picker"),
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Any (web browser)",
    inLanguage: locale,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  const related = [
    { href: "/scan", label: nav("scan") },
    { href: "/tools/undertone-test", label: nav("undertoneTest") },
    { href: "/tools/color-quiz", label: nav("colorQuiz") },
    { href: "/color-analysis", label: nav("colorAnalysisGuide") },
    { href: "/try?type=color_analysis", label: bt("cta.color_analysis.button") },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }} />

      {/* scan：评分结果卡片复用买前扫一扫的档位 / 理由文案；两个命名空间只在这个页面的客户端组件里用，不放进 layout 的全站语言包 */}
      <ExtraMessages messages={{ imageColorPicker: messages.imageColorPicker, scan: messages.scan }}>
        <ImageColorPickerClient locale={locale} />
      </ExtraMessages>

      <ClampedIntro text={t("seoIntro")} moreLabel={bt("readMore")} />
      <ToolFaq title={quiz("faqTitle")} faqs={faqs} />
      <ToolRelated title={cq("relatedTitle")} links={related} />
    </>
  );
}
