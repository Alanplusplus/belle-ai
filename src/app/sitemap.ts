import { execSync } from "child_process";
import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/constants";
import {
  getAllSlugs,
  getPostBySlug,
  getAvailableLocales,
} from "@/lib/blog";
import { SEASON_SLUGS } from "@/lib/color-palette-data";
import { ATTRIBUTE_SLUGS } from "@/lib/color-analysis-for-data";
import { FACE_SHAPE_SLUGS } from "@/lib/face-shape-data";
import { PARENT_SEASONS } from "@/lib/parent-season-data";
import { CELEBRITY_SLUGS } from "@/lib/celebrity-data";
import { COMPARISON_SLUGS } from "@/lib/season-compare-data";
import { LOOKBOOK_SLUGS } from "@/lib/lookbook-data";
import { TRANSFORMATION_SLUGS } from "@/lib/transformation-data";
import { GUIDE_SLUGS } from "@/lib/guide-data";
import { translatedLocales, type UntranslatedFamily } from "@/lib/untranslated";

const COMPETITOR_SLUGS = [
  "dressika",
  "colorwise",
  "professional-stylist",
  "mycoloranalysis",
  "color-analysis-app",
  "palettehunt",
];

function localeSitemapMeta(
  priority: number,
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]
): Pick<MetadataRoute.Sitemap[number], "priority" | "changeFrequency"> {
  return { priority, changeFrequency };
}

function gitLastModified(filePath: string): Date {
  try {
    const iso = execSync(`git log -1 --format=%aI -- "${filePath}"`, {
      encoding: "utf-8",
      cwd: process.cwd(),
    }).trim();
    return iso ? new Date(iso) : new Date();
  } catch {
    return new Date();
  }
}

function maxDate(...dates: Date[]): Date {
  return new Date(Math.max(...dates.map((d) => d.getTime())));
}

const STATIC_PAGE_SOURCE: Record<string, string> = {
  "": "src/app/[locale]/page.tsx",
  "/color-analysis": "src/app/[locale]/color-analysis/page.tsx",
  "/makeup-analysis": "src/app/[locale]/makeup-analysis/page.tsx",
  "/personal-color-analysis":
    "src/app/[locale]/personal-color-analysis/page.tsx",
  "/face-shape-analysis": "src/app/[locale]/face-shape-analysis/page.tsx",
  "/hair-color-analysis": "src/app/[locale]/hair-color-analysis/page.tsx",
  "/outfit-color-analysis": "src/app/[locale]/outfit-color-analysis/page.tsx",
  "/glasses-analysis": "src/app/[locale]/glasses-analysis/page.tsx",
  "/occasion-makeup": "src/app/[locale]/occasion-makeup/page.tsx",
  "/jewelry-analysis": "src/app/[locale]/jewelry-analysis/page.tsx",
  "/seasonal-outfits": "src/app/[locale]/seasonal-outfits/page.tsx",
  "/holiday-outfits": "src/app/[locale]/holiday-outfits/page.tsx",
  "/aesthetic-quiz": "src/app/[locale]/aesthetic-quiz/page.tsx",
  "/glow-up-report": "src/app/[locale]/glow-up-report/page.tsx",
  "/style-personality": "src/app/[locale]/style-personality/page.tsx",
  "/celebrity-match": "src/app/[locale]/celebrity-match/page.tsx",
  "/try": "src/app/[locale]/try/page.tsx",
  "/scan": "src/app/[locale]/scan/page.tsx",
  "/pricing": "src/app/[locale]/pricing/page.tsx",
  "/blog": "src/app/[locale]/blog/page.tsx",
  "/tools/color-quiz": "src/app/[locale]/tools/color-quiz/page.tsx",
  "/tools/face-shape-quiz": "src/app/[locale]/tools/face-shape-quiz/page.tsx",
  "/tools/undertone-test": "src/app/[locale]/tools/undertone-test/page.tsx",
  "/tools/image-color-picker": "src/app/[locale]/tools/image-color-picker/page.tsx",
  "/tools/embed": "src/app/[locale]/tools/embed/page.tsx",
  "/color-palette": "src/app/[locale]/color-palette/page.tsx",
  "/ai-color-analysis-accuracy":
    "src/app/[locale]/ai-color-analysis-accuracy/page.tsx",
  "/about": "src/app/[locale]/about/page.tsx",
  "/author/lydia-he": "src/app/[locale]/author/lydia-he/page.tsx",
  "/press": "src/app/[locale]/press/page.tsx",
  "/privacy": "src/app/[locale]/privacy/page.tsx",
  "/data-controls": "src/app/[locale]/data-controls/page.tsx",
  "/terms": "src/app/[locale]/terms/page.tsx",
  "/acceptable-use": "src/app/[locale]/acceptable-use/page.tsx",
  "/transformations": "src/app/[locale]/transformations/page.tsx",
  "/lookbook": "src/app/[locale]/lookbook/page.tsx",
  "/guides": "src/app/[locale]/guides/page.tsx",
  "/vs": "src/app/[locale]/vs/page.tsx",
};

