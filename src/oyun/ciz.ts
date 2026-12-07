// Işıltı çizim katmanı: oyun durumunu her karede Skia tuvaline çizer (UI thread'inde, worklet).
import { BlendMode, PaintStyle, Skia, StrokeCap, TileMode, type SkCanvas, type SkPaint } from "@shopify/react-native-skia";
import { DURUM, NEDEN, RENK, TUR, type Oyun } from "./motor";

export type Renkler = {
  isik: string; // ateşböceğinin karın ışığı
  iz: string; // arkasında bıraktığı iz
  gokkusagi: boolean;
};

function hash(n: number): number {
  "worklet";
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function mod(a: number, b: number): number {
  "worklet";
  return ((a % b) + b) % b;
}

/** Gökkuşağı görünümünde zamanla dönen renk. */
function gokkusagiRengi(t: number): string {
  "worklet";
  // HSL(h, %100, %66) → RGB
  const h = mod(t * 70, 360) / 60;
  const l = 0.66;
  const ch = (1 - Math.abs(2 * l - 1)) * 1;
  const x = ch * (1 - Math.abs((h % 2) - 1));
  const [r, g, b] = h < 1 ? [ch, x, 0] : h < 2 ? [x, ch, 0] : h < 3 ? [0, ch, x] : h < 4 ? [0, x, ch] : h < 5 ? [x, 0, ch] : [ch, 0, x];
  const m = l - ch / 2;
  return `rgb(${Math.round((r + m) * 255)},${Math.round((g + m) * 255)},${Math.round((b + m) * 255)})`;
}

function renk(p: SkPaint, c: string, alfa = 1): void {
  "worklet";
  p.setColor(Skia.Color(c));
  p.setAlphaf(alfa < 0 ? 0 : alfa > 1 ? 1 : alfa);
}

/** Bulanıklaştırma (blur) yerine radyal gradyanla ucuz parıltı: zayıf telefonlarda da akıcı kalır. */
function parilti(c: SkCanvas, x: number, y: number, r: number, kod: string, alfa: number): void {
  "worklet";
  if (alfa <= 0.01 || r <= 0) return;
  const a = alfa > 1 ? 1 : alfa;
  const ic = Skia.Color(kod);
  const orta = Skia.Color(kod);
  const dis = Skia.Color(kod);
  ic[3] = a;
  orta[3] = a * 0.38;
  dis[3] = 0;
  const p = Skia.Paint();
  p.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(x, y), r, [ic, orta, dis], [0, 0.42, 1], TileMode.Clamp));
  c.drawCircle(x, y, r, p);
}

function gokyuzu(c: SkCanvas, s: Oyun): void {
  "worklet";
  const p = Skia.Paint();
  p.setShader(
    Skia.Shader.MakeLinearGradient(Skia.Point(0, 0), Skia.Point(0, s.H), [Skia.Color("#070b24"), Skia.Color("#1d1650"), Skia.Color("#3a1d5e")], [0, 0.62, 1], TileMode.Clamp),
  );
  c.drawRect(Skia.XYWHRect(-30, -30, s.W + 60, s.H + 60), p);
}

function yildizlar(c: SkCanvas, s: Oyun): void {
  "worklet";
  const p = Skia.Paint();
  p.setAntiAlias(true);
  const genis = s.W * 1.4;
  for (let i = 0; i < 48; i++) {
    const x = mod(hash(i) * genis - s.kaydirma * 0.03, genis) - s.W * 0.2;
    const y = hash(i + 100) * s.zemin * 0.62;
    const r = 0.6 + hash(i + 200) * 1.4;
    const yan = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.zaman * (1 + hash(i + 300) * 2.5) + i));
    renk(p, i % 9 === 0 ? "#ffe7a8" : "#dfe6ff", yan);
    c.drawCircle(x, y, r, p);
  }
}

function ay(c: SkCanvas, s: Oyun): void {
  "worklet";
  const x = s.W * 0.8;
  const y = s.H * 0.13;
  parilti(c, x, y, 84, "#fff1c9", 0.34);
  const p = Skia.Paint();
  p.setAntiAlias(true);
  renk(p, "#f8eed2");
  c.drawCircle(x, y, 25, p);
  renk(p, "#e5d6b0");
  c.drawCircle(x - 8, y - 6, 5, p);
  c.drawCircle(x + 7, y + 7, 3.5, p);
  c.drawCircle(x + 9, y - 9, 2.5, p);
}

