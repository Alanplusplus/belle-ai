import type { ReactNode } from "react";
import { FACE_PATHS, type FaceShapeKey } from "@/lib/face-shape-paths";

/**
 * 测验页（色彩测验 / 脸型测验 / 底调测试）的图示：全是内联 SVG，没有外部图片请求，也不需要在 OSS 上放文件。
 * 画法和站里的色板卡片 / 分享卡一致：淡粉填充 + 金色细线 + 白边软阴影的色块。
 * 都是装饰性图形（aria-hidden），题目和选项的文字仍然是页面上的真实文本。
 * 没有用到任何 hook，服务端组件和客户端组件都可以直接引用。
 */

const GOLD = "#B8924A";
const ROSE = "#FBE3EA";
const SKIN = "#F5DFD0";
const INK = "#2B1A35";

type VisualProps = { className?: string };

function Svg({ children, className = "h-14 w-14", viewBox = "0 0 64 64" }: { children: ReactNode; className?: string; viewBox?: string }) {
  return (
    <svg viewBox={viewBox} className={className} fill="none" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 色彩测验 / 底调测试的题目图示                                          */
/* ------------------------------------------------------------------ */

/** 手腕血管：蓝紫 / 绿 / 蓝绿混合 */
export function VeinVisual({ kind, className }: VisualProps & { kind: "blue" | "green" | "mix" }) {
  const a = kind === "blue" ? "#4F5FC4" : kind === "green" ? "#4E9A4F" : "#3F78B4";
  const b = kind === "blue" ? "#7B4FC2" : kind === "green" ? "#7FAE3F" : "#3FA08A";
  return (
    <Svg className={className}>
      <defs>
        <linearGradient id="qv-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FAEBDF" />
          <stop offset="1" stopColor="#EECFB9" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="16" fill="url(#qv-skin)" />
      <rect x="3.5" y="3.5" width="57" height="57" rx="15.5" stroke="#fff" strokeOpacity=".7" />
      {/* 手腕横纹 */}
      <path d="M9 51 C22 54 42 54 55 51" stroke="#D9B79F" strokeWidth="1.3" strokeLinecap="round" opacity=".75" />
      {/* 血管：先画一层浅色衬底再画主色，立体一点 */}
      <path d="M11 15 C22 19 24 30 33 34 C42 38 46 46 53 49" stroke="#fff" strokeOpacity=".6" strokeWidth="7" strokeLinecap="round" />
      <path d="M11 15 C22 19 24 30 33 34 C42 38 46 46 53 49" stroke={a} strokeWidth="3.6" strokeLinecap="round" opacity=".95" />
      <path d="M21 11 C28 20 37 21 42 28 C46 34 45 41 51 44" stroke="#fff" strokeOpacity=".55" strokeWidth="6" strokeLinecap="round" />
      <path d="M21 11 C28 20 37 21 42 28 C46 34 45 41 51 44" stroke={b} strokeWidth="3" strokeLinecap="round" opacity=".92" />
      <path d="M33 34 C30 40 26 44 19 48" stroke={a} strokeWidth="2.4" strokeLinecap="round" opacity=".75" />
    </Svg>
  );
}

/** 首饰金属圆片：银 / 金 / 玫瑰金 / 古铜 / 各半 */
export function MetalDisc({ kind, className }: VisualProps & { kind: "silver" | "gold" | "rose" | "bronze" | "both" }) {
  const grads: Record<string, [string, string, string, string]> = {
    silver: ["#FAFBFC", "#CDD2DA", "#9AA2AE", "#EEF0F3"],
    gold: ["#FFF1BD", "#E8BE5A", "#B98A2E", "#F6DE93"],
    rose: ["#FFE6DE", "#E8AE9C", "#BE7C6B", "#F7CFC2"],
    bronze: ["#F3D2A8", "#CB8A4B", "#8F5A2A", "#E5B987"],
  };
  const disc = (id: string, g: [string, string, string, string], clip?: string) => (
    <g clipPath={clip}>
      <defs>
        <linearGradient id={id} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor={g[0]} />
          <stop offset="0.38" stopColor={g[1]} />
          <stop offset="0.7" stopColor={g[2]} />
          <stop offset="1" stopColor={g[3]} />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="27" fill={`url(#${id})`} />
    </g>
  );
  return (
    <Svg className={className}>
      {kind === "both" ? (
        <>
          <defs>
            <clipPath id="qv-left"><rect x="0" y="0" width="32" height="64" /></clipPath>
            <clipPath id="qv-right"><rect x="32" y="0" width="32" height="64" /></clipPath>
          </defs>
          {disc("qv-m-silver-h", grads.silver, "url(#qv-left)")}
          {disc("qv-m-gold-h", grads.gold, "url(#qv-right)")}
          <path d="M32 5 V59" stroke="#fff" strokeOpacity=".8" strokeWidth="1.4" />
        </>
      ) : (
        disc(`qv-m-${kind}`, grads[kind])
      )}
      <circle cx="32" cy="32" r="27" stroke="#fff" strokeOpacity=".75" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="19.5" stroke="#fff" strokeOpacity=".45" strokeWidth="1" />
      <path d="M16 22 C20 15 27 11.5 34 11.5" stroke="#fff" strokeOpacity=".85" strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
}

/** 白布 vs 米白布：叠在一起的两块布料 */
export function FabricVisual({ kind, className }: VisualProps & { kind: "white" | "ivory" | "both" }) {
  const cloth = (x: number, y: number, id: string, edge: string, rot: number) => (
    <g transform={`rotate(${rot} ${x + 20} ${y + 20})`}>
      <rect x={x + 1} y={y + 2.5} width="40" height="40" rx="6" fill="#2B1A35" opacity=".07" />
      <rect x={x} y={y} width="40" height="40" rx="6" fill={`url(#${id})`} stroke={edge} strokeWidth="1" />
      <path d={`M${x + 5} ${y + 31} C${x + 15} ${y + 26} ${x + 25} ${y + 35} ${x + 36} ${y + 28}`} stroke={edge} strokeWidth="1" opacity=".7" strokeLinecap="round" />
      <path d={`M${x + 6} ${y + 6} H${x + 20}`} stroke="#fff" strokeOpacity=".9" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
  return (
    <Svg className={className}>
      <defs>
        <linearGradient id="qv-cloth-white" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F3F0F6" />
        </linearGradient>
        <linearGradient id="qv-cloth-ivory" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FBF0D6" />
          <stop offset="1" stopColor="#F1DDB0" />
        </linearGradient>
      </defs>
      {kind === "both" ? (
        <>
          {cloth(5, 5, "qv-cloth-white", "#DDD6E3", -6)}
          {cloth(19, 17, "qv-cloth-ivory", "#E3CE9C", 5)}
        </>
      ) : kind === "white" ? (
        cloth(12, 11, "qv-cloth-white", "#DDD6E3", -3)
      ) : (
        cloth(12, 11, "qv-cloth-ivory", "#E3CE9C", -3)
      )}
    </Svg>
  );
}

/** 眼睛：虹膜色块 */
export function EyeVisual({ kind, className }: VisualProps & { kind: "light" | "dark" | "warm" | "cool" }) {
  const spec = {
    light: { outer: "#6F9BB8", mid: "#A9CBE0", inner: "#D8E8F0", ring: "#8FB59C" },
    dark: { outer: "#1E100A", mid: "#4A2C1B", inner: "#6B4630", ring: "#2A170F" },
    warm: { outer: "#7A5A22", mid: "#C28A3B", inner: "#E6BD6C", ring: "#7B8A4B" },
    cool: { outer: "#46566B", mid: "#7C8EA3", inner: "#B5C1CE", ring: "#5B6E80" },
  }[kind];
  const id = `qv-eye-${kind}`;
  return (
    <Svg className={className}>
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.28" stopColor={spec.inner} />
          <stop offset="0.65" stopColor={spec.mid} />
          <stop offset="1" stopColor={spec.outer} />
        </radialGradient>
        <clipPath id="qv-eye-clip">
          <path d="M3 32 C13 17 25 12 32 12 C39 12 51 17 61 32 C51 47 39 52 32 52 C25 52 13 47 3 32Z" />
        </clipPath>
      </defs>
      <path d="M3 32 C13 17 25 12 32 12 C39 12 51 17 61 32 C51 47 39 52 32 52 C25 52 13 47 3 32Z" fill="#FFFDFB" />
      <g clipPath="url(#qv-eye-clip)">
        <circle cx="32" cy="32" r="17" fill={`url(#${id})`} />
        <circle cx="32" cy="32" r="16.2" stroke={spec.ring} strokeWidth="1.4" opacity=".7" />
        {/* 虹膜纹理 */}
        {Array.from({ length: 14 }).map((_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return (
            <line key={i} x1={32 + Math.cos(a) * 7} y1={32 + Math.sin(a) * 7} x2={32 + Math.cos(a) * 15} y2={32 + Math.sin(a) * 15} stroke="#fff" strokeOpacity=".16" strokeWidth="1" />
          );
        })}
        <circle cx="32" cy="32" r="6.2" fill="#120A0E" />
        <circle cx="27.5" cy="27.5" r="3" fill="#fff" opacity=".9" />
        <path d="M0 0 H64 V16 C48 10 16 10 0 16Z" fill="#000" opacity=".08" />
      </g>
      <path d="M3 32 C13 17 25 12 32 12 C39 12 51 17 61 32 C51 47 39 52 32 52 C25 52 13 47 3 32Z" stroke="#2B1A35" strokeOpacity=".55" strokeWidth="1.6" />
      <path d="M6 28 C14 15 26 10 32 10 C38 10 50 15 58 28" stroke="#2B1A35" strokeOpacity=".75" strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
}

/** 头发：一缕发束色卡 */
export function HairVisual({ kind, className }: VisualProps & { kind: "blonde" | "auburn" | "brown" | "black" | "ash" }) {
  const spec = {
    blonde: { base: "#E7C987", mid: "#C99B4E", hi: "#F6E3B0" },
    auburn: { base: "#A5472B", mid: "#7A2D1C", hi: "#D27A4C" },
    brown: { base: "#5B3A28", mid: "#3A2418", hi: "#8A6246" },
    black: { base: "#25222F", mid: "#0F0D16", hi: "#4C4860" },
    ash: { base: "#8E7C6D", mid: "#695A4E", hi: "#B9AA9B" },
  }[kind];
  const id = `qv-hair-${kind}`;
  return (
    <Svg className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={spec.hi} />
          <stop offset="0.35" stopColor={spec.base} />
          <stop offset="1" stopColor={spec.mid} />
        </linearGradient>
        <clipPath id="qv-hair-clip"><rect x="3" y="3" width="58" height="58" rx="16" /></clipPath>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#${id})`} />
      <g clipPath="url(#qv-hair-clip)" fill="none" strokeLinecap="round">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path key={i} d={`M${-2 + i * 10} -2 C${12 + i * 10} 14 ${-6 + i * 10} 34 ${10 + i * 10} 66`} stroke={spec.hi} strokeOpacity={0.5 - (i % 3) * 0.1} strokeWidth="1.5" />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={`d${i}`} d={`M${4 + i * 11} -2 C${18 + i * 11} 18 ${2 + i * 11} 40 ${16 + i * 11} 66`} stroke={spec.mid} strokeOpacity=".45" strokeWidth="1.3" />
        ))}
        <path d="M-4 18 C16 8 40 30 68 14" stroke="#fff" strokeOpacity=".28" strokeWidth="5" />
      </g>
      <rect x="3.5" y="3.5" width="57" height="57" rx="15.5" stroke="#fff" strokeOpacity=".6" />
    </Svg>
  );
}

/** 晒太阳的反应：肤色块由浅到深 + 小太阳 */
export function SunVisual({ level, className }: VisualProps & { level: 0 | 1 | 2 | 3 }) {
  const skin = ["#FBE8DC", "#F0CFB5", "#D6A27A", "#A56F49"][level];
  const edge = ["#F1D0C0", "#E2B997", "#BC8660", "#8A5A38"][level];
  const rays = [6, 8, 10, 12][level];
  return (
    <Svg className={className}>
      <circle cx="30" cy="35" r="24" fill={skin} stroke={edge} strokeWidth="1.4" />
      <circle cx="30" cy="35" r="24" stroke="#fff" strokeOpacity=".55" strokeWidth="1" />
      {level === 0 && <ellipse cx="30" cy="40" rx="13" ry="7" fill="#F08A8A" opacity=".28" />}
      {level === 1 && <ellipse cx="30" cy="40" rx="11" ry="5.5" fill="#EE9A86" opacity=".2" />}
      <g transform="translate(47 15)">
        <circle r="6.2" fill="#F6C24B" stroke="#E0A52D" strokeWidth="1" />
        {Array.from({ length: rays }).map((_, i) => {
          const a = (i / rays) * Math.PI * 2;
          return <line key={i} x1={Math.cos(a) * 8.6} y1={Math.sin(a) * 8.6} x2={Math.cos(a) * 11.4} y2={Math.sin(a) * 11.4} stroke="#E0A52D" strokeWidth="1.6" strokeLinecap="round" />;
        })}
      </g>
    </Svg>
  );
}

/** 肤色 / 发色 / 眼睛的对比度：一个简笔肖像，三个部分的明暗差越大对比越高 */
export function ContrastVisual({ level, className }: VisualProps & { level: "high" | "medium" | "low" }) {
  const spec = {
    high: { skin: "#FCEEE4", shade: "#F0D6C6", hair: "#16121C", eye: "#16121C", brow: "#1E1824", lip: "#B4505F" },
    medium: { skin: "#EFCDB5", shade: "#E0B79B", hair: "#6A4632", eye: "#4A3326", brow: "#5A3C2B", lip: "#B9706F" },
    low: { skin: "#E7C8AE", shade: "#DAB598", hair: "#C3A687", eye: "#B39679", brow: "#B79B7C", lip: "#CC9585" },
  }[level];
  return (
    <Svg className={className}>
      <defs>
        <clipPath id="qv-contrast-clip"><rect x="3" y="3" width="58" height="58" rx="16" /></clipPath>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="16" fill="#F7F1EC" />
      <g clipPath="url(#qv-contrast-clip)">
        {/* 披肩发（在身体后面） */}
        <path d="M14.5 29 C14.5 13 22.5 7.5 32 7.5 C41.5 7.5 49.5 13 49.5 29 C49.5 41 51 50 55 60 L9 60 C13 50 14.5 41 14.5 29Z" fill={spec.hair} />
        {/* 脖子和肩（中性浅色上衣，不抢肤色和发色的对比） */}
        <path d="M27 38 L27 50 C29 53 35 53 37 50 L37 38Z" fill={spec.shade} />
        <path d="M5 66 C5 56 14 51.5 25 50.5 C28 54 36 54 39 50.5 C50 51.5 59 56 59 66Z" fill="#ECE2DA" />
        {/* 脸 + 刘海 */}
        <ellipse cx="32" cy="30" rx="11.6" ry="14.6" fill={spec.skin} />
        <path d="M20 29 C20 19 25 14 32 14 C39 14 44 19 44 29 C41 23 37 19.8 32 19.4 C27 19.8 23 23 20 29Z" fill={spec.hair} />
        {/* 眼睛、眉、唇：只画一点，让对比度本身成为主角 */}
        <path d="M24.6 30.6 q2.7 -2.3 5.4 0 q-2.7 2 -5.4 0Z" fill={spec.eye} />
        <path d="M34 30.6 q2.7 -2.3 5.4 0 q-2.7 2 -5.4 0Z" fill={spec.eye} />
        <path d="M23.8 27 q3.1 -1.7 6.2 -0.1" stroke={spec.brow} strokeWidth="1.1" strokeLinecap="round" />
        <path d="M34 26.9 q3.1 -1.6 6.2 0.1" stroke={spec.brow} strokeWidth="1.1" strokeLinecap="round" />
        <path d="M29 38 q3 1.6 6 0" stroke={spec.lip} strokeWidth="1.9" strokeLinecap="round" />
      </g>
      <rect x="3.5" y="3.5" width="57" height="57" rx="15.5" stroke="#fff" strokeOpacity=".8" />
    </Svg>
  );
}

/** 指南步骤用：在窗边的镜子前、白天自然光下看自己 */
export function DaylightVisual({ className }: VisualProps) {
  return (
    <Svg className={className}>
      <defs>
        <linearGradient id="qv-daylight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF6DE" />
          <stop offset="1" stopColor="#FBE4CC" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="16" fill="url(#qv-daylight)" />
      <rect x="3.5" y="3.5" width="57" height="57" rx="15.5" stroke="#fff" strokeOpacity=".8" />
      <ellipse cx="29" cy="34" rx="14.5" ry="18.5" fill="#EAF2F7" stroke={GOLD} strokeWidth="3" />
      <ellipse cx="29" cy="34" rx="11" ry="15" stroke="#fff" strokeOpacity=".7" strokeWidth="1" />
      <path d="M21 27 C23.5 22.5 28 21 32 21.6" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".95" />
      <path d="M22 51 L36 51" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(48.5 15)">
        <circle r="5.2" fill="#F6C24B" stroke="#E0A52D" strokeWidth="1" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={Math.cos(a) * 7.4} y1={Math.sin(a) * 7.4} x2={Math.cos(a) * 9.6} y2={Math.sin(a) * 9.6} stroke="#E0A52D" strokeWidth="1.5" strokeLinecap="round" />;
        })}
      </g>
    </Svg>
  );
}

