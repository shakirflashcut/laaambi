/* ============================================================
   sky.js  —  Aasman, baadal, sooraj, raat aur lighting
   ============================================================ */
(function () {
  const C = h => new THREE.Color(h);
  const PRESETS = {
    morning: { name: 'Subah', el: 17, az: -62, sun: C('#ffd9a8'), int: 3.6, zen: C('#2f66ad'), hor: C('#c3d3df'), glow: C('#ffe3ba'), cloud: C('#fff3e4'), shade: C('#8795ab'), fog: 0.00115, env: 1.25, exp: 0.95, night: 0 },
    day:     { name: 'Dopahar', el: 52, az: -118, sun: C('#fff3df'), int: 4.3, zen: C('#1c58b0'), hor: C('#a9c6e2'), glow: C('#dbe8f4'), cloud: C('#ffffff'), shade: C('#8fa0b8'), fog: 0.00085, env: 1.2, exp: 0.82, night: 0 },
    golden:  { name: 'Shaam', el: 13, az: -52, sun: C('#ffbe7a'), int: 5.2, zen: C('#3f77ad'), hor: C('#dcc8aa'), glow: C('#ffc27c'), cloud: C('#ffe0ba'), shade: C('#87889b'), fog: 0.00105, env: 1.35, exp: 0.98, night: 0 },
    night:   { name: 'Raat', el: 34, az: -40, sun: C('#9db8ea'), int: 1.3, zen: C('#060b18'), hor: C('#15233a'), glow: C('#1d2a42'), cloud: C('#2a3750'), shade: C('#070b14'), fog: 0.0013, env: 3.2, exp: 1.25, night: 1 }
  };
  const ORDER = ['morning', 'day', 'golden', 'night'];

  const FRAG = G.FOG_GLSL + `
  varying vec3 vDir; uniform vec3 uZen,uHor,uGlow,uSunC,uCloud,uShade,uSunDir; uniform float uTime,uEnv,uNight;
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,r=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){r+=a*vn(p);p=m*p;a*=.5;}return r;}
  void main(){
    vec3 d=normalize(vDir); float s=max(dot(d,uSunDir),0.0); float y=max(d.y,0.0);
    vec3 hor=fogTint(uHor,uGlow,d,uSunDir);
    vec3 col=mix(hor,uZen,1.0-exp(-y*3.2));
    col+=uGlow*(pow(s,24.0)*.35+pow(s,180.0)*.9)*(1.-uNight*.5);
    if(uNight>.5){ vec2 sp=d.xz/(abs(d.y)+.35)*130.; float st=h21(floor(sp)); vec2 f=fract(sp)-.5;
      float tw=.6+.4*sin(uTime*2.+st*90.); col+=vec3(.8,.88,1.)*smoothstep(.985,1.,st)*smoothstep(.28,.0,length(f))*tw*smoothstep(.03,.35,d.y)*1.3; }
    if(uEnv<.5){ float disc=uNight>.5?smoothstep(.99975,.99983,dot(d,uSunDir)):smoothstep(.99982,.99991,dot(d,uSunDir));
      col+=uSunC*disc*(uNight>.5?2.2:26.0); }
    if(d.y>0.0){
      vec2 p=d.xz/(d.y+.11)*.62+uTime*vec2(.0035,.0018);
      float n=fbm(p*1.25+fbm(p*.6)*.6);
      float den=smoothstep(.43,.70,n);
      vec2 toS=normalize(uSunDir.xz+1e-4)*.11;
      float n2=fbm((p+toS)*1.25+fbm((p+toS)*.6)*.6);
      float lit=clamp(.62+(n-n2)*3.4,0.,1.);
      vec3 cc=mix(uShade,uCloud,lit); cc+=uGlow*pow(s,9.0)*(1.-den)*1.1*(1.-uNight*.6);
      float wisp=smoothstep(.45,.9,fbm(vec2(p.x*.55,p.y*2.1)+7.))*.28;
      float fadeH=smoothstep(.015,.20,d.y);
      col=mix(col,mix(uCloud,col,.35),wisp*fadeH*(1.-uNight*.8));
      col=mix(col,mix(hor,cc,smoothstep(.02,.34,d.y)),den*fadeH*.94);
    }
    if(uEnv>.5 && d.y<0.0){ vec3 gr=mix(hor*.55,vec3(.055,.06,.035)*(uNight>.5?.15:1.)*(uSunC*.6+.5),smoothstep(0.,-.16,d.y)); col=gr; }
    gl_FragColor=vec4(col,1.0);
  }`;

  G.Sky = function (renderer, scene, world) {
    const U = {
      uZen: { value: C('#000') }, uHor: { value: C('#000') }, uGlow: G.uniforms.uSunGlow, uSunC: { value: C('#000') }, uCloud: { value: C('#000') },
      uShade: { value: C('#000') }, uSunDir: G.uniforms.uSunDir, uTime: G.uniforms.uTime, uEnv: { value: 0 }, uNight: { value: 0 }
    };
    const mk = env => new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: Object.assign({}, U, { uEnv: { value: env } }),
      vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.0); }', fragmentShader: FRAG
    }));
    const dome = mk(0); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
    const envScene = new THREE.Scene(); envScene.add(mk(1));
    const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;

    const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
    const S = 62; Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 420 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2;
    world.add(sun, sun.target);
    scene.fog = new THREE.FogExp2(0xffffff, 0.001);

    // Door ke neele pahaad (3 layers)
    const ring = new THREE.Group(); scene.add(ring); const ringMats = [];
    [[5200, 560, 0.80, 7], [4300, 380, 0.68, 11], [3500, 230, 0.55, 15]].forEach((L, li) => {
      const N = 420, pos = [], idx = [], top = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, a = u * Math.PI * 2; let h = 0, am = 0.6, p = L[3];
        for (let o = 0; o < 6; o++) { h += am * (1 - Math.abs(G.tnoise(u * p, 0.37, p, li * 91 + o * 13) * 1.7)); p *= 2; am *= o < 1 ? 0.5 : 0.36; }
        const y = Math.pow(Math.max(h - 0.25, 0), 1.5) * L[1] + 40;
        pos.push(Math.cos(a) * L[0], -160, Math.sin(a) * L[0], Math.cos(a) * L[0], y, Math.sin(a) * L[0]); top.push(0, 1);
        if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('top', new THREE.Float32BufferAttribute(top, 1)); g.setIndex(idx);
      const m = new THREE.ShaderMaterial({
        side: THREE.DoubleSide, depthWrite: false, uniforms: { uHor: U.uHor, uGlow: U.uGlow, uZen: U.uZen, uSunDir: U.uSunDir, uMix: { value: L[2] } },
        vertexShader: 'attribute float top; varying float vT; varying vec3 vD; void main(){ vT=top; vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: G.FOG_GLSL + 'varying float vT; varying vec3 vD; uniform vec3 uHor,uGlow,uZen,uSunDir; uniform float uMix; void main(){ vec3 f=fogTint(uHor,uGlow,normalize(vD),uSunDir); vec3 m=mix(uZen*.5+f*.12,f,uMix-.1*vT); gl_FragColor=vec4(mix(f,m,smoothstep(.15,.8,vT)),1.0); }'
      });
      ringMats.push(m); const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = -9 + li; ring.add(me);
    });

    const api = { sun, current: null, night: false, exposure: 1 };
    api.set = function (id) {
      const p = PRESETS[id] || PRESETS.golden; api.current = id; api.name = p.name; api.night = !!p.night; api.exposure = p.exp;
      const e = THREE.MathUtils.degToRad(p.el), a = THREE.MathUtils.degToRad(p.az);
      G.uniforms.uSunDir.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
      U.uZen.value.copy(p.zen); U.uHor.value.copy(p.hor); U.uGlow.value.copy(p.glow); U.uSunC.value.copy(p.sun);
      U.uCloud.value.copy(p.cloud); U.uShade.value.copy(p.shade); U.uNight.value = p.night;
      G.uniforms.uSunCol.value.copy(p.sun).multiplyScalar(p.int * 0.3);
      sun.color.copy(p.sun); sun.intensity = p.int; scene.fog.color.copy(p.hor); scene.fog.density = p.fog;
      renderer.toneMappingExposure = p.exp;
      const rt = pmrem.fromScene(envScene, 0, 0.1, 200); scene.environment = rt.texture; scene.environmentIntensity = p.env;
      if (envRT) envRT.dispose(); envRT = rt;
    };
    api.next = () => { api.set(ORDER[(ORDER.indexOf(api.current) + 1) % ORDER.length]); return api.name; };
    api.shadowSize = n => { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } };
    const t = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
    api.update = function (focus, camWorld) {
      // shadow ko pixel grid par snap karna, warna chhaya kaampti hai
      const d = G.uniforms.uSunDir.value, step = S * 2 / sun.shadow.mapSize.x;
      X.crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(); Y.crossVectors(d, X);
      const a = Math.round(focus.dot(X) / step) * step, b = Math.round(focus.dot(Y) / step) * step, c = focus.dot(d);
      t.copy(X).multiplyScalar(a).addScaledVector(Y, b).addScaledVector(d, c);
      sun.target.position.copy(t); sun.position.copy(t).addScaledVector(d, 210);
      ring.position.set(camWorld.x, 0, camWorld.z);
    };
    return api;
  };
})();
