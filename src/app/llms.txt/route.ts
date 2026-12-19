import { getAllPosts } from "@/lib/blog";
import { ADDON_CREDITS, CREDIT_PACKS, KIT_RETEST_DAYS, SITE_URL } from "@/lib/constants";
import { SEASON_PALETTES, SEASON_SLUGS } from "@/lib/color-palette-data";
import { VS_SLUGS } from "@/lib/vs";
import { routing } from "@/i18n/routing";

/**
 * /llms.txt —— 给大模型和 AI 搜索抓取用的站点导览（https://llmstxt.org 约定的 Markdown 格式）。
 * 之前这个路径会被 [locale] 吞掉并返回 500；这里显式声明，内容从站点数据实时生成，不会和页面脱节。
 */

// 与 messages 里 vs.<slug>.name 保持一致（页面标题的叫法）
const COMPARISON_LABELS: Record<(typeof VS_SLUGS)[number], string> = {
  dressika: "Belle AI vs Dressika",
  colorwise: "Belle AI vs Colorwise",
  "professional-stylist": "Belle AI vs a professional color stylist",
  mycoloranalysis: "Belle AI vs MyColorAnalysis AI",
  "color-analysis-app": "Belle AI vs a typical color analysis app",
  palettehunt: "Belle AI vs Palette Hunt",
};

