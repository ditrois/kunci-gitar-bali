import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import catalogue from "./catalogue.json";
import { decodeSaved, EMPTY, Saved } from "./storage";
const KEY = "kunci-gitar-bali.v1";
const ids = catalogue.map((s) => s.id);
type State = {
  saved: Saved;
  setSaved: React.Dispatch<React.SetStateAction<Saved>>;
  ready: boolean;
  loadError: boolean;
  storageError: string;
  retry: () => Promise<void>;
};
const Context = createContext<State | null>(null);
export function SongbookProvider({ children }: { children: React.ReactNode }) {
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [storageError, setStorageError] = useState("");
  const hydrated = useRef(false);
  const queue = useRef(Promise.resolve());
  function retry() {
    return AsyncStorage.getItem(KEY)
      .then((raw) => {
        setSaved(decodeSaved(raw, ids));
        hydrated.current = false;
        setReady(true);
        setLoadError(false);
        setStorageError("");
      })
      .catch(() => {
        setLoadError(true);
        setStorageError(
          "Data lokal gagal dibaca. Coba lagi; data belum dihapus.",
        );
      });
  }
  useEffect(() => {
    void retry();
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    queue.current = queue.current
      .then(() => AsyncStorage.setItem(KEY, JSON.stringify(saved)))
      .catch(() =>
        setStorageError(
          "Perubahan belum tersimpan. Periksa ruang penyimpanan perangkat.",
        ),
      );
  }, [saved, ready]);
  return (
    <Context.Provider
      value={{ saved, setSaved, ready, loadError, storageError, retry }}
    >
      {children}
    </Context.Provider>
  );
}
export function useSongbook() {
  const state = useContext(Context);
  if (!state) throw new Error("SongbookProvider missing");
  return state;
}
