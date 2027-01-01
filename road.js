/* ============================================================
   road.js  —  Kabhi khatam na hone wali sadak (shape + mesh)
   Gaadi -Z direction me chalti hai. Har jagah z ke hisaab se
   sadak ka x aur y nikalta hai, isliye sadak infinite hai.
   ============================================================ */
(function () {
  const n1 = (v, k) => G.noise(v, k + 0.37);
  const START = z => G.smooth(0, 260, Math.abs(z)); // shuruat me sadak seedhi
  G.ROAD_HALF = 3.5;

  G.roadX = z => START(z) * (185 * n1(z / 900, 3) + 62 * n1(z / 330, 9) + 13 * n1(z / 128, 21));
  G.roadY = z => { const y = 17 + 34 * n1(z / 760, 31) + 8 * n1(z / 270, 43); return y < 8 ? 3.5 + 4.5 * Math.exp((y - 8) / 4.5) : y; };
  G.roadSlope = z => (G.roadX(z + 1) - G.roadX(z - 1)) / 2;

  // ek z par sadak ki poori jaankari
  G.rowInfo = z => { const s = G.roadSlope(z); return { z, x: G.roadX(z), y: G.roadY(z), s, q: Math.sqrt(1 + s * s) }; };
  // sadak ke beech se doori (+ daayein, - baayein)
  G.roadOffset = (x, z, r) => { r = r || G.rowInfo(z); return (x - r.x) / r.q; };
  G.curvature = z => { const a = G.roadSlope(z - 4), b = G.roadSlope(z + 4); return (b - a) / 8 / Math.pow(1 + a * a, 1.5); };

  // Zameen ki oonchai kisi bhi jagah
  G.height = function (x, z, r) {
    r = r || G.rowInfo(z);
    const d = Math.abs(x - r.x) / r.q;
    if (d < 3.3) return r.y - 0.14;
    let base = G.lerp(r.y, 16, G.smooth(90, 650, d));
    let h = 0;
    if (d > 5) {
      const w = G.smooth(7, 85, d);
      const big = G.noise(x / 620 + 11.3, z / 620), mid = G.noise(x / 175, z / 175 + 5.1);
      h += w * (15 * mid + 5 * G.noise(x / 62 + 3.3, z / 62));
      h += 58 * big * G.smooth(50, 420, d);
      h += 0.32 * G.noise(x / 11, z / 11) * G.smooth(5, 12, d);
      const lake = G.noise(x / 540 + 71.7, z / 540 + 33.1);
      h -= 34 * G.smooth(0.12, 0.5, lake) * G.smooth(16, 95, d);
      if (d > 330) {
        const m = G.smooth(330, 1250, d);
        const r1 = 1 - Math.abs(G.noise(x / 760 + 5.5, z / 760 + 9.9)) * 1.5, r2 = 1 - Math.abs(G.noise(x / 290, z / 290 + 2.2)) * 1.5;
        const r3 = 1 - Math.abs(G.noise(x / 120 + 8, z / 120)) * 1.5;
        h += m * Math.max(0, r1) * (235 * r1 + 80 * r2 * Math.max(r1, 0) + 24 * r3);
      }
    }
    const edge = d < 4.2 ? -0.14 * (1 - G.smooth(3.3, 4.2, d)) : 0;
    const ditch = -0.42 * G.smooth(5.2, 7, d) * (1 - G.smooth(7.2, 10.5, d));
    return base + h + edge + ditch;
  };
  // pahiyon ke liye: sadak par ho to sadak ki satah, warna zameen
  G.ground = function (x, z) {
    const r = G.rowInfo(z), o = (x - r.x) / r.q, a = Math.abs(o);
    const road = r.y + 0.05 - 0.004 * o * o;
    if (a < 3.5) return road;
    const g = G.height(x, z, r);
    return a < 4.2 ? G.lerp(road, g, (a - 3.5) / 0.7) : g;
  };

  // ---------- Road ka material ----------
  const TILE = 24; // texture 24 m par repeat hota hai
  G.roadTile = TILE;
  G.makeRoadMaterial = function () {
    const W = 512, H = 2048, full = 8.4; // metre chaudai (kinare samet)
    const mx = u => (u - 0.5) * full;
    const crack = (u, v, p, s, w) => { const n = Math.abs(G.tfbm(u, v, p, 4, s)); return G.smooth(w, 0, n); };
    const edgeN = (u, v) => G.tfbm(u * 0.35, v, 48, 3, 77) * 0.55 + G.tfbm(u * .2, v, 9, 2, 78) * .5;
    const alpha = (u, v) => G.smooth(3.98, 3.72, Math.abs(mx(u)) + edgeN(u, v));
    const t = G.makeTexture(W, H, (u, v, o) => {
      const m = mx(u), am = Math.abs(m);
      const grain = Math.random(), g2 = G.tfbm(u, v * 3, 96, 2, 5), big = G.tfbm(u, v * 3, 5, 4, 9);
      let c = 0.30 + big * 0.07 + g2 * 0.05 + (grain - 0.5) * 0.085;
      // pahiyon ke nishaan: halka ghisa hua + beech me tel
      const lane = Math.abs(am - 1.75);
      c += 0.03 * Math.exp(-Math.pow((lane - 0.72) / 0.28, 2)); c -= 0.035 * Math.exp(-Math.pow(lane / 0.3, 2));
      // marammat ke patch
      const patch = (m > -2.9 && m < -1.1 && v > .31 && v < .40) || (m > .7 && m < 2.6 && v > .77 && v < .83) ? 1 : 0; c -= patch * 0.055;
      const ck = crack(u + G.tfbm(u, v * 3, 24, 3, 35) * .07, v * 3, 3, 31, 0.006) * G.smooth(.08, .24, G.tfbm(u, v * 3, 6, 3, 44)); c -= ck * 0.10;
      let r = c, g = c * 0.985, b = c * 0.965, h = grain * 0.5 + g2 * 0.5 - ck * .8;
      // dhool kinare par
      const dust = G.smooth(3.0, 3.9, am + edgeN(u, v) * .8);
      r = G.lerp(r, 0.44, dust * .8); g = G.lerp(g, 0.37, dust * .8); b = G.lerp(b, 0.275, dust * .8);
      // safed lines (thodi ghisi hui)
      const wear = G.smooth(-0.34, 0.02, G.tfbm(u, v * 3, 40, 4, 61) + (grain - .5) * .3);
      const dash = (v * TILE) % 8, sm = (a, b, q) => G.smooth(a, b, q);
      let line = sm(.075, .055, Math.abs(m)) * sm(0, .05, dash) * sm(3.05, 3.0, dash);
      line = Math.max(line, sm(.07, .05, Math.abs(am - 3.18)));
      line *= wear * 0.92;
      r = G.lerp(r, 0.80, line); g = G.lerp(g, 0.79, line); b = G.lerp(b, 0.74, line); h += line * 0.3;
      o[0] = r; o[1] = g; o[2] = b; o[3] = h;
    }, 0.55, alpha);
    const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughness: 0.86, metalness: 0, transparent: true, normalScale: new THREE.Vector2(.9, .9) });
    return G.patch(m, {
      fReplace: [['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor -= 0.12*smoothstep(.25,.1,diffuseColor.r);']]
    });
  };

  // ---------- Sadak ki lambai (line ke nishaan jode rakhne ke liye) ----------
  const arc = new Map([[0, 0]]);
  function arcAt(i, L) {
    if (arc.has(i)) return arc.get(i);
    const step = i > 0 ? 1 : -1; let k = i; while (!arc.has(k)) k -= step;
    while (k !== i) {
      let len = 0, N = 48, z0 = -k * L, px = G.roadX(z0), py = G.roadY(z0);
      for (let j = 1; j <= N; j++) { const z = z0 - step * j * L / N, x = G.roadX(z), y = G.roadY(z); len += Math.hypot(x - px, y - py, L / N); px = x; py = y; }
      arc.set(k + step, arc.get(k) + step * len); k += step;
    }
    return arc.get(i);
  }
  G.arcAt = arcAt;

  // ek tukde ki road mesh. i = chunk number, L = lambai
  const COLS = [-4.2, -3.5, -1.75, 0, 1.75, 3.5, 4.2];
  G.buildRoadGeometry = function (i, L) {
    const N = 48, pos = [], uv = [], nor = [], idx = [], z0 = -i * L; let a = arcAt(i, L) % TILE, px, py;
    for (let j = 0; j <= N; j++) {
      const z = z0 - j * L / N, r = G.rowInfo(z), dy = (G.roadY(z + 1) - G.roadY(z - 1)) / 2;
      if (j) a += Math.hypot(r.x - px, r.y - py, L / N); px = r.x; py = r.y;
      const nn = 1 / Math.hypot(1, dy);
      COLS.forEach((o, c) => {
        pos.push(r.x + o * r.q, r.y + 0.05 - 0.004 * o * o - (Math.abs(o) > 4 ? .02 : 0), -j * L / N);
        uv.push(o / 8.4 + 0.5, (a - o * r.s / r.q) / TILE); nor.push(o * .008, nn, -dy * nn);
        if (j < N && c < COLS.length - 1) { const k = j * COLS.length + c; idx.push(k, k + 1, k + COLS.length, k + 1, k + COLS.length + 1, k + COLS.length); }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  };
})();
