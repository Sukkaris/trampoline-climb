"""DotGothic16 を、ゲームで使う文字だけに絞った woff2 にする。

index.html と js/*.js に書かれている文字に加え、英数字・記号・ひらがな・カタカナ全部を残す
（文言を少し変えても文字が欠けにくいように）。漢字を新しく使ったら、このスクリプトを実行し直す。

元のフォント（DotGothic16-Regular.ttf）は Google Fonts の配布元から取得する:
    https://github.com/google/fonts/tree/main/ofl/dotgothic16

使い方（リポジトリの一番上のフォルダで）:
    uv run --with fonttools --with brotli python -I tools/subset_font.py . 元のフォント.ttf
"""
import sys
from pathlib import Path

from fontTools import subset


def main(root: Path, src: Path):
    chars = set()
    for f in [root / "index.html", *sorted((root / "js").glob("*.js"))]:
        chars |= set(f.read_text(encoding="utf-8"))
    chars |= {chr(c) for c in range(0x20, 0x7F)}      # 英数字・記号
    chars |= {chr(c) for c in range(0x3000, 0x3100)}  # 和文の記号・ひらがな・カタカナ
    chars |= {chr(c) for c in range(0xFF01, 0xFF5F)}  # 全角の英数字・記号
    chars = {c for c in chars if c >= " "}

    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]          # 著作権・ライセンス表記を残す
    opts.name_languages = ["*"]
    font = subset.load_font(str(src), opts)
    sub = subset.Subsetter(opts)
    sub.populate(text="".join(sorted(chars)))
    sub.subset(font)
    out = root / "fonts" / "DotGothic16-subset.woff2"
    out.parent.mkdir(exist_ok=True)
    subset.save_font(font, str(out), opts)
    print(f"{out.relative_to(root)}: {len(chars)} 文字, {out.stat().st_size:,} バイト")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
