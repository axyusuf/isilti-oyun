import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Dugme } from "./bilesenler/Dugme";
import { DURUM, NEDEN, baslat, metre, skor, yeniOyun, type Oyun } from "./oyun/motor";
import { OyunAlani } from "./oyun/OyunAlani";
import { VARSAYILAN, profilKaydet, profilYukle, turuIsle, type Profil } from "./profil";
import { GORUNUMLER, gorunumBul } from "./renkler";
import { ayarla, cal, sesleriHazirla, titret } from "./sesler";

SplashScreen.preventAutoHideAsync().catch(() => {});

type Ekran = "menu" | "oyun" | "bitti" | "renkler";
type Sonuc = { skor: number; metre: number; isik: number; altin: number; neden: number; yeniRekor: boolean; kazanc: number };

const tohum = () => (Date.now() ^ Math.floor(Math.random() * 1e9)) & 0x7fffffff;

const OLUM_MESAJI: Record<number, string> = {
  [NEDEN.CARPMA]: "Bir engele çarptın!",
  [NEDEN.ZEMIN]: "Dikenli çalılara düştün!",
  [NEDEN.ISIK]: "Işığın söndü!",
};

export default function App() {
  return (
    <SafeAreaProvider>
      <Oyunu />
    </SafeAreaProvider>
  );
}

