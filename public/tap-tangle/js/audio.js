// Every sound is made on the fly with WebAudio: no audio files to download.

let ctx = null;
let master = null;
let musicGain = null;
let muted = localStorage.getItem('tt-muted') === '1';

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.32;
    musicGain.connect(master);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  localStorage.setItem('tt-muted', m ? '1' : '0');
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02);
}

function tone({ f = 440, f2 = null, type = 'sine', t = 0, d = 0.15, v = 0.3, dest = null, attack = 0.005 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + t;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(v, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(dest || master);
  o.start(t0);
  o.stop(t0 + d + 0.02);
}

function noise({ t = 0, d = 0.1, v = 0.2, hp = 2000, dest = null }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + t;
  const len = Math.ceil(ctx.sampleRate * d);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = hp;
  const g = ctx.createGain(); g.gain.value = v;
  s.connect(f).connect(g).connect(dest || master);
  s.start(t0);
}

export const sfx = {
  pop() { tone({ f: 520, f2: 1250, type: 'triangle', d: 0.12, v: 0.35 }); noise({ d: 0.04, v: 0.08, hp: 4000 }); },
  gold() { [784, 988, 1319, 1568].forEach((f, i) => tone({ f, type: 'triangle', t: i * 0.05, d: 0.25, v: 0.22 })); },
  fake() { tone({ f: 220, f2: 90, type: 'sawtooth', d: 0.35, v: 0.22 }); tone({ f: 233, f2: 95, type: 'square', d: 0.35, v: 0.08 }); },
  join() { tone({ f: 660, type: 'triangle', d: 0.1, v: 0.25 }); tone({ f: 990, type: 'triangle', t: 0.08, d: 0.16, v: 0.25 }); },
  tick() { tone({ f: 880, type: 'square', d: 0.08, v: 0.12 }); },
  go() { tone({ f: 523, type: 'square', d: 0.12, v: 0.15 }); tone({ f: 784, type: 'square', t: 0.1, d: 0.14, v: 0.15 }); tone({ f: 1047, type: 'square', t: 0.2, d: 0.35, v: 0.18 }); },
  phase() { [392, 523, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'sawtooth', t: i * 0.06, d: 0.2, v: 0.08 })); noise({ d: 0.3, v: 0.06, hp: 1500 }); },
  evil() { [330, 311, 294, 277].forEach((f, i) => tone({ f, type: 'sawtooth', t: i * 0.12, d: 0.22, v: 0.09 })); },
  end() { tone({ f: 880, f2: 220, type: 'sawtooth', d: 0.6, v: 0.15 }); noise({ d: 0.5, v: 0.12, hp: 600 }); },
  fanfare() {
    const n = [523, 659, 784, 1047, 784, 1047, 1319];
    const t = [0, 0.12, 0.24, 0.36, 0.56, 0.68, 0.84];
    n.forEach((f, i) => { tone({ f, type: 'triangle', t: t[i], d: 0.3, v: 0.2 }); tone({ f: f / 2, type: 'square', t: t[i], d: 0.2, v: 0.05 }); });
  },
};

// ----- a little party loop for the host screen
let loop = null;
export function startMusic(fast = false) {
  if (!ctx) return;
  stopMusic();
  const bpm = fast ? 156 : 128;
  const step = 60 / bpm / 2; // eighth notes
  const bass = [55, 55, 65.4, 55, 73.4, 55, 65.4, 49];
  const chords = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 294]];
  let i = 0;
  let next = ctx.currentTime + 0.05;
  const sched = () => {
    while (next < ctx.currentTime + 0.25) {
      const bar = Math.floor(i / 8) % 4;
      const s = i % 8;
      const t = next - ctx.currentTime;
      tone({ f: bass[s] * 2, type: 'triangle', t, d: step * 0.9, v: 0.32, dest: musicGain });
      if (s % 2 === 0) noise({ t, d: 0.05, v: s % 4 === 0 ? 0.05 : 0.025, hp: 6000, dest: musicGain });
      if (s === 0 || s === 4) tone({ f: 60, f2: 40, type: 'sine', t, d: 0.18, v: 0.5, dest: musicGain });
      if (s === 2 || s === 6) noise({ t, d: 0.12, v: 0.08, hp: 1200, dest: musicGain });
      const ch = chords[bar];
      if (s === 1 || s === 3 || s === 6) ch.forEach((f) => tone({ f: f * 2, type: 'square', t, d: step * 0.6, v: 0.025, dest: musicGain }));
      if (fast && s % 2 === 1) tone({ f: ch[(i >> 1) % 3] * 4, type: 'triangle', t, d: step * 0.5, v: 0.05, dest: musicGain });
      next += step;
      i++;
    }
  };
  sched();
  loop = setInterval(sched, 60);
}
export function stopMusic() { clearInterval(loop); loop = null; }
