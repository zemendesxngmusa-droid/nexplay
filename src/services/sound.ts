let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08) {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // audio not available
  }
}

export function playHover() {
  playTone(800, 0.08, 'sine', 0.03);
}

export function playClick() {
  playTone(600, 0.06, 'square', 0.04);
  setTimeout(() => playTone(900, 0.08, 'sine', 0.03), 30);
}

export function playNav() {
  playTone(500, 0.1, 'triangle', 0.04);
  setTimeout(() => playTone(700, 0.12, 'sine', 0.03), 60);
}

export function playGameLaunch() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.3, 'sine', 0.06), i * 80);
  });
}

export function playToast() {
  playTone(880, 0.15, 'sine', 0.05);
  setTimeout(() => playTone(1320, 0.2, 'sine', 0.04), 100);
}

export function playError() {
  playTone(300, 0.2, 'sawtooth', 0.05);
  setTimeout(() => playTone(200, 0.3, 'sawtooth', 0.04), 150);
}

export function playSplash() {
  const chords = [
    [262, 330, 392],
    [330, 392, 523],
    [392, 523, 659],
  ];
  chords.forEach((notes, i) => {
    setTimeout(() => {
      notes.forEach((freq) => playTone(freq, 0.4, 'sine', 0.03));
    }, i * 200);
  });
}
