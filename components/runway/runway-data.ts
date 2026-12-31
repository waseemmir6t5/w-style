export type PieceKind = "jacket" | "shirt" | "kurta" | "trousers" | "shoes";
export type OutfitMode = "tailored" | "layered" | "kurta" | "casual";

export interface RunwayPiece {
  id: string;
  name: string;
  kind: PieceKind;
  tone: string;
  colorName: string;
  pricePkr: number;
  pin: { x: number; y: number };
  sizes: readonly string[];
}

export interface RunwayLook {
  id: string;
  name: string;
  edit: string;
  description: string;
  outfit: OutfitMode;
  art: {
    skin: string;
    hair: string;
    top: string;
    layer: string;
    trousers: string;
    shoes: string;
    accent: string;
  };
  pieces: readonly [RunwayPiece, RunwayPiece, RunwayPiece];
}

const sizes = ["S", "M", "L", "XL"] as const;

function piece(
  id: string,
  name: string,
  kind: PieceKind,
  tone: string,
  colorName: string,
  pricePkr: number,
  x: number,
  y: number
): RunwayPiece {
  return {
    id,
    name,
    kind,
    tone,
    colorName,
    pricePkr,
    pin: { x, y },
    sizes,
  };
}

export const RUNWAY_LOOKS: readonly RunwayLook[] = [
  {
    id: "city-01",
    name: "The Clean Commute",
    edit: "The City Edit",
    description: "Easy layers and clean lines for a day in the city.",
    outfit: "layered",
    art: {
      skin: "#bd8060",
      hair: "#25211f",
      top: "#e8e3d9",
      layer: "#33383a",
      trousers: "#424345",
      shoes: "#201f1e",
      accent: "var(--accent)",
    },
    pieces: [
      piece("city-01-jacket", "Everyday overshirt", "jacket", "#33383a", "Graphite", 7900, 50, 34),
      piece("city-01-shirt", "Soft cotton tee", "shirt", "#e8e3d9", "Warm white", 2900, 50, 48),
      piece("city-01-trousers", "Straight-fit trouser", "trousers", "#424345", "Charcoal", 5900, 50, 69),
    ],
  },
  {
    id: "city-02",
    name: "After Hours",
    edit: "The City Edit",
    description: "A darker palette with a little room to move.",
    outfit: "tailored",
    art: {
      skin: "#9b654c",
      hair: "#1d1b1a",
      top: "#eee9df",
      layer: "#596269",
      trousers: "#292a2b",
      shoes: "var(--ink)",
      accent: "var(--accent)",
    },
    pieces: [
      piece("city-02-jacket", "Relaxed city jacket", "jacket", "#596269", "Slate", 10900, 50, 34),
      piece("city-02-shirt", "Textured poplin shirt", "shirt", "#eee9df", "Ivory", 4600, 50, 48),
      piece("city-02-trousers", "Tapered evening trouser", "trousers", "#292a2b", "Ink", 6500, 50, 69),
    ],
  },
  {
    id: "gallery-01",
    name: "Quiet Form",
    edit: "Gallery Opening",
    description: "A modern kurta balanced with quiet neutral tones.",
    outfit: "kurta",
    art: {
      skin: "#c58d6b",
      hair: "#28221e",
      top: "#c6c2b8",
      layer: "#c6c2b8",
      trousers: "var(--line-strong)",
      shoes: "#4b4339",
      accent: "var(--accent)",
    },
    pieces: [
      piece("gallery-01-kurta", "Longline cotton kurta", "kurta", "#c6c2b8", "Stone", 8900, 50, 41),
      piece("gallery-01-trousers", "Lightweight straight trouser", "trousers", "var(--line-strong)", "Sand", 5400, 50, 69),
      piece("gallery-01-shoes", "Minimal leather loafer", "shoes", "#4b4339", "Brown", 7200, 50, 95),
    ],
  },
  {
    id: "gallery-02",
    name: "The Opening",
    edit: "Gallery Opening",
    description: "A soft jacket and crisp shirt for a considered entrance.",
    outfit: "tailored",
    art: {
      skin: "#a97153",
      hair: "#24201d",
      top: "#f0ece4",
      layer: "#77766f",
      trousers: "#373635",
      shoes: "#252321",
      accent: "var(--accent)",
    },
    pieces: [
      piece("gallery-02-jacket", "Unstructured blazer", "jacket", "#77766f", "Mushroom", 11900, 50, 34),
      piece("gallery-02-shirt", "Fine cotton shirt", "shirt", "#f0ece4", "Chalk", 4900, 50, 48),
      piece("gallery-02-trousers", "Pleated straight trouser", "trousers", "#373635", "Espresso", 6900, 50, 69),
    ],
  },
  {
    id: "studio-01",
    name: "Soft Utility",
    edit: "Studio Day",
    description: "Comfort-first pieces with a practical, relaxed shape.",
    outfit: "casual",
    art: {
      skin: "#bb8060",
      hair: "#24201e",
      top: "#ddd8ca",
      layer: "#777c70",
      trousers: "#55574e",
      shoes: "#33352f",
      accent: "var(--accent)",
    },
    pieces: [
      piece("studio-01-jacket", "Utility overshirt", "jacket", "#777c70", "Olive", 8500, 50, 34),
      piece("studio-01-shirt", "Relaxed jersey tee", "shirt", "#ddd8ca", "Oat", 3200, 50, 48),
      piece("studio-01-trousers", "Drawstring easy trouser", "trousers", "#55574e", "Moss", 5600, 50, 69),
    ],
  },
  {
    id: "studio-02",
    name: "Work in Ease",
    edit: "Studio Day",
    description: "A breathable shirt and easy layers for a long creative day.",
    outfit: "kurta",
    art: {
      skin: "#9d684e",
      hair: "#201d1b",
      top: "#a8b7b2",
      layer: "#a8b7b2",
      trousers: "#35403e",
      shoes: "#252927",
      accent: "var(--accent)",
    },
    pieces: [
      piece("studio-02-kurta", "Relaxed everyday kurta", "kurta", "#a8b7b2", "Sage", 7600, 50, 41),
      piece("studio-02-trousers", "Tapered cotton trouser", "trousers", "#35403e", "Deep green", 5800, 50, 69),
      piece("studio-02-shoes", "Canvas low-top", "shoes", "#252927", "Black", 4400, 50, 95),
    ],
  },
];

export const RUNWAY_STORAGE_KEY = "ws_runway_styling_bag_v1";