function tepeler(c: SkCanvas, s: Oyun, hizOrani: number, taban: number, genlik: number, renkKodu: string): void {
  "worklet";
  const b = Skia.PathBuilder.Make();
  const kay = s.kaydirma * hizOrani;
  b.moveTo(-10, s.H);
  for (let x = -10; x <= s.W + 16; x += 16) {
    const u = x + kay;
    const y = taban - genlik * (0.55 * Math.sin(u * 0.0062) + 0.3 * Math.sin(u * 0.017 + 1.3) + 0.15 * Math.sin(u * 0.041 + 0.4));
    b.lineTo(x, y);
  }
  b.lineTo(s.W + 16, s.H);
  b.close();
  const p = Skia.Paint();
  p.setAntiAlias(true);
  renk(p, renkKodu);
  c.drawPath(b.build(), p);
}

function agaclar(c: SkCanvas, s: Oyun): void {
  "worklet";
  const ara = 74;
  const kay = s.kaydirma * 0.42;
  const ilk = Math.floor(kay / ara) - 1;
  const p = Skia.Paint();
  p.setAntiAlias(true);
  renk(p, "#120d31");
  const zemin = s.zemin + 6;
  for (let i = ilk; i < ilk + s.W / ara + 3; i++) {
    const x = i * ara - kay + hash(i) * 34;
    const boy = 80 + hash(i + 7) * 120;
    const b = Skia.PathBuilder.Make();
    if (hash(i + 13) > 0.45) {
      // çam: üç kat üçgen
      c.drawRect(Skia.XYWHRect(x - 3, zemin - 22, 6, 22), p);
      for (let k = 0; k < 3; k++) {
        const ust = zemin - boy + k * boy * 0.24;
        const gen = 20 + k * 9;
        b.moveTo(x, ust);
        b.lineTo(x - gen, ust + boy * 0.42);
        b.lineTo(x + gen, ust + boy * 0.42);
        b.close();
      }
      c.drawPath(b.build(), p);
    } else {
      // yuvarlak taçlı ağaç
      c.drawRect(Skia.XYWHRect(x - 4, zemin - boy * 0.55, 8, boy * 0.55), p);
      const r = 20 + hash(i + 21) * 14;
      c.drawCircle(x, zemin - boy * 0.62, r, p);
      c.drawCircle(x - r * 0.7, zemin - boy * 0.5, r * 0.75, p);
      c.drawCircle(x + r * 0.7, zemin - boy * 0.52, r * 0.7, p);
    }
  }
}

function arkaBocekler(c: SkCanvas, s: Oyun): void {
  "worklet";
  const genis = s.W * 1.3;
  const nokta = Skia.Paint();
  nokta.setAntiAlias(true);
  for (let i = 0; i < 11; i++) {
    const x = mod(hash(i + 40) * genis - s.kaydirma * 0.28 + Math.sin(s.zaman * 0.7 + i) * 22, genis) - s.W * 0.15;
    const y = s.zemin - 40 - hash(i + 50) * s.zemin * 0.5 + Math.sin(s.zaman * 1.3 + i * 2) * 14;
    const yan = Math.max(0, Math.sin(s.zaman * (1.4 + hash(i + 9)) + i * 3));
    if (yan <= 0.02) continue;
    parilti(c, x, y, 15, "#d9ff7a", yan * 0.6);
    renk(nokta, "#f4ffd0", yan);
    c.drawCircle(x, y, 1.6, nokta);
  }
}

