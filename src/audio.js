// Tiny synthesized sound kit (WebAudio, no files): impacts, clicks, whoosh, success chime.
let ctx = null;
let master = null;
let lastThud = 0;

function ac(create = false) {
  if (!ctx) {
    if (!create) return null;   // only start audio after the player clicks Play
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function noiseBuffer(c, seconds) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * seconds), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  return b;
}

export const sfx = {
  unlock() { ac(true); },
  /** impact: strength ~ impact speed (m/s), pitch shifts with object size */
  thud(strength, size = 0.4) {
    const c = ac(); if (!c) return;
    const now = c.currentTime;
    if (now - lastThud < 0.03) return;
    lastThud = now;
    const vol = Math.min(0.9, (strength - 1) / 8);
    if (vol <= 0.02) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.18);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 300 + 1400 / Math.max(0.15, size);
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master);
    src.start(now);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(90 + 120 / Math.max(0.2, size), now);
    o.frequency.exponentialRampToValueAtTime(40, now + 0.15);
    const og = c.createGain();
    og.gain.setValueAtTime(vol * 0.6, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    o.connect(og).connect(master);
    o.start(now); o.stop(now + 0.17);
  },
  click() {
    const c = ac(); if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(880, now);
    o.frequency.exponentialRampToValueAtTime(440, now + 0.05);
    const g = c.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    o.connect(g).connect(master);
    o.start(now); o.stop(now + 0.08);
  },
  whoosh() {
    const c = ac(); if (!c) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.35);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(400, now);
    f.frequency.exponentialRampToValueAtTime(1800, now + 0.3);
    const g = c.createGain();
    g.gain.value = 0.25;
    src.connect(f).connect(g).connect(master);
    src.start(now);
  },
  chime() {
    const c = ac(); if (!c) return;
    const now = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = fr;
      const g = c.createGain();
      const t = now + i * 0.09;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 0.65);
    });
  },
  buzz() {
    const c = ac(); if (!c) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 140;
    const g = c.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    o.connect(g).connect(master);
    o.start(now); o.stop(now + 0.32);
  },
};
