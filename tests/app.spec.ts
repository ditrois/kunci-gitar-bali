import { test, expect } from "@playwright/test";
import fs from "node:fs";

const browserErrors = new WeakMap<object, string[]>();
test.beforeEach(({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // This test intentionally disables networking after loading the app.
    if (
      message.type() === "error" &&
      message.text() !==
        "Failed to load resource: net::ERR_INTERNET_DISCONNECTED"
    )
      errors.push(message.text());
  });
});
test.afterEach(({ page }) => {
  expect(browserErrors.get(page)).toEqual([]);
});

test("offline catalogue, reader, persistence, diagrams, backup and restore", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Putri Bali, Lolot", exact: true }),
  ).toBeVisible();
  fs.mkdirSync("test-results/documentation-screenshots", { recursive: true });
  await page.screenshot({
    path: "test-results/documentation-screenshots/library.png",
    fullPage: true,
  });
  await page
    .getByRole("textbox", { name: "Cari lagu atau penyanyi" })
    .fill("dek ulik");
  await expect(
    page.getByRole("button", { name: "Sadar Beli, Dek Ulik", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Putri Bali, Lolot", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("textbox", { name: "Cari lagu atau penyanyi" }).fill("");
  await page
    .getByRole("button", { name: "Putri Bali, Lolot", exact: true })
    .click();
  const favorite = page.getByRole("button", { name: "☆ Favorit", exact: true });
  const icon = await favorite.locator("svg").boundingBox();
  expect(icon?.width).toBeGreaterThanOrEqual(20);
  await favorite.click();
  await page.getByRole("button", { name: "Tambah chord", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Isi chord pribadi" })
    .fill(
      "{section: Latihan asli}\n[C]Petik senar [G]perlahan\n[Am]Latihan [F]irama",
    );
  await expect
    .poll(async () =>
      Math.abs((await page.getByRole("dialog").boundingBox())?.y ?? Infinity),
    )
    .toBeLessThan(1);
  await page.screenshot({
    path: "test-results/documentation-screenshots/editor.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(
    page.getByText("Konfirmasi hak penggunaan sebelum menyimpan."),
  ).toBeVisible();
  await page
    .getByText("Saya berhak menggunakan konten ini.", { exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Saya berhak menggunakan konten ini" }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText("Petik senar", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "+ Nada", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "C#", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "C#", exact: true }).click();
  await expect(page.getByText("Fret: 9 · 11 · 11 · 10 · 9 · 9")).toBeVisible();
  await page
    .getByRole("button", { name: "Tutup diagram", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "A+", exact: true }).click();
  const lyric = await page
    .getByText("Petik senar", { exact: true })
    .boundingBox();
  expect(lyric?.width).toBeGreaterThan(50);
  expect(lyric?.y).toBeLessThan(844);
  await page.screenshot({
    path: "test-results/documentation-screenshots/reader.png",
    fullPage: true,
  });
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("kunci-gitar-bali.v1")),
    )
    .toContain("Petik senar");
  await page.reload();
  await expect(page.getByText("Petik senar", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "‹ Koleksi", exact: true }).click();
  await page.getByRole("button", { name: "Favorit (1)", exact: true }).click();
  await page
    .getByRole("button", { name: "Putri Bali, Lolot", exact: true })
    .click();
  await expect(page.getByText("Petik senar", { exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "+ Nada", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "C#", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "‹ Koleksi", exact: true }).click();
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Ekspor cadangan", exact: true })
    .click();
  const download = await downloadPromise;
  const backup = JSON.parse(fs.readFileSync((await download.path())!, "utf8"));
  expect(backup.contents["song-1"]).toContain("Petik senar");
  expect(backup.fontSize).toBe(20);
  await page
    .getByRole("button", { name: "Pulihkan cadangan", exact: true })
    .click();
  await page.getByRole("textbox", { name: "JSON cadangan" }).fill("{bad");
  await page
    .getByText("Saya berhak menggunakan konten ini.", { exact: true })
    .click();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(
    page.getByText("JSON cadangan tidak valid. Periksa kembali isinya."),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "JSON cadangan" })
    .fill(JSON.stringify(backup));
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText("Cadangan berhasil dipulihkan.")).toBeVisible();
  await context.setOffline(false);
});

test("original demo, empty states, and confirmed chart deletion", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Favorit (0)", exact: true }).click();
  await expect(
    page.getByText("Belum ada lagu favorit yang cocok"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Semua lagu", exact: true }).click();
  await page
    .getByRole("button", { name: "FullMoon, KIS Band", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Coba latihan asli", exact: true })
    .click();
  await expect(
    page.getByText(
      "Contoh buatan aplikasi. Ini bukan chord atau lirik FullMoon.",
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Tambah chord lagu", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Isi chord pribadi" })
    .fill("[Cmaj9/G]Latihan sendiri");
  await page
    .getByText("Saya berhak menggunakan konten ini.", { exact: true })
    .click();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await page.getByRole("button", { name: "Cmaj9/G", exact: true }).click();
  await expect(
    page.getByText(
      "Diagram untuk Cmaj9/G belum tersedia. Chord tetap ditampilkan pada catatan.",
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Tutup diagram", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Edit chord pribadi", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Hapus chord pribadi", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Konfirmasi hapus chord", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Konfirmasi hapus chord", exact: true })
    .click();
  await expect(page.getByText("Tambahkan chord milikmu")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("kunci-gitar-bali.v1")!).contents,
      ),
    )
    .toEqual({});
});

test("settings navigation, direct song links, and compact layout", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/song/song-1");
  await expect(page.getByText("Tambahkan chord milikmu")).toBeVisible();
  await page.getByRole("button", { name: "‹ Koleksi", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Putri Bali, Lolot", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
  await expect(page.getByText("Privat. Tanpa akun.")).toBeVisible();
  await page.screenshot({
    path: "test-results/documentation-screenshots/settings.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Semua lagu", exact: true }).click();
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(
    page.getByRole("button", { name: "Putri Bali, Lolot", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/documentation-screenshots/library-compact.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Putri Bali, Lolot", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Tambah chord", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("prototype-looking chart tokens cannot crash the diagram view", async ({
  page,
}) => {
  await page.goto("/song/song-1");
  await page.getByRole("button", { name: "Tambah chord", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Isi chord pribadi" })
    .fill("[C]Latihan [constructor]aman [__proto__]tetap [toString]teks");
  await page
    .getByText("Saya berhak menggunakan konten ini.", { exact: true })
    .click();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  for (const token of ["constructor", "__proto__", "toString"]) {
    await page.getByRole("button", { name: token, exact: true }).click();
    await expect(
      page.getByText(
        `Diagram untuk ${token} belum tersedia. Chord tetap ditampilkan pada catatan.`,
      ),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Tutup diagram", exact: true })
      .click();
  }
});
