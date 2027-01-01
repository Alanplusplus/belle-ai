"use client";

import { useState } from "react";
import type { WardrobeGroup } from "@/lib/season-wardrobe";

export function WardrobeSwatches({
  groups, initialPair, hint, copy, copied, manual,
}: {
  groups: WardrobeGroup[];
  initialPair: [string, string];
  hint: string;
  copy: string;
  copied: string;
  manual: string;
}) {
  const [pair, setPair] = useState(initialPair);
  const [status, setStatus] = useState("");

  function select(hex: string) {
    setPair(([left, right]) => right === hex ? [left, right] : [right, hex]);
    setStatus("");
  }

  async function copyHex(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setStatus(`${copied}: ${hex}`);
    } catch {
      // The text beside each copy button remains selectable on insecure
      // origins and in browsers that deny clipboard access.
      setStatus(manual);
    }
  }

  return (
    <div className="mt-5">
      <p className="text-sm [@media(scripting:none)]:hidden">{hint}</p>
      {/* Keep both samples together below the site header and section nav. */}
      <div className="sticky top-28 z-20 bg-background py-2 print:hidden [@media(scripting:none)]:hidden [@media(max-height:480px)]:static">
        <div className="flex overflow-hidden rounded-xl border border-border" aria-live="polite">
          {pair.map((hex, index) => (
            <div key={hex} style={{ backgroundColor: hex }} className="flex h-20 flex-1 items-center justify-center">
              <div className="flex items-center rounded-full bg-white pl-3 shadow-sm">
                <span className="mr-1 text-xs font-bold text-primary-dark">{index === 0 ? "A" : "B"}</span>
                <code className="select-all text-xs">{hex}</code>
                <button
                  type="button"
                  aria-label={`${copy} ${hex}`}
                  title={copy}
                  onClick={() => copyHex(hex)}
                  className="grid size-11 cursor-pointer place-items-center rounded-full text-primary-dark hover:bg-primary/10 focus-visible:outline-2"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <rect x="8" y="8" width="13" height="13" rx="2" />
                    <path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
        <p role="status" className="min-h-5 text-center text-xs text-primary-dark">{status}</p>
      </div>

      {groups.map(({ label, hexes }) => (
        <div key={label} className="mb-6">
          <h3 className="mb-3 font-semibold">{label}</h3>
          <ul className="grid grid-cols-5 gap-x-1 gap-y-3 min-[400px]:gap-x-2 md:grid-cols-10">
            {hexes.map((hex) => (
              <li key={hex} className="relative text-center">
                <div className="h-12 rounded-lg border border-black/10" style={{ backgroundColor: hex }} />
                <code className="select-all text-[11px] min-[400px]:text-xs">{hex}</code>
                <button
                  type="button"
                  aria-label={`${label} ${hex}`}
                  aria-pressed={pair.includes(hex)}
                  onClick={() => select(hex)}
                  className="absolute inset-0 scroll-mt-64 cursor-pointer rounded-lg hover:ring-1 hover:ring-primary focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:ring-2 aria-pressed:ring-primary-dark print:hidden [@media(scripting:none)]:hidden"
                >
                  {pair.includes(hex) && (
                    <span aria-hidden="true" className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-white text-xs font-bold shadow-sm">
                      {pair[0] === hex ? "A" : "B"}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
