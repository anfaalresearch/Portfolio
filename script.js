(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const pin = matchMedia('(min-width: 851px) and (min-height: 681px)');
  const hero = document.getElementById('heroScroll');
  const stage = document.getElementById('heroStage');
  const scene = document.getElementById('scene');
  const nav = document.getElementById('siteNav');
  const menu = document.getElementById('navLinks');
  const toggle = document.getElementById('menuToggle');
  const bar = document.getElementById('sceneProgress');
  const coordinate = document.getElementById('sceneCoordinate');
  const canvas = document.getElementById('sceneCanvas');
  const ctx = canvas.getContext('2d');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let frame = 0, target = 0, current = 0, pointerX = 0, pointerY = 0, leanX = 0, leanY = 0;
  let width = 0, height = 0, heroTop = 0, travel = 1;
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
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    heroTop = hero.getBoundingClientRect().top + window.scrollY;
    travel = pin.matches ? Math.max(1, hero.offsetHeight - stage.offsetHeight) : Math.max(1, hero.offsetHeight * .65);
    if (window.innerWidth > 600) setMenu(false);
    scroll();
  }
  function scroll() {
    nav.classList.toggle('scrolled', window.scrollY > 20);
    target = reduced.matches ? 0 : clamp((window.scrollY - heroTop) / travel, 0, 1);
    schedule();
  }
  // Projected floor moves through depth with scroll. Draw only when values change.
  function drawField(p) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const fx = width * (width > 850 ? .76 : .6) + leanX * 1.5;
    const fy = height * .64 + leanY * 1.5;
    for (let row = 0; row < 29; row++) {
      const depth = ((row + p * 12) % 29) * 65 + 80;
      const s = 440 / (depth + 380), y = fy + 185 * s, alpha = .05 + s * .13;
      ctx.strokeStyle = `rgba(154,190,160,${alpha})`;
      ctx.beginPath(); ctx.moveTo(fx - 1600 * s, y); ctx.lineTo(fx + 1600 * s, y); ctx.stroke();
      for (let col = -12; col <= 12; col++) {
        ctx.fillStyle = `rgba(190,223,166,${alpha * 2})`;
        ctx.fillRect(fx + col * 115 * s, y, Math.max(1, 2 * s), Math.max(1, 2 * s));
      }
    }
    ctx.strokeStyle = 'rgba(154,190,160,.09)';
    for (let col = -12; col <= 12; col++) {
      ctx.beginPath(); ctx.moveTo(fx + col * 115 * .18, fy + 185 * .18); ctx.lineTo(fx + col * 115, fy + 185); ctx.stroke();
    }
    for (let i = 0; i < 22; i++) {
      const x = width * (.52 + ((i * .137 + p * .13) % .48));
      const y = ((i * .173 - p * (.18 + (i % 3) * .12) + 2) % 1) * height;
      const size = i % 3 === 0 ? 4 : 2;
      ctx.fillStyle = i % 4 === 0 ? '#c7f77b88' : '#95b4ad44';
      ctx.fillRect(x, y, size, size);
    }
  }
  function render() {
    frame = 0;
    current += (target - current) * .15;
    leanX += (pointerX - leanX) * .12; leanY += (pointerY - leanY) * .12;
    if (Math.abs(target - current) < .0001) current = target;
    const p = current, turn = p * 105;
    scene.style.setProperty('--turn', `${turn.toFixed(3)}deg`);
    scene.style.setProperty('--spread', `${(Math.sin(p * Math.PI * .85) * 70).toFixed(3)}px`);
    scene.style.setProperty('--rise', `${(-p * 18).toFixed(3)}px`);
    scene.style.setProperty('--orbit', `${(Math.sin(p * Math.PI * 2) * 20).toFixed(3)}px`);
    scene.style.setProperty('--zoom', (1 - p * .12).toFixed(4));
    scene.style.setProperty('--lean-x', `${leanX.toFixed(3)}deg`);
    scene.style.setProperty('--lean-y', `${leanY.toFixed(3)}deg`);
    bar.style.transform = `scaleX(${p})`;
    coordinate.textContent = `${String(Math.round(turn)).padStart(3, '0')}°`;
    drawField(p);
    if (Math.abs(target - current) > .0001 || Math.abs(pointerX - leanX) > .01 || Math.abs(pointerY - leanY) > .01) schedule();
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
