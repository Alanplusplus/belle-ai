"use client";

import { useEffect, useRef, useState } from "react";
import { FunnelLink } from "@/components/FunnelLink";
import { trackEvent } from "@/lib/analytics";
import { toolHref, type ToolType } from "@/lib/blogTools";

/**
 * 手机上的吸底按钮（季型色板页 / 名人页 / 对比页 / lookbook 季型页用）：只有一个结果型主按钮，和页面里其他入口同一句话。
 *
 * 什么时候出现：滚过首屏之后，并且屏幕里没有别的转化入口时（首屏按钮、中段卡片、底部收尾条都带 data-try-cta）。
 * 也就是说它只填「几屏之间没有入口」的空档，不会和页面里的 CTA 同屏重复；到页脚也收起，不遮挡链接。
 * 桌面端不显示（页眉本来就有 Try Now）。点 × 之后这次访问不再出现。
 *
 * 统计：点击记 funnel_cta_click，from_page = `<from>_sticky`（和页面内入口分开看）；
 * 第一次出现记 sticky_try_shown，用来算这个按钮的点击率。
 */
export function StickyTryCta({
  tool,
  from,
  button,
  close,
}: {
  tool: ToolType;
  /** 来源页面类型，例如 palette / celebrity / compare */
  from: string;
  button: string;
  close: string;
}) {
  const [scrolled, setScrolled] = useState(false);
  // 先当作「有入口在屏幕里」，等观察器给出第一次结果再决定，避免首屏闪一下
  const [ctaInView, setCtaInView] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const shownTracked = useRef(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 360);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const targets = Array.from(document.querySelectorAll("[data-try-cta], footer"));
    const inView = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) inView.add(entry.target);
        else inView.delete(entry.target);
      }
      setCtaInView(inView.size > 0);
    });
    for (const el of targets) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const visible = scrolled && !ctaInView && !dismissed;

  useEffect(() => {
    if (visible && !shownTracked.current) {
      shownTracked.current = true;
      trackEvent("sticky_try_shown", { from_page: from, tool });
    }
  }, [visible, from, tool]);

  if (!visible) return null;

  return (
    // bottom 跟着 cookie 同意横幅（ConsentBanner 写的 --consent-banner-h）上移：横幅开着时不盖住按钮
    <div
      className="animate-in slide-in-from-bottom-4 fixed inset-x-0 bottom-0 z-40 duration-300 lg:hidden"
      style={{ bottom: "var(--consent-banner-h, 0px)" }}
    >
      <div className="border-t border-primary/20 bg-background/95 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md">
        <div className="mx-auto flex max-w-xl items-center justify-center gap-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <FunnelLink
            href={toolHref(tool)}
            from={`${from}_sticky`}
            tool={tool}
            kind="try"
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-gradient-to-r from-primary to-primary-dark px-6 py-2 text-center text-sm font-semibold leading-tight text-white shadow-md shadow-primary/25 transition hover:shadow-lg"
          >
            {button} →
          </FunnelLink>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted"
            aria-label={close}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
