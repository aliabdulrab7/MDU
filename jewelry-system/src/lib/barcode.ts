export const BARCODE_PREFIXES: Record<string, string> = {
  RNG: "RING",
  BRL: "BRACELET",
  NKL: "NECKLACE",
  EAR: "EARRINGS",
  FSET: "FSET",
  FSETN: "FSETN",
  FSETB: "FSETB",
  FSETE: "FSETE",
  FSETR: "FSETR",
};

export const FSET_SUB_TYPES = ["FSETN", "FSETB", "FSETE", "FSETR"];

export const ITEM_CATEGORIES = [
  "RING",
  "BRACELET",
  "NECKLACE",
  "EARRINGS",
  "FSET",
  "FSETN",
  "FSETB",
  "FSETE",
  "FSETR",
];

export function detectItemType(barcode: string): string | null {
  const upper = barcode.toUpperCase();
  // Check longer prefixes first
  const sortedPrefixes = Object.keys(BARCODE_PREFIXES).sort(
    (a, b) => b.length - a.length
  );
  for (const prefix of sortedPrefixes) {
    if (upper.startsWith(prefix)) {
      return BARCODE_PREFIXES[prefix];
    }
  }
  return null;
}

export function isFsetSubItem(itemType: string): boolean {
  return FSET_SUB_TYPES.includes(itemType);
}

export function isFsetParent(itemType: string): boolean {
  return itemType === "FSET";
}

export function validateBarcode(barcode: string): {
  valid: boolean;
  error?: string;
  itemType?: string;
} {
  if (!barcode || barcode.trim().length === 0) {
    return { valid: false, error: "Barcode is required" };
  }

  const itemType = detectItemType(barcode);
  if (!itemType) {
    return {
      valid: false,
      error:
        "Invalid barcode prefix. Must start with: RNG, BRL, NKL, EAR, FSET, FSETN, FSETB, FSETE, or FSETR",
    };
  }

  return { valid: true, itemType };
}
