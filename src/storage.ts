export type Saved = {
  favorites: string[];
  contents: Record<string, string>;
  fontSize: number;
};
export const EMPTY: Saved = { favorites: [], contents: {}, fontSize: 18 };
export function decodeSaved(raw: string | null, ids: string[]): Saved {
  if (!raw) return { ...EMPTY, favorites: [], contents: {} };
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new Error("Data tersimpan tidak valid");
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
