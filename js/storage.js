// ==== 保存（最高記録と選択中のスキン） ====
const KEY = 'trampoline_climb_v0';
let save = {best:0, skin:'red'};
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) save = Object.assign(save, s); } catch(e) {}
function persist(){ try { localStorage.setItem(KEY, JSON.stringify(save)); } catch(e) {} }
const unlocked = sk => save.best >= sk.req;
const currentSkin = () => SKINS.find(s => s.id === save.skin) || SKINS[0];
