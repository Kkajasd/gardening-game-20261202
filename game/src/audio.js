// Sprout & Season — tiny synthesised sounds, no audio files.
// One clear job: short WebAudio blips for plant, water, harvest and the day chime.
// Sound is decoration: the game plays fully muted, and nothing here loads a file.

/** Lazily create the shared AudioContext on first use (browsers need a gesture). */
export function ensureAudio(game) {
  if (game.audio) return game.audio;
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return null;
    game.audio = new Ctx();
    return game.audio;
  } catch {
    return null;
  }
}

/** Play one short oscillator note: frequency, seconds, shape and volume. */
function blip(audio, frequency, seconds, type, volume) {
  if (!audio) return;
  try {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch {
    // Sound must never break the game.
  }
}

/** A soft thud when a seed goes into the soil. */
export function playPlant(audio) {
  blip(audio, 220, 0.12, 'sine', 0.15);
}

/** A falling sprinkle when the can pours. */
export function playWater(audio) {
  blip(audio, 880, 0.08, 'sine', 0.08);
  setTimeout(() => blip(audio, 660, 0.08, 'sine', 0.08), 70);
}

/** A bright two-note chime when a crop is sold. */
export function playHarvest(audio) {
  blip(audio, 523, 0.12, 'triangle', 0.15);
  setTimeout(() => blip(audio, 784, 0.18, 'triangle', 0.15), 90);
}

/** The morning bell when a new day begins. */
export function playDayChime(audio) {
  blip(audio, 392, 0.2, 'sine', 0.1);
  setTimeout(() => blip(audio, 523, 0.25, 'sine', 0.1), 140);
}
