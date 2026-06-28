let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let playing = false;
let nodes: { osc: OscillatorNode; gain: GainNode }[] = [];

function getCtx(): AudioContext | null {
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.04, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

const CHORDS = [
  [130.81, 164.81, 196.00],
  [146.83, 185.00, 220.00],
  [110.00, 138.59, 174.61],
  [98.00, 123.47, 146.83],
  [110.00, 146.83, 185.00],
  [92.50, 110.00, 130.81],
  [103.83, 130.81, 155.56],
  [110.00, 130.81, 164.81],
];

let currentChord = 0;

function playPad() {
  stopPad();
  const ctx = getCtx();
  const mg = masterGain;
  if (!ctx || !mg) return;

  const chord = CHORDS[currentChord % CHORDS.length];
  currentChord++;

  chord.forEach((freq) => {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.01, ctx.currentTime + 4);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 1);
      gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 5);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 7);
      osc.connect(gain);
      gain.connect(mg);
      osc.start();
      osc.stop(ctx.currentTime + 7);
      nodes.push({ osc, gain });
    } catch {
      // ignore
    }
  });

  if (playing) {
    setTimeout(playPad, 7000);
  }
}

function stopPad() {
  nodes.forEach(({ osc, gain }) => {
    try {
      gain.gain.linearRampToValueAtTime(0, (audioCtx?.currentTime ?? 0) + 0.5);
      setTimeout(() => { try { osc.stop(); } catch {} }, 500);
    } catch {}
  });
  nodes = [];
}

export function startAmbient() {
  if (playing) return;
  playing = true;
  currentChord = 0;
  playPad();
}

export function stopAmbient() {
  playing = false;
  stopPad();
}

export function isAmbientPlaying(): boolean {
  return playing;
}

export function setAmbientVolume(vol: number) {
  if (masterGain && audioCtx) {
    masterGain.gain.setValueAtTime(vol * 0.04, audioCtx.currentTime);
  }
}
