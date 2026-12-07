(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const hero = document.getElementById('heroScroll');
  const stage = document.getElementById('heroStage');
  const nav = document.getElementById('siteNav');
  const menu = document.getElementById('navLinks');
  const toggle = document.getElementById('menuToggle');
  const bar = document.getElementById('sceneProgress');
  const canvas = document.getElementById('sceneCanvas');
  const ctx = canvas.getContext('2d');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let frame = 0, lastTime = 0, target = 0, current = 0, pointerX = 0, pointerY = 0, leanX = 0, leanY = 0;
  let width = 0, height = 0, heroTop = 0, travel = 1;
  const orbCanvas = document.createElement('canvas');
  orbCanvas.width = 64; orbCanvas.height = 64;
  const orbCtx = orbCanvas.getContext('2d');
  if (orbCtx) {
    const g = orbCtx.createRadialGradient(22, 22, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(80,80,80,0.65)');
    orbCtx.fillStyle = g;
    orbCtx.beginPath(); orbCtx.arc(32, 32, 32, 0, Math.PI * 2); orbCtx.fill();
  }
  function setMenu(open) { menu.classList.toggle('open', open); toggle.setAttribute('aria-expanded', String(open)); }
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('pointerdown', event => { if (!nav.contains(event.target)) setMenu(false); });
  document.getElementById('year').textContent = new Date().getFullYear();
  function schedule() { if (!frame && !document.hidden) frame = requestAnimationFrame(render); }
  function measure() {
    document.documentElement.classList.toggle('motion-enabled', !reduced.matches);
    width = stage.clientWidth; height = stage.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const cw = Math.round(width * dpr), ch = Math.round(height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    heroTop = hero.getBoundingClientRect().top + window.scrollY;
    travel = !reduced.matches ? Math.max(1, hero.offsetHeight - stage.offsetHeight) : Math.max(1, hero.offsetHeight * .65);
    if (window.innerWidth > 600) setMenu(false);
    scroll();
  }
  function scroll() {
    nav.classList.toggle('scrolled', window.scrollY > 20);
    target = reduced.matches ? 0 : clamp((window.scrollY - heroTop) / travel, 0, 1);
    schedule();
  }
  // Draw only when scroll or pointer values change.
  const panels = [...document.querySelectorAll('[data-story]')];
  // Perspective projection: the camera flies along a curved 3D spline with tangent aim and banking.
  // All geometry is built in world space along the curve's frame; segments clip cleanly at the near plane.
  const NEAR_Z = 85;
  function spine(z) {
    const x =
      Math.sin(z * 0.00042) * 780 +
      Math.cos(z * 0.00089 + 0.7) * 280 +
      Math.sin(z * 0.00145 - 0.4) * 95;
    const y =
      Math.cos(z * 0.00048 - 0.5) * 520 +
      Math.sin(z * 0.00098 + 1.1) * 210 +
      Math.cos(z * 0.00155 + 0.3) * 75;
    return { x, y, z };
  }
  function spineFrame(z) {
    const c = spine(z);
    const p0 = spine(z - 16);
    const p1 = spine(z + 16);
    let tx = p1.x - p0.x, ty = p1.y - p0.y, tz = 32;
    const tLen = Math.hypot(tx, ty, tz);
    tx /= tLen; ty /= tLen; tz /= tLen;
    // Normal = normalize(cross((0, 1, 0), T)) — safe because T.z is always strongly positive.
    let nx = tz, nz = -tx;
    const nLen = Math.hypot(nx, nz) || 1;
    nx /= nLen; nz /= nLen;
    // Binormal = cross(T, N) with ny === 0.
    const bx = ty * nz;
    const by = tz * nx - tx * nz;
    const bz = -ty * nx;
    return { c, nx, nz, bx, by, bz };
  }
  function drawField(p) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const focal = Math.max(width, height) * 0.78;
    const camZ = -420 + p * 10200;
    const camBase = spine(camZ);
    const orbitAngle = p * Math.PI * 3.0;
    const orbitRadius = 85 + 55 * Math.sin(p * Math.PI * 2.5);
    const cam = {
      x: camBase.x + Math.cos(orbitAngle) * orbitRadius,
      y: camBase.y + Math.sin(orbitAngle) * orbitRadius * 0.75,
      z: camZ
    };
    const aimBase = spine(camZ + 680);
    const aim = {
      x: aimBase.x + leanX * 10,
      y: aimBase.y + leanY * 8,
      z: aimBase.z
    };
    let fx = aim.x - cam.x, fy = aim.y - cam.y, fz = aim.z - cam.z;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    fx /= fLen; fy /= fLen; fz /= fLen;
    let r0x = fz, r0z = -fx;
    const rLen = Math.hypot(r0x, r0z) || 1;
    r0x /= rLen; r0z /= rLen;
    const u0x = fy * r0z, u0y = fz * r0x - fx * r0z, u0z = -fy * r0x;

    // Bank into horizontal turns while gently rolling through the scroll journey.
    const sPrev = spine(camZ - 140), sNext = spine(camZ + 380);
    const turn = (sNext.x - camBase.x) / 380 - (camBase.x - sPrev.x) / 140;
    const bank = clamp(turn * 340, -0.42, 0.42);
    const roll = p * 1.3 + bank;
    const cosR = Math.cos(roll), sinR = Math.sin(roll);
    const rx = r0x * cosR + u0x * sinR, ry = u0y * sinR, rz = r0z * cosR + u0z * sinR;
    const ux = -r0x * sinR + u0x * cosR, uy = u0y * cosR, uz = -r0z * sinR + u0z * cosR;

    const cx = width * 0.5 + leanX * 2.5, cy = height * 0.5 + leanY * 2.5;
    function toView(x, y, z) {
      const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
      return {
        vx: dx * rx + dy * ry + dz * rz,
        vy: dx * ux + dy * uy + dz * uz,
        cz: dx * fx + dy * fy + dz * fz
      };
    }
    function projectView(v) {
      const scale = focal / v.cz;
      return { x: cx + v.vx * scale, y: cy + v.vy * scale, s: scale, z: v.cz };
    }
    function clipSegment(va, vb) {
      if (va.cz < NEAR_Z && vb.cz < NEAR_Z) return null;
      let a = va, b = vb;
      if (a.cz < NEAR_Z) {
        const t = (NEAR_Z - a.cz) / (b.cz - a.cz);
        a = { vx: a.vx + (b.vx - a.vx) * t, vy: a.vy + (b.vy - a.vy) * t, cz: NEAR_Z };
      } else if (b.cz < NEAR_Z) {
        const t = (NEAR_Z - b.cz) / (a.cz - b.cz);
        b = { vx: b.vx + (a.vx - b.vx) * t, vy: b.vy + (a.vy - b.vy) * t, cz: NEAR_Z };
      }
      return [projectView(a), projectView(b)];
    }
    function helixView(frame, z, side) {
      const angle = z * 0.0048 + side * Math.PI;
      const radius = 370 + Math.sin(z * 0.0008) * 28;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      return toView(
        frame.c.x + (ca * frame.nx + sa * frame.bx) * radius,
        frame.c.y + sa * frame.by * radius,
        frame.c.z + (ca * frame.nz + sa * frame.bz) * radius
      );
    }
    function fog(z) { return Math.min(1, (z - NEAR_Z) / 240) * Math.max(0, 1 - z / 4400); }

    ctx.lineJoin = 'round';
    ctx.textBaseline = 'middle';

    // Render back to front in depth-sorted slices so joints never double-blend or crack.
    const far = camZ + 4300, near = Math.max(0, camZ - 260);
    let z = Math.floor(far / 144) * 144;
    let currFrame = spineFrame(z);
    while (z > near) {
      const farBand = z - camZ > 1500;
      const sliceSpan = farBand ? 144 : 72;
      const subStep = farBand ? 36 : 18;
      const sliceEnd = Math.max(0, z - sliceSpan);

      // Collect sub-frames for this slice from back to front.
      const frames = [{ z, f: currFrame }];
      for (let zs = z - subStep; zs >= sliceEnd; zs -= subStep) {
        frames.push({ z: zs, f: spineFrame(zs) });
      }
      const nextFrame = frames[frames.length - 1].f;

      // Sort the two helix strands by midpoint depth so the nearer strand occludes the farther one.
      const midIdx = Math.floor(frames.length / 2);
      const midZ = frames[midIdx].z;
      const midF = frames[midIdx].f;
      const cz0 = helixView(midF, midZ, 0).cz;
      const cz1 = helixView(midF, midZ, 1).cz;
      const order = cz0 >= cz1 ? [0, 1] : [1, 0];

      // Draw farther strand, then rung+orbs at z, then nearer strand.
      for (let oi = 0; oi < 2; oi++) {
        const side = order[oi];
        if (oi === 1 && z % 144 === 0 && z >= 0) {
          const va = helixView(currFrame, z, 0), vb = helixView(currFrame, z, 1);
          const rung = clipSegment(va, vb);
          if (rung) {
            const [ra, rb] = rung;
            const alpha = fog((ra.z + rb.z) * 0.5);
            if (alpha > 0.01) {
              ctx.lineCap = 'round';
              ctx.strokeStyle = 'rgba(180,180,180,' + (alpha * 0.3) + ')';
              ctx.lineWidth = Math.max(0.5, 3 * ((ra.s + rb.s) * 0.5));
              ctx.beginPath(); ctx.moveTo(ra.x, ra.y); ctx.lineTo(rb.x, rb.y); ctx.stroke();
            }
          }
          for (const v of [va, vb]) {
            if (v.cz < NEAR_Z) continue;
            const q = projectView(v);
            const alpha = fog(q.z);
            if (alpha <= 0.01) continue;
            const radius = Math.min(32, 12 * q.s);
            ctx.globalAlpha = alpha;
            ctx.drawImage(orbCanvas, q.x - radius, q.y - radius, radius * 2, radius * 2);
            ctx.globalAlpha = 1;
          }
          if (z % 576 === 0 && va.cz > 400 && va.cz < 2400) {
            const a = projectView(va);
            const alpha = fog(a.z);
            const words = ['C++', '{ logic }', '<html>', 'CSS', 'JavaScript', 'API', 'Python', 'AI'];
            const word = words[Math.round(z / 576) % words.length];
            ctx.font = Math.min(32, 16 * a.s) + 'px monospace';
            ctx.fillStyle = 'rgba(220,220,220,' + (alpha * 0.65) + ')';
            ctx.fillText(word, a.x + 22 * a.s, a.y - 22 * a.s);
          }
        }

        const segs = [];
        let maxZ = 0, sSum = 0;
        for (let i = 0; i < frames.length - 1; i++) {
          const va = helixView(frames[i].f, frames[i].z, side);
          const vb = helixView(frames[i + 1].f, frames[i + 1].z, side);
          const seg = clipSegment(va, vb);
          if (!seg) continue;
          segs.push(seg);
          maxZ = Math.max(maxZ, seg[0].z, seg[1].z);
          sSum += (seg[0].s + seg[1].s) * 0.5;
        }
        if (!segs.length) continue;
        const alpha = fog(maxZ);
        if (alpha <= 0.005) continue;
        const sAvg = sSum / segs.length;

        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(110,110,110,' + (alpha * 0.7) + ')';
        ctx.lineWidth = Math.min(65, 20 * sAvg);
        ctx.beginPath();
        ctx.moveTo(segs[0][0].x, segs[0][0].y);
        for (let i = 0; i < segs.length; i++) {
          if (i > 0 && (Math.abs(segs[i][0].x - segs[i - 1][1].x) > 1 || Math.abs(segs[i][0].y - segs[i - 1][1].y) > 1)) {
            ctx.moveTo(segs[i][0].x, segs[i][0].y);
          }
          ctx.lineTo(segs[i][1].x, segs[i][1].y);
        }
        ctx.stroke();

        if (alpha > 0.06 && sAvg > 0.12) {
          ctx.lineCap = 'butt';
          ctx.strokeStyle = 'rgba(240,240,240,' + (alpha * 0.8) + ')';
          ctx.lineWidth = Math.min(32, 7 * sAvg);
          ctx.beginPath();
          ctx.moveTo(segs[0][0].x - 2 * segs[0][0].s, segs[0][0].y - 2 * segs[0][0].s);
          for (let i = 0; i < segs.length; i++) {
            const p0 = segs[i][0], p1 = segs[i][1];
            if (i > 0 && (Math.abs(p0.x - segs[i - 1][1].x) > 1 || Math.abs(p0.y - segs[i - 1][1].y) > 1)) {
              ctx.moveTo(p0.x - 2 * p0.s, p0.y - 2 * p0.s);
            }
            ctx.lineTo(p1.x - 2 * p1.s, p1.y - 2 * p1.s);
          }
          ctx.stroke();
        }
      }

      if (sliceEnd <= 0) break;
      z = sliceEnd;
      currFrame = nextFrame;
    }

    // Sparse dust follows the curved corridor to emphasise forward travel without clutter.
    for (let i = 0; i < 100; i++) {
      const dz = i * 157;
      const sp = spine(dz);
      const v = toView(sp.x + Math.sin(i * 51) * 950, sp.y + Math.cos(i * 37) * 850, dz);
      if (v.cz < NEAR_Z || v.cz > 4200) continue;
      const q = projectView(v);
      ctx.fillStyle = 'rgba(255,255,255,' + (fog(q.z) * 0.35) + ')';
      ctx.fillRect(q.x, q.y, Math.min(3, q.s), Math.min(3, q.s));
    }
    const section=Math.min(3,Math.floor(p*4)),local=p*4-section;
    panels.forEach((panel,i)=>{
      const active=i===section;
      panel.classList.toggle('is-current',active);
      panel.inert=!active&&!reduced.matches;
      panel.setAttribute('aria-hidden',String(!active&&!reduced.matches));
      if(reduced.matches){panel.style.opacity='1';return;}
      const enter=section===0?1:Math.min(1,local/.16);
      const leave=section===3?1:Math.min(1,(1-local)/.16);
      panel.style.opacity=active?String(Math.max(0,Math.min(enter,leave))):'0';
      panel.style.transform='translateY('+((1-enter)*45-(1-leave)*45)+'px)';
    });
  }
  function render(now) {
    frame = 0;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;
    const smooth = 1 - Math.exp(-10 * dt);
    current += (target - current) * smooth;
    leanX += (pointerX - leanX) * smooth; leanY += (pointerY - leanY) * smooth;
    if (Math.abs(target - current) < .0001) current = target;
    const p = current;
    bar.style.transform = `scaleX(${p})`;
    drawField(p);
    if (Math.abs(target - current) > .0001 || Math.abs(pointerX - leanX) > .01 || Math.abs(pointerY - leanY) > .01) schedule();
    else lastTime = 0;
  }
  stage.addEventListener('pointermove', event => {
    if (!fine.matches || reduced.matches) return;
    const rect = stage.getBoundingClientRect();
    pointerX = clamp((event.clientX - rect.left) / rect.width - .5, -.5, .5) * 14;
    pointerY = clamp((event.clientY - rect.top) / rect.height - .5, -.5, .5) * -10;
    schedule();
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { pointerX = pointerY = 0; schedule(); });
  // Measure a stationary shell. Only the inner surface tilts, avoiding feedback jitter.
  const shells = [...document.querySelectorAll('.tilt-shell')];
  const resetCard = shell => {
    shell.classList.remove('is-hovered');
    const surface = shell.querySelector('.card-surface');
    surface.style.setProperty('--rx', '0deg'); surface.style.setProperty('--ry', '0deg'); surface.style.setProperty('--light', '0');
  };
  shells.forEach(shell => {
    const surface = shell.querySelector('.card-surface');
    shell.addEventListener('pointermove', event => {
      if (!fine.matches || reduced.matches || event.pointerType === 'touch') return;
      const rect = shell.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / rect.width, 0, 1), y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      shell.classList.add('is-hovered');
      surface.style.setProperty('--rx', `${((.5 - y) * 12).toFixed(2)}deg`);
      surface.style.setProperty('--ry', `${((x - .5) * 12).toFixed(2)}deg`);
      surface.style.setProperty('--light-x', `${x * 100}%`); surface.style.setProperty('--light-y', `${y * 100}%`); surface.style.setProperty('--light', '1');
    }, { passive: true });
    ['pointerleave', 'pointercancel'].forEach(type => shell.addEventListener(type, () => resetCard(shell)));
  });
  function resetMotion() { pointerX = pointerY = leanX = leanY = 0; current = 0; shells.forEach(resetCard); measure(); }
  reduced.addEventListener('change', resetMotion); fine.addEventListener('change', resetMotion);
  window.addEventListener('scroll', scroll, { passive: true }); window.addEventListener('resize', measure);
  window.addEventListener('blur', () => { pointerX = pointerY = 0; shells.forEach(resetCard); schedule(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else schedule(); });
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
})();
