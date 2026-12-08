import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chordsIn,
  parseChordPro,
  shapeFor,
  transpose,
  validateContent,
} from "../src/music";
import { decodeSaved, decodeBackup, MAX_BACKUP_CHARS } from "../src/storage";
import catalogue from "../src/catalogue.json";
test("transpose keeps quality and transposes slash bass independently", () => {
  assert.equal(transpose("Bbmaj7/D", 2), "Cmaj7/E");
  assert.equal(transpose("Am", -2), "Gm");
  assert.equal(transpose("F#7", 7), "C#7");
  assert.equal(transpose("N.C.", 2), "N.C.");
  assert.equal(transpose("Bb", 0), "Bb");
});
test("all chromatic roots wrap and reverse correctly", () => {
  const roots = [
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
  for (const root of roots)
    for (let offset = -24; offset <= 24; offset++)
      assert.equal(
        transpose(transpose(root + "m7", offset), -offset),
        root + "m7",
      );
});
test("ChordPro retains leading lyric, adjacent chords, section and blank lines", () => {
  const lines = parseChordPro(
    "{section: Verse}\r\nHello [C]world[G][Am] again\r\n",
  );
  assert.equal(lines[0].section, "Verse");
  assert.deepEqual(lines[1].segments, [
    { chord: undefined, text: "Hello " },
    { chord: "C", text: "world" },
    { chord: "G", text: "" },
    { chord: "Am", text: " again" },
  ]);
  assert.equal(lines[2].segments[0].text, "");
  assert.deepEqual(chordsIn("[C]x [G]y [C]z", 2), ["D", "A"]);
});
test("fingering agrees with standard-tuning pitch classes for major and minor chords", () => {
  const roots = [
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
  const tuning = [4, 9, 2, 7, 11, 4];
  for (let r = 0; r < 12; r++)
    for (const suffix of ["", "m"]) {
      const shape = shapeFor(roots[r] + suffix)!;
      assert.equal(shape.length, 6);
      const allowed = [r, (r + (suffix ? 3 : 4)) % 12, (r + 7) % 12];
      shape.forEach((f, i) => {
        if (f !== null)
          assert.ok(allowed.includes((tuning[i] + f) % 12), roots[r] + suffix);
      });
    }
  assert.equal(shapeFor("Cmaj9/G"), null);
});
test("invalid input is rejected and restored state is bounded to known songs", () => {
  assert.ok(validateContent("no chords"));
  assert.ok(validateContent("[C]".repeat(17000)));
  assert.equal(validateContent("[Am]practice"), null);
  assert.throws(() => decodeSaved("{broken", ["song-1"]));
  const value = decodeSaved(
    JSON.stringify({
      favorites: ["song-1", "song-1", "unknown"],
      contents: { "song-1": "[C]x", unknown: "y" },
      fontSize: 900,
    }),
    ["song-1"],
  );
  assert.deepEqual(value, {
    favorites: ["song-1"],
    contents: { "song-1": "[C]x" },
    fontSize: 28,
  });
  assert.throws(() => decodeSaved("[]", []));
});
test("ten unique source-linked catalogue entries have no copied lyrics", () => {
  assert.equal(catalogue.length, 10);
  assert.equal(new Set(catalogue.map((s) => s.id)).size, 10);
  for (const s of catalogue) {
    assert.equal(new URL(s.sourceUrl).hostname, "chordlagubali.blogspot.com");
    assert.equal(s.contentStatus, "awaiting-user-content");
  }
});

test("inherited object names are never returned as chord diagrams", () => {
  for (const value of ["constructor", "__proto__", "toString", "valueOf"])
    assert.equal(shapeFor(value), null);
});

test("largest valid exported backup survives JSON escaping and round-trips", () => {
  const ids = catalogue.map((song) => song.id);
  const chart = "[C]" + "\u0000".repeat(49997);
  const saved = {
    favorites: ids,
    contents: Object.fromEntries(ids.map((id) => [id, chart])),
    fontSize: 18,
  };
  const raw = JSON.stringify(saved, null, 2);
  assert.ok(raw.length > 550000);
  assert.ok(raw.length <= MAX_BACKUP_CHARS);
  assert.deepEqual(decodeBackup(raw, ids), saved);
  assert.throws(() => decodeBackup(" ".repeat(MAX_BACKUP_CHARS + 1), ids));
  assert.throws(() => decodeSaved(" ".repeat(MAX_BACKUP_CHARS + 1), ids));
  for (const bad of [
    "{}",
    "[]",
    '{"favorites":[],"contents":[],"fontSize":18}',
  ])
    assert.throws(() => decodeBackup(bad, ids));
});
