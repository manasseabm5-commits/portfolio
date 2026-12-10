// Apparitions douces et titres géants qui suivent le défilement.
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const vue = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('vu'); vue.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => vue.observe(el));
}

const glissants = document.querySelectorAll('.projet-ia .slide, .yaka-titre .slide');
let attente = false;
function bouger() {
  attente = false;
  document.documentElement.style.setProperty('--s', Math.min(scrollY, innerHeight));
  glissants.forEach(el => {
    const r = el.closest('section').getBoundingClientRect();
    // 0 quand la section est en place, négatif tant qu'elle arrive
    el.style.setProperty('--x', Math.min(0, -r.top * 0.4) + 'px');
  });
}
addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(bouger); } }, { passive: true });
bouger();
