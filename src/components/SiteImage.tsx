"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";
import { isCdnImage, isOssResizable, ossResize } from "@/lib/cdn";

/**
 * 站内统一用的 <Image>：在 next/image 之上只多做一件事 ——
 * 图片在 CDN（pic-cdn.chibistyle.app 的 belle/ 前缀）上时，浏览器直接向 CDN 取图，不经过 Vercel 的 /_next/image，
 * 并用 OSS 的图片处理按显示宽度取小图（?x-oss-process=image/resize,w_<宽度>），宽度档位仍由 next/image 的
 * srcSet / sizes 机制决定（档位来自 next.config.ts 的 images.deviceSizes / imageSizes）。
 *
 * 为什么不走 /_next/image：图片已经是 webp，再转换一遍只是多一次 Vercel 图片转换计费、多一跳流量；
 * 缩放交给 OSS，浏览器 -> CDN 一跳完成，每个宽度档在 CDN 上单独缓存 7 天。
 * 注意：这是客户端组件，因为 loader 是函数，不能从服务端组件传给 next/image；页面仍然是服务端渲染出完整的 <img>。
 *
 * 不在 CDN 上的图（/palette-cards/*.png 路由生成的 250KB PNG、/images/report/ 插画、/press/ 下的图）仍然走 /_next/image 优化。
 * CDN 上 OSS 不能缩放的格式（svg / gif）原图直连。
 * 调用方显式传了 loader 或 unoptimized 就以调用方为准。
 */
const ossLoader = ({ src, width }: ImageLoaderProps) => ossResize(src, width);

export default function SiteImage(props: ImageProps) {
  const { src, alt, loader, unoptimized, ...rest } = props;

  if (typeof src === "string" && !loader && unoptimized === undefined && isCdnImage(src)) {
    return isOssResizable(src) ? (
      <Image src={src} alt={alt} loader={ossLoader} {...rest} />
    ) : (
      <Image src={src} alt={alt} unoptimized {...rest} />
    );
  }
  return <Image src={src} alt={alt} loader={loader} unoptimized={unoptimized} {...rest} />;
}
