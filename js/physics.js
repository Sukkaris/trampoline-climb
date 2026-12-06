// ==== ゲーム状態と物理（座標はゲーム内ドット、上向きが正） ====
const T = TUNING;

let state = 'title';
let P = {}, ball, cam, net, line, drag, obs, parts, maxY, startY, nextSpawnY, time = 0, netFlash;
// 見た目だけの状態（物理には使わない）：しゃがみの残り時間・向き（1＝右、-1＝左）・今回壊した数
let squatT = 0, facing = 1, runBreaks = 0;

function setupPhysics(){
  const g = LH * T.gravity, v = h => Math.sqrt(2 * g * h);
  P = { g, v, hMax:LH*T.jumpMax, hMin:LH*T.jumpMin, vNet:v(LH*T.netJump), vStart:v(LH*T.startJump),
        Lshort:LW*T.lineShort, Llong:LW*T.lineLong, Lignore:T.lineIgnore, R:T.ballRadius, PPM:LH/T.screenMeters };
}
const strength = L => 1 - Math.min(1, Math.max(0, (L - P.Lshort) / (P.Llong - P.Lshort)));
const speedFor = L => P.v(P.hMin + (P.hMax - P.hMin) * strength(L));

const netY = () => cam + LH * T.netOffset;
const sy = wy => LH - (wy - cam);
const heightM = () => Math.max(0, (maxY - P.R - startY) / P.PPM);

function initWorld(){
  setupPhysics();
  cam = 0; net = {uses:T.netUses};
  startY = netY();
  ball = {x:LW/2, y:startY + P.R, vx:0, vy:0};
  line = null; drag = null; obs = []; parts = [];
  maxY = ball.y; netFlash = 0;
  squatT = 0; facing = 1; runBreaks = 0;
  nextSpawnY = LH * T.firstBand;
  while (nextSpawnY < LH * 2){ spawnBand(nextSpawnY); nextSpawnY += LH * T.bandGap; }
}
function newGame(){
  initWorld();
  ball.vy = P.vStart;
  squatT = CHARA_VIEW.squatTime;   // 開始時の打ち上げもしゃがみの絵から
  state = 'play';
  $('title').classList.add('hidden'); $('over').classList.add('hidden');
  try {
    Sound.start();               // iPhone はボタンを押した瞬間にしか音を起動できない
    Sound.music('sky');
    Sound.sfx.net();             // ネットからの打ち上げ
  } catch(e) {}                  // 音で失敗しても遊びは止めない
}

// ---- 障害物（高さで段階的に増える。星空の少し上から宇宙仕様） ----
const ramp = ([a, b], d) => a + b * d;
function spawnBand(y){
  const m = (y - startY) / P.PPM, d = Math.min(1, m / T.fullM);
  let n;
  if (m < T.calmM) n = Math.random() < T.calmChance ? 1 : 0;
  else n = 1 + (Math.random() < ramp(T.secondChance, d) ? 1 : 0) + (d > T.thirdFromD && Math.random() < T.thirdChance ? 1 : 0);
  const space = m >= T.spaceM;
  for (let i = 0; i < n; i++){
    const yy = y + Math.random() * LH * T.bandSpread, x = LW * (0.1 + Math.random() * 0.8);
    if (m >= T.calmM && Math.random() < ramp(T.flyerChance, d)){
      obs.push({type: space ? 'ufo' : 'bird', x, y:yy, r: space ? 6 : 5, dir:Math.random() < 0.5 ? -1 : 1, speed:LW*ramp(T.flyerSpeed, d), cool:0, flap:Math.random()*6});
    } else if (space){
      const moving = Math.random() < ramp(T.movingChance, d);
      obs.push({type:'meteor', x, y:yy, r:4.5, vx: moving ? (Math.random() < 0.5 ? -1 : 1) * LW * T.meteorVx : 0, vy: moving ? -LH * T.meteorVy : 0});
    } else {
      const ci = Math.floor(Math.random() * BALLOON_COLS.length);
      obs.push({type:'balloon', x, y:yy, baseY:yy, r:4.5, ci, bob: m >= T.calmM && Math.random() < ramp(T.movingChance, d), phase:Math.random()*6});
    }
  }
}
function burst(x, y, color, n){
  for (let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2, s = LH * (0.1 + Math.random() * 0.28);
    parts.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, life:0.45 + Math.random()*0.3, color});
  }
}

