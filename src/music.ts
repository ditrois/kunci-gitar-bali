export type Segment = { chord?: string; text: string };
export type Line = { section?: string; segments: Segment[] };
const SHARPS = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];
const FLATS: Record<string, string> = {
  Db: "C#",
  Eb: "D#",
  Gb: "F#",
  Ab: "G#",
  Bb: "A#",
  Cb: "B",
  Fb: "E",
  "B#": "C",
  "E#": "F",
};
function shiftRoot(root: string, offset: number): string {
  const index = SHARPS.indexOf(FLATS[root] ?? root);
  return index < 0 ? root : SHARPS[(((index + offset) % 12) + 12) % 12];
}
export function transpose(chord: string, offset: number): string {
  if (offset % 12 === 0) return chord;
  const match = /^([A-G](?:#|b)?)([^/]*)(?:\/([A-G](?:#|b)?))?$/.exec(chord);
  if (!match) return chord;
  return (
    shiftRoot(match[1], offset) +
    match[2] +
    (match[3] ? "/" + shiftRoot(match[3], offset) : "")
  );
}
export function parseChordPro(input: string): Line[] {
  return input
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((raw) => {
      const section = /^\{(?:section|comment|c):\s*(.*?)\}$/.exec(raw.trim());
      if (section) return { section: section[1], segments: [] };
      const segments: Segment[] = [];
      const regex = /\[([^\]\n]+)\]/g;
      let pending: string | undefined;
      let cursor = 0;
      for (const match of raw.matchAll(regex)) {
        const text = raw.slice(cursor, match.index);
        if (text || pending) segments.push({ chord: pending, text });
        pending = match[1];
        cursor = match.index! + match[0].length;
      }
      const text = raw.slice(cursor);
      if (text || pending || !segments.length)
        segments.push({ chord: pending, text });
      return { segments };
    });
}
export function chordsIn(input: string, offset: number): string[] {
  return [
    ...new Set(
      parseChordPro(input).flatMap((line) =>
        line.segments.flatMap((s) =>
          s.chord ? [transpose(s.chord, offset)] : [],
        ),
      ),
    ),
  ];
}
export function validateContent(value: string): string | null {
  if (!value.trim()) return "Isi catatan atau chord terlebih dahulu.";
  if (value.length > 50000) return "Maksimal 50.000 karakter per lagu.";
  if (!/\[[A-G](?:#|b)?[^\]\n]*\]/.test(value))
    return "Tambahkan setidaknya satu chord, contoh [C].";
  return null;
}
// Standard tuning, low E to high e. null means mute; 0 means open.
export const SHAPES: Record<string, (number | null)[]> = {
  C: [null, 3, 2, 0, 1, 0],
  Cm: [null, 3, 5, 5, 4, 3],
  D: [null, null, 0, 2, 3, 2],
  Dm: [null, null, 0, 2, 3, 1],
  E: [0, 2, 2, 1, 0, 0],
  Em: [0, 2, 2, 0, 0, 0],
  F: [1, 3, 3, 2, 1, 1],
  Fm: [1, 3, 3, 1, 1, 1],
  G: [3, 2, 0, 0, 0, 3],
  Gm: [3, 5, 5, 3, 3, 3],
  A: [null, 0, 2, 2, 2, 0],
  Am: [null, 0, 2, 2, 1, 0],
  B: [null, 2, 4, 4, 4, 2],
  Bm: [null, 2, 4, 4, 3, 2],
  C7: [null, 3, 2, 3, 1, 0],
  D7: [null, null, 0, 2, 1, 2],
  E7: [0, 2, 0, 1, 0, 0],
  G7: [3, 2, 0, 0, 0, 1],
  A7: [null, 0, 2, 0, 2, 0],
  B7: [null, 2, 1, 2, 0, 2],
};
export function shapeFor(chord: string): (number | null)[] | null {
  if (Object.hasOwn(SHAPES, chord)) return SHAPES[chord];
  const match = /^([A-G](?:#|b)?)(m?)$/.exec(chord);
  if (!match) return null;
  const root = SHARPS.indexOf(FLATS[match[1]] ?? match[1]);
  if (root < 0) return null;
  const fret = (root - 4 + 12) % 12;
  return [fret, fret + 2, fret + 2, fret + (match[2] ? 0 : 1), fret, fret];
}
export const DEMO =
  "{section: Latihan asli — bukan lagu dalam katalog}\n[C]Petik senar, [G]ikuti nada\n[Am]Latih perlahan, [F]nikmati irama\n\n{section: Pergantian chord}\n[C] [G] [Am] [F]";