const staticPageDates = new Map<string, Date>();
for (const [route, file] of Object.entries(STATIC_PAGE_SOURCE)) {
  staticPageDates.set(route, gitLastModified(file));
}

const vsLastModified = gitLastModified(
  "src/app/[locale]/vs/[competitor]/page.tsx"
);

const seasonLastModified = maxDate(
  gitLastModified("src/app/[locale]/color-palette/[season]/page.tsx"),
  gitLastModified("src/lib/color-palette-data.ts")
);

const attributeLastModified = maxDate(
  gitLastModified("src/app/[locale]/color-analysis-for/[attribute]/page.tsx"),
  gitLastModified("src/lib/color-analysis-for-data.ts")
);

const faceShapeLastModified = maxDate(
  gitLastModified("src/app/[locale]/face-shape/[shape]/page.tsx"),
  gitLastModified("src/lib/face-shape-data.ts")
);

const celebrityLastModified = maxDate(
  gitLastModified("src/app/[locale]/celebrity/[name]/page.tsx"),
  gitLastModified("src/lib/celebrity-data.ts")
);

const compareLastModified = maxDate(
  gitLastModified("src/app/[locale]/compare/[pair]/page.tsx"),
  gitLastModified("src/lib/season-compare-data.ts")
);

const lookbookLastModified = maxDate(
  gitLastModified("src/app/[locale]/lookbook/[season]/page.tsx"),
  gitLastModified("src/lib/lookbook-data.ts")
);

const transformationLastModified = maxDate(
  gitLastModified("src/app/[locale]/transformations/[type]/page.tsx"),
  gitLastModified("src/lib/transformation-data.ts")
);

const guideLastModified = maxDate(
  gitLastModified("src/app/[locale]/guides/[topic]/page.tsx"),
  gitLastModified("src/lib/guide-data.ts")
);

// 只有日语版的页面（写真・カメラ診断）：日本特有的搜索说法，没有别的语种版本
const jaCameraLastModified = gitLastModified("src/app/[locale]/personal-color-camera/page.tsx");

function localePath(locale: string, path: string): string {
  const isDefault = locale === routing.defaultLocale;
  return isDefault
    ? `${SITE_URL}${path || "/"}`
    : `${SITE_URL}/${locale}${path}`;
}

/**
 * 文案按语种存放、部分 slug 还没翻译的页面族（人群页、竞品对比、明星页、四大类季型）。
 * 没有译文的语种页是 noindex（见 lib/untranslated.ts），不能进 sitemap；hreflang 也只列有译文的语种。
 */
