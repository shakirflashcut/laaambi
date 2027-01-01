/* ============================================================
   main.js  —  Sab kuch jodna: renderer, effects, HUD, game loop
   ============================================================ */
(async function () {
  const $ = id => document.getElementById(id), tick = () => new Promise(r => setTimeout(r, 0));
  const bar = (p, t) => { $('bar').style.width = p + '%'; if (t) $('loadText').textContent = t; return tick(); };
  const mobile = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', mobile); document.querySelectorAll('.name').forEach(e => { e.textContent = CONFIG.gameName; }); document.title = CONFIG.gameName.toLowerCase().replace(/(^|\s)\S/g, s => s.toUpperCase());

  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('loadText').textContent = 'Is browser me 3D (WebGL) nahi chal raha. Chrome me kholo, ya settings me Hardware acceleration on karo.'; return; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), world = new THREE.Group(), camera = new THREE.PerspectiveCamera(50, 1, .25, 7000); scene.add(world); world.add(camera);

  const LEVEL = { low: { pr: .8, sh: 1024, grass: .2, far: 58, view: 12, bloom: false, ms: 2, tree: .35 }, medium: { pr: 1, sh: 2048, grass: .5, far: 88, view: 17, bloom: true, ms: 4, tree: .7 }, high: { pr: 1.5, sh: 4096, grass: 1, far: 125, view: 21, bloom: true, ms: 4, tree: 1 } }, LN = { low: 'Low', medium: 'Medium', high: 'High' };
  let auto = CONFIG.quality === 'auto', level = auto ? (mobile ? ((navigator.hardwareConcurrency || 4) >= 8 ? 'medium' : 'low') : 'high') : CONFIG.quality, prK = 1; if (!LEVEL[level]) level = 'medium';

  await bar(8, 'Aasman ban raha hai'); const sky = G.Sky(renderer, scene, world); sky.set(CONFIG.startTime);
  await bar(20, 'Sadak bichh rahi hai'); const W = G.World(world);
  await bar(42, 'Gaadi taiyaar ho rahi hai'); const car = await G.Car(world), S = G.Drive(car, W), cam = G.Cam(camera, $('view'), S), input = G.Input(), snd = G.Sound();

  // ---------- Effects ----------
  let comp, bloom, grade;
  const GRADE = {
    uniforms: { tDiffuse: { value: null }, uV: { value: 0 }, uT: { value: 0 }, uFade: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uV,uT,uFade;
      void main(){ vec2 c=vUv-vec2(.5,.47); float r=length(c*vec2(1.,.8)); vec3 a=texture2D(tDiffuse,vUv).rgb; float k=uV*smoothstep(.30,.72,r);
        if(k>.001){ float w=1.; for(int i=1;i<8;i++){ vec3 s=texture2D(tDiffuse,vUv-c*k*.085*float(i)/7.).rgb; a+=s; w+=1.; } a/=w; }
        float l=dot(a,vec3(.299,.587,.114)); a=mix(vec3(l),a,1.10); a=mix(a,a*a*(3.-2.*a),.22); a+=vec3(-.006,.0,.010)*(1.-l)+vec3(.010,.004,-.008)*l;
        a*=1.-.30*smoothstep(.38,.86,r); float n=fract(sin(dot(vUv*vec2(1231.,1733.)+uT,vec2(12.9898,78.233)))*43758.5453); a+=(n-.5)*.018; gl_FragColor=vec4(a*uFade,1.); }`
  };
  function size() { const q = LEVEL[level], w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio || 1, q.pr * (mobile && level !== 'low' ? 1.2 : 1)) * prK; renderer.setPixelRatio(p); renderer.setSize(w, h, false); camera.aspect = w / h; comp.setPixelRatio(p); comp.setSize(w, h); }
  function setLevel(l) {
    level = l; const q = LEVEL[l]; if (comp) { comp.passes.forEach(p => p.dispose && p.dispose()); comp.dispose(); }
    comp = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.ms })); comp.addPass(new THREE.RenderPass(scene, camera)); bloom = null; if (q.bloom) { bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), .13, .5, 1.1); comp.addPass(bloom); } comp.addPass(new THREE.OutputPass()); grade = new THREE.ShaderPass(GRADE); comp.addPass(grade);
    sky.shadowSize(q.sh); W.nature.density = q.grass; W.nature.view = q.tree; G.uniforms.uGrassFar.value = q.far; W.nature.resetGrass(); W.setView(q.view); size(); $('bQuality').lastElementChild.textContent = LN[l];
  }
  setLevel(level); addEventListener('resize', size);
  S.place(-40); await bar(50, 'Pahaad aur ped lag rahe hain');
  for (let n = 1, tot = 0; n > 0;) { n = W.update(S.x, S.z, 3); tot = Math.max(tot, n); await bar(50 + 46 * (1 - n / Math.max(tot, 1))); }

  // ---------- HUD ----------
  let playing = false, paused = false, hide = false, fade = 0, fadeTo = 1, toastT; const label = (id, t) => { $(id).lastElementChild.textContent = t; };
  const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1500); };
  const setAuto = v => { S.auto = v; $('bAuto').setAttribute('aria-pressed', v); label('bAuto', v ? 'Auto on' : 'Auto off'); };
  const A = {
    camera() { const n = cam.next(); label('bCam', n); toast('Camera: ' + n); }, time() { fadeTo = 0; setTimeout(() => { const n = sky.next(); label('bTime', n); fadeTo = 1; }, 260); }, auto() { setAuto(!S.auto); toast(S.auto ? 'Gaadi khud chal rahi hai' : 'Ab aap chala rahe ho'); },
    reset() { fadeTo = 0; setTimeout(() => { S.place(S.z); cam.snap(); fadeTo = 1; }, 260); }, sound() { label('bSound', snd.toggle() ? 'Sound off' : 'Sound on'); }, ui() { hide = !hide; document.body.classList.toggle('bare', hide); }, horn: v => snd.horn(v),
    pause() { if (!playing) return; paused = !paused; $('pause').hidden = !paused; snd.quiet(paused); if (!paused) last = performance.now(); },
    quality() { auto = false; prK = 1; const o = ['low', 'medium', 'high']; setLevel(o[(o.indexOf(level) + 1) % 3]); toast('Quality: ' + LN[level]); }, full() { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => toast('Yahan fullscreen nahi chalta')); else toast('Yahan fullscreen nahi chalta'); }
  };
  Object.keys(A).forEach(k => { if (k !== 'quality' && k !== 'full') input.on[k] = A[k]; });
  [['bCam', 'camera'], ['bTime', 'time'], ['bAuto', 'auto'], ['bSound', 'sound'], ['bQuality', 'quality'], ['bFull', 'full'], ['bPause', 'pause'], ['bResume', 'pause'], ['bReset', 'reset']].forEach(b => $(b[0]).addEventListener('click', e => { A[b[1]](); e.currentTarget.blur(); })); $('view').addEventListener('click', () => { if (hide && mobile) A.ui(); });
  label('bTime', sky.name); addEventListener('visibilitychange', () => { if (document.hidden && playing && !paused) A.pause(); });
  const start = () => { if (playing) return; playing = true; snd.init(); document.body.classList.add('play'); $('start').hidden = true; setAuto(false); cam.set(0); label('bCam', 'Peeche'); S.dist = 0; }; $('go').addEventListener('click', start); addEventListener('keydown', e => { if (e.code === 'Enter' && !$('start').hidden && !$('go').hidden) start(); });

  await bar(100, 'Taiyaar'); document.body.classList.add('ready'); $('load').hidden = true; $('go').hidden = false;
  S.place(-60, 15); S.auto = true; cam.set(3);

  // ---------- Game loop ----------
  let last = performance.now(), acc = 0, T = 0, fps = 60, slow = 0, wet = 0; const focus = new THREE.Vector3(), cw = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame); let dt = (now - last) / 1000; last = now; if (paused) return; if (dt > 0) fps = G.lerp(fps, 1 / dt, .04); dt = Math.min(dt, .1); G.update(dt);
    if (auto && T > 5 && !document.hidden) { slow = fps < 36 ? slow + dt : 0; if (slow > 2.5) { slow = 0; if (prK > .8) { prK = .78; size(); } else if (level !== 'low') { prK = 1; setLevel(level === 'high' ? 'medium' : 'low'); } } }
  }
  G.update = function (dt) {
    T += dt; acc += dt; const i = playing ? input.read() : { t: 0, b: 0, s: 0, h: 0 }; if (S.auto && playing && i.any) { setAuto(false); toast('Ab aap chala rahe ho'); }
    while (acc >= 1 / 120) { S.step(1 / 120, i); acc -= 1 / 120; } S.apply(dt);
    wet = S.y < -.35 || Math.abs(S.o) > 260 ? wet + dt : 0; if (wet > .8) { wet = -9; toast('Wapas sadak par'); A.reset(); }
    const ox = Math.round(S.x / 256) * 256, oz = Math.round(S.z / 256) * 256; world.position.set(-ox, 0, -oz); world.updateMatrixWorld();
    cam.update(dt); camera.updateMatrixWorld(); cw.setFromMatrixPosition(camera.matrixWorld); G.uniforms.uTime.value = T; W.update(S.x, S.z, 1);
    focus.set(S.x - Math.sin(S.yaw) * 34, S.y, S.z - Math.cos(S.yaw) * 34); sky.update(focus, cw); car.lights(sky.night, S.brake); snd.update(S, S.auto ? .35 : i.t, cam.mode === 2);
    fade = G.clamp(fade + Math.sign(fadeTo - fade) * dt * 4, 0, 1); grade.uniforms.uFade.value = fade; grade.uniforms.uV.value = G.clamp((Math.abs(S.v) - 11) / 24, 0, 1) * (cam.mode === 3 ? .25 : 1); grade.uniforms.uT.value = T % 7;
    const kmh = Math.round(Math.abs(S.v) * 3.6); if ($('spd').textContent !== '' + kmh) $('spd').textContent = kmh; const km = (S.dist / 1000).toFixed(1); if ($('km').textContent !== km) $('km').textContent = km; comp.render(dt);
  };
  G.S = S; G.cam = cam; G.sky = sky; G.W = W; G.car = car; G.setLevel = setLevel; G.renderer = renderer; G.start = start; G.pause = v => { paused = v; }; G.actions = A;
  requestAnimationFrame(frame);
})();
