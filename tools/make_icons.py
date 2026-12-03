"""アプリのアイコンを作る。

ゲーム内のボール（あか）のドット絵を、js/sprites.js と同じ手順（点を塗る→自動で縁取り）で
描き、整数倍でぼかさず拡大して icons/ に保存する。

使い方（リポジトリの一番上のフォルダで）:
    uv run --with pillow python -I tools/make_icons.py .
"""
import math
import sys
from pathlib import Path

from PIL import Image

INK = (0x1A, 0x1C, 0x2C)
RED = (0xB1, 0x3E, 0x53)
PLUM = (0x5D, 0x27, 0x5D)
WHITE = (0xF4, 0xF4, 0xF4)
SKY = (0x41, 0xA6, 0xF6)  # 背景（manifest の background_color と同じ）


def ball(i, j):
    d = math.hypot(i - 5, j - 5)
    if d > 4.6:
        return None
    if math.hypot(i - 3.6, j - 3.6) < 1.3:
        return WHITE
    if (i - 5) + (j - 5) > 2.2 and d > 2.4:
        return PLUM
    return RED


def sprite(w, h, fn, outline=INK):
    g = [[fn(i, j) for i in range(w)] for j in range(h)]
    at = lambda i, j: g[j][i] if 0 <= i < w and 0 <= j < h else None
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for j in range(h):
        for i in range(w):
            c = at(i, j)
            if c:
                img.putpixel((i, j), c + (255,))
            elif outline and (at(i - 1, j) or at(i + 1, j) or at(i, j - 1) or at(i, j + 1)):
                img.putpixel((i, j), outline + (255,))
    return img


def main(root: Path):
    spr = sprite(11, 11, ball)
    out = root / "icons"
    out.mkdir(exist_ok=True)
    # 大きさ: 拡大倍率（512 は Android の丸型切り抜きでも欠けない大きさ）
    for size, scale in ((180, 12), (192, 13), (512, 32)):
        big = spr.resize((11 * scale, 11 * scale), Image.NEAREST)
        icon = Image.new("RGB", (size, size), SKY)
        off = (size - big.width) // 2
        icon.paste(big, (off, off), big)
        icon.save(out / f"icon-{size}.png", optimize=True)
        print(f"icons/icon-{size}.png")


if __name__ == "__main__":
    main(Path(sys.argv[1] if len(sys.argv) > 1 else "."))
