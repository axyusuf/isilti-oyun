import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web";
import { registerRootComponent } from "expo";

/** Web girişi: Skia (CanvasKit wasm, public/canvaskit.wasm) uygulamadan önce yüklenmeli. */
export function baslat(): void {
  LoadSkiaWeb({ locateFile: (dosya: string) => `/${dosya}` }).then(async () => {
    const { default: App } = await import("./App");
    registerRootComponent(App);
  });
}
