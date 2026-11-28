import { cdn } from "./cdn";
import { SEASON_PALETTES } from "./color-palette-data";
import { LOOKBOOK_DRIP_PAGE_LIMIT, getDripItems } from "./lookbook-drip";

export interface LookbookImage {
  src: string;
  alt: string;
  /** Image filename without extension, used as key for original URL lookup */
  key: string;
}

export interface LookbookSection {
  title: string;
  description: string;
  images: LookbookImage[];
}

export interface LookbookEntry {
  slug: string;
  seasonName: string;
  heroDescription: string;
  sections: LookbookSection[];
}

/** 该季型 Lookbook 图片所在目录（CDN 绝对地址；文件在 OSS 的 images/lookbook/<季型>/ 下） */
function seasonImages(slug: string): string {
  return cdn(`/images/lookbook/${slug}`);
}

function buildLookbook(slug: string): LookbookEntry {
  const season = SEASON_PALETTES[slug];
  if (!season) throw new Error(`Unknown season: ${slug}`);

  const name = season.name.split(" (")[0];

  return {
    slug,
    seasonName: name,
    heroDescription: `Visual inspiration board for ${name} color season. Discover outfit ideas, makeup looks, hair color references, and accessory pairings curated for your palette.`,
    sections: [
      {
        title: "Color Palette Swatches",
        description: `The signature ${name} palette — ${season.characteristics.undertone.toLowerCase()} undertone with ${season.characteristics.depth.toLowerCase()} depth and ${season.characteristics.chroma.toLowerCase()} chroma.`,
        images: season.bestColors.slice(0, 5).map((c, i) => ({
          src: `${seasonImages(slug)}/palette-${i + 1}.webp`,
          alt: `${name} palette swatch: ${c.name} (${c.hex})`,
          key: `palette-${i + 1}`,
        })),
      },
      {
        title: "Outfit Inspiration",
        description: `Wardrobe ideas built around ${name} colors. ${season.fashionTips[0]}`,
        images: [
          { src: `${seasonImages(slug)}/outfit-casual.webp`, alt: `${name} casual outfit in ${season.bestColors[0].name.toLowerCase()} and ${season.neutrals[0].name.toLowerCase()}`, key: "outfit-casual" },
          { src: `${seasonImages(slug)}/outfit-work.webp`, alt: `${name} workwear look featuring ${season.bestColors[1].name.toLowerCase()} tones`, key: "outfit-work" },
          { src: `${seasonImages(slug)}/outfit-evening.webp`, alt: `${name} evening outfit with ${season.bestColors[2].name.toLowerCase()} accents`, key: "outfit-evening" },
        ],
      },
      {
        title: "Makeup Looks",
        description: `Flattering makeup combinations for ${name}: ${season.makeup.lips.split(",")[0]} lips paired with ${season.makeup.eyes.split(",")[0]} eyeshadow.`,
        images: [
          { src: `${seasonImages(slug)}/makeup-everyday.webp`, alt: `${name} everyday makeup — ${season.makeup.blush.split(",")[0]} blush with ${season.makeup.lips.split(",")[0]} lip`, key: "makeup-everyday" },
          { src: `${seasonImages(slug)}/makeup-glam.webp`, alt: `${name} glam makeup look — ${season.makeup.eyes.split(",")[0]} smoky eye with bold lip`, key: "makeup-glam" },
          { src: `${seasonImages(slug)}/makeup-natural.webp`, alt: `${name} natural makeup — subtle ${season.makeup.blush.split(",")[0]} glow`, key: "makeup-natural" },
        ],
      },
      {
        title: "Hair Color Ideas",
        description: `Best hair colors for ${name}: ${season.hairColors.slice(0, 3).join(", ")}.`,
        images: [
          ...season.hairColors.slice(0, 3).map((color, i) => ({
            src: `${seasonImages(slug)}/hair-${i + 1}.webp`,
            alt: `${name} hair color inspiration: ${color}`,
            key: `hair-${i + 1}`,
          })),
          // 每日补货的发色图（见 lookbook-drip.ts），只展示最新的若干张
          ...getDripItems(slug)
            .slice(-LOOKBOOK_DRIP_PAGE_LIMIT)
            .map((item) => ({
              src: `${seasonImages(slug)}/${item.key}.webp`,
              alt: item.alt,
              key: item.key,
            })),
        ],
      },
      {
        title: "Jewelry & Accessories",
        description: `${name} metals and stones: ${season.jewelry}.`,
        images: [
          { src: `${seasonImages(slug)}/jewelry-1.webp`, alt: `${name} jewelry — ${season.jewelry.split(",")[0]} pieces`, key: "jewelry-1" },
          { src: `${seasonImages(slug)}/jewelry-2.webp`, alt: `${name} accessories — ${season.jewelry.split(",").slice(1, 3).join(" and ").trim()} accents`, key: "jewelry-2" },
        ],
      },
      {
        title: "Colors to Avoid",
        description: `These colors clash with ${name} coloring and should be minimized.`,
        images: season.avoidColors.slice(0, 3).map((c, i) => ({
          src: `${seasonImages(slug)}/avoid-${i + 1}.webp`,
          alt: `${name} color to avoid: ${c.name} (${c.hex})`,
          key: `avoid-${i + 1}`,
        })),
      },
    ],
  };
}

/**
 * 自动同步到 Pinterest 的 Lookbook 图片类型（按 img.key 前缀判断）。
 *
 * 依据 2026-09-22 ~ 10-22 的 Pinterest 数据：发色（hair）、妆容（makeup）、穿搭（outfit）贡献了
 * Top 50 Pin 的绝大部分曝光；色卡（palette）、避雷色（avoid）、首饰（jewelry）共 120 张，几乎没有曝光。
 * 网站页面照常展示全部图片，只有 RSS（Pinterest 自动发 Pin 的来源）不再输出后三类。
 *
 * 注意：feed 里移除条目不会删除 Pinterest 上已有的 Pin（Pinterest 只会为新 guid 建 Pin）。
 * 以后补充的发色图沿用 `hair-<n>` 命名即可自动进 feed。
 */
export const PINTEREST_LOOKBOOK_KEY_PREFIXES = ["hair-", "makeup-", "outfit-"] as const;

export function isPinterestLookbookImage(key: string): boolean {
  return PINTEREST_LOOKBOOK_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export const LOOKBOOK_DATA: Record<string, LookbookEntry> = Object.fromEntries(
  Object.keys(SEASON_PALETTES).map((slug) => [slug, buildLookbook(slug)]),
);

export const LOOKBOOK_SLUGS = Object.keys(LOOKBOOK_DATA);
