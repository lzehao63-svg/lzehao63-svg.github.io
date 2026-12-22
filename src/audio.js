// Small procedural stadium mix. No network requests or audio context until opt-in.
let engine = null;
let mode = 'home',
  playing = false;
const gainForScene = () => (mode === 'film' ? (playing ? 0.108 : 0.023) : mode === 'folio' ? 0.029 : 0.055);

function fade(param, target, t, speed) {
  param.cancelScheduledValues(t);
  param.setTargetAtTime(target, t, speed);
}

function createMix(ctx) {
  const amp = (out, value) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(out);
    return g;
  };
  const filter = (out, type, hz, q) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    f.connect(out);
    return f;
  };
  const pan = (out, x) => {
    if (!ctx.createStereoPanner) return out;
    const p = ctx.createStereoPanner();
    p.pan.value = x;
    p.connect(out);
    return p;
  };
  // Slow, offset modulations keep the stands alive even in the still views.
  function modulate(param, freq, amount) {
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(amp(param, amount));
    osc.start();
  }
  const master = amp(ctx.destination, 0);
  const bed = amp(master, 0);
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 5.3), ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;

  function texture(out, rate) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(out);
    return source;
  }

  // Distant voices, low stands rumble and a light layer of rainy air.
  for (const [hz, q, level, x, rate, wave] of [
    [143, 0.85, 0.83, 0, 0.74, 0.085],
    [354, 2.3, 1.32, -0.64, 0.83, 0.19],
    [465, 2.7, 1.2, 0.67, 0.872, 0.144],
    [776, 2.4, 0.57, -0.16, 0.919, 0.071],
    [1890, 1.4, 0.115, 0.32, 0.996, 0.248],
    [3210, 1.2, 0.054, -0.67, 1.052, 0.053],
  ]) {
    const voice = amp(pan(bed, x), level);
    const band = filter(voice, 'bandpass', hz, q);
    modulate(voice.gain, wave, 0.23 * level);
    modulate(band.frequency, wave * 0.67, hz * 0.092);
    texture(band, rate).start(0, Math.random() * 4);
  }

  // Use disposable gain buses to cancel long crowd tails on pause or navigation.
  let fx = amp(master, 1);
  function clear() {
    const previous = fx;
    fade(previous.gain, 0, ctx.currentTime, 0.024);
    fx = amp(master, 1);
    setTimeout(() => previous.disconnect(), 160);
  }
  const adjust = () => fade(bed.gain, gainForScene(), ctx.currentTime, 0.22);
  function reveal() {
    adjust();
    fade(master.gain, 0.72, ctx.currentTime, 0.042);
  }

  function envelope(out, t, attack, release, level) {
    const g = amp(out, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.00001, t + attack + release);
    return g;
  }
  function air(t, attack, release, level, start, end, q, x = 0) {
    const out = envelope(pan(fx, x), t, attack, release, level);
    const band = filter(out, 'bandpass', start, q);
    band.frequency.setValueAtTime(start, t);
    band.frequency.exponentialRampToValueAtTime(end, t + attack + release * 0.43);
    const src = texture(band, 0.93 + Math.random() * 0.12);
    src.start(t, Math.random() * 3);
    src.stop(t + attack + release + 0.01);
  }
  // Low, rapidly detuned membrane transient under the leather snap.
  function thump(t, level, len) {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(153, t);
    osc.frequency.exponentialRampToValueAtTime(51, t + len * 0.37);
    osc.connect(envelope(fx, t, 0.003, len, level));
    osc.start(t);
    osc.stop(t + len + 0.01);
  }
  let last = -1;
  function trigger(name) {
    const t = ctx.currentTime + 0.006;
    if (name === 'page') {
      if (t - last < 0.11) return;
      last = t;
      air(t, 0.036, 0.18, 0.135, 500, 1420, 0.84, -0.1);
      air(t + 0.028, 0.013, 0.12, 0.058, 2500, 480, 1.24, 0.24);
    } else if (name === 'enter') {
      air(t, 0.17, 0.66, 0.23, 340, 1200, 1.1, -0.35);
      air(t + 0.11, 0.085, 0.94, 0.21, 1700, 212, 0.86, 0.43);
      thump(t + 0.18, 0.125, 0.57);
    } else if (name === 'kick') {
      thump(t, 0.38, 0.38);
      air(t, 0.002, 0.105, 0.59, 3300, 640, 0.8);
      air(t + 0.006, 0.004, 0.32, 0.71, 760, 160, 1.15, -0.03);
      air(t + 0.089, 0.012, 0.57, 0.22, 485, 220, 1.5, 0.64);
      air(t + 0.27, 0.21, 1.6, 0.23, 280, 1150, 0.86, -0.48);
    } else if (name === 'net') {
      thump(t, 0.114, 0.29);
      // Staggered, progressively softer strand flicks followed by the crowd.
      for (let i = 0; i < 8; i++) {
        air(
          t + i * 0.019 + i * i * 0.003,
          0.002,
          0.107,
          0.267 / (1 + i * 0.24),
          3900 - i * 204,
          925,
          0.82,
          0.5 - i * 0.14,
        );
      }
      air(t + 0.04, 0.024, 0.35, 0.42, 1300, 445, 1.2);
      air(t + 0.072, 0.32, 3.7, 0.53, 380, 730, 2, -0.74);
      air(t + 0.099, 0.38, 3.9, 0.47, 540, 964, 2.4, 0.7);
      air(t + 0.116, 0.39, 3.2, 0.144, 1310, 1940, 1, 0.045);
    }
  }
  return { ctx, master, clear, adjust, reveal, trigger };
}

function hide(mix) {
  mix.master.gain.cancelScheduledValues(mix.ctx.currentTime);
  mix.master.gain.setValueAtTime(0, mix.ctx.currentTime);
  mix.clear();
  mix.ctx.suspend().catch(() => {});
}

function activate(mix) {
  if (document.hidden) {
    hide(mix);
    return;
  }
  mix.ctx.resume().catch(() => {
    if (engine === mix) setSound(false);
  });
  mix.reveal();
}

// Return the new enabled state. Enabling must be called from a user gesture.
export function setSound(on) {
  if (!on) {
    const old = engine;
    engine = null;
    if (old) {
      fade(old.master.gain, 0, old.ctx.currentTime, 0.014);
      setTimeout(() => old.ctx.close().catch(() => {}), 115);
    }
    return false;
  }
  let ctx;
  try {
    if (!engine || engine.ctx.state === 'closed') {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      ctx = new Audio();
      engine = createMix(ctx);
    }
    activate(engine);
    return true;
  } catch {
    (ctx || engine?.ctx)?.close().catch(() => {});
    engine = null;
    return false;
  }
}

export function soundMode(next, run = false) {
  const changed = mode !== next || (next === 'film' && playing && !run);
  mode = next;
  playing = mode === 'film' && !!run;
  if (changed) engine?.clear();
  engine?.adjust();
}

export function cue(name) {
  if (!engine || document.hidden) return;
  if ((name === 'kick' || name === 'net') && !playing) return;
  engine.trigger(name);
}

document.addEventListener('visibilitychange', () => {
  if (engine) document.hidden ? hide(engine) : activate(engine);
});
