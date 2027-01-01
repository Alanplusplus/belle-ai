import type { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PricedFill } from "@/components/PricedFill";
import {
  ADDON_CREDITS,
  KIT_CREDITS,
  KIT_RETEST_DAYS,
  SCAN_FREE_DAILY,
  SCAN_PACK_DAILY,
  SINGLE_BONUS_CREDITS,
  SINGLE_UNLOCK_ENABLED,
} from "@/lib/constants";
import { resolvePrice, type PriceSpec } from "@/lib/currency";
import { fillTemplate } from "@/lib/fill-template";

type Translator = ReturnType<typeof useTranslations>;

/** 仅用于公开页面的说明，不代表可直接购买的商品。单份资格仍由报告内的购买流程判断。 */
export function pricingFacts(locale: string, guide: Translator, kit: Translator) {
  const free = kit("freeItem1");
  const single = SINGLE_UNLOCK_ENABLED ? guide.raw("singleOption") as string : "";
  const compact = [
    SINGLE_UNLOCK_ENABLED && guide.raw("singleShort"),
    `${kit("cardName")} {kit}`,
  ].filter(Boolean).join(" · ");
  const summary = [free, single, guide.raw("kitOption"), guide.raw("addonOption")].filter(Boolean).join(" ");

  const prices: Record<string, PriceSpec> = { kit: "kit", addon: "addon" };
  if (SINGLE_UNLOCK_ENABLED) prices.single = "single";
  const values = {
    ...(SINGLE_UNLOCK_ENABLED && { bonus: SINGLE_BONUS_CREDITS }),
    kitCredits: KIT_CREDITS,
    credits: ADDON_CREDITS,
    days: KIT_RETEST_DAYS,
    freeScans: SCAN_FREE_DAILY,
    kitScans: SCAN_PACK_DAILY,
  };
  // JSON-LD 和静态 HTML 都按页面语言格式化 USD；水合后正文随访客所在国家切换币种。
  const usd = Object.fromEntries(Object.entries(prices).map(([key, spec]) => [key, resolvePrice("USD", spec, locale)]));
  const plain = (template: string) => fillTemplate(template, { ...values, ...usd });
  const render = (template: string) => template.includes("{")
    ? <PricedFill template={template} prices={prices} values={values} />
    : template;

  return { free, single, compact, summary, plain, render };
}

export async function getPricingFacts(locale: string) {
  const guide = await getTranslations({ locale, namespace: "pricingGuide" });
  const kit = await getTranslations({ locale, namespace: "kit" });
  return pricingFacts(locale, guide, kit);
}

export async function PricingSummary({ locale }: { locale: string }) {
  const pricing = await getPricingFacts(locale);
  return pricing.render(pricing.summary);
}
