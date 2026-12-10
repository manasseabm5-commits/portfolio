// 1. Écran de bienvenue
const intro = document.getElementById('intro');
if (intro) {
  const fermer = () => { intro.classList.add('parti'); document.body.classList.remove('bloque'); setTimeout(() => intro.remove(), 900); };
  // Toujours affiché à l'ouverture, sur ordinateur comme sur téléphone
  document.body.classList.add('bloque');
  intro.addEventListener('click', fermer);
  setTimeout(fermer, 4600);
}

// 2. Les photos arrivent en désordre et se rangent au fil du défilement
const mur = document.querySelector('.mur');
if (mur && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const photos = [...mur.children];
  // x, y en pixels, angle à plat, angle 3D
  const desordre = [[-160, 90, -18, 45], [170, 40, 14, -50], [-120, 160, 11, 35], [150, 130, -15, -40], [-180, 50, 20, 55], [120, 180, -9, -30], [-90, 120, -22, 40], [180, 90, 17, -55], [-140, 150, 8, 30]];
  let attente = false;
  const ranger = () => {
    attente = false;
    const haut = mur.getBoundingClientRect().top;
    photos.forEach((f, i) => {
      const top = haut + f.offsetTop + (i % 3) * 45; // elles arrivent l'une après l'autre
      const p = Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight * 0.5)));
      const r = Math.pow(1 - p, 2), [x0, y, a, b] = desordre[i % desordre.length];
      const x = innerWidth <= 760 ? x0 * 0.25 : x0; // petit écran : les photos restent dans le cadre
      f.style.transform = r < 0.002 ? 'none' : `translate3d(${x * r}px,${y * r}px,${-300 * r}px) rotate(${a * r}deg) rotateY(${b * r}deg)`;
      f.style.opacity = Math.min(1, p * 1.6);
    });
  };
  addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(ranger); } }, { passive: true });
  addEventListener('resize', ranger);
  ranger();
}

// 3. Téléphone navigable et chat avec YAKA AI
const demo = document.getElementById('demo');
if (demo) {
  const image = demo.querySelector('.ecran-img'), chat = demo.querySelector('.chat'), fil = demo.querySelector('.fil');
  const onglets = [...demo.querySelectorAll('.onglets button')];
  function aller(b) {
    onglets.forEach(o => o.classList.toggle('actif', o === b));
    const ia = !b.dataset.img;
    chat.hidden = !ia;
    image.hidden = ia;
    if (!ia) { image.src = b.dataset.img; image.alt = 'Écran Yaka : ' + b.textContent; }
  }
  onglets.forEach(b => b.addEventListener('click', () => aller(b)));
  // Toucher la capture passe à l'écran suivant
  image.addEventListener('click', () => {
    const i = onglets.findIndex(o => o.classList.contains('actif'));
    aller(onglets[(i + 1) % onglets.length]);
  });

  // La vraie YAKA AI, par sa porte publique (sans compte ni cookie)
  const PORTE = 'https://yaka-services-v2.onrender.com/api/v1/ai/demo';
  const INDISPONIBLE = 'Démonstration indisponible pour le moment.';
  const historique = [];
  let occupe = false;
  function bulle(texte, moi) {
    const d = document.createElement('div');
    d.className = 'bulle' + (moi ? ' moi' : '');
    d.textContent = texte;
    fil.appendChild(d);
    fil.scrollTop = fil.scrollHeight;
    return d;
  }
  function lienYaka(d) {
    const a = document.createElement('a');
    a.href = 'https://yaka-services-v2.onrender.com';
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Ouvrir le vrai Yaka';
    d.append(document.createElement('br'), a);
  }
  async function envoyer(texte, lang = 'fr') {
    if (occupe) return;
    occupe = true;
    bulle(texte, true);
    const reponse = bulle('…');
    const reveil = setTimeout(() => (reponse.textContent = 'YAKA se réveille…'), 5000);
    const arret = new AbortController();
    const limite = setTimeout(() => arret.abort(), 75000);
    try {
      const r = await fetch(PORTE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: texte, lang, history: historique.slice(-4) }),
        signal: arret.signal,
      });
      const data = await r.json().catch(() => ({}));
      clearTimeout(reveil);
      if (r.ok && data.reply) {
        reponse.textContent = data.reply;
        historique.push({ role: 'user', content: texte }, { role: 'assistant', content: data.reply });
      } else if ([403, 422, 429].includes(r.status) && typeof data.error === 'string') {
        reponse.textContent = data.error;
      } else {
        reponse.textContent = INDISPONIBLE;
        lienYaka(reponse);
      }
    } catch (e) {
      clearTimeout(reveil);
      reponse.textContent = arret.signal.aborted ? 'YAKA met trop de temps à répondre. Réessayez dans un instant.' : INDISPONIBLE;
      lienYaka(reponse);
    }
    clearTimeout(limite);
    occupe = false;
    fil.scrollTop = fil.scrollHeight;
  }
  demo.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const c = e.target.elements.q, t = c.value.trim();
    if (!t || occupe) return;
    c.value = '';
    envoyer(t);
  });
  demo.querySelectorAll('.idees button').forEach(b => b.addEventListener('click', () => envoyer(b.textContent, b.dataset.lang || 'fr')));
}

// Pas de zoom avec les doigts (Safari ignore le réglage de la page, il faut le bloquer ici)
['gesturestart', 'gesturechange'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
