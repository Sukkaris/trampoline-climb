// ==== ドット絵スプライト（画像ファイルを使わず、点を塗って自動で縁取り） ====

// 乱数（景色を毎回同じにするため種つき）
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function mkSprite(w, h, fn, outline = C.ink){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), g = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.push(fn(i, j) || null);
  const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h ? g[j*w + i] : null;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){
    const col = at(i, j);
    if (col){ x.fillStyle = col; x.fillRect(i, j, 1, 1); }
    else if (outline && (at(i-1,j) || at(i+1,j) || at(i,j-1) || at(i,j+1))){ x.fillStyle = outline; x.fillRect(i, j, 1, 1); }
  }
  return c;
}
const ballSprite = sk => mkSprite(11, 11, (i, j) => {
  const d = Math.hypot(i - 5, j - 5);
  if (d > 4.6) return null;
  if (Math.hypot(i - 3.6, j - 3.6) < 1.3) return C.white;
  if ((i - 5) + (j - 5) > 2.2 && d > 2.4) return sk.shade;
  return sk.main;
});
// キャラクター：文字の絵（1文字＝1ドット、'.' は透明）から作る。周囲1ドットぶん大きくして縁取りを付ける
const charaSprite = rows => mkSprite(rows[0].length + 2, rows.length + 2, (i, j) => {
  const ch = (rows[j - 1] || '')[i - 1];
  return ch && ch !== '.' ? CHARA_PAL[ch] : null;
});
const flipSprite = s => {
  const c = document.createElement('canvas'); c.width = s.width; c.height = s.height;
  const x = c.getContext('2d'); x.translate(s.width, 0); x.scale(-1, 1); x.drawImage(s, 0, 0);
  return c;
};
// SPR[id]：一覧やボタンに出す絵（キャラクターは idle の右向き）
// CSPR[id][モーション]：{r: 右向き, l: 左向き}。起動時に一度だけ作って使い回す
const SPR = {}, CSPR = {};
SKINS.forEach(s => {
  if (s.type === 'chara'){
    CSPR[s.id] = {};
    for (const [m, rows] of Object.entries(s.frames)){
      const r = charaSprite(rows);
      CSPR[s.id][m] = {r, l: flipSprite(r)};
    }
    SPR[s.id] = CSPR[s.id].idle.r;
  } else SPR[s.id] = ballSprite(s);
});
const BALLOON_COLS = [C.red, C.yellow, C.cyan, C.lime, C.orange];
const balloonSpr = BALLOON_COLS.map(col => mkSprite(11, 13, (i, j) => {
  if (i === 5 && j === 10) return col;
  if (((i - 5)/4)**2 + ((j - 5)/4.6)**2 > 1) return null;
  if (Math.hypot(i - 3.4, j - 3) < 1.1) return C.white;
  return col;
}));
const birdSpr = [0, 1].map(f => mkSprite(14, 11, (i, j) => {
  if (j === 4 && (i === 12 || i === 13)) return C.yellow;               // くちばし
  if (i === 10 && j === 3) return C.ink;                                  // 目
  if (f === 1 && j >= 6 && j <= 9 && i >= 4 && i <= 4 + (9 - j)) return C.dark; // 羽（下）
  const body = ((i - 5.5)/3.8)**2 + ((j - 5.5)/2.4)**2 <= 1;
  const head = Math.hypot(i - 9.6, j - 4) <= 1.9;
  if (body || head) return j >= 6 ? C.silver : C.slate;
  if (f === 0 && j >= 1 && j <= 4 && i >= 4 && i <= 4 + (j - 1)) return C.silver; // 羽（上）
  return null;
}));
// 宇宙の障害物：隕石（風船の代わり）とUFO（鳥の代わり）
const meteorSpr = mkSprite(11, 11, (i, j) => {
  const a = Math.atan2(j - 5, i - 5), d = Math.hypot(i - 5, j - 5);
  if (d > 4.1 + 0.7 * Math.sin(a * 3 + 1)) return null;
  if (Math.hypot(i - 6.5, j - 6) < 1.1 || (i === 3 && j === 6)) return C.dark;   // くぼみ
  if (Math.hypot(i - 3.6, j - 3.4) < 1.2) return C.silver;
  return (i - 5) + (j - 5) > 2 ? C.dark : C.slate;
});
const ufoSpr = [0, 1].map(f => mkSprite(16, 10, (i, j) => {
  if (j === 5 && (i === 3 || i === 7 || i === 11)) return (Math.floor(i / 4) + f) % 2 ? C.yellow : C.red; // 点滅灯
  if (j <= 4 && Math.hypot(i - 7.5, j - 4) <= 2.8){
    return Math.hypot(i - 6.6, j - 2.6) < 0.9 ? C.white : C.cyan;
  }
  if (((i - 7.5)/7)**2 + ((j - 5.5)/2)**2 <= 1) return j >= 6 ? C.slate : C.silver;
  if (j === 8 && i >= 5 && i <= 10) return C.dark;
  return null;
}));
const cloudSpr = [
  [[5,5,4],[10,4,5],[16,5,4],[12,6,4]], [[4,4,3],[8,3,4],[11,4,3]]
].map((cs, k) => {
  const w = k ? 15 : 22, h = k ? 7 : 10;
  return mkSprite(w, h, (i, j) => cs.some(([cx, cy, r]) => Math.hypot(i - cx, j - cy) <= r) && j < h - 1 ? (j >= h - 3 ? C.silver : C.white) : null, null);
});

// トランポリンの布の色（弱い順）
const STR_COLS = [C.sky, C.cyan, C.lime, C.yellow, C.orange, C.red];
const strColor = t => STR_COLS[Math.min(5, Math.floor(t * 6))];

// ---- 景色（丘と街並み）。画面幅が決まってから作る ----
let townCv, hillCv;
function buildScenery(){
  hillCv = document.createElement('canvas'); hillCv.width = LW; hillCv.height = 40;
  const hx = hillCv.getContext('2d');
  for (let i = 0; i < LW; i++){
    const top = Math.round(14 + Math.sin(i * 0.05) * 7 + Math.sin(i * 0.13 + 1) * 3);
    hx.fillStyle = C.teal; hx.fillRect(i, top, 1, 40 - top);
    hx.fillStyle = C.green; hx.fillRect(i, top, 1, 1);
  }
  townCv = document.createElement('canvas'); townCv.width = LW; townCv.height = 70;
  const tx = townCv.getContext('2d');
  let x = -2, k = 0;
  while (x < LW){
    const bw = 8 + Math.floor(hash(k) * 11), bh = 18 + Math.floor(hash(k + 50) * 44);
    const col = [C.navy, C.dark, C.slate][Math.floor(hash(k + 99) * 3)];
    tx.fillStyle = C.ink; tx.fillRect(x, 70 - bh - 1, bw + 1, bh + 1);
    tx.fillStyle = col;  tx.fillRect(x + 1, 70 - bh, bw - 1, bh);
    for (let wy = 70 - bh + 3; wy < 68; wy += 4)
      for (let wx = x + 3; wx < x + bw - 2; wx += 3){
        tx.fillStyle = hash(wx * 7.3 + wy * 1.7) < 0.35 ? C.yellow : C.ink;
        tx.fillRect(wx, wy, 1, 2);
      }
    x += bw + 1; k++;
  }
}
