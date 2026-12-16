"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Image from "@/components/SiteImage";
import { trackEvent } from "@/lib/analytics";
import { cdn } from "@/lib/cdn";

/**
 * 三个测验（色彩测验 / 脸型测验 / 底调测试）共用的界面件：首屏、进度条、带图示的选项、结果页的标题和信息卡。
 * 只管外观和交互，题目、计分、结果文案都留在各自的客户端组件里。
 *
 * embedded = 嵌在别人网站 iframe 里的版本（/embed 路由，高度固定 860px）：不铺背景光晕、留白小、图示缩小，也不放照片。
 * 注意：嵌入页的语言包只有 quiz / colorQuiz / faceQuiz / undertoneTest / embed，所以这里不取任何文案，全部由调用方传入。
 */

const LOOKBOOK = cdn("/images/lookbook");

/* ------------------------------------------------------------------ */
/* 外框                                                                 */
/* ------------------------------------------------------------------ */

/** 整个测验区的外框：站内是淡粉到淡金的渐变 + 两团光晕（和内页英雄区一致），嵌入版只留一点上下留白 */
export function QuizStage({ embedded = false, children }: { embedded?: boolean; children: ReactNode }) {
  if (embedded) {
    return (
      <section className="py-4">
        <div className="mx-auto max-w-2xl px-4">{children}</div>
      </section>
    );
  }
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-primary/[0.07] via-transparent to-gold/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-4 h-80 w-80 rounded-full bg-accent/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-gold/20 blur-3xl" />
      <div className="relative mx-auto max-w-5xl px-4 py-10 sm:py-14">{children}</div>
    </section>
  );
}

/** 题目页 / 结果页的窄栏（首屏用整个 Stage 的宽度，放得下左文右图）；lg 是结果页用的稍宽版本，embedded 的 Stage 本身只有 2xl 宽 */
export function QuizColumn({
  children,
  className = "",
  size = "md",
}: {
  children: ReactNode;
  className?: string;
  size?: "md" | "lg";
}) {
  return <div className={`mx-auto ${size === "lg" ? "max-w-3xl" : "max-w-2xl"} ${className}`}>{children}</div>;
}

/**
 * 结果页转化卡（服务端渲染好的 FeatureCta）里点了去 /try 的链接：补一条测验自己的事件（funnel_cta_click 由卡片自己记），
 * 用来对比测验结果页的转化卡点击率。挂在卡片外层的 onClickCapture 上。
 */
export function onTryLinkClick(e: MouseEvent, event: string, result: string) {
  const link = (e.target as HTMLElement).closest("a");
  if (link && /\/try(\?|$)/.test(link.getAttribute("href") ?? "")) trackEvent(event, { result });
}

/* ------------------------------------------------------------------ */
/* 首屏                                                                 */
/* ------------------------------------------------------------------ */

export function QuizStart({
  embedded = false,
  title,
  description,
  startLabel,
  note,
  onStart,
  visual,
}: {
  embedded?: boolean;
  title: string;
  description?: string;
  startLabel: string;
  note: string;
  onStart: () => void;
  /** 右侧的图（站内版才传）：手机上排在文字和按钮之间 */
  visual?: ReactNode;
}) {
  const button = (
    <button
      type="button"
      onClick={onStart}
      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary-dark px-9 py-3 text-base font-semibold text-white shadow-lg shadow-primary/30 transition hover:shadow-xl active:scale-[0.98]"
    >
      {startLabel}
      <span aria-hidden="true">&rarr;</span>
    </button>
  );

  if (embedded || !visual) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className={`font-serif font-bold leading-tight ${embedded ? "text-3xl" : "text-4xl sm:text-5xl"}`}>{title}</h1>
        <div className="section-ornament" aria-hidden="true">
          <span />
        </div>
        {description && <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted-foreground">{description}</p>}
        <div className="mt-7">
          {button}
          <p className="mt-3 text-sm text-muted-foreground">{note}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid items-center gap-x-10 gap-y-7 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="text-center lg:col-start-1 lg:row-start-1 lg:text-left">
        <h1 className="font-serif text-4xl font-bold leading-tight sm:text-5xl">{title}</h1>
        {description && (
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted-foreground lg:mx-0">{description}</p>
        )}
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">{visual}</div>
      <div className="text-center lg:col-start-1 lg:row-start-2 lg:text-left">
        {button}
        <p className="mt-3 text-sm text-muted-foreground">{note}</p>
      </div>
    </div>
  );
}

