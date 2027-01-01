/* ============================================================
   drive.js  —  Keyboard / touch / gamepad, gaadi ki physics,
                auto drive aur camera
   ============================================================ */
(function () {
  // ---------- Input ----------
  G.Input = function () {
    const k = {}, touch = { l: 0, r: 0, g: 0, b: 0 }, on = {}, map = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'h' };
    const acts = { KeyC: 'camera', KeyT: 'time', KeyF: 'auto', KeyR: 'reset', KeyM: 'sound', KeyU: 'ui', KeyP: 'pause', Escape: 'pause' };
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (map[e.code]) { k[map[e.code]] = 1; e.preventDefault(); } if (e.code === 'KeyH') on.horn && on.horn(true); if (!e.repeat && acts[e.code] && on[acts[e.code]]) on[acts[e.code]](); });
    addEventListener('keyup', e => { if (map[e.code]) k[map[e.code]] = 0; if (e.code === 'KeyH') on.horn && on.horn(false); });
    addEventListener('blur', () => { for (const q in k) k[q] = 0; for (const q in touch) touch[q] = 0; on.horn && on.horn(false); });
    document.querySelectorAll('[data-pedal]').forEach(el => {
      const set = v => ev => { ev.preventDefault(); if (v && el.setPointerCapture) try { el.setPointerCapture(ev.pointerId); } catch (_) { } const n = el.dataset.pedal; if (n === 'horn') on.horn && on.horn(!!v); else touch[n] = v; el.classList.toggle('on', !!v); };
      el.addEventListener('pointerdown', set(1));['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => el.addEventListener(n, set(0))); el.addEventListener('contextmenu', e => e.preventDefault());
    });
    return {
      on, read() {
        let t = Math.max(k.u || 0, touch.g), b = Math.max(k.d || 0, touch.b), s = (k.r || touch.r ? 1 : 0) - (k.l || touch.l ? 1 : 0), h = k.h || 0;
        const p = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (p && p.axes.length) { if (Math.abs(p.axes[0]) > .1) s = p.axes[0]; t = Math.max(t, p.buttons[7] ? p.buttons[7].value : 0); b = Math.max(b, p.buttons[6] ? p.buttons[6].value : 0); h = Math.max(h, p.buttons[0] && p.buttons[0].pressed ? 1 : 0); }
        return { t, b, s, h, any: t || b || Math.abs(s) > .2 || h };
      }
    };
  };

  // ---------- Physics ----------
  G.Drive = function (car, W) {
    const C = G.CAR, S = { x: 0, z: -40, yaw: 0, vx: 0, vz: 0, v: 0, steer: 0, rpm: 900, gear: 1, dist: 0, auto: false, off: false, brake: false, y: 0, pitch: 0, roll: 0, hit: 0, lat: 0, acc: 0, o: 0 };
    let bPitch = 0, bRoll = 0, vP = 0, vR = 0, bY = 0, vY = 0, lastY = 0, spin = 0, wy = [0, 0, 0, 0];
    S.place = function (z, v) { const r = G.rowInfo(z), a = Math.atan(r.s); S.x = r.x - 1.75 * r.q; S.z = z; S.yaw = a; v = v || 0; S.v = v; S.vx = -Math.sin(a) * v; S.vz = -Math.cos(a) * v; S.y = G.ground(S.x, S.z); lastY = S.y; S.steer = 0; S.pitch = S.roll = bPitch = bRoll = vP = vR = bY = vY = 0; };
    const RAT = [0, 9, 16, 24, 33, 46];
    S.step = function (dt, inp) {
      let t = inp.t, b = inp.b, s = inp.s, hb = inp.h; const r = G.rowInfo(S.z); S.o = (S.x - r.x) / r.q; const ao = Math.abs(S.o);
      if (S.auto) { // khud chalana: aage ka point dekh kar steering
        const ld = 7 + Math.abs(S.v) * .62, zt = S.z - ld * .92, q = G.rowInfo(zt), tx = q.x - 1.75 * q.q, want = Math.atan2(-(tx - S.x), -(zt - S.z)); let al = S.yaw - want; al = Math.atan2(Math.sin(al), Math.cos(al));
        const dl = Math.atan(2 * C.base * Math.sin(al) / ld); let kmax = 1e-4; for (let d = 5; d < 30 + S.v * 2.4; d += 9) kmax = Math.max(kmax, Math.abs(G.curvature(S.z - d)));
        const vt = Math.min(CONFIG.autoDriveSpeed / 3.6, Math.sqrt(2.6 / kmax)), e = vt - S.v; t = G.clamp(e * .5 + .25, 0, 1); b = G.clamp(-e * .35 - .15, 0, 1); s = null; S.steer = G.damp(S.steer, dl, 7, dt); hb = 0;
      }
      const fx = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), rx = -fz, rz = fx; let vf = S.vx * fx + S.vz * fz, vl = S.vx * rx + S.vz * rz; const sp = Math.abs(vf);
      if (s !== null) { const mx = .56 / (1 + Math.pow(sp / 10.5, 1.55)); S.steer = G.damp(S.steer, s * mx, Math.abs(s) > .05 ? 4.2 : 7, dt); }
      S.off = ao > 4.3; const top = CONFIG.topSpeed / 3.6, drag = 1.55 / (top * top);
      let a = 0; S.brake = false;
      if (t) { if (vf < -.3) { a += 7 * t; S.brake = true; } else a += t * Math.min(3.9, 60 / Math.max(sp, 1)) * G.clamp((top * 1.03 - vf) * .5, 0, 1); }
      if (b) { if (vf > .4) { a -= 8.2 * b * (S.off ? .6 : 1); S.brake = true; } else a -= 2.6 * b * G.clamp((8 + vf) * .5, 0, 1); }
      const roll = .14 + (S.off ? 1.15 + sp * .035 : 0) + (t || b ? 0 : .35) + (hb ? 4.5 : 0); a -= drag * vf * sp;
      const dv = roll * dt; vf += a * dt; vf = Math.abs(vf) < dv && !t && !b ? 0 : vf - Math.sign(vf) * Math.min(dv, Math.abs(vf));
      vf -= Math.sin(S.pitch) * 6.0 * dt * (sp > .2 || t ? 1 : 0);
      let yr = vf * Math.tan(S.steer) / C.base; const lim = (S.off ? 5.2 : 8.4) / Math.max(sp, 1); yr = G.clamp(yr, -lim, lim); if (hb && sp > 4) yr *= 1.45; S.yaw -= yr * dt;
      const grip = hb ? 1.5 : S.off ? 4 : 11; const f2x = -Math.sin(S.yaw), f2z = -Math.cos(S.yaw); S.vx = fx * vf + rx * vl; S.vz = fz * vf + rz * vl; vf = S.vx * f2x + S.vz * f2z; vl = (S.vx * -f2z + S.vz * f2x) * Math.exp(-grip * dt); S.vx = f2x * vf - f2z * vl; S.vz = f2z * vf + f2x * vl;
      S.x += S.vx * dt; S.z += S.vz * dt; S.slip = Math.abs(vl); S.dist += Math.abs(vf) * dt; S.hit = Math.max(0, S.hit - dt);
      // railing
      const ch = W.chunks.get(Math.floor(-S.z / G.CHUNK)); if (ch) { const r2 = G.rowInfo(S.z), o = (S.x - r2.x) / r2.q, sd = o < 0 ? -1 : 1, ra = ch.nat.rail; if ((sd < 0 ? ra.l : ra.r) && Math.abs(o) > 3.92 && Math.abs(o) < 5.0) { S.x = r2.x + sd * 3.92 * r2.q; const nx = 1 / r2.q, nz = -r2.s / r2.q, vn = S.vx * nx + S.vz * nz; if (vn * sd > 0) { if (vn * sd > 1.4) S.hit = .3; S.vx -= nx * vn * 1.15; S.vz -= nz * vn * 1.15; S.vx *= .996; S.vz *= .996; const al = Math.atan(r2.s), df = Math.atan2(Math.sin(al - S.yaw), Math.cos(al - S.yaw)); if (Math.abs(df) < 1.2) S.yaw += df * Math.min(1, 5 * dt); } } }
      // ped aur khambe
      if (ao > 4) for (const c of W.colliders(S.z)) for (const q of [-.95, .95]) { const px = S.x + f2x * q, pz = S.z + f2z * q, dx = px - c.x, dz = pz - c.z, rr = c.r + .72, d2 = dx * dx + dz * dz; if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, vn = S.vx * nx + S.vz * nz; S.x += nx * (rr - d); S.z += nz * (rr - d); if (vn < 0) { if (vn < -1) S.hit = .4; S.vx -= nx * vn * 1.25; S.vz -= nz * vn * 1.25; S.vx *= .8; S.vz *= .8; vP += vn * .06; } } }
      S.v = S.vx * f2x + S.vz * f2z; S.acc = G.damp(S.acc, a, 8, dt); S.lat = G.damp(S.lat, yr * vf, 9, dt);
      // body ka jhukna (suspension springs)
      const tp = G.clamp(S.acc * .0075, -.055, .035), tr = G.clamp(S.lat * .0085, -.07, .07); vP += ((tp - bPitch) * 95 - vP * 11) * dt; bPitch += vP * dt; vR += ((tr - bRoll) * 85 - vR * 10) * dt; bRoll += vR * dt;
      const rough = S.off ? G.noise(S.x * 1.3, S.z * 1.3) * .035 * Math.min(1, sp / 8) : G.noise(S.x * .8, S.z * .5) * .004 * Math.min(1, sp / 15); vY += ((rough - bY) * 130 - vY * 13) * dt; bY += vY * dt;
      spin += S.v / C.WR * dt; let g = 1; while (g < 5 && sp > RAT[g]) g++; S.gear = S.v < -.3 ? -1 : g; const lo = g > 1 ? RAT[g - 1] * .62 : 0; S.rpm = G.damp(S.rpm, 900 + (sp - lo) / (RAT[g] - lo) * 4300 * (g === 1 ? .9 : 1) + t * 350, 9, dt);
    };
    // har frame: gaadi ko zameen par bithana
    S.apply = function (dt) {
      const c = Math.cos(S.yaw), s = Math.sin(S.yaw), h = []; for (const [x, z] of [[-C.TRACK, C.AX_F], [C.TRACK, C.AX_F], [-C.TRACK, C.AX_R], [C.TRACK, C.AX_R]]) h.push(G.ground(S.x + x * c + z * s, S.z - x * s + z * c));
      const k = S.off ? 14 : 30, f = (h[0] + h[1]) / 2, r = (h[2] + h[3]) / 2; S.y = G.damp(S.y, (f * C.AX_R - r * C.AX_F) / C.base, k, dt); S.pitch = G.damp(S.pitch, Math.atan((f - r) / C.base), k * .7, dt); S.roll = G.damp(S.roll, Math.atan((h[1] + h[3] - h[0] - h[2]) / 2 / (C.TRACK * 2)), k * .7, dt);
      if (Math.abs(S.y - (f + r) / 2) > .35) S.y = (f + r) / 2;
      car.root.position.set(S.x, S.y, S.z); car.root.rotation.set(S.pitch, S.yaw, S.roll); car.tilt.rotation.set(bPitch, 0, bRoll); car.tilt.position.y = bY;
      const P = [[-C.TRACK, C.AX_F], [C.TRACK, C.AX_F], [-C.TRACK, C.AX_R], [C.TRACK, C.AX_R]];
      car.wheels.forEach((w, i) => { let q = 0, bd = 1e9; P.forEach((p, j) => { const d = Math.hypot(p[0] - w.x, p[1] - w.z); if (d < bd) { bd = d; q = j; } }); const pl = S.y + P[q][0] * Math.sin(S.roll) - P[q][1] * Math.sin(S.pitch); wy[q] = G.damp(wy[q], G.clamp(h[q] - pl, -.07, .07), 25, dt); if (w.base === undefined) w.base = w.st.position.y; w.st.position.y = w.base + wy[q]; if (w.z < 0) w.st.rotation.y = -S.steer * 1.05; w.spin.rotation.x = -spin * w.dir; });
    };
    return S;
  };

  // ---------- Camera ----------
  G.Cam = function (camera, el, S) {
    const MODES = ['Peeche', 'Paas', 'Bonnet', 'Cinema'], pos = new THREE.Vector3(), look = new THREE.Vector3(), t = new THREE.Vector3(), q = new THREE.Vector3(); let mode = 0, yaw = 0, pit = 0, idle = 9, drag = null, zoom = 1, cy = 0, first = true, shot = 0, shotT = 99, sp = new THREE.Vector3(), shake = 0;
    el.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); }); el.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag[0]) * .006; pit = G.clamp(pit + (e.clientY - drag[1]) * .004, -.25, 1.1); drag = [e.clientX, e.clientY]; idle = 0; }); const up = () => { drag = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { zoom = G.clamp(zoom * (1 + e.deltaY * .0008), .62, 2.4); e.preventDefault(); }, { passive: false });
    return {
      get mode() { return mode; }, next() { mode = (mode + 1) % 4; first = true; shotT = 99; yaw = pit = 0; return MODES[mode]; }, set(m) { mode = m; first = true; shotT = 99; }, snap() { first = true; shotT = 99; }, free(y, p, z) { yaw = y; pit = p; zoom = z || 1; idle = -1e9; first = true; },
      update(dt) {
        idle += dt; if (!drag && idle > 2.2 && Math.abs(S.v) > 2) { yaw = G.damp(yaw, 0, 2.2, dt); pit = G.damp(pit, 0, 2.2, dt); } yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        const f = -Math.sin(S.yaw), fz = -Math.cos(S.yaw), v = Math.abs(S.v); let fov = 50, near = .25; const port = camera.aspect < 1 ? 1.28 : 1;
        if (mode === 2) { const c = Math.cos(S.yaw + yaw), s = Math.sin(S.yaw + yaw); pos.set(S.x + f * .93, S.y + 1.20 + Math.sin(S.pitch) * .93, S.z + fz * .93); look.set(pos.x - s * 10, pos.y + S.pitch * 10 - .55 - pit * 8, pos.z - c * 10); fov = 62 + v * .28; }
        else if (mode === 3) {
          shotT += dt; if (shotT > 7.5 || q.set(S.x, S.y, S.z).distanceTo(sp) > (shot === 0 ? 95 : 1e9)) { shotT = 0; shot = (shot + 1) % 5; const a = 30 + v * 1.6, z = S.z - a, r = G.rowInfo(z), sd = Math.random() < .5 ? -1 : 1, o = sd * (5.2 + Math.random() * 2); sp.set(r.x + o * r.q, 0, z); sp.y = Math.max(G.height(sp.x, z), r.y) + .55 + Math.random() * 1.1; }
          const rx = -fz, rz = f, T = shotT; look.set(S.x, S.y + .75, S.z);
          if (shot === 0) { pos.copy(sp); fov = G.clamp(1900 / Math.max(pos.distanceTo(look) * 2.2, 18), 14, 52); } else if (shot === 1) { pos.set(S.x + f * (4.6 - T * .15) - rx * 2.3, S.y + .62, S.z + fz * (4.6 - T * .15) - rz * 2.3); fov = 40; } else if (shot === 2) { pos.set(S.x - f * 10 + rx * 1.5, S.y + 5.5 + T * .4, S.z - fz * 10 + rz * 1.5); look.x += f * 9; look.z += fz * 9; fov = 48; } else if (shot === 3) { pos.set(S.x + rx * 3.3 - f * (1.6 - T * .3), S.y + .55, S.z + rz * 3.3 - fz * (1.6 - T * .3)); look.y -= .15; fov = 46; } else { const a = S.yaw + 2.6 + T * .16; pos.set(S.x + Math.sin(a) * 6.3, S.y + 1.3, S.z + Math.cos(a) * 6.3); fov = 38; }
        } else {
          const D = (mode ? 4.35 : 5.9) * zoom * port + v * .022, H = (mode ? 1.45 : 1.95) * (zoom * .6 + .4); if (first) cy = S.yaw; let d = S.yaw - cy; d = Math.atan2(Math.sin(d), Math.cos(d)); cy += d * (1 - Math.exp(-(3.2 + v * .1) * dt)); if (first) cy = S.yaw;
          const a = cy + yaw, pc = Math.cos(pit * .9), dist = D * pc; t.set(S.x + Math.sin(a) * dist, S.y + H + Math.sin(pit) * D, S.z + Math.cos(a) * dist); pos.x = t.x; pos.z = t.z; pos.y = first ? t.y : G.damp(pos.y, t.y, 7, dt); if (Math.abs(pos.y - t.y) > 1.5) pos.y = t.y;
          const la = Math.cos(yaw) * (1.6 + v * .05); look.set(S.x + f * la, S.y + .92 + S.pitch * la * .6, S.z + fz * la); fov = 47 + v * .42;
        }
        if (mode !== 2) { const g = Math.max(G.ground(pos.x, pos.z), 0) + .38; if (pos.y < g) pos.y = g; }
        shake = G.damp(shake, S.hit > 0 ? .05 : S.off ? Math.min(v * .0012, .014) : v * .00016, 10, dt); if (mode !== 3) { const T = performance.now() * .001; pos.x += Math.sin(T * 41) * shake; pos.y += Math.sin(T * 53 + 1) * shake; }
        camera.position.copy(pos); camera.up.set(0, 1, 0); camera.near = near; camera.fov = first ? fov : G.damp(camera.fov, fov, mode === 3 ? 60 : 4, dt); camera.updateProjectionMatrix();
        camera.updateMatrixWorld(); // world group ke andar hai, isliye local lookAt
        M.lookAt(pos, look, camera.up); camera.quaternion.setFromRotationMatrix(M); if (mode < 3) camera.rotateZ(-S.lat * .0022); first = false;
      }
    };
  };
  const M = new THREE.Matrix4();
})();
