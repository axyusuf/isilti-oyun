import { registerRootComponent } from "expo";
import App from "./App";

/** Telefon (Android/iOS) girişi. Web karşılığı: baslat.web.ts */
export function baslat(): void {
  registerRootComponent(App);
}
