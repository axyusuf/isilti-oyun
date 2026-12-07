import { test } from "node:test";
import assert from "node:assert/strict";
import { yeniOyun, baslat, adim, rastgele, otomatikPilot, skor, metre, DURUM, NEDEN, TUR } from "../src/oyun/motor.ts";

const W = 390, H = 844, DT = 1 / 60;

function oyna(tohum, karar, enFazlaSn = 150) {
  const s = yeniOyun(W, H, tohum);
  baslat(s);
  for (let i = 0; i < enFazlaSn * 60 && s.durum === DURUM.OYNUYOR; i++) adim(s, DT, karar(s, i));
  return s;
}

test("rastgele sayı üreteci tekrarlanabilir ve 0..1 aralığında", () => {
  const a = yeniOyun(W, H, 42), b = yeniOyun(W, H, 42);
  for (let i = 0; i < 1000; i++) {
    const x = rastgele(a);
    assert.equal(x, rastgele(b));
    assert.ok(x >= 0 && x < 1);
  }
});

test("hiç dokunmazsan zemine düşüp ölürsün", () => {
  const s = oyna(1, () => false, 5);
  assert.equal(s.durum, DURUM.OLUYOR);
  assert.equal(s.neden, NEDEN.ZEMIN);
});

test("basılı tutunca tavanda durur, tavana çarpıp ölmez", () => {
  const s = yeniOyun(W, H, 2);
  baslat(s);
  for (let i = 0; i < 60; i++) adim(s, DT, true);
  assert.equal(s.durum, DURUM.OYNUYOR);
  assert.ok(s.y >= s.tavan && s.y < 20, `y=${s.y}`);
  assert.equal(s.vy, 0);
});

test("küre ışık verir, dal öldürür, ölüm animasyonu bitince BITTI olur", () => {
  const s = yeniOyun(W, H, 3);
  baslat(s);
  s.isik = 0.5;
  s.kureler.push({ x: s.x, y: s.y, altin: false, faz: 0, alindi: false });
  adim(s, DT, false);
  assert.equal(s.isikSayisi, 1);
  assert.ok(s.isik > 0.7);
  s.engeller.push({ tur: TUR.DAL_UST, x: s.x - 10, y: 0, w: 40, h: s.y + 20, taban: 0, genlik: 0, faz: 0, frek: 0, hiz: 0 });
  adim(s, DT, false);
  assert.equal(s.durum, DURUM.OLUYOR);
  assert.equal(s.neden, NEDEN.CARPMA);
  assert.ok(s.parcalar.length > 20, "patlama parçacıkları");
  for (let i = 0; i < 90; i++) adim(s, DT, false);
  assert.equal(s.durum, DURUM.BITTI);
});

test("ışık zamanla biter", () => {
  const s = yeniOyun(W, H, 4);
  baslat(s);
  s.engeller = [];
  s.sonrakiDesen = 1e12; // engel çıkmasın
  for (let i = 0; i < 60 * 40 && s.durum === DURUM.OYNUYOR; i++) adim(s, DT, s.y > s.zemin * 0.5);
  assert.equal(s.neden, NEDEN.ISIK);
  assert.ok(s.uyariSayisi >= 1, "düşük ışık uyarısı verilmeli");
});

test("oynanabilirlik: otomatik pilot çoğu tohumda uzun süre hayatta kalır", () => {
  const sonuclar = [];
  for (let t = 1; t <= 16; t++) {
    const s = oyna(t * 7919, otomatikPilot);
    for (const k of ["x", "y", "vy", "isik", "mesafe"]) assert.ok(Number.isFinite(s[k]), `${k} sayı olmalı`);
    sonuclar.push({ m: metre(s), neden: s.neden, skor: skor(s) });
  }
  const metreler = sonuclar.map((r) => r.m).sort((a, b) => a - b);
  const medyan = metreler[metreler.length >> 1];
  console.log("pilot metreleri:", metreler.join(", "), "| nedenler:", sonuclar.map((r) => r.neden).join(""));
  assert.ok(medyan >= 250, `medyan ${medyan} m`);
});
