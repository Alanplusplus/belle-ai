"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { trackEvent } from "@/lib/analytics";
import { startCheckout } from "@/lib/checkout";
import { markExposed, useExperiment } from "@/lib/experiments";
import {
  ADDON_CREDITS,
  SINGLE_BONUS_CREDITS,
  SINGLE_UNLOCK_ENABLED,
  STARTER_CREDITS,
  STARTER_PACK_ENABLED,
  UPGRADE_TOPUP_ENABLED,
  type ProductKey,
} from "@/lib/constants";
import { KIT_PERKS_BY_PRIORITY, KIT_PERK_VALUES } from "@/lib/kit";
import {
  FREE_COLOR_COUNT,
  MY_COLORS_KEY,
  MY_SEASON_KEY,
  isSeasonSlug,
  proseFor,
  revealedColorIndexes,
  seasonPalette,
  type ColorReportData,
  type SeasonSlug,
} from "@/lib/color-report";
import { useReportMessages } from "@/lib/report-messages";
import { usePrices } from "@/lib/usePrices";
import { PaymentTrust } from "@/components/PaymentTrust";
import { PAYWALL_EXIT_EVENT, PAYWALL_OPEN_EVENT } from "@/components/PaywallExitSurvey";
import { InAppBrowserNotice, InAppCheckoutEmailStep } from "@/components/InAppBrowserNotice";
import { detectInAppBrowser } from "@/lib/inAppBrowser";
import { useDialogA11y } from "@/lib/useDialogA11y";

interface Props {
  open: boolean;
  onClose: () => void;
  /** 触发付费墙的场景（锁定报告 / 额度用完 / 积分角标 …），用于归因；report_lock 会显示「解锁完整报告」文案 */
  source?: string;
  /** 从锁定报告点进来时，展示这份报告的打码预览缩略图 */
  previewUrl?: string | null;
  /** 从锁定的色彩报告点进来时，这份报告本身：弹窗里拿它的季型和免费露出的几个颜色做「你的结果就差一步」的预览 */
  unlockReport?: ColorReportData | null;
  /** 从哪份锁定的色彩报告进入：买完回到页面后自动解锁它 */
  unlockTaskId?: string | null;
  /** 从哪份「分析 + 试戴」结果进入：买完回到页面后重新打开它 */
  openTaskId?: string | null;
  /**
   * 买什么：report = 色彩报告（套装，单独购买，不占积分）；credits = 积分（试戴图每套 1 积分，没买过报告也能买）。
   * 不传时按是否买过决定（老顾客先看积分）。
   */
  intent?: "report" | "credits";
  /** 当前积分余额：支付返回后据此判断积分是否到账 */
  packCredits?: number;
  /** 当前报告额度：单份报告到账时一定会多 1 份报告额度（赠送积分不一定被注意到），支付返回后据此判断是否到账 */
  reportCredits?: number;
  /** 买过套装 / 积分包：把「加购包」放在最前面，而不是再卖一次套装 */
  hasPurchased?: boolean;
  /** 只买过单份报告（没买过套装）：升级场景卖补差价升级包（套装 − 单份），而不是套装全价；后端 web-init 的 upgrade_topup */
  upgradeTopup?: boolean;
}

/**
 * 弹窗首屏主推的方案，给埋点和退出调查的 offer 字段用：
 * 买积分的场景（试戴 / 积分角标 / 老顾客的额度墙）首屏是加购包 addon；明确要买积分（intent = credits）且打开了入门包时
 * 是入门包 + 加购包两档并排（starter+addon），退出调查里据此区分「有入门包之前 / 之后」的价格抱怨；升级场景是升级包或套装；
 * 其余看单份入口是否真的展示（和下面的 singleOffer 同一套条件）。
 */
function offerLabelFor(source: string, intent: Props["intent"], hasPurchased: boolean, upgradeTopup: boolean): string {
  if (source === "lookbook_upgrade") return UPGRADE_TOPUP_ENABLED && upgradeTopup ? "upgrade" : "kit";
  const creditsFirst = intent ? intent === "credits" : hasPurchased;
  if (creditsFirst) return STARTER_PACK_ENABLED && intent === "credits" ? "starter+addon" : "addon";
  return SINGLE_UNLOCK_ENABLED && !hasPurchased ? "single+kit" : "kit";
}

