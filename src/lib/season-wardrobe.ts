import type { SeasonPalette } from "./color-palette-data";

// Editorial selections for clothing, not samples of skin or automatic tints of
// the PNG. The first top, layer and accent in each set form one suggested look.
type Wardrobe = {
  tops: string[];
  layers: string[];
  accents: string[];
  extraNeutrals: string[];
};

const WARDROBES: Record<string, Wardrobe> = {
  "light-spring": {
    // Melon, pale lagoon and marigold. Keep the lightness close even in layers.
    tops: ["#FFA98D", "#FFE3D8", "#FFD1D8", "#FFB566", "#FFF18C", "#E9F7AC", "#ABE8B1", "#B6F4E5", "#98D8F2", "#DDC2ED"],
    layers: ["#78C6C9", "#89B6DF", "#9CA3DA", "#96C792", "#B0CF77", "#E4DA95", "#E1AA58", "#DA9981", "#E78CA9", "#F4C6B7"],
    accents: ["#F6B737", "#FF8056", "#F96079", "#F67EBA", "#BE8FD1", "#56B4E5", "#24D9CD", "#38B985", "#8DD34F", "#D6E34A"],
    extraNeutrals: ["#E0DBCB"],
  },
  "warm-spring": {
    // Papaya, eucalyptus and saffron; bright greens rather than dusty sage.
    tops: ["#FFB89B", "#FFCE9F", "#FFF0A0", "#FFDC48", "#D4EC7B", "#91DD76", "#65D9A4", "#9CF1DA", "#64C4DC", "#F57996"],
    layers: ["#268D61", "#6AB636", "#ACC638", "#E0AA44", "#D88354", "#C65245", "#CF5575", "#AC5191", "#138BC0", "#16AFAC"],
    accents: ["#FFB200", "#FF7924", "#FC3714", "#EA2448", "#FF487F", "#CC3693", "#00AFE0", "#00C079", "#0EAE45", "#C1E400"],
    extraNeutrals: ["#FFF1DA"],
  },
  "bright-spring": {
    // Clear jade, peacock and citrus, with sharply defined light/dark options.
    tops: ["#18E89B", "#9FFFE2", "#62E2FF", "#8DA8FF", "#D694FF", "#FF78B8", "#FF9F7E", "#FFB926", "#FFF073", "#B7F54C"],
    layers: ["#006E94", "#0052CC", "#5238BA", "#A42492", "#D61759", "#C92D23", "#E07A00", "#78AB00", "#00994A", "#009884"],
    accents: ["#E5FF00", "#FF9400", "#FF3900", "#FF0050", "#FF28A3", "#E422E7", "#6236FF", "#00B4FF", "#00BB71", "#19EA37"],
    extraNeutrals: ["#FFF1CE"],
  },
  "light-summer": {
    // Shell pink, washed denim and sea glass. Pale blue-based pastels.
    tops: ["#FBD9E6", "#EDB3D5", "#E7CEFA", "#DCE5FF", "#C0E6F3", "#C2F0E6", "#ADDCC3", "#DDEBCC", "#FBF6C7", "#E8C3BB"],
    layers: ["#80A3C9", "#8091BF", "#A4A7CF", "#A392B5", "#B47CA3", "#CA8C98", "#99B8B2", "#72B6AB", "#69A7BD", "#CAE1DD"],
    accents: ["#6ED6CB", "#4ABEDF", "#82B3F5", "#9085DE", "#BC91D7", "#D878B3", "#F293B4", "#F16876", "#997381", "#78C999"],
    extraNeutrals: ["#858D9D"],
  },
  "cool-summer": {
    // Hydrangea, marine blue and rose; medium, blue-based contrasts.
    tops: ["#AAA8DE", "#CBBFEC", "#DFCEE2", "#E6B9CC", "#D993B5", "#CE7097", "#A1C1E9", "#ACCFCF", "#9DD9C1", "#71B7AB"],
    layers: ["#346480", "#4A85A7", "#6289CD", "#676DA7", "#645480", "#875D96", "#A56783", "#904A63", "#477F72", "#467385"],
    accents: ["#BC426D", "#A22452", "#C5549C", "#9D63BC", "#7E7AD1", "#495CCB", "#267DBA", "#289CB3", "#28A694", "#188365"],
    extraNeutrals: ["#DCE2EC"],
  },
  "soft-summer": {
    // Antique rose, faded slate and muted pine. Gray rather than brown bases.
    tops: ["#CB98A5", "#E0BDC5", "#D0C1CE", "#B5B7D3", "#B5C7D7", "#CCDDDE", "#A3C6BD", "#BED1BD", "#D9D6C8", "#BB9290"],
    layers: ["#556D87", "#7886A5", "#737191", "#79677A", "#88636A", "#756562", "#697E70", "#839794", "#526B6B", "#465161"],
    accents: ["#407565", "#4C8799", "#557CA9", "#6965A2", "#A77DAB", "#B7788C", "#B36666", "#7C465A", "#63506B", "#809B78"],
    extraNeutrals: ["#E9E7E9"],
  },
  "soft-autumn": {
    // Apricot, thyme and clay. Warm the softened hues with honey and olive.
    tops: ["#E6AC89", "#E7C1AE", "#DCB0AD", "#C499A1", "#C7946D", "#E5C578", "#D2D09B", "#B3BF96", "#9DBBAB", "#96B0B0"],
    layers: ["#656F47", "#738153", "#72816C", "#4F7473", "#5F7884", "#786474", "#895E5F", "#8D5943", "#A77646", "#A4995C"],
    accents: ["#AA5949", "#AE693E", "#CD9143", "#AE883D", "#ADAF62", "#73934D", "#498868", "#408B91", "#97647D", "#B6656C"],
    extraNeutrals: ["#F0E0C2"],
  },
  "warm-autumn": {
    // Honey, moss and petrol. Saturated earth colors with softened blues.
    tops: ["#E5A44F", "#F4C588", "#DDA37B", "#DD8166", "#C85D44", "#AD4743", "#BA9542", "#ABAB47", "#8AAB6D", "#58A58B"],
    layers: ["#555F22", "#71832C", "#3D6E43", "#225844", "#135D64", "#375469", "#664054", "#802E1A", "#994E23", "#A96944"],
    accents: ["#16899B", "#008D64", "#69A31E", "#BEBD23", "#EDBC54", "#EA7408", "#D8370E", "#BA261B", "#97233D", "#86375D"],
    extraNeutrals: ["#EAD4A9"],
  },
  "deep-autumn": {
    // Red ochre, dark spruce and antique gold. Keep flashes of light warm.
    tops: ["#AA3E29", "#C4652C", "#A9762D", "#D6A551", "#9E9936", "#67782A", "#338264", "#137879", "#873953", "#933127"],
    layers: ["#133F33", "#173D4C", "#292E45", "#412638", "#602138", "#622315", "#592F16", "#644F23", "#48481B", "#31521B"],
    accents: ["#E5AE25", "#B59114", "#7C922A", "#009750", "#12658B", "#7B397E", "#9E1C46", "#BA202C", "#DF5027", "#D27152"],
    extraNeutrals: ["#CFAD84"],
  },
  "deep-winter": {
    // Black cherry, inky blue and ice. The PNG's black is already a signature.
    tops: ["#92103E", "#7C144F", "#702174", "#502684", "#383C90", "#144E99", "#005D7F", "#007453", "#15553F", "#A71B2F"],
    layers: ["#062E48", "#122F6C", "#25134F", "#41005E", "#711433", "#5F0C19", "#400F17", "#18352F", "#003B41", "#393455"],
    accents: ["#E1F2FF", "#F7DFF2", "#BBA6FA", "#8A44CB", "#CC2080", "#D10045", "#B70065", "#2052CD", "#0086B2", "#00A28E"],
    extraNeutrals: ["#555966", "#ACB3C2"],
  },
  "cool-winter": {
    // Icy lilac, sapphire and cranberry. Crisp lights against cool darks.
    tops: ["#E6DFFF", "#FCDFF5", "#F19BD1", "#C27ADD", "#9077EC", "#86B4FF", "#79D6F0", "#B1F6EC", "#3FB6A9", "#AA498C"],
    layers: ["#163FA3", "#152561", "#33206F", "#492053", "#791651", "#970F34", "#5F142A", "#005348", "#006780", "#295D91"],
    accents: ["#D1004D", "#F12458", "#AA0069", "#B720BB", "#8327CD", "#5544DC", "#007DF2", "#009DD2", "#00B481", "#00735C"],
    extraNeutrals: ["#BFC5D1"],
  },
  "bright-winter": {
    // Fuchsia, ultramarine and cyan. Hard edges, jewel tones and icy tints.
    tops: ["#FA39CC", "#FF82BC", "#FFD7F5", "#DADEFF", "#A5FCFF", "#82FFE0", "#47EBBC", "#5DB4FF", "#8484FF", "#D26AFF"],
    layers: ["#2823C4", "#122857", "#4C008A", "#87009E", "#AB0060", "#CB0034", "#006F54", "#007E89", "#0069D1", "#354480"],
    accents: ["#00F5FF", "#00FF8C", "#D4FF00", "#FF004C", "#EB006F", "#E900F0", "#AE32FF", "#5033FF", "#005AFF", "#0096FF"],
    extraNeutrals: ["#939DAD"],
  },
};

export function wardrobeGroups(season: SeasonPalette) {
  const { tops, layers, accents, extraNeutrals } = WARDROBES[season.slug];
  const signature = season.bestColors.map(({ hex }) => hex);
  const neutrals = season.neutrals.map(({ hex }) => hex).filter((hex) => !signature.includes(hex));
  const groups = { signature, tops, layers, accents, neutrals: [...neutrals, ...extraNeutrals] };

  // Catch drift in the shared PNG data at static generation, before publishing
  // a wrong count, a duplicate, or an avoid color in a recommendation.
  const hexes = Object.values(groups).flat();
  const unique = new Set(hexes);
  if (
    hexes.length !== 45 || unique.size !== 45 ||
    hexes.some((hex) => !/^#[0-9A-F]{6}$/.test(hex)) ||
    season.avoidColors.some(({ hex }) => unique.has(hex.toUpperCase()))
  ) {
    throw new Error(`Invalid 45-color wardrobe for ${season.slug}`);
  }
  return groups;
}

export type WardrobeGroup = { label: string; hexes: string[] };