/** 指南步骤用：深浅（明度）——从浅到深三个肤色圆 */
export function DepthVisual({ className }: VisualProps) {
  return (
    <Svg className={className}>
      <rect x="3" y="3" width="58" height="58" rx="16" fill="#F7F1EC" />
      <rect x="3.5" y="3.5" width="57" height="57" rx="15.5" stroke="#fff" strokeOpacity=".8" />
      {[
        { cx: 17, fill: "#F9E4D6", edge: "#EBC9B4" },
        { cx: 32, fill: "#D9A883", edge: "#C28C66" },
        { cx: 47, fill: "#8F5E3F", edge: "#744A2E" },
      ].map((c) => (
        <g key={c.cx}>
          <circle cx={c.cx} cy="30" r="9.5" fill={c.fill} stroke={c.edge} strokeWidth="1.2" />
          <circle cx={c.cx} cy="30" r="9.5" stroke="#fff" strokeOpacity=".5" strokeWidth=".8" />
        </g>
      ))}
      <path d="M12 46 H52" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M47.5 42.5 L52 46 L47.5 49.5" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** 指南步骤用：饱和度（清透 vs 柔和）——一半鲜亮、一半柔和的圆 */
export function ChromaVisual({ className }: VisualProps) {
  return (
    <Svg className={className}>
      <defs>
        <clipPath id="qv-chroma-l"><rect x="0" y="0" width="32" height="64" /></clipPath>
        <clipPath id="qv-chroma-r"><rect x="32" y="0" width="32" height="64" /></clipPath>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="16" fill="#F7F1EC" />
      <rect x="3.5" y="3.5" width="57" height="57" rx="15.5" stroke="#fff" strokeOpacity=".8" />
      <circle cx="32" cy="32" r="19" fill="#F0524A" clipPath="url(#qv-chroma-l)" />
      <circle cx="32" cy="32" r="19" fill="#C8A39B" clipPath="url(#qv-chroma-r)" />
      <path d="M32 13 V51" stroke="#fff" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="19" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" />
      <path d="M22 22 C25 18 29 16.6 32 16.8" stroke="#fff" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

/** 对照表里的小色点（比如「皮肤看起来偏粉 / 偏黄 / 平衡」） */
export function ToneDot({ hex, className = "h-7 w-7" }: { hex: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full border-2 border-white shadow-md shadow-black/10 ring-1 ring-black/5 ${className}`}
      style={{ backgroundColor: hex }}
    />
  );
}

/** 脸颊泛红：粉 / 蜜桃 / 几乎不红 */
export function BlushVisual({ kind, className }: VisualProps & { kind: "pink" | "peach" | "none" }) {
  const color = kind === "pink" ? "#E7799A" : "#F2956C";
  return (
    <Svg className={className}>
      <defs>
        <radialGradient id={`qv-blush-${kind}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={color} stopOpacity=".8" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="27" fill={SKIN} stroke="#E8CDBB" strokeWidth="1.2" />
      {kind !== "none" && <circle cx="32" cy="32" r="19" fill={`url(#qv-blush-${kind})`} />}
      {kind === "none" && <circle cx="32" cy="32" r="14" stroke="#D9BFAE" strokeWidth="1.4" strokeDasharray="2.5 3.5" />}
      <path d="M17 18 C21 13 27 11 33 11" stroke="#fff" strokeOpacity=".8" strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* 脸型：用分享卡同款的 7 种轮廓，叠上宽度测量线                            */
/* ------------------------------------------------------------------ */

/** [线的纵坐标, 左端, 右端]：按每种轮廓高度的 27% / 50% / 78% 处算出来的额头 / 颧骨 / 下颌宽度（viewBox 200×260） */
type Level = [y: number, x0: number, x1: number];

const FACE_LEVELS: Record<FaceShapeKey, { top: number; bottom: number; f: Level; c: Level; j: Level }> = {
  oval: { top: 14, bottom: 246, f: [77, 34, 166], c: [130, 28, 172], j: [195, 39, 161] },
  round: { top: 40, bottom: 232, f: [92, 25, 175], c: [136, 16, 184], j: [190, 27, 173] },
  square: { top: 28, bottom: 238, f: [85, 24, 176], c: [133, 24, 176], j: [192, 27, 173] },
  heart: { top: 16, bottom: 246, f: [78, 27, 173], c: [131, 32, 168], j: [195, 61, 139] },
  oblong: { top: 6, bottom: 254, f: [73, 41, 159], c: [130, 40, 160], j: [199, 43, 157] },
  diamond: { top: 12, bottom: 248, f: [76, 49, 151], c: [130, 24, 176], j: [196, 57, 143] },
  triangle: { top: 18, bottom: 248, f: [80, 54, 146], c: [133, 40, 160], j: [197, 29, 171] },
};

type MeasureLine = "f" | "c" | "j";

function FaceDiagram({
  shape,
  highlight,
  faint = [],
  showLength,
  cheekGlow,
  className,
}: {
  shape: FaceShapeKey;
  /** 画成深色实线的测量线 */
  highlight: MeasureLine[];
  /** 画成金色点线的测量线（做对照） */
  faint?: MeasureLine[];
  showLength?: boolean;
  /** 颧骨高光的强度 0~1（脸型题「颧骨突不突出」） */
  cheekGlow?: number;
  className?: string;
}) {
  const d = FACE_PATHS[shape];
  const lv = FACE_LEVELS[shape];
  const tick = (key: MeasureLine, strong: boolean) => {
    const [y, x0, x1] = lv[key];
    return (
      <g key={key} stroke={strong ? INK : GOLD} strokeOpacity={strong ? 0.85 : 0.65} strokeWidth={strong ? 5 : 3.5} strokeLinecap="round">
        <line x1={x0 + 8} y1={y} x2={x1 - 8} y2={y} strokeDasharray={strong ? undefined : "1 10"} />
        <line x1={x0 + 8} y1={y - 9} x2={x0 + 8} y2={y + 9} />
        <line x1={x1 - 8} y1={y - 9} x2={x1 - 8} y2={y + 9} />
      </g>
    );
  };
  const [cy, cx0, cx1] = lv.c;
  return (
    <Svg className={className ?? "h-16 w-12"} viewBox="0 0 200 260">
      <path d={d} fill={ROSE} stroke={GOLD} strokeWidth="5" strokeLinejoin="round" />
      <path d={d} transform="translate(100 130) scale(.9) translate(-100 -130)" stroke={GOLD} strokeOpacity=".3" strokeWidth="2.4" strokeLinejoin="round" />
      {cheekGlow ? (
        <>
          <path d={`M${cx0 + 16} ${cy - 30} C${cx0 + 30} ${cy - 8} ${cx0 + 44} ${cy + 8} ${cx0 + 64} ${cy + 20}`} stroke={GOLD} strokeOpacity={cheekGlow} strokeWidth="13" strokeLinecap="round" />
          <path d={`M${cx1 - 16} ${cy - 30} C${cx1 - 30} ${cy - 8} ${cx1 - 44} ${cy + 8} ${cx1 - 64} ${cy + 20}`} stroke={GOLD} strokeOpacity={cheekGlow} strokeWidth="13" strokeLinecap="round" />
        </>
      ) : null}
      {faint.filter((k) => !highlight.includes(k)).map((k) => tick(k, false))}
      {highlight.map((k) => tick(k, true))}
      {showLength && (
        <g stroke={INK} strokeOpacity=".85" strokeWidth="5" strokeLinecap="round">
          <line x1="100" y1={lv.top + 14} x2="100" y2={lv.bottom - 14} />
          <line x1="91" y1={lv.top + 14} x2="109" y2={lv.top + 14} />
          <line x1="91" y1={lv.bottom - 14} x2="109" y2={lv.bottom - 14} />
        </g>
      )}
    </Svg>
  );
}

/** 题：额头和下颌哪个更宽（相同 → 方脸，额头宽 → 心形，下颌宽 → 三角，颧骨最宽 → 菱形） */
export function ForeheadJawVisual({ kind, className }: VisualProps & { kind: "equal" | "forehead" | "jaw" | "cheek" }) {
  const shape: Record<typeof kind, FaceShapeKey> = { equal: "square", forehead: "heart", jaw: "triangle", cheek: "diamond" };
  return (
    <FaceDiagram
      shape={shape[kind]}
      highlight={kind === "cheek" ? ["c"] : ["f", "j"]}
      faint={kind === "cheek" ? ["f", "j"] : ["c"]}
      className={className}
    />
  );
}

/** 题：脸的最宽处 */
export function WidestPartVisual({ kind, className }: VisualProps & { kind: "forehead" | "cheek" | "jaw" | "even" }) {
  const shape: Record<typeof kind, FaceShapeKey> = { forehead: "heart", cheek: "diamond", jaw: "triangle", even: "square" };
  const hl: Record<typeof kind, MeasureLine[]> = { forehead: ["f"], cheek: ["c"], jaw: ["j"], even: ["f", "c", "j"] };
  return <FaceDiagram shape={shape[kind]} highlight={hl[kind]} faint={["f", "c", "j"]} className={className} />;
}

/** 题：脸长 vs 脸宽 */
export function LengthWidthVisual({ kind, className }: VisualProps & { kind: "equal" | "slightly" | "long" | "wideSpots" }) {
  const shape: Record<typeof kind, FaceShapeKey> = { equal: "round", slightly: "oval", long: "oblong", wideSpots: "diamond" };
  return <FaceDiagram shape={shape[kind]} highlight={["c"]} showLength className={className} />;
}

/** 题：颧骨是否突出 */
export function CheekVisual({ kind, className }: VisualProps & { kind: "high" | "medium" | "low" }) {
  const spec: Record<typeof kind, { shape: FaceShapeKey; glow: number }> = {
    high: { shape: "diamond", glow: 0.6 },
    medium: { shape: "oval", glow: 0.34 },
    low: { shape: "square", glow: 0.14 },
  };
  return <FaceDiagram shape={spec[kind].shape} highlight={[]} cheekGlow={spec[kind].glow} className={className} />;
}

/** 整张脸的轮廓（淡金色），只把下半部分的轮廓线加深：下颌题从两颊开始，下巴题只描最底下的一段 */
function LowerEdgeFace({
  shape,
  from,
  chinDot = false,
  className,
}: {
  shape: FaceShapeKey;
  /** 从这个纵坐标往下的轮廓画成深色（viewBox 高 260） */
  from: number;
  chinDot?: boolean;
  className?: string;
}) {
  const d = FACE_PATHS[shape];
  const clipId = `qv-lower-${from}`;
  const dotY = FACE_LEVELS[shape].bottom - 17;
  return (
    <Svg className={className ?? "h-16 w-12"} viewBox="0 0 200 260">
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y={from} width="200" height={260 - from} />
        </clipPath>
      </defs>
      <path d={d} fill={ROSE} stroke={GOLD} strokeOpacity=".5" strokeWidth="4.5" strokeLinejoin="round" />
      <g clipPath={`url(#${clipId})`}>
        <path d={d} stroke={INK} strokeOpacity=".85" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      {chinDot && (
        <>
          <circle cx="100" cy={dotY} r="10" fill={INK} fillOpacity=".85" />
          <circle cx="100" cy={dotY} r="18" stroke={INK} strokeOpacity=".28" strokeWidth="3.5" />
        </>
      )}
    </Svg>
  );
}

const JAW_SHAPES = { angular: "square", round: "round", pointed: "heart", narrow: "oval" } as const satisfies Record<string, FaceShapeKey>;

/** 题：下颌线形状（用对应脸型的整张轮廓，只加深下颌那一段） */
export function JawVisual({ kind, className }: VisualProps & { kind: keyof typeof JAW_SHAPES }) {
  return <LowerEdgeFace shape={JAW_SHAPES[kind]} from={132} className={className} />;
}

const CHIN_SHAPES = { pointed: "heart", rounded: "round", flat: "square", narrow: "oblong" } as const satisfies Record<string, FaceShapeKey>;

/** 题：下巴（加深最底下的一段轮廓，下巴尖处标一个点） */
export function ChinVisual({ kind, className }: VisualProps & { kind: keyof typeof CHIN_SHAPES }) {
  return <LowerEdgeFace shape={CHIN_SHAPES[kind]} from={192} chinDot className={className} />;
}

/** 「怎么量」的示意图：额头、颧骨、下颌三条宽度线 + 一条脸长线；字母 A–D 对应图例里的顺序（和步骤编号 1–4 区分开） */
export function FaceMeasureDiagram({ className }: VisualProps) {
  const d = FACE_PATHS.oval;
  const lv = FACE_LEVELS.oval;
  const marks = [
    { key: "f" as const, n: "A" },
    { key: "c" as const, n: "B" },
    { key: "j" as const, n: "C" },
  ];
  return (
    <Svg className={className ?? "h-64 w-56"} viewBox="0 0 270 270">
      <g transform="translate(14 4)">
        <path d={d} fill={ROSE} stroke={GOLD} strokeWidth="4" strokeLinejoin="round" />
        <path d={d} transform="translate(100 130) scale(.9) translate(-100 -130)" stroke={GOLD} strokeOpacity=".3" strokeWidth="2" strokeLinejoin="round" />
        {/* 眉眼鼻口的极简提示，让它读起来是一张脸 */}
        <path d="M66 100 C74 94 86 94 92 100 M108 100 C114 94 126 94 134 100" stroke={INK} strokeOpacity=".32" strokeWidth="3" strokeLinecap="round" />
        <path d="M100 110 C98 130 94 142 103 146" stroke={INK} strokeOpacity=".24" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M82 176 C92 184 108 184 118 176" stroke={INK} strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
        {marks.map(({ key }) => {
          const [y, x0, x1] = lv[key];
          return (
            <g key={key} stroke={INK} strokeOpacity=".7" strokeWidth="2.6" strokeLinecap="round">
              <line x1={x0 + 4} y1={y} x2={x1 - 4} y2={y} strokeDasharray="1 8" />
              <line x1={x0 + 4} y1={y - 7} x2={x0 + 4} y2={y + 7} />
              <line x1={x1 - 4} y1={y - 7} x2={x1 - 4} y2={y + 7} />
            </g>
          );
        })}
        <g stroke={INK} strokeOpacity=".7" strokeWidth="2.6" strokeLinecap="round">
          <line x1="100" y1="22" x2="100" y2="238" strokeDasharray="1 8" />
          <line x1="93" y1="22" x2="107" y2="22" />
          <line x1="93" y1="238" x2="107" y2="238" />
        </g>
        {marks.map(({ key, n }) => {
          const [y, , x1] = lv[key];
          return (
            <g key={n}>
              <line x1={x1 + 2} y1={y} x2={x1 + 26} y2={y} stroke={GOLD} strokeWidth="1.8" />
              <circle cx={x1 + 38} cy={y} r="12" fill="#fff" stroke={GOLD} strokeWidth="2" />
              <text x={x1 + 38} y={y + 4.8} textAnchor="middle" fontSize="14" fontWeight="700" fill={INK} fontFamily="Inter, sans-serif">{n}</text>
            </g>
          );
        })}
        <g>
          <line x1="108" y1="238" x2="166" y2="238" stroke={GOLD} strokeWidth="1.8" />
          <circle cx="178" cy="238" r="12" fill="#fff" stroke={GOLD} strokeWidth="2" />
          <text x="178" y="242.8" textAnchor="middle" fontSize="14" fontWeight="700" fill={INK} fontFamily="Inter, sans-serif">D</text>
        </g>
      </g>
    </Svg>
  );
}

/** 7 种脸型之一的小图标（分享卡同款轮廓）；active 时换成主色强调 */
export function FaceShapeGlyph({
  shape,
  active = false,
  measure = false,
  className = "h-16 w-12",
}: {
  shape: FaceShapeKey;
  active?: boolean;
  /** 叠上额头 / 颧骨 / 下颌三条宽度线和一条长度线（点线），给大尺寸的结果图用 */
  measure?: boolean;
  className?: string;
}) {
  const d = FACE_PATHS[shape];
  const lv = FACE_LEVELS[shape];
  return (
    <Svg className={className} viewBox="0 0 200 260">
      <path d={d} fill={active ? "#F3C7D9" : ROSE} stroke={active ? "#B0517C" : GOLD} strokeWidth={active ? 6 : 4.5} strokeLinejoin="round" />
      <path d={d} transform="translate(100 130) scale(.88) translate(-100 -130)" stroke={active ? "#B0517C" : GOLD} strokeOpacity=".32" strokeWidth="2.4" strokeLinejoin="round" />
      {measure && (
        <g stroke={INK} strokeOpacity=".34" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 8">
          {([lv.f, lv.c, lv.j] as Level[]).map(([y, x0, x1]) => (
            <line key={y} x1={x0 + 10} y1={y} x2={x1 - 10} y2={y} />
          ))}
          <line x1="100" y1={lv.top + 22} x2="100" y2={lv.bottom - 22} />
        </g>
      )}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */
/* 通用小件                                                             */
/* ------------------------------------------------------------------ */

/** 一排色块：白边 + 软阴影，和色板卡片上的色块同款 */
export function SwatchRow({
  colors,
  size = "md",
  className = "",
  crossed = false,
}: {
  colors: string[];
  size?: "sm" | "md" | "lg";
  className?: string;
  /** 「要避开的颜色」：每个色块上划一道斜线 */
  crossed?: boolean;
}) {
  // lg 用在结果页顶部的一排 6 个色块：手机上要一行放得下（360px 宽的屏幕也一样）
  const dim =
    size === "lg"
      ? "h-11 w-11 min-[380px]:h-12 min-[380px]:w-12 sm:h-16 sm:w-16"
      : size === "md"
        ? "h-10 w-10 sm:h-12 sm:w-12"
        : "h-7 w-7";
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`} aria-hidden="true">
      {colors.map((hex) => (
        <span
          key={hex}
          className={`relative inline-block shrink-0 overflow-hidden rounded-xl border-2 border-white shadow-md shadow-black/10 ring-1 ring-black/5 ${dim}`}
          style={{ backgroundColor: hex }}
        >
          {crossed && (
            <span className="absolute left-1/2 top-1/2 block h-[2px] w-[130%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.12)]" />
          )}
        </span>
      ))}
    </div>
  );
}
