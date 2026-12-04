"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { matrixToPath } from "@/components/PhoneHandoff";

/**
 * 博客里给桌面读者的「用手机试」二维码。
 *
 * 为什么有它：博客读者里桌面端占 60%，CTA 点击率却只有手机的 1/10（GA4 近 28 天：桌面 1.7%、手机 15.8%），
 * 而且他们并不是没看到（CTA 在首屏、平均读 2 分钟）——是电脑里没有自拍，也不想在电脑上传照片。
 * 手机上同一篇文章的开始率是 13.7%，所以给一条「扫一下就在手机上做」的路。
 *
 * 和 /try 里的 PhoneHandoff 不是一回事：那个是「电脑继续、手机只负责传照片」，要向后端建会话；
 * 这里只是把 /try 的地址变成二维码，纯前端、不建会话。扫码后是手机上的一次新访问，所以链接里带 utm_source=blog_qr
 * （GA4 的来源报表里直接能拆出「扫码进来的会话」和它们的开始率；站内普通链接不加 UTM，这里是换了设备的新会话，不会覆盖真实来源）。
 *
 * 只在鼠标设备（pointer: fine）、窗口 ≥ sm 时显示；位置由 CSS 预留，二维码画好前只是不可见，不会引起版面跳动。
 * 手机 / 平板不会加载二维码库。
 */
export function PhoneQr({
  path,
  label,
  post,
  tool,
  location,
  className = "",
}: {
  /** 站内路径（已带语种前缀和 utm 参数），客户端再补上域名 */
  path: string;
  label: string;
  post: string;
  tool: string;
  /** 在文章里的位置（top / after_answer / olive_hub），随展示事件上报 */
  location: string;
  className?: string;
}) {
  const [matrix, setMatrix] = useState<boolean[][] | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef(false);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    let cancelled = false;
    import("uqr")
      .then(({ encode }) => {
        if (cancelled) return;
        const url = new URL(path, window.location.origin).toString();
        // ecc M + 留白 2：显示在屏幕上、手机近距离扫，格子大一点更好扫；容器自己还有白底内边距
        setMatrix(encode(url, { ecc: "M", border: 2 }).data);
      })
      .catch(() => {
        // 二维码库加载失败：什么都不显示，不影响页面
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  // 滚进视口才记一次展示，之后和 utm_source=blog_qr 的会话数相比，就是扫码率
  useEffect(() => {
    const el = boxRef.current;
    if (!matrix || !el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (shownRef.current || !entries.some((entry) => entry.isIntersecting)) return;
        shownRef.current = true;
        trackEvent("blog_qr_shown", { post, tool, cta_location: location });
        observer.disconnect();
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [matrix, post, tool, location]);

  return (
    <div
      ref={boxRef}
      aria-hidden={matrix ? undefined : true}
      className={`hidden w-[104px] shrink-0 flex-col items-center gap-1.5 sm:pointer-fine:flex ${matrix ? "" : "invisible"} ${className}`}
    >
      <div className="h-[88px] w-[88px] rounded-lg bg-white p-1 shadow-sm ring-1 ring-border">
        {matrix && (
          <svg
            viewBox={`0 0 ${matrix.length} ${matrix.length}`}
            role="img"
            aria-label={label}
            shapeRendering="crispEdges"
            className="block h-full w-full"
          >
            <rect width={matrix.length} height={matrix.length} fill="#fff" />
            <path d={matrixToPath(matrix)} fill="#111" />
          </svg>
        )}
      </div>
      <p className="text-center text-[11px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}
