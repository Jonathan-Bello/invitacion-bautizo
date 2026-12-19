// Sonido de la invitación: todo se sintetiza con Web Audio (sin archivos ni licencias).
// Si hay una canción real en MUSIC_SRC, la música de fondo usa ese archivo.

type SfxName = "open" | "flip" | "close" | "sparkle";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let reverbIn: GainNode | null = null;
let muted = false;
let musicPlaying = false;

// Música de archivo (opcional)
let fileAudio: HTMLAudioElement | null = null;
let fileSrc = "";

// Música ambiental generativa
let ambientBus: GainNode | null = null;
let ambientTimer: number | undefined;
let chordTimer: number | undefined;
let padNodes: { osc: OscillatorNode; gain: GainNode }[] = [];

const listeners = new Set<(playing: boolean) => void>();

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    // Eco largo que hace de "reverb" suave
    reverbIn = ctx.createGain();
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.32;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.45;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 3200;
    reverbIn.connect(delay);
    delay.connect(tone);
    tone.connect(feedback);
    feedback.connect(delay);
    tone.connect(master);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function emit() {
  listeners.forEach((fn) => fn(musicPlaying));
}

export function onMusicChange(fn: (playing: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isMusicPlaying() {
  return musicPlaying;
}

export function isMuted() {
  return muted;
}

/** Una campana suave (parciales inarmónicos con caída rápida). */
function bell(freq: number, when: number, gain = 0.12, decay = 1.6, bus?: AudioNode) {
  const c = ctx;
  if (!c || !master) return;
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, when);
  out.gain.exponentialRampToValueAtTime(gain, when + 0.01);
  out.gain.exponentialRampToValueAtTime(0.0001, when + decay);
  out.connect(bus ?? master);
  if (reverbIn) out.connect(reverbIn);

  for (const [ratio, level] of [
    [1, 1],
    [2.76, 0.35],
    [5.4, 0.12],
  ] as const) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    g.gain.value = level;
    osc.connect(g);
    g.connect(out);
    osc.start(when);
    osc.stop(when + decay + 0.1);
  }
}

function whoosh(when: number, duration = 0.5, from = 400, to = 2400, gain = 0.05) {
  const c = ctx;
  if (!c || !master) return;
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * duration), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, when);
  filter.frequency.exponentialRampToValueAtTime(to, when + duration);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(gain, when + duration * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(when);
}

const SCALE = [72, 74, 76, 79, 81, 84, 86, 88]; // do mayor pentatónica, registro agudo

export function playSfx(name: SfxName) {
  if (muted) return;
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + 0.02;

  if (name === "open") {
    // Arpa ascendente y destello final
    [60, 64, 67, 71, 74, 76, 79, 83].forEach((n, i) => bell(midi(n), t + i * 0.09, 0.1, 2.2));
    whoosh(t + 0.25, 0.7, 500, 3000, 0.04);
    bell(midi(91), t + 0.9, 0.08, 2.8);
  } else if (name === "flip") {
    whoosh(t, 0.45, 300, 2600, 0.05);
    bell(midi(84), t + 0.3, 0.1, 1.8);
    bell(midi(88), t + 0.38, 0.07, 1.8);
  } else if (name === "close") {
    whoosh(t, 0.35, 2400, 300, 0.04);
    bell(midi(76), t + 0.1, 0.06, 1.2);
  } else {
    const note = SCALE[Math.floor(Math.random() * SCALE.length)];
    bell(midi(note), t, 0.07, 1.4);
  }
}

/* ---------- Música ---------- */

const CHORDS = [
  [48, 55, 60, 64, 71], // Cmaj7
  [45, 52, 60, 64, 67], // Am7
  [41, 48, 57, 60, 64], // Fmaj7
  [43, 50, 59, 62, 67], // G
];

function startAmbient() {
  const c = ensure();
  if (!c || !master || ambientBus) return;
  ambientBus = c.createGain();
  ambientBus.gain.setValueAtTime(0.0001, c.currentTime);
  ambientBus.gain.exponentialRampToValueAtTime(0.7, c.currentTime + 3);
  ambientBus.connect(master);

  const warm = c.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 1100;
  warm.connect(ambientBus);

  let chord = 0;
  const playChord = () => {
    if (!ctx || !ambientBus) return;
    const now = ctx.currentTime;
    padNodes.forEach(({ osc, gain }) => {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 1.2);
      osc.stop(now + 5);
    });
    padNodes = CHORDS[chord % CHORDS.length].flatMap((n) =>
      [-4, 4].map((detune) => {
        const osc = ctx!.createOscillator();
        const gain = ctx!.createGain();
        osc.type = "triangle";
        osc.frequency.value = midi(n);
        osc.detune.value = detune;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.setTargetAtTime(0.05, now, 1.6);
        osc.connect(gain);
        gain.connect(warm);
        osc.start(now);
        return { osc, gain };
      }),
    );
    chord++;
  };
  playChord();
  chordTimer = window.setInterval(playChord, 9000);

  const ring = () => {
    if (!ctx || !ambientBus) return;
    const note = SCALE[Math.floor(Math.random() * SCALE.length)] - (Math.random() < 0.3 ? 12 : 0);
    bell(midi(note), ctx.currentTime + 0.02, 0.07, 2.6, ambientBus);
    ambientTimer = window.setTimeout(ring, 1800 + Math.random() * 3200);
  };
  ambientTimer = window.setTimeout(ring, 1200);
}

function stopAmbient() {
  window.clearTimeout(ambientTimer);
  window.clearInterval(chordTimer);
  const c = ctx;
  if (!c || !ambientBus) return;
  const bus = ambientBus;
  bus.gain.cancelScheduledValues(c.currentTime);
  bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
  const pads = padNodes;
  padNodes = [];
  ambientBus = null;
  window.setTimeout(() => {
    pads.forEach(({ osc }) => {
      try {
        osc.stop();
      } catch {
        /* ya detenido */
      }
    });
    bus.disconnect();
  }, 1500);
}

/** `src` vacío = música ambiental sintetizada; con ruta = canción real. */
/** "Balbuceo" de personaje: un blip corto por letra, con tono aleatorio (sintetizado, sin archivos). */
export function playBlip(pitch = 1) {
  if (muted) return;
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "square";
  const base = (260 + Math.random() * 180) * pitch;
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.exponentialRampToValueAtTime(base * 1.25, t + 0.05);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.05, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + 0.08);
}

export async function playMusic(src = "") {
  muted = false;
  ensure();
  if (src) {
    if (!fileAudio || fileSrc !== src) {
      fileAudio = new Audio(src);
      fileAudio.loop = true;
      fileSrc = src;
    }
    fileAudio.volume = 0;
    try {
      await fileAudio.play();
    } catch {
      return;
    }
    const audio = fileAudio;
    const step = window.setInterval(() => {
      audio.volume = Math.min(0.7, audio.volume + 0.05);
      if (audio.volume >= 0.7) window.clearInterval(step);
    }, 100);
  } else {
    startAmbient();
  }
  musicPlaying = true;
  emit();
}

export function pauseMusic() {
  // Pausar el disco silencia también los efectos
  muted = true;
  fileAudio?.pause();
  stopAmbient();
  musicPlaying = false;
  emit();
}
