// ==== 設定：配色・遊びの調整値・スキン ====
// 遊びの数値はすべて TUNING に集める。長さ・高さは画面サイズに対する比率で、絶対値にしないこと。

const $ = id => document.getElementById(id);

// ---- 16色パレット（Sweetie 16） ----
const C = {ink:'#1a1c2c',plum:'#5d275d',red:'#b13e53',orange:'#ef7d57',yellow:'#ffcd75',lime:'#a7f070',green:'#38b764',teal:'#257179',
           navy:'#29366f',blue:'#3b5dc9',sky:'#41a6f6',cyan:'#73eff7',white:'#f4f4f4',silver:'#94b0c2',slate:'#566c86',dark:'#333c57'};
const FONT = '"DotGothic16",monospace';

// ---- 遊びの調整値 ----
// LW = 画面の横幅、LH = 画面の高さ（どちらもゲーム内ドット）
const TUNING = {
  screenMeters: 16,        // 1画面の高さ = 何m か
  gravity:      2.4,       // 重力（LH × この値 / 秒²）
  ballRadius:   5.5,       // ボールの半径（ドット）

  // トランポリン：線の長さ → 跳躍の高さ
  jumpMax:      1.25,      // 最大の跳躍（LH × この値）
  jumpMin:      0.35,      // 最小の跳躍（LH × この値）
  lineShort:    0.15,      // この長さ以下で最大の跳躍（LW × この値）
  lineLong:     0.95,      // この長さ以上で最小の跳躍（LW × この値）
  lineIgnore:   3,         // これ未満の長さの線は無効（ドット）

  // 救済ネット
  netUses:      3,         // 受け止める回数
  netJump:      0.75,      // ネットで跳ねる高さ（LH × この値）
  startJump:    0.55,      // 開始時の打ち上げの高さ（LH × この値）
  netOffset:    0.06,      // カメラ下端からネットまでの高さ（LH × この値）
  netKeepVx:    0.6,       // ネットで跳ねたときに残る横速度の割合

  // カメラ
  cameraFollow: 0.5,       // ボールが画面のこの高さより上に来たら追う（下からの割合）
  cameraSmooth: 8,         // 追従のなめらかさ（大きいほど速く追う）

  // 障害物の出現
  firstBand:    0.95,      // 最初の出現帯の高さ（LH × この値）
  bandGap:      0.45,      // 出現帯の間隔（LH × この値）
  bandSpread:   0.4,       // 帯の中で縦に散らばる幅（LH × この値）
  calmM:        30,        // この高さまでは止まった風船のみ
  calmChance:   0.6,       // 静かな区間で1帯に風船が出る確率
  fullM:        300,       // この高さで難しさが最大になる
  spaceM:       250,       // ここから隕石・UFO に切り替わる
  secondChance: [0.3, 0.5],   // 2個目が出る確率 = [0] + [1] × 難しさ
  thirdFromD:   0.6,          // 難しさがこれを超えると3個目が出うる
  thirdChance:  0.4,          // 3個目が出る確率
  flyerChance:  [0.15, 0.45], // 鳥・UFO になる確率 = [0] + [1] × 難しさ
  flyerSpeed:   [0.15, 0.35], // 鳥・UFO の速さ = LW × ([0] + [1] × 難しさ) / 秒
  movingChance: [0.3, 0.5],   // 風船が揺れる・隕石が流れる確率 = [0] + [1] × 難しさ
  meteorVx:     0.06,      // 流れる隕石の横の速さ（LW × この値 / 秒）
  meteorVy:     0.03,      // 流れる隕石の落ちる速さ（LH × この値 / 秒）
  bobAmp:       0.04,      // 揺れる風船の振れ幅（LH × この値）

  // 障害物に当たったとき
  popKeepVy:    0.75,      // 風船・隕石：上昇速度が残る割合（25%減）
  popKeepVx:    0.85,      // 風船・隕石：横速度が残る割合（15%減）
  flyerPush:    1.0,       // 鳥・UFO：弾かれる横の速さ（LW × この値 / 秒）
  flyerKeepVy:  0.9,       // 鳥・UFO：上昇速度が残る割合
  flyerCool:    0.6,       // 鳥・UFO：再ヒット防止の時間（秒）
};

// ---- キャラクターの見た目（描き方だけの調整値。物理には影響しない） ----
const CHARA_VIEW = {
  squatTime:  0.1,         // トランポリン・ネットで跳ねた直後、しゃがみの絵を出す時間（秒）
  apexVy:     0.15,        // 縦の速さの大きさがこれ未満の間は「頂点付近」として通常の絵（開始時の打ち上げ速度 × この値）
  flipVx:     0.03,        // 横の速さがこれ未満なら向きを変えない（LW × この値 / 秒）
};

// ---- 見た目（スキン）：type を持たせ、後からキャラクターを追加できる形 ----
// unlock.type: start＝はじめから / height＝最高記録(m) / breaks＝風船・隕石を壊した累計 / plays＝遊んだ回数
// キャラクター（type:'chara'）は js/characters.js でこの後ろに足す
const SKINS = [
  {id:'red',    type:'ball', name:'あか',     main:C.red,    shade:C.plum,  unlock:{type:'start'}},
  {id:'blue',   type:'ball', name:'あお',     main:C.sky,    shade:C.blue,  unlock:{type:'height', target:15}},
  {id:'green',  type:'ball', name:'みどり',   main:C.green,  shade:C.teal,  unlock:{type:'height', target:40}},
  {id:'yellow', type:'ball', name:'きいろ',   main:C.yellow, shade:C.orange,unlock:{type:'height', target:80}},
  {id:'purple', type:'ball', name:'むらさき', main:C.plum,   shade:C.dark,  unlock:{type:'height', target:150}},
  {id:'silver', type:'ball', name:'しろがね', main:C.silver, shade:C.slate, unlock:{type:'height', target:300}},
];
