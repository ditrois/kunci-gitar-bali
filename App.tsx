import React, { useEffect, useRef, useState } from "react";
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import catalogue from "./src/catalogue.json";
import {
  chordsIn,
  DEMO,
  parseChordPro,
  shapeFor,
  transpose,
  validateContent,
} from "./src/music";
import { decodeSaved, EMPTY, Saved } from "./src/storage";
const KEY = "kunci-gitar-bali.v1";
type Song = (typeof catalogue)[number];
function Button({
  label,
  onPress,
  selected = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        selected && styles.buttonSelected,
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text style={[styles.buttonText, selected && { color: "#FFF" }]}>
        {label}
      </Text>
    </Pressable>
  );
}
function AppContent() {
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [selected, setSelected] = useState<Song | null>(null);
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [artist, setArtist] = useState("Semua");
  const [offset, setOffset] = useState(0);
  const [demo, setDemo] = useState(false);
  const [awake, setAwake] = useState(false);
  const [chord, setChord] = useState<string | null>(null);
  const [editor, setEditor] = useState(false);
  const [draft, setDraft] = useState("");
  const [backupMode, setBackupMode] = useState(false);
  const [consent, setConsent] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const hydrated = useRef(false);
  const writeQueue = useRef(Promise.resolve());
  const ids = catalogue.map((s) => s.id);
  async function load() {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      setSaved(decodeSaved(raw, ids));
      setLoadError(false);
      hydrated.current = false;
      setReady(true);
    } catch {
      setLoadError(true);
      setMessage("Data lokal gagal dibaca. Coba lagi; data belum dihapus.");
    }
  }
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    writeQueue.current = writeQueue.current
      .then(() => AsyncStorage.setItem(KEY, JSON.stringify(saved)))
      .catch(() => {
        setMessage(
          "Perubahan belum tersimpan. Coba ubah kembali setelah ruang penyimpanan tersedia.",
        );
      });
  }, [saved, ready]);
  useEffect(() => {
    if (awake && selected)
      void activateKeepAwakeAsync("song-reader").catch(() => {
        setMessage("Layar tetap menyala tidak tersedia pada perangkat ini.");
        setAwake(false);
      });
    else void deactivateKeepAwake("song-reader");
    return () => {
      void deactivateKeepAwake("song-reader");
    };
  }, [awake, selected]);
  function open(song: Song) {
    setSelected(song);
    setOffset(0);
    setDemo(false);
    setAwake(false);
    setMessage("");
  }
  function closeEditor() {
    setEditor(false);
    setConfirmDelete(false);
  }
  function beginEdit(isBackup = false) {
    setBackupMode(isBackup);
    setDraft(isBackup ? "" : (saved.contents[selected!.id] ?? ""));
    setConsent(false);
    setEditor(true);
    setMessage("");
  }
  function saveContent() {
    if (!consent) {
      setMessage("Konfirmasi hak penggunaan sebelum menyimpan.");
      return;
    }
    if (backupMode) {
      try {
        const backup = JSON.parse(draft);
        if (
          !Array.isArray(backup?.favorites) ||
          !backup?.contents ||
          typeof backup.contents !== "object" ||
          Array.isArray(backup.contents) ||
          typeof backup.fontSize !== "number"
        )
          throw new Error("Invalid backup");
        const restored = decodeSaved(draft, ids);
        setSaved(restored);
        closeEditor();
        setMessage("Cadangan berhasil dipulihkan.");
      } catch {
        setMessage("JSON cadangan tidak valid. Periksa kembali isinya.");
      }
      return;
    }
    const error = validateContent(draft);
    if (error) {
      setMessage(error);
      return;
    }
    setSaved((v) => ({
      ...v,
      contents: { ...v.contents, [selected!.id]: draft },
    }));
    setDemo(false);
    closeEditor();
    setOffset(0);
    setMessage("Chord disimpan di perangkat ini.");
  }
  async function exportBackup() {
    try {
      const data = JSON.stringify(saved, null, 2);
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(
          new Blob([data], { type: "application/json" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = "kunci-gitar-bali-backup.json";
        a.click();
        URL.revokeObjectURL(url);
      } else
        await Share.share({
          message: data,
          title: "Cadangan Kunci Gitar Bali",
        });
    } catch {
      setMessage("Cadangan gagal dibagikan. Coba lagi.");
    }
  }
  const content = demo
    ? DEMO
    : selected
      ? (saved.contents[selected.id] ?? "")
      : "";
  const filtered = catalogue.filter(
    (s) =>
      (!favoritesOnly || saved.favorites.includes(s.id)) &&
      (artist === "Semua" || s.artist === artist) &&
      `${s.title} ${s.artist}`
        .toLocaleLowerCase("id")
        .includes(query.trim().toLocaleLowerCase("id")),
  );
  const shape = chord ? shapeFor(chord) : null;
  const pressedFrets =
    shape?.filter((f): f is number => f !== null && f > 0) ?? [];
  const startFret =
    pressedFrets.length && Math.max(...pressedFrets) > 4
      ? Math.min(...pressedFrets)
      : 1;
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>PETIK • NYANYI • NIKMATI</Text>
          <Text style={styles.brand}>
            Kunci Gitar Bali<Text style={{ color: "#BF6B42" }}>.</Text>
          </Text>
          <Text style={styles.muted}>Pop Bali, dekat di hati.</Text>
        </View>
        {!ready ? (
          <View style={styles.empty}>
            <Text style={styles.title}>
              {loadError ? "Penyimpanan belum tersedia" : "Membuka koleksi…"}
            </Text>
            <Text style={styles.body}>{message}</Text>
            {loadError && (
              <Button label="Coba baca lagi" onPress={() => void load()} />
            )}
          </View>
        ) : selected ? (
          <>
            <View style={styles.row}>
              <Button
                label="‹ Koleksi"
                onPress={() => {
                  setSelected(null);
                  setAwake(false);
                  setMessage("");
                }}
              />
              <Button
                label={
                  saved.favorites.includes(selected.id)
                    ? "★ Favorit"
                    : "☆ Favorit"
                }
                selected={saved.favorites.includes(selected.id)}
                onPress={() =>
                  setSaved((v) => ({
                    ...v,
                    favorites: v.favorites.includes(selected.id)
                      ? v.favorites.filter((id) => id !== selected.id)
                      : [...v.favorites, selected.id],
                  }))
                }
              />
            </View>
            <Text style={styles.artist}>{selected.artist.toUpperCase()}</Text>
            <Text style={styles.songTitle}>{selected.title}</Text>
            <Text style={styles.muted}>
              {demo
                ? "Latihan asli · tidak terkait dengan lagu ini"
                : content
                  ? "Chord pribadi · tersedia offline"
                  : "Informasi lagu tersedia offline"}
            </Text>
            <View style={styles.controls}>
              <Text style={styles.label}>
                Transpose {offset > 0 ? "+" : ""}
                {offset}
              </Text>
              <View style={styles.row}>
                <Button
                  label="− Nada"
                  disabled={!content || offset <= -11}
                  onPress={() => setOffset((v) => v - 1)}
                />
                <Button
                  label="Reset"
                  disabled={!content}
                  onPress={() => setOffset(0)}
                />
                <Button
                  label="+ Nada"
                  disabled={!content || offset >= 11}
                  onPress={() => setOffset((v) => v + 1)}
                />
              </View>
              <View style={styles.row}>
                <Button
                  label="A−"
                  disabled={saved.fontSize <= 14}
                  onPress={() =>
                    setSaved((v) => ({ ...v, fontSize: v.fontSize - 2 }))
                  }
                />
                <Button
                  label="A+"
                  disabled={saved.fontSize >= 28}
                  onPress={() =>
                    setSaved((v) => ({ ...v, fontSize: v.fontSize + 2 }))
                  }
                />
                <Button
                  label="Layar menyala"
                  selected={awake}
                  onPress={() => setAwake((v) => !v)}
                />
              </View>
            </View>
            {message && !editor ? (
              <Text accessibilityRole="alert" style={styles.notice}>
                {message}
              </Text>
            ) : null}
            <ScrollView
              style={styles.reader}
              contentContainerStyle={{ paddingBottom: 32 }}
            >
              {!content ? (
                <View style={styles.empty}>
                  <Text style={styles.title}>Tambahkan chord milikmu</Text>
                  <Text style={styles.body}>
                    Katalog ini menyimpan judul dan tautan sumber. Tambahkan
                    lirik dan chord yang boleh kamu gunakan untuk membacanya
                    tanpa internet.
                  </Text>
                  <Button label="Tambah chord" onPress={() => beginEdit()} />
                  <Button
                    label="Coba latihan asli"
                    onPress={() => {
                      setDemo(true);
                      setOffset(0);
                    }}
                  />
                </View>
              ) : (
                <>
                  {demo && (
                    <Text style={styles.notice}>
                      Contoh buatan aplikasi. Ini bukan chord atau lirik{" "}
                      {selected.title}.
                    </Text>
                  )}
                  <View style={styles.row}>
                    {chordsIn(content, offset).map((c) => (
                      <Button key={c} label={c} onPress={() => setChord(c)} />
                    ))}
                  </View>
                  {parseChordPro(content).map((line, i) =>
                    line.section ? (
                      <Text key={i} style={styles.section}>
                        {line.section}
                      </Text>
                    ) : (
                      <View key={i} style={styles.lyricLine}>
                        {line.segments.map((seg, j) => (
                          <View
                            key={j}
                            style={{ minHeight: saved.fontSize * 2.8 }}
                          >
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={
                                seg.chord
                                  ? `Diagram ${transpose(seg.chord, offset)}`
                                  : undefined
                              }
                              disabled={!seg.chord}
                              onPress={() =>
                                setChord(transpose(seg.chord!, offset))
                              }
                            >
                              <Text
                                style={[
                                  styles.chordText,
                                  { fontSize: saved.fontSize },
                                ]}
                              >
                                {seg.chord ? transpose(seg.chord, offset) : " "}
                              </Text>
                            </Pressable>
                            <Text
                              style={[
                                styles.lyricText,
                                { fontSize: saved.fontSize },
                              ]}
                            >
                              {seg.text || " "}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ),
                  )}
                  <Button
                    label={demo ? "Tambah chord lagu" : "Edit chord pribadi"}
                    onPress={() => beginEdit()}
                  />
                </>
              )}
              <View style={styles.source}>
                <Text style={styles.label}>Sumber katalog</Text>
                <Text style={styles.body}>
                  Chord Lagu Bali · judul diperiksa 5 Oktober 2026. Membuka
                  sumber membutuhkan internet.
                </Text>
                <Button
                  label="Buka sumber di browser ↗"
                  onPress={() =>
                    void Linking.openURL(selected.sourceUrl).catch(() =>
                      setMessage(
                        "Sumber tidak dapat dibuka. Periksa koneksi internet.",
                      ),
                    )
                  }
                />
              </View>
            </ScrollView>
          </>
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>KOLEKSI PERTAMA</Text>
              <Text style={styles.heroTitle}>
                {"Sepuluh lagu.\nSatu gitar."}
              </Text>
              <Text style={styles.body}>
                Simpan chord pribadi, atur nada, dan mainkan kapan saja.
              </Text>
              <Text style={styles.badge}>
                {catalogue.length} judul · {Object.keys(saved.contents).length}{" "}
                chord pribadi · tanpa akun
              </Text>
            </View>
            <TextInput
              accessibilityLabel="Cari lagu atau penyanyi"
              placeholder="Cari lagu atau penyanyi…"
              placeholderTextColor="#77776B"
              value={query}
              onChangeText={setQuery}
              style={styles.search}
            />
            <View style={styles.row}>
              <Button
                label="Semua lagu"
                selected={!favoritesOnly}
                onPress={() => setFavoritesOnly(false)}
              />
              <Button
                label={`Favorit (${saved.favorites.length})`}
                selected={favoritesOnly}
                onPress={() => setFavoritesOnly(true)}
              />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginVertical: 8 }}
            >
              <View style={styles.row}>
                {["Semua", ...new Set(catalogue.map((s) => s.artist))].map(
                  (a) => (
                    <Button
                      key={a}
                      label={a}
                      selected={artist === a}
                      onPress={() => setArtist(a)}
                    />
                  ),
                )}
              </View>
            </ScrollView>
            <Text style={styles.label}>{filtered.length} LAGU</Text>
            {filtered.map((s) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.title}, ${s.artist}`}
                onPress={() => open(s)}
                style={styles.songCard}
              >
                <View style={styles.number}>
                  <Text style={styles.numberText}>
                    {String(catalogue.indexOf(s) + 1).padStart(2, "0")}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{s.title}</Text>
                  <Text style={styles.muted}>
                    {s.artist} {saved.favorites.includes(s.id) ? "· ★" : ""}
                  </Text>
                  <Text style={styles.contentBadge}>
                    {saved.contents[s.id]
                      ? "CHORD PRIBADI OFFLINE"
                      : "TAMBAHKAN CHORD"}
                  </Text>
                </View>
                <Text style={styles.arrow}>›</Text>
              </Pressable>
            ))}
            {!filtered.length && (
              <View style={styles.empty}>
                <Text style={styles.title}>
                  {favoritesOnly
                    ? "Belum ada lagu favorit yang cocok"
                    : "Lagu tidak ditemukan"}
                </Text>
                <Text style={styles.body}>
                  Ubah pencarian atau filter penyanyi untuk melihat koleksi.
                </Text>
              </View>
            )}
            <View style={styles.source}>
              <Text style={styles.title}>Koleksimu, di perangkatmu.</Text>
              <Text style={styles.body}>
                Tanpa login, iklan, atau analitik. Chord pribadi hanya disimpan
                di perangkat ini. Ekspor cadangan sebelum menghapus aplikasi.
              </Text>
              <View style={styles.row}>
                <Button
                  label="Ekspor cadangan"
                  onPress={() => void exportBackup()}
                />
                <Button
                  label="Pulihkan cadangan"
                  onPress={() => beginEdit(true)}
                />
              </View>
              {message && !editor ? (
                <Text accessibilityRole="alert" style={styles.notice}>
                  {message}
                </Text>
              ) : null}
            </View>
          </ScrollView>
        )}
      </View>
      <Modal
        visible={editor}
        animationType="slide"
        onRequestClose={closeEditor}
      >
        <SafeAreaView style={styles.safe}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.modal}
          >
            <Text style={styles.title}>
              {backupMode ? "Pulihkan cadangan" : "Chord pribadi"}
            </Text>
            <Text style={styles.body}>
              {backupMode
                ? "Tempel JSON cadangan. Ini mengganti chord, favorit, dan ukuran teks yang tersimpan."
                : "Tempel atau tulis konten yang boleh kamu gunakan. Letakkan chord dalam kurung siku: [C]teks [G]berikutnya. Bagian: {section: Refrain}."}
            </Text>
            <TextInput
              accessibilityLabel={
                backupMode ? "JSON cadangan" : "Isi chord pribadi"
              }
              multiline
              value={draft}
              onChangeText={setDraft}
              maxLength={backupMode ? 550000 : 50000}
              placeholder={
                backupMode
                  ? '{"favorites": [], "contents": {}, "fontSize": 18}'
                  : "{section: Intro}\n[C] [G] [Am] [F]"
              }
              style={styles.editor}
              textAlignVertical="top"
              autoCorrect={false}
            />
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel="Saya berhak menggunakan konten ini"
              accessibilityState={{ checked: consent }}
              onPress={() => setConsent((v) => !v)}
              style={styles.consent}
            >
              <Text style={styles.body}>
                {consent ? "☑" : "☐"} Saya berhak menggunakan konten ini.
              </Text>
            </Pressable>
            {message && editor ? (
              <Text accessibilityRole="alert" style={styles.notice}>
                {message}
              </Text>
            ) : null}
            <View style={styles.row}>
              <Button label="Simpan" onPress={saveContent} />
              <Button label="Batal" onPress={closeEditor} />
              {!backupMode && selected && saved.contents[selected.id] && (
                <Button
                  label={
                    confirmDelete
                      ? "Konfirmasi hapus chord"
                      : "Hapus chord pribadi"
                  }
                  onPress={() => {
                    if (!confirmDelete) {
                      setConfirmDelete(true);
                      return;
                    }
                    setSaved((v) => {
                      const c = { ...v.contents };
                      delete c[selected.id];
                      return { ...v, contents: c };
                    });
                    closeEditor();
                    setMessage("Chord pribadi dihapus.");
                  }}
                />
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={!!chord}
        transparent
        animationType="none"
        onRequestClose={() => setChord(null)}
      >
        <View style={styles.overlay}>
          <View style={styles.diagram}>
            <Text style={styles.songTitle}>{chord}</Text>
            {shape ? (
              <>
                <Text style={styles.body}>Senar kiri → kanan: E A D G B e</Text>
                <View style={styles.fretLabels}>
                  {shape.map((f, i) => (
                    <Text key={i} style={styles.fretMark}>
                      {f === null ? "×" : f === 0 ? "○" : " "}
                    </Text>
                  ))}
                </View>
                {Array.from({ length: 5 }, (_, row) => (
                  <View key={row} style={styles.fretRow}>
                    <Text style={styles.fretNumber}>{startFret + row}</Text>
                    {shape.map((f, i) => (
                      <View key={i} style={styles.fretCell}>
                        <Text style={styles.fretDot}>
                          {f === startFret + row ? "●" : "│"}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))}
                <Text style={styles.body}>
                  Fret: {shape.map((f) => (f === null ? "x" : f)).join(" · ")}
                </Text>
                <Text style={styles.muted}>
                  × jangan dipetik · ○ senar terbuka. Titik pada fret yang sama
                  bisa memakai barre.
                </Text>
              </>
            ) : (
              <Text style={styles.body}>
                Diagram untuk {chord} belum tersedia. Chord tetap ditampilkan
                pada catatan.
              </Text>
            )}
            <Button label="Tutup diagram" onPress={() => setChord(null)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8F5EF" },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: 22,
  },
  header: { paddingTop: 18, paddingBottom: 20 },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    color: "#6B7055",
  },
  brand: {
    fontSize: 30,
    fontWeight: "800",
    color: "#25392F",
    letterSpacing: -1,
    marginVertical: 5,
  },
  muted: { fontSize: 14, color: "#66695D", lineHeight: 21 },
  hero: {
    backgroundColor: "#EAEEDF",
    padding: 24,
    borderRadius: 20,
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 40,
    fontWeight: "800",
    color: "#25392F",
    lineHeight: 45,
    marginVertical: 12,
    letterSpacing: -1,
  },
  body: { fontSize: 15, color: "#515749", lineHeight: 23, marginVertical: 8 },
  badge: { fontSize: 12, color: "#4F624B", fontWeight: "700", marginTop: 10 },
  search: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#DCDDD1",
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    marginBottom: 12,
    color: "#25392F",
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  button: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: "#ECECE2",
    justifyContent: "center",
    marginVertical: 3,
  },
  buttonSelected: { backgroundColor: "#335A43" },
  buttonText: { fontSize: 14, fontWeight: "700", color: "#335A43" },
  label: {
    fontSize: 12,
    fontWeight: "800",
    color: "#626D57",
    letterSpacing: 1,
    marginVertical: 10,
  },
  songCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: "#E1E2D7",
  },
  number: {
    backgroundColor: "#E9EADF",
    borderRadius: 13,
    width: 46,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: { fontSize: 16, color: "#657358", fontWeight: "700" },
  cardTitle: {
    fontSize: 18,
    color: "#25392F",
    fontWeight: "700",
    marginBottom: 3,
  },
  contentBadge: {
    fontSize: 9,
    fontWeight: "800",
    color: "#8F5A36",
    letterSpacing: 0.8,
    marginTop: 5,
  },
  arrow: { fontSize: 32, color: "#707A64" },
  artist: {
    fontSize: 12,
    letterSpacing: 2,
    color: "#8F5A36",
    fontWeight: "800",
    marginTop: 20,
  },
  songTitle: {
    fontSize: 30,
    fontWeight: "800",
    color: "#25392F",
    marginVertical: 7,
  },
  controls: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#DCDDD1",
    paddingVertical: 8,
    marginTop: 17,
  },
  reader: { flex: 1, marginTop: 12 },
  empty: { paddingVertical: 26, gap: 10 },
  title: { fontSize: 22, fontWeight: "800", color: "#25392F" },
  section: {
    fontSize: 14,
    fontWeight: "800",
    color: "#63754E",
    marginTop: 22,
    marginBottom: 10,
  },
  lyricLine: { flexDirection: "row", flexWrap: "wrap", marginBottom: 8 },
  chordText: { fontWeight: "800", color: "#8F4D2A", lineHeight: 32 },
  lyricText: { color: "#25392F", lineHeight: 30 },
  source: {
    marginTop: 28,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: "#DCDDD1",
  },
  notice: {
    color: "#75401F",
    backgroundColor: "#F2E4D4",
    padding: 12,
    borderRadius: 8,
    lineHeight: 21,
    marginVertical: 8,
  },
  modal: { padding: 24, maxWidth: 720, width: "100%", alignSelf: "center" },
  editor: {
    minHeight: 280,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#DCDDD1",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#25392F",
    marginVertical: 14,
  },
  consent: { minHeight: 48, justifyContent: "center" },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(24,39,29,.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  diagram: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#F8F5EF",
    padding: 24,
    borderRadius: 22,
  },
  fretLabels: { flexDirection: "row", paddingLeft: 22, marginTop: 16 },
  fretMark: { flex: 1, textAlign: "center", color: "#335A43", fontSize: 20 },
  fretRow: { flexDirection: "row", height: 34 },
  fretNumber: {
    width: 22,
    fontSize: 12,
    color: "#66695D",
    alignSelf: "center",
  },
  fretCell: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: "#9A9F8B",
    alignItems: "center",
    justifyContent: "center",
  },
  fretDot: { fontSize: 24, color: "#335A43" },
});