/**
 * 首屏右侧：一排拱形妆容照（lookbook 已有的素材，和季型页同款）。
 * 默认每张底部压一行名称；labelsBelow 时名称放到照片下面（照片上要叠图章时用，不会互相遮挡）。
 * badge 会叠在照片右下角（比如金属圆片）。
 */
export function QuizArches({
  items,
  labelsBelow = false,
}: {
  items: { slug: string; label: string; badge?: ReactNode }[];
  labelsBelow?: boolean;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md items-end justify-center gap-2 pb-2 pt-6 sm:gap-3 lg:max-w-none">
      {items.map((item, i) => (
        <div key={item.slug} className={`min-w-0 flex-1 ${i % 2 === 1 ? "-translate-y-3 sm:-translate-y-5" : ""}`}>
          <div className="relative">
            <div className="relative aspect-[3/4] overflow-hidden rounded-t-full rounded-b-2xl border-[4px] border-white bg-card shadow-xl shadow-primary/20">
              <Image
                src={`${LOOKBOOK}/${item.slug}/makeup-natural.webp`}
                alt={item.label}
                fill
                priority
                className="object-cover"
                sizes="(min-width: 1024px) 130px, 22vw"
              />
              {!labelsBelow && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-1 pb-2 pt-8 text-center">
                  <span className="font-serif text-xs font-semibold leading-tight text-white drop-shadow sm:text-sm">{item.label}</span>
                </div>
              )}
            </div>
            {item.badge && <div className="absolute -bottom-2.5 right-0 drop-shadow-md sm:right-1">{item.badge}</div>}
          </div>
          {labelsBelow && (
            <p className="mt-3.5 text-center font-serif text-xs font-semibold leading-tight text-foreground sm:text-sm">{item.label}</p>
          )}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 题目                                                                 */
/* ------------------------------------------------------------------ */

/** 顶部：金色小字「QUESTION 3 / 8」+ 返回，下面是分段进度条 */
export function QuizProgress({
  index,
  total,
  label,
  backLabel,
  onBack,
}: {
  index: number;
  total: number;
  label: string;
  backLabel: string;
  onBack?: () => void;
}) {
  return (
    <div className="mb-6 sm:mb-8">
      <div className="flex min-h-6 items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-deep">
          {label} {index + 1} / {total}
        </span>
        {onBack && (
          <button type="button" onClick={onBack} className="text-sm font-medium text-muted-foreground transition hover:text-foreground">
            &larr; {backLabel}
          </button>
        )}
      </div>
      <div
        className="mt-3 flex gap-1.5"
        role="progressbar"
        aria-label={`${label} ${index + 1} / ${total}`}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
      >
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= index ? "bg-gradient-to-r from-primary to-accent" : "bg-primary/15"}`}
          />
        ))}
      </div>
    </div>
  );
}

/** 选项里图示的尺寸：square 是方形的色块 / 圆片，tall 是脸型那种竖版轮廓 */
export function optionVisualClass(kind: "square" | "tall", embedded: boolean): string {
  if (kind === "tall") return embedded ? "h-14 w-11" : "h-[4.5rem] w-[3.5rem] sm:h-20 sm:w-[3.85rem]";
  return embedded ? "h-12 w-12" : "h-14 w-14 sm:h-16 sm:w-16";
}

/** 一个选项：左边图示、中间文字、右边单选圈；选中后短暂停留再翻页（见 useOptionPicker） */
export function QuizOption({
  label,
  visual,
  selected,
  disabled,
  compact = false,
  onSelect,
}: {
  label: string;
  visual?: ReactNode;
  selected: boolean;
  disabled?: boolean;
  compact?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={`group flex w-full items-center rounded-2xl border bg-white text-left shadow-sm transition duration-200 ${
        compact ? "gap-3 p-2.5" : "gap-3.5 p-3 sm:gap-4 sm:p-3.5"
      } ${
        selected
          ? "border-primary bg-primary/[0.04] shadow-md ring-2 ring-primary/25"
          : "border-border hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
      }`}
    >
      {visual && (
        <span className={`flex shrink-0 items-center justify-center ${compact ? "w-12" : "w-14 sm:w-16"}`} aria-hidden="true">
          {visual}
        </span>
      )}
      <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-foreground sm:text-base">{label}</span>
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
          selected ? "border-primary bg-primary text-white" : "border-border text-transparent group-hover:border-primary/50"
        }`}
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
        </svg>
      </span>
    </button>
  );
}

/**
 * 点选项后先把它标成选中，停 ~0.2 秒再提交（翻到下一题 / 出结果），让人看到自己选了什么。
 * 停留期间忽略其他点击，避免连点两下答了两题；组件卸载时清掉定时器。
 */
export function useOptionPicker(delay = 200) {
  const [pending, setPending] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function choose(index: number, commit: () => void) {
    if (pending !== null) return;
    setPending(index);
    timer.current = setTimeout(() => {
      timer.current = null;
      setPending(null);
      commit();
    }, delay);
  }

  return { pending, choose };
}

/* ------------------------------------------------------------------ */
/* 结果                                                                 */
/* ------------------------------------------------------------------ */

/** 结果卡的外壳：站内是大圆角白卡 + 软阴影，嵌入版是紧凑的描边卡 */
export function ResultSurface({ embedded = false, children }: { embedded?: boolean; children: ReactNode }) {
  if (embedded) {
    return <div className="rounded-2xl border border-primary/25 bg-card p-4 text-center sm:p-5">{children}</div>;
  }
  return <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-primary/10">{children}</div>;
}

/** 结果标题：金色小字 + 衬线大标题 + 金色装饰线 + 说明 */
export function ResultHeader({
  embedded = false,
  eyebrow,
  title,
  description,
}: {
  embedded?: boolean;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-deep">{eyebrow}</p>
      <h1 className={`font-serif font-bold leading-tight ${embedded ? "mt-2 text-3xl" : "mt-3 text-4xl sm:text-5xl"}`}>{title}</h1>
      <div className="section-ornament" aria-hidden="true">
        <span />
      </div>
      <p className={`mx-auto max-w-xl leading-relaxed text-muted-foreground ${embedded ? "mt-3 text-[15px]" : "mt-4"}`}>{description}</p>
    </div>
  );
}

const TONES = {
  good: { box: "border-emerald-200/80 bg-emerald-50/70", label: "text-emerald-800", dot: "bg-emerald-500" },
  bad: { box: "border-rose-200/80 bg-rose-50/70", label: "text-rose-800", dot: "bg-rose-500" },
  tip: { box: "border-sky-200/80 bg-sky-50/70", label: "text-sky-800", dot: "bg-sky-500" },
  gold: { box: "border-amber-200/80 bg-amber-50/70", label: "text-amber-800", dot: "bg-amber-500" },
} as const;

/** 结果页的信息卡（推荐色 / 要避开 / 刘海建议 / 适合的金属）：小标题带一个色点，内容由调用方放 */
export function InfoCard({
  tone,
  label,
  children,
  className = "",
}: {
  tone: keyof typeof TONES;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const s = TONES[tone];
  return (
    <div className={`rounded-2xl border p-4 text-left ${s.box} ${className}`}>
      <p className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${s.label}`}>
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${s.dot}`} />
        {label}
      </p>
      <div className="mt-2.5 space-y-2.5">{children}</div>
    </div>
  );
}
