// « Se déplacer » : l'apprenant (le foreur) quitte la télécommande et marche dans la galerie, à hauteur d'yeux,
// comme le mode du même nom du simulateur RodBot. Déplacement continu au sol (le pas suit le relief), arrêté par les
// parois de la galerie, la foreuse et ce qui est posé au sol (trépied de la télécommande, câble, roue de rechange) ;
// l'aide (T2) se contourne aussi. La télécommande ERIS reste posée sur son trépied, hors de la zone de danger : la
// console à l'écran reste utilisable.
//
// Commandes : glisser (souris ou doigt) pour tourner la tête ; avancer, reculer, pas de côté et tourner avec les
// boutons à l'écran, la molette (avancer, reculer) ou le clavier : W ↑ ou I (avancer), S ↓ ou K (reculer), A D ou
// J L (pas de côté), ← → ou U O (tourner). Pendant la marche, W A S D et les flèches font marcher (François,
// 2026-12-05) et ne vont plus aux manettes de la console, qui restent utilisables à la souris ou au doigt ; les
// autres touches de la console (chiffres, Q, E, P, Espace) gardent leur rôle. Entrer et sortir : bouton « Se
// déplacer » ou touche M ; Échap pour sortir.
import * as THREE from 'three';
import { t, en } from './i18n.js';

const OEIL = 1.65;          // hauteur des yeux (m)
const RAYON = 0.3;          // demi-largeur du corps (m)
const VITESSE = 1.3;        // marche (m/s)
const VIRAGE = 1.7;         // rotation de la tête au clavier ou aux boutons (rad/s)
const BORD = 0.55;          // distance gardée au pied des parois (roc hors-profil, cordon de déblais)
const TETE = 1.9;           // un objet plus bas que ça (au-dessus du sol) arrête le corps
const PIED = 0.2;           // un objet plus bas que ça (câble à plat ou enroulé, marquage) se franchit

