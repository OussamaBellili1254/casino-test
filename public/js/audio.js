// Goldplay — tiny Web Audio synth for demo sound effects. No audio files needed.
(function () {
  'use strict';

  let ctx = null;
  let enabled = true;
  try { enabled = localStorage.getItem('goldplay_sound') !== 'off'; } catch (_) {}

  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, type, dur, gainValue, when, slideTo) {
    if (!enabled) return;
    try {
      const t = ac();
      const osc = t.createOscillator();
      const gain = t.createGain();
      const t0 = t.currentTime + (when || 0);
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(gainValue || 0.15, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(t.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (_) { /* audio not available — stay silent */ }
  }

  window.AudioFX = {
    isEnabled: function () { return enabled; },
    toggle: function () {
      enabled = !enabled;
      try { localStorage.setItem('goldplay_sound', enabled ? 'on' : 'off'); } catch (_) {}
      return enabled;
    },
    click:  function () { tone(660, 'square', 0.05, 0.05); },
    chip:   function () { tone(1250, 'triangle', 0.07, 0.12); tone(1660, 'triangle', 0.06, 0.08, 0.05); },
    card:   function () { tone(320, 'sawtooth', 0.09, 0.06, 0, 480); },
    spin:   function () { tone(180, 'sine', 0.28, 0.14, 0, 320); },
    tick:   function () { tone(900, 'square', 0.03, 0.04); },
    win: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, 'triangle', 0.22, 0.16, i * 0.11); });
    },
    bigWin: function () {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach(function (f, i) { tone(f, 'triangle', 0.3, 0.18, i * 0.1); });
    },
    lose:   function () { tone(220, 'sawtooth', 0.3, 0.1, 0, 140); },
    bust:   function () { tone(160, 'sawtooth', 0.5, 0.14, 0, 60); },
    cashout:function () { tone(880, 'triangle', 0.12, 0.14); tone(1320, 'triangle', 0.18, 0.14, 0.08); },
  };
})();
