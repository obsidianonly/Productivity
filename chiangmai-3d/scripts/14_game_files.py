"""ขั้นที่ 14: จดรายการไฟล์และขนาดที่เกมต้องโหลด (ใช้แสดงความคืบหน้าตอนเปิดเกม)

ใช้งาน:  python 14_game_files.py            (รันทุกครั้งที่ไฟล์ใน game/data หรือ game/tex เปลี่ยน)
ผลลัพธ์: game/js/files.js
"""
from pathlib import Path

GAME = Path(__file__).resolve().parent.parent / "game"


def main():
    L = sorted(p for d in ("data", "tex") for p in (GAME / d).iterdir() if p.suffix in (".json", ".webp", ".jpg"))
    rows = "\n".join('  { path: "%s", bytes: %d },' % (p.relative_to(GAME).as_posix(), p.stat().st_size) for p in L)
    (GAME / "js" / "files.js").write_text("// สร้างโดย scripts/14_game_files.py\nexport const FILES = [\n%s\n];\n" % rows, encoding="utf-8")
    print(len(L), "ไฟล์ %.1f MB" % (sum(p.stat().st_size for p in L) / 1e6))


if __name__ == "__main__":
    main()
