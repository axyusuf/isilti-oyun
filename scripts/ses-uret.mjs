// Oyunun ses efektlerini sıfırdan sentezler (telifsiz, harici dosya yok).
// Kullanım: npm run sesler  → assets/sesler/*.wav
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ORNEK = 22050;
const hedef = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "assets", "sesler");
fs.mkdirSync(hedef, { recursive: true });

function wav(ornekler) {
  const veri = Buffer.alloc(ornekler.length * 2);
  ornekler.forEach((v, i) => veri.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const b = Buffer.alloc(44);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + veri.length, 4);
  b.write("WAVE", 8);
  b.write("fmt ", 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(ORNEK, 24);
  b.writeUInt32LE(ORNEK * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(veri.length, 40);
  return Buffer.concat([b, veri]);
}

/** Tek nota: frekans eğrisi (Hz, zaman→Hz fonksiyonu olabilir), süre, dalga, sönüm. */
function nota({ f, sure, dalga = "sin", sonum = 6, ses = 0.6, atak = 0.004 }) {
  const n = Math.floor(sure * ORNEK);
  const out = new Float32Array(n);
  let faz = 0;
  for (let i = 0; i < n; i++) {
    const t = i / ORNEK;
    const hz = typeof f === "function" ? f(t / sure) : f;
    faz += (2 * Math.PI * hz) / ORNEK;
    let v;
    if (dalga === "sin") v = Math.sin(faz);
    else if (dalga === "ucgen") v = (2 / Math.PI) * Math.asin(Math.sin(faz));
    else if (dalga === "kare") v = Math.sign(Math.sin(faz)) * 0.6;
    else v = Math.random() * 2 - 1;
    const zarf = Math.min(1, t / atak) * Math.exp(-sonum * t);
    out[i] = v * zarf * ses;
  }
  return out;
}

function ard(...parcalar) {
  const n = parcalar.reduce((a, p) => a + p.length, 0);
  const out = new Float32Array(n);
  let o = 0;
  for (const p of parcalar) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function karistir(...parcalar) {
  const n = Math.max(...parcalar.map((p) => p.length));
  const out = new Float32Array(n);
  for (const p of parcalar) for (let i = 0; i < p.length; i++) out[i] += p[i];
  return out;
}

const sessizlik = (sn) => new Float32Array(Math.floor(sn * ORNEK));

const SESLER = {
  kure: karistir(ard(nota({ f: 988, sure: 0.07, sonum: 18, ses: 0.45 }), nota({ f: 1480, sure: 0.16, sonum: 14, ses: 0.45 })), nota({ f: 2960, sure: 0.2, sonum: 20, ses: 0.08 })),
  altin: ard(...[1047, 1319, 1568, 2093].map((f, i) => nota({ f, sure: i === 3 ? 0.28 : 0.06, dalga: "ucgen", sonum: i === 3 ? 7 : 20, ses: 0.4 }))),
  carpma: karistir(nota({ f: (u) => 220 - 170 * u, sure: 0.38, dalga: "kare", sonum: 7, ses: 0.35 }), nota({ f: 0, sure: 0.22, dalga: "gurultu", sonum: 16, ses: 0.4 })),
  sonme: nota({ f: (u) => 640 * Math.pow(0.22, u), sure: 0.75, dalga: "ucgen", sonum: 3.2, ses: 0.45, atak: 0.02 }),
  uyari: ard(nota({ f: 523, sure: 0.09, sonum: 18, ses: 0.35 }), sessizlik(0.06), nota({ f: 523, sure: 0.12, sonum: 14, ses: 0.35 })),
  basla: nota({ f: (u) => 330 + 660 * u * u, sure: 0.26, dalga: "ucgen", sonum: 5, ses: 0.4, atak: 0.01 }),
  rekor: ard(...[784, 1047, 1319].map((f) => nota({ f, sure: 0.11, dalga: "ucgen", sonum: 10, ses: 0.4 })), karistir(nota({ f: 1568, sure: 0.5, dalga: "ucgen", sonum: 4, ses: 0.4 }), nota({ f: 1976, sure: 0.5, sonum: 5, ses: 0.12 }))),
  tik: nota({ f: 1250, sure: 0.035, sonum: 60, ses: 0.4 }),
};

for (const [ad, ornekler] of Object.entries(SESLER)) {
  fs.writeFileSync(path.join(hedef, `${ad}.wav`), wav(Array.from(ornekler)));
}
console.log(`${Object.keys(SESLER).length} ses üretildi → assets/sesler/`);
