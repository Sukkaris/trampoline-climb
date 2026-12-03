// ==== 入力：なぞって離した瞬間に、始点と終点を結ぶ線がトランポリンになる ====
let pid = null;
const gx = e => e.clientX * DPR / SC, gy = e => e.clientY * DPR / SC;
cv.addEventListener('pointerdown', e => {
  if (state !== 'play' || pid !== null) return;
  pid = e.pointerId; cv.setPointerCapture(pid);
  drag = {sx:gx(e), sy:gy(e), ex:gx(e), ey:gy(e)}; e.preventDefault();
});
cv.addEventListener('pointermove', e => { if (e.pointerId === pid && drag){ drag.ex = gx(e); drag.ey = gy(e); } });
function release(e){
  if (e.pointerId !== pid) return;
  pid = null;
  if (!drag || state !== 'play'){ drag = null; return; }
  const L = Math.hypot(drag.ex - drag.sx, drag.ey - drag.sy);
  if (L >= P.Lignore){
    const ax = drag.sx, ay = LH - drag.sy + cam, bx = drag.ex, by = LH - drag.ey + cam;
    let nx = -(by - ay), ny = bx - ax; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
    if (Math.abs(ny) < 0.05){ if ((ball.x - ax)*nx + (ball.y - ay)*ny < 0){ nx = -nx; ny = -ny; } }
    else if (ny < 0){ nx = -nx; ny = -ny; }
    const t = strength(L);
    line = {ax, ay, bx, by, nx, ny, speed:speedFor(L), color:strColor(t), str:t, used:0};
    Sound.sfx.draw(t);
  }
  drag = null;
}
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
