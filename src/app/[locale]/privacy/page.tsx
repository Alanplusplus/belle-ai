import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buildAlternates, ogLocale, OG_IMAGES, TWITTER_IMAGES } from "@/lib/seo";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, "/privacy");
  const title = messages.privacy.title;
  const description = messages.privacy.intro;
  // 页面自己的 openGraph 会整体替换 layout 的：不写 url 时 og:url 会落到首页，也没有分享图
  return {
    title,
    description,
    alternates,
    openGraph: { title, description, type: "website", locale: ogLocale(locale), url: alternates.canonical, images: OG_IMAGES },
    twitter: { card: "summary_large_image", title, description, images: TWITTER_IMAGES },
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PrivacyContent />;
}

function PrivacyContent() {
  const t = useTranslations("privacy");

  // 章节数量由语言包决定：section1Title…、section1Item1…，连续存在就渲染，新增章节不用改这里
  const sections: { title: string; content: string; items: string[] }[] = [];
  for (let n = 1; t.has(`section${n}Title`); n++) {
    const items: string[] = [];
    for (let j = 1; t.has(`section${n}Item${j}`); j++) items.push(t(`section${n}Item${j}`));
    sections.push({ title: t(`section${n}Title`), content: t(`section${n}Content`), items });
  }

  return (
    <section className="py-16">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("lastUpdated")}</p>
        <p className="mt-6 text-muted-foreground leading-relaxed">{t("intro")}</p>
        <p className="mt-3 text-sm">
          <Link href="/data-controls" className="font-medium text-primary underline underline-offset-2">
            {t("dataControlsLink")}
          </Link>
        </p>

        <div className="mt-10 space-y-8">
          {sections.map((section, i) => (
            <div key={i} id={`section-${i + 1}`}>
              <h2 className="text-lg font-semibold">
                {i + 1}. {section.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {section.content}
              </p>
              {section.items.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {section.items.map((item, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <svg className="mt-0.5 h-4 w-4 shrink-0 text-primary" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