function pushTranslatedFamilyEntries(
  entries: MetadataRoute.Sitemap,
  family: UntranslatedFamily,
  slug: string,
  pagePath: string,
  lastModified: Date,
  priority: number,
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]
) {
  const available = translatedLocales(family, slug);
  const alternates: Record<string, string> = {};
  for (const l of available) {
    alternates[l] = localePath(l, pagePath);
  }
  if (available.includes("en")) alternates["x-default"] = localePath("en", pagePath);

  for (const locale of available) {
    entries.push({
      url: localePath(locale, pagePath),
      lastModified,
      ...localeSitemapMeta(priority, changeFrequency),
      alternates: { languages: alternates },
    });
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const locales = routing.locales;
  const staticPages = Object.keys(STATIC_PAGE_SOURCE);
  const entries: MetadataRoute.Sitemap = [];

  for (const page of staticPages) {
    const isBlogIndex = page === "/blog";
    const isHome = page === "";
    const lastModified = staticPageDates.get(page) ?? new Date();
    for (const locale of locales) {
      const alternates: Record<string, string> = {};
      for (const l of locales) {
        alternates[l] = localePath(l, page);
      }
      alternates["x-default"] = localePath("en", page);

      entries.push({
        url: localePath(locale, page),
        lastModified,
        ...localeSitemapMeta(
          isHome ? 1 : 0.8,
          isHome || isBlogIndex ? "daily" : "weekly"
        ),
        alternates: { languages: alternates },
      });
    }
  }

  // 日语专属页：hreflang 只列自己，不进其他语种的 sitemap（其他语种访问该路径是 404）
  entries.push({
    url: localePath("ja", "/personal-color-camera"),
    lastModified: jaCameraLastModified,
    ...localeSitemapMeta(0.8, "weekly"),
    alternates: { languages: { ja: localePath("ja", "/personal-color-camera") } },
  });

  for (const slug of COMPETITOR_SLUGS) {
    pushTranslatedFamilyEntries(entries, "vs", slug, `/vs/${slug}`, vsLastModified, 0.7, "monthly");
  }

  for (const slug of SEASON_SLUGS) {
    for (const locale of locales) {
      const alternates: Record<string, string> = {};
      for (const l of locales) {
        alternates[l] = localePath(l, `/color-palette/${slug}`);
      }
      alternates["x-default"] = localePath("en", `/color-palette/${slug}`);

      entries.push({
        url: localePath(locale, `/color-palette/${slug}`),
        lastModified: seasonLastModified,
        ...localeSitemapMeta(0.7, "monthly"),
        alternates: { languages: alternates },
      });
    }
  }

  for (const slug of PARENT_SEASONS) {
    pushTranslatedFamilyEntries(entries, "sh", slug, `/color-palette/${slug}`, seasonLastModified, 0.8, "monthly");
  }

  for (const slug of ATTRIBUTE_SLUGS) {
    pushTranslatedFamilyEntries(entries, "ad", slug, `/color-analysis-for/${slug}`, attributeLastModified, 0.7, "monthly");
  }

  for (const slug of FACE_SHAPE_SLUGS) {
    for (const locale of locales) {
      const alternates: Record<string, string> = {};
      for (const l of locales) {
        alternates[l] = localePath(l, `/face-shape/${slug}`);
      }
      alternates["x-default"] = localePath("en", `/face-shape/${slug}`);

      entries.push({
        url: localePath(locale, `/face-shape/${slug}`),
        lastModified: faceShapeLastModified,
        ...localeSitemapMeta(0.7, "monthly"),
        alternates: { languages: alternates },
      });
    }
  }

  for (const slug of CELEBRITY_SLUGS) {
    pushTranslatedFamilyEntries(entries, "celeb", slug, `/celebrity/${slug}`, celebrityLastModified, 0.7, "monthly");
  }

  for (const slug of COMPARISON_SLUGS) {
    for (const locale of locales) {
      const alternates: Record<string, string> = {};
      for (const l of locales) {
        alternates[l] = localePath(l, `/compare/${slug}`);
      }
      alternates["x-default"] = localePath("en", `/compare/${slug}`);

      entries.push({
        url: localePath(locale, `/compare/${slug}`),
        lastModified: compareLastModified,
        ...localeSitemapMeta(0.7, "monthly"),
        alternates: { languages: alternates },
      });
    }
  }

  const allLocaleSlugs = new Map<string, Set<string>>();
  for (const locale of locales) {
    try {
      allLocaleSlugs.set(locale, new Set(getAllSlugs(locale)));
    } catch {
      allLocaleSlugs.set(locale, new Set());
    }
  }

  for (const locale of locales) {
    const slugs = allLocaleSlugs.get(locale) ?? new Set<string>();
    for (const slug of slugs) {
      // hreflang 只列出实际存在的语种，与页面 <head> 中的 alternates 保持一致
      const alternates: Record<string, string> = {};
      for (const l of getAvailableLocales(slug, locales)) {
        alternates[l] = localePath(l, `/blog/${slug}`);
      }
      if (alternates["en"]) alternates["x-default"] = localePath("en", `/blog/${slug}`);

      const post = getPostBySlug(locale, slug);
      entries.push({
        url: localePath(locale, `/blog/${slug}`),
        lastModified: post?.updated ? new Date(post.updated) : post?.date ? new Date(post.date) : new Date(),
        ...localeSitemapMeta(0.6, "weekly"),
        alternates: { languages: alternates },
      });
    }
  }

  // 注意：不收录 /blog/tag/*。标签页都是 noindex（见 blog/tag/[tag]/page.tsx），
  // 而且非英语语种的标签 slug 是本地化的，拿英文 slug 拼出来的 URL 会是 404。

  // Lookbook pages (12 sub-seasons)
  for (const slug of LOOKBOOK_SLUGS) {
    for (const locale of locales) {
      const alternates: Record<string, string> = {};
      for (const l of locales) {
        alternates[l] = localePath(l, `/lookbook/${slug}`);
      }
      alternates["x-default"] = localePath("en", `/lookbook/${slug}`);

      entries.push({
        url: localePath(locale, `/lookbook/${slug}`),
        lastModified: lookbookLastModified,
        ...localeSitemapMeta(0.7, "monthly"),
        alternates: { languages: alternates },
      });
    }
  }

  // Transformation type pages
  for (const slug of TRANSFORMATION_SLUGS) {
    for (const locale of locales) {
      const alternates: Record<string, string> = {};
      for (const l of locales) {
        alternates[l] = localePath(l, `/transformations/${slug}`);
      }
      alternates["x-default"] = localePath("en", `/transformations/${slug}`);

      entries.push({
        url: localePath(locale, `/transformations/${slug}`),
        lastModified: transformationLastModified,
        ...localeSitemapMeta(0.6, "monthly"),
        alternates: { languages: alternates },
      });
    }
  }

  // Guide topic pages
  for (const slug of GUIDE_SLUGS) {
    for (const locale of locales) {
      const alternates: Record<string, string> = {};
      for (const l of locales) {
        alternates[l] = localePath(l, `/guides/${slug}`);
      }
      alternates["x-default"] = localePath("en", `/guides/${slug}`);

      entries.push({
        url: localePath(locale, `/guides/${slug}`),
        lastModified: guideLastModified,
        ...localeSitemapMeta(0.6, "monthly"),
        alternates: { languages: alternates },
      });
    }
  }

  return entries;
}
