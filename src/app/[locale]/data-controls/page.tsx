import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CookieSettingsButton } from "@/components/ConsentBanner";
import { buildAlternates, ogLocale, OG_IMAGES, TWITTER_IMAGES } from "@/lib/seo";
import type { Metadata } from "next";

const SUPPORT_EMAIL = "support@aicoloranalysis.io";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const alternates = buildAlternates(locale, "/data-controls");
  const title = messages.dataControls.title;
  const description = messages.dataControls.metaDescription;
  // 页面自己的 openGraph 会整体替换 layout 的：不写 url 时 og:url 会落到首页，也没有分享图
  return {
    title,
    description,
    alternates,
    openGraph: { title, description, type: "website", locale: ogLocale(locale), url: alternates.canonical, images: OG_IMAGES },
    twitter: { card: "summary_large_image", title, description, images: TWITTER_IMAGES },
  };
}

export default async function DataControlsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DataControlsContent />;
}

function Check({ tone }: { tone: "yes" | "no" }) {
  return tone === "yes" ? (
    <svg className="mt-0.5 h-4 w-4 shrink-0 text-primary" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
    </svg>
  ) : (
    <svg className="mt-0.5 h-4 w-4 shrink-0 text-red-500" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  );
}

function List({ items, tone }: { items: string[]; tone: "yes" | "no" }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
          <Check tone={tone} />
          {item}
        </li>
      ))}
    </ul>
  );
}

function DataControlsContent() {
  const t = useTranslations("dataControls");

  return (
    <section className="py-16">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">{t("title")}</h1>
        <p className="mt-6 leading-relaxed text-muted-foreground">{t("intro")}</p>

        <div className="mt-10 space-y-10">
          <div>
            <h2 className="text-lg font-semibold">{t("keepTitle")}</h2>
            <List tone="yes" items={[t("keep1"), t("keep2"), t("keep3"), t("keep4")]} />
          </div>

          <div>
            <h2 className="text-lg font-semibold">{t("neverTitle")}</h2>
            <List tone="no" items={[t("never1"), t("never2"), t("never3"), t("never4")]} />
          </div>

          <div id="delete">
            <h2 className="text-lg font-semibold">{t("deleteTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("deleteIntro")}</p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              {[t("delete1"), t("delete2"), t("delete3"), t("delete4")].map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <Link
              href="/try?view=history"
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary/90"
            >
              {t("deleteCta")}
            </Link>
          </div>

          <div>
            <h2 className="text-lg font-semibold">{t("shareTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("shareBody")}</p>
          </div>

          <div>
            <h2 className="text-lg font-semibold">{t("requestTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("requestBody")}</p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-2"
            >
              {SUPPORT_EMAIL}
            </a>
          </div>

          <div>
            <h2 className="text-lg font-semibold">{t("cookiesTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("cookiesBody")}</p>
            <CookieSettingsButton className="mt-3 inline-flex min-h-11 items-center rounded-full border border-border px-6 text-sm font-semibold transition hover:bg-muted" />
          </div>
        </div>

        <p className="mt-12 text-sm">
          <Link href="/privacy" className="font-medium text-primary underline underline-offset-2">
            {t("policyLink")}
          </Link>
        </p>
      </div>
    </section>
  );
}
