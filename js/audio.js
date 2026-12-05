// ==== 音：Web Audio API でコードから鳴らすレトロな電子音（音声ファイルは使わない） ====
// iPhone は画面を触るまで音を出せないため、画面のどこかを最初に触った時点（下の wake）で Sound.start() を呼んで起動する。

const Sound = (() => {
  let ac = null, master, sfxBus, musicBus, noiseBuf;
  const VOL = {master:0.8, sfx:0.35, music:0.13};
  const enabled = () => save.sound !== false;

  // ---- 起動（ボタンを押したときに呼ぶ） ----
  function start(){
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac){
      try { ac = new AC(); } catch(e) { return; }
      master = ac.createGain(); master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = VOL.sfx; sfxBus.connect(master);
      musicBus = ac.createGain(); musicBus.gain.value = VOL.music; musicBus.connect(master);
      noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.5), ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // iOS：無音を一度鳴らして、音を出せる状態にする
      const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0);
      setInterval(schedule, 25);
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    master.gain.value = enabled() ? VOL.master : 0;
    // 音の起動前に頼まれていた曲（タイトル曲など）があれば、ここで流し始める
    if (current && !songGain){ const c = current; current = null; music(c); }
  }
  // アプリを裏に回したら止め、戻ったら再開する
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend().catch(() => {});
    else ac.resume().catch(() => {});
  });
  // 画面のどこかを最初に触った時点で音を起動する（タイトル曲を流すため。「はじめる」だけに頼らない）。
  // 電話の着信などで止まったときも、次に画面を触ったときに再開する
  // （古い iPhone は touchend / click しか「タップ」と認めないので、それも見る）
  // 「おと：オフ」の間は起動しない
  const wake = () => {
    if (enabled()) start();
    else if (ac && ac.state !== 'running') ac.resume().catch(() => {});
  };
  for (const ev of ['pointerdown', 'touchend', 'click']) window.addEventListener(ev, wake, true);

  function setEnabled(v){
    save.sound = v; persist();
    if (ac) master.gain.value = v ? VOL.master : 0;
    if (!v) music(null);
  }

  // ---- 音を作る部品 ----
  const ok = () => ac && enabled();
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const NOTE = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
  const midi = name => { const m = /^([A-G])(#?)(\d)$/.exec(name); return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] ? 1 : 0); };

  // 音程が f0 → f1 へ動く短い音
  function tone(type, f0, f1, dur, vol = 1, delay = 0, bus = sfxBus){
    if (!ok()) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.02);
  }
  // ザッという雑音（割れる・砕ける）
  function noise(dur, vol, freq, delay = 0){
    if (!ok()) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.25, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t); s.stop(t + dur + 0.02);
  }
  // 音符を順に鳴らす（ジングル用）
  function notes(type, list, len, vol, delay = 0){
    list.forEach((n, i) => {
      const last = i === list.length - 1, f = hz(midi(n));
      tone(type, f, f, last ? len * 3 : len * 0.9, vol, delay + i * len);
    });
  }

  // ---- 効果音 ----
  const sfx = {
    // 線を引いた：強い線ほど高い音
    draw:   t => tone('square', 500 + 500*t, 700 + 700*t, 0.05, 0.2),
    // トランポリンで跳ねた：強さで音程が上がる
    bounce: t => { tone('square', 160 + 160*t, 420 + 900*t, 0.2, 0.45); tone('triangle', 80 + 80*t, 210 + 450*t, 0.22, 0.6); },
    net:    () => { tone('triangle', 110, 300, 0.25, 0.8); tone('square', 220, 440, 0.08, 0.15); },
    // ネットの最後の1回：いつもの音に、ちぎれる雑音と下がっていく音を重ねる（最後の命綱が切れた）
    netLast: () => { sfx.net(); noise(0.09, 0.8, 5000, 0.04); tone('square', 620, 70, 0.55, 0.28, 0.08); tone('triangle', 300, 60, 0.6, 0.5, 0.1); },
    pop:    () => { noise(0.12, 0.7, 6000); tone('square', 1000, 400, 0.05, 0.25); },
    crush:  () => { noise(0.4, 0.9, 1800); tone('square', 140, 45, 0.3, 0.4); },
    bird:   () => { tone('square', 1300, 2100, 0.05, 0.2); tone('square', 2100, 1400, 0.07, 0.2, 0.06); },
    ufo:    () => { tone('square', 500, 1300, 0.1, 0.2); tone('square', 1300, 500, 0.12, 0.2, 0.1); },
    over:   () => notes('square', ['G4', 'E4', 'C4', 'G3'], 0.11, 0.3),
    best:   (delay = 0) => notes('square', ['C5', 'E5', 'G5', 'C6'], 0.09, 0.3, delay),
    skin:   (delay = 0) => notes('triangle', ['E6', 'G6', 'B6', 'E7'], 0.06, 0.4, delay),
  };

  // ---- BGM：短いループ。8分音符1つ = 1こま、'-' は伸ばす、'.' は休み ----
  // 地上〜夜空は明るい曲、宇宙（TUNING.spaceM から）は静かで不思議な曲
  const SONGS = {
    // タイトル：空へ昇る前の、明るくのんびりした曲（地上の曲よりゆったり、別の調）
    title: {
      bpm: 104,
      lead: {type:'square', vol:0.28, notes:
        'F5 -  A5 -  C6 -  A5 -  D5 -  F5 -  A5 -  G5 F5 A#4 -  D5 -  F5 -  D5 -  E5 -  G5 -  C6 -  -  -  ' +
        'A5 -  C6 -  A5 -  F5 -  D5 -  F5 -  A5 -  -  F5 A#4 -  D5 -  E5 -  G5 -  F5 -  -  -  -  -  .  .  '},
      bass: {type:'triangle', vol:0.85, notes:
        'F3 -  -  -  C3 -  -  -  D3 -  -  -  A2 -  -  -  A#2 -  -  -  F2 -  -  -  C3 -  -  -  G2 -  -  -  ' +
        'F3 -  -  -  C3 -  -  -  D3 -  -  -  A2 -  -  -  A#2 -  -  -  C3 -  -  -  F2 -  -  -  .  .  .  .  '},
    },
    sky: {
      bpm: 140,
      lead: {type:'square', vol:0.35, notes:
        'C5 E5 G5 E5 C6 -  G5 -  A5 -  F5 A5 C6 -  A5 -  B5 -  G5 B5 D6 -  B5 G5 C6 -  G5 E5 C5 -  .  .  ' +
        'A5 -  E5 A5 C6 -  B5 A5 A5 -  C6 A5 F5 -  A5 -  B5 -  D6 -  G5 -  B5 -  C6 -  -  -  .  .  .  .  '},
      bass: {type:'triangle', vol:0.9, notes:
        'C3 .  C3 .  G2 .  G2 .  F2 .  F2 .  C3 .  C3 .  G2 .  G2 .  D3 .  D3 .  C3 .  G2 .  C3 .  .  .  ' +
        'A2 .  A2 .  E3 .  E3 .  F2 .  F2 .  C3 .  C3 .  G2 .  G2 .  B2 .  D3 .  C3 .  G2 .  C3 .  .  .  '},
    },
    space: {
      bpm: 96, echo: true,
      lead: {type:'triangle', vol:0.7, notes:
        'A4 -  -  C5 E5 -  -  -  F5 -  E5 -  C5 -  -  -  D5 -  -  E5 G5 -  -  -  E5 -  -  -  B4 -  -  -  ' +
        'A4 -  C5 -  E5 -  A5 -  G5 -  F5 -  E5 -  C5 -  D5 -  F5 -  E5 -  D5 -  E5 -  -  -  .  .  .  .  '},
      bass: {type:'sine', vol:0.9, notes:
        'A2 -  -  -  -  -  -  -  F2 -  -  -  -  -  -  -  G2 -  -  -  -  -  -  -  E2 -  -  -  -  -  -  -  ' +
        'A2 -  -  -  -  -  -  -  F2 -  -  -  -  -  -  -  D2 -  -  -  -  -  -  -  E2 -  -  -  -  -  -  -  '},
    },
  };
  for (const s of Object.values(SONGS)) for (const tr of [s.lead, s.bass]) tr.seq = tr.notes.trim().split(/\s+/);

  // 曲ごとに音量のつまみ（songGain）を分ける。切り替え時は古い曲のつまみを絞って外すので、
  // 先に予約済みの音符（宇宙の曲の残響など）が新しい曲に混ざらない
  let song = null, songGain = null, current = null, stepI = 0, nextT = 0;

  // 曲を切り替える（null で止める）。古い曲を絞ってから新しい曲を鳴らし始める
  function music(name){
    if (!enabled()) name = null;
    if (name === current) return;
    current = name;
    if (!ac) return;
    const t = ac.currentTime;
    if (songGain){
      const old = songGain;
      old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + 0.4);
      setTimeout(() => old.disconnect(), 2000);
    }
    song = name ? SONGS[name] : null; songGain = null;
    if (!song) return;
    songGain = ac.createGain();
    songGain.gain.setValueAtTime(0, t); songGain.gain.setValueAtTime(0, t + 0.4); songGain.gain.linearRampToValueAtTime(1, t + 1.0);
    songGain.connect(musicBus);
    stepI = 0; nextT = t + 0.45;
  }

  function playNote(tr, i, t, stepDur, vol){
    const n = tr.seq[i];
    if (n === '-' || n === '.') return;
    let len = 1;
    while (tr.seq[(i + len) % tr.seq.length] === '-' && len < tr.seq.length) len++;
    const dur = len * stepDur, f = hz(midi(n));
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = tr.type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(vol * 0.45, t + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(songGain);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // 少し先までの音符を予約しておく（25ミリ秒ごと）
  function schedule(){
    if (!song || !songGain || !ac || ac.state !== 'running') return;
    const stepDur = 60 / song.bpm / 2, len = song.lead.seq.length;
    if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.05;   // 止まっていた後は今から
    while (nextT < ac.currentTime + 0.12){
      playNote(song.lead, stepI, nextT, stepDur, song.lead.vol);
      playNote(song.bass, stepI, nextT, stepDur, song.bass.vol);
      if (song.echo) playNote(song.lead, stepI, nextT + stepDur * 3, stepDur, song.lead.vol * 0.3);
      nextT += stepDur; stepI = (stepI + 1) % len;
    }
  }

  return {start, setEnabled, enabled, music, sfx};
})();