function Oyunu() {
  const pencere = useWindowDimensions();
  const W = Math.round(Math.min(pencere.width, Platform.OS === "web" ? 480 : pencere.width));
  const H = Math.round(pencere.height);
  const insets = useSafeAreaInsets();

  const [profil, setProfil] = useState<Profil>(VARSAYILAN);
  const [yuklendi, setYuklendi] = useState(false);
  const [ekran, setEkran] = useState<Ekran>("menu");
  const [durdu, setDurdu] = useState(false);
  const [basladi, setBasladi] = useState(false);
  const [sonuc, setSonuc] = useState<Sonuc | null>(null);
  const [rekorToast, setRekorToast] = useState(false);

  const oyun = useSharedValue<Oyun>(yeniOyun(W, H, tohum()));
  const basili = useSharedValue(false);
  const calisiyor = useSharedValue(true);
  const rekorSV = useSharedValue(0);

  const profilRef = useRef(profil);
  profilRef.current = profil;
  const ekranRef = useRef(ekran);
  ekranRef.current = ekran;
  const rekorCalindi = useRef(false);

  const gorunum = gorunumBul(profil.seciliGorunum);
  useEffect(() => {
    rekorSV.value = profil.rekor;
  }, [profil.rekor, rekorSV]);

  useEffect(() => {
    sesleriHazirla();
    profilYukle().then((p) => {
      setProfil(p);
      ayarla(p.ses, p.titresim);
      setYuklendi(true);
      SplashScreen.hideAsync().catch(() => {});
    });
  }, []);

  const profilGuncelle = useCallback((p: Profil) => {
    setProfil(p);
    ayarla(p.ses, p.titresim);
    profilKaydet(p);
  }, []);

  // Ekran boyutu değişirse (web penceresi vb.) menüdeyken dünyayı yeniden kur
  useEffect(() => {
    if (ekranRef.current !== "oyun") oyun.value = yeniOyun(W, H, tohum());
  }, [W, H, oyun]);

  const sifirla = useCallback(() => {
    oyun.value = yeniOyun(W, H, tohum());
    basili.value = false;
    calisiyor.value = true;
    rekorCalindi.current = false;
    setBasladi(false);
    setDurdu(false);
    setRekorToast(false);
  }, [W, H, oyun, basili, calisiyor]);

  // ---- Motor olayları (UI thread → JS) ----
  const olayRef = useRef<(s: number[], o: number[] | null) => void>(() => {});
  olayRef.current = (simdi, once) => {
    const [durum, rekorGecti, isik, altin, uyari, neden, puan, m] = simdi;
    if (!once) return;
    if (isik > once[2]) {
      cal("kure");
      titret("hafif");
    }
    if (altin > once[3]) {
      cal("altin");
      titret("orta");
    }
    if (uyari > once[4]) cal("uyari");
    if (durum === DURUM.OYNUYOR && rekorGecti === 1 && !rekorCalindi.current) {
      rekorCalindi.current = true;
      cal("rekor");
      setRekorToast(true);
      setTimeout(() => setRekorToast(false), 1800);
    }
    if (durum === DURUM.OLUYOR && once[0] === DURUM.OYNUYOR) {
      cal(neden === NEDEN.ISIK ? "sonme" : "carpma");
      titret("hata");
    }
    if (durum === DURUM.BITTI && once[0] !== DURUM.BITTI && ekranRef.current === "oyun") {
      const { profil: yeni, yeniRekor, kazanc } = turuIsle(profilRef.current, { skor: puan, metre: m, isik, altin });
      profilGuncelle(yeni);
      setSonuc({ skor: puan, metre: m, isik, altin, neden, yeniRekor, kazanc });
      if (yeniRekor) setTimeout(() => cal("rekor"), 250);
      setEkran("bitti");
    }
  };
  const olayIsle = useCallback((s: number[], o: number[] | null) => olayRef.current(s, o), []);

  useAnimatedReaction(
    () => {
      const s = oyun.value;
      const puan = skor(s);
      const rekorGecti = rekorSV.value > 0 && puan > rekorSV.value ? 1 : 0;
      return [s.durum, rekorGecti, s.isikSayisi, s.altinSayisi, s.uyariSayisi, s.neden, puan, metre(s)];
    },
    (simdi, once) => {
      if (once && simdi[0] === once[0] && simdi[1] === once[1] && simdi[2] === once[2] && simdi[3] === once[3] && simdi[4] === once[4] && simdi[5] === once[5]) return;
      scheduleOnRN(olayIsle, simdi, once);
    },
    [],
  );

  // ---- Girdi ----
  const bas = useCallback(() => {
    if (ekranRef.current !== "oyun" || durdu) return;
    if (!basladi) {
      setBasladi(true);
      cal("basla");
      oyun.modify((s) => {
        "worklet";
        if (s.durum === DURUM.HAZIR) baslat(s);
        return s;
      }, true);
      if (!profilRef.current.egitimGoruldu) profilGuncelle({ ...profilRef.current, egitimGoruldu: true });
    }
    basili.value = true;
  }, [basladi, durdu, oyun, basili, profilGuncelle]);
  const birak = useCallback(() => {
    basili.value = false;
  }, [basili]);

  const duraklat = useCallback(() => {
    if (ekranRef.current !== "oyun") return;
    calisiyor.value = false;
    basili.value = false;
    setDurdu(true);
  }, [calisiyor, basili]);
  const devam = useCallback(() => {
    calisiyor.value = true;
    setDurdu(false);
  }, [calisiyor]);

  // Uygulama arka plana geçince duraklat
  useEffect(() => {
    const abone = AppState.addEventListener("change", (d) => {
      if (d !== "active" && ekranRef.current === "oyun") duraklat();
    });
    return () => abone.remove();
  }, [duraklat]);

  // Android geri tuşu
  useEffect(() => {
    const abone = BackHandler.addEventListener("hardwareBackPress", () => {
      if (ekranRef.current === "oyun") {
        if (durdu) devam();
        else duraklat();
        return true;
      }
      if (ekranRef.current !== "menu") {
        sifirla();
        setEkran("menu");
        return true;
      }
      return false;
    });
    return () => abone.remove();
  }, [durdu, devam, duraklat, sifirla]);

  // Web: boşluk / yukarı ok ile de oynanır
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const asagi = (e: KeyboardEvent) => {
      if ((e.code === "Space" || e.code === "ArrowUp") && !e.repeat) {
        e.preventDefault();
        bas();
      }
    };
    const yukari = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") birak();
    };
    window.addEventListener("keydown", asagi);
    window.addEventListener("keyup", yukari);
    return () => {
      window.removeEventListener("keydown", asagi);
      window.removeEventListener("keyup", yukari);
    };
  }, [bas, birak]);

  const oyna = () => {
    cal("tik");
    sifirla();
    setEkran("oyun");
  };
  const menuyeDon = () => {
    cal("tik");
    sifirla();
    setEkran("menu");
  };

  return (
    <View style={stil.kok}>
      <StatusBar style="light" hidden={ekran === "oyun"} />
      <View style={{ width: W, height: H, overflow: "hidden" }}>
        <OyunAlani W={W} H={H} oyun={oyun} basili={basili} calisiyor={calisiyor} renkler={gorunum} />

        {ekran === "oyun" && (
          <>
            <Pressable style={StyleSheet.absoluteFill} onPressIn={bas} onPressOut={birak} accessibilityLabel="Oyun alanı: basılı tut, yüksel" />
            <Hud oyun={oyun} ust={insets.top} onDuraklat={duraklat} rekor={profil.rekor} />
            {!basladi && !durdu && <BaslaIpucu ilk={!profil.egitimGoruldu} />}
            {rekorToast && (
              <View pointerEvents="none" style={[stil.toast, { top: insets.top + 70 }]}>
                <Text style={stil.toastYazi}>🏆 YENİ REKOR!</Text>
              </View>
            )}
            {durdu && (
              <View style={stil.perde}>
                <View style={stil.kart}>
                  <Text style={stil.kartBaslik}>Duraklatıldı</Text>
                  <Dugme yazi="DEVAM" renk="#d4ff5a" onPress={devam} buyuk />
                  <Dugme yazi="Menüye dön" renk="rgba(255,255,255,0.14)" yaziRengi="#fff" onPress={menuyeDon} />
                </View>
              </View>
            )}
          </>
        )}

        {ekran === "menu" && yuklendi && (
          <Menu
            profil={profil}
            ust={insets.top}
            alt={insets.bottom}
            vurgu={gorunum.gokkusagi ? "#ffffff" : gorunum.isik}
            onOyna={oyna}
            onRenkler={() => {
              cal("tik");
              setEkran("renkler");
            }}
            onProfil={profilGuncelle}
          />
        )}

        {ekran === "renkler" && <RenkDukkani profil={profil} ust={insets.top} onProfil={profilGuncelle} onGeri={() => (cal("tik"), setEkran("menu"))} />}

        {ekran === "bitti" && sonuc && (
          <OyunSonu
            sonuc={sonuc}
            profil={profil}
            onTekrar={oyna}
            onMenu={menuyeDon}
            onRenkler={() => {
              cal("tik");
              sifirla();
              setEkran("renkler");
            }}
          />
        )}
      </View>
    </View>
  );
}