function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function GET() {
  const lines: string[] = [];

  lines.push("# Belle AI");
  lines.push("");
  lines.push(
    "> Belle AI (aicoloranalysis.io) is an AI personal color analysis service. From one selfie it estimates your skin undertone and your 12-season color palette, and also offers makeup, face shape, hair color, outfit color and glasses recommendations. It is free to try in the browser, and the site is published in 9 languages.",
  );
  lines.push("");
  lines.push(
    "Important limits: the analysis is performed by general-purpose third-party AI models (Google Gemini for analysis, OpenAI GPT Image for AI preview images) guided by our own prompts; we do not train a custom model. Results are an AI visual judgment, not a measurement, and are affected by lighting, camera and makeup, so they can differ from an in-person draping session.",
  );
  lines.push("");

  lines.push("## Core pages");
  lines.push("");
  lines.push(`- [Try the free AI color analysis](${SITE_URL}/try): upload a selfie and get a 12-season palette in about 60 seconds`);
  lines.push(`- [Personal color analysis](${SITE_URL}/personal-color-analysis): what the analysis covers and how it works`);
  lines.push(`- [Makeup analysis](${SITE_URL}/makeup-analysis): lip, blush, eyeshadow and foundation recommendations`);
  lines.push(`- [Face shape analysis](${SITE_URL}/face-shape-analysis): face shape with hairstyle and glasses guidance`);
  lines.push(`- [About Belle AI](${SITE_URL}/about): who we are, how the technology works and its limits`);
  lines.push(`- [Lydia He, Co-Founder of Belle AI](${SITE_URL}/author/lydia-he): author of the guides on this site; background and how to reach her`);
  lines.push(`- [Press kit](${SITE_URL}/press): boilerplate, key facts, logos and contact`);
  lines.push(`- [How accurate is AI color analysis?](${SITE_URL}/ai-color-analysis-accuracy): how Belle AI works, why we publish no accuracy percentage, what changes the result and when to see a human analyst`);
  lines.push(
    `- [Pricing](${SITE_URL}/pricing): the AI preview and the small tools are free; the full report, PDF/poster export, try-on board and a free ${KIT_RETEST_DAYS}-day re-test come in one Color Kit for a one-time $${CREDIT_PACKS.kit.price} (no subscription, no auto-renewal). A $${CREDIT_PACKS.addon.price} credit pack (${ADDON_CREDITS} credits) pays for result photos of the other analyses and cannot unlock a color report. The page also says who the Kit is and is not for, lists the limits and answers common pricing questions`,
  );
  lines.push("");

  lines.push("## Other analyses and tools");
  lines.push("");
  lines.push(`- [Scan before you buy](${SITE_URL}/scan): photograph a clothing, accessory or makeup item and see whether its colors suit your season palette`);
  lines.push(`- [Hair color analysis](${SITE_URL}/hair-color-analysis): preview which hair colors suit your skin tone and face shape`);
  lines.push(`- [Outfit color analysis](${SITE_URL}/outfit-color-analysis): which clothing colors brighten your complexion and which wash you out`);
  lines.push(`- [Glasses recommendation](${SITE_URL}/glasses-analysis): frame shapes and sunglasses styles for your face shape`);
  lines.push(`- [Occasion makeup](${SITE_URL}/occasion-makeup): makeup looks for date night, interviews, weddings and other events`);
  lines.push(`- [Jewelry and accessory guide](${SITE_URL}/jewelry-analysis): metals, gemstones and earring styles for your skin tone and face shape`);
  lines.push(`- [Seasonal outfits](${SITE_URL}/seasonal-outfits): four outfits, one per season, in the colors that suit you, plus an 8-piece capsule wardrobe list`);
  lines.push(`- [Holiday looks](${SITE_URL}/holiday-outfits): Christmas, New Year's Eve, Lunar New Year and Valentine's outfit, hair and makeup in shades that suit your undertone`);
  lines.push(`- [Fashion aesthetic quiz](${SITE_URL}/aesthetic-quiz): the four fashion aesthetics that suit you most, styled on your own selfie`);
  lines.push(`- [Glow-up report](${SITE_URL}/glow-up-report): a before-and-after on your own photo with changes to hair color, makeup, top and accessory`);
  lines.push(`- [Style personality](${SITE_URL}/style-personality): your style archetype with personalized recommendations`);
  lines.push(`- [Celebrity match](${SITE_URL}/celebrity-match): celebrities who share your color season`);
  lines.push(`- [Style lookbooks](${SITE_URL}/lookbook): outfit, makeup and hair inspiration boards for all 12 seasons`);
  lines.push(`- [Before and after transformations](${SITE_URL}/transformations): example results of color, makeup and hair changes`);
  lines.push(`- [Visual style guides](${SITE_URL}/guides): quick-reference guides for color seasons, face shapes and hair color`);
  lines.push("");

  lines.push("## Free tools");
  lines.push("");
  lines.push(`- [Color season quiz](${SITE_URL}/tools/color-quiz): find your seasonal color type by answering questions`);
  lines.push(`- [Undertone test](${SITE_URL}/tools/undertone-test): warm, cool, neutral or olive undertone`);
  lines.push(`- [Image color picker](${SITE_URL}/tools/image-color-picker): pick colors from any photo and check each one against your 12-season palette, in the browser with no upload`);
  lines.push(`- [Face shape quiz](${SITE_URL}/tools/face-shape-quiz)`);
  lines.push(`- [Embed the quizzes on your site](${SITE_URL}/tools/embed): free iframe embeds of the three quizzes in 9 languages, no signup`);
  lines.push("");

  lines.push("## 12-season color palettes");
  lines.push("");
  lines.push("Each page lists the best colors with hex codes, colors to avoid, neutrals, makeup, hair and jewelry guidance.");
  lines.push(`Free downloadable palette cards (PNG, free to use with credit to Belle AI) for all 12 seasons: ${SITE_URL}/color-palette`);
  lines.push("");
  for (const slug of SEASON_SLUGS) {
    const season = SEASON_PALETTES[slug];
    lines.push(`- [${season.name} color palette](${SITE_URL}/color-palette/${slug}): ${oneLine(season.tagline)}`);
  }
  lines.push("");

  lines.push("## Comparisons");
  lines.push("");
  for (const slug of VS_SLUGS) {
    lines.push(`- [${COMPARISON_LABELS[slug]}](${SITE_URL}/vs/${slug})`);
  }
  lines.push("");

  const posts = getAllPosts(routing.defaultLocale)
    .slice()
    .sort((a, b) => (b.updated || b.date).localeCompare(a.updated || a.date));
  lines.push("## Guides and articles (English)");
  lines.push("");
  for (const post of posts) {
    lines.push(`- [${oneLine(post.title)}](${SITE_URL}/blog/${post.slug}): ${oneLine(post.description)}`);
  }
  lines.push("");

  // 日本語ページ：日本の検索語（パーソナルカラー診断 / イエベ・ブルベ / カメラ・写真）に対応するページを日本語で案内する
  lines.push("## Japanese pages (日本語)");
  lines.push("");
  lines.push(
    "Japanese-language pages for the Japanese search terms. パーソナルカラー診断 = personal color analysis; イエベ (yellow base) / ブルベ (blue base) = warm / cool undertone; 4シーズン / 12タイプ = the 4-season / 12-season systems. Belle AI uses the 12-type system.",
  );
  lines.push("");
  lines.push(
    "AIによる見た目の判断であり、測定値ではありません。光・カメラ・メイクで結果が変わり、対面のサロン診断と異なることがあります。写真は診断レポートの作成のためだけに使い、AIの学習・販売・広告には使いません。履歴からいつでも削除できます。",
  );
  lines.push("");
  lines.push(`- [AIパーソナルカラー診断（ホーム）](${SITE_URL}/ja): 写真1枚でイエベ・ブルベと12タイプ（春夏秋冬）を約60秒で判定する無料の診断`);
  lines.push(`- [パーソナルカラー診断（12タイプ）](${SITE_URL}/ja/personal-color-analysis): AI・セルフ・サロン診断の違い、料金の目安、12タイプと16タイプの違い`);
  lines.push(`- [パーソナルカラー診断カメラ](${SITE_URL}/ja/personal-color-camera): スマホのカメラ・写真1枚で診断する手順、撮り方、写真の取り扱い`);
  lines.push(`- [パーソナルカラーとは？イエベ・ブルベの違いと見分け方](${SITE_URL}/ja/color-analysis): イエベ・ブルベ、4シーズン、12タイプ、16タイプの解説`);
  lines.push(`- [イエベ・ブルベ診断（無料4問）](${SITE_URL}/ja/tools/undertone-test): 写真なしで肌の色味（イエベ・ブルベ）をチェック`);
  lines.push(`- [パーソナルカラーのセルフ診断（無料8問）](${SITE_URL}/ja/tools/color-quiz): 自分で春夏秋冬タイプを調べる`);
  lines.push(`- [12タイプのカラーパレット](${SITE_URL}/ja/color-palette): 似合う色・避けたい色・メイクとヘアの目安`);
  lines.push("");

  lines.push("## Optional");
  lines.push("");
  lines.push(`- [Sitemap](${SITE_URL}/sitemap.xml)`);
  lines.push(`- [Blog RSS feed](${SITE_URL}/feed.xml)`);
  lines.push(
    `- Other languages are served under a path prefix: ${routing.locales
      .filter((l) => l !== routing.defaultLocale)
      .map((l) => `/${l}`)
      .join(", ")}. English has no prefix.`,
  );
  lines.push("- Contact: support@aicoloranalysis.io");
  lines.push("");

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