/** 浏览器里记着的季型：额度用完时，用「你上次的结果」把用户和那份还没打开的完整报告连起来 */
function readStoredSeason(): SeasonSlug | null {
  try {
    const stored = localStorage.getItem(MY_SEASON_KEY);
    return isSeasonSlug(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** 上次那份报告免费露出的 3 个推荐色（色板下标）：只在记着的季型和这次要展示的一致时才用，否则 undefined（调用方退回色板前 3 个） */
function readStoredColors(season: SeasonSlug): number[] | undefined {
  try {
    const stored = JSON.parse(localStorage.getItem(MY_COLORS_KEY) ?? "null") as { season?: unknown; idx?: unknown } | null;
    return stored?.season === season && Array.isArray(stored.idx) ? (stored.idx as number[]) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 付费弹窗：主打商品 Color Kit，一次性付费、没有订阅；打开 NEXT_PUBLIC_SINGLE_UNLOCK 后，要买色彩报告的人
 * 还会先看到一个低价的「只解锁这一份报告」入口，套装作为升级项排在它下面。
 * 老顾客（买过套装 / 积分包）看到的是加购包，套装退到下面一行。
 * source = lookbook_upgrade：已经用单份报告解锁过，只卖套装（升级成完整 Lookbook），不再出现单份；
 * 只买过单份的人（upgradeTopup）看到的是补差价升级包——内容和套装一样，价格是套装减去已付的单份。
 *
 * 弹窗出现在转化的最后一步，按用户此刻的心情分三种说法：
 *  - lock：报告已经生成、就差打开——「你的结果在这儿，看一眼」，带上她的季型和已露出的颜色；
 *  - more：免费次数用完——「想看到更多的自己」，说清买了能多看到什么；
 *  - credits：要买积分——「在自己脸上看到这个造型」。
 */
export function PricingModal({
  open,
  onClose,
  source = "unknown",
  previewUrl,
  unlockReport,
  unlockTaskId,
  openTaskId,
  intent,
  packCredits = 0,
  reportCredits = 0,
  hasPurchased = false,
  upgradeTopup = false,
}: Props) {
  const t = useTranslations("kit");
  const tCommon = useTranslations("tryPage");
  const tPricing = useTranslations("pricing");
  const locale = useLocale();
  // 季型名称按页面语言取（报告语言代码：中文是 zh-Hans，其余和 locale 相同）；语言包和报告页共用同一份缓存
  const reportLang = locale === "zh" ? "zh-Hans" : locale;
  const reportMessages = useReportMessages(reportLang);
  const { money } = usePrices();
  // 实验 unlock_v2（和锁定报告的改版是同一个实验）：实验组里，单份和套装同屏时单份是主选项（边框 / 徽标 / 实心按钮），
  // 套装退成次选项。之前页面上的按钮写的是单份价（$2.99），弹窗里却是套装（$19.99）被重点推，前后不一致
  const unlockV2 = useExperiment("unlock_v2") === "test";
  const [loading, setLoading] = useState<ProductKey | null>(null);
  const [error, setError] = useState(false);
  // 在 App 内置浏览器里点付费：先出「保存购买」步骤（填邮箱，可跳过），用户继续后才真正发起结算
  const [inAppWarnProduct, setInAppWarnProduct] = useState<ProductKey | null>(null);
  // 手机上的吸底购买条：卡片里的购买按钮（带 data-buy-cta 的）全都滚出可视区时才出现，首屏已经能看到按钮就不重复放。
  // 有低价单份入口时，用户还没读到单份卡的按钮（它还在屏幕下面）就先不放吸底的套装按钮，免得套装价格抢在单份前面；
  // 滚过单份按钮之后才出现
  const scrollRef = useRef<HTMLDivElement>(null);
  const [ctaOutOfView, setCtaOutOfView] = useState(false);

  useEffect(() => {
    if (!open) return;
    const root = scrollRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-buy-cta]"));
    if (targets.length === 0) return;
    const hasSingle = targets.some((el) => el.dataset.buyCta === "single");
    // 直接量按钮和滚动区的位置，而不是用 IntersectionObserver：它只在「跨过阈值」时回调，
    // 快速滑动从按钮上方直接跳到下方时不会触发，「有没有滚过单份按钮」就会停在旧结果上
    const update = () => {
      const rootRect = root.getBoundingClientRect();
      let anyInView = false;
      let singleScrolledPast = false;
      for (const el of targets) {
        const rect = el.getBoundingClientRect();
        const shown = Math.min(rect.bottom, rootRect.bottom) - Math.max(rect.top, rootRect.top);
        const inView = rect.height > 0 && shown / rect.height >= 0.6;
        if (inView) anyInView = true;
        if (el.dataset.buyCta === "single") singleScrolledPast = !inView && rect.top < rootRect.top;
      }
      setCtaOutOfView(!anyInView && (!hasSingle || singleScrolledPast));
    };
    update();
    root.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    // 季型预览等内容晚到、把按钮往下推时也要重算
    const mutation = new MutationObserver(update);
    mutation.observe(root, { childList: true });
    return () => {
      root.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      mutation.disconnect();
      setCtaOutOfView(false);
    };
  }, [open]);

  // 弹层打开时锁定背景滚动，避免手机上在弹层里滑动时底下的页面跟着滚
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // 付费漏斗第一步：每次打开付费弹层记一次 view_pricing（/pricing 页在页面里单独记）
  useEffect(() => {
    if (!open) return;
    const offer = offerLabelFor(source, intent, hasPurchased, upgradeTopup);
    // 只有单份和套装同屏的弹窗带实验改动：这时才算曝光，先记曝光再发事件，view_pricing 就带着实验分组
    if (offer === "single+kit") markExposed("unlock_v2");
    trackEvent("view_pricing", { source, surface: "modal", offer });
    // 退出调查条还挂在屏幕上时，弹窗又被打开：让它先收起
    window.dispatchEvent(new Event(PAYWALL_OPEN_EVENT));
  }, [open, source, intent, hasPurchased, upgradeTopup]);

  const handleClose = () => {
    trackEvent("pricing_modal_closed", { source, had_preview: !!previewUrl });
    setInAppWarnProduct(null);
    // 没去付款就关掉：交给退出调查（只问没买过的人；升级场景的人已经付过费，不问「为什么没买」）
    if (!hasPurchased && source !== "lookbook_upgrade") {
      window.dispatchEvent(
        new CustomEvent(PAYWALL_EXIT_EVENT, { detail: { source, offer: offerLabelFor(source, intent, hasPurchased, upgradeTopup) } }),
      );
    }
    onClose();
  };

  // 弹层无障碍：焦点移入 / Tab 循环 / Esc 关闭 / 关闭后焦点归还
  const dialogRef = useDialogA11y<HTMLDivElement>(handleClose, open);

  if (!open) return null;

  const isLockSource = source === "report_lock";
  // 积分排在最前面：明确要买积分（试戴），或没说要买什么的老顾客；要买色彩报告时永远先看套装
  // 升级场景的人刚买过单份报告（hasPurchased），但这里要卖的是套装，不能被当成老顾客先推加购包
  const upgradeScene = source === "lookbook_upgrade";
  const buyerFirst = !upgradeScene && (intent ? intent === "credits" : hasPurchased);
  const creditsScene = intent === "credits";
  const buyerScene = buyerFirst && !creditsScene;
  // 报告已经出来、就差解锁（卖套装）/ 免费次数用完想再看（卖套装）
  const lockScene = isLockSource && !buyerFirst;
  const moreScene = !buyerFirst && !isLockSource && source.startsWith("no_quota");
  // 低价单份只是「第一次付费」的入口：要买色彩报告、还没买过任何东西的人才看到；
  // 买过的人（单份 / 套装）再来买报告只卖套装——套装才有积分和完整 Lookbook，也避免套装买家再用 $2.99 反复换完整 Lookbook
  const singleOffer = SINGLE_UNLOCK_ENABLED && !upgradeScene && !buyerFirst && !hasPurchased;
  const singlePrimary = singleOffer && unlockV2;
  // 要买色彩报告的人（不是买积分的老顾客，也不是升级）：把锁在后面的东西逐项说清楚，再放价格锚点
  const showInside = !buyerFirst && !upgradeScene;
  const insideKeys = ["inside1", "inside2", "inside3", singleOffer ? "insideLookSingle" : "insideLook", "inside5"] as const;

  const kitPrice = money("kit");
  const addonPrice = money("addon");
  const singlePrice = money("single");
  // 入门包：只在明确要买积分的场景（试戴 / 积分角标）和加购包并排；买色彩报告的弹窗不出现，也不影响老顾客买报告
  const starterOffer = STARTER_PACK_ENABLED && creditsScene && buyerFirst;
  const starterPrice = money("starter");
  // 积分弹窗：每个造型只花 1 积分，折算下来约 4.99 / 10 ≈ 0.5。大字讲「这一个」的单价，
  // 但扣款的总价（整包 10 积分）始终写在按钮、按钮下的说明和副标题里，不藏。
  const perCredit = money("addon:perCredit");
  const creditsText = { perCredit, price: addonPrice, credits: ADDON_CREDITS, rest: ADDON_CREDITS - 1 };
  // 有具体对象的场景（正要试戴 / 正要解锁这份结果 / 正要开始这项分析）说「这一个」，没有对象的（积分角标）说每个造型
  const creditsForItem = source === "tryon_credits" || source === "report_lock" || source.startsWith("no_quota");
  const title = upgradeScene
    ? t("upgradeTitle")
    : creditsScene
      ? t(creditsForItem ? "creditsTitleItem" : "creditsTitle", creditsText)
      : buyerScene
        ? t("buyerTitle")
        : lockScene
          ? t("lockTitle")
          : moreScene
            ? t("moreTitle")
            : t("modalTitle");
  const subtitle = upgradeScene
    ? t("upgradeSubtitle")
    : creditsScene
      ? starterOffer
        ? // 两档并排：价格和积分数只在各自的按钮上写一次，副标题只讲「一个造型用 1 个积分」
          t("ladderSubtitle")
        : t(creditsForItem ? "creditsSubtitleItem" : "creditsSubtitle", creditsText)
      : buyerScene
        ? t("buyerSubtitle")
        : lockScene
          ? t("lockSubtitle")
          : moreScene
            ? t("moreSubtitle", KIT_PERK_VALUES)
            : t("modalSubtitle");

  // 「你的季型 + 已经露出的颜色 + 还有几个在等你」：解锁时用这份报告，额度用完时用浏览器里记着的上次结果（买过的人不用再劝）
  const teaserSlug: SeasonSlug | null = lockScene
    ? unlockReport && isSeasonSlug(unlockReport.season)
      ? unlockReport.season
      : null
    : moreScene && !hasPurchased
      ? readStoredSeason()
      : null;
  const teaserPalette = teaserSlug ? seasonPalette(teaserSlug) : null;
  const teaserName = teaserSlug ? reportMessages?.seasons[teaserSlug]?.name : undefined;
  const teaser =
    teaserPalette && teaserName
      ? {
          name: teaserName,
          headline: lockScene && unlockReport ? proseFor(unlockReport, reportLang)?.headline : undefined,
          // 锁定的报告只免费露出 3 个推荐色（按这个人的评分排好的前 3 个，和后端 LOCKED_FREE_COLORS、色彩试穿一致）；
          // 额度用完那一档展示的是上次结果，用报告页记下的那 3 个，和用户当时看到的是同一批
          revealed: revealedColorIndexes(
            lockScene && unlockReport ? unlockReport : { free_colors: teaserSlug ? readStoredColors(teaserSlug) : undefined },
            teaserPalette.bestColors.length,
          ).map((index) => teaserPalette.bestColors[index].hex),
          // 还没揭晓的推荐色个数：和报告里「锁定色点」同一个画法，让人一眼看到「还有这么多在等我」
          hiddenCount: Math.max(0, teaserPalette.bestColors.length - FREE_COLOR_COUNT),
        }
      : null;
  // 三句「用上之后的感觉」：只给买积分的弹窗放。买色彩报告的弹窗里，这几句和下面的权益说的是同一件事，
  // 还会把商品挤出桌面首屏，所以不放
  const emoKeys = creditsScene ? (["creditsEmo1", "creditsEmo2", "creditsEmo3"] as const) : null;

  const handleCheckout = async (product: ProductKey, confirmedInApp = false, email?: string, placement?: "sticky") => {
    // 「保存购买」步骤里点继续会再调一次本函数，这次不重复记点击；placement 区分是不是从手机吸底条点的
    if (!confirmedInApp) trackEvent("pricing_modal_cta_clicked", { product, source, ...(placement ? { placement } : {}) });
    const inApp = detectInAppBrowser();
    if (inApp && !confirmedInApp) {
      trackEvent("inapp_checkout_warned", { product, source, app: inApp });
      setInAppWarnProduct(product);
      return;
    }
    setInAppWarnProduct(null);
    setLoading(product);
    setError(false);
    try {
      await startCheckout({
        product,
        source: `pricing_modal:${source}`,
        locale,
        ...(email ? { email } : {}),
        packBefore: packCredits,
        reportBefore: reportCredits,
        ...(unlockTaskId ? { unlockTaskId } : {}),
        ...(openTaskId ? { openTaskId } : {}),
        onRestore: () => setLoading(null),
      });
      // 成功后页面会整页跳转到支付页，保持 loading 状态
    } catch {
      setError(true);
      setLoading(null);
    }
  };

  // 补差价：升级场景里只买过单份的人买升级包（内容和套装一样，价格是套装减去已付的单份），其余人仍买套装全价
  const topupOffer = upgradeScene && UPGRADE_TOPUP_ENABLED && upgradeTopup;
  const kitProduct: ProductKey = topupOffer ? "upgrade" : "kit";
  const kitCardPrice = topupOffer ? money("upgrade") : kitPrice;

  // 低价入口：只解锁这一份报告的文字内容和色彩试穿，完整 Lookbook 留给套装
  // 桌面上和套装卡左右并排（两张卡等高，按钮对齐在卡片底部）；手机上单份在上、套装在下
  const singleCard = (
    <div
      className={`relative flex h-full flex-col rounded-xl bg-card ${
        singlePrimary ? "border-2 border-primary p-5 shadow-md" : "border border-primary/40 p-4 shadow-sm"
      }`}
    >
      {singlePrimary && (
        <span className="absolute -top-3 left-5 whitespace-nowrap rounded-full bg-primary px-3 py-0.5 text-xs font-bold text-white">
          {t("cardBadgeStart")}
        </span>
      )}
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={singlePrimary ? "text-lg font-bold" : "text-base font-bold"}>{t("singleName")}</h3>
        <p className={singlePrimary ? "text-3xl font-bold text-primary" : "text-2xl font-bold text-primary"}>{singlePrice}</p>
      </div>
      <ul className="mt-2 space-y-1">
        {(["singleItem1", "singleItem2", "singleItem3", "singleItem4"] as const).map((key) => (
          <ModalFeature key={key} text={t(key, { bonus: SINGLE_BONUS_CREDITS })} />
        ))}
      </ul>
      <div className="mt-auto pt-3">
        <button
          data-buy-cta="single"
          onClick={() => handleCheckout("single")}
          disabled={loading !== null}
          className="min-h-12 w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white shadow-md shadow-primary/25 transition hover:bg-primary-dark disabled:opacity-50"
        >
          {loading === "single" ? <LoadingDots /> : t("singleCta", { price: singlePrice })}
        </button>
      </div>
    </div>
  );

  // 套装按钮的文案：升级 / 单份和套装同屏 / 其余场景各有各的说法（卡片里的按钮和手机吸底条共用）
  const kitCtaLabel = upgradeScene
    ? t("upgradeCta", { price: kitCardPrice })
    : lockScene && !singleOffer
      ? // 单份和套装两张卡同屏时，套装按钮写「买套装」：避免两个按钮都是「揭晓我的…」，只差价格，让人分不清买的是什么
        t("ctaLock", { price: kitPrice })
      : t("cta", { price: kitPrice });
  // 弹窗里只列最能和单份拉开差距的 4 条（完整报告、效果挑选、每个造型上脸、10 积分）；
  // 免费重测（perk6）已经在按钮下面单独强调了，列表里不重复，PDF / 扫一扫等在 /pricing 页能看到全部
  const modalPerks = KIT_PERKS_BY_PRIORITY.filter((key) => key !== "perk6").slice(0, 4);

  const kitCard = (
    <div
      className={`relative flex h-full flex-col rounded-xl bg-card ${
        singlePrimary ? "border border-primary/40 p-4 shadow-sm" : "border-2 border-primary p-5 shadow-md"
      }`}
    >
      {/* 单份是主选项时，套装的徽标降成描边小标签（只讲「一次性付费」），不再和单份抢「最划算」 */}
      <span
        className={`absolute -top-3 left-5 whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-bold ${
          singlePrimary ? "border border-primary/40 bg-card text-primary" : "bg-primary text-white"
        }`}
      >
        {singlePrimary ? t("cardBadge") : singleOffer ? t("cardBadgeBest") : upgradeScene ? t("upgradeBadge") : t("cardBadge")}
      </span>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={singlePrimary ? "text-base font-bold" : "text-lg font-bold"}>{t("cardName")}</h3>
        <p className={singlePrimary ? "text-2xl font-bold text-primary" : "text-3xl font-bold text-primary"}>{kitCardPrice}</p>
      </div>
      {/* 价格锚点：线下一次专业色彩咨询的行情，让这个价格显得是「划算的那一档」；补差价时改成说清「已付的钱算进去了」 */}
      <div className="mt-1 flex flex-col gap-0.5 text-xs text-muted-foreground sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        {(topupOffer || !showInside) && (
          <p className={topupOffer ? "font-medium text-primary" : "italic"}>
            {topupOffer ? t("upgradeDiffNote", { paid: singlePrice, kit: kitPrice }) : t("priceAnchor")}
          </p>
        )}
        <p className="sm:shrink-0 sm:text-right">{t("cardNoSub")}</p>
      </div>
      <ul className="mt-3 space-y-1.5">
        {modalPerks.map((key) => (
          <ModalFeature key={key} text={t(key, KIT_PERK_VALUES)} />
        ))}
      </ul>
      <div className="mt-auto pt-4">
        <button
          data-buy-cta="kit"
          onClick={() => handleCheckout(kitProduct)}
          disabled={loading !== null}
          className={`min-h-12 w-full rounded-full py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
            singlePrimary
              ? "border border-primary bg-card text-primary hover:bg-primary/5"
              : "bg-primary text-white shadow-md shadow-primary/25 hover:bg-primary-dark"
          }`}
        >
          {loading === kitProduct ? <LoadingDots /> : kitCtaLabel}
        </button>
        {/* 按钮正下方打消最后一点犹豫：不订阅，对结果没把握还能免费重测 */}
        <p className="mt-2 text-center text-xs leading-snug text-muted-foreground">{t("ctaAssure", KIT_PERK_VALUES)}</p>
      </div>
    </div>
  );

  // 积分加购包：任何人都能买（试戴图每套 1 积分）；不能用来解锁色彩报告
  // 买积分的场景（试戴 / 解锁结果图 / 开始分析）：大字讲「每个造型约多少钱」，因为一个造型就是 1 积分；
  // 但真实的扣款额（整包 10 积分的总价）写在按钮上，按钮下面再用正常颜色的一行字说清「一次性付多少、得到多少」，不藏、不缩成灰字
  const addonCard = (
    <div className="relative rounded-xl border-2 border-primary bg-card p-5 shadow-md">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-bold">{creditsScene ? t("creditsLookName") : t("addonTitle", { credits: ADDON_CREDITS })}</h3>
        {creditsScene ? (
          <p className="whitespace-nowrap text-primary">
            <span className="mr-1 text-xs font-medium text-muted-foreground">{t("creditsAbout")}</span>
            <span className="text-3xl font-bold">{perCredit}</span>
          </p>
        ) : (
          <p className="text-3xl font-bold text-primary">{addonPrice}</p>
        )}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{t("addonDesc")}</p>
      <button
        onClick={() => handleCheckout("addon")}
        disabled={loading !== null}
        className="mt-4 min-h-12 w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50"
      >
        {loading === "addon" ? <LoadingDots /> : t("addonCta", { credits: ADDON_CREDITS, price: addonPrice })}
      </button>
      {creditsScene && <p className="mt-2 text-center text-xs leading-snug text-foreground/80">{t("creditsChargeNote", creditsText)}</p>}
    </div>
  );

  // 买积分的两档并排：入门包（总价最低，接住「$4.99 觉得贵」的人）+ 加购包（每个积分更便宜，打「更划算」标）。
  // 每个事实只说一次：整包「多少钱得多少积分」只在按钮上写（那才是真正扣的钱）；卡片上的大字是「每个积分」的单价，
  // 数字和单位写在同一句里（「$0.50 每个积分」），不再用浮在一边的「约」——那样会被读成整包价格；
  // 「一次性付费 / 没有订阅 / 积分不过期」两张卡共用卡片下面的一行。卡片里没有会换行的小字，两张卡等高、按钮对齐
  const ladderCard = (product: "starter" | "addon") => {
    const starter = product === "starter";
    const credits = starter ? STARTER_CREDITS : ADDON_CREDITS;
    const price = starter ? starterPrice : addonPrice;
    const per = starter ? money("starter:perCredit") : perCredit;
    return (
      <div
        className={`relative flex h-full flex-col rounded-xl bg-card p-4 ${
          starter ? "border border-primary/40 shadow-sm" : "border-2 border-primary shadow-md"
        }`}
      >
        {!starter && (
          <span className="absolute -top-3 left-4 whitespace-nowrap rounded-full bg-primary px-3 py-0.5 text-xs font-bold text-white">
            {t("ladderBadge")}
          </span>
        )}
        <p className="text-sm font-medium text-muted-foreground">
          {t.rich("ladderPerCredit", {
            price: per,
            big: (chunks) => <span className="align-baseline text-3xl font-bold text-primary">{chunks}</span>,
          })}
        </p>
        <button
          onClick={() => handleCheckout(product)}
          disabled={loading !== null}
          className="mt-4 min-h-12 w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50"
        >
          {loading === product ? <LoadingDots /> : t("addonCta", { credits, price })}
        </button>
      </div>
    );
  };
  // gap-y-5：加购包卡片顶上的「更划算」小标签悬在卡片外，给它留出空间，不贴着上一张卡
  const creditsLadder = (
    <div>
      <div className="grid gap-y-5 sm:grid-cols-2 sm:gap-x-4">
        {ladderCard("starter")}
        {ladderCard("addon")}
      </div>
      <p className="mt-3 text-center text-xs leading-snug text-foreground/80">{t("ladderNote")}</p>
    </div>
  );

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      className="fixed inset-0 z-[200] flex items-end justify-center outline-none sm:items-center sm:p-4"
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      {/* 手机上是贴底的抽屉（拇指够得到购买按钮），桌面保持居中弹窗；用 dvh 避开 iOS 地址栏伸缩造成的裁切。
          桌面上单份 + 套装两张卡左右并排，弹窗放宽到 3xl，两个购买按钮才进得了首屏。
          外层不滚动：关闭按钮和手机吸底购买条固定在外层，只有中间的内容区滚动 */}
      <div
        className={`relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-background shadow-2xl sm:max-h-[90dvh] sm:rounded-2xl ${
          singleOffer ? "sm:max-w-3xl" : ""
        }`}
      >
        <button
          onClick={handleClose}
          aria-label={tCommon("close")}
          className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-background/70 text-muted-foreground backdrop-blur transition hover:bg-muted hover:text-foreground sm:right-3 sm:top-3"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
          {isLockSource && previewUrl ? (
            <div className="flex items-center gap-4 pr-8 text-left">
              {/* 预览图本身已经是服务端打码的，这里只是让用户确认「买的就是这份报告」 */}
              <img src={previewUrl} alt="" className="h-24 w-[72px] shrink-0 rounded-lg border border-border object-cover object-top shadow-sm" />
              <div className="min-w-0">
                <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
              </div>
            </div>
          ) : (
            <div className="px-8 text-center">
              <h2 className="text-2xl font-bold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            </div>
          )}

          {teaser && (
            <UnlockTeaser
              lang={locale}
              label={t("lockSeasonLabel")}
              name={teaser.name}
              headline={teaser.headline}
              revealed={teaser.revealed}
              hiddenCount={teaser.hiddenCount}
              moreText={t("lockPaletteMore")}
            />
          )}

          {emoKeys && (
            <ul className="mt-5 space-y-2">
              {emoKeys.map((key) => (
                <li key={key} className="flex items-start gap-2.5 text-sm leading-snug text-foreground/85">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-primary" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                    <path d="M9.653 16.915l-.005-.003-.019-.01a20.759 20.759 0 01-1.162-.682 22.045 22.045 0 01-2.582-1.9C4.045 12.733 2 10.352 2 7.5a4.5 4.5 0 018-2.828A4.5 4.5 0 0118 7.5c0 2.852-2.044 5.233-3.885 6.82a22.049 22.049 0 01-3.744 2.582l-.019.01-.005.003h-.002a.739.739 0 01-.69.001l-.002-.001z" />
                  </svg>
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          )}

          <InAppBrowserNotice className="mt-3" />

          {/* 商品卡紧跟在标题 / 季型预览后面：价格和购买按钮先进首屏，「还有什么」的清单放在它们下面 */}
          <div className="mt-5">
            {buyerFirst ? (starterOffer ? creditsLadder : addonCard) : singleOffer ? (
              <div className="grid gap-y-5 sm:grid-cols-2 sm:gap-x-4">
                {singleCard}
                {kitCard}
              </div>
            ) : (
              kitCard
            )}
            {/* 老顾客：套装退到下面一行 */}
            {buyerFirst && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
                <div className="min-w-0">
                  <h3 className="text-base font-bold">{t("cardName")}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t(intent === "credits" ? "creditsKitDesc" : "buyerKitDesc")}</p>
                </div>
                <button
                  onClick={() => handleCheckout("kit")}
                  disabled={loading !== null}
                  className="min-h-11 shrink-0 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted disabled:opacity-50"
                >
                  {loading === "kit" ? <LoadingDots /> : kitPrice}
                </button>
              </div>
            )}
          </div>

          {/* 支付信任信息：离购买按钮最近的地方说清「怎么付、安不安全」 */}
          <PaymentTrust className="mt-4" />

          {inAppWarnProduct && (
            <InAppCheckoutEmailStep onContinue={(email) => handleCheckout(inAppWarnProduct, true, email)} />
          )}

          {error && (
            <p role="alert" className="mt-4 text-center text-sm text-red-500">
              {tPricing("checkoutError")}
            </p>
          )}

          {/* 要买色彩报告的人：把锁在后面的东西逐项说清楚，再放价格锚点。放在商品卡下面，不挡在价格前面 */}
          {showInside && (
            <div className="mt-5 rounded-xl border border-border bg-card/60 px-3.5 py-3">
              <p className="text-xs font-semibold leading-snug text-foreground">{t("insideTitle")}</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {insideKeys.map((key) => (
                  <li key={key} className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs leading-snug text-foreground/90">
                    <svg className="h-3 w-3 shrink-0 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <rect x="5" y="11" width="14" height="9" rx="2" />
                      <path strokeLinecap="round" d="M8 11V8a4 4 0 018 0v3" />
                    </svg>
                    {t(key)}
                  </li>
                ))}
              </ul>
              {/* 价格锚点：线下一次专业色彩咨询的行情，和首页的说法一致 */}
              <p className="mt-2 text-xs italic leading-snug text-muted-foreground">{t("priceAnchor")}</p>
            </div>
          )}

          {/* 底部只留一行 AI 提示：「不订阅」已经在价格旁边说过，完整的模型来源说明在 /pricing 页 */}
          <p className="mt-3 text-center text-[11px] leading-snug text-muted-foreground/80">{tCommon("aiGeneratedNote")}</p>
        </div>

        {/* 手机吸底的套装购买条：卡片里的按钮都滚出屏幕后才出现，随时能下单；只在卖套装的场景放，买积分的弹窗一屏就放得下 */}
        {!buyerFirst && ctaOutOfView && (
          <div className="shrink-0 border-t border-border bg-background/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur sm:hidden">
            {/* 单份是主选项时，吸底条也买单份，和首屏的主按钮一致 */}
            <button
              onClick={() => handleCheckout(singlePrimary ? "single" : kitProduct, false, undefined, "sticky")}
              disabled={loading !== null}
              className="min-h-12 w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white shadow-md shadow-primary/25 transition hover:bg-primary-dark disabled:opacity-50"
            >
              {loading === (singlePrimary ? "single" : kitProduct) ? <LoadingDots /> : singlePrimary ? t("singleCta", { price: singlePrice }) : kitCtaLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 「你的结果就差一步」预览卡：她的季型名 + 她的推荐色（都是报告里免费显示的真实数据）+ 一句点明还没打开的内容。
 */
function UnlockTeaser({
  lang,
  label,
  name,
  headline,
  revealed,
  hiddenCount,
  moreText,
}: {
  lang: string;
  label: string;
  name: string;
  headline?: string;
  revealed: string[];
  hiddenCount: number;
  moreText: string;
}) {
  return (
    // report-root 只为让衬线字体的 CJK 回落按语言生效；不放标题标签，避免被报告的标题样式覆盖
    <div
      lang={lang}
      className="report-root mt-4 rounded-xl border border-gold/40 bg-gradient-to-br from-white via-white to-primary/10 px-4 py-3 text-center shadow-sm"
    >
      <p className="rp-label">{label}</p>
      <p className="report-serif mt-1 text-2xl font-semibold italic leading-tight sm:text-[1.7rem]">{name}</p>
      {headline && <p className="report-serif mx-auto mt-1.5 max-w-sm text-[13px] italic leading-snug text-muted-foreground">{headline}</p>}
      <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden>
        {revealed.map((hex, i) => (
          <span key={`${hex}-${i}`} className="h-6 w-6 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.25),inset_0_0_0_1px_rgba(0,0,0,0.07)]" style={{ background: hex }} />
        ))}
        {/* 还没揭晓的颜色：灰底小锁，比已揭晓的略小，手机上 10 个也能排在一行 */}
        {Array.from({ length: hiddenCount }, (_, i) => (
          <span key={`hidden-${i}`} className="flex h-5 w-5 items-center justify-center rounded-full bg-foreground/[0.07] text-gold-deep">
            <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path strokeLinecap="round" d="M8 11V8a4 4 0 018 0v3" />
            </svg>
          </span>
        ))}
      </div>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <svg className="h-3.5 w-3.5 shrink-0 text-gold-deep" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
          <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
        </svg>
        <span>{moreText}</span>
      </p>
    </div>
  );
}

function ModalFeature({ text, className = "" }: { text: string; className?: string }) {
  return (
    <li className={`flex items-center gap-1.5 text-xs text-muted-foreground ${className}`}>
      <svg className="h-3.5 w-3.5 shrink-0 text-primary" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
      </svg>
      {text}
    </li>
  );
}

function LoadingDots() {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
    </span>
  );
}
