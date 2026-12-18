const COLOR_DICTIONARY: Record<string, string> = {
  black: "#111827",
  "matte black": "#1F2937",
  "jet black": "#09090B",
  charcoal: "#374151",
  white: "#FFFFFF",
  "off white": "#F5F5F0",
  cream: "#FFFDD0",
  ivory: "#FFFFF0",
  red: "#DC2626",
  crimson: "#991B1B",
  maroon: "#7F1D1D",
  merun: "#7F1D1D",
  burgundy: "#800020",
  wine: "#722F37",
  pink: "#EC4899",
  "baby pink": "#FBCFE8",
  rose: "#F43F5E",
  blue: "#2563EB",
  "navy blue": "#1E3A8A",
  navy: "#1E3A8A",
  "sky blue": "#38BDF8",
  sky: "#38BDF8",
  "royal blue": "#1D4ED8",
  denim: "#3B5998",
  teal: "#0D9488",
  cyan: "#06B6D4",
  green: "#16A34A",
  olive: "#556B2F",
  "army green": "#4B5320",
  mint: "#6EE7B7",
  emerald: "#059669",
  yellow: "#EAB308",
  mustard: "#CA8A04",
  gold: "#D4AF37",
  orange: "#EA580C",
  rust: "#B7410E",
  brown: "#78350F",
  coffee: "#6F4E37",
  chocolate: "#5C3A21",
  tan: "#D2B48C",
  beige: "#D6C7B2",
  khaki: "#C3B091",
  grey: "#6B7280",
  gray: "#6B7280",
  "ash grey": "#9CA3AF",
  ash: "#9CA3AF",
  silver: "#CBD5E1",
  purple: "#7C3AED",
  lavender: "#C4B5FD",
  violet: "#6D28D9",
  magenta: "#D946EF",
};

export function parseOptionMetaHex(metaJson?: string | null): string | null {
  if (!metaJson) return null;
  try {
    const parsed = JSON.parse(metaJson);
    if (typeof parsed?.hex === "string" && /^#[0-9a-fA-F]{3,8}$/.test(parsed.hex.trim())) {
      return parsed.hex.trim();
    }
  } catch {
    // ignore malformed metaJson
  }
  return null;
}

export function resolveColorHex(value: string, metaJson?: string | null): string | null {
  const metaHex = parseOptionMetaHex(metaJson);
  if (metaHex) return metaHex;

  const normalized = value.trim().toLowerCase().replace(/\s+/g, " ");
  if (COLOR_DICTIONARY[normalized]) return COLOR_DICTIONARY[normalized];

  // Try matching last word (e.g., "Dark Maroon" -> "maroon")
  const parts = normalized.split(" ");
  if (parts.length > 1 && COLOR_DICTIONARY[parts[parts.length - 1]]) {
    return COLOR_DICTIONARY[parts[parts.length - 1]];
  }

  if (typeof window !== "undefined" && typeof CSS !== "undefined" && CSS.supports("color", normalized)) {
    return normalized;
  }

  return null;
}

export function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.78;
}

export const PRESET_COLORS = [
  { name: "Black", hex: "#111827" },
  { name: "Matte Black", hex: "#1F2937" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Off White", hex: "#F5F5F0" },
  { name: "Navy Blue", hex: "#1E3A8A" },
  { name: "Sky Blue", hex: "#38BDF8" },
  { name: "Maroon", hex: "#7F1D1D" },
  { name: "Red", hex: "#DC2626" },
  { name: "Olive", hex: "#556B2F" },
  { name: "Ash Grey", hex: "#9CA3AF" },
  { name: "Beige", hex: "#D6C7B2" },
  { name: "Coffee", hex: "#6F4E37" },
];
