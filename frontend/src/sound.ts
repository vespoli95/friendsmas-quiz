// Subtle festive Web Audio chimes with zero external audio assets required
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  delay = 0,
  type: OscillatorType = 'triangle',
  volume = 0.08
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

export const sound = {
  selectTile(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.14, 0, 'sine', 0.06);
    playTone(659.25, 0.18, 0.06, 'sine', 0.06);
  },
  correct(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.22, 0, 'triangle', 0.08);
    playTone(659.25, 0.22, 0.09, 'triangle', 0.08);
    playTone(783.99, 0.28, 0.18, 'triangle', 0.09);
    playTone(1046.5, 0.42, 0.27, 'sine', 0.08);
  },
  wrong(enabled: boolean) {
    if (!enabled) return;
    playTone(311.13, 0.22, 0, 'triangle', 0.07);
    playTone(261.63, 0.34, 0.14, 'triangle', 0.07);
  },
  tick(enabled: boolean) {
    if (!enabled) return;
    playTone(880, 0.06, 0, 'sine', 0.03);
  },
  victory(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, idx === notes.length - 1 ? 0.6 : 0.2, idx * 0.11, 'triangle', 0.08);
    });
  },
};
