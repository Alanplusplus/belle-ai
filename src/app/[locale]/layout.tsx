import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import localFont from "next/font/local";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AuthProvider } from "@/components/AuthProvider";
import { GoogleOneTap } from "@/components/GoogleOneTap";
import { PageViewTracker } from "@/components/PageViewTracker";
import { PurchaseRestoredToast } from "@/components/PurchaseRestoredToast";
import { buildAlternates, ogLocale } from "@/lib/seo";
import { authorFounderJsonLd } from "@/lib/author";
import { SITE_URL, GA_MEASUREMENT_ID } from "@/lib/constants";
import Script from "next/script";
import type { Metadata, Viewport } from "next";

// 字体自托管（latin 子集的可变字体，来自 Google Fonts）：
// next/font/google 在 dev / build 时要联网拉取，网络不通或 Turbopack 解析出错时整站打不开
const inter = localFont({
  src: "../fonts/Inter-latin-variable.woff2",
  variable: "--font-sans",
  weight: "100 900",
  display: "swap",
});

const playfair = localFont({
  src: "../fonts/PlayfairDisplay-latin-variable.woff2",
  variable: "--font-serif",
  weight: "400 900",
  display: "swap",
});

// 手机浏览器地址栏/状态栏颜色与页面底色一致（manifest.json 里的 theme_color 保持同一个值）
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF9F5",
};

// 客户端组件（"use client"）实际用到的文案命名空间。
// 只把这些传给 NextIntlClientProvider：服务端组件的文案走 getRequestConfig，不依赖这里。
// 若传整份语言包（约 260KB），它会被复制进每个页面的 .html / .rsc / 预取分段，
// 2300+ 个静态页面的构建产物膨胀到近 3GB，Vercel 部署时间主要耗在处理和上传这些产物上。
// 新增或修改客户端组件时，如果 useTranslations("xxx") 用了新的命名空间，必须同步加到这里，
// 否则该组件在客户端会取不到文案。
//
// 这里只放「全站每个页面都会渲染的客户端组件」要用的命名空间。只有个别页面才用的大命名空间不要放这里，
// 由那个页面用 ExtraMessages 注入（它会覆盖这里同名的命名空间）：
// - colorQuiz / faceQuiz / undertoneTest：只在 /tools/* 三个测验页（以及自带 provider 的 /embed）
// - tryPage 的完整版（268 个 key，约 17KB）：只在 /try、/scan、/handoff
// 这几份在 3570 个静态页面里每页重复 4 份（html / .rsc / layout 分段 / _full 分段），合计曾占构建产物的 40%。
const CLIENT_NAMESPACES = [
  "nav",
  "footer",
  "inApp",
  "signIn",
  "blog",
  "features",
  "pricing",
  "quiz",
  // QuizCta 在站内也会渲染（只是不取 embed 的文案），命名空间很小，放进来免得客户端报缺失
  "embed",
] as const;

// tryPage 里全站组件用到的 key：Header（taskGetCredits）、BlogCtaBanner（close）。
// 完整的 tryPage 只在 /try、/scan、/handoff 通过 ExtraMessages 注入；
// 如果别的全站客户端组件开始用 useTranslations("tryPage")，要把它用到的 key 加到这里。
const GLOBAL_TRY_PAGE_KEYS = ["taskGetCredits", "close"] as const;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  // proxy 的 matcher 排除了带点号的路径（/llms.txt、/foo.txt 等），这类请求会被当成 [locale]；
  // 不先校验的话下面的动态 import 会抛错，返回 500 而不是 404。
  if (!hasLocale(routing.locales, locale)) notFound();
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const meta = messages.meta;

  return {
    title: {
      default: `${meta.homeTitle} | ${meta.siteName}`,
      template: "%s",
    },
    description: meta.homeDescription,
    metadataBase: new URL(SITE_URL),
    icons: {
      // 花瓣图标；?v=2 用来让浏览器丢掉旧的缓存图标
      icon: [
        { url: "/icon.svg?v=2", type: "image/svg+xml", sizes: "any" },
        { url: "/favicon-32.png?v=2", sizes: "32x32", type: "image/png" },
        { url: "/favicon-16.png?v=2", sizes: "16x16", type: "image/png" },
      ],
      apple: "/apple-touch-icon.png?v=2",
    },
    // 含标准的 RSS 自动发现（types）；非英语页面指向该语种自己的博客 feed
    alternates: buildAlternates(locale, ""),
    other: {
      "pinterest-rss": locale === "en" ? `${SITE_URL}/pinterest-feed.xml` : `${SITE_URL}/pinterest-feed/${locale}.xml`,
    },
    manifest: "/manifest.json",
    openGraph: {
      title: meta.homeTitle,
      description: meta.homeDescription,
      siteName: meta.siteName,
      locale: ogLocale(locale),
      type: "website",
      url: buildAlternates(locale, "").canonical,
      images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.homeTitle,
      description: meta.homeDescription,
      images: [`${SITE_URL}/opengraph-image`],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const messages = await getMessages();
  const meta = (messages as Record<string, Record<string, string>>).meta;
  const tryPageMessages = (messages as Record<string, Record<string, unknown> | undefined>).tryPage;
  const clientMessages = {
    ...Object.fromEntries(CLIENT_NAMESPACES.filter((ns) => ns in messages).map((ns) => [ns, messages[ns]])),
    ...(tryPageMessages
      ? {
          tryPage: Object.fromEntries(
            GLOBAL_TRY_PAGE_KEYS.filter((key) => key in tryPageMessages).map((key) => [key, tryPageMessages[key]])
          ),
        }
      : {}),
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Belle AI",
    url: SITE_URL,
    description: meta?.homeDescription ?? "Free AI-powered personal color analysis.",
  };

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Belle AI",
    url: SITE_URL,
    logo: `${SITE_URL}/logo-full.webp`,
    sameAs: [
      "https://www.instagram.com/belleaicoloranalysis",
      "https://x.com/BelleAIcolor",
      "https://www.youtube.com/@coloranalysisbelleai",
      "https://www.pinterest.com/coloranalysisbelleai",
      "https://medium.com/@belleai",
      "https://theresanaiforthat.com/ai/belle-ai/",
    ],
    description: meta?.homeDescription ?? "AI-powered personal color analysis app.",
    founder: authorFounderJsonLd(),
  };

  return (
    <html
      lang={locale}
      dir="ltr"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
      style={{ colorScheme: "light" }}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
      </head>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}');
        `}
      </Script>
      <body className="min-h-full flex flex-col font-sans">
        <AuthProvider>
          <GoogleOneTap />
          <PageViewTracker />
          <NextIntlClientProvider messages={clientMessages}>
            <PurchaseRestoredToast />
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </NextIntlClientProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
