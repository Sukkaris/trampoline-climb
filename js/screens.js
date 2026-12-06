// ==== 画面遷移（タイトル・結果）とメインループ ====

function gameOver(){
  state = 'over'; drag = null; pid = null;
  const m = heightM(), before = save.best;
  // 記録を更新してから解放を判定する（最高記録・遊んだ回数・壊した数のすべてが更新済み）
  const was = new Set(SKINS.filter(unlocked).map(s => s.id));
  if (m > save.best) save.best = m;
  save.plays += 1;
  save.breaks += runBreaks;
  persist();
  $('score').textContent = `${m.toFixed(1)}m`;
  $('best2').textContent = m > before ? 'じこベスト こうしん！' : `きろく ${save.best.toFixed(1)}m`;
  // 新たに解放されたもの（ボールとキャラクターが同時なら、まとめて出す）
  const news = SKINS.filter(s => unlocked(s) && !was.has(s.id));
  const names = type => news.filter(s => s.type === type).map(s => s.name).join('・');
  $('unlocks').innerHTML = [['ball', 'あたらしいボール'], ['chara', 'あたらしいキャラクター']]
    .filter(([t]) => names(t)).map(([t, label]) => `<div>${label}：${names(t)}</div>`).join('');
  $('over').classList.remove('hidden');
  Sound.music(null);
  Sound.sfx.over();
  if (m > before) Sound.sfx.best(0.55);          // 自己ベスト更新
  if (news.length) Sound.sfx.skin(1.1);          // スキン解放
}
// 音のオン／オフ（タイトル画面）
function renderSound(){ $('soundBtn').textContent = `おと：${Sound.enabled() ? 'オン' : 'オフ'}`; }
$('soundBtn').addEventListener('click', () => {
  Sound.start();
  Sound.setEnabled(!Sound.enabled());
  if (Sound.enabled()){ Sound.sfx.draw(1); Sound.music('title'); }   // オンに戻したらタイトル曲も再開
  renderSound();
});

// ---- あそびかた：ゲーム内と同じスプライトを、ぼかさず整数倍に拡大して見せる ----
const HOW_SPR = {balloon:balloonSpr[0], bird:birdSpr[0], meteor:meteorSpr, ufo:ufoSpr[0]};
const HOW_ZOOM = 3;
document.querySelectorAll('#howto img[data-spr]').forEach(img => {
  const s = HOW_SPR[img.dataset.spr];
  img.src = s.toDataURL();
  img.width = s.width * HOW_ZOOM; img.height = s.height * HOW_ZOOM;
});
$('strSw').innerHTML = STR_COLS.map(c => `<i style="background:${c}"></i>`).join('');
$('howBtn').addEventListener('click', () => {
  $('title').classList.add('hidden'); $('howto').classList.remove('hidden');
  $('howBody').scrollTop = 0;
});
$('howBackBtn').addEventListener('click', () => {
  $('howto').classList.add('hidden'); $('title').classList.remove('hidden');
});
// ---- えらぶ：ボールとキャラクターを2段に並べる。絵は idle の右向きを整数倍でぼかさず拡大 ----
const PICK_ZOOM = 3;
const SKIN_URL = {};                                    // 絵の画像は一度だけ作って使い回す
SKINS.forEach(s => SKIN_URL[s.id] = SPR[s.id].toDataURL());
function skinButton(s){
  const ok = unlocked(s), spr = SPR[s.id], t = unlockText(s);
  const label = ok || !t ? s.name : `<span>${t[0]}</span>　<span>${t[1]}</span>`;
  return `<button class="sk${ok ? '' : ' lock'}${currentSkin().id === s.id ? ' sel' : ''}" data-id="${s.id}">
    <img src="${SKIN_URL[s.id]}" width="${spr.width * PICK_ZOOM}" height="${spr.height * PICK_ZOOM}" alt=""><span class="nm">${label}</span></button>`;
}
function renderPick(){
  $('skinsBall').innerHTML  = SKINS.filter(s => s.type === 'ball').map(skinButton).join('');
  $('skinsChara').innerHTML = SKINS.filter(s => s.type === 'chara').map(skinButton).join('');
}
function renderTitle(){
  const s = currentSkin(), img = $('pickImg');
  img.src = SKIN_URL[s.id]; img.width = SPR[s.id].width * 2; img.height = SPR[s.id].height * 2;
  $('best1').textContent = `きろく ${save.best.toFixed(1)}m`;
}
$('pickBody').addEventListener('click', e => {
  const b = e.target.closest('.sk'); if (!b) return;
  const s = SKINS.find(x => x.id === b.dataset.id);
  if (!s || !unlocked(s)) return;
  save.skin = s.id; persist(); renderPick(); renderTitle();
});
$('pickBtn').addEventListener('click', () => {
  renderPick();
  $('title').classList.add('hidden'); $('pick').classList.remove('hidden');
  $('pickBody').scrollTop = 0;
});
$('pickBackBtn').addEventListener('click', () => {
  $('pick').classList.add('hidden'); $('title').classList.remove('hidden');
});
function toTitle(){
  state = 'title'; initWorld(); renderTitle(); renderSound();
  $('over').classList.add('hidden'); $('howto').classList.add('hidden'); $('pick').classList.add('hidden'); $('title').classList.remove('hidden');
  Sound.music('title');   // 音がまだ起動していなければ、最初のタップで流れ始める
}
$('startBtn').addEventListener('click', newGame);
$('retryBtn').addEventListener('click', newGame);
$('titleBtn').addEventListener('click', toTitle);
$('ver').textContent = VERSION;
document.addEventListener('gesturestart', e => e.preventDefault());
window.addEventListener('resize', resize);

// ---- ループ ----
resize();
toTitle();
let last = performance.now();
function loop(now){
  const dt = Math.min(1/30, (now - last) / 1000); last = now;
  time += dt;
  if (state === 'play') update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---- オフライン対応：Service Worker を登録 ----
// 版番号を URL に付けるので、版を上げると必ず新しい Service Worker に入れ替わる
if ('serviceWorker' in navigator && location.protocol !== 'file:'){
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`sw.js?v=${VERSION}`, {updateViaCache:'none'}).catch(() => {});
  });
}
