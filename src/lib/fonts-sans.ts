import localFont from "next/font/local";

// 字体自托管（可变字体，来自 Google Fonts）：
// next/font/google 在 dev / build 时要联网拉取，网络不通或 Turbopack 解析出错时整站打不开。
//
// 每个字体拆成 latin / latin-ext / cyrillic 三份：
// - latin 是主字体，所有页面都用，照常预加载；
// - latin-ext（土耳其语的 Ş Ğ İ 等）和 cyrillic（俄语）靠 unicode-range 按需下载，
//   页面里没有这些字符就不会发请求，所以不预加载；
// - ext / cyrillic 必须关掉 adjustFontFallback，否则它们自带的 Arial 回退字体没有 unicode-range，
//   会抢在 latin 前面接管所有字符。
// 三个变量怎么拼成 --font-sans / --font-serif 见 globals.css（ext 和 cyrillic 在前，latin 在后）。
const inter = localFont({
  src: "../app/fonts/Inter-latin-variable.woff2",
  variable: "--font-sans-latin",
  weight: "100 900",
  display: "swap",
});

const interLatinExt = localFont({
  src: "../app/fonts/Inter-latin-ext-variable.woff2",
  variable: "--font-sans-latin-ext",
  weight: "100 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

const interCyrillic = localFont({
  src: "../app/fonts/Inter-cyrillic-variable.woff2",
  variable: "--font-sans-cyrillic",
  weight: "100 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" }],
});

/** 无衬线字体的三个 CSS 变量类名（嵌入页只用这个，不引入 Playfair） */
export const sansFontClasses = `${inter.variable} ${interLatinExt.variable} ${interCyrillic.variable}`;
