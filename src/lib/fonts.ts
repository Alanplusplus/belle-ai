import localFont from "next/font/local";
import { sansFontClasses } from "./fonts-sans";

// 标题用的衬线字体 Playfair Display，同样拆成 latin / latin-ext / cyrillic，说明见 fonts-sans.ts

const playfair = localFont({
  src: "../app/fonts/PlayfairDisplay-latin-variable.woff2",
  variable: "--font-serif-latin",
  weight: "400 900",
  display: "swap",
});

const playfairLatinExt = localFont({
  src: "../app/fonts/PlayfairDisplay-latin-ext-variable.woff2",
  variable: "--font-serif-latin-ext",
  weight: "400 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

const playfairCyrillic = localFont({
  src: "../app/fonts/PlayfairDisplay-cyrillic-variable.woff2",
  variable: "--font-serif-cyrillic",
  weight: "400 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" }],
});

/** 主站 <html> 上要加的所有字体变量类名 */
export const fontClasses = `${sansFontClasses} ${playfair.variable} ${playfairLatinExt.variable} ${playfairCyrillic.variable}`;
