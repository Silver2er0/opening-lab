import { settings } from './user';

export type SoundKind = 'move' | 'capture' | 'castle' | 'check' | 'capture+check' | 'illegal';

// Move sounds, made with Web Audio (no sound files): a wooden "clack" for a move, a sharper one for a capture,
// two for castling, a soft bell for check and a low thud for an illegal move.
let ctx: AudioContext, noise: AudioBuffer, master: GainNode;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    const n = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate),
      d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noise = n;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
// browsers only allow sound after the first tap or key press
if (typeof window !== 'undefined' && window.addEventListener)
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => {
    window.addEventListener(
      ev,
      function unlock() {
        if (settings().sound) audio();
        window.removeEventListener(ev, unlock, true);
      },
      true,
    );
  });
function env(g: GainNode, t: number, peak: number, dur: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function click(t: number, peak: number, freq: number, q: number, dur: number) {
  const s = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain();
  s.buffer = noise;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  env(g, t, peak, dur);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t);
  s.stop(t + dur + 0.02);
}
function body(t: number, peak: number, f0: number, f1: number, dur: number, type?: OscillatorType) {
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, peak, dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function clack(t: number, hard: boolean) {
  click(t, hard ? 1.0 : 0.8, hard ? 2300 : 1700, 1.1, hard ? 0.06 : 0.045);
  click(t + 0.003, hard ? 0.45 : 0.3, 3600, 2, 0.022);
  body(t, hard ? 0.55 : 0.45, hard ? 230 : 190, hard ? 95 : 90, hard ? 0.11 : 0.09);
  if (hard) click(t + 0.014, 0.5, 1300, 1.4, 0.05);
}
export function playSound(kind: SoundKind) {
  try {
    if (!audio()) return;
    const t = ctx.currentTime + 0.005;
    if (kind === 'illegal') {
      body(t, 0.22, 150, 105, 0.14, 'triangle');
      return;
    }
    if (kind === 'castle') {
      clack(t, false);
      clack(t + 0.1, false);
    } else clack(t, kind === 'capture' || kind === 'capture+check');
    if (kind === 'check' || kind === 'capture+check') {
      body(t + 0.06, 0.16, 880, 870, 0.3);
      body(t + 0.06, 0.07, 1320, 1310, 0.25);
    }
  } catch {
    /* no audio */
  }
}
