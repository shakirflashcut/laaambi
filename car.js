/* ============================================================
   car.js  —  Gaadi (poori code se bani hui, apna original design)
   Body ek smooth 3D aakaar (SDF) se banti hai, phir us par sheeshe,
   lights, grille, gap-lines chipkaye jaate hain.
   Apna .glb model lagana ho to config.js me carModel likho.
   Gaadi ka aage ka hissa -Z ki taraf hai.
   ============================================================ */
(function () {
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const AX_F = -1.14, AX_R = 1.22, WR = 0.287, TRACK = 0.665, ARCH = 0.345;
  G.CAR = { AX_F, AX_R, WR, TRACK, base: AX_R - AX_F };

  // ---------- 2D outline -> smooth distance table ----------
  function outline(pts, n) { return new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], 0)), true, 'centripetal').getSpacedPoints(n).slice(0, n).map(p => [p.x, p.y]); }
  function table(pts, x0, x1, y0, y1) {
    const P = outline(pts, 360), h = 0.016, nx = Math.ceil((x1 - x0) / h) + 4, ny = Math.ceil((y1 - y0) / h) + 4, T = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i - 1) * h, y = y0 + (j - 1) * h; let d = 1e9, s = 1;
      for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
        const vi = P[a], vj = P[b], ex = vj[0] - vi[0], ey = vj[1] - vi[1], wx = x - vi[0], wy = y - vi[1], t = G.clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t;
        d = Math.min(d, bx * bx + by * by); const c1 = y >= vi[1], c2 = y < vj[1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
      }
      T[j * nx + i] = s * Math.sqrt(d);
    }
    const w = (t, o) => { const a = 1 - t; o[0] = a * a * a / 6; o[1] = (3 * t * t * t - 6 * t * t + 4) / 6; o[2] = (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6; o[3] = t * t * t / 6; }, wx = [0, 0, 0, 0], wy = [0, 0, 0, 0];
    return (x, y) => { // B-spline: bilkul chikni satah
      const fx = G.clamp((x - x0) / h + 1, 1, nx - 3.001), fy = G.clamp((y - y0) / h + 1, 1, ny - 3.001), i = fx | 0, j = fy | 0; w(fx - i, wx); w(fy - j, wy); let r = 0;
      for (let b = 0; b < 4; b++) { const k = (j + b - 1) * nx + i - 1; r += wy[b] * (wx[0] * T[k] + wx[1] * T[k + 1] + wx[2] * T[k + 2] + wx[3] * T[k + 3]); } return r;
    };
  }
  const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
  const gs = (v, c, w) => { const t = (v - c) / w; return Math.exp(-t * t); };

  let side, plan, front;
  function prepare() {
    side = table([[-1.60, .20], [-1.715, .25], [-1.765, .38], [-1.765, .55], [-1.735, .72], [-1.66, .845], [-1.45, .915], [-1.15, .965], [-.86, 1.015], [-.70, 1.105], [-.42, 1.30], [-.16, 1.435], [.10, 1.487], [.50, 1.505], [.95, 1.49], [1.30, 1.455], [1.47, 1.405], [1.565, 1.24], [1.665, 1.03], [1.715, .90], [1.735, .74], [1.775, .58], [1.775, .36], [1.72, .25], [1.58, .21], [.6, .19], [-.6, .19]], -2.1, 2.1, 0, 1.75);
    plan = table([[-.6, -1.80], [0, -1.80], [.36, -1.775], [.56, -1.70], [.675, -1.56], [.735, -1.30], [.752, -.9], [.757, 0], [.757, .8], [.748, 1.25], [.72, 1.53], [.635, 1.70], [.45, 1.78], [.2, 1.80], [-.6, 1.80], [-1.2, 0]], -1.3, 1.1, -2.1, 2.1);
    front = table([[-.6, .17], [.5, .17], [.665, .20], [.725, .28], [.748, .42], [.756, .58], [.750, .74], [.732, .87], [.700, .965], [.655, 1.08], [.60, 1.24], [.548, 1.375], [.47, 1.46], [.33, 1.50], [0, 1.52], [-.6, 1.52], [-.9, .8]], -1, 1.1, 0, 1.85);
  }
  function body(x, y, z) {
    const a = Math.abs(x), q = (a / .7) * (a / .7), hi = G.smooth(.95, 1.12, y);
    const fr = 1 - G.smooth(-.9, .1, z), re = G.smooth(.9, 1.6, z);
    let d = smax(side(z - q * (.085 * fr * hi - .05 * re * hi) * 1, y + .042 * q), front(a, y), .085); d = smax(d, plan(a, z), .10);
    if (a > .4) {
      const wf = Math.hypot(z - AX_F, y - WR), wr = Math.hypot(z - AX_R, y - WR);
      d -= .020 * (gs(wf, .385, .085) + gs(wr, .385, .085)) * G.smooth(.5, .66, a) * (1 - G.smooth(.72, .86, y));   // fender
      const mid = G.smooth(-.95, -.55, z) * (1 - G.smooth(.72, 1.05, z));
      d += .020 * gs(y, .50, .13) * mid - .010 * gs(y, .30, .05) * mid;                                         // darwaze ka kataav
      d -= .007 * gs(y, .835 + z * .012, .022) * G.smooth(-1.5, -1.2, z) * (1 - G.smooth(1.35, 1.6, z));           // character line
    }
    d += .011 * G.smooth(.05, .5, a) * gs(a, .50, .05) * G.smooth(.86, .93, y) * (1 - G.smooth(-1.0, -.85, z)) * G.smooth(-1.62, -1.45, z); // bonnet crease
    d += .016 * gs(y, .61, .075) * (1 - G.smooth(.36, .46, a)) * G.smooth(1.55, 1.7, z);                              // number plate ki jagah
    return d;
  }
  function full(x, y, z) {
    let d = body(x, y, z); const a = Math.abs(x);
    if (a > .36) { const w = Math.min(Math.hypot(z - AX_F, y - WR - .005), Math.hypot(z - AX_R, y - WR - .005)) - ARCH; d = Math.max(d, -Math.max(w, .44 - a)); }
    return d;
  }
  function grad(f, x, y, z, o) { const e = .005; return (o || new V3()).set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); }

  // ---------- Body mesh (surface nets) ----------
  function meshBody() {
    const h = .021, x0 = -.86, y0 = .10, z0 = -1.90, B = 6, nx = 84, ny = 72, nz = 186, D = new Float32Array(nx * ny * nz), id = (i, j, k) => (k * ny + j) * nx + i;
    for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let a = 0; a < nx; a += B) {
      const m = full(x0 + (a + B / 2) * h, y0 + (b + B / 2) * h, z0 + (c + B / 2) * h), act = Math.abs(m) < B * h * 1.5;
      for (let k = c; k < Math.min(c + B, nz); k++) for (let j = b; j < Math.min(b + B, ny); j++) for (let i = a; i < Math.min(a + B, nx); i++) D[id(i, j, k)] = act ? full(x0 + i * h, y0 + j * h, z0 + k * h) : m;
    }
    const pos = [], nor = [], idx = [], VI = new Int32Array(nx * ny * nz).fill(-1), g = new V3(), cs = [0, 0, 0, 0, 0, 0, 0, 0];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0; for (let c = 0; c < 8; c++) { cs[c] = D[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (cs[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue; let sx = 0, sy = 0, sz = 0, n = 0;
      for (const e of E) { const a = cs[e[0]], b = cs[e[1]]; if ((a < 0) === (b < 0)) continue; const t = a / (a - b); sx += (e[0] & 1) + t * ((e[1] & 1) - (e[0] & 1)); sy += (e[0] >> 1 & 1) + t * ((e[1] >> 1 & 1) - (e[0] >> 1 & 1)); sz += (e[0] >> 2) + t * ((e[1] >> 2) - (e[0] >> 2)); n++; }
      let x = x0 + (i + sx / n) * h, y = y0 + (j + sy / n) * h, z = z0 + (k + sz / n) * h;
      for (let r = 0; r < 2; r++) { const d = full(x, y, z); grad(full, x, y, z, g); const s = G.clamp(d, -.01, .01); x -= g.x * s; y -= g.y * s; z -= g.z * s; }
      grad(full, x, y, z, g); VI[id(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(g.x, g.y, g.z);
    }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = D[id(i, j, k)] < 0;
      if (s !== D[id(i + 1, j, k)] < 0) quad(VI[id(i, j - 1, k - 1)], VI[id(i, j, k - 1)], VI[id(i, j, k)], VI[id(i, j - 1, k)], s);
      if (s !== D[id(i, j + 1, k)] < 0) quad(VI[id(i - 1, j, k - 1)], VI[id(i - 1, j, k)], VI[id(i, j, k)], VI[id(i, j, k - 1)], s);
      if (s !== D[id(i, j, k + 1)] < 0) quad(VI[id(i - 1, j - 1, k)], VI[id(i, j - 1, k)], VI[id(i, j, k)], VI[id(i - 1, j, k)], s);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); return geo;
  }

  // ---------- Body par cheezein chipkana ----------
  // view: 'S' side (u=z,v=y), 'F' aage, 'B' peeche (u=x,v=y), 'T' upar (u=x,v=z)
  function project(view, u, v, sg, off, out) {
    let p = out || new V3(), t = 0, d, o, dir;
    if (view === 'S') { o = [sg * 1.0, v, u]; dir = [-sg, 0, 0]; } else if (view === 'F') { o = [u, v, -2.0]; dir = [0, 0, 1]; } else if (view === 'B') { o = [u, v, 2.0]; dir = [0, 0, -1]; } else { o = [u, 1.75, v]; dir = [0, -1, 0]; }
    for (let i = 0; i < 90; i++) { d = body(o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t); if (d < .0002 || t > 2) break; t += d * .7; }
    p.set(o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t); const n = grad(body, p.x, p.y, p.z); p.addScaledVector(n, off); p.n = n; return p;
  }
  const round = (pts, r) => { // kone gol karna
    const o = [], N = pts.length;
    for (let i = 0; i < N; i++) { const p = pts[i], a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], rr = p[2] === undefined ? r : p[2], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(rr, la * .48, lb * .48), A = [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k], C = [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k]; for (let s = 0; s <= 6; s++) { const t = s / 6, q = 1 - t; o.push([q * q * A[0] + 2 * q * t * p[0] + t * t * C[0], q * q * A[1] + 2 * q * t * p[1] + t * t * C[1]]); } } return o;
  };
  const mir = pts => pts.map(p => [-p[0], p[1], p[2]]).reverse();
  const circ = (x, y, r, n) => Array.from({ length: n || 28 }, (_, i) => [x + Math.cos(i / (n || 28) * 6.28318) * r, y + Math.sin(i / (n || 28) * 6.28318) * r]);

  function patch(view, pts, off, o) {
    o = o || {}; const sg = o.side || 1, mx = o.max || .05; let C = [];
    pts.forEach((p, i) => { const b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - p[0], b[1] - p[1]), n = Math.max(1, Math.ceil(l / mx)); for (let k = 0; k < n; k++) C.push(new V2(p[0] + (b[0] - p[0]) * k / n, p[1] + (b[1] - p[1]) * k / n)); });
    if (THREE.ShapeUtils.area(C) < 0) C.reverse();
    const P = C.slice(); let T = THREE.ShapeUtils.triangulateShape(C, []);
    for (let pass = 0; pass < 7; pass++) {
      const mid = new Map(), m = (a, b) => { const A = P[a], B = P[b]; if (Math.hypot(A.x - B.x, A.y - B.y) <= mx * 1.5) return -1; const k = a < b ? a + '_' + b : b + '_' + a; if (!mid.has(k)) { mid.set(k, P.length); P.push(new V2((A.x + B.x) / 2, (A.y + B.y) / 2)); } return mid.get(k); }, N = [];
      for (const t of T) { const [a, b, c] = t, x = m(a, b), y = m(b, c), z = m(c, a), n = (x >= 0) + (y >= 0) + (z >= 0);
        if (!n) N.push(t); else if (n === 3) N.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
        else if (n === 1) x >= 0 ? N.push([a, x, c], [x, b, c]) : y >= 0 ? N.push([a, b, y], [a, y, c]) : N.push([a, b, z], [z, b, c]);
        else if (x < 0) N.push([a, b, y], [a, y, z], [z, y, c]); else if (y < 0) N.push([a, x, z], [x, b, c], [x, c, z]); else N.push([a, x, y], [x, b, y], [a, y, c]); }
      if (N.length === T.length) break; T = N;
    }
    const pos = [], nor = [], uv = [], idx = []; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; P.forEach(p => { u0 = Math.min(u0, p.x); u1 = Math.max(u1, p.x); v0 = Math.min(v0, p.y); v1 = Math.max(v1, p.y); });
    const q = new V3(); P.forEach(p => { project(view, p.x, p.y, sg, off, q); pos.push(q.x, q.y, q.z); nor.push(q.n.x, q.n.y, q.n.z); uv.push((p.x - u0) / (u1 - u0), (p.y - v0) / (v1 - v0)); });
    const a = new V3(), b = new V3(), c = new V3(), n = new V3();
    const tri = (i, j, k) => { a.fromArray(pos, i * 3); b.fromArray(pos, j * 3).sub(a); c.fromArray(pos, k * 3).sub(a); n.fromArray(nor, i * 3); b.cross(c).dot(n) > 0 ? idx.push(i, j, k) : idx.push(i, k, j); };
    T.forEach(t => tri(t[0], t[1], t[2]));
    if (o.skirt) { const M = C.length, s0 = pos.length / 3, cx = C.reduce((s, p) => s + p.x, 0) / M, cy = C.reduce((s, p) => s + p.y, 0) / M; // motai dene ke liye kinara
      for (let i = 0; i <= M; i++) { const k = i % M; project(view, C[k].x, C[k].y, sg, -.004, q); a.fromArray(pos, k * 3); const nx = C[(k + 1) % M], pv = C[(k + M - 1) % M], tx = nx.x - pv.x, ty = nx.y - pv.y; n.set(0, 0, 0); const ox = ty, oy = -tx; if (view === 'S') n.set(0, oy, ox); else if (view === 'T') n.set(ox, 0, oy); else n.set(ox, oy, 0); n.normalize().addScaledVector(q.n, .5).normalize(); pos.push(a.x, a.y, a.z, q.x, q.y, q.z); nor.push(n.x, n.y, n.z, n.x, n.y, n.z); uv.push(0, 0, 0, 0); }
      for (let i = 0; i < M; i++) { const k = s0 + i * 2; tri(k, k + 1, k + 2); tri(k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  // patli line (darwaze ke gap waghera)
  function line(view, pts, w, off, o) {
    o = o || {}; const C = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], 0)), !!o.closed, 'centripetal'), N = Math.ceil(C.getLength() / .025), S = C.getSpacedPoints(N), L = [], R = [];
    S.forEach((p, i) => { const a = S[Math.max(i - 1, 0)], b = S[Math.min(i + 1, N)], d = Math.hypot(b.x - a.x, b.y - a.y), nx = -(b.y - a.y) / d * w / 2, ny = (b.x - a.x) / d * w / 2; L.push([p.x + nx, p.y + ny]); R.push([p.x - nx, p.y - ny]); });
    const pos = [], nor = [], idx = [], uv = [], q = new V3(); for (let i = 0; i <= N; i++) for (const p of [L[i], R[i]]) { project(view, p[0], p[1], o.side || 1, off, q); pos.push(q.x, q.y, q.z); nor.push(q.n.x, q.n.y, q.n.z); uv.push(0, 0); }
    for (let i = 0; i < N; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }

  // ---------- Materials ----------
  function materials() {
    const P = o => G.patch(new THREE.MeshPhysicalMaterial(o)), S = o => G.patch(new THREE.MeshStandardMaterial(o));
    const paint = G.patch(new THREE.MeshPhysicalMaterial({ color: CONFIG.carColor, metalness: .28, roughness: .40, clearcoat: 1, clearcoatRoughness: .035, envMapIntensity: 1.15 }), {
      vPars: 'varying vec3 vO;\n', vEnd: 'vO=position;', fPars: 'varying vec3 vO; float pl,bk;\n',
      fReplace: [['#include <color_fragment>', `#include <color_fragment>
        float ax=abs(vO.x), aw=min(length(vO.zy-vec2(${AX_F.toFixed(3)},${(WR + .005).toFixed(3)})),length(vO.zy-vec2(${AX_R.toFixed(3)},${(WR + .005).toFixed(3)})));
        float fw=fwidth(vO.y)+.0005; pl=smoothstep(.272+fw,.272-fw,vO.y);
        pl=max(pl,step(ax,.40)*step(vO.y,.3)); pl=max(pl,smoothstep(${(ARCH + .004).toFixed(3)},${(ARCH + .001).toFixed(3)},aw)*step(.30,ax));
        bk=smoothstep(-fw,fw,vO.y-(1.398-.03*vO.z))*(1.-pl);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0045),bk); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),pl);`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.5,bk),.72,pl);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*(1.-pl)*(1.-bk);'],
      ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat*=(1.-pl)*(1.-bk*.72);']]
    });
    return {
      paint, glass: P({ color: 0x05080a, roughness: .03, metalness: 0, clearcoat: 1, clearcoatRoughness: .01, envMapIntensity: 1.5, ior: 1.7 }),
      gloss: P({ color: 0x040404, roughness: .16, clearcoat: 1, clearcoatRoughness: .04 }), plastic: S({ color: 0x0d0d0e, roughness: .68 }), gap: S({ color: 0x010101, roughness: 1, envMapIntensity: 0 }),
      chrome: S({ color: 0xdfe3e6, roughness: .12, metalness: 1 }), alloy: S({ color: 0xa9adb1, roughness: .28, metalness: .95 }), rim: S({ color: 0x17181a, roughness: .42, metalness: .8 }), disc: S({ color: 0x77797b, roughness: .35, metalness: .9 }),
      rubber: S({ color: 0x0c0c0d, roughness: .88 }), head: P({ color: 0xcfd8de, roughness: .12, metalness: .75, clearcoat: 1, emissive: 0xfff4de, emissiveIntensity: 0 }), drl: S({ color: 0xffffff, emissive: 0xf2f7ff, emissiveIntensity: 2.2, roughness: .3 }),
      amber: P({ color: 0xb84a05, roughness: .2, clearcoat: 1, emissive: 0xff7a10, emissiveIntensity: .05 }), tail: P({ color: 0x380104, roughness: .14, clearcoat: 1, clearcoatRoughness: .02, emissive: 0xff0a0a, emissiveIntensity: .12 }), led: S({ color: 0x8a0508, emissive: 0xff1410, emissiveIntensity: .9, roughness: .3 }),
      brake: S({ color: 0x5a0305, emissive: 0xff1208, emissiveIntensity: 0, roughness: .3 }), reverse: P({ color: 0xc9cfd2, roughness: .15, metalness: .5, clearcoat: 1 }), silver: S({ color: 0x8d9194, roughness: .38, metalness: .7 })
    };
  }

  function wheel(M) {
    const g = new THREE.Group(), add = (geo, m, rx) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; }, W = .168, lathe = (p, n) => new THREE.LatheGeometry(p.map(q => new V2(q[0], q[1])), n || 64).rotateZ(-Math.PI / 2);
    // tyre (tread pattern texture ke saath)
    const tread = G.makeTexture(256, 256, (u, v, o) => { const c = Math.abs(v - .5) * 2, zig = Math.abs(((u * 1 + c * .12) * 1 % 1) - .5); let h = 1; if (Math.abs(c - .12) < .035 || Math.abs(c - .48) < .035) h = 0; if (c > .52 && c < .97 && zig < .08) h = 0; if (c < .46 && c > .16 && zig > .46) h = .2; o[0] = o[1] = o[2] = .30 + h * .3; o[3] = h * 3; }, 1.6);
    [tread.map, tread.normal].forEach(t => t.repeat.set(46, 1));
    const R = WR, h = W / 2; add(lathe([[.196, -h * .82], [.215, -h * .97], [.245, -h * 1.02], [.268, -h * .96], [R - .007, -h * .86], [R - .001, -h * .70]]), M.rubber); add(lathe([[R - .001, h * .70], [R - .007, h * .86], [.268, h * .96], [.245, h * 1.02], [.215, h * .97], [.196, h * .82]]), M.rubber);
    add(lathe([[R - .001, -h * .72], [R, -h * .4], [R, 0], [R, h * .4], [R - .001, h * .72]], 72), G.patch(new THREE.MeshStandardMaterial({ color: 0x2a2a2c, map: tread.map, normalMap: tread.normal, roughness: .9 })));
    add(lathe([[.198, h * .84], [.203, h * .90], [.197, h * .93], [.186, h * .84], [.180, h * .5], [.176, -h * .8]]), M.alloy); add(lathe([[.182, h * .6], [.176, 0], [.18, -h * .84]]), M.rim);
    // paanch jodi spokes
    const sh = new THREE.Shape(); sh.moveTo(.030, -.027); sh.lineTo(.100, -.017); sh.lineTo(.188, -.036); sh.lineTo(.190, -.016); sh.lineTo(.118, -.002); sh.lineTo(.118, .002); sh.lineTo(.190, .016); sh.lineTo(.188, .036); sh.lineTo(.100, .017); sh.lineTo(.030, .027);
    const sp = new THREE.ExtrudeGeometry(sh, { depth: .016, bevelEnabled: true, bevelSize: .004, bevelThickness: .005, bevelSegments: 2 }); { const p = sp.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); p.setZ(i, p.getZ(i) + .014 * Math.sin(r / .19 * 3.1) - .006); } sp.computeVertexNormals(); }
    add(THREE.mergeGeometries([0, 1, 2, 3, 4].map(i => sp.clone().rotateZ(i * 1.25664))).rotateY(Math.PI / 2).translate(h * .62, 0, 0), M.alloy);
    add(lathe([[0, h * .98], [.026, h * .97], [.034, h * .90], [.040, h * .6], [.05, h * .3]], 32), M.alloy); add(new THREE.CylinderGeometry(.021, .021, .004, 24).rotateZ(Math.PI / 2).translate(h * .99, 0, 0), M.gloss);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .4; add(new THREE.CylinderGeometry(.0055, .0055, .012, 6).rotateZ(Math.PI / 2).translate(h * .93, Math.cos(a) * .029, Math.sin(a) * .029), M.disc); }
    add(new THREE.CylinderGeometry(.122, .122, .012, 40).rotateZ(Math.PI / 2).translate(h * .1, 0, 0), M.disc); return g;
  }

  function buildOwnCar() {
    prepare(); const M = materials(), car = new THREE.Group(), byMat = new Map();
    const put = (g, m) => { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!byMat.has(m)) byMat.set(m, []); byMat.get(m).push(g); };
    const both = (view, pts, off, m, o) => { if (view === 'S') for (const s of [1, -1]) put(patch('S', pts, off, Object.assign({ side: s }, o)), m); else { put(patch(view, pts, off, o), m); put(patch(view, mir(pts), off, o), m); } };
    const gapS = (pts, w) => { for (const s of [1, -1]) put(line('S', pts, w || .007, .0022, { side: s }), M.gap); };
    const bm = new THREE.Mesh(meshBody(), M.paint); bm.castShadow = bm.receiveShadow = true; car.add(bm);

    // --- sheeshe ---
    const ws = [[-.625, 1.040, .05], [.625, 1.040, .05], [.515, 1.405, .05], [-.515, 1.405, .05]]; put(patch('F', round([[-.648, 1.022, .05], [.648, 1.022, .05], [.535, 1.424, .05], [-.535, 1.424, .05]], .05), .0022), M.gloss); put(patch('F', round(ws, .06), .0042), M.glass);
    put(patch('B', round([[-.590, .992, .06], [.590, .992, .06], [.520, 1.385, .05], [-.520, 1.385, .05]], .06), .0022), M.gloss); put(patch('B', round([[-.565, 1.012, .05], [.565, 1.012, .05], [.497, 1.362, .05], [-.497, 1.362, .05]], .05), .0042), M.glass);
    both('S', round([[-.735, .985, .03], [-.30, 1.285, .1], [-.10, 1.372, .1], [.35, 1.392, .1], [1.00, 1.372, .09], [1.235, 1.075, .07], [1.10, .990, .06]], .05), .0022, M.gloss);
    both('S', round([[-.560, 1.000, .03], [-.205, 1.275, .08], [-.06, 1.350, .08], [.245, 1.368, .03], [.265, 1.000, .03]], .03), .0044, M.glass); both('S', round([[.330, 1.000, .03], [.312, 1.368, .03], [.955, 1.350, .08], [1.115, 1.110, .07], [1.02, 1.003, .05]], .03), .0044, M.glass);
    both('S', round([[-.695, .998, .01], [-.60, 1.000, .01], [-.47, 1.110, .01], [-.50, 1.118, .01]], .01), .0044, M.glass);

    // --- darwaze, bonnet, dikki ke gap ---
    gapS([[-.665, .985], [-.715, .86], [-.735, .66], [-.72, .44], [-.685, .325], [-.60, .30]]); gapS([[-.60, .30], [-.2, .296], [.25, .298], [.62, .305]]); gapS([[.292, .995], [.305, .80], [.308, .55], [.29, .30]]);
    gapS([[1.16, 1.02], [1.11, .88], [.99, .71], [.865, .55], [.795, .40], [.73, .325], [.62, .305]]); gapS([[-.735, .84], [-1.10, .842], [-1.44, .815]], .006); gapS([[1.30, .58], [1.48, .56], [1.66, .60]], .006); gapS([[-1.44, .50], [-1.56, .56], [-1.66, .60]], .006);
    for (const s of [1, -1]) { put(line('S', circ(1.335, .80, .062, 24), .005, .0022, { side: s, closed: true }), M.gap); }
    put(line('T', [[-.615, -.86], [-.625, -1.15], [-.60, -1.42], [-.50, -1.60], [-.25, -1.672], [0, -1.69], [.25, -1.672], [.50, -1.60], [.60, -1.42], [.625, -1.15], [.615, -.86]], .007, .0022), M.gap);
    put(line('B', [[-.60, .985], [-.535, .80], [-.525, .60], [-.50, .505], [-.3, .49], [0, .488], [.3, .49], [.50, .505], [.525, .60], [.535, .80], [.60, .985]], .007, .0022), M.gap);

    // --- pahiye ke upar kaali cladding ---
    for (const c of [AX_F, AX_R]) for (const s of [1, -1]) { const a = [], b = []; for (let i = 0; i <= 26; i++) { const t = -.14 + i / 26 * (Math.PI + .28), y = WR + .005 + Math.sin(t) * (ARCH - .004), y2 = WR + .005 + Math.sin(t) * (ARCH + .034); a.push([c + Math.cos(t) * (ARCH - .004), Math.max(y, .215)]); b.push([c + Math.cos(t) * (ARCH + .034), Math.max(y2, .215)]); } put(patch('S', a.concat(b.reverse()), .0085, { side: s, skirt: true, max: .035 }), M.plastic); }
    both('S', round([[-.63, .345, .01], [.72, .352, .01], [.70, .405, .02], [-.655, .395, .02]], .012), .012, M.plastic, { skirt: true }); both('S', round([[-.60, .362, .004], [.66, .368, .004], [.66, .374, .004], [-.60, .368, .004]], .003), .0135, M.chrome);

    // --- aage ---
    put(patch('F', round([[-.70, .655, .05], [-.42, .628, .03], [.42, .628, .03], [.70, .655, .05], [.69, .770, .05], [.40, .745, .03], [-.40, .745, .03], [-.69, .770, .05]], .03), .0035, { max: .035 }), M.gloss);
    for (let i = 0; i < 3; i++) put(patch('F', round([[-.37, .652 + i * .026, .004], [.37, .652 + i * .026, .004], [.37, .661 + i * .026, .004], [-.37, .661 + i * .026, .004]], .004), .009, { skirt: true }), M.plastic);
    put(patch('F', round([[-.40, .742, .004], [.40, .742, .004], [.68, .768, .004], [.68, .777, .004], [.40, .752, .004], [-.40, .752, .004], [-.68, .777, .004], [-.68, .768, .004]], .004), .008, { skirt: true, max: .03 }), M.chrome);
    both('F', circ(.475, .695, .036), .006, M.head, { max: .02 }); both('F', circ(.573, .702, .034), .006, M.head, { max: .02 });
    for (const c of [[.475, .695, .036], [.573, .702, .034]]) for (const s of [1, -1]) put(line('F', circ(c[0] * s, c[1], c[2] + .004, 30), .006, .0075, { closed: true }), M.chrome);
    for (const s of [1, -1]) put(line('F', [[.425 * s, .645], [.53 * s, .650], [.625 * s, .662], [.668 * s, .690], [.672 * s, .745]], .011, .0078), M.drl);
    both('F', round([[.628, .690, .01], [.652, .698, .01], [.652, .742, .01], [.624, .735, .01]], .01), .0062, M.amber);
    put(patch('F', round([[-.47, .300, .05], [.47, .300, .05], [.535, .445, .05], [-.535, .445, .05]], .04), .0035), M.gap);
    for (let i = 0; i < 5; i++) { const y = .318 + i * .0265, w = .455 + i * .0135; put(patch('F', round([[-w, y, .003], [w, y, .003], [w, y + .010, .003], [-w, y + .010, .003]], .003), .008, { skirt: true }), M.plastic); }
    both('F', round([[.575, .335, .03], [.655, .36, .03], [.672, .485, .03], [.60, .470, .03]], .03), .0038, M.gloss, { max: .03 }); both('F', circ(.622, .412, .027), .0068, M.head, { max: .02 });
    put(patch('F', round([[-.44, .225, .015], [.44, .225, .015], [.50, .275, .02], [-.50, .275, .02]], .015), .010, { skirt: true }), M.silver);

    // --- peeche ---
    both('B', round([[.545, .740, .03], [.690, .760, .03], [.672, .985, .03], [.610, 1.005, .03], [.600, .86, .02], [.540, .84, .02]], .03), .006, M.tail, { skirt: true, max: .03 });
    for (const s of [1, -1]) put(line('B', [[.655 * s, .785], [.648 * s, .87], [.637 * s, .965]], .017, .0085), M.led); both('B', round([[.560, .760, .01], [.622, .768, .01], [.620, .800, .01], [.558, .795, .01]], .01), .0082, M.reverse, { max: .03 });
    both('B', round([[.560, .808, .01], [.619, .812, .01], [.617, .840, .01], [.557, .836, .01]], .01), .0082, M.brake, { max: .03 });
    put(patch('B', round([[-.53, .800, .008], [.53, .800, .008], [.53, .833, .008], [-.53, .833, .008]], .008), .005, { skirt: true }), M.gloss); put(patch('B', round([[-.52, .813, .003], [.52, .813, .003], [.52, .820, .003], [-.52, .820, .003]], .003), .0065), M.led);
    put(patch('B', round([[-.62, .225, .03], [.62, .225, .03], [.60, .375, .04], [.42, .405, .04], [-.42, .405, .04], [-.60, .375, .04]], .03), .007, { skirt: true }), M.plastic); put(patch('B', round([[-.30, .228, .01], [.30, .228, .01], [.34, .272, .01], [-.34, .272, .01]], .01), .012, { skirt: true }), M.silver);
    both('B', round([[.47, .425, .008], [.62, .432, .008], [.62, .452, .008], [.47, .445, .008]], .008), .004, M.tail); put(patch('B', round([[-.10, .690, .01], [.10, .690, .01], [.10, .712, .01], [-.10, .712, .01]], .01), .010, { skirt: true }), M.chrome);

    // --- number plate ---
    const pt = G.canvasTexture(512, 128, (x, w, h) => { x.fillStyle = '#f3f3ef'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#121212'; x.font = 'bold 84px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(CONFIG.plateText, w / 2, h / 2 + 5, w - 46); });
    const pm = G.patch(new THREE.MeshStandardMaterial({ map: pt, roughness: .45 })), pg = new THREE.BoxGeometry(.43, .105, .008);
    for (const f of [1, -1]) { const y = f > 0 ? .525 : .612, p = project(f > 0 ? 'F' : 'B', 0, y, 1, .012), m = new THREE.Mesh(pg, pm); m.position.copy(p); if (f > 0) m.rotation.y = Math.PI; m.rotation.x = (f > 0 ? 1 : -1) * Math.asin(G.clamp(p.n.y, -.3, .3)); car.add(m); }

    // --- side mirror, handle, wiper, antenna, spoiler, silencer ---
    for (const s of [1, -1]) {
      const mg = new THREE.SphereGeometry(1, 28, 20); { const p = mg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = v => Math.sign(v) * Math.pow(Math.abs(v), .72); x = f(x) * .088; y = f(y) * .060; z = z > 0 ? Math.min(f(z) * .05, .022) : f(z) * .062; p.setXYZ(i, x, y, z); } mg.computeVertexNormals(); }
      mg.rotateY(s * -.12).translate(s * .815, 1.035, -.545); put(mg, M.paint2 || (M.paint2 = G.patch(new THREE.MeshPhysicalMaterial({ color: CONFIG.carColor, metalness: .28, roughness: .4, clearcoat: 1, clearcoatRoughness: .035 }))));
      put(new THREE.BoxGeometry(.13, .085, .003).rotateY(s * -.12).translate(s * .815, 1.035, -.5205), M.chrome); put(new THREE.BoxGeometry(.11, .03, .05).rotateZ(s * .35).translate(s * .715, 1.0, -.545), M.plastic);
      for (const z of [.13, .90]) { const p = project('S', z, .868, s, .012); put(new THREE.CapsuleGeometry(.0125, .135, 6, 14).rotateX(Math.PI / 2).scale(.8, 1, 1).translate(p.x + s * .008, p.y, p.z), M.paint2); put(patch('S', round([[z - .055, .846, .02], [z + .055, .846, .02], [z + .055, .892, .02], [z - .055, .892, .02]], .022), .002, { side: s }), M.gap); }
    }
    for (const w of [[[.02, 1.045], [-.20, 1.062], [-.50, 1.085]], [[.52, 1.045], [.30, 1.062], [.06, 1.085]]]) put(line('F', w, .016, .014), M.plastic); put(line('B', [[0, 1.02], [.14, 1.035], [.34, 1.055]], .015, .014), M.plastic);
    { const sh = new THREE.Shape(); sh.moveTo(-.07, 0); sh.quadraticCurveTo(.02, .012, .06, .07); sh.lineTo(.075, .07); sh.lineTo(.08, 0); const f = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 3 }); const p = project('T', 0, 1.12, 1, -.006); f.translate(0, 0, -.006).rotateY(-Math.PI / 2).translate(0, p.y, 1.12); put(f, M.gloss); }
    { const pr = new THREE.Shape(); pr.moveTo(0, 0); pr.lineTo(.17, -.022); pr.lineTo(.168, -.040); pr.lineTo(0, -.03); const N = 30, pos = [], nor = [], uv = [], ix = [], sec = [[0, .012], [.09, .006], [.165, -.018], [.168, -.034], [.05, -.03]]; for (let i = 0; i <= N; i++) { const x = (i / N - .5) * 1.03, q = Math.pow(Math.abs(x) / .515, 3), y = project('T', x, 1.36, 1, 0).y; sec.forEach((c, k) => { pos.push(x, y + c[1] - q * .012, 1.36 + c[0] * (1 - q * .28)); nor.push(0, k < 2 ? 1 : k === 4 ? -1 : .2, k >= 2 && k < 4 ? 1 : .1); uv.push(0, 0); if (i < N && k < 4) { const a = i * 5 + k; ix.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); M.gloss2 = G.patch(new THREE.MeshPhysicalMaterial({ color: 0x040404, roughness: .16, clearcoat: 1, side: THREE.DoubleSide })); put(g, M.gloss2); put(new THREE.BoxGeometry(.26, .012, .01).translate(0, project('T', 0, 1.36, 1, 0).y - .028, 1.522), M.brake); }
    put(new THREE.CylinderGeometry(.024, .024, .12, 20, 1, true).rotateX(Math.PI / 2).translate(.42, .205, 1.74), M.chrome); put(new THREE.CylinderGeometry(.021, .021, .005, 20).rotateX(Math.PI / 2).translate(.42, .205, 1.72), M.gap);
    // pahiye ke andar ka kaala hissa (aar-paar na dikhe)
    for (const c of [AX_F, AX_R]) put(new THREE.BoxGeometry(.88, .5, .62).translate(0, .42, c), M.gap); put(new THREE.CylinderGeometry(.03, .03, 1.2, 10).rotateZ(Math.PI / 2).translate(0, WR, AX_F), M.plastic); put(new THREE.CylinderGeometry(.04, .04, 1.2, 10).rotateZ(Math.PI / 2).translate(0, WR, AX_R), M.plastic);

    byMat.forEach((l, m) => { const o = new THREE.Mesh(THREE.mergeGeometries(l), m); o.castShadow = m === M.plastic || m === M.paint2 || m === M.gloss2; o.receiveShadow = true; car.add(o); });
    const w0 = wheel(M), wheels = [];
    for (const [x, z] of [[-TRACK, AX_F], [TRACK, AX_F], [-TRACK, AX_R], [TRACK, AX_R]]) { const st = new THREE.Group(), spin = w0.clone(); st.position.set(x, WR, z); if (x < 0) { const f = new THREE.Group(); f.rotation.y = Math.PI; f.add(spin); st.add(f); } else st.add(spin); wheels.push({ st, spin, dir: x < 0 ? -1 : 1, x, z }); }
    return { car, wheels, M };
  }

  // ---------- .glb model (agar config me diya ho) ----------
  function loadModel(url) {
    return new Promise((ok, no) => new THREE.GLTFLoader().load(url, g => {
      const s = g.scene, car = new THREE.Group(), wheels = []; s.rotation.y = CONFIG.carModelRotate * Math.PI / 180; car.add(s); car.updateMatrixWorld(true);
      let b = new THREE.Box3().setFromObject(s); const k = CONFIG.carModelLength / (b.max.z - b.min.z); s.scale.multiplyScalar(k); car.updateMatrixWorld(true); b.setFromObject(s); s.position.x -= (b.min.x + b.max.x) / 2; s.position.y -= b.min.y; s.position.z -= (b.min.z + b.max.z) / 2; car.updateMatrixWorld(true);
      s.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true;[].concat(o.material).forEach(m => G.patch(m)); } });
      const names = []; s.traverse(o => { if (/wheel|tyre|tire/i.test(o.name) && !/steer/i.test(o.name) && !names.some(n => { let p = o.parent; while (p) { if (p === n) return true; p = p.parent; } })) names.push(o); });
      names.forEach(o => { const c = new THREE.Box3().setFromObject(o).getCenter(new V3()), st = new THREE.Group(), sp = new THREE.Group(); if (Math.abs(c.x) < .3) return; st.position.copy(c); st.add(sp); car.add(st); car.updateMatrixWorld(true); sp.attach(o); wheels.push({ st, spin: sp, dir: 1, x: c.x, z: c.z, own: true }); });
      ok({ car, wheels, M: null });
    }, undefined, no));
  }

  G.Car = async function (world) {
    let b = null; if (CONFIG.carModel) { try { b = await loadModel(CONFIG.carModel); } catch (e) { console.warn('Model load nahi hua, game ki apni gaadi use ho rahi hai:', e); } }
    if (!b) b = buildOwnCar();
    const root = new THREE.Group(), tilt = new THREE.Group(); root.rotation.order = 'YXZ'; root.add(tilt); tilt.add(b.car); b.wheels.forEach(w => root.add(w.st)); world.add(root);
    // gaadi ke neeche ki narm chhaya
    const st = G.canvasTexture(128, 256, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = Math.abs(i / w - .5) * 2, v = Math.abs(j / h - .5) * 2, a = (1 - G.smooth(.5, 1, u)) * (1 - G.smooth(.72, 1, v)); im.data[(j * w + i) * 4 + 3] = a * 205; } x.putImageData(im, 0, 0); });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 4.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: 0 })); shadow.position.y = .018; shadow.renderOrder = 2; root.add(shadow);
    const lamp = new THREE.SpotLight(0xfff0d6, 0, 130, .56, .8, 1.3); lamp.position.set(0, .72, -1.7); lamp.target.position.set(0, -.15, -16); root.add(lamp, lamp.target); lamp.visible = false;
    const api = { root, tilt, wheels: b.wheels, M: b.M, lamp };
    api.lights = (night, brake) => { lamp.visible = night; lamp.intensity = night ? 950 : 0; const M = b.M; if (!M) return; M.head.emissiveIntensity = night ? 5 : .0; M.led.emissiveIntensity = (night ? 2.0 : .8) + (brake ? 1.6 : 0); M.tail.emissiveIntensity = (night ? .30 : .06) + (brake ? .5 : 0); M.brake.emissiveIntensity = brake ? 5 : (night ? .25 : 0); M.drl.emissiveIntensity = night ? 3 : 1.8; };
    return api;
  };
})();
