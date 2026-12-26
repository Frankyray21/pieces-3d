// Étiquettes 3D des organes d'une machine (lot « étiquettes ») : le nom de chaque organe nommé par le texte des étapes
// (mandrin, serre-tiges, émerillon, tables, saver sub…) est posé sur la machine et suit la pièce qui bouge. Toucher une
// étiquette ouvre une courte fiche (nom, rôle en une phrase, source au manuel) et son bouton « Voir » tourne la caméra
// vers l'organe.
//
// Les repères viennent de la machine : m.reperes() → [{ id, nom, texte, point(cible), vue?, etapes?, source? }]
// (stm-1500.js, dr1500.js, cubex-5200.js, compresseurs.js). point(cible) écrit la position monde du point d'ancrage à
// l'instant présent, ou renvoie false quand l'organe n'est pas montré (son étiquette se cache) ; vue : { pos, cible }
// facultative ; etapes : indices des étapes où l'organe compte le plus.
//
// Coût : rien tant que le bouton est éteint (aucune fonction par image). Allumées, les étiquettes sont projetées une
// fois par image, juste avant le rendu (caméra à jour), et placées par transform ; pas de lancer de rayon.
import * as THREE from 'three';
import './etiquettes.css';
import { ponctuer } from './outils.js';

// Places essayées pour la pastille autour du point (px, centre de la pastille) : au-dessus, en biais, dessous, côtés.
const PLACES = [[0, -46], [54, -40], [-54, -40], [0, -84], [0, 42], [70, 0], [-70, 0], [60, 40], [-60, 40]];
const MARGE = 6; // espace gardé entre deux pastilles (px)
// panneaux de l'écran posés par-dessus le calque : ni pastille ni fiche dessous
const PANNEAUX = '.sm-mesures, .sm-etape, .sm-frise, .sm-commandes, .sm-coupe:not(.grande)';

