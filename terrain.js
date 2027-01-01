/* ============================================================
   terrain.js  —  Zameen, pahaad, paani, aur duniya ke tukde (chunks)
   Aage naye tukde bante hain, peeche wale hat jaate hain.
   ============================================================ */
(function () {
  const L = G.CHUNK = 96, ROWS = 24;
  const half = [0, 1.8, 3.3, 3.75, 4.2, 5, 6, 7, 8.2, 9.6, 11.5, 14, 17, 21, 26, 32, 39, 47, 56, 66, 78, 92, 108, 126, 147, 170, 196, 226, 260, 298, 340, 386, 436, 490, 548, 610, 676, 746, 820, 900, 985, 1075, 1170, 1275, 1390, 1520, 1670, 1850];
  const COL = half.slice(1).reverse().map(v => -v).concat(half), NC = COL.length;

  function textures() {
    const mix = (o, a, b, t, k) => { for (let i = 0; i < 3; i++) o[i] = (a[i] + (b[i] - a[i]) * t) * k; };
    const grass = G.makeTexture(512, 512, (u, v, o) => {
      const a = G.tfbm(u, v, 6, 5, 1), b = G.tfbm(u, v, 90, 2, 2), c = G.tfbm(u * 2, v, 60, 3, 3);
      mix(o, [.13, .20, .05], [.36, .38, .14], G.clamp(.45 + a * 1.1 + b * .55, 0, 1), .82 + c * .7); o[3] = b * 1.4 + c * 1.6 + a;
    }, 2.2);
    const dirt = G.makeTexture(512, 512, (u, v, o) => {
      const a = G.tfbm(u, v, 5, 5, 11), b = G.tfbm(u, v, 70, 2, 12), s = G.smooth(.18, .34, G.tfbm(u, v, 44, 2, 14));
      mix(o, [.30, .235, .16], [.52, .43, .31], G.clamp(.5 + a * 1.2, 0, 1), .88 + b * .45); o[0] += s * .1; o[1] += s * .1; o[2] += s * .1; o[3] = a + b + s * 1.2;
    }, 1.8);
    const rock = G.makeTexture(512, 512, (u, v, o) => {
      const w = G.tfbm(u, v, 4, 3, 24) * .16, a = 1 - Math.abs(G.tfbm(u + w, v + w, 6, 6, 21)) * 2.4, b = G.tfbm(u, v, 3, 5, 22), c = G.tfbm(u, v, 80, 2, 23);
      mix(o, [.20, .185, .165], [.47, .44, .39], G.clamp(a * .75 + b * .6, 0, 1), .95 + c * .4); o[3] = a * 3.2 + b * 2 + c * .5;
    }, 2.4);
    return { grass, dirt, rock };
  }

  function terrainMaterial(T) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, vertexColors: true });
    return G.patch(m, {
      uniforms: { tG: { value: T.grass.map }, tGn: { value: T.grass.normal }, tD: { value: T.dirt.map }, tDn: { value: T.dirt.normal }, tR: { value: T.rock.map }, tRn: { value: T.rock.normal } },
      vPars: 'attribute vec2 aT; attribute vec2 aM; varying vec2 vT; varying vec2 vM; varying vec3 vWN;\n',
      vEnd: 'vT=aT; vM=aM; vWN=normal;',
      fPars: 'varying vec2 vT; varying vec2 vM; varying vec3 vWN; uniform sampler2D tG,tGn,tD,tDn,tR,tRn; float wR,wD,wS;\n',
      fReplace: [
        ['#include <map_fragment>', `
          float dist=length(vWDir);
          vec3 big=texture2D(tG,vT/12.0).rgb; float bn=big.g*2.6-.75;
          float mac=texture2D(tD,vT/6.0).r;
          float slope=1.0-normalize(vWN).y;
          wR=smoothstep(.20,.42,slope+bn*.12);
          wD=max(smoothstep(6.4,4.3,vM.x+(mac-.4)*7.0), smoothstep(.62,.95,mac*1.5+slope*1.6-.1)*.75);
          wD=max(wD,smoothstep(1.6,.4,vM.y+bn*.5));
          wD*=1.0-wR; wS=smoothstep(205.,262.,vM.y+bn*34.-slope*55.);
          vec3 g=mix(texture2D(tG,vT).rgb,texture2D(tG,vT*.25).rgb,smoothstep(14.,90.,dist)*.75+.15);
          g*=(.78+big.g*1.25)*vec3(1.08,1.30,1.02); 
          vec3 dr=mix(texture2D(tD,vT).rgb,texture2D(tD,vT*.25).rgb,.35);
          vec3 rk=mix(texture2D(tR,vT*.5).rgb,texture2D(tR,vT/12.0).rgb,.55);
          vec3 c=mix(g*vColor.rgb*2.0,dr,wD); c=mix(c,rk,wR); c=mix(c,vec3(.86,.89,.95),wS);
          c*=mix(1.0,.55,smoothstep(1.1,.2,vM.y)); diffuseColor.rgb*=c;`],
        ['#include <color_fragment>', ''],
        ['#include <normal_fragment_maps>', `
          vec2 nG=texture2D(tGn,vT).xy*2.-1., nD=texture2D(tDn,vT).xy*2.-1., nR=texture2D(tRn,vT*.5).xy*2.-1.+(texture2D(tRn,vT/12.).xy*2.-1.)*1.3;
          vec2 nn=mix(mix(nG*.45,nD*.6,wD)*smoothstep(90.,12.,dist),nR,wR)*(1.-wS*.6);
          normal=normalize(normal+(viewMatrix*vec4(nn.x,0.,-nn.y,0.)).xyz*.75);`],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.35,smoothstep(.9,.25,vM.y)); roughnessFactor=mix(roughnessFactor,.6,wS);']
      ]
    });
  }

  function buildTerrainGeometry(i) {
    const R = ROWS + 3, H = new Float32Array(R * NC), XS = new Float32Array(R * NC), rows = [], dz = L / ROWS, z0 = -i * L;
    for (let j = 0; j < R; j++) {
      const z = z0 - (j - 1) * dz, r = G.rowInfo(z); rows.push(r);
      for (let c = 0; c < NC; c++) { const x = r.x + COL[c] * r.q; XS[j * NC + c] = x; H[j * NC + c] = G.height(x, z, r); }
    }
    const V = (ROWS + 1) * NC, pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), aT = new Float32Array(V * 2), aM = new Float32Array(V * 2), col = new Float32Array(V * 3), idx = [];
    for (let j = 0; j <= ROWS; j++) for (let c = 0; c < NC; c++) {
      const k = (j + 1) * NC + c, v = j * NC + c, x = XS[k], h = H[k], lz = -j * dz, z = z0 + lz;
      pos[v * 3] = x; pos[v * 3 + 1] = h; pos[v * 3 + 2] = lz;
      const cl = Math.max(c - 1, 0), cr = Math.min(c + 1, NC - 1), kl = (j + 1) * NC + cl, kr = (j + 1) * NC + cr;
      const ax = XS[kr] - XS[kl], ay = H[kr] - H[kl];                         // daayein tangent
      const bx = XS[k - NC] - XS[k + NC], by = H[k - NC] - H[k + NC], bz = 2 * dz; // peeche (+z) tangent
      // n = b x a
      let nx = by * 0 - bz * ay, ny = bz * ax - bx * 0, nz = bx * ay - by * ax; const q = 1 / Math.hypot(nx, ny, nz);
      nor[v * 3] = nx * q; nor[v * 3 + 1] = ny * q; nor[v * 3 + 2] = nz * q;
      aT[v * 2] = x / 8; aT[v * 2 + 1] = -lz / 8; aM[v * 2] = Math.abs(COL[c]); aM[v * 2 + 1] = h;
      const t = G.noise(x / 260 + 4, z / 260), w = G.noise(x / 70, z / 70 + 8), y = G.field(x, z);
      let r = .52 + t * .16 + w * .07, g = .53 + w * .05, b = .47 - t * .08;
      r = G.lerp(r, .86, y); g = G.lerp(g, .74, y); b = G.lerp(b, .22, y);
      col[v * 3] = r; col[v * 3 + 1] = g; col[v * 3 + 2] = b;
      if (j < ROWS && c < NC - 1) { const a = v, d = v + NC; idx.push(a, a + 1, d, a + 1, d + 1, d); }
    }
    const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a, s));
    A('position', pos, 3); A('normal', nor, 3); A('aT', aT, 2); A('aM', aM, 2); A('color', col, 3); g.setIndex(idx); return g;
  }

  // sarson ke peele khet kahan hain (0..1)
  G.field = (x, z) => G.smooth(.24, .32, G.noise(x / 135 + 50.5, z / 135)) * G.smooth(-.1, .05, G.noise(x / 900 + 7, z / 900));

  G.World = function (world) {
    const mats = { ground: terrainMaterial(textures()), road: G.makeRoadMaterial() };
    const nature = G.Nature(world), chunks = new Map(), queue = [];
    let ahead = 21, behind = 5;

    // ---- paani ----
    const wn = G.makeTexture(256, 256, (u, v, o) => { o[0] = o[1] = o[2] = 1; o[3] = G.tfbm(u, v, 5, 5, 90) * 4 + G.tfbm(u, v * 2, 9, 3, 97) * 3; }, 1.1).normal;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(6400, 6400).rotateX(-Math.PI / 2), G.patch(new THREE.MeshStandardMaterial({ color: 0x0b2226, roughness: .06, metalness: .25 }), {
      uniforms: { tW: { value: wn }, uOff: { value: new THREE.Vector2() } }, vPars: 'varying vec2 vP;\n', vEnd: 'vP=position.xz;',
      fPars: 'varying vec2 vP; uniform sampler2D tW; uniform vec2 uOff;\n',
      fReplace: [['#include <normal_fragment_maps>', `vec2 wp=vP+uOff; float wf=1./(1.+length(vWDir)*.006);
        vec2 w=(texture2D(tW,wp/11.+uTime*.018).xy+texture2D(tW,wp.yx/23.-uTime*.011).xy-1.)*.55*wf;
        normal=normalize(normal+(viewMatrix*vec4(w.x,0.,w.y,0.)).xyz);`]]
    }));
    const wOff = new THREE.Vector2(); water.material.userData.off = wOff;
    const obc = water.material.onBeforeCompile; water.material.onBeforeCompile = s => { obc(s); s.uniforms.uOff.value = wOff; };
    water.position.y = 0; water.receiveShadow = false; world.add(water);

    function build(i) {
      const g = new THREE.Group(); g.position.z = -i * L;
      const t = new THREE.Mesh(buildTerrainGeometry(i), mats.ground); t.receiveShadow = true; g.add(t);
      const r = new THREE.Mesh(G.buildRoadGeometry(i, L), mats.road); r.receiveShadow = true; r.renderOrder = 1; g.add(r);
      const ch = { i, g, nat: nature.populate(i, g) }; world.add(g); chunks.set(i, ch);
    }
    function drop(ch) { ch.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); if (ch.nat.dispose) ch.nat.dispose(); world.remove(ch.g); chunks.delete(ch.i); }

    const api = { chunks, nature, water };
    api.setView = a => { ahead = a; };
    api.update = function (x, z, budget) {
      const c = Math.floor(-z / L); queue.length = 0;
      for (let k = 0; k <= ahead; k++) { if (!chunks.has(c + k)) queue.push(c + k); if (k && k <= behind && !chunks.has(c - k)) queue.push(c - k); }
      for (let k = 0; k < Math.min(budget, queue.length); k++) build(queue[k]);
      for (const ch of [...chunks.values()]) { if (ch.i < c - behind - 1 || ch.i > c + ahead + 1) drop(ch); else ch.nat.lod(Math.abs(ch.i + .5 + z / L) * L); }
      water.position.x = x; water.position.z = z; wOff.set(x % 2530, z % 2530);
      nature.grass(x, z, budget > 2 ? 99 : 1);
      return queue.length;
    };
    // paas ke ped / khambe (takraane ke liye)
    api.colliders = z => { const c = Math.floor(-z / L), o = []; for (let k = -1; k <= 1; k++) { const h = chunks.get(c + k); if (h) o.push(...h.nat.solid); } return o; };
    return api;
  };
})();
