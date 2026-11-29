import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { IMAGE_CDN_BASE, IMAGE_CDN_HOST, IMAGE_CDN_PATH_PREFIX } from "./src/lib/cdn";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// 已下线的语种：把旧地址永久重定向到对应的英文路径，保住这些 URL 积累的外链和排名权重。
// （next.config 的 redirects 先于 proxy 执行；默认语种 en 不带前缀，所以目标是去掉前缀后的路径。）
const REMOVED_LOCALES = ["id", "pt", "th", "ar", "hi", "vi"];

// Auth.js（next-auth v5）的会话 cookie：https 下带 __Secure- 前缀；会话 JWT 超过单个 cookie 的上限时会拆成 .0 .1 … 分片，
// 只要有 .0 就说明有会话。auth.ts 没有自定义 cookies 配置，所以就是这几个默认名字。
// 如果以后在 auth.ts 里改了 cookie 名字，必须同步改这里，否则已登录用户会被当成匿名（见下面的 rewrites）。
const AUTH_SESSION_COOKIES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
  "authjs.session-token.0",
  "__Secure-authjs.session-token.0",
];

const nextConfig: NextConfig = {
  // 不让 `next dev` 在检测到 AI 编码工具时自动生成 / 改写 AGENTS.md（每次启动都会产生一份无关的 git 改动）
  agentRules: false,
  images: {
    // 手机流量为主：优先给支持的浏览器 AVIF / WebP，比 JPEG/PNG 小很多
    formats: ["image/avif", "image/webp"],
    // 站内图片的显示宽度最大约 800px（博客头图 768、脸型页 800），手机上是 100vw；源图宽度基本在 1200~2700px。
    // 默认的 1920 / 2048 / 3840 用不上，却会让每张图多生成并缓存几份（Next 不放大图，源图只有 1200px 时这几档输出的内容相同，
    // 但各自是一次转换 + 一次缓存写入，Vercel 按次计费）。1600 留给 2x 屏上 768px 的头图（需要 1536）。
    // imageSizes 去掉用不上的 32、64（站内最小的 sizes 是 48px）。
    deviceSizes: [640, 828, 1080, 1200, 1600],
    imageSizes: [48, 96, 128, 256, 384],
    // 默认 4 小时：长尾页面里的图两次被访问通常隔得更久，每次都是重新转换。拉到 7 天。
    // 注意：public/ 里同名覆盖更新的图，最长 7 天后才会在优化缓存里换成新版本 —— 要立刻换图就换文件名。
    minimumCacheTTL: 60 * 60 * 24 * 7,
    // 站内静态图片都在 OSS（pic-cdn.chibistyle.app 的 belle/ 前缀），components/SiteImage 让浏览器直连 CDN，不经过 /_next/image，
    // 并用 OSS 的 x-oss-process 按宽度取小图（见 src/lib/cdn.ts 的 ossResize）。
    // 上面的 deviceSizes / imageSizes 同样决定这些图的宽度档位（每个档位在 CDN 上是一个独立的缓存对象，档位越少、缓存命中越集中）；
    // formats / minimumCacheTTL 只对仍走 /_next/image 优化的图生效（/palette-cards/*.png、/images/report/ 插画等）。
    // 这里的 remotePatterns 是兜底：万一哪处直接用了 next/image 而不是 SiteImage，CDN 图仍能正常显示（经 /_next/image）。
    // 只放行本站自己的前缀，不放行整个域名（同域名下还有 infographics/、image/ 等别的项目的文件）。映射见 src/lib/cdn.ts
    remotePatterns: [
      {
        protocol: "https",
        hostname: IMAGE_CDN_HOST,
        pathname: `${IMAGE_CDN_PATH_PREFIX}**`,
      },
    ],
  },
  async rewrites() {
    return {
      beforeFiles: [
        // 匿名访客不调用 Auth.js 函数：根布局的 SessionProvider 在每个访客每次整页加载时都会请求 /api/auth/session，
        // 而绝大多数访客（尤其是搜索进来读博客的）没登录，这个请求每次都是一次 Node 函数调用，响应只是 `null`。
        // 请求里没有任何会话 cookie 时，直接用静态文件回 `null`（和 Auth.js 对匿名用户返回的内容完全一致，不经过函数）；
        // 只要带了会话 cookie（哪怕已过期），就照旧走 Auth.js，由它校验、续期或清掉 cookie。
        // 不改 React 树：SessionProvider 的首帧状态（loading）和静态 HTML 保持一致，不会有 hydration 不一致。
        {
          source: "/api/auth/session",
          missing: AUTH_SESSION_COOKIES.map((key) => ({ type: "cookie" as const, key })),
          destination: "/auth-anon-session.json",
        },
      ],
    };
  },
  async headers() {
    return [
      // 会话响应只属于当前访客，任何共享缓存都不能存（Auth.js 自己的响应本来就带这个头，这里让匿名的静态 `null` 也带上）
      {
        source: "/api/auth/session",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
  async redirects() {
    return [
      ...REMOVED_LOCALES.flatMap((locale) => [
        { source: `/${locale}`, destination: "/", permanent: true },
        { source: `/${locale}/:path*`, destination: "/:path*", permanent: true },
      ]),
      // 色板卡片的旧下载地址（/color-palette/<季>/download）已改成固定的 PNG 地址 /palette-cards/<季>.png
      { source: "/color-palette/:season/download", destination: "/palette-cards/:season.png", permanent: true },
      {
        source: "/:locale(en|zh|ja|ko|es|fr|de|it|ru|tr)/color-palette/:season/download",
        destination: "/palette-cards/:season.png",
        permanent: true,
      },
      // 邀请好友页已下线：旧链接（站内菜单、已分享出去的链接）统一回首页，不留 404
      { source: "/referral", destination: "/", permanent: true },
      { source: "/en/referral", destination: "/", permanent: true },
      { source: "/:locale(zh|ja|ko|es|fr|de|it|ru|tr)/referral", destination: "/:locale", permanent: true },
      // 仓库不再自带图片：以前对外发布过的 /images/*、/demo/*.webp 地址（Google 图片、Pinterest、外站引用、旧页面缓存）
      // 永久重定向到 CDN，路径与 OSS 对象一一对应。
      // 例外：/images/report/ 留在本站（CSS mask 和「下载完整报告」截图要同源）；/demo/ 下的 json 由浏览器 fetch 读取，
      // CDN 没有 CORS 头，所以只重定向 webp。重定向先于静态文件，这两处不会误伤。
      { source: "/images/:path((?!report/).*)", destination: `${IMAGE_CDN_BASE}/images/:path`, permanent: true },
      { source: "/demo/:path(.+\\.webp)", destination: `${IMAGE_CDN_BASE}/demo/:path`, permanent: true },
    ];
  },
};

export default withNextIntl(nextConfig);