// ---------------- Oyun içi gösterge ----------------
function Hud({ oyun, ust, onDuraklat, rekor }: { oyun: SharedValue<Oyun>; ust: number; onDuraklat: () => void; rekor: number }) {
  const [deger, setDeger] = useState({ m: 0, isik: 0, skor: 0 });
  const guncelle = useCallback((m: number, isik: number, puan: number) => setDeger({ m, isik, skor: puan }), []);
  useAnimatedReaction(
    () => {
      const s = oyun.value;
      return [metre(s), s.isikSayisi + s.altinSayisi * 5, skor(s)];
    },
    (simdi, once) => {
      if (!once || simdi[0] !== once[0] || simdi[1] !== once[1]) scheduleOnRN(guncelle, simdi[0], simdi[1], simdi[2]);
    },
    [],
  );
  const cubuk = useAnimatedStyle(() => {
    const i = oyun.value.isik;
    return {
      width: `${Math.max(0, Math.min(1, i)) * 100}%`,
      backgroundColor: i < 0.25 ? "#ff3d5e" : i < 0.5 ? "#ffc53d" : "#9dff6a",
    };
  });
  return (
    <View pointerEvents="box-none" style={[stil.hud, { paddingTop: ust + 10 }]}>
      <View pointerEvents="none" style={{ flex: 1 }}>
        <Text style={stil.hudMetre}>{deger.m} m</Text>
        <View style={stil.isikCerceve}>
          <Animated.View style={[stil.isikCubuk, cubuk]} />
        </View>
        <Text style={stil.hudAlt}>
          ✦ {deger.isik}
          {rekor > 0 ? `   ·   rekor ${rekor}` : ""}
        </Text>
      </View>
      <Pressable onPress={onDuraklat} hitSlop={12} style={stil.duraklatDugme} accessibilityLabel="Duraklat">
        <View style={stil.duraklatCizgi} />
        <View style={stil.duraklatCizgi} />
      </Pressable>
    </View>
  );
}

