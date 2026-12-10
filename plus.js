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

// 3. Téléphone navigable et YAKA AI en démonstration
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

  const simple = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const metiers = ['electricien', 'plombier', 'macon', 'peintre', 'menuisier', 'mecanicien', 'coiffeur', 'coiffeuse', 'couturier', 'soudeur', 'frigoriste', 'carreleur', 'serrurier', 'photographe', 'informaticien', 'nettoyage'];
  const lieux = ['kinshasa', 'matadi', 'gombe', 'kintambo', 'ngaliema', 'limete', 'lemba'];
  const joli = { electricien: 'électricien', macon: 'maçon', mecanicien: 'mécanicien' };
  function repondre(question) {
    const q = simple(question);
    const m = metiers.find(x => q.includes(x));
    const l = lieux.find(x => q.includes(x));
    const ou = l ? ' à ' + l[0].toUpperCase() + l.slice(1) : '';
    if (m) return `Vous cherchez un ${joli[m] || m}${ou}. Dans l'application, je vous montre les professionnels disponibles${ou || ' près de chez vous'} et vous pouvez leur écrire directement.` + (l ? '' : ' Dans quelle commune êtes-vous ?');
    if (l) return `Très bien, ${ou.slice(3)}. Quel métier vous faut-il : électricien, plombier, coiffeur… ?`;
    if (/bonjour|bonsoir|salut|hello|mbote/.test(q)) return 'Bonjour ! Je suis YAKA AI. Quel professionnel cherchez-vous, et dans quelle commune ?';
    if (/boutique|acheter|produit|vendre/.test(q)) return 'Yaka Shop permet d\'acheter près de chez vous, directement aux vendeurs. Les boutiques sont vérifiées.';
    if (/devenir|inscri|travail|pro\b/.test(q)) return 'Pour devenir pro : créez votre profil, ajoutez les photos de vos travaux, puis recevez des demandes de clients.';
    if (/manasse|qui.*(cree|fait)/.test(q)) return 'YAKA a été conçu par Manassé Akonda, développeur IA & web junior à Kinshasa.';
    return 'Je peux vous aider à trouver un professionnel. Essayez : « un électricien à Matadi ».';
  }
  function bulle(texte, moi) {
    const d = document.createElement('div');
    d.className = 'bulle' + (moi ? ' moi' : '');
    d.textContent = texte;
    fil.appendChild(d);
    fil.scrollTop = fil.scrollHeight;
  }
  function envoyer(t) {
    bulle(t, true);
    setTimeout(() => bulle(repondre(t)), 500);
  }
  demo.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const c = e.target.elements.q, t = c.value.trim();
    if (!t) return;
    c.value = '';
    envoyer(t);
  });
  demo.querySelectorAll('.idees button').forEach(b => b.addEventListener('click', () => envoyer(b.textContent)));
}

// Pas de zoom avec les doigts (Safari ignore le réglage de la page, il faut le bloquer ici)
['gesturestart', 'gesturechange'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
