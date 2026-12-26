import { useEffect, useRef } from "react";
import { trackEvent } from "./analytics";

/** 这次访问里已经记过的「任务 + 位置」 */
const seen = new Set<string>();

/**
 * 免费预览对比图露出一半以上时记一次 lookbook_preview_seen：区分「出了图」和「用户真的看到了」。
 * where：cover = 报告封面，lookbook = Lookbook 里的主图。taskId 传 null 时不记。
 */
export function usePreviewSeen<T extends HTMLElement>(taskId: string | null, where: "cover" | "lookbook") {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    const key = `${taskId}:${where}`;
    if (!taskId || !el || seen.has(key) || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (seen.has(key) || !entries.some((entry) => entry.isIntersecting)) return;
        seen.add(key);
        trackEvent("lookbook_preview_seen", { where });
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [taskId, where]);
  return ref;
}
