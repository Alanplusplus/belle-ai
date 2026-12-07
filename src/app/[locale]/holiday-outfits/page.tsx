import { NewToolPage, newToolMetadata, type NewToolPageConfig } from "@/components/NewToolPage";
import type { Metadata } from "next";

const CONFIG: NewToolPageConfig = {
  path: "/holiday-outfits",
  ns: "holidayPage",
  metaKey: "holiday",
  tool: "holiday_look",
  why: "holiday",
  breadcrumb: "Holiday Looks",
  guide: {
    head: ["guideColHoliday", "guideColWarm", "guideColCool"],
    rows: [
      ["guideChristmas", "guideChristmasWarm", "guideChristmasCool"],
      ["guideNewYear", "guideNewYearWarm", "guideNewYearCool"],
      ["guideLunar", "guideLunarWarm", "guideLunarCool"],
      ["guideValentines", "guideValentinesWarm", "guideValentinesCool"],
    ],
  },
  related: [
    { href: "/personal-color-analysis", navKey: "colorAnalysis" },
    { href: "/occasion-makeup", navKey: "occasionMakeup" },
    { href: "/seasonal-outfits", navKey: "seasonalOutfits" },
    { href: "/aesthetic-quiz", navKey: "aestheticStyle" },
  ],
  blogSlug: "holiday-outfit-colors-color-season",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return newToolMetadata(locale, CONFIG);
}

export default async function HolidayOutfitsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <NewToolPage locale={locale} cfg={CONFIG} />;
}
