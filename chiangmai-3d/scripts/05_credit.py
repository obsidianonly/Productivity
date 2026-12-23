"""ขั้นที่ 5: เติมแถบเครดิตใต้ภาพ (จำเป็นเมื่อเผยแพร่ภาพ)

ใช้งาน:  python 05_credit.py ภาพจากขั้น4.png ภาพพร้อมเครดิต.jpg
"""
import sys

from PIL import Image, ImageDraw, ImageFont

LINES = (
    "Map data © OpenStreetMap contributors, available under the Open Database License (ODbL) – openstreetmap.org/copyright",
    "Terrain: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 "
    "provided under COPERNICUS by the European Union and ESA; all rights reserved",
    "Building heights: Google Open Buildings 2.5D Temporal (CC BY 4.0)  ·  Tree heights: Meta & World Resources Institute "
    "(CC BY 4.0)  ·  Contains modified Copernicus Sentinel data 2026",
)
FONTS = (("Inter-SemiBold.otf", "Inter-Regular.otf"), ("DejaVuSans-Bold.ttf", "DejaVuSans.ttf"), ("arialbd.ttf", "arial.ttf"))


def fonts(size):
    for bold, normal in FONTS:
        try:
            return ImageFont.truetype(bold, size), ImageFont.truetype(normal, size)
        except OSError:
            pass
    return (ImageFont.load_default(size),) * 2


def main(src, dst):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    pad, size = round(w * 0.014), 40
    while True:         # ลดขนาดตัวอักษรจนบรรทัดที่ยาวที่สุดพอดีกับความกว้างภาพ
        bold, normal = fonts(size)
        use = (bold, normal, normal)
        if max(f.getlength(t) for f, t in zip(use, LINES)) <= w - 2 * pad or size <= 8:
            break
        size -= 1
    step = round(size * 1.55)
    out = Image.new("RGB", (w, h + 2 * pad + step * len(LINES) - (step - size)), (17, 20, 24))
    out.paste(im, (0, 0))
    d = ImageDraw.Draw(out)
    for i, (f, t) in enumerate(zip(use, LINES)):
        d.text((pad, h + pad + i * step), t, font=f, fill=(238, 240, 242) if i == 0 else (196, 202, 208))
    out.save(dst, quality=93, subsampling=0)
    print("%s  %d x %d  (ตัวอักษร %d พิกเซล)" % (dst, *out.size, size))


if __name__ == "__main__":
    main(*sys.argv[1:3])