export function creerMarche({ camera, controls, canvas, hote, GALERIE, hSol, hToit, obstacles, cercles = () => [], fenetreOuverte = () => false, surBasculer = () => {} }) {
  let actif = false;
  const p = new THREE.Vector2();      // pieds (x, z)
  let yaw = 0, pitch = 0, y = 0, bob = 0;
  let transition = null;              // { pos0, q0, k } : glissement de la vue de départ aux yeux du foreur
  let reste = 0;                      // distance demandée par la molette (m), parcourue à la vitesse de marche
  const tenu = { av: 0, re: 0, g: 0, d: 0, tg: 0, td: 0 };
  const touches = new Set();
  let boites = [], tBoites = 0;
  let zone = 'sure';                  // 'sure' | 'zone' (dans la zone de danger, machine arrêtée) | 'danger'
  let cote = 1;                       // côté pris pour contourner un obstacle (gardé d'un pas à l'autre : pas de va-et-vient)

  // ------------------------------------------------------------------ boutons à l'écran
  const pad = document.createElement('div');
  pad.id = 'marche';
  pad.hidden = true;
  pad.innerHTML = `
    <div class="mr-etat" id="mr-etat" role="status" aria-live="polite"></div>
    <div class="mr-pad">
      <button type="button" data-m="tg" aria-label=""><span>↶</span></button>
      <button type="button" data-m="av" aria-label=""><span>▲</span></button>
      <button type="button" data-m="td" aria-label=""><span>↷</span></button>
      <button type="button" data-m="g" aria-label=""><span>◀</span></button>
      <button type="button" data-m="re" aria-label=""><span>▼</span></button>
      <button type="button" data-m="d" aria-label=""><span>▶</span></button>
    </div>
    <button type="button" class="mr-sortir" id="mr-sortir"></button>`;
  hote.appendChild(pad);
  const voile = document.createElement('div');
  voile.id = 'marche-danger';
  voile.hidden = true;
  hote.appendChild(voile);
  pad.querySelectorAll('[data-m]').forEach((b) => {
    const k = b.dataset.m;
    const on = (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); tenu[k] = 1; b.classList.add('on'); };
    const off = () => { tenu[k] = 0; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  pad.querySelector('#mr-sortir').addEventListener('click', () => surBasculer());
  let langueAffichee = null;
  function majTextes() {
    langueAffichee = en();
    const L = en()
      ? { tg: 'Turn left (U)', av: 'Forward (I)', td: 'Turn right (O)', g: 'Step left (J)', re: 'Back (K)', d: 'Step right (L)' }
      : { tg: 'Tourner à gauche (U)', av: 'Avancer (I)', td: 'Tourner à droite (O)', g: 'Pas à gauche (J)', re: 'Reculer (K)', d: 'Pas à droite (L)' };
    pad.querySelectorAll('[data-m]').forEach((b) => { b.title = L[b.dataset.m]; b.setAttribute('aria-label', L[b.dataset.m]); });
    pad.querySelector('#mr-sortir').textContent = t('marche_sortir');
    majZone(zone, true);
  }
  function majZone(z, force = false) {
    if (z === zone && !force) return;
    zone = z;
    const e = pad.querySelector('#mr-etat');
    e.className = `mr-etat ${z}`;
    e.textContent = t(z === 'danger' ? 'marche_danger' : z === 'zone' ? 'marche_zone' : 'marche_sure');
    voile.hidden = !actif || z !== 'danger';
  }

  // ------------------------------------------------------------------ souris, doigt, molette
  let glisse = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!actif || glisse) return;
    glisse = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!actif || !glisse || e.pointerId !== glisse.id) return;
    // on « saisit » la scène, comme la vue orbitale : glisser vers la droite tourne la tête vers la gauche
    const k = (e.pointerType === 'touch' ? 2.6 : 2.2) / Math.max(300, canvas.clientHeight);
    yaw += (e.clientX - glisse.x) * k;
    pitch = Math.max(-1.25, Math.min(1.25, pitch + (e.clientY - glisse.y) * k));
    glisse.x = e.clientX; glisse.y = e.clientY;
  });
  const finGlisse = (e) => { if (glisse && e.pointerId === glisse.id) glisse = null; };
  canvas.addEventListener('pointerup', finGlisse);
  canvas.addEventListener('pointercancel', finGlisse);
  canvas.addEventListener('wheel', (e) => {
    if (!actif) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 0.12 : e.deltaY * 0.004;
    reste = Math.max(-2.5, Math.min(2.5, reste - d));
  }, { passive: false });

  // ------------------------------------------------------------------ clavier (W A S D, flèches, I J K L U O, M, Échap)
  const CLES = {
    KeyW: 'av', ArrowUp: 'av', KeyI: 'av', KeyS: 're', ArrowDown: 're', KeyK: 're',
    KeyA: 'g', KeyJ: 'g', KeyD: 'd', KeyL: 'd', ArrowLeft: 'tg', KeyU: 'tg', ArrowRight: 'td', KeyO: 'td',
  };
  // en capture : Échap quitte la marche avant que la page ne ferme les fenêtres (une fenêtre ouverte passe d'abord)
  window.addEventListener('keydown', (e) => {
    if (e.target.matches?.('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyM' && !e.repeat) {
      if (fenetreOuverte()) return;
      e.preventDefault(); surBasculer(); return;
    }
    if (!actif) return;
    if (e.key === 'Escape' && !fenetreOuverte()) { e.preventDefault(); surBasculer(); return; }
    // la touche ne va qu'à la marche (pas aux manettes de la console, ni au défilement de la page)
    if (CLES[e.code] && !fenetreOuverte()) { e.preventDefault(); e.stopPropagation(); touches.add(e.code); }
  }, true);
  window.addEventListener('keyup', (e) => { touches.delete(e.code); });
  window.addEventListener('blur', () => { touches.clear(); Object.keys(tenu).forEach((k) => { tenu[k] = 0; }); });

  // ------------------------------------------------------------------ obstacles
  const _b = new THREE.Box3();
  /** Boîtes au sol (x, z) des obstacles, relues tous les cinquièmes de seconde (la machine bouge). */
  function majBoites(now) {
    if (now - tBoites < 200 && boites.length) return;
    tBoites = now;
    boites = [];
    for (const { racine, machine } of obstacles()) {
      racine.updateMatrixWorld(true);
      racine.traverseVisible((o) => {
        if (!o.isMesh || o.layers.mask === 0) return;
        _b.setFromObject(o, false);
        if (_b.isEmpty()) return;
        boites.push({ x0: _b.min.x, x1: _b.max.x, z0: _b.min.z, z1: _b.max.z, y0: _b.min.y, y1: _b.max.y, machine });
      });
    }
  }
  /** Distance horizontale d'un point à une boîte (0 dedans). */
  const distBoite = (b, x, z) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1));
  const gene = (b, sol) => b.y1 > sol + PIED && b.y0 < sol + TETE;
  /** Le corps posé en (x, z) touche-t-il quelque chose ? marge : garde en plus du corps ; machineSeule : ne compte
   *  que la galerie et la foreuse (pas la télécommande, le câble, la roue ni l'aide). */
  function bloque(x, z, marge = 0, machineSeule = false) {
    if (Math.abs(z) > GALERIE.demiLargeur - BORD || x < GALERIE.x0 + 0.8 || x > GALERIE.x1 - 0.8) return true;
    const sol = hSol(x, z);
    if (hToit(x, z) - sol < TETE) return true;
    for (const b of boites) if ((b.machine || !machineSeule) && gene(b, sol) && distBoite(b, x, z) < RAYON + marge) return true;
    if (!machineSeule) for (const c of cercles()) if (Math.hypot(x - c.x, z - c.z) < RAYON + marge + c.r) return true;
    return false;
  }
  /** Repousse le corps hors des obstacles (la machine peut venir vers lui) et le garde dans la galerie. */
  function degager() {
    for (let it = 0; it < 4; it++) {
      let bouge = false;
      const sol = hSol(p.x, p.y);
      for (const b of boites) {
        if (!gene(b, sol)) continue;
        const d = distBoite(b, p.x, p.y);
        if (d >= RAYON) continue;
        if (d > 1e-4) {
          const nx = Math.max(b.x0, Math.min(b.x1, p.x)), nz = Math.max(b.z0, Math.min(b.z1, p.y));
          p.x += ((p.x - nx) / d) * (RAYON - d + 1e-3); p.y += ((p.y - nz) / d) * (RAYON - d + 1e-3);
        } else {
          // dedans : sortie par le côté le plus proche
          const o = [[b.x0 - p.x - RAYON, 0], [b.x1 - p.x + RAYON, 0], [0, b.z0 - p.y - RAYON], [0, b.z1 - p.y + RAYON]]
            .sort((u, v) => Math.hypot(...u) - Math.hypot(...v))[0];
          p.x += o[0]; p.y += o[1];
        }
        bouge = true;
      }
      for (const c of cercles()) {
        const d = Math.hypot(p.x - c.x, p.y - c.z), m = RAYON + c.r;
        if (d < m && d > 1e-4) { p.x += ((p.x - c.x) / d) * (m - d); p.y += ((p.y - c.z) / d) * (m - d); bouge = true; }
      }
      p.x = Math.min(GALERIE.x1 - 0.8, Math.max(GALERIE.x0 + 0.8, p.x));
      p.y = Math.min(GALERIE.demiLargeur - BORD, Math.max(-GALERIE.demiLargeur + BORD, p.y));
      if (!bouge) break;
    }
  }
  /** Pas de (dx, dz) : quand le pas direct est bloqué, le corps dévie de 20 à 80° (en gardant la projection du pas
   *  sur la nouvelle direction) : il contourne un petit obstacle (trépied, roue) et glisse le long d'une paroi ou de la
   *  machine, quel que soit l'angle d'approche. Le côté de la déviation est gardé d'un pas à l'autre. */
  const DEVIE = [0.35, 0.7, 1.05, 1.4];
  function pas(dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05));
    const sx = dx / n, sz = dz / n;
    for (let i = 0; i < n; i++) {
      if (!bloque(p.x + sx, p.y + sz)) { p.x += sx; p.y += sz; continue; }
      let ok = false;
      for (const a of DEVIE) {
        for (const sg of [cote, -cote]) {
          const c = Math.cos(a), s = Math.sin(a) * sg;
          const ux = (sx * c - sz * s) * c, uz = (sx * s + sz * c) * c;
          if (!bloque(p.x + ux, p.y + uz)) { p.x += ux; p.y += uz; cote = sg; ok = true; break; }
        }
        if (ok) break;
      }
      if (!ok) return false;
    }
    return true;
  }

  /** Départ de la marche : le foreur se tient derrière la télécommande, le trépied devant lui. S'il ne peut pas
   *  avancer (trépied, câble), il fait d'abord un pas de côté vers un point libre d'où le premier mètre devant lui est
   *  dégagé ; de préférence vers le milieu de la galerie. La caméra y glisse (transition), rien ne saute. */
  function pointDeDepart() {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const devantLibre = (x, z) => { for (let d = 0.2; d <= 1.0001; d += 0.2) if (bloque(x + fx * d, z + fz * d)) return false; return true; };
    if (!bloque(p.x, p.y) && devantLibre(p.x, p.y)) return;
    for (let r = 0.15; r <= 1.5001; r += 0.15) {
      let mieux = null;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.y + Math.sin(a) * r;
        if (bloque(x, z) || !devantLibre(x, z)) continue;
        // pas vers l'avant (dans le trépied) ; vers le milieu de la galerie de préférence
        const score = Math.abs(z) + 0.5 * ((x - p.x) * fx + (z - p.y) * fz);
        if (!mieux || score < mieux.score) mieux = { x, z, score };
      }
      if (mieux) { p.set(mieux.x, mieux.z); return; }
    }
  }

  /** Trajet libre (points [x, z]) d'un point à un autre, pour que le foreur retourne à la télécommande à pied : A*
   *  sur une grille de 0,2 m de la galerie, le corps gardant 0,1 m de plus autour des obstacles, puis trajet tendu
   *  (points inutiles retirés). Près de l'arrivée (son poste, derrière la télécommande), seuls la galerie et la
   *  foreuse comptent : le foreur reprend sa place contre son trépied. Jamais de ligne droite à travers la machine :
   *  sans trajet trouvé, il passe par l'allée du côté de son poste. */
  function chemin(de, vers) {
    majBoites(performance.now());
    const A = [de.x, de.z], B = [vers.x, vers.z];
    // garde de 0,1 m autour des obstacles ; sans trajet, sans garde (allée étroite)
    const r = cheminGarde(A, B, 0.1) || cheminGarde(A, B, 0);
    if (r) return r;
    // secours : par l'allée du côté du poste (entre la machine et la paroi), jamais en ligne droite à travers
    const z = Math.sign(B[1] || 1) * (GALERIE.demiLargeur - BORD - 0.1);
    return [[A[0], z], [B[0], z], B];
  }
  function cheminGarde(A, B, marge) {
    const PRES = 0.8;
    const ok = (x, z) => (Math.hypot(x - B[0], z - B[1]) < PRES ? !bloque(x, z, marge, true) : !bloque(x, z, marge));
    const libre = (a, b) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08);
      for (let i = 1; i <= n; i++) { const k = i / n; if (!ok(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)) return false; }
      return true;
    };
    if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 0.05) return [B];
    if (libre(A, B)) return [B];
    // grille
    const C = 0.2, X0 = GALERIE.x0 + 0.8, Z0 = -(GALERIE.demiLargeur - BORD);
    const NX = Math.floor((GALERIE.x1 - 0.8 - X0) / C) + 1, NZ = Math.floor((-2 * Z0) / C) + 1;
    const cx = (i) => X0 + i * C, cz = (j) => Z0 + j * C;
    const ic = (x) => Math.max(0, Math.min(NX - 1, Math.round((x - X0) / C))), jc = (z) => Math.max(0, Math.min(NZ - 1, Math.round((z - Z0) / C)));
    const cache = new Int8Array(NX * NZ);       // 0 inconnu, 1 libre, 2 bloqué
    const libreC = (i, j) => { const k = i * NZ + j; if (!cache[k]) cache[k] = ok(cx(i), cz(j)) ? 1 : 2; return cache[k] === 1; };
    const si = ic(A[0]), sj = jc(A[1]), bi = ic(B[0]), bj = jc(B[1]);
    const g = new Float32Array(NX * NZ).fill(Infinity), dePar = new Int32Array(NX * NZ).fill(-1), ferme = new Uint8Array(NX * NZ);
    const h = (i, j) => Math.hypot(i - bi, j - bj) * C;
    const ouverts = [[h(si, sj), si * NZ + sj]];
    g[si * NZ + sj] = 0;
    let trouve = -1;
    const V = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    for (let it = 0; ouverts.length && it < 40000; it++) {
      // tas simple : extraction du plus petit f
      let m = 0; for (let q = 1; q < ouverts.length; q++) if (ouverts[q][0] < ouverts[m][0]) m = q;
      const [, k] = ouverts[m]; ouverts[m] = ouverts[ouverts.length - 1]; ouverts.pop();
      if (ferme[k]) continue;
      ferme[k] = 1;
      const i = Math.floor(k / NZ), j = k % NZ;
      if (i === bi && j === bj) { trouve = k; break; }
      for (const [di, dj, w] of V) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue;
        const nk = ni * NZ + nj;
        if (ferme[nk] || !(libreC(ni, nj) || (ni === bi && nj === bj))) continue;
        if (di && dj && !(libreC(i + di, j) && libreC(i, j + dj))) continue;   // pas de coin coupé
        const ng = g[k] + w * C;
        if (ng < g[nk]) { g[nk] = ng; dePar[nk] = k; ouverts.push([ng + h(ni, nj), nk]); }
      }
    }
    if (trouve < 0) return null;
    const pts = [];
    for (let k = trouve; k >= 0; k = dePar[k]) pts.unshift([cx(Math.floor(k / NZ)), cz(k % NZ)]);
    pts[0] = A; pts[pts.length - 1] = B;
    // trajet tendu : du point courant, on saute au point le plus loin visible en ligne droite
    const tendu = [];
    for (let a = 0; a < pts.length - 1;) {
      let b = pts.length - 1;
      while (b > a + 1 && !libre(pts[a], pts[b])) b--;
      tendu.push(pts[b]); a = b;
    }
    return tendu;
  }

  // ------------------------------------------------------------------ entrée, sortie, pas
  const avant = new THREE.Vector3();
  function regard() {
    avant.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    return avant;
  }
  /** Entre en marche aux yeux du foreur : oeil (Vector3), regard (Vector3, point visé). */
  function entrer(oeil, vise) {
    if (actif) return;
    actif = true;
    p.set(oeil.x, oeil.z);
    const d = vise.clone().sub(oeil);
    yaw = Math.atan2(d.x, d.z);
    pitch = Math.max(-1.0, Math.min(0.6, Math.atan2(d.y, Math.hypot(d.x, d.z))));
    y = hSol(p.x, p.y) + OEIL; bob = 0; reste = 0;
    tBoites = 0; majBoites(performance.now()); degager(); pointDeDepart();
    transition = { pos0: camera.position.clone(), q0: camera.quaternion.clone(), k: 0 };
    controls.enabled = false;
    pad.hidden = false;
    document.body.classList.add('en-marche');
    majTextes();
  }
  function quitter() {
    if (!actif) return;
    actif = false;
    transition = null; glisse = null; reste = 0;
    touches.clear(); Object.keys(tenu).forEach((k) => { tenu[k] = 0; });
    pad.querySelectorAll('[data-m]').forEach((b) => b.classList.remove('on'));
    controls.enabled = true;
    pad.hidden = true; voile.hidden = true;
    document.body.classList.remove('en-marche');
  }

  const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _cible = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  /** Une image de marche : lit les commandes, déplace le corps, place la caméra (et la cible des contrôles). */
  function avancer(dt, now = performance.now()) {
    if (!actif) return;
    if (langueAffichee !== en()) majTextes();
    majBoites(now);
    const k = (c) => (tenu[c] || [...touches].some((x) => CLES[x] === c) ? 1 : 0);
    yaw += (k('tg') - k('td')) * VIRAGE * dt;
    let f = k('av') - k('re');
    const s = k('d') - k('g');
    if (!f && reste) { const r = Math.min(Math.abs(reste), VITESSE * dt); f = Math.sign(reste); reste -= Math.sign(reste) * r; if (Math.abs(reste) < 1e-3) reste = 0; }
    let marche = 0;
    if (f || s) {
      const n = Math.hypot(f, s), v = VITESSE * dt / n;
      const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
      const x0 = p.x, z0 = p.y;
      if (!pas((fx * f + rx * s) * v, (fz * f + rz * s) * v)) reste = 0;
      marche = Math.hypot(p.x - x0, p.y - z0) / Math.max(dt, 1e-3);
    }
    degager();
    // le regard suit le sol (amorti), avec le léger balancement du pas
    const yv = hSol(p.x, p.y) + OEIL;
    y += (yv - y) * Math.min(1, dt * 10);
    bob += marche * dt * 5.6;
    const yb = y + (marche > 0.05 ? Math.sin(bob) * 0.018 : 0);
    const d = regard();
    _cible.set(p.x + d.x * 2, yb + d.y * 2, p.y + d.z * 2);
    controls.target.copy(_cible);
    if (transition) {
      transition.k = Math.min(1, transition.k + dt / 0.7);
      const w = transition.k < 0.5 ? 2 * transition.k ** 2 : 1 - (-2 * transition.k + 2) ** 2 / 2;
      camera.position.lerpVectors(transition.pos0, new THREE.Vector3(p.x, yb, p.y), w);
      _m.lookAt(new THREE.Vector3(p.x, yb, p.y), _cible, _up);
      _q.setFromRotationMatrix(_m);
      camera.quaternion.slerpQuaternions(transition.q0, _q, w);
      if (transition.k >= 1) transition = null;
    } else {
      camera.position.set(p.x, yb, p.y);
      camera.lookAt(_cible);
    }
  }

  /** Distance horizontale du point (x, z) à la machine (boîtes de la foreuse). */
  function distanceMachine(x, z) {
    let d = Infinity;
    for (const b of boites) if (b.machine) d = Math.min(d, distBoite(b, x, z));
    return d;
  }

  /** Le segment a → b (Vector3) passe-t-il dans la foreuse (boîtes de ses pièces, 0,15 m de garde) ? */
  function traverseMachine(a, b) {
    majBoites(performance.now());
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.1)), G = 0.15;
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k;
      for (const q of boites) if (q.machine && x > q.x0 - G && x < q.x1 + G && z > q.z0 - G && z < q.z1 + G && y > q.y0 - G && y < q.y1 + G) return true;
    }
    return false;
  }
  /** Points de passage de la caméra de a à b (Vector3) qui contournent la foreuse par une allée ([] si la ligne droite
   *  est libre) : en quittant la marche, la caméra ne traverse pas la machine. */
  function passage(a, b) {
    if (!traverseMachine(a, b)) return [];
    const zA = GALERIE.demiLargeur - BORD - 0.15;
    const cotes = [zA, -zA].sort((u, v) => Math.abs(u - a.z) - Math.abs(v - a.z));
    for (const y of [1.7, 2.3]) for (const z of cotes) {
      const mi = new THREE.Vector3((a.x + b.x) / 2, y, z);
      if (!traverseMachine(a, mi) && !traverseMachine(mi, b)) return [mi];
      const v1 = new THREE.Vector3(a.x, y, z), v2 = new THREE.Vector3(b.x, y, z);
      if (!traverseMachine(a, v1) && !traverseMachine(v1, v2) && !traverseMachine(v2, b)) return [v1, v2];
    }
    return [];
  }

  return {
    actif: () => actif,
    entrer, quitter, avancer, chemin, majZone, majTextes, distanceMachine, traverseMachine, passage,
    position: () => ({ x: p.x, z: p.y }),
    cap: () => yaw,
    zone: () => zone,
    /** Pour les essais : place le corps et le regard. */
    poser: (x, z, cap = yaw, tangage = pitch) => { p.set(x, z); yaw = cap; pitch = tangage; degager(); y = hSol(p.x, p.y) + OEIL; transition = null; },
    commande: (c, on) => { if (c in tenu) tenu[c] = on ? 1 : 0; },
    bloque,
  };
}
