// Işıltı oyun motoru.
// Saf fonksiyonlar: telefonda UI thread'inde (Reanimated worklet) her karede çalışır,
// Node testlerinde de aynen çalışır. Bu dosya hiçbir şey import etmez.

export const DURUM = { HAZIR: 0, OYNUYOR: 1, OLUYOR: 2, BITTI: 3 } as const;
export const NEDEN = { YOK: 0, CARPMA: 1, ISIK: 2, ZEMIN: 3 } as const;
export const TUR = { DAL_UST: 0, DAL_ALT: 1, ORUMCEK: 2, YARASA: 3 } as const;
/** Parçacık renkleri: oyuncu ışığı, ışık küresi, altın, ölüm kıvılcımı */
export const RENK = { OYUNCU: 0, KURE: 1, ALTIN: 2, KIVILCIM: 3 } as const;

export const AYAR = {
  pikselMetre: 20, // 20 px = 1 m
  yaricap: 13, // çizim yarıçapı
  vurusYaricap: 9, // çarpışma yarıçapı (bilerek affedici)
  itme: -1300, // basılıyken ivme (yukarı)
  yercekimi: 1000,
  enHizliYukari: -390,
  enHizliAsagi: 470,
  baslangicHizi: 165,
  hizArtisi: 215,
  kureIsik: 0.22,
  isikAzalma: 0.052,
  olumSuresi: 1.15,
  enFazlaParca: 170,
} as const;

export type Engel = {
  tur: number;
  x: number;
  y: number; // dal: üst kenar; örümcek/yarasa: merkez
  w: number;
  h: number;
  taban: number;
  genlik: number;
  faz: number;
  frek: number;
  hiz: number; // yarasanın dünyadan fazladan hızı
};
export type Kure = { x: number; y: number; altin: boolean; faz: number; alindi: boolean };
export type Parca = { x: number; y: number; vx: number; vy: number; omur: number; max: number; boyut: number; renk: number };

export type Oyun = {
  W: number;
  H: number;
  zemin: number; // zeminin üst kenarı (buraya değmek ölüm)
  tavan: number;
  durum: number;
  neden: number;
  zaman: number;
  olumZamani: number;
  x: number;
  y: number;
  vy: number;
  kanat: number;
  isik: number;
  mesafe: number;
  kaydirma: number; // arka plan kaydırması (menüde de akar)
  hiz: number;
  sonrakiDesen: number;
  sonMerkez: number;
  desenSayisi: number;
  engeller: Engel[];
  kureler: Kure[];
  parcalar: Parca[];
  isikSayisi: number;
  altinSayisi: number;
  uyariVerildi: boolean;
  uyariSayisi: number;
  sarsinti: number;
  izSayaci: number;
  tohum: number;
};

export function yeniOyun(W: number, H: number, tohum: number): Oyun {
  'worklet';
  const zemin = H - Math.max(54, Math.round(H * 0.08));
  return {
    W,
    H,
    zemin,
    tavan: 0,
    durum: DURUM.HAZIR,
    neden: NEDEN.YOK,
    zaman: 0,
    olumZamani: 0,
    x: Math.round(W * 0.28),
    y: zemin * 0.46,
    vy: 0,
    kanat: 0,
    isik: 1,
    mesafe: 0,
    kaydirma: 0,
    hiz: AYAR.baslangicHizi,
    sonrakiDesen: W * 0.9,
    sonMerkez: zemin * 0.46,
    desenSayisi: 0,
    engeller: [],
    kureler: [],
    parcalar: [],
    isikSayisi: 0,
    altinSayisi: 0,
    uyariVerildi: false,
    uyariSayisi: 0,
    sarsinti: 0,
    izSayaci: 0,
    tohum: tohum | 0,
  };
}

/** Oyunu başlatır (menüdeki süzülme ekranından oyuna geçiş). */
export function baslat(s: Oyun): void {
  'worklet';
  s.durum = DURUM.OYNUYOR;
  s.vy = -120;
  s.mesafe = 0;
  s.sonrakiDesen = s.W * 0.75;
  s.engeller = [];
  s.kureler = [];
}