function BaslaIpucu({ ilk }: { ilk: boolean }) {
  return (
    <View pointerEvents="none" style={stil.ipucuKap}>
      {ilk ? (
        <View style={stil.kart}>
          <Text style={stil.kartBaslik}>Nasıl oynanır?</Text>
          <Text style={stil.ipucuSatir}>👆 Ekrana basılı tut → yüksel</Text>
          <Text style={stil.ipucuSatir}>✋ Bırak → alçal</Text>
          <Text style={stil.ipucuSatir}>💠 Işık kürelerini topla, ışığın sönmesin</Text>
          <Text style={stil.ipucuSatir}>🕷️ Dallara, örümceklere ve yarasalara çarpma</Text>
          <Text style={[stil.ipucuSatir, { color: "#d4ff5a", fontWeight: "800", marginTop: 8 }]}>Başlamak için dokun</Text>
        </View>
      ) : (
        <Text style={stil.ipucuBuyuk}>Başlamak için dokun</Text>
      )}
    </View>
  );
}

// ---------------- Menü ----------------
function Menu({ profil, ust, alt, vurgu, onOyna, onRenkler, onProfil }: { profil: Profil; ust: number; alt: number; vurgu: string; onOyna: () => void; onRenkler: () => void; onProfil: (p: Profil) => void }) {
  return (
    <View style={[stil.menu, { paddingTop: ust + 16, paddingBottom: alt + 18 }]}>
      <View style={stil.ustSatir}>
        <View style={stil.rozet}>
          <Text style={stil.rozetYazi}>✦ {profil.bakiye}</Text>
        </View>
      </View>
      <View style={stil.baslikKap}>
        <Text style={[stil.baslik, { textShadowColor: vurgu }]}>Işıltı</Text>
        <Text style={stil.altBaslik}>Ateşböceğinin gece yolculuğu</Text>
      </View>
      <View style={{ gap: 12, width: "100%", alignItems: "center" }}>
        <Dugme yazi="OYNA" renk="#d4ff5a" onPress={onOyna} buyuk />
        <Dugme yazi="🎨  Renkler" renk="rgba(255,255,255,0.14)" yaziRengi="#fff" onPress={onRenkler} />
        {profil.oyunSayisi > 0 && (
          <Text style={stil.rekorYazi}>
            En iyi skor <Text style={{ color: "#d4ff5a", fontWeight: "900" }}>{profil.rekor}</Text> · En uzun {profil.enUzunMetre} m
          </Text>
        )}
      </View>
      <View style={stil.ayarSatir}>
        <Pressable style={stil.ayarDugme} onPress={() => onProfil({ ...profil, ses: !profil.ses })} accessibilityLabel="Ses">
          <Text style={stil.ayarYazi}>{profil.ses ? "🔊 Ses açık" : "🔇 Ses kapalı"}</Text>
        </Pressable>
        {Platform.OS !== "web" && (
          <Pressable style={stil.ayarDugme} onPress={() => onProfil({ ...profil, titresim: !profil.titresim })} accessibilityLabel="Titreşim">
            <Text style={stil.ayarYazi}>{profil.titresim ? "📳 Titreşim açık" : "📴 Titreşim kapalı"}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// ---------------- Oyun sonu ----------------
function OyunSonu({ sonuc, profil, onTekrar, onMenu, onRenkler }: { sonuc: Sonuc; profil: Profil; onTekrar: () => void; onMenu: () => void; onRenkler: () => void }) {
  const acilabilir = GORUNUMLER.some((g) => !profil.acikGorunumler.includes(g.id) && g.fiyat <= profil.bakiye);
  return (
    <View style={stil.perde}>
      <View style={stil.kart}>
        <Text style={stil.olumYazi}>{OLUM_MESAJI[sonuc.neden] ?? "Oyun bitti"}</Text>
        {sonuc.yeniRekor && <Text style={stil.rekorRozet}>🏆 YENİ REKOR</Text>}
        <Text style={stil.skorEtiket}>SKOR</Text>
        <Text style={stil.skor}>{sonuc.skor}</Text>
        <View style={stil.istatistikSatir}>
          <Istatistik deger={`${sonuc.metre} m`} etiket="mesafe" />
          <Istatistik deger={`${sonuc.isik}`} etiket="ışık küresi" />
          <Istatistik deger={`${sonuc.altin}`} etiket="altın" />
        </View>
        <Text style={stil.kazanc}>+{sonuc.kazanc} ✦ kazandın · toplam ✦ {profil.bakiye}</Text>
        {!sonuc.yeniRekor && profil.rekor > 0 && <Text style={stil.soluk}>Rekorun: {profil.rekor}</Text>}
        <Dugme yazi="TEKRAR OYNA" renk="#d4ff5a" onPress={onTekrar} buyuk />
        {acilabilir && <Dugme yazi="🎨 Yeni renk açabilirsin!" renk="#ff6fb5" yaziRengi="#fff" onPress={onRenkler} />}
        <Dugme yazi="Menü" renk="rgba(255,255,255,0.14)" yaziRengi="#fff" onPress={onMenu} />
      </View>
    </View>
  );
}

function Istatistik({ deger, etiket }: { deger: string; etiket: string }) {
  return (
    <View style={{ alignItems: "center", flex: 1 }}>
      <Text style={stil.istatistikDeger}>{deger}</Text>
      <Text style={stil.istatistikEtiket}>{etiket}</Text>
    </View>
  );
}

// ---------------- Renk dükkânı ----------------
function RenkDukkani({ profil, ust, onProfil, onGeri }: { profil: Profil; ust: number; onProfil: (p: Profil) => void; onGeri: () => void }) {
  const [mesaj, setMesaj] = useState("");
  const sec = (id: string, fiyat: number) => {
    if (profil.acikGorunumler.includes(id)) {
      cal("tik");
      onProfil({ ...profil, seciliGorunum: id });
      setMesaj("");
      return;
    }
    if (profil.bakiye < fiyat) {
      setMesaj(`Bu renk için ${fiyat - profil.bakiye} ✦ daha topla`);
      titret("hata");
      return;
    }
    cal("altin");
    titret("basari");
    onProfil({ ...profil, bakiye: profil.bakiye - fiyat, acikGorunumler: [...profil.acikGorunumler, id], seciliGorunum: id });
    setMesaj("Yeni renk açıldı! ✨");
  };
  return (
    <View style={[stil.perde, { justifyContent: "flex-start", paddingTop: ust + 14 }]}>
      <View style={[stil.ustSatir, { paddingHorizontal: 18 }]}>
        <Pressable onPress={onGeri} hitSlop={10} style={stil.geriDugme} accessibilityLabel="Geri">
          <Text style={stil.geriYazi}>‹ Geri</Text>
        </Pressable>
        <View style={stil.rozet}>
          <Text style={stil.rozetYazi}>✦ {profil.bakiye}</Text>
        </View>
      </View>
      <Text style={[stil.kartBaslik, { marginTop: 8 }]}>Ateşböceği renkleri</Text>
      <Text style={stil.soluk}>Topladığın ışıklarla yeni renkler aç</Text>
      <View style={stil.izgara}>
        {GORUNUMLER.map((g) => {
          const acik = profil.acikGorunumler.includes(g.id);
          const secili = profil.seciliGorunum === g.id;
          return (
            <Pressable key={g.id} onPress={() => sec(g.id, g.fiyat)} style={[stil.renkKart, secili && { borderColor: "#d4ff5a", backgroundColor: "rgba(212,255,90,0.12)" }]}>
              <View style={[stil.renkTop, { backgroundColor: g.gokkusagi ? "#ff6fb5" : g.isik, shadowColor: g.gokkusagi ? "#4de8ff" : g.isik, opacity: acik ? 1 : 0.45 }]} />
              <Text style={stil.renkAd}>{g.ad}</Text>
              <Text style={stil.renkDurum}>{secili ? "✓ Seçili" : acik ? "Seç" : `🔒 ${g.fiyat} ✦`}</Text>
            </Pressable>
          );
        })}
      </View>
      {!!mesaj && <Text style={[stil.soluk, { color: "#ffe58a", marginTop: 10 }]}>{mesaj}</Text>}
    </View>
  );
}

const stil = StyleSheet.create({
  kok: { flex: 1, backgroundColor: "#04030d", alignItems: "center", justifyContent: "center" },
  hud: { position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", paddingHorizontal: 18, alignItems: "flex-start" },
  hudMetre: { color: "#fff", fontSize: 30, fontWeight: "900", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 8 },
  hudAlt: { color: "#cfe7ff", fontSize: 14, fontWeight: "700", marginTop: 6 },
  isikCerceve: { marginTop: 6, width: 150, height: 10, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.15)", overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  isikCubuk: { height: "100%", borderRadius: 6 },
  duraklatDugme: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.14)", flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" },
  duraklatCizgi: { width: 5, height: 16, borderRadius: 2, backgroundColor: "#fff" },
  toast: { position: "absolute", alignSelf: "center", backgroundColor: "#ffd23d", paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20 },
  toastYazi: { color: "#2a1400", fontWeight: "900", fontSize: 16 },
  ipucuKap: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "flex-end", paddingBottom: "22%" },
  ipucuBuyuk: { color: "#fff", fontSize: 22, fontWeight: "800", textShadowColor: "#000", textShadowRadius: 10, opacity: 0.9 },
  ipucuSatir: { color: "#e6ecff", fontSize: 15, lineHeight: 24 },
  perde: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(4,3,16,0.55)", alignItems: "center", justifyContent: "center", padding: 22 },
  kart: { width: "100%", maxWidth: 380, backgroundColor: "rgba(18,14,46,0.92)", borderRadius: 26, padding: 22, gap: 10, alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)" },
  kartBaslik: { color: "#fff", fontSize: 24, fontWeight: "900", marginBottom: 4, textAlign: "center" },
  menu: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24 },
  ustSatir: { width: "100%", flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 40 },
  rozet: { marginLeft: "auto", backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  rozetYazi: { color: "#e9ff9e", fontWeight: "900", fontSize: 16 },
  baslikKap: { alignItems: "center", marginTop: "-10%" },
  baslik: { color: "#f6ffd6", fontSize: 76, fontWeight: "900", letterSpacing: 1, textShadowRadius: 28, textShadowOffset: { width: 0, height: 0 } },
  altBaslik: { color: "#cfd8ff", fontSize: 16, fontWeight: "600", marginTop: -4 },
  rekorYazi: { color: "#cfd8ff", fontSize: 14, marginTop: 6 },
  ayarSatir: { flexDirection: "row", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  ayarDugme: { backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9 },
  ayarYazi: { color: "#e6ecff", fontSize: 14, fontWeight: "700" },
  olumYazi: { color: "#ffb3c1", fontSize: 18, fontWeight: "800", textAlign: "center" },
  rekorRozet: { backgroundColor: "#ffd23d", color: "#2a1400", fontWeight: "900", paddingHorizontal: 14, paddingVertical: 5, borderRadius: 14, overflow: "hidden" },
  skorEtiket: { color: "#9aa6d8", fontSize: 13, fontWeight: "800", letterSpacing: 3, marginTop: 4 },
  skor: { color: "#fff", fontSize: 64, fontWeight: "900", marginTop: -8 },
  istatistikSatir: { flexDirection: "row", width: "100%", marginVertical: 4 },
  istatistikDeger: { color: "#e9ff9e", fontSize: 20, fontWeight: "900" },
  istatistikEtiket: { color: "#9aa6d8", fontSize: 12 },
  kazanc: { color: "#9ff7ff", fontSize: 14, fontWeight: "700" },
  soluk: { color: "#9aa6d8", fontSize: 13, textAlign: "center" },
  geriDugme: { paddingVertical: 6, paddingRight: 10 },
  geriYazi: { color: "#fff", fontSize: 18, fontWeight: "800" },
  izgara: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "center", marginTop: 18, maxWidth: 420 },
  renkKart: { width: 118, alignItems: "center", paddingVertical: 14, borderRadius: 20, backgroundColor: "rgba(18,14,46,0.88)", borderWidth: 2, borderColor: "rgba(255,255,255,0.12)", gap: 6 },
  renkTop: { width: 40, height: 40, borderRadius: 20, shadowOpacity: 0.9, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  renkAd: { color: "#fff", fontWeight: "800", fontSize: 15 },
  renkDurum: { color: "#cfd8ff", fontSize: 13, fontWeight: "700" },
});
