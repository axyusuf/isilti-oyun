// Expo Go için bağlantı QR'ı üretir: expo-go-qr.png (proje klasörüne).
// Expo'nun kendi QR'ı terminalde de çıkar; bu dosya terminal kaydırılınca işe yarar.
import os from "node:os";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

const PORT = 8083;
const ip =
  Object.values(os.networkInterfaces())
    .flat()
    .find((a) => a && a.family === "IPv4" && !a.internal && /^(192\.168|10\.)/.test(a.address))?.address ?? "127.0.0.1";
const url = `exp://${ip}:${PORT}`;
await QRCode.toFile(fileURLToPath(new URL("../expo-go-qr.png", import.meta.url)), url, { width: 420, margin: 2 });
console.log(`Expo Go adresi: ${url}  (QR: expo-go-qr.png)`);
