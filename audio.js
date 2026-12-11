(() => {
  'use strict';

  // Bright C major pentatonic marimba scale (Hz)
  const SCALE = [
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
    880.00, // A5
    1046.50, // C6
    1174.66, // D6
    1318.51, // E6
    1567.98, // G6
    1760.00, // A6
    2093.00, // C7
  ];

  let ctx = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;

      master = ctx.createGain();
      master.gain.value = 0.44;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function resumeIfNeeded() {
    if (muted || !ctx) return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.44, ctx.currentTime, 0.02);
    }
  }

  function isMuted() {
    return muted;
  }

  function haptic(pattern) {
    if (muted) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore unsupported browsers
      }
    }
  }

  function playMarimbaNote(freq, volume = 0.24, duration = 0.22, delay = 0) {
    const c = ensureContext();
    if (!c || !master) return;
    const t = c.currentTime + delay;

    const osc1 = c.createOscillator();
    const g1 = c.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq * 1.03, t);
    osc1.frequency.exponentialRampToValueAtTime(freq, t + 0.018);

    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.linearRampToValueAtTime(volume, t + 0.006);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(g1);
    g1.connect(master);
    osc1.start(t);
    osc1.stop(t + duration + 0.02);

    const osc2 = c.createOscillator();
    const g2 = c.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, t);

    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(volume * 0.26, t + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.085, duration * 0.4));

    osc2.connect(g2);
    g2.connect(master);
    osc2.start(t);
    osc2.stop(t + 0.1);
  }

  function playSnapTen() {
    const c = ensureContext();
    if (c && master) {
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, t);
      osc.frequency.exponentialRampToValueAtTime(1318.51, t + 0.036);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.065);
    }
    haptic(8);
  }

  function playClear(combo = 1, count = 2) {
    const idx = Math.min(SCALE.length - 1, Math.max(0, combo - 1));
    const baseFreq = SCALE[idx];

    playMarimbaNote(baseFreq, 0.26, 0.24, 0);

    if (count >= 3) {
      playMarimbaNote(baseFreq * 1.25, 0.18, 0.26, 0.03);
      playMarimbaNote(baseFreq * 1.5, 0.16, 0.3, 0.06);
      if (count >= 4) {
        playMarimbaNote(baseFreq * 2, 0.14, 0.34, 0.095);
      }
      haptic([12, 16, 16]);
    } else {
      playMarimbaNote(baseFreq * 1.5, 0.09, 0.14, 0.015);
      haptic(11);
    }
  }

  // Sparkling gold chime when a Golden Apple is cleared in Rush mode
  function playGoldenClear() {
    [1046.5, 1318.51, 1567.98, 2093.0].forEach((n, i) => {
      playMarimbaNote(n, 0.19, 0.32, i * 0.04);
    });
    haptic([14, 18, 22]);
  }

  // Energetic ascending fanfare when 4-Combo Fever activates
  function playFeverStart() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((n, i) => {
      playMarimbaNote(n, 0.2, 0.28, i * 0.045);
    });
    haptic([18, 20, 26]);
  }

  // Crisp cascading shuffle riff when remaining apples are reshuffled
  function playShuffle() {
    [587.33, 659.25, 783.99, 880.0, 1046.5].forEach((n, i) => {
      playMarimbaNote(n, 0.15, 0.16, i * 0.032);
    });
    haptic([10, 14, 10, 14]);
  }

  function playRivalClear(count = 2) {
    const c = ensureContext();
    if (!c || !master) return;
    const t = c.currentTime;
    const base = count >= 3 ? 440 : 349.23;

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.12, t + 0.07);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(count >= 3 ? 0.075 : 0.05, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  function playOvertake(playerTookLead) {
    if (playerTookLead) {
      playMarimbaNote(783.99, 0.14, 0.16, 0);
      playMarimbaNote(1046.5, 0.16, 0.22, 0.055);
    } else {
      playMarimbaNote(493.88, 0.12, 0.16, 0);
      playMarimbaNote(392.0, 0.13, 0.22, 0.06);
    }
  }

  function playVersusEnd(outcome) {
    if (outcome === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
        playMarimbaNote(n, 0.22, 0.34, i * 0.065);
      });
      haptic([16, 22, 16, 22, 32]);
    } else if (outcome === 'draw') {
      playMarimbaNote(659.25, 0.18, 0.28, 0);
      playMarimbaNote(783.99, 0.18, 0.28, 0.08);
      haptic([18, 24, 18]);
    } else {
      [587.33, 523.25, 440.0].forEach((n, i) => {
        playMarimbaNote(n, 0.18, 0.3, i * 0.09);
      });
      haptic([30, 35, 30]);
    }
  }

  function playMiss() {
    const c = ensureContext();
    if (c && master) {
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, t);
      osc.frequency.exponentialRampToValueAtTime(112, t + 0.14);

      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.17);
    }
    haptic([24, 24, 24]);
  }

  function playHint() {
    playMarimbaNote(880, 0.14, 0.22, 0);
    playMarimbaNote(1318.51, 0.14, 0.28, 0.065);
    haptic(8);
  }

  function playReviewStep() {
    playMarimbaNote(783.99, 0.11, 0.12, 0);
    haptic(6);
  }

  function playCountdownTick(secLeft) {
    const c = ensureContext();
    if (!c || !master) return;
    const t = c.currentTime;
    const urgent = secLeft <= 3;

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(urgent ? 880 : 620, t);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 660 : 480, t + 0.045);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(urgent ? 0.12 : 0.075, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  function playStart() {
    playMarimbaNote(523.25, 0.16, 0.16, 0);
    playMarimbaNote(783.99, 0.18, 0.22, 0.06);
  }

  function playGameOver(reason) {
    if (reason === 'perfect') {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((n, i) => {
        playMarimbaNote(n, 0.22, 0.36, i * 0.07);
      });
      haptic([18, 28, 18, 28, 35]);
      return;
    }
    [659.25, 587.33, 523.25].forEach((n, i) => {
      playMarimbaNote(n, 0.18, 0.28, i * 0.085);
    });
    haptic([24, 30, 24]);
  }

  window.AppleAudio = {
    unlock,
    resumeIfNeeded,
    setMuted,
    isMuted,
    haptic,
    playSnapTen,
    playClear,
    playGoldenClear,
    playFeverStart,
    playShuffle,
    playRivalClear,
    playOvertake,
    playVersusEnd,
    playMiss,
    playHint,
    playReviewStep,
    playCountdownTick,
    playStart,
    playGameOver,
  };
})();
