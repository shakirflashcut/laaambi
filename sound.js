/* ============================================================
   sound.js  —  Engine, hawa, tyre aur horn (koi audio file nahi,
                sab code se banta hai)
   ============================================================ */
(function () {
  G.Sound = function () {
    let c = null, m, e1, e2, e3, eg, lp, wind, tyre, tyreF, horn, skid, muted = false;
    function init() {
      if (c) { c.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; c = new AC(); m = c.createGain(); m.gain.value = muted ? 0 : .8; m.connect(c.destination);
      const g = (v, to) => { const q = c.createGain(); q.gain.value = v; q.connect(to); return q; }, flt = (t, f, q, to) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, osc = (t, f, to) => { const o = c.createOscillator(); o.type = t; o.frequency.value = f; o.connect(to); o.start(); return o; };
      eg = g(0, m); lp = flt('lowpass', 420, .8, eg); e1 = osc('sawtooth', 40, g(.5, lp)); e2 = osc('triangle', 20, g(.8, lp)); e3 = osc('square', 60, g(.16, lp));
      const n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; p = p * .96 + w * .04; d[i] = w * .35 + p * 3; }
      const ns = to => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); return s; };
      wind = g(0, m); ns(flt('bandpass', 620, .5, wind)); tyre = g(0, m); tyreF = flt('lowpass', 260, .6, tyre); ns(tyreF); skid = g(0, m); ns(flt('bandpass', 1500, 5, skid));
      horn = g(0, m); const hf = flt('lowpass', 2600, .7, horn); osc('square', 415, g(.5, hf)); osc('square', 523, g(.5, hf));
    }
    const set = (p, v, t) => p.setTargetAtTime(v, c.currentTime, t || .06);
    return {
      init, get muted() { return muted; }, toggle() { muted = !muted; if (c) set(m.gain, muted ? 0 : .8); return muted; }, horn(on) { if (c) set(horn.gain, on ? .11 : 0, .012); }, quiet(on) { if (c) set(m.gain, on || muted ? 0 : .8, .15); },
      update(S, thr, inside) { if (!c) return; const f = S.rpm / 60 * 1.5, v = Math.abs(S.v), k = inside ? .7 : 1; set(e1.frequency, f); set(e2.frequency, f / 2); set(e3.frequency, f * 1.5); set(lp.frequency, 190 + S.rpm * .11 + thr * 420); set(eg.gain, (.10 + thr * .085 + S.rpm / 5200 * .05) * k); set(wind.gain, Math.min(v * v * .00016, .17)); set(tyre.gain, S.off ? Math.min(v * .035, .5) : Math.min(v * .0085, .26)); set(tyreF.frequency, S.off ? 420 : 210 + v * 6); set(skid.gain, !S.off && S.slip > 1.6 ? Math.min((S.slip - 1.6) * .05, .16) : 0); }
    };
  };
})();
