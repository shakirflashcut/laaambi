/* ============================================================
   nature.js  —  Ped, jhaadi, ghaas, phool, bijli ke khambe,
                 milestone, railing
   ============================================================ */
(function () {
  const V3 = THREE.Vector3;

  // ---- Ek hi texture me: chhaal, patte, palm ka patta, laal phool ----
  function atlas() {
    const S = 1024, h = S / 2, R = G.rng(99);
    const leafCluster = (x, ox, oy, cols, n, sz) => {
      x.save(); x.beginPath(); x.rect(ox, oy, h, h); x.clip();
      x.strokeStyle = '#3b2c1c'; x.lineCap = 'round';
      const tips = [];
      for (let i = 0; i < 11; i++) { const a = R() * 6.28, l = h * (.18 + R() * .24), cx = ox + h / 2, cy = oy + h / 2; x.lineWidth = 2 + R() * 2; x.beginPath(); x.moveTo(cx, cy); const ex = cx + Math.cos(a) * l, ey = cy + Math.sin(a) * l; x.quadraticCurveTo(cx + Math.cos(a + .4) * l * .5, cy + Math.sin(a + .4) * l * .5, ex, ey); x.stroke(); tips.push([ex, ey, a]); }
      for (let i = 0; i < n; i++) {
        const t = tips[i % tips.length], a = t[2] + (R() - .5) * 2.6, f = R(), px = ox + h / 2 + (t[0] - ox - h / 2) * (.25 + f * .85) + (R() - .5) * 70, py = oy + h / 2 + (t[1] - oy - h / 2) * (.25 + f * .85) + (R() - .5) * 70;
        if (Math.hypot(px - ox - h / 2, py - oy - h / 2) > h * .43) continue;
        const l = sz * (.7 + R() * .6), w = l * .36; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = cols[(R() * cols.length) | 0];
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .45, -w, l, 0); x.quadraticCurveTo(l * .45, w, 0, 0); x.fill();
        x.strokeStyle = 'rgba(215,225,150,.28)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .9, 0); x.stroke(); x.restore();
      }
      x.restore();
    };
    const t = G.canvasTexture(S, S, x => {
      x.clearRect(0, 0, S, S);
      // chhaal (upar-baayein)
      const im = x.createImageData(h, h);
      for (let j = 0; j < h; j++) for (let i = 0; i < h; i++) { const u = i / h, v = j / h, r = 1 - Math.abs(G.tfbm(u, v * .25, 12, 4, 5)) * 2.6, n = G.tfbm(u, v, 40, 2, 6), c = .12 + .24 * G.clamp(r, 0, 1) + n * .1, k = (j * h + i) * 4; im.data[k] = c * 255 * 1.05; im.data[k + 1] = c * 255 * .9; im.data[k + 2] = c * 255 * .74; im.data[k + 3] = 255; }
      x.putImageData(im, 0, 0);
      leafCluster(x, h, 0, ['#3b5527', '#46622d', '#31481e', '#52703a', '#62783f', '#293f19'], 900, 27);
      leafCluster(x, h, h, ['#c8401c', '#db5522', '#b5300f', '#e0692d', '#557534', '#3f5f28', '#c33d17'], 900, 25);
      // palm ka patta (neeche-baayein)
      x.save(); x.beginPath(); x.rect(0, h, h, h); x.clip(); x.strokeStyle = '#7d8a45'; x.lineWidth = 7; x.beginPath(); x.moveTo(4, h * 1.5); x.lineTo(h - 12, h * 1.5); x.stroke();
      const pc = ['#4e6c2c', '#5f7f35', '#43602a', '#6f8c3e'];
      for (let i = 0; i < 62; i++) for (const s of [-1, 1]) { const px = 20 + i * (h - 36) / 62, f = i / 62, l = h * .46 * Math.pow(Math.sin(Math.PI * (.12 + f * .86)), .6), a = 1.15 - f * .55; x.strokeStyle = pc[(R() * 4) | 0]; x.lineWidth = 6.5; x.beginPath(); x.moveTo(px, h * 1.5); x.quadraticCurveTo(px + Math.cos(a) * l * .55, h * 1.5 + s * Math.sin(a) * l * .6, px + Math.cos(a) * l * 1.05, h * 1.5 + s * Math.sin(a) * l * .92); x.stroke(); }
      x.restore();
    });
    // transparent jagah ka rang hara rakhna, warna door se kaale kinare dikhte hain
    const c = t.image, cx = c.getContext('2d'), d = cx.getImageData(0, 0, S, S), a = d.data;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = (j * S + i) * 4; if (a[k + 3] < 20) { const fl = j >= h && i >= h; a[k] = fl ? 150 : 66; a[k + 1] = fl ? 70 : 94; a[k + 2] = fl ? 32 : 42; a[k + 3] = 1; } }
    const dt = new THREE.DataTexture(new Uint8Array(a.buffer), S, S, THREE.RGBAFormat); dt.colorSpace = THREE.SRGBColorSpace; dt.anisotropy = 8;
    dt.magFilter = THREE.LinearFilter; dt.minFilter = THREE.LinearMipmapLinearFilter; dt.generateMipmaps = true; dt.needsUpdate = true; t.dispose(); return dt;
  }

  // ---- geometry banane ka chhota tool ----
  function Builder() {
    const p = [], n = [], u = [], c = [], ix = [];
    return {
      tube(pts, rad, seg, uvH) {
        const b0 = p.length / 3;
        pts.forEach((q, i) => {
          const d = (i < pts.length - 1 ? pts[i + 1].clone().sub(q) : q.clone().sub(pts[i - 1])).normalize(), a = new V3(1, 0, .01).cross(d).normalize(), b = d.clone().cross(a);
          for (let s = 0; s <= seg; s++) { const t = s / seg * 6.2832, v = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); p.push(q.x + v.x * rad[i], q.y + v.y * rad[i], q.z + v.z * rad[i]); n.push(v.x, v.y, v.z); u.push(.01 + s / seg * .48, .01 + (i * uvH % 1) * .48); c.push(0, 1, 1); if (i < pts.length - 1 && s < seg) { const k = b0 + i * (seg + 1) + s; ix.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2); } }
        });
      },
      card(o, ax, ay, nr, q, ao, sway) { // q = [u0,v0,u1,v1]
        const k = p.length / 3;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(e => { p.push(o.x + ax.x * e[0] + ay.x * e[1], o.y + ax.y * e[0] + ay.y * e[1], o.z + ax.z * e[0] + ay.z * e[1]); n.push(nr.x, nr.y, nr.z); u.push(e[0] < 0 ? q[0] : q[2], e[1] < 0 ? q[1] : q[3]); c.push(1, ao, sway); });
        ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
      },
      quad(a, b, d, e, n1, n2, uv, ao) { const k = p.length / 3;[a, b, d, e].forEach((v, i) => { p.push(v.x, v.y, v.z); const m = i === 0 || i === 3 ? n1 : n2; n.push(m.x, m.y, m.z); u.push(uv[i][0], uv[i][1]); c.push(1, ao, 1); }); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); },
      done() { const g = new THREE.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); A('position', p, 3); A('normal', n, 3); A('uv', u, 2); A('aLeaf', c, 3); g.setIndex(ix); g.userData.keep = true; g.computeBoundingSphere(); return g; }
    };
  }
  const LEAF = [.505, .005, .995, .495], RED = [.505, .505, .995, .995];

  function broadleaf(seed, lod, o) {
    const R = G.rng(seed), B = Builder(), H = o.trunk, blobs = [];
    const lean = new V3((R() - .5) * .5, 0, (R() - .5) * .5), pt = t => new V3(lean.x * t * t, H * t, lean.z * t * t);
    B.tube([0, .05, .35, .7, 1].map(t => { const q = pt(t); if (t === 0) q.y = -.5; return q; }), [o.r * 1.7, o.r * 1.25, o.r, o.r * .85, o.r * .7], lod ? 5 : 9, .9);
    const NB = o.blobs;
    for (let i = 0; i < NB; i++) {
      const a = i / NB * 6.28 * 1.62 + R() * .5, f = i / NB, l = o.spread * (.45 + R() * .55) * Math.sin(.6 + f * 2.2), up = o.crown * (.12 + f * .85) + R() * .4, st = pt(.75 + R() * .25);
      const e = new V3(st.x + Math.cos(a) * l, H + up, st.z + Math.sin(a) * l);
      if (i < (lod ? 3 : 9)) B.tube([st, st.clone().lerp(e, .5).add(new V3(0, .25, 0)), e], [o.r * .5, o.r * .28, o.r * .1], lod ? 3 : 5, .8);
      blobs.push([e, o.blob * (.75 + R() * .5)]);
    }
    const cc = new V3(lean.x, H + o.crown * .35, lean.z), K = lod ? Math.max(4, o.cards / 4.2 | 0) : o.cards, sz = o.size * (lod ? 1.75 : 1);
    blobs.forEach(b => {
      for (let k = 0; k < K; k++) {
        const d = new V3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize(), q = b[0].clone().addScaledVector(new V3(d.x, d.y * .72, d.z), b[1] * (.55 + R() * .5));
        const nr = q.clone().sub(cc).normalize().multiplyScalar(.75).add(d.clone().multiplyScalar(.5)).add(new V3(0, .25, 0)).normalize();
        const ax = new V3(R() - .5, R() - .5, R() - .5).cross(d).normalize(), ay = d.clone().cross(ax).normalize(), tw = (R() - .5) * 1.1; ay.addScaledVector(d, tw).normalize();
        const s = sz * (.7 + R() * .6), dep = G.clamp(q.clone().sub(cc).length() / (o.spread + o.blob), 0, 1), ao = G.clamp(.34 + dep * .55 + (q.y - H) / o.crown * .22, .3, 1.05);
        B.card(q, ax.multiplyScalar(s), ay.multiplyScalar(s), nr, o.uv, ao, 1);
      }
    });
    return B.done();
  }
  function palm(seed, lod) {
    const R = G.rng(seed), B = Builder(), H = 8.2, c = .9 + R() * .8, pt = t => new V3(c * t * t, H * t, 0);
    B.tube([0, .08, .3, .55, .8, 1].map(t => { const q = pt(t); if (!t) q.y = -.5; return q; }), [.3, .2, .16, .145, .13, .14], lod ? 5 : 9, 1.7);
    const top = pt(1), N = lod ? 11 : 19, S = lod ? 3 : 6;
    for (let i = 0; i < N; i++) {
      const a = i * 2.4 + R() * .3, el = 1.05 - (i / N) * 1.5, len = 2.9 + R() * .7, dir = new V3(Math.cos(a), 0, Math.sin(a)), side = new V3(-dir.z, 0, dir.x); let q = top.clone(), e = el;
      for (let s = 0; s < S; s++) {
        const st = len / S, nx = q.clone().addScaledVector(dir, Math.cos(e) * st).add(new V3(0, Math.sin(e) * st, 0)), w = .62, up = new V3(-dir.x * Math.sin(e), Math.cos(e), -dir.z * Math.sin(e)), dr = -.22;
        const u0 = .005 + s / S * .49, u1 = .005 + (s + 1) / S * .49;
        for (const sd of [-1, 1]) { const o = side.clone().multiplyScalar(sd * w).addScaledVector(up, dr), n1 = up.clone().addScaledVector(side, sd * .35).normalize(), v = sd < 0 ? .505 : .995; B.quad(q, nx, nx.clone().add(o), q.clone().add(o), n1, n1, [[u0, .75], [u1, .75], [u1, v], [u0, v]], .55 + .45 * (s + 1) / S); }
        q = nx; e -= .33 + .05 * s;
      }
    }
    return B.done();
  }
  function bush(seed, lod, uv) {
    const R = G.rng(seed), B = Builder(), c = new V3(0, .2, 0);
    for (let k = 0; k < (lod ? 9 : 30); k++) { const d = new V3(R() * 2 - 1, R() * .95, R() * 2 - 1).normalize(), q = new V3(d.x * .8, d.y * .75 + .12, d.z * .8).multiplyScalar(.6 + R() * .45), ax = new V3(R() - .5, R() - .5, R() - .5).cross(d).normalize(), ay = d.clone().cross(ax), s = (lod ? .75 : .46) * (.7 + R() * .6); B.card(q, ax.multiplyScalar(s), ay.multiplyScalar(s), q.clone().sub(c).normalize().add(new V3(0, .4, 0)).normalize(), uv, .45 + q.y * .6, .5); }
    return B.done();
  }

  G.Nature = function (world) {
    const tex = atlas(), L = G.CHUNK;
    const fb = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');
    const leafMat = G.patch(new THREE.MeshStandardMaterial({ map: tex, alphaTest: .38, side: THREE.DoubleSide, roughness: .82, metalness: 0, alphaToCoverage: true }), {
      vPars: 'attribute vec3 aLeaf; varying vec3 vLf;\n',
      vBegin: '#ifdef USE_INSTANCING\n float ph=instanceMatrix[3][0]*.7+instanceMatrix[3][2]; float sw=aLeaf.z*aLeaf.x; transformed.x+=sin(uTime*1.25+ph+position.y*.5)*.035*position.y*.35*sw+sin(uTime*4.1+position.x*3.+ph)*.022*sw; transformed.z+=cos(uTime*1.05+ph)*.02*position.y*.35*sw;\n#endif',
      vEnd: 'vLf=aLeaf;', fPars: 'varying vec3 vLf;\n',
      fReplace: [['#include <normal_fragment_begin>', fb],
      ['#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=vLf.y;'],
      ['#include <emissivemap_fragment>', 'float bl=pow(max(dot(normalize(vWDir),uSunDir),0.),2.5)*.42+.10; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.1,.5)*uSunCol*bl*.8*vLf.x*vLf.y;']]
    });
    const sp = [
      { o: { trunk: 2.9, r: .24, blobs: 11, spread: 2.9, crown: 3.1, blob: 1.5, cards: 36, size: .62, uv: LEAF } },
      { o: { trunk: 4.2, r: .2, blobs: 9, spread: 2.0, crown: 4.4, blob: 1.3, cards: 36, size: .58, uv: LEAF } },
      { o: { trunk: 2.5, r: .22, blobs: 11, spread: 3.4, crown: 2.0, blob: 1.3, cards: 34, size: .6, uv: RED } }
    ].map((s, i) => ({ hi: broadleaf(i * 31 + 5, 0, s.o), lo: broadleaf(i * 31 + 5, 1, s.o), r: s.o.r * 1.5 }));
    sp.push({ hi: palm(7, 0), lo: palm(7, 1), r: .3 }, { hi: bush(3, 0, LEAF), lo: bush(3, 1, LEAF), r: 0 });

    // ---- khambe, milestone, railing ke material ----
    const concrete = G.patch(new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: .9 })), steel = G.patch(new THREE.MeshStandardMaterial({ color: 0x9ea3a6, roughness: .42, metalness: .85, side: THREE.DoubleSide })), dark = G.patch(new THREE.MeshStandardMaterial({ color: 0x2b2420, roughness: .5 })), wireM = G.patch(new THREE.LineBasicMaterial({ color: 0x17181a }));
    const keep = g => { g.userData.keep = true; return g; };
    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const poleG = keep(THREE.mergeGeometries([new THREE.CylinderGeometry(.1, .17, 8.6, 10).translate(0, 4, 0), box(1.9, .1, .1, 0, 7.75, 0), box(1.3, .09, .09, 0, 7.1, 0)]));
    const insG = keep(THREE.mergeGeometries([[-.85, 7.9], [0, 8.4], [.85, 7.9], [-.55, 7.24], [.55, 7.24]].map(a => new THREE.CylinderGeometry(.045, .06, .18, 8).translate(a[0], a[1], 0))));
    const postG = keep(box(.1, .95, .14, 0, .3, 0));
    const stoneShape = new THREE.Shape(); stoneShape.moveTo(-.3, -.3); stoneShape.lineTo(-.3, .6); stoneShape.absarc(0, .6, .3, Math.PI, 0, true); stoneShape.lineTo(.3, -.3);
    const stoneG = keep(new THREE.ExtrudeGeometry(stoneShape, { depth: .16, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 16 }));
    { const p = stoneG.attributes.position, u = stoneG.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + .32) / .64, (p.getY(i) + .32) / 1.26); }
    const stoneMat = km => G.patch(new THREE.MeshStandardMaterial({ roughness: .8, map: G.canvasTexture(256, 504, (x, w, h) => {
      x.fillStyle = '#e9e6da'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8b21a'; x.fillRect(0, 0, w, h * .36); x.fillStyle = '#16150f'; x.textAlign = 'center';
      x.font = 'bold 62px Arial, sans-serif'; x.fillText('SADAK', w / 2, h * .29, 220); x.font = 'bold 110px Arial, sans-serif'; x.fillText(km, w / 2, h * .60, 220); x.font = 'bold 52px Arial, sans-serif'; x.fillText('km', w / 2, h * .73);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(70,55,35,${Math.random() * .12})`; const r = Math.random() * 5; x.fillRect(Math.random() * w, h - Math.pow(Math.random(), 2.2) * h * .7, r, r); }
    }) }));
    const signTex = dir => G.canvasTexture(256, 256, (x, w, h) => { x.beginPath(); x.moveTo(128, 14); x.lineTo(248, 226); x.lineTo(8, 226); x.closePath(); x.lineJoin = 'round'; x.fillStyle = '#f4f2ea'; x.fill(); x.lineWidth = 26; x.strokeStyle = '#c3161c'; x.stroke(); x.translate(128, 0); x.scale(dir, 1); x.strokeStyle = x.fillStyle = '#141414'; x.lineWidth = 17; x.beginPath(); x.moveTo(-14, 196); x.lineTo(-14, 158); x.quadraticCurveTo(-14, 128, 14, 122); x.stroke(); x.beginPath(); x.moveTo(8, 98); x.lineTo(44, 116); x.lineTo(14, 144); x.fill(); });
    const signM = [-1, 1].map(d => G.patch(new THREE.MeshStandardMaterial({ map: signTex(d), alphaTest: .5, side: THREE.DoubleSide, roughness: .5 })));
    const signG = keep(new THREE.PlaneGeometry(.95, .95)), signP = keep(new THREE.CylinderGeometry(.035, .035, 2.4, 8));

    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new V3(), SC = new V3(), UP = new V3(0, 1, 0), col = new THREE.Color();
    const inst = (geo, mat, list, cast) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, k) => { m.setMatrixAt(k, M.compose(P.set(t.x, t.y, t.z), Q.setFromAxisAngle(UP, t.a || 0), SC.set(t.s || 1, t.sy || t.s || 1, t.s || 1))); if (t.c) m.setColorAt(k, t.c); }); m.castShadow = !!cast; m.receiveShadow = true; m.computeBoundingSphere(); return m; };
    const at = (z, o) => { const r = G.rowInfo(z), x = r.x + o * r.q; return { x, z, y: G.height(x, z, r), r }; };

    const api = { density: 1, view: 1 };
    api.populate = function (i, g) {
      const R = G.rng(i * 7717 + 31), z0 = -i * L, lists = sp.map(() => []), solid = [], forest = G.noise(i * .17, 7.7), avenue = G.noise(i * .11, 91.3) > .12;
      const palmy = G.noise(i * .09, 55.1) > .05, redy = G.noise(i * .21, 15.1) > .18;
      const add = (o, z, k, s) => { const p = at(z, o); if (p.y < 1.1) return; const e = at(z, o + 3).y - p.y; if (Math.abs(e) > 2.6 || p.y > 190) return; if (k < 4 && G.field(p.x, z) > .3 && Math.abs(o) > 12) return;
        const v = .78 + R() * .42; lists[k].push({ x: p.x, y: p.y, z: z - z0, a: R() * 6.28, s, sy: s * (.9 + R() * .25), c: new THREE.Color(v * (1 + (R() - .5) * .22), v, v * .95) }); if (k < 4 && Math.abs(o) < 90) solid.push({ x: p.x, z, r: sp[k].r * s }); };
      const pick = () => { const q = R(); return redy && q < .2 ? 2 : palmy && q < .42 ? 3 : q < .74 ? 0 : 1; };
      if (avenue) for (const sd of [-1, 1]) for (let z = z0 - 4; z > z0 - L; z -= 9 + R() * 7) add(sd * (sd > 0 ? 11.5 + R() * 2 : 8.6 + R() * 2.2), z, R() < .8 ? (redy ? (R() < .5 ? 2 : 0) : 0) : 1, .8 + R() * .5);
      const N = (26 + 75 * G.clamp(.5 + forest * 1.3, 0, 1)) | 0;
      for (let k = 0; k < N; k++) { const o = (R() < .5 ? -1 : 1) * (12.5 + 330 * Math.pow(R(), 1.9)); const x = G.noise(o / 38, (z0 - k) / 90 + 3); if (x < -.12 && R() < .75) continue; add(o, z0 - R() * L, pick(), .75 + R() * .75); }
      for (let k = 0; k < 46; k++) add((R() < .5 ? -1 : 1) * (6.6 + 70 * Math.pow(R(), 2)), z0 - R() * L, 4, .5 + R() * 1.0);
      const hi = [], lo = [];
      lists.forEach((l, k) => { if (!l.length) return; const a = inst(sp[k].hi, leafMat, l, true), b = inst(sp[k].lo, leafMat, l, false); b.visible = false; hi.push(a); lo.push(b); b.userData.bush = k === 4; g.add(a, b); });

      // bijli ke khambe + taar
      const poles = []; for (const q of [12, 60]) { const p = at(z0 - q, 8.4); poles.push({ x: p.x, y: p.y, z: -q, a: Math.atan(p.r.s) }); solid.push({ x: p.x, z: z0 - q, r: .22 }); }
      g.add(inst(poleG, concrete, poles, true), inst(insG, dark, poles, false));
      const wp = [], A = (z) => { const p = at(z, 8.4), a = Math.atan(p.r.s); return { p, c: Math.cos(a), s: Math.sin(a) }; };
      for (const q of [12, 60]) { const a = A(z0 - q), b = A(z0 - q - 48); [[-.85, 8], [0, 8.5], [.85, 8], [-.55, 7.34], [.55, 7.34]].forEach(w => { let pv; for (let t = 0; t <= 12; t++) { const f = t / 12, v = new V3(G.lerp(a.p.x + w[0] * a.c, b.p.x + w[0] * b.c, f), G.lerp(a.p.y, b.p.y, f) + w[1] - 2.6 * f * (1 - f), -q - 48 * f - w[0] * G.lerp(a.s, b.s, f)); if (pv) wp.push(pv.x, pv.y, pv.z, v.x, v.y, v.z); pv = v; } }); }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); g.add(new THREE.LineSegments(wg, wireM));

      // railing (W-beam)
      const rail = { l: false, r: false };
      for (const sd of [-1, 1]) {
        const need = j => G.noise(j * .31, sd * 5 + 40.2) > .2; if (!need(i)) continue; rail[sd < 0 ? 'l' : 'r'] = true;
        const prof = [[.42, 0], [.47, .05], [.53, .05], [.57, .01], [.62, .01], [.66, .05], [.72, .05], [.77, 0]], p = [], ix = [], posts = [], NN = 48;
        for (let j = 0; j <= NN; j++) { const z = z0 - j * 2, r = G.rowInfo(z), end = (j < 3 && !need(i - 1) ? (3 - j) * .2 : 0) + (j > NN - 3 && !need(i + 1) ? (j - NN + 3) * .2 : 0); prof.forEach((q, k) => { const o = sd * (4.75 - q[1]); p.push(r.x + o * r.q, r.y + q[0] - end, -j * 2); if (j < NN && k < 7) { const b = j * 8 + k; ix.push(b, b + 1, b + 8, b + 1, b + 9, b + 8); } }); if (j % 2 === 0 && !end) { const o = sd * 4.86; posts.push({ x: r.x + o * r.q, y: r.y, z: -j * 2, a: Math.atan(r.s) }); } }
        const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rg.setIndex(ix); rg.computeVertexNormals(); const m = new THREE.Mesh(rg, steel); m.castShadow = m.receiveShadow = true; g.add(m, inst(postG, steel, posts, true));
      }
      // milestone har ~1 km
      const own = [];
      if (i > 0 && i % 10 === 0) { const z = z0 - 30, p = at(z, -5.4), m = stoneMat(String(Math.round(G.arcAt(i, L) / 1000))), s = new THREE.Mesh(stoneG, m); s.position.set(p.x, p.y, -30); s.rotation.y = Math.atan(-p.r.s) * -1 + .12; s.castShadow = true; g.add(s); own.push(m); }
      // mod ka signboard
      let kz = 0, kv = 0; for (let q = 0; q < L; q += 8) { const k = G.curvature(z0 - 90 - q); if (Math.abs(k) > Math.abs(kv)) { kv = k; kz = q; } }
      if (i > 1 && Math.abs(kv) > .0052 && i % 2) { const z = z0 - 40, p = at(z, -5.9), d = kv > 0 ? 1 : -1, s = new THREE.Mesh(signG, signM[d > 0 ? 1 : 0]), st = new THREE.Mesh(signP, steel); s.position.set(p.x, p.y + 2.25, -40 + .05); st.position.set(p.x, p.y + 1.1, -40); s.rotation.y = -Math.atan(-p.r.s); s.castShadow = st.castShadow = true; g.add(s, st); solid.push({ x: p.x, z, r: .1 }); }

      return {
        solid, rail, dispose() { own.forEach(m => { m.map.dispose(); m.dispose(); }); },
        lod(d) { const near = d < 150 * api.view + 40; hi.forEach(m => { m.visible = near; m.castShadow = d < 165; }); lo.forEach(m => { m.visible = !near && !(m.userData.bush && d > 420); }); }
      };
    };

    // ---------- Ghaas: gaadi ke aas-paas hi banti hai ----------
    const SL = 16, strips = new Map(), pool = [];
    const bladeG = (() => {
      const p = [], n = [], c = [], ix = [], R = G.rng(5);
      for (let b = 0; b < 9; b++) { const a = R() * 6.28, r = R() * .21, x = Math.cos(a) * r, z = Math.sin(a) * r, t = R() * 6.28, w = .0062 + R() * .0045, h = .22 + R() * .28, l = .08 + R() * .2, dx = Math.cos(t), dz = Math.sin(t), sx = -dz * w, sz = dx * w, k = p.length / 3;
        [[0, 1, 0], [.55, .8, .33], [1, 0, 1]].forEach(q => { const y = h * q[0] - (q[0] ? 0 : .05), o = l * q[2]; if (q[1]) { p.push(x + sx * q[1] + dx * o, y, z + sz * q[1] + dz * o, x - sx * q[1] + dx * o, y, z - sz * q[1] + dz * o); for (let e = 0; e < 2; e++) { n.push(dx * .25, 1, dz * .25); c.push(q[0]); } } else { p.push(x + dx * o, y, z + dz * o); n.push(dx * .25, 1, dz * .25); c.push(1); } });
        ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(c, 1)); g.setIndex(ix); return keep(g);
    })();
    const gMat = G.patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .75 }), {
      vPars: 'attribute float aH; varying float vH;\n',
      vBegin: `#ifdef USE_INSTANCING
        vec3 ip=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; float gd=distance(ip,cameraPosition); float gk=1.-smoothstep(uGrassFar*.55,uGrassFar,gd);
        transformed.y*=gk; transformed.xz*=1.+gd*.03; float gw=sin(uTime*1.7+ip.x*.35+ip.z*.22)+.5*sin(uTime*3.3+ip.x*1.1); transformed.x+=gw*.05*aH*aH; transformed.z+=gw*.025*aH*aH;
        #endif`,
      vEnd: 'vH=aH;', fPars: 'varying float vH;\n',
      fReplace: [['#include <normal_fragment_begin>', fb], ['#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=mix(.38,1.25,vH);'],
      ['#include <emissivemap_fragment>', 'float bl=pow(max(dot(normalize(vWDir),uSunDir),0.),3.)*.9; totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*vec3(1.0,1.05,.42)*bl*.42*vH;']]
    });
    const flowerG = (() => { const g = THREE.mergeGeometries([0, 1, 2, 3, 4, 5, 6, 7].map(k => new THREE.IcosahedronGeometry(.014 + (k % 3) * .005, 0).translate(Math.cos(k * 2.4) * .1, .36 + (k % 4) * .06, Math.sin(k * 2.4) * .1))); return keep(g); })();
    const fMat = G.patch(new THREE.MeshStandardMaterial({ color: 0xf5cf1a, roughness: .7, emissive: 0x2a2200 }), { vBegin: '#ifdef USE_INSTANCING\n vec3 ip=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; transformed*=1.-smoothstep(uGrassFar*.8,uGrassFar*1.15,distance(ip,cameraPosition));\n#endif' });
    const NG = 5200, NF = 1500;
    function fill(s, i) {
      const R = G.rng(i * 313 + 77), z0 = -i * SL, N = (NG * api.density) | 0; let c = 0, f = 0; s.mesh.position.z = s.fl.position.z = z0;
      for (let k = 0; k < N; k++) {
        const o = (R() < .5 ? -1 : 1) * (4.55 + 44 * Math.pow(R(), 1.75)), z = -R() * SL, r = G.rowInfo(z0 + z), x = r.x + o * r.q, t = G.noise(x / 5, (z0 + z) / 5); if (Math.abs(o) < 5.6 && t < .05) continue; if (t < -.42) continue;
        const y = G.height(x, z0 + z, r); if (y < .9) continue; const fd = G.field(x, z0 + z), sc = (.55 + R() * .75 + t * .35) * (Math.abs(o) < 6.5 ? .7 : 1) * (1 + fd * .35);
        s.mesh.setMatrixAt(c, M.compose(P.set(x, y - .02, z), Q.setFromAxisAngle(UP, R() * 6.28), SC.set(sc * 1.25, sc, sc * 1.25)));
        const dry = G.clamp(.35 + t * .6 + G.noise(x / 60, (z0 + z) / 60) * .5 + (R() - .5) * .5, 0, 1); col.setRGB(.105 + dry * .20, .19 + dry * .10, .035 + dry * .045); s.mesh.setColorAt(c++, col);
        if (fd > .4 && f < NF && Math.abs(o) > 6.4) s.fl.setMatrixAt(f++, M.compose(P.set(x, y, z), Q, SC.set(1, .8 + R() * .35, 1)));
      }
      s.mesh.count = c; s.fl.count = f; s.mesh.instanceMatrix.needsUpdate = true; s.mesh.instanceColor.needsUpdate = true; s.fl.instanceMatrix.needsUpdate = true;
      const r = G.rowInfo(z0 - SL / 2); s.mesh.boundingSphere = s.fl.boundingSphere = new THREE.Sphere(new V3(r.x, r.y, -SL / 2), 78); s.i = i;
    }
    function make() { const mesh = new THREE.InstancedMesh(bladeG, gMat, NG), fl = new THREE.InstancedMesh(flowerG, fMat, NF); mesh.setColorAt(0, col); mesh.receiveShadow = true; world.add(mesh, fl); return { mesh, fl }; }
    api.grass = function (x, z, budget) {
      const c = Math.floor(-z / SL), far = Math.ceil(G.uniforms.uGrassFar.value / SL); let b = budget;
      for (const [k, s] of strips) if (k < c - 3 || k > c + far) { strips.delete(k); s.mesh.visible = s.fl.visible = false; pool.push(s); }
      for (let k = c - 2; k <= c + far && b > 0; k++) if (!strips.has(k)) { const s = pool.pop() || make(); s.mesh.visible = s.fl.visible = true; fill(s, k); strips.set(k, s); b--; }
    };
    api.resetGrass = () => { for (const [, s] of strips) { s.mesh.visible = s.fl.visible = false; pool.push(s); } strips.clear(); };
    return api;
  };
})();
