import { NewToolPage, newToolMetadata, type NewToolPageConfig } from "@/components/NewToolPage";
import type { Metadata } from "next";

const CONFIG: NewToolPageConfig = {
  path: "/aesthetic-quiz",
  ns: "aestheticPage",
  metaKey: "aesthetic",
  tool: "aesthetic_style",
  why: "aesthetic",
  breadcrumb: "Fashion Aesthetic Quiz",
  guide: {
    head: ["guideColAesthetic", "guideColPieces"],
    rows: [
      ["guideOldMoney", "guideOldMoneyPieces"],
      ["guideQuietLuxury", "guideQuietLuxuryPieces"],
      ["guideParisian", "guideParisianPieces"],
      ["guideMinimal", "guideMinimalPieces"],
      ["guideDarkAcademia", "guideDarkAcademiaPieces"],
      ["guidePreppy", "guidePreppyPieces"],
      ["guideBoho", "guideBohoPieces"],
      ["guideStreetwear", "guideStreetwearPieces"],
      ["guideRomantic", "guideRomanticPieces"],
      ["guideVintage", "guideVintagePieces"],
    ],
  },
  related: [
    { href: "/personal-color-analysis", navKey: "colorAnalysis" },
    { href: "/style-personality", navKey: "stylePersonality" },
    { href: "/seasonal-outfits", navKey: "seasonalOutfits" },
    { href: "/outfit-color-analysis", navKey: "outfitColor" },
  ],
  blogSlug: "what-fashion-aesthetic-am-i",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return newToolMetadata(locale, CONFIG);
}

export default async function AestheticQuizPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <NewToolPage locale={locale} cfg={CONFIG} />;
}
