"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureAttribution, clearAttribution } from "@/lib/attribution";
import { clearAnalyticsCookies, effectiveConsent, onConsentChange } from "@/lib/consent";
import { clearExperiments } from "@/lib/experiments";

/**
 * 按访客的同意状态加载 / 停用 Google Analytics（原来在 layout 里无条件加载）。
 * 没有授权时不会请求 googletagmanager.com，也不会定义 window.gtag，
 * 所以业务代码里的 `window.gtag?.(...)`（trackEvent、PageViewTracker）会自然变成空操作，调用方不用改。
 */

let loaded = false;

function loadGoogleAnalytics(gaId: string) {
  (window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`] = false;
  if (loaded) {
    window.gtag?.("consent", "update", { analytics_storage: "granted" });
    return;
  }
  loaded = true;

  const w = window as unknown as { dataLayer: unknown[]; gtag: (...args: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments);
  };
  // 只授权统计；广告相关的存储 / 数据共享一律拒绝（站点不投广告）
  w.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  w.gtag("js", new Date());
  w.gtag("config", gaId);

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
  document.head.appendChild(script);
}

function stopGoogleAnalytics(gaId: string) {
  // Google 官方的停用开关：置位后 gtag.js 不再发送任何数据
  (window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`] = true;
  if (loaded) window.gtag?.("consent", "update", { analytics_storage: "denied" });
  clearAnalyticsCookies();
  clearAttribution();
  clearExperiments();
}

/**
 * Microsoft Clarity（访客行为录屏 + 点击 / 滚动热图），用来看「落地页上用户到底卡在哪」，GA 事件看不到这一层。
 *
 * - 没配 NEXT_PUBLIC_CLARITY_ID 时什么都不做（默认关闭）。
 * - 和 GA 共用同一个统计授权：没授权不加载，撤回时立刻撤销。
 * - 只在没有用户照片的内容页录：文章、定价、工具说明页等。/try、/scan、/share、/lookbook、/handoff 等会显示用户自己的
 *   照片和结果的页面一律不录——站点对用户承诺「照片绝不用于统计」，录屏不能破这个承诺；
 *   从内容页站内跳进这些页面时，立刻暂停录制（回到内容页再恢复）。
 * - 开启前先把隐私政策和同意横幅里「只用 Google Analytics」的说法补上 Clarity（见 privacy / consent 文案）。
 */
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID;
const CLARITY_PATHS =
  /^(?:\/(?:[a-z]{2}))?(?:\/?$|\/(?:blog|pricing|color-analysis-for|color-palette|personal-color-analysis|color-analysis|guides|vs|compare)(?:\/|$)|\/tools\/(?:undertone-test|color-quiz|face-shape-quiz)(?:\/|$))/;

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

function clarityAllowed(pathname: string): boolean {
  return CLARITY_PATHS.test(pathname);
}

/** 授权统计、不授权广告（站点不投广告）。Clarity 的 consentv2 取值是小写的 granted / denied */
const CLARITY_GRANTED = { ad_Storage: "denied", analytics_Storage: "granted" };
const CLARITY_DENIED = { ad_Storage: "denied", analytics_Storage: "denied" };

function loadClarity(id: string) {
  const w = window as unknown as { clarity?: ClarityFn };
  if (w.clarity) {
    // 已经加载过（之前进过不录的页面、暂停了）：恢复录制
    w.clarity("consentv2", CLARITY_GRANTED);
    w.clarity("resume");
    return;
  }
  const stub: ClarityFn = function clarity(...args: unknown[]) {
    (stub.q = stub.q || []).push(args);
  };
  w.clarity = stub;
  // 脚本加载前的调用会排进队列，脚本起来后按顺序执行
  stub("consentv2", CLARITY_GRANTED);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${id}`;
  document.head.appendChild(script);
}

/** 暂停录制（进了不录的页面）；撤回授权时再额外撤销同意并清掉 Clarity 的 cookie */
function pauseClarity(revokeConsent: boolean) {
  const clarity = (window as unknown as { clarity?: ClarityFn }).clarity;
  if (!clarity) return;
  if (revokeConsent) {
    clarity("consentv2", CLARITY_DENIED);
    clarity("consent", false);
  }
  clarity("pause");
}

/**
 * 本机开发 / 预览（localhost、127.0.0.1）不加载 GA 和 Clarity：开发时点出来的测试事件不该混进线上的 GA4 数据。
 * 没加载时 window.gtag 不存在，trackEvent 等调用自然是空操作，页面功能不受影响。
 * 确实要在本机联调统计时，把 NEXT_PUBLIC_ALLOW_LOCAL_ANALYTICS 设为 1。
 */
function isLocalHost(): boolean {
  if (process.env.NEXT_PUBLIC_ALLOW_LOCAL_ANALYTICS === "1") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");
}

export function Analytics({ gaId }: { gaId: string }) {
  const pathname = usePathname();

  useEffect(() => {
    const apply = () => {
      if (effectiveConsent() === "granted") {
        if (!isLocalHost()) loadGoogleAnalytics(gaId);
        // 访客在落地页上点了「接受」：这时 URL 里的 UTM 和 document.referrer 还在，补记首次来源
        captureAttribution();
      } else {
        stopGoogleAnalytics(gaId);
        pauseClarity(true);
      }
    };
    apply();
    return onConsentChange(apply);
  }, [gaId]);

  // Clarity：授权 + 当前页是内容页才录；换页（站内跳转）时重新判断
  useEffect(() => {
    if (!CLARITY_ID) return;
    const apply = () => {
      if (effectiveConsent() === "granted" && clarityAllowed(pathname) && !isLocalHost()) loadClarity(CLARITY_ID);
      else pauseClarity(false);
    };
    apply();
    return onConsentChange(apply);
  }, [pathname]);

  return null;
}
