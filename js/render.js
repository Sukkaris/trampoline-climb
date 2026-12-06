// ==== 描画：低解像度キャンバスに描いて整数倍で拡大 ====

const cv = $('c'), ctx = cv.getContext('2d');
const off = document.createElement('canvas'), o = off.getContext('2d');

let W, H, DPR, SC, LW, LH, safeTop = 0;
function resize(){
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  if (state !== 'play' || !LW){
    SC = Math.max(1, Math.round(cv.width / 180));
    LW = Math.ceil(cv.width / SC); LH = Math.ceil(cv.height / SC);
    off.width = LW; off.height = LH;
    buildScenery();
  }
  safeTop = parseFloat(getComputedStyle($('safe')).paddingTop) || 0;
}

// 空の色帯（高さm → 色）。5mごとに段を切る
const SKY = [[0,[143,211,255]],[50,[65,166,246]],[110,[59,93,201]],[150,[239,125,87]],[185,[177,62,83]],[225,[93,39,93]],[270,[41,54,111]],[340,[26,28,44]]];
function skyColor(m){
  m = Math.floor(Math.max(0, m) / 5) * 5;           // 5mごとの色帯
  for (let i = 1; i < SKY.length; i++){
    if (m <= SKY[i][0]){
      const [m0, a] = SKY[i-1], [m1, b] = SKY[i], t = (m - m0) / (m1 - m0);
      return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(',')})`;
    }
  }
  return 'rgb(26,28,44)';
}
const px = (x, y, c) => { o.fillStyle = c; o.fillRect(x, y, 1, 1); };
function bline(x0, y0, x1, y1, col, dash){
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy2 = y0 < y1 ? 1 : -1;
  let err = dx + dy, n = 0;
  o.fillStyle = col;
  for (;;){
    if (!dash || ((n >> 1) & 1) === 0) o.fillRect(x0, y0, 1, 1);
    n++;
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy){ err += dy; x0 += sx; }
    if (e2 <= dx){ err += dx; y0 += sy2; }
  }
}
const spr = (s, x, y, flip) => {
  if (!flip){ o.drawImage(s, Math.round(x), Math.round(y)); return; }
  o.save(); o.translate(Math.round(x) + s.width, Math.round(y)); o.scale(-1, 1); o.drawImage(s, 0, 0); o.restore();
};
let labels = [];

function drawWorld(){
  labels = [];
  const M = r => (cam + (LH - r) - startY) / P.PPM;   // 画面の行 → 高さ(m)
  // 空の色帯
  let prev = null, from = 0;
  for (let r = 0; r <= LH; r++){
    const col = r < LH ? skyColor(M(r)) : null;
    if (col !== prev){ if (prev){ o.fillStyle = prev; o.fillRect(0, from, LW, r - from); } prev = col; from = r; }
  }
  // 星（視差0.4）
  const pS = 0.4, cell = 18, baseS = cam * pS;
  for (let cy = Math.floor(baseS / cell); cy <= Math.ceil((baseS + LH) / cell); cy++){
    for (let cx = 0; cx * cell < LW; cx++){
      const k = cy * 31 + cx;
      if (hash(k) > 0.45) continue;
      const wy = cy * cell + hash(k + 3) * cell, x = cx * cell + Math.floor(hash(k + 7) * cell);
      const m = (wy / pS - startY) / P.PPM;
      if (m < 170 + hash(k + 9) * 60) continue;
      const y = Math.round(LH - (wy - baseS));
      const tw = Math.sin(time * 3 + k) > 0.6;
      px(x, y, tw ? C.yellow : C.white);
      if (hash(k + 11) < 0.15){ px(x-1, y, C.silver); px(x+1, y, C.silver); px(x, y-1, C.silver); px(x, y+1, C.silver); }
    }
  }
  // 遠景：丘（視差0.3）と街並み（視差0.5）
  const g0 = LH - (startY - 3);
  const hillY = Math.round(g0 - 34 + cam * 0.3);
  if (hillY < LH){ o.drawImage(hillCv, 0, hillY); if (hillY + 40 < LH){ o.fillStyle = C.teal; o.fillRect(0, hillY + 40, LW, LH); } }
  const townY = Math.round(g0 - 68 + cam * 0.5);
  if (townY < LH){ o.drawImage(townCv, 0, townY); if (townY + 70 < LH){ o.fillStyle = C.navy; o.fillRect(0, townY + 70, LW, LH); } }
  // 雲（視差0.6・ゆっくり流れる）
  const pC = 0.6, slot = 40, baseC = cam * pC;
  for (let j = Math.floor(baseC / slot) - 1; j <= Math.ceil((baseC + LH) / slot); j++){
    if (j < 1) continue;
    const wy = j * slot + hash(j) * 16;
    const m = (wy / pC - startY) / P.PPM;
    if (m < 12 || m > 210 || hash(j + 5) < 0.25) continue;
    const s = cloudSpr[hash(j + 2) < 0.5 ? 0 : 1];
    const span = LW + s.width;
    const x = ((hash(j + 1) * span + time * (2 + hash(j + 4) * 4)) % span) - s.width;
    spr(s, x, LH - (wy - baseC) - s.height / 2);
  }
  // 目盛り（10mごと）
  const step10 = 10 * P.PPM;
  for (let k = Math.max(1, Math.floor((cam - startY) / step10)); k <= Math.ceil((cam + LH - startY) / step10); k++){
    const y = Math.round(sy(startY + k * step10));
    if (y < 0 || y >= LH) continue;
    for (let x = 0; x < LW; x += 4){ o.fillStyle = 'rgba(244,244,244,.35)'; o.fillRect(x, y, 2, 1); }
    labels.push({y, text:`${k*10}m`, col:'#f4f4f4'});
  }
  if (save.best > 0){
    const y = Math.round(sy(startY + P.R + save.best * P.PPM));
    if (y >= 0 && y < LH){ bline(0, y, LW, y, C.yellow, true); labels.push({y, text:'さいこう', col:C.yellow, right:true}); }
  }
  // 地面
  const gy = Math.round(sy(startY - 3));
  if (gy < LH){
    o.fillStyle = C.green; o.fillRect(0, gy, LW, LH - gy);
    o.fillStyle = C.lime;  o.fillRect(0, gy, LW, 1);
    o.fillStyle = C.teal;  o.fillRect(0, gy + 4, LW, LH);
    for (let x = 0; x < LW; x += 3) if (hash(x) < 0.4) px(x, gy - 1, C.lime);
  }
  // 障害物
  for (const b of obs){
    const y = sy(b.y);
    if (y < -16 || y > LH + 16) continue;
    if (b.type === 'balloon'){
      const s = balloonSpr[b.ci];
      spr(s, b.x - 5, y - 5);
      for (let i = 0; i < 6; i++) px(Math.round(b.x + (i % 4 < 2 ? 0 : 1)), Math.round(y + 7 + i), C.silver);
    } else if (b.type === 'meteor'){
      if (b.vx){                                   // 動く隕石は尾を引く
        const tx = -Math.sign(b.vx);
        for (let i = 1; i <= 6; i++) px(Math.round(b.x + tx * (3 + i)), Math.round(y - 2 - i * 0.6), i < 3 ? C.yellow : i < 5 ? C.orange : C.red);
      }
      spr(meteorSpr, b.x - 5, y - 5);
    } else if (b.type === 'ufo'){
      spr(ufoSpr[Math.floor(time * 4) % 2], b.x - 8, y - 5);
    } else {
      spr(birdSpr[Math.floor(b.flap) % 2], b.x - 7, y - 5, b.dir < 0);
    }
  }
  // 救済ネット
  if (net.uses > 0){
    const y = Math.round(sy(netY()));
    const col = netFlash > 0 && Math.floor(netFlash * 20) % 2 ? C.white : C.orange;
    o.fillStyle = col; o.fillRect(1, y, LW - 2, 1);
    o.fillStyle = C.ink; o.fillRect(1, y + 1, LW - 2, 1);
    for (let x = 4; x < LW; x += 16){ o.fillStyle = C.ink; o.fillRect(x, y + 1, 1, 4); o.fillStyle = C.slate; o.fillRect(x - 1, y + 5, 3, 1); }
  }
  // トランポリン
  if (line) drawTrampoline(line);
  if (drag){
    const L = Math.hypot(drag.ex - drag.sx, drag.ey - drag.sy);
    bline(drag.sx, drag.sy + 1, drag.ex, drag.ey + 1, C.ink, true);
    bline(drag.sx, drag.sy, drag.ex, drag.ey, L >= P.Lignore ? strColor(strength(L)) : C.white, true);
  }
  // 粒
  for (const p of parts){ if (p.life > 0.15 || Math.floor(p.life * 30) % 2) px(Math.round(p.x), Math.round(sy(p.y)), p.color); }
  // ボール／キャラクター
  const sk = currentSkin();
  if (sk.type === 'chara'){
    // 絵の中心を当たり判定の丸の中心に揃える（判定は変えない。絵が少しはみ出すのは承知の上）
    const s = CSPR[sk.id][charaMotion()][facing < 0 ? 'l' : 'r'];
    o.drawImage(s, Math.round(ball.x - s.width / 2), Math.round(sy(ball.y) - s.height / 2));
  } else {
    spr(SPR[sk.id], ball.x - 5, sy(ball.y) - 5);
  }
}
// キャラクターのモーション（上から順に判定）
function charaMotion(){
  if (squatT > 0) return 'squat';                                  // 跳ねた直後
  if (state === 'title') return 'idle';                            // タイトル・開始前
  if (Math.abs(ball.vy) < P.vStart * CHARA_VIEW.apexVy) return 'idle';   // 頂点付近
  return ball.vy > 0 ? 'rise' : 'fall';
}

function drawTrampoline(l){
  // たわみ：跳ねた後は布が揺れ、点滅して消える
  let sag = 0;
  if (l.used){ const ph = 1 - l.used / 0.4; sag = 4 * Math.sin(ph * Math.PI * 3) * (1 - ph); }
  if (l.used && l.used < 0.15 && Math.floor(l.used * 40) % 2) return;
  const len = Math.hypot(l.bx - l.ax, l.by - l.ay);
  const N = Math.max(2, Math.ceil(len / 3));
  const pts = [];
  for (let i = 0; i <= N; i++){
    const t = i / N, k = 4 * t * (1 - t) * sag;
    pts.push([l.ax + (l.bx - l.ax)*t - l.nx*k, sy(l.ay + (l.by - l.ay)*t - l.ny*k)]);
  }
  // 支柱（布の裏側へ伸びる）
  for (const [x, y] of [[l.ax, sy(l.ay)], [l.bx, sy(l.by)]]){
    bline(x, y, x - l.nx*4, y + l.ny*4, C.ink);
    px(Math.round(x - l.nx*4) - 1, Math.round(y + l.ny*4), C.slate);
    px(Math.round(x - l.nx*4) + 1, Math.round(y + l.ny*4), C.slate);
  }
  for (let i = 0; i < N; i++) bline(pts[i][0], pts[i][1] + 1, pts[i+1][0], pts[i+1][1] + 1, C.ink);
  for (let i = 0; i < N; i++) bline(pts[i][0], pts[i][1], pts[i+1][0], pts[i+1][1], l.color);
  px(Math.round(l.ax), Math.round(sy(l.ay)), C.white);
  px(Math.round(l.bx), Math.round(sy(l.by)), C.white);
}

// ---- 高解像度の文字（HUD・目盛りの数字） ----
function text(t, x, y, size, col, align = 'left'){
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillStyle = C.ink; ctx.fillText(t, x + 2, y + 2);
  ctx.fillStyle = col; ctx.fillText(t, x, y);
}
function render(){
  drawWorld();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, 0, 0, LW * SC, LH * SC);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const k = SC / DPR;
  for (const l of labels) text(l.text, l.right ? W - 6 : 6, l.y * k - 16, 12, l.col, l.right ? 'right' : 'left');
  if (state === 'title') return;
  const top = safeTop + 10;
  const now = Math.max(0, (ball.y - P.R - startY) / P.PPM);
  text(`${now.toFixed(1)}m`, 14, top, 30, C.white);
  text(`こんかい ${heightM().toFixed(1)}m  きろく ${save.best.toFixed(1)}m`, 14, top + 38, 13, C.yellow);
  text('ネット', W - 14, top + 2, 13, C.white, 'right');
  for (let i = 0; i < TUNING.netUses; i++){
    const x = W - 26 - i * 18, y = top + 24;
    ctx.fillStyle = C.ink; ctx.fillRect(x - 1, y - 1, 12, 12);
    ctx.fillStyle = i < net.uses ? C.orange : C.dark; ctx.fillRect(x, y, 10, 10);
  }
}