/** 0..1 arası tekrarlanabilir rastgele sayı (mulberry32; durum oyunun içinde tutulur). */
export function rastgele(s: Oyun): number {
  'worklet';
  s.tohum = (s.tohum + 0x6d2b79f5) | 0;
  let t = s.tohum;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function sinirla(v: number, a: number, b: number): number {
  'worklet';
  return v < a ? a : v > b ? b : v;
}

export function metre(s: Oyun): number {
  'worklet';
  return Math.floor(s.mesafe / AYAR.pikselMetre);
}

export function skor(s: Oyun): number {
  'worklet';
  return metre(s) + s.isikSayisi * 2 + s.altinSayisi * 10;
}

function parcaEkle(s: Oyun, x: number, y: number, vx: number, vy: number, omur: number, boyut: number, renk: number): void {
  'worklet';
  if (s.parcalar.length >= AYAR.enFazlaParca) s.parcalar.shift();
  s.parcalar.push({ x, y, vx, vy, omur, max: omur, boyut, renk });
}

function patlama(s: Oyun, x: number, y: number, adet: number, hizMin: number, hizMax: number, omur: number, renk: number): void {
  'worklet';
  for (let i = 0; i < adet; i++) {
    const aci = rastgele(s) * Math.PI * 2;
    const h = hizMin + rastgele(s) * (hizMax - hizMin);
    parcaEkle(s, x, y, Math.cos(aci) * h, Math.sin(aci) * h, omur * (0.6 + rastgele(s) * 0.6), 1.5 + rastgele(s) * 2.5, renk);
  }
}

function kureEkle(s: Oyun, x: number, y: number, altinIhtimali: number): void {
  'worklet';
  s.kureler.push({ x, y: sinirla(y, s.tavan + 24, s.zemin - 24), altin: rastgele(s) < altinIhtimali, faz: rastgele(s) * 6.28, alindi: false });
}

function dal(s: Oyun, tur: number, x: number, h: number): Engel {
  'worklet';
  const w = 34 + rastgele(s) * 14;
  const y = tur === TUR.DAL_UST ? s.tavan : s.zemin - h;
  const e: Engel = { tur, x, y, w, h, taban: 0, genlik: 0, faz: 0, frek: 0, hiz: 0 };
  s.engeller.push(e);
  return e;
}

/** Zorluğa göre bir sonraki engel desenini üretir. */
export function desenUret(s: Oyun): void {
  'worklet';
  const m = s.mesafe / AYAR.pikselMetre;
  const A = s.zemin - s.tavan;
  const x = s.W + 40;
  const aralik = Math.max(230, 330 - m * 0.08) + rastgele(s) * 60;
  // Bir önceki güvenli yükseklikten bu kadar uzaklaşılabilir (çözülemeyen desen çıkmasın)
  const kayma = (aralik / s.hiz) * 270;
  const merkezSec = (genislik: number) => {
    'worklet';
    const enAz = s.tavan + genislik / 2 + 30;
    const enCok = s.zemin - genislik / 2 - 30;
    const hedef = s.tavan + A * (0.22 + rastgele(s) * 0.56);
    return sinirla(sinirla(hedef, s.sonMerkez - kayma, s.sonMerkez + kayma), enAz, enCok);
  };

  const agirliklar = [
    3, // 0 tek dal
    m > 25 ? 2.4 : 0, // 1 koridor
    m > 60 ? 2 : 0, // 2 örümcek
    m > 180 ? 1.8 : 0, // 3 yarasa
    s.desenSayisi % 7 === 6 ? 4 : 0.6, // 4 küre yayı (nefes alma)
    m > 380 ? 1.6 : 0, // 5 dal + örümcek
  ];
  let toplam = 0;
  for (let i = 0; i < agirliklar.length; i++) toplam += agirliklar[i];
  let r = rastgele(s) * toplam;
  let secim = 0;
  for (let i = 0; i < agirliklar.length; i++) {
    r -= agirliklar[i];
    if (r <= 0) {
      secim = i;
      break;
    }
  }

  if (secim === 0) {
    const ustten = rastgele(s) < 0.5;
    const h = A * (0.28 + rastgele(s) * 0.3);
    dal(s, ustten ? TUR.DAL_UST : TUR.DAL_ALT, x, h);
    const bosluk = ustten ? s.tavan + h + (A - h) * 0.5 : s.tavan + (A - h) * 0.5;
    s.sonMerkez = bosluk;
    if (rastgele(s) < 0.75) kureEkle(s, x + 20, bosluk, 0.08);
  } else if (secim === 1 || secim === 5) {
    const bosluk = A * Math.max(0.3, 0.46 - m / 3500);
    const c = merkezSec(bosluk);
    dal(s, TUR.DAL_UST, x, c - bosluk / 2 - s.tavan);
    dal(s, TUR.DAL_ALT, x, s.zemin - (c + bosluk / 2));
    s.sonMerkez = c;
    if (secim === 5) {
      // koridorun ardından ağdan sarkan bir örümcek
      const ox = x + 150 + rastgele(s) * 40;
      s.engeller.push({ tur: TUR.ORUMCEK, x: ox, y: c, w: 0, h: 0, taban: c, genlik: A * 0.14, faz: rastgele(s) * 6.28, frek: 1.8 + rastgele(s) * 0.6, hiz: 0 });
      s.sonrakiDesen = s.mesafe + aralik + 150;
      s.desenSayisi++;
      return;
    }
    if (rastgele(s) < 0.85) kureEkle(s, x + 20, c, 0.1);
  } else if (secim === 2) {
    const taban = merkezSec(A * 0.3);
    const genlik = A * (0.1 + rastgele(s) * 0.12);
    s.engeller.push({ tur: TUR.ORUMCEK, x, y: taban, w: 0, h: 0, taban, genlik, faz: rastgele(s) * 6.28, frek: 1.5 + rastgele(s) * 0.9, hiz: 0 });
    // örümceğin hareket alanının dışında bir küre
    const kureY = taban < s.tavan + A / 2 ? taban + genlik + 70 : taban - genlik - 70;
    if (rastgele(s) < 0.7) kureEkle(s, x + 10, kureY, 0.12);
    s.sonMerkez = kureY;
  } else if (secim === 3) {
    const taban = s.tavan + A * (0.2 + rastgele(s) * 0.6);
    s.engeller.push({ tur: TUR.YARASA, x: x + 40, y: taban, w: 0, h: 0, taban, genlik: 26 + rastgele(s) * 34, faz: rastgele(s) * 6.28, frek: 2.6 + rastgele(s) * 1.4, hiz: 50 + rastgele(s) * 70 });
    if (rastgele(s) < 0.6) kureEkle(s, x + 60, taban < s.tavan + A / 2 ? taban + 110 : taban - 110, 0.1);
  } else {
    // küre yayı: ışık doldurmak için ödül
    const c = merkezSec(A * 0.35);
    for (let i = 0; i < 5; i++) kureEkle(s, x + i * 38, c + Math.sin((i / 4) * Math.PI) * -60, 0.06);
    s.sonMerkez = c;
  }
  s.sonrakiDesen = s.mesafe + aralik;
  s.desenSayisi++;
}

function carpiyorMu(s: Oyun, e: Engel): boolean {
  'worklet';
  const r = AYAR.vurusYaricap;
  if (e.tur === TUR.DAL_UST || e.tur === TUR.DAL_ALT) {
    const yx = sinirla(s.x, e.x, e.x + e.w);
    const yy = sinirla(s.y, e.y, e.y + e.h);
    const dx = s.x - yx;
    const dy = s.y - yy;
    return dx * dx + dy * dy < r * r;
  }
  const er = e.tur === TUR.ORUMCEK ? 13 : 12;
  const dx = s.x - e.x;
  const dy = s.y - e.y;
  return dx * dx + dy * dy < (r + er) * (r + er);
}

function olum(s: Oyun, neden: number): void {
  'worklet';
  if (s.durum !== DURUM.OYNUYOR) return;
  s.durum = DURUM.OLUYOR;
  s.neden = neden;
  s.olumZamani = s.zaman;
  s.sarsinti = neden === NEDEN.ISIK ? 0.25 : 1;
  s.vy = neden === NEDEN.ZEMIN ? -160 : -60;
  patlama(s, s.x, s.y, neden === NEDEN.ISIK ? 14 : 38, 70, 270, 1.2, RENK.KIVILCIM);
}

function parcalariGuncelle(s: Oyun, dt: number): void {
  'worklet';
  const p = s.parcalar;
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    q.omur -= dt;
    if (q.omur <= 0) {
      p.splice(i, 1);
      continue;
    }
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (q.renk === RENK.KIVILCIM) q.vy += 320 * dt;
    q.vx *= 1 - 1.2 * dt;
  }
}

