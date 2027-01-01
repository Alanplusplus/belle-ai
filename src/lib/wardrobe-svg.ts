import type { WardrobeGroup } from "./season-wardrobe";

function text(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// Server-render the download link: no canvas, font requests or JS required.
// Use system fonts for the local script, and a separate baseline for each HEX
// so white and very dark swatches are equally legible in the saved image.
export function wardrobeSvgUri({
  title, look, note, source, groups,
}: {
  title: string;
  look: string;
  note: string;
  source: string;
  groups: WardrobeGroup[];
}) {
  let y = 212;
  const sections = groups.map(({ label, hexes }) => {
    const heading = `<text x="68" y="${y}" font-size="29" font-weight="600">${text(label)}</text>`;
    const chips = hexes.map((hex, i) => {
      const x = 68 + (i % 5) * 216;
      const top = y + 18 + Math.floor(i / 5) * 138;
      return `<rect x="${x}" y="${top}" width="200" height="86" rx="12" fill="${hex}" stroke="#000" stroke-opacity=".12"/>
<text x="${x + 100}" y="${top + 116}" text-anchor="middle" font-family="monospace" font-size="26">${hex}</text>`;
    });
    y += 56 + Math.ceil(hexes.length / 5) * 138;
    return heading + chips.join("");
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 1200 1800" font-family="sans-serif" fill="#1F1F2E">
<title>${text(title)}</title>
<rect width="1200" height="1800" fill="#FFF9F5"/>
<g text-anchor="middle">
<text x="600" y="44" font-size="24" font-weight="700" letter-spacing="4" fill="#8E3C63">BELLE AI</text>
<text x="600" y="103" font-size="44" font-weight="700">${text(title)}</text>
<text x="600" y="150" font-size="22">${text(look)}</text>
</g>
${sections.join("")}
<g text-anchor="middle" font-size="20">
<text x="600" y="1728">${text(note)}</text>
<text x="600" y="1765" fill="#8E3C63">${text(source)}</text>
</g>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
