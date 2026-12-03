# トランポリン・クライム（仮題）

iPhone向けのブラウザゲーム。指でなぞった線がトランポリンになり、ボールをどこまで高く運べるかを競います。

## 遊び方

- 画面を指でなぞって離すと、始点と終点を結ぶ線がトランポリンになります
- 短い線ほど高く跳ね、線と垂直の向きへ飛びます
- 線は同時に1本だけ。一度跳ねたら消えます
- 下のネットは3回まで受け止めてくれます。画面の下へ落ちたら終わり
- 到達した最高の高さ（m）がスコア。記録に応じてボールの色が解放されます

## 動かし方

ビルド不要の素の HTML / CSS / JavaScript です。

- 手元で確認：このフォルダを任意の静的サーバーで配信し、ブラウザで開く
- iPhone：公開ページを Safari で開き、「ホーム画面に追加」で全画面・オフラインで遊べます（v0.2.0 以降）

## 構成

| ファイル | 内容 |
| --- | --- |
| `index.html` | 画面の骨組み |
| `css/style.css` | 見た目（タイトル・結果画面の窓やボタン） |
| `js/version.js` | 版番号（画面表示と Service Worker のキャッシュ名が共通で読む） |
| `js/config.js` | 配色・**遊びの調整値（TUNING）**・スキン |
| `js/storage.js` | 記録と設定の保存 |
| `js/audio.js` | 効果音と BGM（コードで鳴らす電子音。曲の楽譜もここ） |
| `js/sprites.js` | ドット絵の生成と景色 |
| `js/render.js` | 描画 |
| `js/physics.js` | ゲーム状態・物理・障害物 |
| `js/input.js` | 指の操作 |
| `js/screens.js` | 画面遷移とメインループ |
| `sw.js` | Service Worker（オフライン対応） |
| `manifest.webmanifest` | PWA の設定 |
| `fonts/` | DotGothic16（使用文字のサブセット）と `OFL.txt` |
| `icons/` | アプリのアイコン |
| `tools/` | アイコン生成・フォントのサブセット化のスクリプト |
| `CHANGELOG.md` | 変更履歴 |
| `CLAUDE.md` | 開発指示書（仕様・デザイン・版管理のルール） |

### 版を上げるとき

1. `js/version.js` の `VERSION` を書き換える（Service Worker のキャッシュ名も自動で揃う）
2. ファイルを増やした場合は `sw.js` の `FILES` に足す
3. 新しい漢字を画面に出す場合は `tools/subset_font.py` でフォントを作り直す
4. `CHANGELOG.md` に記録する

## 版管理

セマンティック・バージョニング（vMAJOR.MINOR.PATCH）。区切りごとに Git タグを打ちます。詳細は `CLAUDE.md` と `CHANGELOG.md` を参照。

## ライセンス

- フォント：DotGothic16（SIL Open Font License 1.1）
