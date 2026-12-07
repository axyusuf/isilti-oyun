// Ses efektleri (expo-audio) ve titreşim (expo-haptics).
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const KAYNAKLAR = {
  kure: require("../assets/sesler/kure.wav"),
  altin: require("../assets/sesler/altin.wav"),
  carpma: require("../assets/sesler/carpma.wav"),
  sonme: require("../assets/sesler/sonme.wav"),
  uyari: require("../assets/sesler/uyari.wav"),
  basla: require("../assets/sesler/basla.wav"),
  rekor: require("../assets/sesler/rekor.wav"),
  tik: require("../assets/sesler/tik.wav"),
} as const;

export type SesAdi = keyof typeof KAYNAKLAR;

// Üst üste çalabilsin diye bazı seslerden birkaç oynatıcı
const HAVUZ: Partial<Record<SesAdi, number>> = { kure: 3, altin: 2, tik: 2 };
const oynaticilar = new Map<SesAdi, { liste: AudioPlayer[]; sira: number }>();
let sesAcik = true;
let titresimAcik = true;
let hazir = false;

export function sesleriHazirla(): void {
  if (hazir) return;
  hazir = true;
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers", shouldPlayInBackground: false }).catch(() => {});
  for (const ad of Object.keys(KAYNAKLAR) as SesAdi[]) {
    const liste: AudioPlayer[] = [];
    for (let i = 0; i < (HAVUZ[ad] ?? 1); i++) {
      try {
        const p = createAudioPlayer(KAYNAKLAR[ad]);
        p.volume = ad === "tik" ? 0.5 : ad === "kure" ? 0.55 : 0.8;
        liste.push(p);
      } catch {
        // ses sistemi yoksa sessiz devam
      }
    }
    oynaticilar.set(ad, { liste, sira: 0 });
  }
}

export function ayarla(ses: boolean, titresim: boolean): void {
  sesAcik = ses;
  titresimAcik = titresim;
}

export function cal(ad: SesAdi): void {
  if (!sesAcik) return;
  const k = oynaticilar.get(ad);
  if (!k || !k.liste.length) return;
  const p = k.liste[k.sira % k.liste.length];
  k.sira++;
  try {
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // yok say
  }
}

export function titret(tur: "hafif" | "orta" | "hata" | "basari"): void {
  if (!titresimAcik || Platform.OS === "web") return;
  const is =
    tur === "hafif"
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : tur === "orta"
        ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
        : tur === "hata"
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
          : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  is.catch(() => {});
}
