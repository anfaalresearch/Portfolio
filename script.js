const nav = document.getElementById('siteNav');
const progress = document.getElementById('progress');
const cursorGlow = document.querySelector('.cursor-glow');
const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');

const onScroll = () => {
  const scrollTop = window.scrollY;
  const doc = document.documentElement;
  const maxScroll = doc.scrollHeight - window.innerHeight;
  const percent = maxScroll > 0 ? (scrollTop / maxScroll) * 100 : 0;
  progress.style.width = `${percent}%`;
  nav.classList.toggle('scrolled', scrollTop > 20);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const reveals = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      obs.unobserve(entry.target);
    }
  });
}, { threshold: 0.14, rootMargin: '0px 0px -30px 0px' });
reveals.forEach(el => observer.observe(el));

if (window.matchMedia('(pointer:fine)').matches) {
  window.addEventListener('pointermove', (e) => {
    cursorGlow.style.opacity = '1';
    cursorGlow.style.left = `${e.clientX}px`;
    cursorGlow.style.top = `${e.clientY}px`;
  }, { passive: true });
  document.addEventListener('mouseleave', () => cursorGlow.style.opacity = '0');
}

const setMenu = (open) => {
  mobileMenu.classList.toggle('open', open);
  menuToggle.classList.toggle('active', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
};

menuToggle.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
mobileMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));

const tiltCards = document.querySelectorAll('.learning-card');
if (window.matchMedia('(pointer:fine)').matches) {
  tiltCards.forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${y * -3}deg) rotateY(${x * 3}deg) translateY(-8px)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const id = anchor.getAttribute('href');
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// The opening is a pinned, four-beat story. Scroll position drives the content,
// rather than relying on a large one-off entrance animation.
const heroScroll = document.getElementById('heroScroll');
const heroCopy = document.querySelector('.hero-copy');
const heroVisual = document.getElementById('heroVisual');
const heroStep = document.getElementById('heroStep');
const heroKicker = document.getElementById('heroKicker');
const heroTitle = document.getElementById('heroTitle');
const heroText = document.getElementById('heroText');
const heroProgressFill = document.getElementById('heroProgressFill');
const core = document.getElementById('heroCore');
const coreLabel = document.getElementById('coreLabel');
const coreTitle = document.getElementById('coreTitle');
const coreMeta = document.getElementById('coreMeta');
const tagOne = document.getElementById('tagOne');
const tagTwo = document.getElementById('tagTwo');
const tagThree = document.getElementById('tagThree');

const heroScenes = [
  {
    kicker: 'FIRST-YEAR CS STUDENT', step: '01 / STARTING POINT',
    title: 'Learning.<br><em>Building.</em><br>Exploring.',
    text: 'I’m Anfaal, a first-year Computer Science student exploring how software, the web, and artificial intelligence can turn ideas into something real.',
    label: 'CURRENTLY', core: 'CURIOUS', meta: 'CS / WEB / AI', tags: ['C / C++', 'HTML / CSS', 'NEXT → AI']
  },
  {
    kicker: 'THE FOUNDATION', step: '02 / BUILD THE BASE',
    title: 'Start with<br><em>the fundamentals.</em>',
    text: 'Before the big ideas: logic, problem solving, and the patience to understand what the code is really doing.',
    label: 'FOCUS', core: 'LOGIC', meta: 'C / C++ / CORE', tags: ['POINTERS', 'ALGORITHMS', 'KEEP GOING →']
  },
  {
    kicker: 'MAKE IT REAL', step: '03 / TURN IDEAS INTO TOOLS',
    title: 'Then make<br><em>it useful.</em>',
    text: 'The web is where ideas become tangible. I’m learning to shape clean interfaces, responsive systems, and small things people can actually use.',
    label: 'BUILDING', core: 'WEB', meta: 'HTML / CSS / JS', tags: ['LAYOUT', 'INTERACTION', 'SHIP IT →']
  },
  {
    kicker: 'THE LONG GAME', step: '04 / KEEP MOVING',
    title: 'Curiosity<br><em>has direction.</em>',
    text: 'Next: Python, machine learning, and AI — approached with enough fundamentals to understand the systems, not just use the labels.',
    label: 'NEXT UP', core: 'AI', meta: 'PYTHON / ML / AI', tags: ['PYTHON', 'EXPERIMENTS', 'OPEN ENDED']
  }
];

let activeScene = -1;
const updateHeroStory = () => {
  if (!heroScroll || !heroTitle) return;
  const bounds = heroScroll.getBoundingClientRect();
  const travel = Math.max(1, heroScroll.offsetHeight - window.innerHeight);
  const progressValue = Math.min(1, Math.max(0, -bounds.top / travel));
  heroScroll.style.setProperty('--scroll-y', `${progressValue * 180}px`);
  heroScroll.style.setProperty('--scroll-rotate', `${progressValue * 9}deg`);
  const sceneIndex = Math.min(heroScenes.length - 1, Math.floor(progressValue * heroScenes.length));
  const scene = heroScenes[sceneIndex];
  heroProgressFill.style.width = `${progressValue * 100}%`;
  if (sceneIndex === activeScene) return;
  activeScene = sceneIndex;
  heroScroll.dataset.stage = sceneIndex > 0 ? String(Math.min(2, sceneIndex - 1)) : '0';
  heroCopy.classList.add('is-shifting');
  heroVisual.classList.add('is-shifting');
  window.setTimeout(() => {
    heroKicker.textContent = scene.kicker;
    heroStep.textContent = scene.step;
    heroTitle.innerHTML = scene.title;
    heroText.textContent = scene.text;
    coreLabel.textContent = scene.label;
    coreTitle.textContent = scene.core;
    coreMeta.textContent = scene.meta;
    tagOne.textContent = scene.tags[0];
    tagTwo.textContent = scene.tags[1];
    tagThree.textContent = scene.tags[2];
    core.classList.toggle('is-advanced', sceneIndex === 2);
    core.classList.toggle('is-future', sceneIndex === 3);
    heroCopy.classList.remove('is-shifting');
    heroVisual.classList.remove('is-shifting');
  }, 180);
};

window.addEventListener('scroll', updateHeroStory, { passive: true });
window.addEventListener('resize', updateHeroStory);
updateHeroStory();

if (heroScroll && window.matchMedia('(pointer:fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  heroScroll.addEventListener('pointermove', event => {
    const rect = heroScroll.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    heroScroll.style.setProperty('--pointer-x', `${(px * 5).toFixed(2)}deg`);
    heroScroll.style.setProperty('--pointer-y', `${(py * -4).toFixed(2)}deg`);
    heroScroll.style.setProperty('--pointer-glow-x', `${(px * 22).toFixed(1)}px`);
    heroScroll.style.setProperty('--pointer-glow-y', `${(py * 22).toFixed(1)}px`);
  }, { passive: true });
  heroScroll.addEventListener('pointerleave', () => {
    heroScroll.style.setProperty('--pointer-x', '0deg');
    heroScroll.style.setProperty('--pointer-y', '0deg');
  }, { passive: true });
}

document.getElementById('year').textContent = new Date().getFullYear();

