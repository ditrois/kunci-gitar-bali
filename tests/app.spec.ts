import { test, expect } from "@playwright/test";
import fs from "node:fs";
test("offline catalogue, reader, persistence, diagrams, backup and restore", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Putri Bali, Lolot", exact: true }),
  ).toBeVisible();
  fs.mkdirSync("docs/screenshots", { recursive: true });
  await page.screenshot({
    path: "docs/screenshots/library.png",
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
  await page.getByRole("button", { name: "☆ Favorit", exact: true }).click();
  await page.getByRole("button", { name: "Tambah chord", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Isi chord pribadi" })
    .fill(
      "{section: Latihan asli}\n[C]Petik senar [G]perlahan\n[Am]Latihan [F]irama",
    );
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(
    page.getByText("Konfirmasi hak penggunaan sebelum menyimpan."),
  ).toBeVisible();
  await page
    .getByRole("checkbox", { name: "Saya berhak menggunakan konten ini" })
    .click();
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
  await page.screenshot({
    path: "docs/screenshots/reader.png",
    fullPage: true,
  });
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("kunci-gitar-bali.v1")),
    )
    .toContain("Petik senar");
  await page.reload();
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
    .getByRole("checkbox", { name: "Saya berhak menggunakan konten ini" })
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
    .getByRole("checkbox", { name: "Saya berhak menggunakan konten ini" })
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