function zemin(c: SkCanvas, s: Oyun): void {
  "worklet";
  const p = Skia.Paint();
  p.setAntiAlias(true);
  p.setShader(Skia.Shader.MakeLinearGradient(Skia.Point(0, s.zemin), Skia.Point(0, s.H), [Skia.Color("#160f33"), Skia.Color("#07050f")], null, TileMode.Clamp));
  c.drawRect(Skia.XYWHRect(-30, s.zemin, s.W + 60, s.H - s.zemin + 30), p);

  // dikenli çalı sırtı: zemine değmek tehlikeli olduğunu gösterir
  const kay = s.kaydirma;
  const d = Skia.Paint();
  d.setAntiAlias(true);
  renk(d, "#2a1b3f");
  const b = Skia.PathBuilder.Make();
  const adim = 14;
  const bas = -mod(kay, adim) - adim;
  b.moveTo(bas, s.zemin + 8);
  for (let x = bas; x <= s.W + adim; x += adim) {
    const i = Math.round((x + kay) / adim);
    b.lineTo(x + adim * 0.5, s.zemin - 5 - hash(i) * 8);
    b.lineTo(x + adim, s.zemin + 4);
  }
  b.lineTo(s.W + adim, s.zemin + 12);
  b.close();
  c.drawPath(b.build(), d);

  // çimen yaprakları
  const cim = Skia.Paint();
  cim.setAntiAlias(true);
  cim.setStyle(PaintStyle.Stroke);
  cim.setStrokeWidth(2);
  cim.setStrokeCap(StrokeCap.Round);
  renk(cim, "#2f5a44");
  const ca = 9;
  const cb = -mod(kay, ca);
  for (let x = cb; x < s.W + ca; x += ca) {
    const i = Math.round((x + kay) / ca);
    const boy = 6 + hash(i + 3) * 12;
    const sal = Math.sin(s.zaman * 2.2 + i * 0.35) * 3;
    c.drawLine(x, s.zemin + 6, x + sal, s.zemin + 6 - boy, cim);
  }

  // parlayan mantarlar
  const ma = 230;
  const mb = -mod(kay, ma);
  for (let x = mb; x < s.W + ma; x += ma) {
    const i = Math.round((x + kay) / ma);
    if (hash(i + 77) < 0.45) continue;
    const mx = x + hash(i + 5) * 120;
    const my = s.zemin + 14 + hash(i + 6) * 10;
    parilti(c, mx, my - 6, 28, "#ff7ab8", 0.42 + 0.15 * Math.sin(s.zaman * 2 + i));
    renk(p, "#e8d9f2");
    p.setShader(null);
    c.drawRect(Skia.XYWHRect(mx - 2, my - 6, 4, 9), p);
    renk(p, "#ff6fb0");
    c.drawOval(Skia.XYWHRect(mx - 9, my - 13, 18, 10), p);
    renk(p, "#ffe0f0");
    c.drawCircle(mx - 3, my - 10, 1.6, p);
    c.drawCircle(mx + 3, my - 9, 1.2, p);
  }
}

function dalCiz(c: SkCanvas, s: Oyun, x: number, y: number, w: number, h: number, usttenMi: boolean): void {
  "worklet";
  const p = Skia.Paint();
  p.setAntiAlias(true);
  p.setShader(
    Skia.Shader.MakeLinearGradient(Skia.Point(x, 0), Skia.Point(x + w, 0), [Skia.Color("#4a2e1f"), Skia.Color("#2c1a12"), Skia.Color("#1a0f0a")], [0, 0.55, 1], TileMode.Clamp),
  );
  // gövde + sivri uç
  const b = Skia.PathBuilder.Make();
  if (usttenMi) {
    b.moveTo(x, y - 10);
    b.lineTo(x + w, y - 10);
    b.lineTo(x + w, y + h - 14);
    b.lineTo(x + w * 0.5, y + h + 4);
    b.lineTo(x, y + h - 14);
  } else {
    b.moveTo(x, y + h + 10);
    b.lineTo(x + w, y + h + 10);
    b.lineTo(x + w, y + 14);
    b.lineTo(x + w * 0.5, y - 4);
    b.lineTo(x, y + 14);
  }
  b.close();
  c.drawPath(b.build(), p);

  // diken sırası
  const d = Skia.Paint();
  d.setAntiAlias(true);
  renk(d, "#1f130c");
  const db = Skia.PathBuilder.Make();
  const bas = usttenMi ? y + 8 : y + 22;
  const son = usttenMi ? y + h - 20 : y + h;
  for (let yy = bas; yy < son; yy += 19) {
    db.moveTo(x + 1, yy);
    db.lineTo(x - 7, yy + 4);
    db.lineTo(x + 1, yy + 8);
    db.moveTo(x + w - 1, yy + 9);
    db.lineTo(x + w + 7, yy + 13);
    db.lineTo(x + w - 1, yy + 17);
  }
  c.drawPath(db.build(), d);

  // kabuk çizgileri
  const k = Skia.Paint();
  k.setAntiAlias(true);
  k.setStyle(PaintStyle.Stroke);
  k.setStrokeWidth(1.4);
  renk(k, "#5c3b28", 0.55);
  for (let yy = bas + 6; yy < son - 6; yy += 34) c.drawLine(x + w * 0.3, yy, x + w * 0.42, yy + 14, k);

  // yapraklar
  const yp = Skia.Paint();
  yp.setAntiAlias(true);
  const yaprakSayisi = Math.max(1, Math.floor(h / 70));
  for (let i = 0; i < yaprakSayisi; i++) {
    const tohum = Math.floor(x * 0.01) + i * 17 + Math.round(h);
    const yy = bas + (hash(tohum) * 0.8 + 0.1) * (son - bas);
    const sag = hash(tohum + 1) > 0.5;
    const sal = Math.sin(s.zaman * 2 + i) * 6;
    renk(yp, i % 2 ? "#2f6b45" : "#3d8a55");
    c.save();
    c.rotate(sag ? 25 + sal : -25 - sal, sag ? x + w : x, yy);
    c.drawOval(Skia.XYWHRect(sag ? x + w : x - 18, yy - 5, 18, 10), yp);
    c.restore();
  }
}

