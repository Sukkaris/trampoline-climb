// ==== 保存（最高記録・選択中のスキン・音のオン／オフ・遊んだ回数・壊した数） ====
const KEY = 'trampoline_climb_v0';
let save = {best:0, skin:'red', sound:true, plays:0, breaks:0};
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) save = Object.assign(save, s); } catch(e) {}
// 古い版の保存データには plays・breaks が無いので 0 で補う（最高記録・スキンはそのまま残る）
for (const k of ['best', 'plays', 'breaks']) save[k] = Number(save[k]) || 0;
function persist(){ try { localStorage.setItem(KEY, JSON.stringify(save)); } catch(e) {} }

// 解放条件の進み具合：いまの値（cur）と目標（target）
function progress(sk){
  const u = sk.unlock;
  if (u.type === 'height') return {cur:save.best,   target:u.target};
  if (u.type === 'breaks') return {cur:save.breaks, target:u.target};
  if (u.type === 'plays')  return {cur:save.plays,  target:u.target};
  return {cur:0, target:0};                        // start：はじめから
}
const unlocked = sk => { const p = progress(sk); return p.cur >= p.target; };
// 「条件　いま/目標」の表記。[条件, いま/目標] を返す（はじめからのものは null）
function unlockText(sk){
  const u = sk.unlock, p = progress(sk);
  if (u.type === 'height') return [`${u.target}mまで昇る`, `${Math.floor(p.cur)}/${u.target}m`];
  if (u.type === 'breaks') return ['ふうせん・いんせきを壊す', `${p.cur}/${u.target}`];
  if (u.type === 'plays')  return ['ゲームを遊ぶ', `${p.cur}/${u.target}`];
  return null;
}
const currentSkin = () => SKINS.find(s => s.id === save.skin && unlocked(s)) || SKINS[0];
