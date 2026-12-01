// Procedural sound for Terrace of Four Seasons: no audio files, every
// sound is built from WebAudio oscillators and filtered noise at the
// moment it is needed. Planting plucks, watering splashes, coins ring,
// the season changes with a little chime, and a slow pentatonic melody
// wanders underneath when the music is on.

let audioCtx = null;
let musicTimer = null;
let musicOn = false;
let muted = false;

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

/** Lazily create the audio context on the first user gesture. */
export function ensureAudio() {
  if (audioCtx) return audioCtx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

/** Is sound currently muted? */
export function isMuted() {
  return muted;
}

/** Toggle mute; returns the new state. */
export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  else if (musicOn) startMusic();
  return muted;
}

/** A single oscillator note: frequency, length, wave shape, volume. */
function playTone(freq, seconds, type, volume, when) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  const start = when || ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

/** A burst of filtered noise, for water, wind and rustling leaves. */
function playNoise(seconds, volume, lowFreq) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq || 1200;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

/** The soft pluck of a seed going into the soil. */
export function soundPlant() {
  playTone(392.0, 0.18, 'triangle', 0.16);
  playTone(587.33, 0.22, 'sine', 0.1, (audioCtx ? audioCtx.currentTime : 0) + 0.05);
}

/** The splash of the watering can. */
export function soundWater() {
  playNoise(0.35, 0.22, 900);
  playTone(220.0, 0.2, 'sine', 0.06);
}

/** The pop of a harvest, a little higher for a ripe basket. */
export function soundHarvest() {
  playTone(659.25, 0.12, 'triangle', 0.16);
  playTone(987.77, 0.2, 'triangle', 0.12, (audioCtx ? audioCtx.currentTime : 0) + 0.07);
}

/** Two coins ringing at the stall. */
export function soundCoins() {
  const now = audioCtx ? audioCtx.currentTime : 0;
  playTone(1318.5, 0.12, 'sine', 0.12);
  playTone(1760.0, 0.18, 'sine', 0.1, now + 0.09);
}

/** The chime of a season turning. */
export function soundSeason() {
  const now = audioCtx ? audioCtx.currentTime : 0;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    playTone(freq, 0.4, 'sine', 0.1, now + i * 0.12);
  });
}

/** A soft error buzz for a refused action. */
export function soundRefused() {
  playTone(160.0, 0.2, 'square', 0.05);
}

/** The well's bucket, a low splash and a creak. */
export function soundWell() {
  playNoise(0.3, 0.18, 600);
  playTone(180.0, 0.25, 'sine', 0.08);
}

/** The dawn bell of a new day. */
export function soundNewDay() {
  playTone(440.0, 0.3, 'sine', 0.08);
  playTone(660.0, 0.35, 'sine', 0.06, (audioCtx ? audioCtx.currentTime : 0) + 0.15);
}

/** Start the wandering pentatonic melody. */
export function startMusic() {
  const ctx = ensureAudio();
  if (!ctx || muted || musicTimer !== null) return;
  musicOn = true;
  let step = 0;
  musicTimer = window.setInterval(() => {
    if (muted || !musicOn) return;
    const note = PENTA[step % PENTA.length];
    const jump = step % 5 === 4 ? PENTA[(step + 2) % PENTA.length] : note;
    playTone(jump, 0.9, 'sine', 0.035);
    step += 1;
  }, 1400);
}

/** Stop the melody. */
export function stopMusic() {
  musicOn = false;
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}

/** Is the melody playing? */
export function musicPlaying() {
  return musicOn && !muted;
}
