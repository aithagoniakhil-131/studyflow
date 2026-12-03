// Procedural Web Audio API Dopamine SFX & Mobile Haptic Feedback Engine
// Zero external MP3 dependencies — instant, low-latency, volume-aware audio cues.

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getSoundPrefs() {
  try {
    const raw = localStorage.getItem('studyflow_user_settings');
    if (raw) {
      const list = JSON.parse(raw);
      const first = Array.isArray(list) ? list[0] : list;
      if (first) {
        return {
          enabled: first.sound_enabled !== false,
          volume: typeof first.sound_volume === 'number' ? first.sound_volume : 0.5
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { enabled: true, volume: 0.5 };
}

function playTone({ freq = 440, endFreq = null, duration = 0.14, type = 'sine', delay = 0, gainPeak = 0.22 }, volumeScale = 1) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  }

  const peak = Math.max(0.01, Math.min(0.6, gainPeak * volumeScale));
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function triggerHaptic(pattern = [15]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported vibration
  }
}

export const sfx = {
  // Subtle crisp UI tap
  click: (enabledOverride, volumeOverride) => {
    const prefs = getSoundPrefs();
    const enabled = enabledOverride !== undefined ? enabledOverride : prefs.enabled;
    const vol = volumeOverride !== undefined ? volumeOverride : prefs.volume;
    if (!enabled) return;
    playTone({ freq: 620, endFreq: 420, duration: 0.045, type: 'triangle', gainPeak: 0.12 }, vol);
    triggerHaptic([8]);
  },

  // Sparkling XP / Coin chime
  xp: (enabledOverride, volumeOverride) => {
    const prefs = getSoundPrefs();
    const enabled = enabledOverride !== undefined ? enabledOverride : prefs.enabled;
    const vol = volumeOverride !== undefined ? volumeOverride : prefs.volume;
    if (!enabled) return;
    playTone({ freq: 880, duration: 0.11, type: 'sine', delay: 0, gainPeak: 0.18 }, vol);
    playTone({ freq: 1174.66, duration: 0.14, type: 'sine', delay: 0.07, gainPeak: 0.2 }, vol);
    playTone({ freq: 1567.98, duration: 0.22, type: 'triangle', delay: 0.14, gainPeak: 0.16 }, vol);
    triggerHaptic([12, 30, 18]);
  },

  // Task / Habit dopamine completion pop (scales pitch with combo!)
  taskComplete: (combo = 1, enabledOverride, volumeOverride) => {
    const prefs = getSoundPrefs();
    const enabled = enabledOverride !== undefined ? enabledOverride : prefs.enabled;
    const vol = volumeOverride !== undefined ? volumeOverride : prefs.volume;
    if (!enabled) return;
    const boost = Math.min(combo - 1, 6) * 45;
    playTone({ freq: 523.25 + boost, duration: 0.1, type: 'triangle', delay: 0, gainPeak: 0.2 }, vol);
    playTone({ freq: 659.25 + boost, duration: 0.12, type: 'sine', delay: 0.06, gainPeak: 0.22 }, vol);
    playTone({ freq: 783.99 + boost, duration: 0.22, type: 'sine', delay: 0.12, gainPeak: 0.24 }, vol);
    triggerHaptic([18, 25, 22]);
  },

  // Quest Claim Reward fanfare
  questClaim: (enabledOverride, volumeOverride) => {
    const prefs = getSoundPrefs();
    const enabled = enabledOverride !== undefined ? enabledOverride : prefs.enabled;
    const vol = volumeOverride !== undefined ? volumeOverride : prefs.volume;
    if (!enabled) return;
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      playTone({ freq: f, duration: 0.18, type: 'triangle', delay: i * 0.065, gainPeak: 0.22 }, vol);
    });
    triggerHaptic([20, 30, 35]);
  },

  // Triumphant Level Up Arpeggio
  levelUp: (enabledOverride, volumeOverride) => {
    const prefs = getSoundPrefs();
    const enabled = enabledOverride !== undefined ? enabledOverride : prefs.enabled;
    const vol = volumeOverride !== undefined ? volumeOverride : prefs.volume;
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      playTone({ freq: f, duration: idx === 4 ? 0.42 : 0.14, type: 'triangle', delay: idx * 0.08, gainPeak: 0.25 }, vol);
    });
    triggerHaptic([30, 40, 50, 40, 70]);
  },

  // Focus Timer Start lock-in pulse
  timerStart: (enabledOverride, volumeOverride) => {
    const prefs = getSoundPrefs();
    const enabled = enabledOverride !== undefined ? enabledOverride : prefs.enabled;
    const vol = volumeOverride !== undefined ? volumeOverride : prefs.volume;
    if (!enabled) return;
    playTone({ freq: 392, endFreq: 587.33, duration: 0.18, type: 'sine', delay: 0, gainPeak: 0.2 }, vol);
    playTone({ freq: 783.99, duration: 0.2, type: 'sine', delay: 0.1, gainPeak: 0.15 }, vol);
    triggerHaptic([20]);
  },

  // Focus Timer Complete harmonic bell
  timerComplete: (enabledOverride, volumeOverride) => {
    const prefs = getSoundPrefs();
    const enabled = enabledOverride !== undefined ? enabledOverride : prefs.enabled;
    const vol = volumeOverride !== undefined ? volumeOverride : prefs.volume;
    if (!enabled) return;
    playTone({ freq: 659.25, duration: 0.35, type: 'sine', delay: 0, gainPeak: 0.26 }, vol);
    playTone({ freq: 987.77, duration: 0.45, type: 'sine', delay: 0.14, gainPeak: 0.24 }, vol);
    playTone({ freq: 1318.51, duration: 0.6, type: 'triangle', delay: 0.28, gainPeak: 0.2 }, vol);
    triggerHaptic([40, 50, 60]);
  },

  // Reminder Notification Ping
  reminder: (enabledOverride, volumeOverride) => {
    const prefs = getSoundPrefs();
    const enabled = enabledOverride !== undefined ? enabledOverride : prefs.enabled;
    const vol = volumeOverride !== undefined ? volumeOverride : prefs.volume;
    if (!enabled) return;
    playTone({ freq: 932.33, duration: 0.12, type: 'sine', delay: 0, gainPeak: 0.2 }, vol);
    playTone({ freq: 1244.51, duration: 0.22, type: 'sine', delay: 0.11, gainPeak: 0.22 }, vol);
    triggerHaptic([25, 35, 25]);
  }
};
