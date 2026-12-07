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
    travel = !reduced.matches ? Math.max(1, hero.offsetHeight - stage.offsetHeight) : Math.max(1, hero.offsetHeight * .65);
    if (window.innerWidth > 600) setMenu(false);
    scroll();
  }
  function scroll() {
    nav.classList.toggle('scrolled', window.scrollY > 20);
    target = reduced.matches ? 0 : clamp((window.scrollY - heroTop) / travel, 0, 1);
    schedule();
  }
  // Projected floor moves through depth with scroll. Draw only when values change.
  const chapters = [
    ['01 / FOUNDATIONS', 'Everything starts with a small instruction. I’m building a foundation in C, C++, logic, and problem solving.'],
    ['02 / STRUCTURE', 'Instructions become interfaces. HTML and CSS give ideas structure, shape, and a place on the web.'],
    ['03 / INTERACTION', 'The interface begins to respond. My next step is JavaScript: events, the DOM, and connections through APIs.'],
    ['04 / POSSIBILITY', 'The strand keeps growing. Ahead are Python, machine learning, and experiments that turn curiosity into understanding.']
  ];
  let chapter = -1;
  function drawField(p) {
    if (!ctx) return;
    ctx.clearRect(0,0,width,height);
    const rect=scene.getBoundingClientRect(), base=stage.getBoundingClientRect();
    const cx=rect.left-base.left+rect.width*.5;
    const cy=rect.top-base.top+rect.height*.5;
    const radius=Math.min(rect.width*.28,150);
    const span=Math.max(150,rect.height-70);
    const camera=p*1800;
    const point=(world,side)=>{
      const angle=world*.013+p*.9+side*Math.PI;
      const depth=Math.cos(angle);
      return {x:cx+Math.sin(angle)*radius*(.85+depth*.13)+leanX*2,y:cy+(world-camera)*.72,z:depth};
    };
    ctx.save();
    ctx.beginPath();ctx.rect(rect.left-base.left,rect.top-base.top+22,rect.width,span);ctx.clip();
    const low=camera-span, high=camera+span;
    for(let world=Math.floor(low/28)*28;world<high;world+=28){
      const a=point(world,0),b=point(world,1);
      ctx.strokeStyle='rgba(255,255,255,.24)';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      for(const q of [a,b]){
        ctx.fillStyle='rgba(255,255,255,'+(.45+(q.z+1)*.25)+')';
        ctx.beginPath();ctx.arc(q.x,q.y,2.5+(q.z+1),0,Math.PI*2);ctx.fill();
      }
      if(Math.round(world/28)%6===0){
        const symbols=['{ }','C++','</>','CSS','( )','JS','API','Python','AI'];
        const symbol=symbols[((Math.round(world/168)%symbols.length)+symbols.length)%symbols.length];
        const q=a.z>b.z?a:b;
        ctx.font='12px monospace';ctx.textAlign=q.x>cx?'left':'right';ctx.fillStyle='#fff';
        ctx.fillText(symbol,q.x+(q.x>cx?18:-18),q.y+4);
      }
    }
    for(let side=0;side<2;side++){
      for(let world=low;world<high;world+=5){
        const a=point(world,side),b=point(world+5,side);
        ctx.strokeStyle='rgba(255,255,255,'+(.3+(a.z+1)*.33)+')';ctx.lineWidth=2+(a.z+1)*1.1;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
    }
    ctx.restore();
    const next=Math.min(3,Math.floor(p*4));
    if(next!==chapter){
      chapter=next;
      document.querySelector('.eyebrow').textContent=chapters[next][0];
      document.getElementById('chapterText').textContent=chapters[next][1];
    }
    coordinate.textContent=String(next+1).padStart(2,'0')+' / 04';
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
