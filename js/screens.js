// ==== 画面遷移（タイトル・結果）とメインループ ====

function gameOver(){
  state = 'over'; drag = null; pid = null;
  const m = heightM(), before = save.best;
  if (m > save.best){ save.best = m; persist(); }
  $('score').textContent = `${m.toFixed(1)}m`;
  $('best2').textContent = m > before ? 'じこベスト こうしん！' : `きろく ${save.best.toFixed(1)}m`;
  const news = SKINS.filter(s => s.req > before && s.req <= save.best).map(s => s.name);
  $('unlocks').textContent = news.length ? `あたらしいボール：${news.join('・')}` : '';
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
  if (Sound.enabled()) Sound.sfx.draw(1);
  renderSound();
});
function renderSkins(){
  $('skins').innerHTML = SKINS.map(s => {
    const ok = unlocked(s);
    return `<button class="sk${ok ? '' : ' lock'}${save.skin === s.id ? ' sel' : ''}" data-id="${s.id}">
      <img src="${SPR[s.id].toDataURL()}" alt="">${ok ? s.name : s.req + 'mで解放'}</button>`;
  }).join('');
  $('best1').textContent = `きろく ${save.best.toFixed(1)}m`;
}
$('skins').addEventListener('click', e => {
  const b = e.target.closest('.sk'); if (!b) return;
  const s = SKINS.find(x => x.id === b.dataset.id);
  if (!s || !unlocked(s)) return;
  save.skin = s.id; persist(); renderSkins();
});
function toTitle(){
  state = 'title'; initWorld(); renderSkins(); renderSound();
  $('over').classList.add('hidden'); $('title').classList.remove('hidden');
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
