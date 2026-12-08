import { MY_COLORS_KEY, MY_SEASON_KEY } from "@/lib/color-report";
import { LAST_PHOTO_KEY } from "@/lib/lookbook";

const REPORT_EMAIL_SENT_PREFIX = "belle_report_email_sent:";

/**
 * 用户在服务端删掉分析之后，浏览器里和这些分析有关的本地缓存也要一起清，否则「用上次的照片」还会指向已删除的图片。
 * 只清和分析内容有关的：访客 ID（belle_visitor_id）是匿名账号的凭据，清掉会让这个浏览器找不回自己的积分，不动。
 */

/** 同一张图：公开桶有 pic / pic-cdn 两个域名，同一个对象路径当作同一张，宁可多清也不留下指向已删文件的缓存。 */
function samePhoto(a: string, b: string): boolean {
  if (a === b) return true;
  try {
    const pa = new URL(a).pathname;
    return pa.length > 1 && pa === new URL(b).pathname;
  } catch {
    return false;
  }
}

/**
 * 「上次照片」只存在用户自己的浏览器里，服务端（含管理员按邮箱删除）清不到它。
 * 进页面时探测一下这张图还能不能打开：打不开说明文件已被删，就把本地缓存清掉，不再提示「使用上次照片」。
 * 返回 true 表示已经清了（调用方据此重置自己的状态）。
 *
 * - 探测地址带一个随机参数：绕开浏览器自己的缓存，CDN 按参数分缓存时也能直接回源发现文件已删（CDN 忽略参数时要等刷新缓存）。
 * - 只有「确定打不开」才清：断网（navigator.onLine === false）、超时都按「不确定」处理，保留缓存。
 * - 只清探测开始时读到的那一个地址：探测期间用户传了新照片，不会被误清。
 */
const PROBE_TIMEOUT_MS = 8000;

export function dropLastPhotoIfGone(url: string): Promise<boolean> {
  if (!/^https?:\/\//i.test(url)) return Promise.resolve(false);
  return new Promise((resolve) => {
    const img = new Image();
    const finish = (gone: boolean) => {
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      if (gone) {
        try {
          if (localStorage.getItem(LAST_PHOTO_KEY) === url) localStorage.removeItem(LAST_PHOTO_KEY);
        } catch {
          /* 隐私模式读写不了 localStorage：没有缓存可清 */
        }
      }
      resolve(gone);
    };
    const timer = window.setTimeout(() => finish(false), PROBE_TIMEOUT_MS);
    img.onload = () => finish(false);
    img.onerror = () => finish(!(typeof navigator !== "undefined" && navigator.onLine === false));
    img.src = `${url}${url.includes("?") ? "&" : "?"}_chk=${Date.now()}`;
  });
}

/** 单条删除：只有「上次照片」恰好是被删分析的原图时才清。 */
export function forgetLastPhotoIfDeleted(deletedPhotoUrls: Array<string | null | undefined>): void {
  try {
    const last = localStorage.getItem(LAST_PHOTO_KEY);
    if (last && deletedPhotoUrls.some((url) => url && samePhoto(url, last))) localStorage.removeItem(LAST_PHOTO_KEY);
  } catch {
    /* 隐私模式读写不了 localStorage：没有缓存可清 */
  }
}

/** 删除全部：上次照片、「我的季型 / 我的色卡」、报告邮件已发送的标记都清掉。 */
export function clearLocalPersonalData(): void {
  try {
    localStorage.removeItem(LAST_PHOTO_KEY);
    localStorage.removeItem(MY_SEASON_KEY);
    localStorage.removeItem(MY_COLORS_KEY);
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(REPORT_EMAIL_SENT_PREFIX)) localStorage.removeItem(key);
    }
  } catch {
    /* 同上 */
  }
}
