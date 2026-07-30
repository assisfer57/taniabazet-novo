const progressBar = document.getElementById('progressBar');
const progressTrack = progressBar?.parentElement;
const siteHeader = document.getElementById('siteHeader');
const menuToggle = document.getElementById('menuToggle');
const siteNav = document.getElementById('siteNav');
const heroScroll = document.getElementById('heroScroll');
const mobileCta = document.querySelector('.mobile-cta');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let ticking = false;
let pageScrollable = 1;
let heroThreshold = 40;
let mobileCtaTrigger = Infinity;

function cacheMeasurements() {
  pageScrollable = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  heroThreshold = heroScroll ? Math.max(heroScroll.offsetHeight - 120, 40) : 40;
  mobileCtaTrigger = heroScroll
    ? heroScroll.offsetTop + heroScroll.offsetHeight * 0.78 - window.innerHeight
    : Infinity;
}

function updateScrollUI() {
  const scrollY = window.scrollY;
  if (progressBar) {
    progressBar.style.transform = `scaleX(${Math.min(scrollY / pageScrollable, 1)})`;
  }

  const afterHero = scrollY > heroThreshold;
  siteHeader?.classList.toggle('after-hero', afterHero);
  siteHeader?.classList.toggle('scrolled', afterHero);
  progressTrack?.classList.toggle('after-hero', afterHero);

  if (mobileCta) {
    mobileCta.classList.toggle(
      'visible',
      window.innerWidth <= 820 && scrollY > mobileCtaTrigger
    );
  }

  ticking = false;
}

function requestUpdate() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(updateScrollUI);
}

window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', () => {
  cacheMeasurements();
  requestUpdate();
}, { passive: true });
window.addEventListener('load', () => {
  cacheMeasurements();
  requestUpdate();
}, { once: true });

if (menuToggle && siteNav) {
  menuToggle.addEventListener('click', () => {
    const open = siteNav.classList.toggle('open');
    menuToggle.classList.toggle('active', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  });

  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('open');
      menuToggle.classList.remove('active');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/* Entradas simples: só opacity + transform, uma única vez. */
const revealObserver = new IntersectionObserver((entries, observer) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('in-view');
    observer.unobserve(entry.target);
  }
}, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

document.querySelectorAll('.reveal, .reveal-left, .reveal-right')
  .forEach((item) => revealObserver.observe(item));

/* Vídeos só baixam perto da seção e só rodam quando realmente visíveis. */
const mediaLoadObserver = new IntersectionObserver((entries, observer) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const video = entry.target;
    if (!video.src && video.dataset.src) {
      video.src = video.dataset.src;
      video.load();
    }
    observer.unobserve(video);
  }
}, { rootMargin: '220px 0px', threshold: 0.01 });

const mediaPlayObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const video = entry.target;
    if (entry.isIntersecting && entry.intersectionRatio >= 0.45 && video.src) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }
}, { threshold: [0, 0.45, 0.8] });

document.querySelectorAll('video[data-src]').forEach((video) => {
  mediaLoadObserver.observe(video);
  mediaPlayObserver.observe(video);
});

/* Feedback de toque curto, sem animação contínua. */
document.querySelectorAll('.button, .motion-card, .faq-list details').forEach((element) => {
  element.addEventListener('touchstart', () => element.classList.add('touch-active'), { passive: true });
  element.addEventListener('touchend', () => {
    setTimeout(() => element.classList.remove('touch-active'), 100);
  }, { passive: true });
});

prefersReducedMotion.addEventListener?.('change', () => {
  document.documentElement.classList.toggle('reduce-motion', prefersReducedMotion.matches);
});

/* Hero reconstruída em camadas: entrada única e movimento CSS leve, sem zoom. */
(function setupLayeredHero() {
  const hero = document.querySelector('.hero-layered');
  const trio = hero?.querySelector('.hero-trio-layer');
  if (!hero || !trio) return;

  const reveal = () => requestAnimationFrame(() => document.body.classList.add('hero-loaded'));

  if (trio.complete) {
    if (typeof trio.decode === 'function') {
      trio.decode().catch(() => {}).finally(reveal);
    } else {
      reveal();
    }
  } else {
    trio.addEventListener('load', reveal, { once: true });
    trio.addEventListener('error', reveal, { once: true });
  }

  /* Fallback: nunca deixar a hero invisível por bloqueio de imagem. */
  window.setTimeout(reveal, 900);
})();

/* Pausa o motion da hero quando ela sai da tela para preservar fluidez. */
const layeredHero = document.querySelector('.hero-layered');
if (layeredHero) {
  const heroVisibilityObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      layeredHero.classList.toggle('hero-active', entry.isIntersecting);
    }
  }, { threshold: 0.04 });
  heroVisibilityObserver.observe(layeredHero);
}
