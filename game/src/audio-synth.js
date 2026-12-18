/**
 * Procedural WebAudio synthesizer for TIDEBOUND.
 * Zero external audio assets; safe no-op in headless/non-audio environments.
 */

export function createAudioSynth() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        ctx = new AudioCtor();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function isMuted() {
    return muted;
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function playTone({
    freqStart = 440,
    freqEnd = freqStart,
    duration = 0.14,
    type = 'sine',
    gainPeak = 0.14,
    delay = 0,
  }) {
    const audio = ensureContext();
    if (!audio) return;
    const t0 = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playNoiseBurst({
    duration = 0.12,
    filterType = 'bandpass',
    freqStart = 1200,
    freqEnd = 400,
    gainPeak = 0.12,
    delay = 0,
  }) {
    const audio = ensureContext();
    if (!audio) return;
    const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const t0 = audio.currentTime + delay;
    const src = audio.createBufferSource();
    src.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), t0 + duration);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(gainPeak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  function playClick() {
    playTone({ freqStart: 540, freqEnd: 680, duration: 0.055, type: 'triangle', gainPeak: 0.08 });
  }

  function playCard() {
    playNoiseBurst({ duration: 0.06, filterType: 'highpass', freqStart: 1800, freqEnd: 900, gainPeak: 0.09 });
    playTone({ freqStart: 220, freqEnd: 150, duration: 0.075, type: 'triangle', gainPeak: 0.1 });
  }

  function playWin(isTrump = false) {
    const notes = isTrump ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      playTone({
        freqStart: freq,
        duration: 0.18,
        type: isTrump ? 'triangle' : 'sine',
        gainPeak: 0.1,
        delay: i * 0.065,
      });
    });
  }

  function playLoseTrick() {
    playTone({ freqStart: 210, freqEnd: 135, duration: 0.2, type: 'triangle', gainPeak: 0.11 });
  }

  function playSplash(damage = 1) {
    const intensity = Math.min(1.6, 0.8 + damage * 0.12);
    playNoiseBurst({
      duration: 0.22,
      filterType: 'bandpass',
      freqStart: 1400,
      freqEnd: 260,
      gainPeak: 0.12 * intensity,
    });
    playTone({
      freqStart: 165,
      freqEnd: 68,
      duration: 0.18,
      type: 'sine',
      gainPeak: 0.14 * intensity,
    });
  }

  function playDrown(count = 1) {
    const bubbles = Math.min(4, Math.max(1, count));
    for (let i = 0; i < bubbles; i++) {
      playTone({
        freqStart: 390 - i * 45,
        freqEnd: 140 - i * 15,
        duration: 0.19,
        type: 'sine',
        gainPeak: 0.11,
        delay: i * 0.08,
      });
    }
    playNoiseBurst({
      duration: 0.28,
      filterType: 'lowpass',
      freqStart: 900,
      freqEnd: 240,
      gainPeak: 0.1,
    });
  }

  function playHeal() {
    playTone({ freqStart: 523.25, freqEnd: 659.25, duration: 0.16, type: 'sine', gainPeak: 0.1 });
    playTone({ freqStart: 659.25, freqEnd: 783.99, duration: 0.2, type: 'sine', gainPeak: 0.09, delay: 0.08 });
  }

  function playNewHand() {
    for (let i = 0; i < 4; i++) {
      playNoiseBurst({
        duration: 0.04,
        filterType: 'bandpass',
        freqStart: 1600,
        freqEnd: 1100,
        gainPeak: 0.06,
        delay: i * 0.045,
      });
    }
  }

  function playFanfare(isVictory = true) {
    if (isVictory) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        playTone({
          freqStart: freq,
          duration: i === notes.length - 1 ? 0.42 : 0.16,
          type: 'triangle',
          gainPeak: 0.12,
          delay: i * 0.11,
        });
      });
    } else {
      const notes = [293.66, 261.63, 220, 174.61];
      notes.forEach((freq, i) => {
        playTone({
          freqStart: freq,
          duration: i === notes.length - 1 ? 0.42 : 0.18,
          type: 'sawtooth',
          gainPeak: 0.07,
          delay: i * 0.12,
        });
      });
    }
  }

  return {
    unlock,
    isMuted,
    setMuted,
    toggleMute,
    playClick,
    playCard,
    playWin,
    playLoseTrick,
    playSplash,
    playDrown,
    playHeal,
    playNewHand,
    playFanfare,
  };
}
