import type { Renkler } from "./oyun/ciz";

export type Gorunum = Renkler & { id: string; ad: string; fiyat: number; aciklama: string };

/** Toplanan ışıkla açılan ateşböceği renkleri. */
export const GORUNUMLER: Gorunum[] = [
  { id: "klasik", ad: "Klasik", fiyat: 0, isik: "#d4ff5a", iz: "#e9ff9e", gokkusagi: false, aciklama: "Yaz gecelerinin yeşil ışığı" },
  { id: "okyanus", ad: "Okyanus", fiyat: 60, isik: "#4de8ff", iz: "#a8f5ff", gokkusagi: false, aciklama: "Dalgaların üstünde parıldar" },
  { id: "gul", ad: "Gül", fiyat: 150, isik: "#ff6fb5", iz: "#ffb3d9", gokkusagi: false, aciklama: "Pembe bir kıvılcım" },
  { id: "ates", ad: "Ateş", fiyat: 300, isik: "#ff8a3d", iz: "#ffc08f", gokkusagi: false, aciklama: "Közün sıcak turuncusu" },
  { id: "ametist", ad: "Ametist", fiyat: 600, isik: "#b98cff", iz: "#dac4ff", gokkusagi: false, aciklama: "Gece yarısı moru" },
  { id: "altin", ad: "Altın", fiyat: 1000, isik: "#ffd23d", iz: "#fff0a8", gokkusagi: false, aciklama: "Efsanevi ateşböceği" },
  { id: "gokkusagi", ad: "Gökkuşağı", fiyat: 1800, isik: "#ffffff", iz: "#ffffff", gokkusagi: true, aciklama: "Her an başka renk" },
];

export function gorunumBul(id: string): Gorunum {
  return GORUNUMLER.find((g) => g.id === id) ?? GORUNUMLER[0];
}