function orumcekCiz(c: SkCanvas, s: Oyun, x: number, y: number): void {
  "worklet";
  const ip = Skia.Paint();
  ip.setAntiAlias(true);
  ip.setStrokeWidth(1);
  renk(ip, "#cdd3ff", 0.45);
  c.drawLine(x, s.tavan - 5, x, y - 12, ip);

  const bacak = Skia.Paint();
  bacak.setAntiAlias(true);
  bacak.setStyle(PaintStyle.Stroke);
  bacak.setStrokeWidth(2);
  bacak.setStrokeCap(StrokeCap.Round);
  renk(bacak, "#1b1027");
  for (let k = 0; k < 4; k++) {
    const oyna = Math.sin(s.zaman * 9 + k * 1.7) * 3;
    const ky = y - 6 + k * 4;
    for (const yon of [-1, 1]) {
      const dizX = x + yon * (14 + k * 1.5);
      const dizY = ky - 8 + oyna;
      c.drawLine(x, ky, dizX, dizY, bacak);
      c.drawLine(dizX, dizY, x + yon * (20 + k * 2), ky + 10 + oyna * 0.5, bacak);
    }
  }
  const g = Skia.Paint();
  g.setAntiAlias(true);
  renk(g, "#2b1a3d");
  c.drawCircle(x, y + 3, 12, g);
  renk(g, "#3d2656");
  c.drawCircle(x, y - 9, 7.5, g);
  renk(g, "#5a3a7d", 0.8);
  c.drawCircle(x - 4, y - 1, 3.5, g);
  parilti(c, x - 3, y - 10, 8, "#ff2d55", 0.9);
  parilti(c, x + 3, y - 10, 8, "#ff2d55", 0.9);
  renk(g, "#ff6b86");
  c.drawCircle(x - 3, y - 10, 1.5, g);
  c.drawCircle(x + 3, y - 10, 1.5, g);
}

function yarasaCiz(c: SkCanvas, s: Oyun, x: number, y: number, faz: number): void {
  "worklet";
  const kanat = Math.sin(s.zaman * 16 + faz) * 12;
  const p = Skia.Paint();
  p.setAntiAlias(true);
  renk(p, "#1a1030");
  const b = Skia.PathBuilder.Make();
  for (const yon of [-1, 1]) {
    b.moveTo(x, y - 2);
    b.quadTo(x + yon * 14, y - 14 - kanat, x + yon * 28, y - 6 - kanat);
    b.lineTo(x + yon * 22, y + 1 - kanat * 0.4);
    b.lineTo(x + yon * 16, y - 1 - kanat * 0.2);
    b.lineTo(x + yon * 10, y + 4);
    b.close();
  }
  c.drawPath(b.build(), p);
  c.drawOval(Skia.XYWHRect(x - 8, y - 7, 16, 15), p);
  const kulak = Skia.PathBuilder.Make();
  kulak.moveTo(x - 6, y - 5).lineTo(x - 4, y - 13).lineTo(x - 1, y - 6).close();
  kulak.moveTo(x + 6, y - 5).lineTo(x + 4, y - 13).lineTo(x + 1, y - 6).close();
  c.drawPath(kulak.build(), p);
  parilti(c, x - 3, y - 2, 7, "#ffcf3d", 0.85);
  parilti(c, x + 3, y - 2, 7, "#ffcf3d", 0.85);
  renk(p, "#fff0a0");
  c.drawCircle(x - 3, y - 2, 1.4, p);
  c.drawCircle(x + 3, y - 2, 1.4, p);
}