function izBirak(s: Oyun, dt: number, dunyaHizi: number): void {
  'worklet';
  s.izSayaci += dt;
  while (s.izSayaci > 0.034) {
    s.izSayaci -= 0.034;
    parcaEkle(s, s.x - 9, s.y + 3, -dunyaHizi * 0.85 - rastgele(s) * 25, (rastgele(s) - 0.5) * 30 + 8, 0.45 + rastgele(s) * 0.35, 1.4 + rastgele(s) * 1.8, RENK.OYUNCU);
  }
}

/** Bir kare ilerletir. dt saniye cinsinden; basili = ekrana basılı tutuluyor mu. */
export function adim(s: Oyun, dtHam: number, basili: boolean): void {
  'worklet';
  const dt = dtHam > 0.034 ? 0.034 : dtHam < 0 ? 0 : dtHam;
  s.zaman += dt;
  s.sarsinti = Math.max(0, s.sarsinti - dt * 2.2);

  if (s.durum === DURUM.HAZIR) {
    s.kanat += dt * 24;
    s.kaydirma += 60 * dt;
    s.y = s.zemin * 0.46 + Math.sin(s.zaman * 2.1) * 16;
    izBirak(s, dt, 60);
    parcalariGuncelle(s, dt);
    return;
  }

  if (s.durum === DURUM.OLUYOR || s.durum === DURUM.BITTI) {
    s.vy = Math.min(AYAR.enHizliAsagi, s.vy + AYAR.yercekimi * dt);
    s.y = Math.min(s.zemin - 4, s.y + s.vy * dt);
    s.kanat += dt * 6;
    parcalariGuncelle(s, dt);
    if (s.durum === DURUM.OLUYOR && s.zaman - s.olumZamani >= AYAR.olumSuresi) s.durum = DURUM.BITTI;
    return;
  }

  // ---- OYNUYOR ----
  const m = s.mesafe / AYAR.pikselMetre;
  s.hiz = AYAR.baslangicHizi + Math.min(AYAR.hizArtisi, m * 0.35);
  const dx = s.hiz * dt;
  s.mesafe += dx;
  s.kaydirma += dx;
  s.kanat += dt * (basili ? 40 : 22);

  s.vy = sinirla(s.vy + (basili ? AYAR.itme : AYAR.yercekimi) * dt, AYAR.enHizliYukari, AYAR.enHizliAsagi);
  s.y += s.vy * dt;
  if (s.y < s.tavan + AYAR.yaricap) {
    s.y = s.tavan + AYAR.yaricap;
    if (s.vy < 0) s.vy = 0;
  }

  s.isik -= dt * (AYAR.isikAzalma + Math.min(0.03, m / 25000));
  if (s.isik < 0.25 && !s.uyariVerildi) {
    s.uyariVerildi = true;
    s.uyariSayisi++;
  } else if (s.isik > 0.4) s.uyariVerildi = false;

  for (let i = s.engeller.length - 1; i >= 0; i--) {
    const e = s.engeller[i];
    e.x -= dx + e.hiz * dt;
    if (e.tur === TUR.ORUMCEK || e.tur === TUR.YARASA) {
      e.faz += dt * e.frek;
      e.y = e.taban + Math.sin(e.faz) * e.genlik;
    }
    if (e.x + Math.max(e.w, 30) < -60) s.engeller.splice(i, 1);
  }
  for (let i = s.kureler.length - 1; i >= 0; i--) {
    const k = s.kureler[i];
    k.x -= dx;
    k.faz += dt * 3;
    if (k.alindi || k.x < -40) s.kureler.splice(i, 1);
  }

  if (s.mesafe >= s.sonrakiDesen) desenUret(s);

  const topla = AYAR.vurusYaricap + 14;
  for (let i = 0; i < s.kureler.length; i++) {
    const k = s.kureler[i];
    const ax = s.x - k.x;
    const ay = s.y - k.y;
    if (!k.alindi && ax * ax + ay * ay < topla * topla) {
      k.alindi = true;
      if (k.altin) {
        s.altinSayisi++;
        s.isik = Math.min(1, s.isik + 0.1);
        patlama(s, k.x, k.y, 16, 60, 190, 0.6, RENK.ALTIN);
      } else {
        s.isikSayisi++;
        s.isik = Math.min(1, s.isik + AYAR.kureIsik);
        patlama(s, k.x, k.y, 12, 50, 160, 0.5, RENK.KURE);
      }
    }
  }

  for (let i = 0; i < s.engeller.length; i++) {
    if (carpiyorMu(s, s.engeller[i])) {
      olum(s, NEDEN.CARPMA);
      break;
    }
  }
  if (s.durum === DURUM.OYNUYOR && s.y + AYAR.vurusYaricap > s.zemin) olum(s, NEDEN.ZEMIN);
  if (s.durum === DURUM.OYNUYOR && s.isik <= 0) {
    s.isik = 0;
    olum(s, NEDEN.ISIK);
  }

  izBirak(s, dt, s.hiz);
  parcalariGuncelle(s, dt);
}

