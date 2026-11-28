"use client";

import { Link } from "@/i18n/navigation";
import { SEASON_SLUGS, seasonPalette, type SeasonSlug } from "@/lib/color-report";

const FAMILIES = ["spring", "summer", "autumn", "winter"] as const;

/** 12 个季型的选择面板（按春夏秋冬分组）：买前扫一扫和图片取色共用 */
export function SeasonPicker({
  title,
  names,
  familyNames,
  selected,
  onPick,
  unknownText,
  unknownCta,
}: {
  title: string;
  names?: Record<string, Record<string, string>>;
  familyNames: Record<(typeof FAMILIES)[number], string>;
  selected: SeasonSlug | null;
  onPick: (slug: SeasonSlug) => void;
  unknownText: string;
  unknownCta: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="report-serif text-center text-lg font-semibold">{title}</p>
      <div className="mt-4 space-y-4">
        {FAMILIES.map((family) => {
          const slugs = SEASON_SLUGS.filter((slug) => seasonPalette(slug)?.parentSeason === family);
          return (
            <div key={family}>
              <p className="rp-label mb-2">{familyNames[family]}</p>
              <div className="grid grid-cols-3 gap-2">
                {slugs.map((slug) => {
                  const palette = seasonPalette(slug);
                  const active = selected === slug;
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => onPick(slug)}
                      aria-pressed={active}
                      className={`rounded-xl border px-2 py-2.5 text-center transition ${
                        active ? "border-primary bg-primary/5" : "border-border bg-background hover:border-primary/50"
                      }`}
                    >
                      <span className="flex justify-center gap-0.5" aria-hidden>
                        {(palette?.bestColors ?? []).slice(0, 4).map((c) => (
                          <span key={c.hex} className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                        ))}
                      </span>
                      <span className="mt-1.5 block text-[11px] font-medium leading-tight text-foreground/85">
                        {names?.[slug]?.name ?? palette?.name ?? slug}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-5 text-center text-xs text-muted-foreground">
        {unknownText}{" "}
        <Link href="/try?type=color_analysis" className="font-semibold text-primary underline-offset-2 hover:underline">
          {unknownCta}
        </Link>
      </p>
    </div>
  );
}
