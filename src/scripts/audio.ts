/**
 * Plays a Buryat word audio clip from /public/audio/<id>.mp3 when available.
 * Until the client's native-speaker recordings are added to /public/audio/,
 * falls back gracefully to a gentle Web Audio chime without logging console errors.
 */
let audioCtx: AudioContext | null = null;
let currentAudio: HTMLAudioElement | null = null;

function playPlaceholderChime(seed: string): void {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    // Pentatonic chime frequencies (warm, subtle, varies slightly per word)
    const scale = [392.0, 440.0, 493.88, 587.33, 659.25];
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 997;
    const baseFreq = scale[hash % scale.length];

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  } catch {
    // Ignore autoplay restrictions
  }
}

export async function playBuryatWord(audioUrl: string, wordId: string): Promise<'recording' | 'placeholder'> {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }

  try {
    const res = await fetch(audioUrl, { method: 'HEAD' });
    if (res.ok) {
      const audio = new Audio(audioUrl);
      currentAudio = audio;
      await audio.play();
      return 'recording';
    }
  } catch {
    // Fallback to placeholder chime
  }

  playPlaceholderChime(wordId);
  return 'placeholder';
}

