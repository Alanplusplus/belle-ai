"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { trackEvent } from "@/lib/analytics";
import { hasUndertoneQuiz } from "@/lib/blogTools";
import { useExperiment } from "@/lib/experiments";
import { PhoneQr } from "@/components/PhoneQr";

/**
 * olive 主题簇文章（见 src/lib/oliveCluster.ts）里的"下一步"模块（Quick answer 之后，没有则在第一节之后）：
 * 1. 免费的底调测试（网页工具，不用上传照片，门槛最低）
 * 2. 转化更好的人群页（/color-analysis-for/…）和簇内核心文章
 * 底调测试是描边的低门槛入口；旁边多了一个「上传自拍」的主按钮（selfieLabel 非空时才显示）。
 * 以前这里只有测试和站内链接：olive 簇文章里有 7.8% 的会话点过这个模块，但其中站内链接会把人带去别的文章 / 人群页而不是 /try
 * （olive_hub_click 的 target 参数没在 GA 注册，拆不出各目标的比例）——读者此刻刚拿到答案，是离开前最好的转化时机，所以这里也放一个直达工具的主按钮。
 * 点击事件 olive_hub_click 带上来源文章和目标；自拍按钮记 blog_cta_click（cta_location: olive_hub），和其它博客入口放在同一个报表里对比。
 */
interface HubLink {
  /** messages.blog.oliveHub 下的文案 key */
  labelKey: "linkOlivePage" | "linkAsianPage" | "linkSigns" | "linkVsNeutral";
  /** 站内路径（交给 next-intl 的 Link 补语言前缀） */
  href: string;
  /** 链接指向的是本簇的某篇文章时填 slug：读者正在看这篇时不再链回自己 */
  postSlug?: string;
}

/** 顺序即优先级，最多展示 3 条 */
const HUB_LINKS: HubLink[] = [
  { labelKey: "linkOlivePage", href: "/color-analysis-for/olive-skin" },
  { labelKey: "linkAsianPage", href: "/color-analysis-for/asian-skin" },
  { labelKey: "linkSigns", href: "/blog/olive-undertone-guide", postSlug: "olive-undertone-guide" },
  { labelKey: "linkVsNeutral", href: "/blog/olive-vs-neutral-undertone", postSlug: "olive-vs-neutral-undertone" },
];

const MAX_LINKS = 3;
const UNDERTONE_TEST_HREF = "/tools/undertone-test";

/**
 * placement：模块插在文章里的位置，随点击事件上报，用来对比「Quick answer 之后」和「第一节之后」哪个点击更多
 * selfie：「上传自拍」主按钮（文案取该文章对应工具的 blog.cta.<tool>.button，由页面传入）；不传就只显示底调测试
 */
export function OliveHub({
  slug,
  placement,
  intro,
  selfie,
  phoneQr,
}: {
  slug: string;
  placement: "after_quick_answer" | "after_first_section" | "after_chart";
  intro?: { title: string; desc: string };
  selfie?: { label: string; href: string; tool: string };
  /** 桌面（鼠标设备）读者的「用手机试」二维码，见 PhoneQr */
  phoneQr?: { path: string; label: string };
}) {
  const t = useTranslations("blog.oliveHub");
  const links = HUB_LINKS.filter((link) => link.postSlug !== slug).slice(0, MAX_LINKS);
  // 实验 blog_quiz 的实验组：模块下面紧跟一个内嵌小测（BlogMiniQuiz），就不再放「去底调测试页」的按钮，免得同一个入口出现两次
  const inlineQuiz = useExperiment("blog_quiz") === "test" && hasUndertoneQuiz(slug);

  return (
    <aside aria-label={intro?.title ?? t("title")} className="not-prose card-tint my-10 p-5 sm:p-6">
      <div className="sm:flex sm:items-center sm:gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold leading-snug sm:text-lg">{intro?.title ?? t("title")}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{intro?.desc ?? t("desc")}</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            {selfie && (
              <Link
                href={selfie.href}
                onClick={() => trackEvent("blog_cta_click", { cta_location: placement === "after_chart" ? "after_chart" : "olive_hub", post: slug, tool: selfie.tool })}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 py-2.5 text-center text-sm font-semibold leading-tight text-white shadow-md shadow-primary/25 transition hover:bg-primary-dark"
              >
                {selfie.label} →
              </Link>
            )}
            {!inlineQuiz && (
              <Link
                href={UNDERTONE_TEST_HREF}
                onClick={() => trackEvent("olive_hub_click", { post: slug, target: "undertone_test", placement })}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-primary bg-white px-6 py-2.5 text-center text-sm font-semibold leading-tight text-primary transition hover:bg-primary/5 sm:whitespace-nowrap"
              >
                {t("cta")} →
              </Link>
            )}
          </div>
        </div>
        {selfie && phoneQr && (
          <PhoneQr
            path={phoneQr.path}
            label={phoneQr.label}
            post={slug}
            tool={selfie.tool}
            location="olive_hub"
            className="border-l border-primary/15 pl-4"
          />
        )}
      </div>

      <p className="mt-6 text-xs font-semibold tracking-wide text-muted-foreground">{t("moreTitle")}</p>
      <ul className="mt-2 space-y-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              onClick={() => trackEvent("olive_hub_click", { post: slug, target: link.href, placement })}
              className="font-medium text-primary hover:underline"
            >
              {t(link.labelKey)} →
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
