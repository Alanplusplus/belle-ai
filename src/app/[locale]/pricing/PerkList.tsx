"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

interface Props {
  /** 已经翻译好的权益文案（服务端取好价格、积分数后传进来） */
  items: string[];
  /** 桌面（md 以上）默认显示几条，其余折叠 */
  desktopVisible: number;
  /** 手机默认显示几条，其余折叠 */
  mobileVisible: number;
  className?: string;
}

/**
 * 价格卡里的权益清单：只露出前几条，让价格和购买按钮留在首屏，其余点「+N」展开。
 * 折叠只是 CSS 隐藏，文案仍在服务端渲染的页面 HTML 里（搜索引擎照常收录）；点「+N」后读屏软件也能读到。
 */
export function PerkList({ items, desktopVisible, mobileVisible, className = "" }: Props) {
  const t = useTranslations("kit");
  const [expanded, setExpanded] = useState(false);
  const mobileHidden = Math.max(0, items.length - mobileVisible);
  const desktopHidden = Math.max(0, items.length - desktopVisible);

  return (
    <div className={`flex flex-col ${className}`}>
      <ul className="flex flex-col gap-2.5">
        {items.map((text, index) => {
          const fold = expanded
            ? ""
            : `${index >= mobileVisible ? "max-md:hidden" : ""} ${index >= desktopVisible ? "md:hidden" : ""}`;
          return (
            <li key={index} className={`flex items-start gap-2 text-sm ${fold}`}>
              <svg className="mt-0.5 h-4 w-4 shrink-0 text-primary" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              {text}
            </li>
          );
        })}
      </ul>
      {(mobileHidden > 0 || desktopHidden > 0) && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className={`mt-3 flex min-h-9 items-center self-start text-xs font-medium text-primary hover:underline ${
            mobileHidden > 0 ? "" : "max-md:hidden"
          } ${desktopHidden > 0 ? "" : "md:hidden"}`}
        >
          {expanded ? (
            t("perksLess")
          ) : (
            <>
              <span className="md:hidden">{t("perksMore", { count: mobileHidden })}</span>
              <span className="max-md:hidden">{t("perksMore", { count: desktopHidden })}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
