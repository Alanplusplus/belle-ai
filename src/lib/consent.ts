/**
 * 统计（Google Analytics）的同意管理。
 *
 * 规则：
 * - 欧盟 / EEA / 英国 / 瑞士的访客：同意之前完全不加载 GA（Consent Mode 的 basic 模式，不发任何请求、不写任何 cookie），
 *   点「接受」后才加载；之后随时可以在页脚「Cookie 设置」里撤回，撤回会停止采集并清掉 _ga* cookie。
 * - 其它地区：默认开启，但访客可以随时拒绝；浏览器带了 Global Privacy Control（GPC）信号时按「拒绝」处理。
 *
 * 页面是静态生成的，拿不到请求时的访客国家，所以用浏览器时区判断是不是在监管地区。
 * 这只是尽力判断：时区读不到、或者是 UTC 之类没有地区含义的值时，一律按「在监管地区」处理（宁可多问一次）。
 */

export type ConsentValue = "granted" | "denied";

const STORAGE_KEY = "belle_consent";
const CHANGE_EVENT = "belle:consent-change";
const OPEN_EVENT = "belle:consent-open";

/** 欧盟 27 国 + EEA（冰岛、列支敦士登、挪威）+ 英国 + 瑞士的 IANA 时区（含海外领地里属于这些国家的） */
const REGULATED_TIMEZONES = new Set([
  // 欧盟 / EEA
  "Europe/Vienna", "Europe/Brussels", "Europe/Sofia", "Europe/Zagreb", "Asia/Nicosia", "Asia/Famagusta", "Europe/Nicosia",
  "Europe/Prague", "Europe/Copenhagen", "Europe/Tallinn", "Europe/Helsinki", "Europe/Mariehamn",
  "Europe/Paris", "Europe/Berlin", "Europe/Busingen", "Europe/Athens", "Europe/Budapest", "Europe/Dublin",
  "Europe/Rome", "Europe/Riga", "Europe/Vilnius", "Europe/Luxembourg", "Europe/Malta", "Europe/Amsterdam",
  "Europe/Warsaw", "Europe/Lisbon", "Atlantic/Madeira", "Atlantic/Azores", "Europe/Bucharest", "Europe/Bratislava",
  "Europe/Ljubljana", "Europe/Madrid", "Africa/Ceuta", "Atlantic/Canary", "Europe/Stockholm",
  "Atlantic/Reykjavik", "Europe/Vaduz", "Europe/Oslo", "Arctic/Longyearbyen",
  // 法国海外省 / 集体
  "America/Martinique", "America/Guadeloupe", "America/Cayenne", "Indian/Reunion", "Indian/Mayotte",
  "America/Marigot", "America/St_Barthelemy",
  // 英国
  "Europe/London", "Europe/Belfast", "Europe/Jersey", "Europe/Guernsey", "Europe/Isle_of_Man",
  // 瑞士
  "Europe/Zurich",
  // 没有地区含义的值：按监管地区处理
  "UTC", "Etc/UTC", "Etc/GMT", "GMT",
]);

function browserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

/** 这个访客是不是在需要「先同意再统计」的地区（欧盟 / EEA / 英国 / 瑞士） */
export function needsConsent(): boolean {
  const tz = browserTimeZone();
  return tz === null || REGULATED_TIMEZONES.has(tz);
}

function hasGlobalPrivacyControl(): boolean {
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function getStoredConsent(): ConsentValue | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = (JSON.parse(raw) as { v?: string }).v;
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

/** 当前生效的统计授权：访客自己选过的优先；没选过时监管地区 / GPC 默认拒绝，其它地区默认允许 */
export function effectiveConsent(): ConsentValue {
  if (typeof window === "undefined") return "denied";
  const stored = getStoredConsent();
  if (stored) return stored;
  return needsConsent() || hasGlobalPrivacyControl() ? "denied" : "granted";
}

/** 是否要在页面上询问：只有监管地区、并且还没做过选择 */
export function shouldAskConsent(): boolean {
  return typeof window !== "undefined" && getStoredConsent() === null && needsConsent();
}

export function setConsent(value: ConsentValue): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: value, t: Date.now() }));
  } catch {
    /* 隐私模式写不进去：这次访问内仍然生效（下面的事件会通知 GA 加载器），刷新后会重新询问 */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: value }));
}

/** 页脚「Cookie 设置」：重新打开选择框 */
export function openConsentSettings(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onConsentChange(callback: (value: ConsentValue) => void): () => void {
  const handler = (e: Event) => callback((e as CustomEvent<ConsentValue>).detail);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

export function onConsentOpen(callback: () => void): () => void {
  window.addEventListener(OPEN_EVENT, callback);
  return () => window.removeEventListener(OPEN_EVENT, callback);
}

/** 撤回同意后清掉 GA 写过的 cookie（_ga、_ga_<容器>、_gid 等），当前域名和上级域名都试一遍 */
export function clearAnalyticsCookies(): void {
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((name) => name === "_ga" || name === "_gid" || name === "_gat" || name.startsWith("_ga_") || name.startsWith("_gat_"));
  if (names.length === 0) return;
  const host = window.location.hostname;
  const parts = host.split(".");
  const domains = new Set<string>([host, `.${host}`]);
  for (let i = 1; i < parts.length - 1; i++) domains.add(`.${parts.slice(i).join(".")}`);
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domain}`;
    }
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}
