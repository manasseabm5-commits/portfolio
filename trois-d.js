// Un seul canvas fixe : le téléphone suit le défilement de scène en scène.
// Si la 3D ne charge pas, le site reste complet.
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calme) demarrer().catch(e => console.warn('3D désactivée :', e.message));

async function demarrer() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js');
  const mobile = () => innerWidth <= 760;
  const rendu = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const canvas = rendu.domElement;
  canvas.id = 'scene3d';
  rendu.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.5 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.z = 10;
  const HAUT = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(17.5));

  scene.add(new THREE.HemisphereLight(0xbfe6ee, 0x0a1214, 1.4));
  const l1 = new THREE.DirectionalLight(0xffffff, 2.5); l1.position.set(3, 4, 6); scene.add(l1);
  const l2 = new THREE.DirectionalLight(0x8fc9d6, 4); l2.position.set(-5, 1, -1); scene.add(l2);

  // Téléphone : boîte arrondie, captures en texture
  function arrondi(l, h, r) {
    const s = new THREE.Shape(), x = -l / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + l - r, y); s.quadraticCurveTo(x + l, y, x + l, y + r);
    s.lineTo(x + l, y + h - r); s.quadraticCurveTo(x + l, y + h, x + l - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  const chargeur = new THREE.TextureLoader();
  const textures = await Promise.all(['assets/yaka-1.webp', 'assets/yaka-2.webp'].map(u => chargeur.loadAsync(u)));
  textures.forEach(t => (t.colorSpace = THREE.SRGBColorSpace));

  const tel = new THREE.Group();
  const corps = new THREE.ExtrudeGeometry(arrondi(1, 2.08, 0.16), { depth: 0.08, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 10 });
  corps.translate(0, 0, -0.04);
  tel.add(new THREE.Mesh(corps, new THREE.MeshStandardMaterial({ color: 0x15181b, metalness: 0.85, roughness: 0.22 })));
  const geoEcran = new THREE.ShapeGeometry(arrondi(0.94, 1.92, 0.11), 10);
  const p = geoEcran.attributes.position, uv = geoEcran.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.94 + 0.5, p.getY(i) / 1.92 + 0.5);
  const matEcran = new THREE.MeshBasicMaterial({ map: textures[0], toneMapped: false });
  const ecran = new THREE.Mesh(geoEcran, matEcran);
  ecran.position.z = 0.068;
  tel.add(ecran);
  scene.add(tel);

  // Roches déformées par du bruit
  const matRoche = new THREE.MeshStandardMaterial({ color: 0x1b3338, roughness: 0.85, metalness: 0.2, flatShading: true });
  const roches = new THREE.Group();
  const places = [[-1, .15, 1.0], [1.05, -.35, 1.2], [.85, .7, .35], [-.7, -.75, .55], [-.45, .65, .18], [.45, -.7, .22], [-.95, -.25, .3], [.95, .15, .16]];
  places.forEach(([x, y, t], n) => {
    const g = new THREE.IcosahedronGeometry(1, 2), a = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      v.multiplyScalar(1 + 0.35 * Math.sin(v.x * 4.1 + n) * Math.sin(v.y * 3.3 + n * 2) + 0.2 * Math.sin(v.z * 7.7 + n));
      a.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, matRoche);
    m.userData = { x, y, t, n };
    roches.add(m);
  });
  scene.add(roches);

  // Podium
  const podium = new THREE.Group();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.7, 48), new THREE.MeshStandardMaterial({ color: 0x20272a, roughness: 0.7 }));
  cyl.position.y = -0.35;
  const dessus = new THREE.Mesh(new THREE.CircleGeometry(0.98, 48), new THREE.MeshStandardMaterial({ color: 0xcfd6d9, roughness: 0.5 }));
  dessus.rotation.x = -Math.PI / 2; dessus.position.y = 0.002;
  podium.add(cyl, dessus);
  scene.add(podium);

  // Une pose par section : x, y (part de l'écran), h (hauteur du téléphone), ry, rz, roches, podium, capture
  const $ = s => document.querySelector(s);
  const poses = () => {
    const m = mobile();
    // Sur téléphone, chaque scène a sa place réservée : même 3D que sur ordinateur, sans cacher le texte
    const sur = (sel, q) => (m ? { ...q, a: sel + ' .socle', k: q.pod ? .56 : .85, cy: q.pod ? .34 : .5 } : q);
    return [
      { s: '#accueil', x: m ? .5 : .74, y: m ? .47 : .56, h: m ? .27 : .52, ry: -.5, rz: .16, r: 1 },
      { s: '#apropos', x: .93, y: .78, h: m ? 0 : .28, ry: .6, rz: -.2, r: .75 },
      sur('#competences', { s: '#competences', x: .78, y: .52, h: m ? 0 : .62, ry: -.6, rz: -.22, r: .45 }),
      { s: '#ia', x: .82, y: .5, h: m ? 0 : .55, ry: .5, rz: .1, r: .2 },
      { s: '#yaka', a: '#yaka .tel', ry: 0, rz: 0, r: 0 },
      { s: '#yaka-details', x: -.4, y: .5, h: 0, ry: .8, rz: -.07, r: 0, tex: 1 },
      { s: '#ecrans', x: 1.2, y: .5, h: 0, ry: .6, rz: 0, r: 0, tex: 1 },
      sur('#parcours', { s: '#parcours', x: .76, y: .46, h: m ? 0 : .46, ry: -.25, rz: 0, r: 0, pod: 1, tex: 1 }),
      { s: '#contact', a: '#contact .socle', k: .56, cy: .34, ry: 0, rz: 0, r: 0, pod: 1 },
    ];
  };
  let liste = poses();

  document.body.prepend(canvas);
  document.body.classList.add('trois-d');
  const taille = () => {
    rendu.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    liste = poses();
  };
  addEventListener('resize', taille);
  taille();

  const mix = (a, b, t) => a + (b - a) * t;
  function lire(q) {
    if (!q.a) return { ...q, px: q.x * innerWidth, py: q.y * innerHeight, ph: q.h * innerHeight };
    const r = $(q.a).getBoundingClientRect();
    return { ...q, px: r.left + r.width / 2, py: r.top + r.height * (q.cy || .5), ph: r.height * (q.k || 1) };
  }
  // Point de défilement où chaque pose est pleinement atteinte
  function repere(q) {
    const r = $(q.a || q.s).getBoundingClientRect();
    const y = r.top + scrollY + r.height / 2 - innerHeight / 2;
    return Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
  }

  let actuel = null, avant = 0;
  function image(temps) {
    const reperes = liste.map(repere);
    let i = 0;
    while (i < liste.length - 2 && scrollY >= reperes[i + 1]) i++;
    let t = Math.min(1, Math.max(0, (scrollY - reperes[i]) / Math.max(1, reperes[i + 1] - reperes[i])));
    t = t * t * (3 - 2 * t);
    const A = lire(liste[i]), B = lire(liste[i + 1]);
    const cible = {};
    for (const c of ['px', 'py', 'ph', 'ry', 'rz']) cible[c] = mix(A[c], B[c], t);
    cible.r = mix(A.r, B.r, t);
    if (mobile()) {
      // Sur téléphone, il ne traverse jamais le texte : il rétrécit en partant, grandit en arrivant
      const C = t < 0.5 ? A : B;
      const taille = Math.max(0, t < 0.5 ? 1 - t * 3.3 : (t - 0.7) * 3.3);
      cible.px = C.px; cible.py = C.py; cible.ph = C.ph * Math.min(1, taille);
      if (actuel) { actuel.px = cible.px; actuel.py = cible.py; actuel.ph = cible.ph; }
    }
    cible.pod = mix(A.pod || 0, B.pod || 0, t);
    if (!actuel) actuel = { ...cible };
    const douceur = 1 - Math.exp(-(temps - avant) / 110); // léger retard fluide, même sur un téléphone lent
    avant = temps;
    for (const c in cible) actuel[c] = mix(actuel[c], cible[c], douceur);

    const u = HAUT / innerHeight, s = temps / 1000;
    tel.position.set((actuel.px - innerWidth / 2) * u, (innerHeight / 2 - actuel.py) * u + Math.sin(s * 1.3) * 0.04 * (1 - actuel.pod), 0);
    tel.scale.setScalar(Math.max(0.0001, actuel.ph * u / 2.1));
    tel.rotation.set(Math.sin(s * 0.7) * 0.04, actuel.ry + Math.sin(s * 0.5) * 0.12, actuel.rz);
    const voulu = textures[(t < 0.5 ? A : B).tex || 0];
    if (matEcran.map !== voulu) matEcran.map = voulu;

    const demiL = HAUT * camera.aspect / 2, ecart = 1 - actuel.r;
    roches.visible = actuel.r > 0.03 && (!mobile() || scrollY < innerHeight * 0.7); // téléphone : roches à l'accueil seulement
    const base = Math.min(1, demiL / 3.5);
    roches.children.forEach(m => {
      const { x, y, t: gr, n } = m.userData;
      // En descendant, les roches s'écartent : la caméra « entre » dedans
      m.position.set(x * demiL * (1 + ecart * 1.3), y * 3.4 * (1 + ecart) - (n < 2 ? 1.2 : 0), -1.5 + ecart * (n % 3) * 3);
      m.scale.setScalar(gr * Math.max(.55, base) * Math.min(1, actuel.r * 2.5));
      m.rotation.set(s * 0.05 * (n % 2 ? 1 : -1) + n, scrollY * 0.001 + n, n);
    });

    podium.visible = actuel.pod > 0.03 && actuel.ph > 5;
    const e = tel.scale.x * actuel.pod;
    podium.scale.setScalar(Math.max(0.0001, e * 0.9));
    podium.position.set(tel.position.x, tel.position.y - tel.scale.x * 1.12, 0);
    podium.rotation.x = 0.28;

    rendu.render(scene, camera);
    requestAnimationFrame(image);
  }
  requestAnimationFrame(image);
}