function kureCiz(c: SkCanvas, s: Oyun, x: number, y: number, faz: number, altin: boolean): void {
  "worklet";
  const nabiz = 1 + Math.sin(faz * 2) * 0.12;
  const yy = y + Math.sin(faz) * 4;
  const p = Skia.Paint();
  p.setAntiAlias(true);
  if (altin) {
    parilti(c, x, yy, 30 * nabiz, "#ffc93d", 0.7);
    c.save();
    c.rotate(faz * 40, x, yy);
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 11 : 4.5;
      if (i === 0) b.moveTo(x + Math.cos(a) * r, yy + Math.sin(a) * r);
      else b.lineTo(x + Math.cos(a) * r, yy + Math.sin(a) * r);
    }
    b.close();
    renk(p, "#ffe58a");
    c.drawPath(b.build(), p);
    c.restore();
    renk(p, "#fffbe6");
    c.drawCircle(x, yy, 2.5, p);
  } else {
    parilti(c, x, yy, 28 * nabiz, "#6ff3ff", 0.65);
    renk(p, "#b8fbff", 0.95);
    c.drawCircle(x, yy, 6.5 * nabiz, p);
    renk(p, "#ffffff");
    c.drawCircle(x - 2, yy - 2, 2.2, p);
    const h = Skia.Paint();
    h.setAntiAlias(true);
    h.setStyle(PaintStyle.Stroke);
    h.setStrokeWidth(1.2);
    renk(h, "#9ff7ff", 0.5 + 0.3 * Math.sin(faz * 3));
    c.drawCircle(x, yy, 10.5 * nabiz, h);
  }
}

function atesbocegi(c: SkCanvas, s: Oyun, r: Renkler): void {
  "worklet";
  const x = s.x;
  const y = s.y;
  const olu = s.durum === DURUM.OLUYOR || s.durum === DURUM.BITTI;
  const gecen = olu ? s.zaman - s.olumZamani : 0;
  const gorunur = olu ? Math.max(0, 1 - gecen / 1.0) : 1;
  if (gorunur <= 0) return;
  const isikRengi = r.gokkusagi ? gokkusagiRengi(s.zaman) : r.isik;
  const isikGucu = olu && s.neden === NEDEN.ISIK ? 0.05 : olu ? 0.4 * gorunur : 0.25 + 0.75 * s.isik;
  const egim = Math.max(-28, Math.min(32, s.vy * 0.06));

  // büyük hale
  parilti(c, x - 9, y + 2, 62 + 30 * isikGucu, isikRengi, 0.5 * isikGucu * (0.9 + 0.1 * Math.sin(s.zaman * 9)));

  c.save();
  c.rotate(egim, x, y);
  // ateşböceği 1,3 kat büyük çizilir (çarpışma alanı aynı kalır → affedici)
  c.translate(x, y);
  c.scale(1.3, 1.3);
  c.translate(-x, -y);
  const p = Skia.Paint();
  p.setAntiAlias(true);

  // kanatlar (çırpma)
  const kanatAci = Math.sin(s.kanat) * 38;
  const kn = Skia.Paint();
  kn.setAntiAlias(true);
  for (const [fark, alfa] of [
    [0, 0.5],
    [1.4, 0.35],
  ]) {
    c.save();
    c.rotate(-20 + kanatAci * (fark ? 0.8 : 1), x - 1, y - 5);
    renk(kn, "#dfe9ff", alfa * gorunur);
    c.drawOval(Skia.XYWHRect(x - 17 + fark * 2, y - 18, 17, 10), kn);
    c.restore();
  }

  // gövde
  renk(p, "#2e2645", gorunur);
  c.drawOval(Skia.XYWHRect(x - 6, y - 6, 13, 11), p);
  renk(p, "#3b3159", gorunur);
  c.drawCircle(x + 9, y - 1, 5.5, p);
  // anten
  const an = Skia.Paint();
  an.setAntiAlias(true);
  an.setStyle(PaintStyle.Stroke);
  an.setStrokeWidth(1.3);
  an.setStrokeCap(StrokeCap.Round);
  renk(an, "#3b3159", gorunur);
  const ant = Skia.PathBuilder.Make();
  const sal = Math.sin(s.zaman * 5) * 2;
  ant.moveTo(x + 11, y - 5).quadTo(x + 15, y - 13, x + 20 + sal, y - 14);
  ant.moveTo(x + 12, y - 4).quadTo(x + 18, y - 9, x + 22, y - 8 + sal * 0.5);
  c.drawPath(ant.build(), an);
  // göz
  renk(p, "#ffffff", 0.9 * gorunur);
  c.drawCircle(x + 11, y - 2, 1.6, p);

  // parlayan karın
  parilti(c, x - 12, y + 1, 19, isikRengi, 0.95 * isikGucu);
  renk(p, isikRengi, Math.min(1, 0.35 + isikGucu) * gorunur);
  c.drawOval(Skia.XYWHRect(x - 20, y - 4, 15, 11), p);
  renk(p, "#ffffff", 0.7 * isikGucu * gorunur);
  c.drawOval(Skia.XYWHRect(x - 16, y - 2, 6, 4), p);
  c.restore();
}

