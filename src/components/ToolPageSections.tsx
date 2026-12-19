import type { CSSProperties, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { SwatchRow } from "@/components/quiz-visuals";

/** 免费工具页（色彩测验 / 脸型测验 / 底调测试）共用的 SEO 区块：FAQ、相关入口（简介见 ClampedIntro）。文案全部由调用方传入（已本地化）。 */

export function ToolFaq({ title, faqs }: { title: string; faqs: { q: string; a: string }[] }) {
  return (
    <section className="mx-auto max-w-3xl px-4 pb-12">
      <h2 className="mb-6 text-2xl font-semibold">{title}</h2>
      <div className="space-y-6">
        {faqs.map((faq) => (
          <details key={faq.q} className="group border-b border-border pb-4">
            <summary className="cursor-pointer font-medium transition-colors group-open:text-primary">{faq.q}</summary>
            <p className="mt-3 leading-relaxed text-muted-foreground">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** 对照表的一行：cells 是文字（SEO 内容，不变）；lead / cellVisuals / swatches 是可选的配图，只加不改文字。 */
export type GuideTableRow = {
  cells: string[];
  href?: string;
  /** 第一列文字前面的小图（头像 / 脸型图标 / 检查项图标） */
  lead?: ReactNode;
  /** 每一列文字上方的小图，下标和 cells 对齐；没有图的列留空 */
  cellVisuals?: (ReactNode | null | undefined)[];
  /** 最后一列文字上方的一排色块 */
  swatches?: string[];
};

/**
 * 工具页 / 功能页的"答案块"：步骤、对照表、短段落、示意图。文案全部由调用方传入（已本地化），表格第一列可带站内链接。
 * 配图都是可选的：不传 icons / lead / cellVisuals / swatches 时和以前的样子完全一样（功能页还在用）；
 * 传了之后换成带图的卡片式步骤和对照表。图都是装饰（aria-hidden），文字仍是页面上的真实文本。
 */
export type GuideBlock =
  | { type: "text"; paragraphs: string[]; link?: { href: string; label: string } }
  | { type: "steps"; items: string[]; icons?: ReactNode[] }
  | { type: "table"; head: string[]; rows: GuideTableRow[]; note?: string; nowrapFirst?: boolean }
  | { type: "visual"; node: ReactNode; caption?: string };

function StepsList({ items, icons }: { items: string[]; icons?: ReactNode[] }) {
  if (!icons) {
    return (
      <ol className="list-decimal space-y-3 pl-5 marker:font-semibold marker:text-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    );
  }
  return (
    // role="list"：去掉了默认的序号样式，Safari / VoiceOver 会因此不再把它当列表读
    <ol role="list" className="space-y-3">
      {items.map((item, i) => (
        <li
          key={item}
          className="flex items-center gap-4 rounded-2xl border border-border/80 bg-card p-3 shadow-sm sm:gap-5 sm:p-3.5"
        >
          <span className="relative flex h-14 w-14 shrink-0 items-center justify-center" aria-hidden="true">
            {icons[i]}
            <span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gold-deep text-[11px] font-bold leading-none text-white shadow">
              {i + 1}
            </span>
          </span>
          <span className="min-w-0 flex-1 text-[15px] leading-relaxed">{item}</span>
        </li>
      ))}
    </ol>
  );
}

/** nowrapFirst：第一列是几个字的行标题（中日文的「所要時間」这类）时不让它折行，避免被右边长文字挤成一字一行 */
function GuideTable({
  head,
  rows,
  note,
  nowrapFirst = false,
}: {
  head: string[];
  rows: GuideTableRow[];
  note?: string;
  nowrapFirst?: boolean;
}) {
  const rich = rows.some((r) => r.lead || r.cellVisuals || r.swatches);
  // 带图的表格有 3 列以上时，手机上每一行改成一张小卡（列标题用 data-label 显示在每格上方），
  // 不再整张表左右滑动、把色块藏到屏幕外；桌面和不带图的老表格保持原样
  const stack = rich && head.length >= 3;
  return (
    <div>
      <div className={`overflow-x-auto ${rich ? "rounded-2xl border border-border bg-card shadow-sm" : "rounded-lg border border-border"}`}>
        <table
          role={stack ? "table" : undefined}
          className={`w-full border-collapse text-left text-sm ${rich ? (stack ? "sm:min-w-[32rem] max-sm:block" : "") : "min-w-[32rem]"}`}
        >
          <thead
            role={stack ? "rowgroup" : undefined}
            className={`${rich ? "bg-gradient-to-r from-primary/[0.06] to-gold/10" : "bg-muted/40"} text-foreground ${stack ? "max-sm:sr-only" : ""}`}
          >
            <tr role={stack ? "row" : undefined}>
              {head.map((h) => (
                <th key={h} role={stack ? "columnheader" : undefined} className={rich ? "px-3.5 py-3 font-semibold" : "px-3 py-2 font-semibold"}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role={stack ? "rowgroup" : undefined} className={stack ? "max-sm:block" : undefined}>
            {rows.map((row) => {
              // 最后一格带色块时它是"宽格"，手机上单独占一整行；其余值格按列数平分一行
              const wideLast = Boolean(row.swatches);
              const cols = Math.max(1, row.cells.length - 1 - (wideLast ? 1 : 0));
              return (
                <tr
                  key={row.cells[0]}
                  role={stack ? "row" : undefined}
                  style={stack ? ({ "--cols": cols } as CSSProperties) : undefined}
                  className={`border-t border-border ${rich ? "align-middle" : "align-top"} ${
                    stack ? "max-sm:grid max-sm:gap-x-3 max-sm:gap-y-3 max-sm:p-3.5 max-sm:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]" : ""
                  }`}
                >
                  {row.cells.map((cell, ci) => {
                    const text =
                      ci === 0 && row.href ? (
                        <Link href={row.href} className="text-primary underline-offset-4 hover:underline">
                          {cell}
                        </Link>
                      ) : (
                        cell
                      );
                    if (!rich) {
                      return (
                        <td
                          key={ci}
                          className={
                            ci === 0
                              ? `px-3 py-2 font-medium text-foreground${nowrapFirst ? " whitespace-nowrap" : ""}`
                              : "px-3 py-2"
                          }
                        >
                          {text}
                        </td>
                      );
                    }
                    const visual = row.cellVisuals?.[ci];
                    const isWide = wideLast && ci === row.cells.length - 1;
                    const labelled = stack && ci > 0 && !isWide;
                    return (
                      <td
                        key={ci}
                        role={stack ? "cell" : undefined}
                        data-label={labelled ? head[ci] : undefined}
                        className={[
                          "px-3.5 py-3",
                          ci === 0 ? "font-medium text-foreground" : "",
                          // 窄屏三列平分，俄语 / 德语的长词放不下时用断字，不撑出横向滚动条
                          stack ? "max-sm:p-0 max-sm:hyphens-auto max-sm:[overflow-wrap:anywhere]" : "",
                          stack && (ci === 0 || isWide) ? "max-sm:col-span-full" : "",
                          labelled
                            ? "max-sm:before:mb-1.5 max-sm:before:block max-sm:before:text-[11px] max-sm:before:font-semibold max-sm:before:uppercase max-sm:before:tracking-wide max-sm:before:text-foreground/60 max-sm:before:content-[attr(data-label)]"
                            : "",
                        ].join(" ")}
                      >
                        {ci === 0 ? (
                          <div className="flex items-center gap-3">
                            {row.lead && (
                              <span className="shrink-0" aria-hidden="true">
                                {row.lead}
                              </span>
                            )}
                            <span>{text}</span>
                          </div>
                        ) : (
                          <>
                            {visual && (
                              <span className="mb-1.5 block" aria-hidden="true">
                                {visual}
                              </span>
                            )}
                            {isWide && row.swatches && <SwatchRow colors={row.swatches} size="sm" className="mb-2" />}
                            {text}
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {note && <p className="mt-3 text-sm">{note}</p>}
    </div>
  );
}

export function ToolGuide({ sections }: { sections: { title: string; blocks: GuideBlock[] }[] }) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.title} className="mx-auto max-w-3xl px-4 pb-10">
          <h2 className="mb-4 text-2xl font-semibold">{section.title}</h2>
          <div className="space-y-4 leading-relaxed text-muted-foreground">
            {section.blocks.map((block, bi) => {
              if (block.type === "steps") return <StepsList key={bi} items={block.items} icons={block.icons} />;
              if (block.type === "table") {
                return <GuideTable key={bi} head={block.head} rows={block.rows} note={block.note} nowrapFirst={block.nowrapFirst} />;
              }
              if (block.type === "visual") {
                return (
                  <figure
                    key={bi}
                    className="mx-auto flex max-w-md flex-col items-center rounded-3xl border border-border bg-gradient-to-b from-card to-primary/[0.05] px-5 py-6 shadow-sm"
                  >
                    <div aria-hidden="true">{block.node}</div>
                    {block.caption && <figcaption className="mt-4 text-center text-sm">{block.caption}</figcaption>}
                  </figure>
                );
              }
              return (
                <div key={bi} className="space-y-3">
                  {block.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                  {block.link && (
                    <p>
                      <Link href={block.link.href} className="font-medium text-primary underline-offset-4 hover:underline">
                        {block.link.label}
                      </Link>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

export function ToolRelated({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <section className="mx-auto max-w-3xl px-4 pb-16">
      <h2 className="mb-4 text-2xl font-semibold">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="inline-block rounded-full border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