/** Testlerde ve demo modunda kullanılan basit otomatik pilot: basılı tutmalı mı? */
export function otomatikPilot(s: Oyun): boolean {
  'worklet';
  const ileri = s.x + 40 + s.hiz * 0.9;
  let ust = s.tavan;
  let alt = s.zemin;
  let dalVar = false;
  for (let i = 0; i < s.engeller.length; i++) {
    const e = s.engeller[i];
    if (e.tur !== TUR.DAL_UST && e.tur !== TUR.DAL_ALT) continue;
    if (e.x > ileri || e.x + e.w < s.x - 16) continue;
    dalVar = true;
    if (e.tur === TUR.DAL_UST) ust = Math.max(ust, e.y + e.h);
    else alt = Math.min(alt, e.y);
  }
  let hedef = dalVar ? (ust + alt) / 2 : (s.tavan + s.zemin) * 0.45;
  if (!dalVar) {
    let enYakin = 1e9;
    for (let i = 0; i < s.kureler.length; i++) {
      const k = s.kureler[i];
      if (k.x > s.x && k.x - s.x < enYakin && k.x - s.x < 260) {
        enYakin = k.x - s.x;
        hedef = k.y;
      }
    }
  }
  for (let i = 0; i < s.engeller.length; i++) {
    const e = s.engeller[i];
    if (e.tur !== TUR.ORUMCEK && e.tur !== TUR.YARASA) continue;
    const onunde = e.x - s.x;
    if (onunde < -30 || onunde > 170) continue;
    const kac = e.genlik + 46;
    if (Math.abs(hedef - e.taban) < kac) hedef = e.taban - s.tavan > (s.zemin - s.tavan) / 2 ? e.taban - kac : e.taban + kac;
  }
  hedef = sinirla(hedef, s.tavan + 24, s.zemin - 30);
  return s.y - hedef + s.vy * 0.16 > 0;
}
