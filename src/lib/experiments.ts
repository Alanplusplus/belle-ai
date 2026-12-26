import { useSyncExternalStore } from "react";
import { effectiveConsent, onConsentChange } from "./consent";

/**
 * 轻量 A/B 实验，不依赖第三方服务。
 *
 * - 分组存在 localStorage（belle_exp_v1）：同一台设备始终在同一组。
 * - 只有统计授权为 granted 的访客才会被分组和记录。欧盟 / 英国 / 瑞士默认拒绝、GPC 拒绝的访客一律走对照组，
 *   不写任何东西、也不上报——和 GA 的授权逻辑一致，不用为实验再问一次。
 * - 「曝光」= 访客真的打开了带实验改动的页面 / 界面（markExposed），不是分到组就算：
 *   曝光时发一次 experiment_exposed（exp_id / exp_variant），之后这台设备的 GA4 事件都带 exp 参数
 *   （格式 `id:t~id:c`，t = 实验组，c = 对照组），结算和服务端 purchase 也带上，GA4 里按 exp 拆开漏斗。
 *   需要在 GA4 后台把 exp、exp_id、exp_variant 注册成事件级自定义维度。
 * - 关掉某个实验：把下面它的占比设为 0（所有人回到对照组）；想全量上线：设为 1。
 *   全量之后它就不再是实验：所有访客（包括没给统计授权的）都看新版，不分组、不记曝光、事件也不再带它的参数。
 */
export type ExperimentId = "unlock_v2" | "quota_inline" | "blog_quiz";
export type Variant = "control" | "test";

/** 进入实验组的比例（0–1）。0 = 关闭（所有人对照），1 = 全量 */
const TEST_SHARE: Record<ExperimentId, number> = {
  // 锁定报告的解锁体验（顶部解锁条、模糊预览、Lookbook 前移）+ 定价弹窗里单份报告当主选项
  // 2026-12-26 全量：12-14～12-25 解锁点击 12.4%（36/290）对 5.0%（14/278）
  unlock_v2: 1,
  // 额度用完时，没买过的人不再被自动弹出定价窗口，改成滚到页面上的额度卡片
  quota_inline: 0.5,
  // 底调 / 肤色类博客文章里的 30 秒内嵌小测
  blog_quiz: 0.5,
};

const STORAGE_KEY = "belle_exp_v1";
const MAX_PARAM_LENGTH = 100;

interface Store {
  /** 分组：t = 实验组，c = 对照组 */
  a: Partial<Record<ExperimentId, "t" | "c">>;
  /** 曝光时间 */
  e: Partial<Record<ExperimentId, number>>;
}

/** localStorage 写不进去（隐私模式）时，这次访问内仍保持同一个分组，不会每次渲染重新抽签 */
const memory: Partial<Record<ExperimentId, "t" | "c">> = {};

function read(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { a: {}, e: {} };
    const parsed = JSON.parse(raw) as Partial<Store>;
    return { a: parsed.a ?? {}, e: parsed.e ?? {} };
  } catch {
    return { a: {}, e: {} };
  }
}

function write(store: Store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* 隐私模式写不进去：靠上面的内存分组撑过这次访问 */
  }
}

function canRun(): boolean {
  return typeof window !== "undefined" && effectiveConsent() === "granted";
}

/** 还在分组对比中（既没关掉也没全量） */
function isRunning(id: ExperimentId): boolean {
  return TEST_SHARE[id] > 0 && TEST_SHARE[id] < 1;
}

/** 这台设备在某个实验里的组；已全量的一律是实验组；进行中的实验，没有统计授权时是对照组 */
export function getVariant(id: ExperimentId): Variant {
  const share = TEST_SHARE[id];
  if (share >= 1) return "test";
  if (share <= 0 || !canRun()) return "control";
  const store = read();
  let assigned = store.a[id] ?? memory[id];
  if (!assigned) {
    assigned = Math.random() < share ? "t" : "c";
    memory[id] = assigned;
    store.a[id] = assigned;
    write(store);
  }
  return assigned === "t" ? "test" : "control";
}

/**
 * 给组件用：进行中的实验，服务端渲染 / 水合时一律是对照组（和静态页面一致，不会水合不一致），
 * 水合完成后立刻按这台设备的分组切换；只在客户端渲染的组件（比如报告）第一次渲染就是真实分组，不闪烁。
 * 访客中途改了统计授权会重新判断。
 */
export function useExperiment(id: ExperimentId): Variant {
  return useSyncExternalStore(
    (notify) => onConsentChange(notify),
    () => getVariant(id),
    () => (TEST_SHARE[id] >= 1 ? "test" : "control") as Variant,
  );
}

/** 当前这台设备已经曝光过的实验，拼成事件参数：`unlock_v2:t~blog_quiz:c`；没有就返回 undefined */
export function getExposureParam(): string | undefined {
  if (!canRun()) return undefined;
  const store = read();
  const parts = (Object.keys(store.e) as ExperimentId[])
    .filter((id) => isRunning(id) && store.e[id] && (store.a[id] ?? memory[id]))
    .map((id) => `${id}:${store.a[id] ?? memory[id]}`);
  return parts.length > 0 ? parts.join("~").slice(0, MAX_PARAM_LENGTH) : undefined;
}

/**
 * GA 脚本是在 Analytics 组件挂载后才定义 window.gtag 的，而页面内容的 effect 可能先跑：
 * 这时等一会儿再发（最多 5 秒），免得首个落地页的曝光事件丢掉。
 */
function sendExposure(id: ExperimentId, variant: Variant, tries = 0) {
  if (window.gtag) {
    window.gtag("event", "experiment_exposed", { exp_id: id, exp_variant: variant, exp: getExposureParam() });
    return;
  }
  if (tries < 20 && effectiveConsent() === "granted") window.setTimeout(() => sendExposure(id, variant, tries + 1), 250);
}

/**
 * 访客真的打开了带实验改动的页面 / 界面时调用（每台设备每个实验只记一次）。
 * 记下曝光后，这台设备之后的事件才会带 exp 参数。
 * 事件直接走 window.gtag 而不是 trackEvent：analytics.ts 要读上面的 getExposureParam，反过来引用会循环。
 */
export function markExposed(id: ExperimentId): void {
  if (!canRun() || !isRunning(id)) return;
  const store = read();
  const assigned = store.a[id] ?? memory[id];
  if (!assigned || store.e[id]) return;
  store.a[id] = assigned;
  store.e[id] = Date.now();
  write(store);
  sendExposure(id, assigned === "t" ? "test" : "control");
}

/** 访客撤回统计授权时一并清掉分组和曝光记录 */
export function clearExperiments(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 忽略 */
  }
  for (const id of Object.keys(memory) as ExperimentId[]) delete memory[id];
}
