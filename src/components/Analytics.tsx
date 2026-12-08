"use client";

import { useEffect } from "react";
import { captureAttribution, clearAttribution } from "@/lib/attribution";
import { clearAnalyticsCookies, effectiveConsent, onConsentChange } from "@/lib/consent";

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
}

export function Analytics({ gaId }: { gaId: string }) {
  useEffect(() => {
    const apply = () => {
      if (effectiveConsent() === "granted") {
        loadGoogleAnalytics(gaId);
        // 访客在落地页上点了「接受」：这时 URL 里的 UTM 和 document.referrer 还在，补记首次来源
        captureAttribution();
      } else {
        stopGoogleAnalytics(gaId);
      }
    };
    apply();
    return onConsentChange(apply);
  }, [gaId]);

  return null;
}
