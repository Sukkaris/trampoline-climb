// ==== 保存（最高記録・選択中のスキン・音のオン／オフ） ====
const KEY = 'trampoline_climb_v0';
let save = {best:0, skin:'red', sound:true};
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) save = Object.assign(save, s); } catch(e) {}
function persist(){ try { localStorage.setItem(KEY, JSON.stringify(save)); } catch(e) {} }
const unlocked = sk => save.best >= sk.req;
const currentSkin = () => SKINS.find(s => s.id === save.skin) || SKINS[0];
