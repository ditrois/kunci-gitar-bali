import React, { useEffect, useState } from "react";
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  Guitar,
  Heart,
  Music2,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  WifiOff,
  X,
} from "lucide-react-native";
import { Box } from "./ui/box";
import { Card } from "./ui/card";
import { Text } from "./ui/text";
import { Button as GSButton, ButtonText } from "./ui/button";
import { Input, InputField } from "./ui/input";
import { Textarea, TextareaInput } from "./ui/textarea";
import { Badge, BadgeText } from "./ui/badge";
import {
  Checkbox,
  CheckboxIndicator,
  CheckboxIcon,
  CheckboxLabel,
} from "./ui/checkbox";
import catalogue from "../catalogue.json";
import {
  chordsIn,
  DEMO,
  parseChordPro,
  shapeFor,
  transpose,
  validateContent,
} from "../music";
import { decodeSaved } from "../storage";
import { useSongbook } from "../state";
const C = { muted: "#96979F", amber: "#F1BA68", white: "#F7F5F0" };
const ART = ["#735547", "#586355", "#614F68", "#526272", "#685D42"];
function Button({
  label,
  onPress,
  selected = false,
  disabled = false,
  primary = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  primary?: boolean;
  icon?: React.ReactNode;
}) {
  const active = selected || primary;
  return (
    <GSButton
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      isDisabled={disabled}
      onPress={onPress}
      className={`min-h-11 h-auto rounded-xl px-4 py-3 gap-2 border ${active ? "bg-[#F1BA68] border-[#F1BA68]" : "bg-[#24252C] border-[#35363E]"}`}
    >
      <Box>{icon}</Box>
      <ButtonText
        className={`text-sm font-semibold ${active ? "text-[#171717]" : "text-[#E3E2E8]"}`}
      >
        {label}
      </ButtonText>
    </GSButton>
  );
}
function Notice({ children }: { children: React.ReactNode }) {
  return (
    <Box className="rounded-xl border border-[#675237] bg-[#2E261D] p-3 my-3">
      <Text
        accessibilityRole="alert"
        className="text-[#F1CC91] text-sm leading-5"
      >
        {children}
      </Text>
    </Box>
  );
}
function SongArt({ index, large = false }: { index: number; large?: boolean }) {
  return (
    <Box
      className={`${large ? "h-20 w-20 rounded-2xl" : "h-14 w-14 rounded-xl"} items-center justify-center overflow-hidden`}
      style={{ backgroundColor: ART[index % ART.length] }}
    >
      <Box className="absolute h-20 w-20 rounded-full border border-white/10" />
      <Box className="absolute h-12 w-12 rounded-full border border-white/20" />
      <Music2 size={large ? 32 : 23} color="#F3E9D9" strokeWidth={1.4} />
    </Box>
  );
}
export default function Songbook() {
  const { saved, setSaved, ready, loadError, storageError, retry } =
    useSongbook();
  const params = useLocalSearchParams<{ id?: string }>();
  const selected = catalogue.find((s) => s.id === params.id) ?? null;
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [settings, setSettings] = useState(false);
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
  const ids = catalogue.map((s) => s.id);
  useEffect(() => {
    if (!awake || !selected) return;
    let disposed = false;
    let active = false;
    const release = () => {
      void deactivateKeepAwake("song-reader").catch(() => {});
    };
    void activateKeepAwakeAsync("song-reader")
      .then(() => {
        active = true;
        if (disposed) release();
      })
      .catch(() => {
        if (!disposed) {
          setMessage("Layar tetap menyala tidak tersedia pada perangkat ini.");
          setAwake(false);
        }
      });
    return () => {
      disposed = true;
      if (active) release();
    };
  }, [awake, selected]);
  function back() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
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
  const frets = shape?.filter((f): f is number => f !== null && f > 0) ?? [];
  const startFret =
    frets.length && Math.max(...frets) > 4 ? Math.min(...frets) : 1;
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "#111216" }}
      edges={["top", "bottom"]}
    >
      <StatusBar style="light" />
      <Box className="flex-1 w-full max-w-2xl self-center">
        {!ready ? (
          <Box className="p-6">
            <Text className="text-2xl text-white font-bold">
              {loadError ? "Penyimpanan belum tersedia" : "Membuka koleksi…"}
            </Text>
            <Text className="text-[#96979F] mt-3">{storageError}</Text>
            {loadError && (
              <Button label="Coba baca lagi" onPress={() => void retry()} />
            )}
          </Box>
        ) : selected ? (
          <>
            <Box className="px-5 py-3 flex-row justify-between items-center">
              <Button
                label="‹ Koleksi"
                icon={<ArrowLeft size={16} color={C.white} />}
                onPress={back}
              />
              <Text className="text-[10px] text-[#96979F] tracking-[3px] font-semibold">
                SONGBOOK
              </Text>
              <GSButton
                accessibilityRole="button"
                accessibilityLabel={
                  saved.favorites.includes(selected.id)
                    ? "★ Favorit"
                    : "☆ Favorit"
                }
                onPress={() =>
                  setSaved((v) => ({
                    ...v,
                    favorites: v.favorites.includes(selected.id)
                      ? v.favorites.filter((id) => id !== selected.id)
                      : [...v.favorites, selected.id],
                  }))
                }
                className="h-11 w-11 p-0 rounded-full bg-[#24252C]"
              >
                <Heart
                  size={20}
                  color={
                    saved.favorites.includes(selected.id) ? C.amber : C.muted
                  }
                  fill={
                    saved.favorites.includes(selected.id)
                      ? C.amber
                      : "transparent"
                  }
                />
              </GSButton>
            </Box>
            <ScrollView
              contentContainerStyle={{
                padding: 20,
                paddingTop: 12,
                paddingBottom: 36,
              }}
            >
              <Box className="flex-row gap-4 items-center mb-5">
                <SongArt index={catalogue.indexOf(selected)} large />
                <Box className="flex-1">
                  <Text className="text-[#F1BA68] text-xs font-semibold tracking-wider mb-1">
                    {selected.artist}
                  </Text>
                  <Text className="text-[27px] leading-8 text-[#F7F5F0] font-bold">
                    {selected.title}
                  </Text>
                  <Box className="flex-row gap-1.5 items-center mt-2">
                    <WifiOff size={12} color={C.muted} />
                    <Text className="text-[#96979F] text-xs">
                      {demo
                        ? "Latihan asli"
                        : content
                          ? "Chord pribadi · offline"
                          : "Katalog offline"}
                    </Text>
                  </Box>
                </Box>
              </Box>
              <Card className="bg-[#1C1D23] border border-[#303139] rounded-2xl p-4 mb-5">
                <Box className="flex-row justify-between items-center mb-3">
                  <Box className="flex-row gap-2 items-center">
                    <SlidersHorizontal size={16} color={C.amber} />
                    <Text className="text-white font-semibold text-sm">
                      Atur nada
                    </Text>
                  </Box>
                  <Text className="text-[#F1BA68] text-xs">
                    Transpose {offset > 0 ? "+" : ""}
                    {offset}
                  </Text>
                </Box>
                <Box className="flex-row gap-2">
                  <Box className="flex-1">
                    <Button
                      label="− Nada"
                      disabled={!content || offset <= -11}
                      onPress={() => setOffset((v) => v - 1)}
                    />
                  </Box>
                  <Button
                    label="Reset"
                    disabled={!content}
                    onPress={() => setOffset(0)}
                  />
                  <Box className="flex-1">
                    <Button
                      label="+ Nada"
                      disabled={!content || offset >= 11}
                      onPress={() => setOffset((v) => v + 1)}
                    />
                  </Box>
                </Box>
                <Box className="flex-row gap-2 items-center mt-3">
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
                  <Box className="flex-1">
                    <Button
                      label="Layar menyala"
                      selected={awake}
                      onPress={() => setAwake((v) => !v)}
                    />
                  </Box>
                </Box>
              </Card>
              {Boolean(message || storageError) && !editor && (
                <Notice>{message || storageError}</Notice>
              )}
              {!content ? (
                <Card className="bg-[#1C1D23] border border-[#303139] rounded-2xl p-6 items-center">
                  <Box className="w-14 h-14 rounded-full bg-[#33291E] items-center justify-center mb-4">
                    <Guitar size={26} color={C.amber} />
                  </Box>
                  <Text className="text-white text-xl font-bold text-center">
                    Tambahkan chord milikmu
                  </Text>
                  <Text className="text-[#96979F] text-sm leading-6 text-center mt-3 mb-5">
                    Simpan chord pribadi untuk lagu ini, lalu mainkan kapan saja
                    tanpa internet.
                  </Text>
                  <Box className="w-full gap-3">
                    <Button
                      label="Tambah chord"
                      primary
                      onPress={() => beginEdit()}
                    />
                    <Button
                      label="Coba latihan asli"
                      onPress={() => {
                        setDemo(true);
                        setOffset(0);
                      }}
                    />
                  </Box>
                </Card>
              ) : (
                <>
                  {demo && (
                    <Notice>
                      Contoh buatan aplikasi. Ini bukan chord atau lirik{" "}
                      {selected.title}.
                    </Notice>
                  )}
                  <Box className="flex-row flex-wrap gap-2 mb-4">
                    {chordsIn(content, offset).map((c) => (
                      <Button key={c} label={c} onPress={() => setChord(c)} />
                    ))}
                  </Box>
                  <Card className="bg-[#1C1D23] border border-[#303139] rounded-2xl px-5 py-4 mb-4">
                    {parseChordPro(content).map((line, i) =>
                      line.section ? (
                        <Text
                          key={i}
                          className="text-[#96979F] text-xs uppercase tracking-wider font-semibold mt-5 mb-4"
                        >
                          {line.section}
                        </Text>
                      ) : (
                        <Box key={i} className="flex-row flex-wrap mb-3">
                          {line.segments.map((seg, j) => (
                            <Box
                              key={j}
                              style={{
                                minHeight: saved.fontSize * 2.8,
                                maxWidth: "100%",
                              }}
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
                                  className="text-[#F1BA68] font-bold"
                                  style={{
                                    fontSize: saved.fontSize,
                                    lineHeight: saved.fontSize * 1.6,
                                  }}
                                >
                                  {seg.chord
                                    ? transpose(seg.chord, offset)
                                    : " "}
                                </Text>
                              </Pressable>
                              <Text
                                className="text-[#E8E6E0]"
                                style={{
                                  fontSize: saved.fontSize,
                                  lineHeight: saved.fontSize * 1.6,
                                }}
                              >
                                {seg.text || " "}
                              </Text>
                            </Box>
                          ))}
                        </Box>
                      ),
                    )}
                  </Card>
                  <Button
                    label={demo ? "Tambah chord lagu" : "Edit chord pribadi"}
                    onPress={() => beginEdit()}
                  />
                </>
              )}
              <Box className="mt-7 pt-5 border-t border-[#2C2D34]">
                <Text className="text-[#96979F] text-xs mb-2">
                  SUMBER KATALOG
                </Text>
                <Text className="text-[#96979F] text-sm leading-5 mb-3">
                  Chord Lagu Bali. Membuka sumber membutuhkan internet.
                </Text>
                <Button
                  label="Buka sumber di browser ↗"
                  icon={<ArrowUpRight size={16} color={C.muted} />}
                  onPress={() =>
                    void Linking.openURL(selected.sourceUrl).catch(() =>
                      setMessage(
                        "Sumber tidak dapat dibuka. Periksa koneksi internet.",
                      ),
                    )
                  }
                />
              </Box>
            </ScrollView>
          </>
        ) : (
          <>
            <Box className="px-5 pt-4 pb-4 flex-row justify-between items-center">
              <Box className="flex-row gap-3 items-center">
                <Box className="w-10 h-10 rounded-xl bg-[#F1BA68] items-center justify-center">
                  <Guitar size={23} color="#171717" />
                </Box>
                <Box>
                  <Text className="text-white font-bold text-lg tracking-tight">
                    Kunci Gitar Bali
                  </Text>
                  <Text className="text-[#96979F] text-xs">
                    Ruang kecil untuk musik Bali.
                  </Text>
                </Box>
              </Box>
              <Badge className="rounded-full bg-[#202724] border border-[#33423A] px-2.5 py-1 gap-1">
                <WifiOff size={10} color="#91B59C" />
                <BadgeText className="text-[#A7C6AF] text-[10px] normal-case">
                  Offline
                </BadgeText>
              </Badge>
            </Box>
            <ScrollView
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingBottom: 28,
              }}
              keyboardShouldPersistTaps="handled"
            >
              {settings ? (
                <>
                  <Text className="text-white text-3xl font-bold mt-5 mb-2">
                    Pengaturan
                  </Text>
                  <Text className="text-[#96979F] text-sm mb-6">
                    Koleksimu, di perangkatmu.
                  </Text>
                  <Card className="p-5 rounded-2xl bg-[#1C1D23] border border-[#303139]">
                    <ShieldCheck size={28} color={C.amber} />
                    <Text className="text-white text-lg font-semibold mt-4">
                      Privat. Tanpa akun.
                    </Text>
                    <Text className="text-[#96979F] text-sm leading-6 mt-2 mb-5">
                      Chord dan favorit disimpan di perangkat ini. Ekspor
                      cadangan sebelum menghapus aplikasi.
                    </Text>
                    <Box className="gap-3">
                      <Button
                        label="Ekspor cadangan"
                        icon={<Download size={16} color="#171717" />}
                        primary
                        onPress={() => void exportBackup()}
                      />
                      <Button
                        label="Pulihkan cadangan"
                        icon={<Upload size={16} color={C.white} />}
                        onPress={() => beginEdit(true)}
                      />
                    </Box>
                  </Card>
                </>
              ) : (
                <>
                  {!favoritesOnly && (
                    <Card className="rounded-3xl bg-[#DDB17B] p-6 overflow-hidden mb-6 mt-2 border-0">
                      <Box className="absolute right-[-32px] top-7 opacity-20 rotate-12">
                        <Guitar size={200} strokeWidth={1} color="#3A2419" />
                      </Box>
                      <Text className="text-[#60442C] font-semibold text-[10px] tracking-[3px]">
                        POP BALI · KOLEKSI PERTAMA
                      </Text>
                      <Text className="text-[#261D17] text-[34px] leading-[39px] font-bold mt-4 mb-3">
                        {"Mainkan\ncerita Bali."}
                      </Text>
                      <Text className="text-[#60442C] text-sm leading-5 max-w-[210px]">
                        Lagu yang dekat di hati. Chord yang selalu ada di saku.
                      </Text>
                      <Box className="flex-row gap-2 mt-5 items-center">
                        <Box className="h-1.5 w-1.5 rounded-full bg-[#60442C]" />
                        <Text className="text-[#60442C] text-xs font-semibold">
                          10 judul pilihan ·{" "}
                          {Object.keys(saved.contents).length} chord tersimpan
                        </Text>
                      </Box>
                    </Card>
                  )}
                  {favoritesOnly && (
                    <Box className="mt-3 mb-6">
                      <Text className="text-white text-3xl font-bold">
                        Lagu favorit
                      </Text>
                      <Text className="text-[#96979F] text-sm mt-2">
                        Pilihanmu untuk dimainkan lagi.
                      </Text>
                    </Box>
                  )}
                  <Input
                    size="lg"
                    className="bg-[#1C1D23] border-[#303139] rounded-xl h-12 mb-4 px-3"
                  >
                    <Search size={18} color={C.muted} />
                    <InputField
                      accessibilityLabel="Cari lagu atau penyanyi"
                      aria-label="Cari lagu atau penyanyi"
                      value={query}
                      onChangeText={setQuery}
                      placeholder="Cari lagu atau penyanyi…"
                      placeholderTextColor={C.muted}
                      className="text-white text-sm"
                    />
                  </Input>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="mb-5"
                  >
                    <Box className="flex-row gap-2">
                      {[
                        "Semua",
                        ...new Set(catalogue.map((s) => s.artist)),
                      ].map((a) => (
                        <Button
                          key={a}
                          label={a}
                          selected={artist === a}
                          onPress={() => setArtist(a)}
                        />
                      ))}
                    </Box>
                  </ScrollView>
                  <Box className="flex-row justify-between items-center mb-4">
                    <Text className="text-white text-lg font-semibold">
                      {favoritesOnly ? "Disimpan untukmu" : "Koleksi lagu"}
                    </Text>
                    <Text className="text-[#96979F] text-xs">
                      {filtered.length} lagu
                    </Text>
                  </Box>
                  <Box className="gap-2">
                    {filtered.map((s) => (
                      <Pressable
                        key={s.id}
                        accessibilityRole="button"
                        accessibilityLabel={`${s.title}, ${s.artist}`}
                        onPress={() =>
                          router.push({
                            pathname: "/song/[id]",
                            params: { id: s.id },
                          })
                        }
                      >
                        <Card className="bg-[#1C1D23] rounded-2xl border border-[#2C2D34] p-3 flex-row gap-3 items-center">
                          <SongArt index={catalogue.indexOf(s)} />
                          <Box className="flex-1">
                            <Text className="text-white text-[15px] font-semibold leading-5">
                              {s.title}
                            </Text>
                            <Text className="text-[#96979F] text-xs mt-1">
                              {s.artist}
                            </Text>
                            {saved.contents[s.id] && (
                              <Text className="text-[#C2AE87] text-[10px] mt-1">
                                Chord pribadi tersimpan
                              </Text>
                            )}
                          </Box>
                          {saved.favorites.includes(s.id) && (
                            <Heart size={13} color={C.amber} fill={C.amber} />
                          )}
                          <ChevronRight size={18} color="#666873" />
                        </Card>
                      </Pressable>
                    ))}
                  </Box>
                  {!filtered.length && (
                    <Card className="bg-[#1C1D23] rounded-2xl p-6 items-center">
                      <Music2 size={28} color={C.muted} />
                      <Text className="text-white text-lg font-semibold mt-4 text-center">
                        {favoritesOnly
                          ? "Belum ada lagu favorit yang cocok"
                          : "Lagu tidak ditemukan"}
                      </Text>
                      <Text className="text-[#96979F] text-sm text-center mt-2 leading-5">
                        Ubah pencarian atau filter penyanyi untuk melihat
                        koleksi.
                      </Text>
                    </Card>
                  )}
                  <Text className="text-[#777983] text-xs leading-5 mt-5">
                    Tambahkan chord pribadi untuk mulai bermain. Katalog
                    menyimpan judul dan tautan sumber.
                  </Text>
                  <Box className="mt-5 gap-2">
                    <Button
                      label="Ekspor cadangan"
                      icon={<Download size={15} color={C.muted} />}
                      onPress={() => void exportBackup()}
                    />
                    <Button
                      label="Pulihkan cadangan"
                      onPress={() => beginEdit(true)}
                    />
                  </Box>
                </>
              )}
              {Boolean(message || storageError) && !editor && (
                <Notice>{message || storageError}</Notice>
              )}
            </ScrollView>
            <Box className="flex-row px-5 pt-3 pb-2 border-t border-[#2C2D34] bg-[#17181D] gap-2">
              {[
                {
                  label: "Semua lagu",
                  caption: "Koleksi",
                  icon: BookOpen,
                  active: !favoritesOnly && !settings,
                  action: () => {
                    setFavoritesOnly(false);
                    setSettings(false);
                  },
                },
                {
                  label: `Favorit (${saved.favorites.length})`,
                  caption: "Favorit",
                  icon: Heart,
                  active: favoritesOnly && !settings,
                  action: () => {
                    setFavoritesOnly(true);
                    setSettings(false);
                  },
                },
                {
                  label: "Pengaturan",
                  caption: "Pengaturan",
                  icon: Settings2,
                  active: settings,
                  action: () => setSettings(true),
                },
              ].map((t) => (
                <Pressable
                  key={t.caption}
                  accessibilityRole="button"
                  accessibilityLabel={t.label}
                  accessibilityState={{ selected: t.active }}
                  onPress={t.action}
                  className="flex-1 items-center gap-1 py-2 min-h-14"
                >
                  <t.icon size={21} color={t.active ? C.amber : C.muted} />
                  <Text
                    className={`text-[10px] font-semibold ${t.active ? "text-[#F1BA68]" : "text-[#96979F]"}`}
                  >
                    {t.caption}
                  </Text>
                </Pressable>
              ))}
            </Box>
          </>
        )}
      </Box>
      <Modal
        visible={editor}
        animationType="slide"
        onRequestClose={closeEditor}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: "#111216" }}>
          <Box className="w-full max-w-2xl self-center flex-1">
            <Box className="flex-row justify-between items-center px-5 py-4 border-b border-[#2C2D34]">
              <Text className="text-white text-xl font-semibold">
                {backupMode ? "Pulihkan cadangan" : "Chord pribadi"}
              </Text>
              <Button
                label="Batal"
                icon={<X size={16} color={C.muted} />}
                onPress={closeEditor}
              />
            </Box>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 20, paddingBottom: 36 }}
            >
              <Text className="text-[#96979F] text-sm leading-6 mb-5">
                {backupMode
                  ? "Tempel JSON cadangan. Ini mengganti chord, favorit, dan ukuran teks yang tersimpan."
                  : "Tulis atau tempel konten yang boleh kamu gunakan. Chord: [C]teks [G]berikutnya. Bagian: {section: Refrain}."}
              </Text>
              <Textarea
                className="bg-[#1C1D23] border-[#35363E] rounded-2xl min-h-[280px]"
                size="md"
              >
                <TextareaInput
                  accessibilityLabel={
                    backupMode ? "JSON cadangan" : "Isi chord pribadi"
                  }
                  aria-label={
                    backupMode ? "JSON cadangan" : "Isi chord pribadi"
                  }
                  value={draft}
                  onChangeText={setDraft}
                  maxLength={backupMode ? 550000 : 50000}
                  placeholder={
                    backupMode
                      ? '{"favorites": [], "contents": {}, "fontSize": 18}'
                      : "{section: Intro}\n[C] [G] [Am] [F]"
                  }
                  placeholderTextColor="#777983"
                  className="text-[#E8E6E0] text-base p-4"
                  textAlignVertical="top"
                  autoCorrect={false}
                />
              </Textarea>
              <Checkbox
                value="content-rights"
                isChecked={consent}
                onChange={setConsent}
                aria-label="Saya berhak menggunakan konten ini"
                className="mt-5 min-h-12"
                size="md"
              >
                <CheckboxIndicator className="border-[#696B75] rounded-md data-[checked=true]:bg-[#F1BA68] data-[checked=true]:border-[#F1BA68]">
                  <CheckboxIcon as={Check} className="text-[#171717]" />
                </CheckboxIndicator>
                <CheckboxLabel className="text-[#C4C4CB] text-sm">
                  Saya berhak menggunakan konten ini.
                </CheckboxLabel>
              </Checkbox>
              {Boolean(message) && editor && <Notice>{message}</Notice>}
              <Box className="gap-3 mt-5">
                <Button label="Simpan" primary onPress={saveContent} />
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
              </Box>
            </ScrollView>
          </Box>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={!!chord}
        transparent
        animationType="none"
        onRequestClose={() => setChord(null)}
      >
        <Box className="flex-1 bg-black/75 items-center justify-center px-6">
          <Card className="w-full max-w-sm rounded-3xl p-6 bg-[#202127] border border-[#3A3B43]">
            <Text className="text-[#F1BA68] text-4xl font-bold text-center mb-2">
              {chord}
            </Text>
            {shape ? (
              <>
                <Text className="text-[#96979F] text-xs text-center mb-5">
                  Senar kiri → kanan: E A D G B e
                </Text>
                <Box className="flex-row pl-6">
                  {shape.map((f, i) => (
                    <Text
                      key={i}
                      className="flex-1 text-center text-[#F1BA68] text-lg"
                    >
                      {f === null ? "×" : f === 0 ? "○" : " "}
                    </Text>
                  ))}
                </Box>
                {Array.from({ length: 5 }, (_, row) => (
                  <Box key={row} className="flex-row h-10">
                    <Text className="w-6 text-[#96979F] text-xs self-center">
                      {startFret + row}
                    </Text>
                    {shape.map((f, i) => (
                      <Box
                        key={i}
                        className="flex-1 border-b border-[#545660] items-center justify-center"
                      >
                        <Text className="text-[#F1BA68] text-2xl">
                          {f === startFret + row ? "●" : "│"}
                        </Text>
                      </Box>
                    ))}
                  </Box>
                ))}
                <Text className="text-[#C4C4CB] text-sm text-center mt-4">
                  Fret: {shape.map((f) => (f === null ? "x" : f)).join(" · ")}
                </Text>
                <Text className="text-[#96979F] text-xs text-center leading-5 mt-2 mb-5">
                  × jangan dipetik · ○ senar terbuka. Titik pada fret yang sama
                  bisa memakai barre.
                </Text>
              </>
            ) : (
              <Text className="text-[#96979F] text-sm leading-6 my-5">
                Diagram untuk {chord} belum tersedia. Chord tetap ditampilkan
                pada catatan.
              </Text>
            )}
            <Button
              label="Tutup diagram"
              primary
              onPress={() => setChord(null)}
            />
          </Card>
        </Box>
      </Modal>
    </SafeAreaView>
  );
}
