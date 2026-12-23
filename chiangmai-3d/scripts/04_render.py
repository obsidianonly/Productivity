"""ขั้นที่ 4: เรนเดอร์ภาพนิ่งจากไฟล์ .blend

ใช้งาน:  python 04_render.py ฉาก.blend ภาพ.png [กว้าง] [จำนวนตัวอย่างแสง]
"""
import sys
import time
from pathlib import Path

import bpy


def main(blend, png, width=2400, samples=96):
    blend, png = str(Path(blend).resolve()), str(Path(png).resolve())
    bpy.ops.wm.open_mainfile(filepath=blend)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * 2 / 3)
    sc.render.resolution_percentage = 100
    sc.cycles.samples = samples
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = png
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print("เรนเดอร์เสร็จใน %.0f วินาที -> %s" % (time.time() - t, png))


if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0], a[1], *(int(v) for v in a[2:4]))