/** Installe les étiquettes 3D d'une machine. bouton : bascule « Étiquettes » de l'écran (aria-pressed). */
export function installerEtiquettes({ racine, sc, m, bouton }) {
  const reps = (typeof m?.reperes === 'function' ? m.reperes() : []).filter((r) => r && typeof r.point === 'function');
  if (bouton) { bouton.hidden = !reps.length; bouton.setAttribute('aria-pressed', 'false'); }
  if (!reps.length) return { detruire() {} };

  const ac = new AbortController();
  const ecoute = { signal: ac.signal };
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------------------------------------------------------------- calque et étiquettes

  const calque = document.createElement('div');
  calque.className = 'et-calque';
  calque.hidden = true;
  // juste après la vue 3D : au-dessus du canevas, sous les panneaux de l'écran
  const vue = racine.querySelector('#vue');
  if (vue?.parentNode === racine) vue.after(calque); else racine.prepend(calque);

  const ets = reps.map((r, i) => {
    const point = document.createElement('i');
    point.className = 'et-point';
    const trait = document.createElement('i');
    trait.className = 'et-trait';
    const nom = document.createElement('button');
    nom.type = 'button';
    nom.className = 'et-nom';
    nom.textContent = r.nom;
    nom.dataset.i = i;
    nom.setAttribute('aria-expanded', 'false');
    nom.setAttribute('aria-controls', 'et-fiche');
    calque.append(trait, point, nom);
    return { r, point, trait, nom, w: 80, h: 30, vu: null, place: 0, x: 0, y: 0, px: 0, py: 0, p: new THREE.Vector3() };
  });

  const fiche = document.createElement('div');
  fiche.className = 'et-fiche';
  fiche.id = 'et-fiche';
  fiche.hidden = true;
  fiche.setAttribute('role', 'dialog');
  fiche.setAttribute('aria-labelledby', 'et-fiche-nom');
  fiche.innerHTML = `<h3 id="et-fiche-nom" tabindex="-1"></h3><p class="et-texte"></p><p class="et-source"></p>
    <div class="et-actions"><button type="button" class="et-btn primaire" data-voir>Voir</button><button type="button" class="et-btn" data-fermer>Fermer</button></div>`;
  calque.append(fiche);

  // ---------------------------------------------------------------- état

  let allume = false, choisi = -1, cote = 0, ordre = ets, etapeOrdre = null, aFaire = false;
  let annulerImage = null, avantRendu = null;
  const v = new THREE.Vector3();
  let W = 1, H = 1, petit = false, haut = 70, bas = 120; // haut, bas : bandes de l'écran gardées libres (--et-haut, --et-bas)

  function mesurer() {
    W = calque.clientWidth || 1; H = calque.clientHeight || 1;
    petit = W < 720;
    const st = getComputedStyle(calque);
    haut = parseFloat(st.getPropertyValue('--et-haut')) || 70; bas = parseFloat(st.getPropertyValue('--et-bas')) || 150;
    // une pastille cachée n'a pas de taille : on la montre un instant, invisible, le temps de la mesurer
    for (const e of ets) {
      const cache = e.nom.hidden;
      e.nom.style.visibility = 'hidden';
      e.nom.hidden = false;
      const b = e.nom.getBoundingClientRect();
      if (b.width) { e.w = b.width; e.h = b.height; }
      e.nom.hidden = cache;
      e.nom.style.visibility = '';
    }
  }
  let murs = [], tMurs = -1e9;
  /** Place des panneaux [gauche, haut, droite, bas] (px du calque) : ils se plient et s'ouvrent, relus 4 fois par seconde. */
  function lireMurs() {
    const t = performance.now();
    if (t - tMurs < 250) return;
    tMurs = t;
    const c = calque.getBoundingClientRect();
    murs = [...racine.querySelectorAll(PANNEAUX)].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height)
      .map((r) => [r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top]);
  }
  const dansMur = (x, y) => murs.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
  /** Ordre de placement : l'étiquette choisie, puis celles de l'étape en cours, puis les autres dans l'ordre. */
  function ordonner() {
    const et = m.etape;
    etapeOrdre = et;
    const utile = (e) => (e.r.etapes || []).includes(et);
    ordre = [...ets].sort((a, b) => (b.r === ets[choisi]?.r) - (a.r === ets[choisi]?.r) || utile(b) - utile(a));
  }
  const montrer = (e, oui) => {
    if (e.vu === oui) return;
    e.vu = oui;
    e.point.hidden = e.trait.hidden = e.nom.hidden = !oui;
  };

  // ---------------------------------------------------------------- une image : projection et placement

  function maj() {
    if (m.etape !== etapeOrdre) ordonner();
    const cam = sc.camera;
    const max = petit ? (W < 480 ? 4 : 6) : 99;
    // 1. projection de tous les points ; 2. pastilles placées dans l'ordre de priorité, sans chevaucher une pastille déjà
    // placée ni cacher un point retenu
    const retenus = [];
    let n = 0;
    lireMurs();
    for (const e of ordre) {
      const present = e.r.point(e.p) !== false; // false : l'organe n'est pas montré en ce moment (tube, overshot)
      v.copy(e.p).project(cam);
      const devant = present && v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02;
      if (!devant || (n >= max && e !== ets[choisi])) { montrer(e, false); continue; }
      e.px = (v.x + 1) * 0.5 * W; e.py = (1 - v.y) * 0.5 * H;
      if (dansMur(e.px, e.py) && e !== ets[choisi]) { montrer(e, false); continue; } // (l'organe est derrière un panneau)
      retenus.push(e);
      n++;
    }
    const poses = murs.concat(retenus.map((e) => [e.px - 7, e.py - 7, e.px + 7, e.py + 7])); // panneaux, points, puis pastilles
    for (const e of retenus) {
      const x = e.px, y = e.py;
      let ok = null;
      // au-dessus du point si c'est libre, sinon la place de l'image précédente (la pastille ne saute pas sans raison)
      for (const k of [0, e.place, ...PLACES.keys()]) {
        const [dx, dy] = PLACES[k];
        const cx = Math.min(W - e.w / 2 - 4, Math.max(e.w / 2 + 4, x + dx)), cy = Math.min(H - e.h / 2 - 4, Math.max(haut + e.h / 2 - 4, y + dy)); // (pas sous la barre du haut)
        const r = [cx - e.w / 2 - MARGE, cy - e.h / 2 - MARGE, cx + e.w / 2 + MARGE, cy + e.h / 2 + MARGE];
        if (poses.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue;
        ok = [cx, cy, r];
        e.place = k;
        break;
      }
      if (!ok) { montrer(e, false); continue; }
      const [cx, cy, r] = ok;
      poses.push(r);
      montrer(e, true);
      e.x = cx; e.y = cy;
      e.point.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      e.nom.style.transform = `translate3d(${(cx - e.w / 2).toFixed(1)}px,${(cy - e.h / 2).toFixed(1)}px,0)`;
      // trait du point au bord de la pastille
      const dx = cx - x, dy = cy - y, L = Math.hypot(dx, dy) || 1;
      const bord = Math.min(Math.abs(dx) > 1e-3 ? e.w / 2 / Math.abs(dx / L) : 1e9, Math.abs(dy) > 1e-3 ? e.h / 2 / Math.abs(dy / L) : 1e9);
      const l = Math.max(0, L - bord);
      e.trait.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${Math.atan2(dy, dx).toFixed(4)}rad) scaleX(${l.toFixed(1)})`;
    }
    if (choisi >= 0) placerFiche();
  }

  function placerFiche() {
    const e = ets[choisi];
    const fw = fiche.offsetWidth, fh = fiche.offsetHeight;
    // à côté de l'organe, du côté où il y a le plus de place, sans cacher le point ni sa pastille ; sur un écran
    // étroit, en haut ou en bas, loin du point. Toujours hors des bandes réservées aux panneaux.
    const px = e.vu ? e.px : W / 2, py = e.vu ? e.py : H / 2;
    const dedans = (y) => Math.max(8, Math.min(H - bas - fh, Math.max(haut, y)));
    let x, y;
    if (W - fw - 16 > 2 * 140) {
      // du côté où il y a le moins d'autres étiquettes (la fiche cache le moins possible la machine), s'il y a la place ;
      // puis de l'autre ; puis plus haut ou plus bas, au ras du panneau qui la cachait. Elle garde le côté pris à l'ouverture.
      let k = 0;
      for (const o of ets) if (o.vu && o !== e) k += o.px < px ? 1 : -1;
      if (!cote) cote = (k === 0 ? px > W / 2 : k < 0) ? -1 : 1;
      const essais = [], y0 = dedans(py - fh / 2);
      const xDe = (c) => (c < 0 ? Math.min(px, e.vu ? e.x - e.w / 2 : px) - 24 - fw : Math.max(px, e.vu ? e.x + e.w / 2 : px) + 24);
      for (const c of [cote, -cote]) {
        const X = xDe(c);
        if (X >= 8 && X + fw <= W - 8) for (const Y of [y0, ...murs.flatMap((q) => [dedans(q[3] + 10), dedans(q[1] - 10 - fh)])]) essais.push([X, Y, c, Math.abs(Y - y0) + (c === cote ? 0 : 1)]);
      }
      const libre = ([X, Y]) => !murs.some((q) => X < q[2] + 6 && X + fw > q[0] - 6 && Y < q[3] + 6 && Y + fh > q[1] - 6);
      const pris = essais.sort((a, b) => a[3] - b[3]).find(libre) || essais[0] || [xDe(cote), y0, cote];
      [x, y, cote] = pris;
    } else {
      // (entre les mesures et la carte de l'étape, dépliée ou non ; sans la place, elle passe devant : etiquettes.css)
      const plafond = Math.max(haut, ...murs.filter((q) => q[3] < H / 2).map((q) => q[3] + 8)), sol = Math.min(H - bas, ...murs.filter((q) => q[1] > H / 3).map((q) => q[1] - 8));
      x = (W - fw) / 2;
      y = py > (plafond + sol) / 2 || sol - fh < plafond ? plafond : sol - fh;
    }
    x = Math.min(W - fw - 8, Math.max(8, x));
    y = dedans(y);
    fiche.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  }

  // ---------------------------------------------------------------- allumer, éteindre

  function demarrer() {
    // projection juste avant le rendu (caméra et pièces à jour) ; une seule fois par image même si le rendu passe
    // plusieurs fois par la scène (post-traitement)
    annulerImage = sc.surImage(() => { aFaire = true; });
    const scene = sc.scene;
    if (scene) {
      avantRendu = scene.onBeforeRender;
      const prec = avantRendu;
      scene.onBeforeRender = function (...a) {
        prec.apply(this, a);
        if (aFaire) { aFaire = false; maj(); }
      };
      scene.onBeforeRender.etiquettes = true;
    } else {
      annulerImage();
      annulerImage = sc.surImage(() => maj());
    }
  }
  function arreter() {
    annulerImage?.();
    annulerImage = null;
    const scene = sc.scene;
    if (scene?.onBeforeRender?.etiquettes) scene.onBeforeRender = avantRendu;
    avantRendu = null;
    aFaire = false;
  }
  function basculer(oui = !allume) {
    allume = oui;
    calque.hidden = !oui;
    bouton?.setAttribute('aria-pressed', String(oui));
    if (oui) {
      for (const e of ets) { e.vu = null; montrer(e, false); }
      mesurer();
      tMurs = -1e9;
      ordonner();
      demarrer();
    } else {
      fermer(false);
      arreter();
    }
  }

  // ---------------------------------------------------------------- fiche

  function ouvrir(i) {
    if (choisi >= 0) { ets[choisi].nom.classList.remove('choisie'); ets[choisi].point.classList.remove('choisie'); ets[choisi].nom.setAttribute('aria-expanded', 'false'); }
    choisi = i; cote = 0; tMurs = -1e9;
    lireMurs();
    const e = ets[i];
    e.nom.classList.add('choisie');
    e.point.classList.add('choisie');
    e.nom.setAttribute('aria-expanded', 'true');
    fiche.querySelector('h3').textContent = ponctuer(e.r.nom);
    fiche.querySelector('.et-texte').textContent = ponctuer(e.r.texte || '');
    const src = fiche.querySelector('.et-source');
    src.textContent = e.r.source ? ponctuer(`Source : ${e.r.source}`) : '';
    src.hidden = !e.r.source;
    fiche.hidden = false;
    ordonner();
    placerFiche();
    fiche.querySelector('[data-voir]').focus({ preventScroll: true });
  }
  function fermer(rendreFocus = true) {
    if (choisi < 0) return;
    const e = ets[choisi];
    e.nom.classList.remove('choisie');
    e.point.classList.remove('choisie');
    e.nom.setAttribute('aria-expanded', 'false');
    choisi = -1;
    fiche.hidden = true;
    ordonner();
    if (rendreFocus && e.vu) e.nom.focus({ preventScroll: true });
  }

  let centre = null;
  const centreMachine = () => centre || (centre = new THREE.Box3().setFromObject(m.objet).getCenter(new THREE.Vector3()));
  /** Caméra vers l'organe : vue du repère, sinon à environ 2 m du point, du côté d'où l'on regarde déjà (dégagé). */
  function voir(r) {
    const p = r.point(new THREE.Vector3());
    if (p === false) return; // organe plus montré (tube intérieur, overshot)
    let pos, cible;
    if (r.vue) ({ pos, cible } = r.vue);
    else {
      const c = sc.camera.position;
      const d = new THREE.Vector3(c.x - p.x, 0, c.z - p.z);
      if (d.lengthSq() < 1e-6) d.set(1, 0, 0);
      d.normalize();
      const ce = centreMachine(), dehors = new THREE.Vector3(p.x - ce.x, 0, p.z - ce.z);
      if (dehors.lengthSq() > 1e-4) d.addScaledVector(dehors.normalize(), 0.5).normalize();
      pos = [p.x + d.x * 1.75, p.y + 0.85, p.z + d.z * 1.75];
      cible = p.toArray();
    }
    // le mode « Suivre la tête » ramènerait la caméra sur la tête : on l'éteint par son propre bouton
    racine.querySelector('#suivre[aria-pressed="true"]')?.click();
    sc.allerA(pos, cible, reduit.matches);
  }

  // ---------------------------------------------------------------- événements

  bouton?.addEventListener('click', () => basculer(), ecoute);
  calque.addEventListener('click', (ev) => {
    const b = ev.target.closest('.et-nom');
    if (b) { const i = Number(b.dataset.i); if (i === choisi) fermer(); else ouvrir(i); return; }
    if (ev.target.closest('[data-fermer]')) fermer();
    else if (ev.target.closest('[data-voir]') && choisi >= 0) voir(ets[choisi].r);
  }, ecoute);
  // Échap ferme la fiche, où que soit le focus, sauf si un panneau est ouvert par-dessus (il se ferme d'abord)
  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || choisi < 0 || racine.querySelector('[role="dialog"]:not([hidden]):not(.et-fiche)')) return;
    ev.stopPropagation();
    fermer();
  }, { ...ecoute, capture: true });
  // le canevas reçoit les gestes : un toucher dans la vue ne ferme pas la fiche (on peut tourner autour de l'organe)
  window.addEventListener('resize', () => { if (allume) mesurer(); }, ecoute);
  document.fonts?.ready.then(() => { if (allume) mesurer(); });

  return {
    detruire() {
      ac.abort();
      arreter();
      calque.remove();
      if (bouton) { bouton.setAttribute('aria-pressed', 'false'); }
    },
  };
}
