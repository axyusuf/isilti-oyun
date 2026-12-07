import { Canvas, Picture, Skia, createPicture } from "@shopify/react-native-skia";
import { memo } from "react";
import { useDerivedValue, useFrameCallback, type SharedValue } from "react-native-reanimated";
import { ciz, type Renkler } from "./ciz";
import { adim, type Oyun } from "./motor";

type Props = {
  W: number;
  H: number;
  oyun: SharedValue<Oyun>;
  basili: SharedValue<boolean>;
  calisiyor: SharedValue<boolean>;
  renkler: Renkler;
};

/** Oyun dünyası: her karede motoru ilerletir ve Skia ile çizer (tamamı UI thread'inde). */
export const OyunAlani = memo(function OyunAlani({ W, H, oyun, basili, calisiyor, renkler }: Props) {
  const r: Renkler = { isik: renkler.isik, iz: renkler.iz, gokkusagi: renkler.gokkusagi };

  useFrameCallback((bilgi) => {
    "worklet";
    if (!calisiyor.value) return;
    const dt = (bilgi.timeSincePreviousFrame ?? 16.7) / 1000;
    const b = basili.value;
    oyun.modify((s) => {
      "worklet";
      adim(s, dt, b);
      return s;
    }, true);
  });

  const resim = useDerivedValue(() => createPicture((c) => ciz(c, oyun.value, r), Skia.XYWHRect(0, 0, W, H)), [r.isik, r.iz, r.gokkusagi, W, H]);

  return (
    <Canvas style={{ width: W, height: H }}>
      <Picture picture={resim} />
    </Canvas>
  );
});
