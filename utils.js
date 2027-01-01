/* ============================================================
   utils.js  —  Random, noise, textures aur shared shader code
   ============================================================ */
window.G = {};
(function () {
  const seed = (CONFIG.seed | 0) * 7919 + 13;

  G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.smooth = (a, b, v) => { const t = G.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  G.damp = (a, b, k, dt) => G.lerp(a, b, 1 - Math.exp(-k * dt));

  // seeded random
  G.rng = function (s) {
    s = (s | 0) + seed;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  function hash(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) & 7;
  }
  const GX = [1, -1, 1, -1, 1.4, -1.4, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1.4, -1.4];
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);

  // 2D gradient noise, lagbhag -1..1 (kabhi repeat nahi hota)
  G.noise = function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = fade(xf), v = fade(yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    const n0 = GX[a] * xf + GY[a] * yf, n1 = GX[b] * (xf - 1) + GY[b] * yf;
    const n2 = GX[c] * xf + GY[c] * (yf - 1), n3 = GX[d] * (xf - 1) + GY[d] * (yf - 1);
    const p = n0 + u * (n1 - n0), q = n2 + u * (n3 - n2);
    return p + v * (q - p);
  };
  // tile hone wala noise (textures ke liye)
  G.tnoise = function (x, y, p, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = fade(xf), v = fade(yf), m = n => ((n % p) + p) % p;
    const x0 = m(xi) + s, x1 = m(xi + 1) + s, y0 = m(yi), y1 = m(yi + 1);
    const a = hash(x0, y0), b = hash(x1, y0), c = hash(x0, y1), d = hash(x1, y1);
    const n0 = GX[a] * xf + GY[a] * yf, n1 = GX[b] * (xf - 1) + GY[b] * yf;
    const n2 = GX[c] * xf + GY[c] * (yf - 1), n3 = GX[d] * (xf - 1) + GY[d] * (yf - 1);
    const pz = n0 + u * (n1 - n0), q = n2 + u * (n3 - n2);
    return pz + v * (q - pz);
  };
  G.tfbm = function (u, v, p, oct, s) {
    let a = 0.5, r = 0;
    for (let i = 0; i < oct; i++) { r += a * G.tnoise(u * p, v * p, p, s + i * 57); p *= 2; a *= 0.5; }
    return r;
  };

  // fn(u,v,out) -> out = [r,g,b,height]  (0..1).  Colour aur normal map dono banata hai
  G.makeTexture = function (w, h, fn, bump, alphaFn) {
    const col = new Uint8Array(w * h * 4), hgt = new Float32Array(w * h), nor = new Uint8Array(w * h * 4), o = [0, 0, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      fn((x + 0.5) / w, (y + 0.5) / h, o);
      const i = (y * w + x) * 4;
      col[i] = G.clamp(o[0], 0, 1) * 255; col[i + 1] = G.clamp(o[1], 0, 1) * 255; col[i + 2] = G.clamp(o[2], 0, 1) * 255;
      col[i + 3] = alphaFn ? G.clamp(alphaFn((x + 0.5) / w, (y + 0.5) / h), 0, 1) * 255 : 255;
      hgt[y * w + x] = o[3];
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = hgt[y * w + (x + w - 1) % w], r = hgt[y * w + (x + 1) % w];
      const d = hgt[((y + h - 1) % h) * w + x], u = hgt[((y + 1) % h) * w + x];
      let nx = (l - r) * bump, ny = (d - u) * bump, k = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * w + x) * 4;
      nor[i] = (nx * k * 0.5 + 0.5) * 255; nor[i + 1] = (ny * k * 0.5 + 0.5) * 255; nor[i + 2] = (k * 0.5 + 0.5) * 255; nor[i + 3] = 255;
    }
    const mk = (data, srgb) => {
      const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true; t.anisotropy = 12; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
    };
    return { map: mk(col, true), normal: mk(nor, false) };
  };
  G.canvasTexture = function (w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 12; return t;
  };

  // Sab materials me share hone wali values
  G.uniforms = {
    uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunGlow: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uGrassFar: { value: 120 }
  };
  G.FOG_GLSL = 'vec3 fogTint(vec3 base, vec3 glow, vec3 dir, vec3 sun){ float s=max(dot(dir,sun),0.0); return mix(base,glow,pow(s,5.0)*0.75); }\n';

  // Material me sundar fog (sooraj ki taraf chamakdar) + extra shader code jodna
  let keyId = 0;
  G.patch = function (mat, extra) {
    extra = extra || {};
    const key = 'g' + (keyId++);
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, G.uniforms, extra.uniforms || {});
      const U = 'uniform float uTime,uGrassFar; uniform vec3 uSunDir,uSunGlow,uSunCol;\n';
      sh.vertexShader = U + 'varying vec3 vWDir;\n' + (extra.vPars || '') + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (extra.vBegin || ''))
        .replace('#include <fog_vertex>', '#include <fog_vertex>\n vWDir=(vec4(mvPosition.xyz,0.0)*viewMatrix).xyz;\n' + (extra.vEnd || ''));
      let f = U + 'varying vec3 vWDir;\n' + G.FOG_GLSL + (extra.fPars || '') + sh.fragmentShader;
      (extra.fReplace || []).forEach(r => { f = f.replace(r[0], r[1]); });
      f = f.replace('#include <fog_fragment>',
        '#ifdef USE_FOG\n float fL=length(vWDir); float fF=1.0-exp(-fogDensity*fogDensity*fL*fL);\n' +
        ' gl_FragColor.rgb=mix(gl_FragColor.rgb,fogTint(fogColor,uSunGlow,vWDir/fL,uSunDir),fF); gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(7.0));\n#endif');
      sh.fragmentShader = f;
    };
    return mat;
  };
})();
