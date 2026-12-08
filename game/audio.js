// Street Strikers — tiny synthesized sound effects (WebAudio only, no files).
// Every call is guarded so the game runs fine when audio is unavailable.
(function () {
  var ctx = null;
  function ac() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }
  function tone(freq, dur, type, vol, when) {
    try {
      var c = ac();
      if (!c) return;
      if (c.state === 'suspended') c.resume().catch(function () {});
      var t0 = c.currentTime + (when || 0);
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol || 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* audio unavailable: stay silent */ }
  }
  window.SSAudio = {
    unlock: function () { ac(); },
    kick: function () { tone(170, 0.09, 'square', 0.10); tone(90, 0.12, 'triangle', 0.10); },
    bounce: function () { tone(120, 0.05, 'triangle', 0.04); },
    goal: function () {
      tone(523, 0.14, 'square', 0.09, 0);
      tone(659, 0.14, 'square', 0.09, 0.12);
      tone(784, 0.22, 'square', 0.10, 0.24);
      tone(1047, 0.30, 'square', 0.08, 0.38);
    },
    whistle: function () {
      tone(2200, 0.16, 'square', 0.05, 0);
      tone(2200, 0.28, 'square', 0.05, 0.22);
    },
    click: function () { tone(660, 0.05, 'square', 0.05); }
  };
})();
