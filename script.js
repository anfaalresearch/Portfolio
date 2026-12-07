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
  // Draw only when scroll or pointer values change.
  const panels = [...document.querySelectorAll('[data-story]')];
  // Perspective projection: the camera advances along the helix's longitudinal axis.
  // All geometry is in world space; objects expand toward the viewer and pass behind.
  function drawField(p) {
    if (!ctx) return;
    ctx.clearRect(0,0,width,height);
    const focal=Math.max(width,height)*.78;
    const camera=-420+p*10200;
    const roll=p*.7;
    const cx=width*.5+leanX*3,cy=height*.5+leanY*3;
    function project(x,y,z){
      const dz=z-camera;
      if(dz<85)return null;
      const bend=Math.sin(z*.0006)*100;
      const rx=(x+bend)*Math.cos(roll)-y*Math.sin(roll);
      const ry=(x+bend)*Math.sin(roll)+y*Math.cos(roll);
      const scale=focal/dz;
      return {x:cx+rx*scale,y:cy+ry*scale,s:scale,z:dz};
    }
    function helix(z,side){
      const angle=z*.0048+side*Math.PI;
      return project(Math.cos(angle)*370,Math.sin(angle)*370,z);
    }
    function fog(z){return Math.min(1,(z-85)/240)*Math.max(0,1-z/4400);}
    // Render back to front so the near backbone occludes the far segments.
    const far=camera+4200,near=Math.max(0,camera+90);
    for(let z=Math.floor(far/12)*12;z>near;z-=12){
      for(let side=0;side<2;side++){
        const a=helix(z,side),b=helix(z-12,side);
        if(!a||!b)continue;
        const alpha=fog(a.z);
        ctx.lineCap='butt';
        ctx.strokeStyle='rgba(110,110,110,'+alpha*.7+')';ctx.lineWidth=Math.min(65,20*a.s);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        ctx.strokeStyle='rgba(240,240,240,'+alpha*.8+')';ctx.lineWidth=Math.min(32,7*a.s);
        ctx.beginPath();ctx.moveTo(a.x-2*a.s,a.y-2*a.s);ctx.lineTo(b.x-2*b.s,b.y-2*b.s);ctx.stroke();
      }
      if(z%144===0){
        const a=helix(z,0),b=helix(z,1);
        if(!a||!b)continue;
        const alpha=fog(a.z);
        ctx.strokeStyle='rgba(180,180,180,'+alpha*.3+')';ctx.lineWidth=Math.max(.5,3*a.s);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        for(const q of [a,b]){
          const radius=Math.min(32,12*q.s);
          const g=ctx.createRadialGradient(q.x-radius*.3,q.y-radius*.3,0,q.x,q.y,radius);
          g.addColorStop(0,'rgba(255,255,255,'+alpha+')');g.addColorStop(1,'rgba(80,80,80,'+alpha*.65+')');
          ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y,radius,0,Math.PI*2);ctx.fill();
        }
        if(z%576===0&&a.z>400&&a.z<2400){
          const words=['C++','{ logic }','<html>','CSS','JavaScript','API','Python','AI'];
          const word=words[(Math.round(z/576))%words.length];
          ctx.font=Math.min(32,16*a.s)+'px monospace';ctx.fillStyle='rgba(220,220,220,'+alpha*.65+')';
          ctx.fillText(word,a.x+22*a.s,a.y-22*a.s);
        }
      }
    }
    // Sparse dust emphasises forward camera travel without obscuring content.
    for(let i=0;i<100;i++){
      const z=i*157;
      const q=project(Math.sin(i*51)*1000,Math.cos(i*37)*900,z);
      if(!q||q.z>4200)continue;
      ctx.fillStyle='rgba(255,255,255,'+fog(q.z)*.35+')';
      ctx.fillRect(q.x,q.y,Math.min(3,q.s),Math.min(3,q.s));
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
  function render() {
    frame = 0;
    current += (target - current) * .15;
    leanX += (pointerX - leanX) * .12; leanY += (pointerY - leanY) * .12;
    if (Math.abs(target - current) < .0001) current = target;
    const p = current;
    bar.style.transform = `scaleX(${p})`;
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
