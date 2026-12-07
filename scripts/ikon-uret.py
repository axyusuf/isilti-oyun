"""Işıltı uygulama ikonlarını, açılış görselini ve Google Play mağaza görsellerini üretir.
Kullanım: python scripts/ikon-uret.py
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

KOK = Path(__file__).resolve().parent.parent
IMG = KOK / "assets" / "images"
MAGAZA = KOK / "store"
IMG.mkdir(parents=True, exist_ok=True)
MAGAZA.mkdir(parents=True, exist_ok=True)

LACIVERT = (7, 11, 36)
MOR = (58, 29, 94)
ISIK = (212, 255, 90)
GOVDE = (46, 38, 69)
FONT = "C:/Windows/Fonts/seguibl.ttf"
FONT_YEDEK = "C:/Windows/Fonts/arialbd.ttf"


def font(boyut):
    try:
        return ImageFont.truetype(FONT, boyut)
    except OSError:
        return ImageFont.truetype(FONT_YEDEK, boyut)


def zemin(w, h, merkez=(0.5, 0.45)):
    """Merkezi morumsu, kenarları lacivert radyal gradyan."""
    maske = Image.radial_gradient("L").resize((int(max(w, h) * 1.6),) * 2)
    buyuk = Image.new("RGB", maske.size)
    buyuk.paste(Image.new("RGB", maske.size, LACIVERT))
    renkli = Image.composite(Image.new("RGB", maske.size, LACIVERT), Image.new("RGB", maske.size, MOR), maske)
    cx, cy = int(maske.size[0] / 2 - w * merkez[0]), int(maske.size[1] / 2 - h * merkez[1])
    return renkli.crop((cx, cy, cx + w, cy + h))


def yildizlar(img, adet, tohum=7):
    r = random.Random(tohum)
    d = ImageDraw.Draw(img)
    w, h = img.size
    for _ in range(adet):
        x, y = r.random() * w, r.random() * h * 0.8
        s = r.random() * w / 500 + w / 900
        a = int(120 + r.random() * 135)
        d.ellipse((x - s, y - s, x + s, y + s), fill=(225, 232, 255, a))


def atesbocegi(boyut, olcek=1.0, tek_renk=None):
    """Şeffaf zemin üzerinde parlayan ateşböceği (boyut x boyut)."""
    k = boyut / 1024 * olcek
    cx, cy = boyut / 2 + 40 * k, boyut / 2
    katman = Image.new("RGBA", (boyut, boyut), (0, 0, 0, 0))

    def elips(img, kutu, renk, bulaniklik=0):
        g = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(g).ellipse([cx + kutu[0] * k, cy + kutu[1] * k, cx + kutu[2] * k, cy + kutu[3] * k], fill=renk)
        if bulaniklik:
            g = g.filter(ImageFilter.GaussianBlur(bulaniklik * k))
        img.alpha_composite(g)

    if tek_renk:
        beyaz = tek_renk
        elips(katman, (-300, -110, -40, 150), beyaz)  # karın
        elips(katman, (-90, -120, 120, 100), beyaz)  # gövde
        elips(katman, (90, -80, 220, 50), beyaz)  # kafa
        kanat = Image.new("RGBA", katman.size, (0, 0, 0, 0))
        ImageDraw.Draw(kanat).ellipse([cx - 260 * k, cy - 330 * k, cx + 20 * k, cy - 150 * k], fill=beyaz)
        katman.alpha_composite(kanat.rotate(-18, center=(cx, cy - 100 * k)))
        return katman

    # hale
    elips(katman, (-470, -380, 270, 380), ISIK + (95,), 130)
    elips(katman, (-360, -230, 60, 250), ISIK + (175,), 70)
    # kanatlar
    for aci, alfa in ((-22, 150), (-48, 95)):
        kanat = Image.new("RGBA", katman.size, (0, 0, 0, 0))
        ImageDraw.Draw(kanat).ellipse([cx - 270 * k, cy - 330 * k, cx + 30 * k, cy - 150 * k], fill=(222, 233, 255, alfa))
        katman.alpha_composite(kanat.rotate(aci, center=(cx, cy - 90 * k), resample=Image.BICUBIC))
    # karın (parlayan)
    elips(katman, (-310, -120, -30, 160), ISIK + (255,), 26)
    elips(katman, (-300, -110, -40, 150), (232, 255, 160, 255))
    elips(katman, (-230, -70, -130, 0), (255, 255, 255, 200), 6)
    # gövde + kafa
    elips(katman, (-90, -115, 120, 100), GOVDE + (255,))
    elips(katman, (90, -80, 215, 45), (59, 49, 89, 255))
    elips(katman, (160, -50, 192, -18), (255, 255, 255, 230))
    # antenler
    d = ImageDraw.Draw(katman)
    for uc in ((330, -230), (360, -140)):
        d.line([(cx + 170 * k, cy - 70 * k), (cx + 240 * k, cy - 170 * k), (cx + uc[0] * k, cy + uc[1] * k)], fill=(59, 49, 89, 255), width=max(2, int(18 * k)), joint="curve")
    return katman


def ikon(boyut, kose=True):
    img = zemin(boyut, boyut).convert("RGBA")
    yildizlar(img, 60)
    img.alpha_composite(atesbocegi(boyut, 0.92))
    if kose:
        return img
    return img


def kaydet():
    ikon(1024).convert("RGB").save(IMG / "icon.png")
    ikon(512).convert("RGB").save(MAGAZA / "play-ikon-512.png")
    ikon(64).convert("RGB").save(IMG / "favicon.png")

    # Android uyarlanabilir ikon: içerik güvenli alanda (ortadaki %66)
    on = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    on.alpha_composite(atesbocegi(1024, 0.62))
    on.save(IMG / "android-icon-foreground.png")
    tek = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    tek.alpha_composite(atesbocegi(1024, 0.62, tek_renk=(255, 255, 255, 255)))
    tek.save(IMG / "android-icon-monochrome.png")
    atesbocegi(512, 1.0).save(IMG / "splash-icon.png")

    # Google Play öne çıkan görsel 1024x500
    w, h = 1024, 500
    fg = zemin(w, h, (0.3, 0.5)).convert("RGBA")
    yildizlar(fg, 90, 3)
    d = ImageDraw.Draw(fg)
    # tepeler
    for taban, genlik, renk in ((360, 60, (28, 21, 70)), (420, 40, (23, 16, 57))):
        nokta = [(0, h)] + [(x, taban - genlik * (0.6 * math.sin(x * 0.006) + 0.4 * math.sin(x * 0.017 + 1))) for x in range(0, w + 16, 16)] + [(w, h)]
        d.polygon(nokta, fill=renk)
    fg.alpha_composite(atesbocegi(500, 0.9), (60, 0))
    d = ImageDraw.Draw(fg)
    baslik = font(132)
    d.text((470, 120), "Işıltı", font=baslik, fill=(246, 255, 214))
    alt = "Ateşböceğinin gece yolculuğu"
    boy = 38
    while d.textlength(alt, font=font(boy)) > w - 476 - 28:
        boy -= 1
    d.text((476, 285), alt, font=font(boy), fill=(207, 216, 255))
    fg.convert("RGB").save(MAGAZA / "play-one-cikan-1024x500.png")
    print("İkonlar ve mağaza görselleri üretildi.")


if __name__ == "__main__":
    kaydet()
