import { Fragment, isValidElement, type ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  getPostBySlug,
  getAllSlugs,
  getRelatedPosts,
  slugifyTag,
  getAvailableLocales,
  type BlogPost,
} from "@/lib/blog";
import {
  blogAnswerSlot,
  blogCtaVariant,
  detectToolType,
  exampleReportImage,
  getComplementaryTools,
  hasUndertoneQuiz,
  sampleHref,
  toolHref,
  faqNotInBody,
} from "@/lib/blogTools";
import { Link, getPathname } from "@/i18n/navigation";
import { SITE_URL } from "@/lib/constants";
import {
  canonicalUrl,
  buildAlternatesForLocales,
  buildBreadcrumbJsonLd,
  ogLocale,
  OG_IMAGES,
  TWITTER_IMAGES,
} from "@/lib/seo";
import { routing } from "@/i18n/routing";
import { useLocale, useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import ReactMarkdown from "react-markdown";
import Image from "@/components/SiteImage";
import remarkGfm from "remark-gfm";
import { AnswerCta, BottomCta, RelatedPostLink, RelatedToolCard, StickyBottomCta, TopCta } from "@/components/BlogCtaBanner";
import { AuthorAvatar } from "@/components/AuthorAvatar";
import { AUTHOR, AUTHOR_PATH, authorArticleJsonLd } from "@/lib/author";
import { VideoSection } from "@/components/VideoEmbed";
import { OliveHub } from "@/components/OliveHub";
import { BlogMiniQuiz } from "@/components/BlogMiniQuiz";
import { ExtraMessages } from "@/components/ExtraMessages";
import { UNDERTONE_QUIZ_COLOR_KEYS, UNDERTONE_QUIZ_RESULT_KEYS } from "@/lib/undertone-data";
import { isOliveClusterPost } from "@/lib/oliveCluster";
import { getVideoForBlog } from "@/lib/videos";

export async function generateStaticParams() {
  const params: { locale: string; slug: string }[] = [];
  for (const locale of routing.locales) {
    const slugs = getAllSlugs(locale);
    for (const slug of slugs) {
      params.push({ locale, slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = getPostBySlug(locale, slug);
  if (!post) return {};

  const alternates = buildAlternatesForLocales(
    locale,
    `/blog/${slug}`,
    getAvailableLocales(slug, routing.locales),
  );
  const imageUrl = post.image
    ? post.image.startsWith("http") ? post.image : `${SITE_URL}${post.image}`
    : null;

  return {
    title: post.seoTitle || post.title,
    description: post.description,
    alternates,
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      locale: ogLocale(locale),
      url: alternates.canonical,
      publishedTime: `${post.date}T00:00:00+00:00`,
      modifiedTime: `${post.updated}T00:00:00+00:00`,
      // 没有头图的文章回退到全站默认分享图，避免分享时没有预览
      images: imageUrl ? [{ url: imageUrl }] : OG_IMAGES,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: imageUrl ? [imageUrl] : TWITTER_IMAGES,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = getPostBySlug(locale, slug);
  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: `${post.date}T00:00:00+00:00`,
    dateModified: `${post.updated}T00:00:00+00:00`,
    // 署名的是真人作者（Person），发布方才是 Belle AI（Organization）。
    // 作者的完整信息在作者页的 ProfilePage 里，这里通过 @id 引用
    author: authorArticleJsonLd(locale),
    publisher: {
      "@type": "Organization",
      name: "Belle AI",
      url: SITE_URL,
      // Article 富结果要求 publisher 带 logo
      logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png`, width: 512, height: 512 },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl(locale, `/blog/${slug}`),
    },
    inLanguage: locale,
    ...(post.image ? { image: post.image.startsWith("http") ? post.image : `${SITE_URL}${post.image}` } : {}),
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(locale, [
    { name: "Blog", path: "/blog" },
    { name: post.title, path: `/blog/${slug}` },
  ]);

  // 底调 / 肤色类文章（占谷歌博客点击的约 75%）带一个内嵌小测的位置，是否显示由实验 blog_quiz 决定
  let quizMessages: Record<string, unknown> | null = null;
  if (hasUndertoneQuiz(slug)) {
    const messages = (await import(`@/messages/${locale}.json`)).default;
    quizMessages = {
      miniQuiz: messages.miniQuiz,
      colorQuiz: pickKeys(messages.colorQuiz, UNDERTONE_QUIZ_COLOR_KEYS),
      undertoneTest: pickKeys(messages.undertoneTest, UNDERTONE_QUIZ_RESULT_KEYS),
    };
  }

  const faqJsonLd =
    post.faq.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: post.faq.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: {
              "@type": "Answer",
              // FAQ 中少量站内链接在正文可点击，结构化数据保留同样的可见文字。
              text: item.a.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
            },
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
        />
      )}
      {quizMessages ? (
        // 内嵌小测（实验 blog_quiz）要用的文案：只注入这几十条，不把整个 colorQuiz / undertoneTest 塞进每篇文章
        <ExtraMessages messages={quizMessages}>
          <BlogPostContent post={post} slug={slug} related={getRelatedPosts(locale, slug, 4)} miniQuiz />
        </ExtraMessages>
      ) : (
        <BlogPostContent post={post} slug={slug} related={getRelatedPosts(locale, slug, 4)} />
      )}
    </>
  );
}

/** 从命名空间里只取需要的 key */
function pickKeys(source: Record<string, unknown> | undefined, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of keys) if (source && key in source) out[key] = source[key];
  return out;
}

function BlogPostContent({
  post,
  slug,
  related,
  miniQuiz = false,
}: {
  post: BlogPost;
  slug: string;
  related: BlogPost[];
  /** 底调 / 肤色类文章：在「答案刚给完」的入口后面留一个内嵌小测的位置（是否显示由实验 blog_quiz 决定，见 BlogMiniQuiz） */
  miniQuiz?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("blog");
  const at = useTranslations("author");
  const tt = useTranslations("tryPage");
  const extraFaq = faqNotInBody(post.content, post.faq);
  const faqTitle = useTranslations("accuracy")("faqTitle");

  // CTA 按文章主题直达对应工具（/try?type=...），而不是一律落到默认工具
  const toolType = detectToolType(slug);
  // 个别文章（色卡 / 各民族橄榄肤色）读者的问题和通用文案对不上：换成肤色相关的一句，示例报告也换成对得上的示例人物
  const ctaVariant = blogCtaVariant(slug);
  const target = {
    href: toolHref(toolType),
    sampleHref: sampleHref(toolType, null, ctaVariant?.persona),
    postSlug: slug,
    toolType,
  };
  // 顶部 / 中部 / 底部 / 吸底条共用同一套文案：一句话讲清「点进去能得到什么」+ 带结果的按钮（按工具各写一套）。
  // 读者不熟悉这个网站，所以不放「类型标签」和副标题。
  // 标题只写结果、不写「上传自拍」：读者是来读文章的，标题里的上传动作会把一部分人拦在点击之前
  // （点了 CTA 的人到 /try 后有 78% 会选照片，流失主要发生在「没点」这一步）；上传这个动作交给 /try 页自己说明。
  // 所以博客用 blog.ctaTitle.<类型>，而不是 blog.cta.<类型>.title——后者还被 /try 的副标题和功能页的 FeatureCta 共用，那里写「上传」是准确的。
  const ctaKey = ctaVariant ? ctaVariant.copy : toolType;
  const cta = slug === "olive-skin-lip-color-guide"
    ? { title: t("lipMatch.title"), button: t("lipMatch.button") }
    : { title: t(`ctaTitle.${ctaKey}`), button: t(`cta.${ctaKey}.button`) };
  // 桌面读者的「用手机试」二维码（只在鼠标设备上显示，见 PhoneQr）：扫码是手机上的新会话，带 utm_source=blog_qr 才能在 GA4 里拆出来
  const phoneQr = {
    path: getPathname({
      locale,
      href: { pathname: "/try", query: { type: toolType, utm_source: "blog_qr", utm_medium: "qr", utm_campaign: slug } },
    }),
    label: t("phoneQr"),
  };
  const complementaryTools = getComplementaryTools(toolType);
  const headings = extractH2Headings(post.content);
  const video = getVideoForBlog(slug);
  // 所有文章都在「答案刚给完」的位置放一个入口：olive 主题簇放「底调测试 + 相关页面」模块（OliveHub），其余放 AnswerCta。
  // 这类读者多半是带着一个具体问题来的（"亚洲人算不算橄榄肤色"），拿到答案就走：GA4 里 olive-skin-by-ethnicity
  // 只有 14% 的人滚动过页面。所以文章有「Quick answer」时，入口直接放在它后面（答案刚给完、还没离开的时候）；
  // 没有 Quick answer 的文章放在第一节之后。
  // 以前非 olive 的长文是在第三节前放一张整页「成品示例」卡：全站只有约 1% 的会话点过，位置太靠后，现在统一提前。
  // 二级标题少于 4 个的短文不插，免得入口比正文还显眼（olive 簇照旧一定插）。
  const oliveHub = isOliveClusterPost(slug);
  const hasAnswerSlot = oliveHub || headings.length >= 4;
  // 读者是来看表的文章（色卡 / 色值）：卡片放在表之后，别挡在表之前（见 blogTools.BLOG_ANSWER_SLOTS）
  const answerSlot = hasAnswerSlot ? blogAnswerSlot(slug) : null;
  const quickAnswerSplit = hasAnswerSlot && !answerSlot ? splitAfterQuickAnswer(post.content) : null;
  const [bodyBefore, bodyAfter] = !hasAnswerSlot
    ? [post.content, ""]
    : answerSlot
      ? splitBeforeNthH2(post.content, answerSlot.beforeH2)
      : (quickAnswerSplit ?? splitBeforeNthH2(post.content, 2));
  // 前半段已经渲染过的二级标题数：Quick answer / 第一节之后的切法前半段只含第一个 H2；按序号切（第 n 个标题之前）则是 n - 1 个
  const bodyAfterStartH2 = answerSlot ? answerSlot.beforeH2 - 1 : 1;
  // 底调 / 肤色类文章多给一条不用照片的低门槛入口（免费底调测试）
  const answerQuizLabel = hasUndertoneQuiz(slug) ? t("answerCta.quiz") : undefined;
  // 色卡文章使用正文的色值和译名做首屏预览，避免另维护一套与表格不一致的样本。
  const shades = slug === "olive-skin-tone-chart" || slug === "asian-skin-tone-chart"
    ? [...post.content.matchAll(/^\|[^|\n]+\|([^|\n]+)\|\s*(#[0-9a-f]{6})\s*\|/gim)]
    : [];

  return (
    <article className="py-10 pb-28 sm:py-16 sm:pb-16">
      <div className="mx-auto max-w-3xl px-4">
        <Link
          href="/blog"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          &larr; {t("backToBlog")}
        </Link>

        <header className="mt-6">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <time dateTime={post.date}>{post.date}</time>
            {post.updated !== post.date && (
              <>
                <span>·</span>
                <span>
                  {t("updatedOn")} <time dateTime={post.updated}>{post.updated}</time>
                </span>
              </>
            )}
            <span>·</span>
            <span>{post.readingTime} {t("minRead")}</span>
          </div>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{post.title}</h1>
          {/* 署名：链接到作者页，作者页再链回文章，形成「作者 ↔ 文章」的互相印证 */}
          <div className="mt-4 flex items-center gap-3">
            <AuthorAvatar size={40} alt={at("avatarAlt")} />
            <div className="text-sm leading-tight">
              <p>
                <span className="text-muted-foreground">{at("by")} </span>
                <Link href={AUTHOR_PATH} rel="author" className="font-semibold hover:text-primary hover:underline">
                  {AUTHOR.name}
                </Link>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{at("role")}</p>
            </div>
          </div>
          {shades.length > 0 && headings[2] && (
            <a href={`#${headingId(2)}`} className="mt-5 block rounded-xl border border-border p-3 hover:border-primary">
              <span className="flex overflow-hidden rounded-lg" aria-hidden="true">
                {shades.map(([, name, hex]) => (
                  <span key={hex} title={`${name.trim()} ${hex}`} className="h-12 flex-1" style={{ backgroundColor: hex }} />
                ))}
              </span>
              <span className="mt-2 block text-sm font-medium text-primary">{headings[2]} ↓</span>
            </a>
          )}
          {/* 顶部 CTA：直接搜索 / 社媒进来的读者首屏就能看到入口 */}
          <TopCta
            title={cta.title}
            button={cta.button}
            // 首屏 CTA 的小字多说一句「照片可随时删除」：点了 CTA 的人到 /try 后有 78% 会选照片，流失主要在「没点」这一步，
            // 上传自拍的隐私顾虑是其中一块（删除确实做得到：见隐私政策第 4–5 节和 /data-controls）
            note={t("ctaNote")}
            sampleLabel={tt("trySample")}
            image={exampleReportImage(toolType, ctaVariant)}
            target={target}
            phoneQr={phoneQr}
          />
          {post.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/blog/tag/${slugifyTag(tag)}`}
                  className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}
        </header>

        {post.image && (
          <div className="mt-8 overflow-hidden rounded-2xl">
            <Image
              src={post.image}
              alt={post.title}
              width={768}
              height={432}
              className="w-full"
              priority
              sizes="(max-width: 768px) 100vw, 768px"
            />
          </div>
        )}

        {/* 长文目录：5 个以上二级标题才出现；用原生 <details>，手机上默认收起，不占首屏 */}
        {headings.length >= 5 && (
          <details className="group mt-8 rounded-2xl border border-gold/40 bg-white/70 px-5 py-3 open:pb-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
              <span>
                {t("toc")} <span className="font-normal text-muted-foreground">· {headings.length}</span>
              </span>
              <svg
                className="h-4 w-4 shrink-0 text-gold-deep transition-transform group-open:rotate-180"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </summary>
            <ol className="mt-3 space-y-2 border-t border-gold/30 pt-3 text-sm">
              {headings.map((text, i) => (
                <li key={i} className="flex gap-2">
                  <span className="w-5 shrink-0 text-right tabular-nums text-gold-deep">{i + 1}.</span>
                  <a href={`#${headingId(i)}`} className="text-foreground/85 hover:text-primary hover:underline">
                    {text}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        )}

        {/* 有配套 YouTube 视频的文章：正文之前给一个视频版入口（点击才加载播放器，不影响首屏） */}
        {video && <VideoSection video={video} page={`blog:${slug}`} className="mt-8" />}

        <div className="prose prose-neutral mt-10 max-w-none break-words prose-headings:font-bold prose-a:text-primary prose-img:h-auto prose-img:max-w-full">
          <MarkdownContent content={bodyBefore} toolType={toolType} locale={locale} />
          {oliveHub && (
            <OliveHub
              slug={slug}
              placement={answerSlot ? "after_chart" : quickAnswerSplit ? "after_quick_answer" : "after_first_section"}
              intro={answerSlot ? { title: t(`answerCta.${answerSlot.copy}.title`), desc: t(`answerCta.${answerSlot.copy}.desc`) } : undefined}
              selfie={{ label: cta.button, href: target.href, tool: toolType }}
              phoneQr={phoneQr}
            />
          )}
          {!oliveHub && bodyAfter && (
            <AnswerCta
              title={answerSlot ? t(`answerCta.${answerSlot.copy}.title`) : t("answerCta.title")}
              desc={answerSlot ? t(`answerCta.${answerSlot.copy}.desc`) : t("answerCta.desc")}
              button={cta.button}
              sampleLabel={tt("trySample")}
              quizLabel={answerQuizLabel}
              target={target}
              phoneQr={phoneQr}
              placement={answerSlot ? "after_chart" : "after_answer"}
            />
          )}
          {miniQuiz && hasAnswerSlot && (
            <BlogMiniQuiz slug={slug} tool={toolType} href={target.href} buttonLabel={cta.button} />
          )}
          {bodyAfter && (
            // 前半部分已经渲染过的二级标题数（bodyAfterStartH2），后半部分的标题序号接着往下排，目录锚点才对得上
            <MarkdownContent content={bodyAfter} toolType={toolType} locale={locale} startH2Index={bodyAfterStartH2} />
          )}
        </div>

        {extraFaq.length > 0 && (
          <section id="faq" className="mt-12 scroll-mt-24" aria-labelledby="faq-title">
            <h2 id="faq-title" className="text-xl font-semibold">
              {extraFaq.length < post.faq.length ? t("moreQuestions") : faqTitle}
            </h2>
            <div className="mt-3 divide-y divide-border border-y border-border">
              {extraFaq.map(({ q, a }) => (
                <details key={q} className="py-4">
                  <summary className="cursor-pointer font-medium">{q}</summary>
                  <div className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    <ReactMarkdown components={{
                      a: ({ href, children }) => (
                        <a href={localizeHref(href, locale, toolType)} className="text-primary underline underline-offset-4">{children}</a>
                      ),
                    }}>{a}</ReactMarkdown>
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Bottom CTA card */}
        <BottomCta
          title={cta.title}
          button={cta.button}
          note={t("sidebarCtaFree")}
          sampleLabel={tt("trySample")}
          target={target}
        />

        {/* 相关文章：同主题簇 / 标签相近的文章互相链接，给长尾文章补内链 */}
        {related.length > 0 && (
          <section className="mt-14">
            <h2 className="text-lg font-bold">{t("relatedPosts")}</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {related.map((item, index) => (
                <Fragment key={item.slug}>
                  <li>
                    <RelatedPostLink
                      href={`/blog/${item.slug}`}
                      from={slug}
                      to={item.slug}
                      className="block h-full rounded-xl border border-border bg-card p-4 transition hover:border-primary/40 hover:shadow-sm"
                    >
                      <p className="text-sm font-semibold leading-snug">{item.title}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>
                    </RelatedPostLink>
                  </li>
                  {/* 在读者浏览相关文章的地方夹一张整行的工具卡（第二篇之后）；相关文章不足两篇时放在列表末尾 */}
                  {(index === 1 || (index === related.length - 1 && related.length < 2)) && (
                    <li className="sm:col-span-2">
                      <RelatedToolCard
                        title={cta.title}
                        button={cta.button}
                        image={exampleReportImage(toolType, ctaVariant)}
                        target={target}
                      />
                    </li>
                  )}
                </Fragment>
              ))}
            </ul>
          </section>
        )}

        {/* 相关工具：读完文章后的下一步，直达互补的分析类型 */}
        <section className="mt-10">
          <h2 className="text-lg font-bold">{t("relatedTools")}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {complementaryTools.map((type) => (
              <Link
                key={type}
                href={toolHref(type)}
                className="rounded-full border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
              >
                {tt(`type_${type}`)} →
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* 底部吸附条：顶部 CTA 滚出视口后接力 */}
      <StickyBottomCta target={target} button={cta.button} />
    </article>
  );
}

/**
 * 文章正文里的站内链接统一处理：
 * 1. 没写语种前缀的站内链接（如德语文章里的 `/try`、`/tools/color-quiz`）补上当前语种，
 *    否则读者会被带到英文页面，内链权重也流向了错误语种的 URL（默认语种 en 本来就不带前缀）。
 * 2. `/try`（含 /de/try 这类带语言前缀的）改成直达本文对应的工具 `/try?type=...`。
 * 静态资源、外链和锚点保持原样。
 */
function localizeHref(href: string | undefined, locale: string, toolType: string): string | undefined {
  if (!href || !href.startsWith("/") || href.startsWith("//")) return href;

  const hasLocalePrefix = routing.locales.some(
    (l) =>
      href === `/${l}` ||
      href.startsWith(`/${l}/`) ||
      href.startsWith(`/${l}?`) ||
      href.startsWith(`/${l}#`),
  );
  const isAsset = /^\/(images|_next|feed|api)\b/.test(href) || /\.[a-z0-9]+$/i.test(href);

  let path = href;
  if (!hasLocalePrefix && !isAsset && locale !== routing.defaultLocale) {
    // 根路径 "/" 在非默认语种下是 /de，而不是 /de/
    path = href === "/" ? `/${locale}` : `/${locale}${href}`;
  }

  const match = path.match(/^((?:\/[a-z]{2})?)\/try\/?$/);
  return match ? `${match[1]}/try?type=${toolType}` : path;
}

/** 目录和正文标题按「第几个二级标题」对号入座，比按标题文字生成锚点稳（各语种、带符号的标题都不会对不上） */
function headingId(index: number): string {
  return `section-${index + 1}`;
}

/** 取正文里的二级标题文字（跳过代码块），去掉行内的 markdown 标记 */
function extractH2Headings(content: string): string[] {
  const result: string[] = [];
  let inFence = false;
  for (const line of content.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (!match) continue;
    result.push(
      match[1]
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[*_`~]/g, "")
        .trim(),
    );
  }
  return result;
}

/**
 * 在第 nth 个二级标题之前把正文切成两段，供中间插入模块（nth=2 即「第一节」之后，nth=3 即前两节之后）。
 * 二级标题不够 nth 个时不切，后半段为空字符串。
 * 前半段末尾如果是分隔线 `---`，一并去掉：模块本身就是分隔，不要出现「横线 + 卡片」叠在一起。
 */
function splitBeforeNthH2(content: string, nth: number): [string, string] {
  const lines = content.split("\n");
  let inFence = false;
  let h2Seen = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence || !/^##\s+\S/.test(line)) continue;
    h2Seen += 1;
    if (h2Seen === nth) {
      const before = lines.slice(0, i).join("\n").replace(/\n\s*---\s*$/, "\n");
      return [before, lines.slice(i).join("\n")];
    }
  }
  return [content, ""];
}

/** 「Quick answer」段落的加粗标签：`**Quick answer:**`、`**Réponse rapide :**`、`**结论：**` 等各语种写法 */
const QUICK_ANSWER_LABEL = /^\*\*[^*\n]{2,30}[:：]\s*\*\*/;

/**
 * 文章第一个二级标题下的第一段如果是 Quick answer，就在这一段之后把正文切成两段；不是则返回 null。
 * 前半段只包含第一个二级标题（startH2Index 应传 1）。
 */
function splitAfterQuickAnswer(content: string): [string, string] | null {
  const lines = content.split("\n");
  let inFence = false;
  let h2Line = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && /^##\s+\S/.test(lines[i])) {
      h2Line = i;
      break;
    }
  }
  if (h2Line < 0) return null;

  let start = h2Line + 1;
  while (start < lines.length && lines[start].trim() === "") start++;
  if (start >= lines.length || !QUICK_ANSWER_LABEL.test(lines[start])) return null;

  let end = start;
  while (end < lines.length && lines[end].trim() !== "") end++;
  return [lines.slice(0, end).join("\n"), lines.slice(end).join("\n")];
}

/** 表格单元格的纯文字（只有字符串，或只包着一个行内元素如 `code`）；有别的内容就返回 null */
function cellText(node: ReactNode): string | null {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) {
    return node.length === 1 ? cellText(node[0]) : null;
  }
  if (isValidElement<{ children?: ReactNode }>(node)) return cellText(node.props.children);
  return null;
}

/** 单元格正好是一个 #RRGGBB 色值就返回它（用来画色块），否则 null */
function swatchHex(children: ReactNode): string | null {
  const text = cellText(children)?.trim();
  return text && /^#[0-9a-fA-F]{6}$/.test(text) ? text : null;
}

function MarkdownContent({
  content,
  toolType,
  locale,
  startH2Index = 0,
}: {
  content: string;
  toolType: string;
  locale: string;
  /** 这段内容之前已经渲染过几个二级标题（正文被切成两段时用，保证标题 id 与目录一致） */
  startH2Index?: number;
}) {
  let h2Count = startH2Index;
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h2: ({ children }) => <h2 id={headingId(h2Count++)} className="scroll-mt-24">{children}</h2>,
        img: ({ src, alt }) => (
          // 色板卡片是 3:4 竖图，铺满正文宽度会比整段文字还高，限制宽度并居中
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt || ""}
            className={`h-auto max-w-full rounded-lg ${typeof src === "string" && src.startsWith("/palette-cards/") ? "mx-auto w-80" : ""}`}
            loading="lazy"
            decoding="async"
          />
        ),
        // 宽表格在手机上横向滚动，不撑破页面宽度
        table: ({ children }) => (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table>{children}</table>
          </div>
        ),
        // 单元格里只有一个 #RRGGBB 色值时，前面补一个色块：色卡 / 色值表（asian-skin-tone-chart、olive-skin-tone-chart、口红色等）
        // 以前只有一列十六进制文字，读者要的「图」其实就是这一格颜色。色值文字仍保留，可选中复制；所有语种的文章自动生效，不用改正文
        td: ({ children }) => {
          const hex = swatchHex(children);
          if (!hex) return <td>{children}</td>;
          return (
            <td>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="inline-block h-6 w-6 shrink-0 rounded-md border border-black/10"
                  style={{ backgroundColor: hex }}
                />
                <span>{children}</span>
              </span>
            </td>
          );
        },
        a: ({ href, children }) => (
          <a href={localizeHref(href, locale, toolType)} className="text-primary hover:underline">
            {children}
          </a>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
