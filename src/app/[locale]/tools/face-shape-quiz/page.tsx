import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  ogLocale,
  OG_IMAGES,
  TWITTER_IMAGES,
} from "@/lib/seo";
import type { Metadata } from "next";
import { FaceShapeQuizClient } from "./FaceShapeQuizClient";
import { ClampedIntro } from "@/components/ClampedIntro";
import { ExtraMessages } from "@/components/ExtraMessages";
import { FeatureCta, getFeatureCtaCopy } from "@/components/FeatureCta";
import { DaylightVisual, FaceMeasureDiagram, FaceShapeGlyph, JawVisual, WidestPartVisual } from "@/components/quiz-visuals";
import { ToolFaq, ToolGuide, ToolRelated, type GuideBlock } from "@/components/ToolPageSections";
import type { FaceShapeKey } from "@/lib/face-shape-paths";
import { FACE_SHAPES, FACE_SHAPE_SLUGS, inlineShapeName } from "@/lib/face-shape-data";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, "/tools/face-shape-quiz");
  return {
    title: messages.meta.faceQuizTitle,
    description: messages.meta.faceQuizDescription,
    alternates,
    openGraph: {
      images: OG_IMAGES,
      title: messages.meta.faceQuizTitle,
      description: messages.meta.faceQuizDescription,
      type: "website",
      locale: ogLocale(locale),
      url: alternates.canonical,
    },
    twitter: {
      images: TWITTER_IMAGES,
      card: "summary_large_image",
      title: messages.meta.faceQuizTitle,
      description: messages.meta.faceQuizDescription,
    },
  };
}

export default async function FaceShapeQuizPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const t = await getTranslations({ locale, namespace: "faceQuiz" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const quiz = await getTranslations({ locale, namespace: "quiz" });
  const bt = await getTranslations({ locale, namespace: "blog" });
  const embed = await getTranslations({ locale, namespace: "embed" });
  const fc = await getTranslations({ locale, namespace: "face" });
  const shapeName = (slug: string) => {
    const key = `shape${FACE_SHAPES[slug].name}`;
    return fc.has(key) ? fc(key) : FACE_SHAPES[slug].name;
  };
  // 结果页「脸型详细指南」链接的文案 = 该脸型页自己的标题（"Oval Face Shape: Best Hairstyles, Glasses & Makeup Tips"），所有语种现成，不用新译文
  const shapeLinks: Record<string, string> = Object.fromEntries(
    FACE_SHAPE_SLUGS.map((slug) => [
      slug,
      (messages.meta.faceShapeTitle as string).replace(/\{shape\}/g, inlineShapeName(locale, shapeName(slug))),
    ]),
  );
  // 结果页的转化卡：和功能页 / 季型页 / 博客同一套（示例报告缩略图 + 结果型按钮 + 先看示例）
  const ctaCopy = await getFeatureCtaCopy(locale, "face_shape");
  const related = [
    { href: "/face-shape-analysis", label: nav("faceAnalysis") },
    { href: "/glasses-analysis", label: nav("glassesMatch") },
    { href: "/hair-color-analysis", label: nav("hairPreview") },
    { href: "/blog", label: nav("blog") },
    { href: "/tools/embed", label: embed("linkLabel") },
  ];

  // 前 4 条所有语种都有；第 5 条起是按搜索问句补的问答，哪个语种写了就显示哪条
  const faqs = [1, 2, 3, 4, 5, 6, 7, 8]
    .filter((n) => t.has(`faq${n}Q`))
    .map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));

  // 答案块（怎么判断 / 7 种脸型一览 / 测验还是照片）：哪个语种写了就显示；脸型表直接读现有的 fs.<slug> 数据，和 /face-shape/* 页面一致
  const guideSections: { title: string; blocks: GuideBlock[] }[] = [];
  if (t.has("guideStepsTitle")) {
    const fsAll = await getTranslations({ locale, namespace: "fs" });
    const fp = await getTranslations({ locale, namespace: "faceShapePage" });
    const proportions = (slug: string) =>
      fsAll.has(`${slug}.proportions`) ? fsAll(`${slug}.proportions`) : FACE_SHAPES[slug].characteristics.proportions;
    // 四步各配一个小图：自然光下的镜子 → 量四个尺寸 → 找最宽处 → 看下颌和下巴
    const stepIcons = [
      <DaylightVisual key="daylight" className="h-12 w-12" />,
      <FaceShapeGlyph key="measure" shape="oval" measure className="h-14 w-11" />,
      <WidestPartVisual key="widest" kind="cheek" className="h-14 w-11" />,
      <JawVisual key="jaw" kind="round" className="h-14 w-11" />,
    ];
    guideSections.push(
      {
        title: t("guideStepsTitle"),
        blocks: [
          { type: "steps", items: [1, 2, 3, 4].map((n) => t(`guideStep${n}`)), icons: stepIcons },
          // 第 2 步里说的四个尺寸：额头 / 颧骨 / 下颌的宽度和脸长；图例字母 A–D（和步骤编号区分开），词全部来自现有译文
          {
            type: "visual",
            node: <FaceMeasureDiagram className="h-64 w-64" />,
            caption: `A ${fp("forehead")} · B ${fp("cheekbones")} · C ${fp("jawline")} · D ${t("guideMeasureLength")}`,
          },
        ],
      },
      {
        title: t("guideShapesTitle"),
        blocks: [
          {
            type: "table",
            head: [t("guideShapesColShape"), t("guideShapesColLook")],
            rows: FACE_SHAPE_SLUGS.map((slug) => ({
              cells: [shapeName(slug), proportions(slug)],
              href: `/face-shape/${slug}`,
              lead: <FaceShapeGlyph shape={slug as FaceShapeKey} className="h-14 w-11" />,
            })),
          },
        ],
      },
      { title: t("guideCompareTitle"), blocks: [{ type: "text", paragraphs: [t("guideCompareText")] }] },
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
    { name: "Face Shape Quiz", path: "/tools/face-shape-quiz" },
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

      {/* faceQuiz 命名空间只在这个页面的客户端组件里用，不放进 layout 的全站语言包（见 layout.tsx 的 CLIENT_NAMESPACES） */}
      <ExtraMessages messages={{ faceQuiz: messages.faceQuiz }}>
        <FaceShapeQuizClient
          shapeLinks={shapeLinks}
          cta={<FeatureCta tool="face_shape" copy={ctaCopy} from="face_quiz" variant="card" />}
        />
      </ExtraMessages>

      <ClampedIntro text={t("seoIntro")} moreLabel={bt("readMore")} />
      <ToolGuide sections={guideSections} />
      <ToolFaq title={quiz("faqTitle")} faqs={faqs} />
      <ToolRelated title={t("relatedTitle")} links={related} />
    </>
  );
}
