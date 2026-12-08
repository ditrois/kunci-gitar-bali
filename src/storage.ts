export type Saved = {
  favorites: string[];
  contents: Record<string, string>;
  fontSize: number;
};
export const EMPTY: Saved = { favorites: [], contents: {}, fontSize: 18 };
// Ten 50k-character charts can expand sixfold when JSON escapes controls.
export const MAX_BACKUP_CHARS = 3_100_000;
function parseSaved(raw: string) {
  if (raw.length > MAX_BACKUP_CHARS) throw new Error("Cadangan terlalu besar");
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new Error("Data tersimpan tidak valid");
  return parsed;
}
export function decodeBackup(raw: string, ids: string[]): Saved {
  const parsed = parseSaved(raw);
  if (
    !Array.isArray(parsed.favorites) ||
    !parsed.contents ||
    typeof parsed.contents !== "object" ||
    Array.isArray(parsed.contents) ||
    typeof parsed.fontSize !== "number" ||
    !Number.isFinite(parsed.fontSize)
  )
    throw new Error("Cadangan tidak valid");
  return normalizeSaved(parsed, ids);
}
export function decodeSaved(raw: string | null, ids: string[]): Saved {
  if (!raw) return { ...EMPTY, favorites: [], contents: {} };
  return normalizeSaved(parseSaved(raw), ids);
}
function normalizeSaved(parsed: Record<string, unknown>, ids: string[]): Saved {
  const contents: Record<string, string> = {};
  if (parsed.contents && typeof parsed.contents === "object")
    for (const [id, value] of Object.entries(parsed.contents)) {
      if (
        ids.includes(id) &&
        typeof value === "string" &&
        value.length <= 50000
      )
        contents[id] = value;
    }
  return {
    favorites: Array.isArray(parsed.favorites)
      ? [
          ...new Set<string>(
            parsed.favorites.filter(
              (x: unknown) => typeof x === "string" && ids.includes(x),
            ),
          ),
        ]
      : [],
    contents,
    fontSize:
      typeof parsed.fontSize === "number" && Number.isFinite(parsed.fontSize)
        ? Math.min(28, Math.max(14, parsed.fontSize))
        : 18,
  };
}
