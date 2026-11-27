// audio.js — generative WebAudio sound effects for Turkey Run.
// One job: tiny synth bleeps. No audio files, no network. Lazily creates the
// AudioContext on first user gesture (browser autoplay policy).
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // freq glide from f0 to f1 over `dur` seconds, `type` waveform.
  function blip(f0, f1, dur, type, vol, delay = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(30, f0), t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, delay = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = vol;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    jump()   { blip(280, 620, 0.16, 'sine', 0.5); },
    slide()  { noiseBurst(0.14, 0.25); blip(300, 140, 0.12, 'triangle', 0.2); },
    feather(){ blip(880, 1320, 0.12, 'sine', 0.4); blip(1320, 1760, 0.12, 'sine', 0.3, 0.07); },
    nearMiss(){ blip(500, 900, 0.1, 'square', 0.22); blip(900, 1400, 0.12, 'square', 0.2, 0.08); },
    hit()    { noiseBurst(0.25, 0.5); blip(220, 60, 0.3, 'sawtooth', 0.45); },
    dash()   { // gobble: three quick low clucks, rising
      blip(180, 120, 0.09, 'square', 0.4, 0);
      blip(200, 130, 0.09, 'square', 0.4, 0.11);
      blip(260, 160, 0.14, 'square', 0.45, 0.22);
      blip(500, 1100, 0.25, 'sine', 0.25, 0.3);
    },
    smash()  { noiseBurst(0.12, 0.35); blip(400, 90, 0.12, 'triangle', 0.3); },
    caught() { blip(320, 70, 0.7, 'sawtooth', 0.45); blip(160, 50, 0.8, 'triangle', 0.35, 0.15); },
    escaped(){ [523, 659, 784, 1047].forEach((f, i) => blip(f, f, 0.18, 'sine', 0.35, i * 0.13)); },
    click()  { blip(700, 900, 0.06, 'sine', 0.25); },
  };
}