function parcaciklar(c: SkCanvas, s: Oyun, r: Renkler): void {
  "worklet";
  const p = Skia.Paint();
  p.setAntiAlias(true);
  p.setBlendMode(BlendMode.Plus);
  for (let i = 0; i < s.parcalar.length; i++) {
    const q = s.parcalar[i];
    const a = q.omur / q.max;
    const kod =
      q.renk === RENK.KURE ? "#7df9ff" : q.renk === RENK.ALTIN ? "#ffd65a" : r.gokkusagi ? gokkusagiRengi(s.zaman + i * 0.05) : q.renk === RENK.KIVILCIM ? r.isik : r.iz;
    const guc = q.renk === RENK.OYUNCU ? 0.6 : 1;
    const yc = q.boyut * (0.5 + 0.6 * a);
    renk(p, kod, a * 0.22 * guc);
    c.drawCircle(q.x, q.y, yc * 2.8, p);
    renk(p, kod, a * guc);
    c.drawCircle(q.x, q.y, yc, p);
  }
}

/** Karanlık: ışık azaldıkça görüş dairesi daralır. */
function karanlik(c: SkCanvas, s: Oyun): void {
  "worklet";
  const isik = s.durum === DURUM.HAZIR ? 1 : s.isik;
  const R = (130 + 380 * isik) * 1.5;
  const p = Skia.Paint();
  p.setShader(
    Skia.Shader.MakeRadialGradient(
      Skia.Point(s.x, s.y),
      R,
      [Skia.Color("rgba(3,2,14,0)"), Skia.Color("rgba(3,2,14,0)"), Skia.Color(`rgba(3,2,14,${(0.55 + 0.37 * (1 - isik)).toFixed(3)})`)],
      [0, 0.36, 1],
      TileMode.Clamp,
    ),
  );
  c.drawRect(Skia.XYWHRect(-30, -30, s.W + 60, s.H + 60), p);
  if (s.durum === DURUM.OYNUYOR && s.isik < 0.25) {
    // kırmızı uyarı nabzı
    const guc = Math.min(0.6, (0.25 - s.isik) * 2.4 * (0.6 + 0.4 * Math.sin(s.zaman * 8)));
    const ic = Skia.Color("#ff3355");
    const dis = Skia.Color("#ff3355");
    ic[3] = 0;
    dis[3] = guc;
    const k = Skia.Paint();
    k.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(s.W / 2, s.H / 2), Math.hypot(s.W, s.H) * 0.56, [ic, ic, dis], [0, 0.68, 1], TileMode.Clamp));
    c.drawRect(Skia.XYWHRect(0, 0, s.W, s.H), k);
  }
}

export function ciz(c: SkCanvas, s: Oyun, r: Renkler): void {
  "worklet";
  c.save();
  if (s.sarsinti > 0) c.translate((hash(s.zaman * 61) - 0.5) * 16 * s.sarsinti, (hash(s.zaman * 73 + 1) - 0.5) * 16 * s.sarsinti);

  gokyuzu(c, s);
  yildizlar(c, s);
  ay(c, s);
  tepeler(c, s, 0.08, s.zemin - 150, 70, "#1c1546");
  tepeler(c, s, 0.18, s.zemin - 70, 46, "#171039");
  agaclar(c, s);
  arkaBocekler(c, s);

  for (let i = 0; i < s.engeller.length; i++) {
    const e = s.engeller[i];
    if (e.x > s.W + 80) continue;
    if (e.tur === TUR.DAL_UST || e.tur === TUR.DAL_ALT) dalCiz(c, s, e.x, e.y, e.w, e.h, e.tur === TUR.DAL_UST);
    else if (e.tur === TUR.ORUMCEK) orumcekCiz(c, s, e.x, e.y);
    else yarasaCiz(c, s, e.x, e.y, e.faz);
  }
  for (let i = 0; i < s.kureler.length; i++) {
    const k = s.kureler[i];
    if (!k.alindi && k.x < s.W + 40) kureCiz(c, s, k.x, k.y, k.faz, k.altin);
  }
  zemin(c, s);
  parcaciklar(c, s, r);
  atesbocegi(c, s, r);
  karanlik(c, s);
  c.restore();
}
