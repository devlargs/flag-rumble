/**
 * Tiny synthesized chimes (Web Audio) — no audio files, nothing downloaded.
 * Cheerful or neutral only; never a buzzer or sad sound (FR-017). Respects the mute setting.
 */
export type SoundKind = 'correct' | 'reveal' | 'cheer';

const SEQUENCES: Record<SoundKind, Array<[number, number]>> = {
  correct: [
    [659.25, 0.12],
    [783.99, 0.12],
    [1046.5, 0.28],
  ],
  reveal: [[440, 0.35]],
  cheer: [
    [523.25, 0.1],
    [659.25, 0.1],
    [783.99, 0.1],
    [1046.5, 0.1],
    [783.99, 0.1],
    [1046.5, 0.4],
  ],
};

let ctx: AudioContext | null = null;

export function playSound(kind: SoundKind): void {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    const audio = ctx;
    let t = audio.currentTime + 0.01;
    for (const [freq, dur] of SEQUENCES[kind]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(kind === 'reveal' ? 0.12 : 0.2, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      t += dur;
    }
  } catch {
    // Sound is a nice-to-have; never break the game over it.
  }
}
