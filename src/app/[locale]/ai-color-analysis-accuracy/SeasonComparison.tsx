"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";

type Season = { slug: string; name: string; colors: string[] };

/** Compare reported results locally. This control never needs the original photos. */
export default function SeasonComparison({
  seasons, label, same, different,
}: {
  seasons: Season[];
  label: string;
  same: string;
  different: string;
}) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");

  function picker(id: string, value: string, onSelect: (value: string) => void) {
    const selected = seasons.find((season) => season.slug === value);
    return (
      <div className="min-w-0">
        <label className="text-sm font-medium">
          {id} · {label}
          <select
            className="mt-2 block w-full rounded-lg border border-border bg-background p-3 text-base"
            value={value}
            onChange={(event) => onSelect(event.target.value)}
          >
            <option value="">—</option>
            {seasons.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </label>
        {selected && (
          <Link href={`/color-palette/${selected.slug}`} className="mt-3 block text-sm font-medium text-primary hover:underline">
            <span className="mb-2 flex overflow-hidden rounded-lg" aria-hidden="true">
              {selected.colors.map((hex) => (
                <span key={hex} className="h-12 flex-1" style={{ backgroundColor: hex }} title={hex} />
              ))}
            </span>
            {selected.name} →
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-xl border border-border p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {picker("A", a, setA)}
        {picker("B", b, setB)}
      </div>
      <div aria-live="polite" className="mt-4 text-sm leading-relaxed empty:hidden">
        {a && b && (a === b ? same : different)}
      </div>
    </div>
  );
}
