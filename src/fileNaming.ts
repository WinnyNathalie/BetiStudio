import { localDate } from "./brand";

export type NameTokens = {
  original: string;
  project: string;
  date?: string;
  time?: string;
  index?: number;
  preset?: string;
  width?: number;
  height?: number;
  ratio?: string;
  brand?: string;
  format?: string;
};

export const DEFAULT_NAMING_TEMPLATE = "{project}-{width}x{height}";

export const SUPPORTED_TOKENS = [
  "{original}",
  "{project}",
  "{date}",
  "{time}",
  "{index}",
  "{preset}",
  "{width}",
  "{height}",
  "{ratio}",
  "{brand}",
  "{format}",
] as const;

export function sanitizeSegment(raw: string): string {
  const printable = Array.from(raw.normalize("NFC"))
    .filter((ch) => ch.charCodeAt(0) >= 32)
    .join("");
  return printable
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 80);
}

export function formatFilename(
  template: string,
  tokens: NameTokens,
  ext: string,
  usedNames?: Set<string>,
): string {
  const now = new Date();
  const dateStr = tokens.date ?? localDate(now);
  const timeStr =
    tokens.time ??
    `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
  const indexStr = String((tokens.index ?? 0) + 1).padStart(3, "0");

  const map: Record<string, string> = {
    original: sanitizeSegment(tokens.original || "photo"),
    project: sanitizeSegment(tokens.project || tokens.original || "betistudio"),
    date: dateStr,
    time: timeStr,
    index: indexStr,
    preset: sanitizeSegment(tokens.preset || "custom"),
    width: String(tokens.width ?? 0),
    height: String(tokens.height ?? 0),
    ratio: sanitizeSegment((tokens.ratio || "original").replace(":", "x")),
    brand: sanitizeSegment(tokens.brand || ""),
    format: ext.toLowerCase(),
  };

  const rendered = (template.trim() || "{project}")
    .replace(/\{([a-z]+)\}/gi, (_, key: string) => map[key.toLowerCase()] ?? "")
    .replace(/-+/g, "-");

  const base = sanitizeSegment(rendered).slice(0, 96) || "betistudio";
  const cleanExt = ext.replace(/^\./, "").toLowerCase() || "jpg";
  let candidate = `${base}.${cleanExt}`;

  if (usedNames) {
    let suffix = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      candidate = `${base.slice(0, 90)}-${suffix}.${cleanExt}`;
      suffix += 1;
    }
    usedNames.add(candidate.toLowerCase());
  }
  return candidate;
}
