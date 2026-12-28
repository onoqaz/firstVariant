type AudioContextCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

export interface ToneOptions {
  frequency: number;
  durationSec: number;
  type?: OscillatorType;
  gain?: number;
}

export function createAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctx) return null;
    return new Ctx();
  } catch {
    return null;
  }
}

export function getSharedAudioContext(): AudioContext | null {
  try {
    if (!sharedCtx) {
      sharedCtx = createAudioContext();
      if (!sharedCtx) return null;
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function playTone({
  frequency,
  durationSec,
  type = 'sine',
  gain = 0.03,
}: ToneOptions): boolean {
  const ctx = getSharedAudioContext();
  if (!ctx) return false;
  try {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gainNode.gain.value = gain;
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
    return true;
  } catch {
    return false;
  }
}

export function resetSharedAudioContextForTests(): void {
  sharedCtx = null;
}