// ---- 物理 ----
function step(h){
  ball.vy -= P.g * h; ball.x += ball.vx * h; ball.y += ball.vy * h;
  const R = P.R;
  if (ball.x < R){ ball.x = R; ball.vx = Math.abs(ball.vx); }
  if (ball.x > LW - R){ ball.x = LW - R; ball.vx = -Math.abs(ball.vx); }

  if (net.uses > 0){
    const ny = netY();
    if (ball.vy < 0 && ball.y - R <= ny){
      ball.y = ny + R; ball.vy = P.vNet; ball.vx *= T.netKeepVx;
      net.uses--; netFlash = 0.35; burst(ball.x, ny, C.orange, 10);
      squatT = CHARA_VIEW.squatTime;
      if (net.uses === 0) Sound.sfx.netLast(); else Sound.sfx.net();   // 最後の1回だけ別の音
    }
  }

  if (line && !line.used){
    const {ax, ay, bx, by, nx, ny} = line;
    const dx = bx - ax, dy = by - ay, L2 = dx*dx + dy*dy;
    const t = Math.max(0, Math.min(1, ((ball.x - ax)*dx + (ball.y - ay)*dy) / L2));
    const cx = ax + dx*t, cy = ay + dy*t;
    const dist = Math.hypot(ball.x - cx, ball.y - cy);
    const side = (ball.x - ax)*nx + (ball.y - ay)*ny;
    if (dist < R && ball.vx*nx + ball.vy*ny < 0 && side > -R*0.3){
      ball.vx = nx * line.speed; ball.vy = ny * line.speed;
      ball.x = cx + nx*(R + 0.5); ball.y = cy + ny*(R + 0.5);
      burst(cx, cy, line.color, 12);
      line.used = 0.4; line.hitT = t;          // たわみ演出に入る
      squatT = CHARA_VIEW.squatTime;
      Sound.sfx.bounce(line.str);
    }
  }

  for (let i = obs.length - 1; i >= 0; i--){
    const b = obs[i];
    if (Math.hypot(ball.x - b.x, ball.y - b.y) > R + b.r) continue;
    if (b.type === 'balloon' || b.type === 'meteor'){   // 割れる／砕けて少し減速
      if (ball.vy > 0) ball.vy *= T.popKeepVy;
      ball.vx *= T.popKeepVx;
      runBreaks++;                                      // 壊した数（ゲームオーバー時に累計へ足す）
      if (b.type === 'balloon'){ burst(b.x, b.y, BALLOON_COLS[b.ci], 14); Sound.sfx.pop(); }
      else { burst(b.x, b.y, C.slate, 10); burst(b.x, b.y, C.orange, 6); Sound.sfx.crush(); }
      obs.splice(i, 1);
    } else if (b.cool <= 0){                              // 鳥・UFO：横へ弾く
      ball.vx = (Math.sign(ball.x - b.x) || b.dir) * LW * T.flyerPush;
      if (ball.vy > 0) ball.vy *= T.flyerKeepVy;
      b.cool = T.flyerCool; burst(ball.x, ball.y, b.type === 'ufo' ? C.cyan : C.white, 8);
      if (b.type === 'ufo') Sound.sfx.ufo(); else Sound.sfx.bird();
    }
  }
}

function update(dt){
  squatT = Math.max(0, squatT - dt);     // 先に減らす（この後の跳ねで付けたしゃがみが、まる0.1秒見えるように）
  const n = Math.ceil(dt / (1/240));
  for (let i = 0; i < n; i++) step(dt / n);
  if (line && line.used){ line.used -= dt; if (line.used <= 0) line = null; }

  for (const b of obs){
    if (b.type === 'balloon' && b.bob) b.y = b.baseY + Math.sin(time*1.5 + b.phase) * LH * T.bobAmp;
    if (b.type === 'meteor' && b.vx){
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -10) b.x = LW + 10;
      if (b.x > LW + 10) b.x = -10;
    }
    if (b.type === 'bird' || b.type === 'ufo'){
      b.x += b.dir * b.speed * dt; b.flap += dt * 8; b.cool -= dt;
      if (b.x < -10) b.x = LW + 10;
      if (b.x > LW + 10) b.x = -10;
    }
  }
  obs = obs.filter(b => b.y > cam - LH*0.2);
  for (const p of parts){ p.x += p.vx*dt; p.y += p.vy*dt; p.vy -= LH*0.8*dt; p.life -= dt; }
  parts = parts.filter(p => p.life > 0);
  netFlash = Math.max(0, netFlash - dt);
  if (Math.abs(ball.vx) >= LW * CHARA_VIEW.flipVx) facing = Math.sign(ball.vx);   // ほぼ真上のときは向きを保つ

  const target = ball.y - LH * T.cameraFollow;
  if (target > cam) cam += (target - cam) * Math.min(1, dt * T.cameraSmooth);
  while (nextSpawnY < cam + LH * 2){ spawnBand(nextSpawnY); nextSpawnY += LH * T.bandGap; }

  maxY = Math.max(maxY, ball.y);
  if (heightM() >= T.spaceM) Sound.music('space');   // 宇宙に入ったら曲を切り替える
  if (ball.y + P.R < cam) gameOver();
}
