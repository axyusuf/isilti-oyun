// Oyuncu ilerlemesi cihazda saklanır (hesap/sunucu yok).
import AsyncStorage from "@react-native-async-storage/async-storage";

const ANAHTAR = "isilti_profil_v1";

export type Profil = {
  rekor: number;
  enUzunMetre: number;
  bakiye: number; // harcanabilir ışık
  toplamIsik: number;
  oyunSayisi: number;
  acikGorunumler: string[];
  seciliGorunum: string;
  ses: boolean;
  titresim: boolean;
  egitimGoruldu: boolean;
};

export const VARSAYILAN: Profil = {
  rekor: 0,
  enUzunMetre: 0,
  bakiye: 0,
  toplamIsik: 0,
  oyunSayisi: 0,
  acikGorunumler: ["klasik"],
  seciliGorunum: "klasik",
  ses: true,
  titresim: true,
  egitimGoruldu: false,
};

export async function profilYukle(): Promise<Profil> {
  try {
    const ham = await AsyncStorage.getItem(ANAHTAR);
    if (!ham) return { ...VARSAYILAN };
    const p = JSON.parse(ham) as Partial<Profil>;
    return {
      ...VARSAYILAN,
      ...p,
      acikGorunumler: Array.isArray(p.acikGorunumler) && p.acikGorunumler.length ? p.acikGorunumler : ["klasik"],
    };
  } catch {
    return { ...VARSAYILAN };
  }
}

export async function profilKaydet(p: Profil): Promise<void> {
  try {
    await AsyncStorage.setItem(ANAHTAR, JSON.stringify(p));
  } catch {
    // depolama dolu/erişilemiyor: oyun yine de çalışsın
  }
}

export type TurSonucu = { skor: number; metre: number; isik: number; altin: number };

/** Biten turu profile işler; yeni rekor mu döndürür. */
export function turuIsle(p: Profil, t: TurSonucu): { profil: Profil; yeniRekor: boolean; kazanc: number } {
  const kazanc = t.isik + t.altin * 5;
  const yeniRekor = t.skor > p.rekor;
  return {
    yeniRekor,
    kazanc,
    profil: {
      ...p,
      rekor: Math.max(p.rekor, t.skor),
      enUzunMetre: Math.max(p.enUzunMetre, t.metre),
      bakiye: p.bakiye + kazanc,
      toplamIsik: p.toplamIsik + kazanc,
      oyunSayisi: p.oyunSayisi + 1,
    },
  };
}
