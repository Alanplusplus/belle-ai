"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { onConsentOpen, openConsentSettings, setConsent, shouldAskConsent, type ConsentValue } from "@/lib/consent";

/**
 * 统计授权的询问条：欧盟 / EEA / 英国 / 瑞士的访客第一次来时出现；其它地区只有点页脚「Cookie 设置」才会出现。
 * 「接受」和「拒绝」用同样大小、同样样式的按钮（监管机构要求拒绝和接受一样容易），选择会记住，不会反复弹。
 */
export function ConsentBanner() {
  const t = useTranslations("consent");
  const titleId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // 只能在客户端读 localStorage / 时区：静态页面首屏渲染时一律不显示（避免水合不一致），挂载后再决定要不要弹
    const timer = window.setTimeout(() => {
      if (shouldAskConsent()) setOpen(true);
    }, 0);
    const unsubscribe = onConsentOpen(() => setOpen(true));
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  if (!open) return null;

  const choose = (value: ConsentValue) => {
    setConsent(value);
    setOpen(false);
  };

  const buttonClass =
    "min-h-11 flex-1 rounded-full border border-foreground/25 bg-card px-4 text-sm font-semibold text-foreground transition hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[180] mx-auto max-w-md rounded-2xl border border-border bg-card p-4 shadow-2xl sm:left-4 sm:right-auto sm:mx-0"
    >
      <h2 id={titleId} className="text-sm font-bold">{t("title")}</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        {t("body")}{" "}
        <Link href="/privacy" className="font-medium text-foreground underline underline-offset-2 hover:text-primary">
          {t("learnMore")}
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" className={buttonClass} onClick={() => choose("denied")}>
          {t("reject")}
        </button>
        <button type="button" className={buttonClass} onClick={() => choose("granted")}>
          {t("accept")}
        </button>
      </div>
    </div>
  );
}

/** 页脚的「Cookie 设置」：重新打开上面的询问条 */
export function CookieSettingsButton({ className }: { className?: string }) {
  const t = useTranslations("consent");
  return (
    <button type="button" onClick={openConsentSettings} className={className}>
      {t("manage")}
    </button>
  );
}
