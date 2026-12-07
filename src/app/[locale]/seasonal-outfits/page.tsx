import { NewToolPage, newToolMetadata, type NewToolPageConfig } from "@/components/NewToolPage";
import type { Metadata } from "next";

const CONFIG: NewToolPageConfig = {
  path: "/seasonal-outfits",
  ns: "seasonalPage",
  metaKey: "seasonal",
  tool: "seasonal_outfit",
  why: "seasonal",
  breadcrumb: "Seasonal Outfits",
  guide: {
    head: ["guideColSeason", "guideColBuild", "guideColColor"],
    rows: [
      ["guideWinter", "guideWinterBuild", "guideWinterColor"],
      ["guideSpring", "guideSpringBuild", "guideSpringColor"],
      ["guideSummer", "guideSummerBuild", "guideSummerColor"],
      ["guideAutumn", "guideAutumnBuild", "guideAutumnColor"],
    ],
  },
  related: [
    { href: "/personal-color-analysis", navKey: "colorAnalysis" },
    { href: "/outfit-color-analysis", navKey: "outfitColor" },
    { href: "/holiday-outfits", navKey: "holidayLooks" },
    { href: "/aesthetic-quiz", navKey: "aestheticStyle" },
  ],
  blogSlug: "seasonal-outfit-ideas-color-season",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return newToolMetadata(locale, CONFIG);
}

export default async function SeasonalOutfitsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <NewToolPage locale={locale} cfg={CONFIG} />;
}
