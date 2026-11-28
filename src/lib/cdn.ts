/**
 * 图片 CDN 映射。
 *
 * 数据文件和页面里仍然写 `/images/<路径>`、`/demo/<路径>` 这种“逻辑路径”，
 * 渲染时统一经过 cdn() 转成 CDN 地址：
 *   /images/blog/foo.webp           -> https://pic-cdn.chibistyle.app/belle/images/blog/foo.webp
 *   /demo/personas/p1/selfie.webp   -> https://pic-cdn.chibistyle.app/belle/demo/personas/p1/selfie.webp
 *
 * 图片文件本身在 OSS（bucket absoversea 的 belle/ 前缀），由 `python3 scripts/upload-oss.py` 上传；
 * public/images、public/demo 只是被 git 忽略的本地暂存区。OSS 对象路径与逻辑路径一一对应，不需要映射表。
 * 旧的 `https://www.aicoloranalysis.io/images/...` 外链由 next.config.ts 的 308 重定向指到 CDN。
 *
 * 不走 CDN、继续由本站同源提供的路径（原因：CDN 域名没有 CORS 头）：
 *   - /images/report/*   章节题图用 CSS mask-image（跨域加载要求 CORS）；插画在被「下载完整报告」截图的节点里
 *   - /demo/ 下的 *.json  示例报告 / Lookbook 数据由浏览器 fetch 读取
 *
 * 页面里的 <Image> 一律用 components/SiteImage：CDN 上的图由浏览器直接向 CDN 请求（不经过 Vercel 的 /_next/image）。
 *
 * 环境变量 NEXT_PUBLIC_IMAGE_CDN_BASE：不设置或留空使用默认地址；设为其他值可以换 CDN 域名（需同步 next.config.ts 的 remotePatterns）。
 *
 * 服务端、客户端都会用到，请保持零依赖。
 */

const DEFAULT_CDN_BASE = "https://pic-cdn.chibistyle.app/belle";

function resolveBase(): URL {
  const configured = process.env.NEXT_PUBLIC_IMAGE_CDN_BASE?.trim();
  try {
    return new URL(configured || DEFAULT_CDN_BASE);
  } catch {
    // 环境变量写错时回落到默认地址，不要让所有引用本文件的页面一起崩掉
    return new URL(DEFAULT_CDN_BASE);
  }
}

const BASE_URL = resolveBase();

export const IMAGE_CDN_BASE: string = `${BASE_URL.origin}${BASE_URL.pathname}`.replace(/\/+$/, "");

/**
 * CDN 的主机名与路径前缀（例如 pic-cdn.chibistyle.app 与 /belle/）。
 * CDN 域名没有 CORS 头，画进 canvas（保存海报）/ 截图（下载完整报告）的图片要经同源代理 /api/photo 转一道，
 * 代理的白名单（api/photo/route.ts）、PDF 导出（report-pdf.ts）、海报（report-poster.ts）都用这两个值。
 */
export const IMAGE_CDN_HOST: string = BASE_URL.hostname;
export const IMAGE_CDN_PATH_PREFIX: string = `${BASE_URL.pathname.replace(/\/+$/, "")}/`;

const CDN_PREFIXES = ["/images/", "/demo/"];
/** 必须留在本站同源的目录，和 scripts/upload-oss.py 的 KEEP_LOCAL_DIRS 保持一致 */
const LOCAL_ONLY_PREFIXES = ["/images/report/"];

/** 是不是本站 CDN 上的图（绝对地址，以 IMAGE_CDN_BASE 开头）。components/SiteImage.tsx 据此让浏览器直连 CDN，不走 /_next/image */
export function isCdnImage(src: string): boolean {
  return src.startsWith(`${IMAGE_CDN_BASE}/`);
}

/**
 * OSS 图片处理（x-oss-process）能处理的格式。目前 CDN 上的图全部是 webp；
 * svg / gif 等不在此列，调用方应当原图直连（OSS 对 svg 不支持缩放，gif 会丢动画）。
 */
const OSS_RESIZABLE = /\.(webp|jpe?g|png)$/i;

export function isOssResizable(src: string): boolean {
  return OSS_RESIZABLE.test(src.split("?")[0] ?? "");
}

/**
 * 给 CDN 图片地址拼上 OSS 的按宽度缩放参数：https://…/foo.webp -> https://…/foo.webp?x-oss-process=image/resize,w_640
 * 只缩小不放大（源图比目标宽时输出原尺寸），宽高比不变，格式不变（webp 仍是 webp），画质用 OSS 默认值
 * （实测 2736px 的 webp 缩到 640px：487KB -> 35KB，肉眼与本地高质量缩放几乎无差别）。
 * 每个宽度在 CDN 上是独立的缓存对象（实测第二次起 HIT，Cache-Control 保持 7 天），首次请求由 OSS 现场处理。
 * 只用于页面里的 <img>（components/SiteImage）；OG 图、JSON-LD、站点地图、PDF / 海报仍用不带参数的原图地址。
 */
export function ossResize(src: string, width: number): string {
  const w = Math.max(1, Math.round(width));
  return `${src}${src.includes("?") ? "&" : "?"}x-oss-process=image/resize,w_${w}`;
}

/** `/images/x.webp` -> CDN 绝对地址；已经是绝对地址、不在 /images/ /demo/ 下、或必须同源的路径原样返回 */
export function cdn(src: string): string {
  if (!CDN_PREFIXES.some((prefix) => src.startsWith(prefix))) return src;
  if (LOCAL_ONLY_PREFIXES.some((prefix) => src.startsWith(prefix))) return src;
  if (src.endsWith(".json")) return src;
  return `${IMAGE_CDN_BASE}${src}`;
}

/** 递归地把对象 / 数组里所有 `/images/…`、`/demo/…` 字符串值映射到 CDN（用于整份数据，比如 fetch 回来的 Lookbook JSON） */
export function cdnDeep<T>(value: T): T {
  if (typeof value === "string") return cdn(value) as T;
  if (Array.isArray(value)) return value.map((item) => cdnDeep(item)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, cdnDeep(item)])) as T;
  }
  return value;
}
