// Coupe du trou (coupe.js) : la vue libre à 360° et le repère d'orientation.
//
// Demande de François (2026-12-21) : « je veux aussi vue libre 360, maintenant lorsque je veux bouger la caméra je suis
// bloqué ». Aucune butée : on tourne autour du trou dans les deux sens, on passe par-dessus et par-dessous (l'image
// continue de tourner, elle ne se retourne jamais d'un coup), et la coupe reste ouverte vers la caméra.
//
// Comment la coupe suit la caméra. Tout ce qui est coupé est rond autour de l'axe du trou : couper par un plan tourné
// d'un angle a autour de l'axe donne la même image que garder le plan de coupe z = 0 et tourner de −a la caméra et les
// pièces qui ne sont pas rondes. C'est ce qui est fait ici : le plan de coupe, ses matières (tranches, verre, relief,
// eau, contours) et les lumières ne bougent jamais (repère « de la coupe ») ; la pose de la caméra y est amenée (poser),
// et les pièces entières du catalogue (userData.entier) y sont tournées d'autant (monter). Une demi-forme
// (userData.demi : tubes simples, roc, eau) n'a rien à faire : elle est dans le repère de la coupe.
//
// Angle de la coupe : elle reste fixe dans le trou tant qu'on la regarde à peu près de face (LIBRE : on voit le relief en
// bougeant), puis elle est entraînée par la caméra comme par un fil souple (TRAINE), jamais à plus de OBLIQUE_MAX d'elle.
// Dans l'axe du trou (vue du bout), l'angle n'a pas de sens : elle attend, puis rattrape la caméra en douceur.
//
// Point de vue pris par l'utilisateur (tenir) : dès son premier geste, le cadrage automatique (séquence, leçons de la
// vue « Tête », descente) s'arrête où il est : angle, distance et point visé sont à lui. La caméra continue seulement de
// suivre la pièce qui voyage dans les tiges. Au chapitre suivant (ou « vue de départ », ou une autre vue), elle rejoint
// en douceur le cadrage prévu.
//
// Séquence : l'angle choisi tient, le cadrage continue. Tant qu'on a seulement tourné la vue (glisser, flèches, vues
// rapides), rien n'est pris : l'angle s'ajoute au cadrage de l'étape, qui suit toujours l'action, et il reste d'une étape à
// l'autre. Un zoom ou un déplacement, eux, sont pour l'étape en cours : la séquence attend, et l'étape suivante ne garde
// que l'angle (garderAngle). « Vue de départ » remet tout.
import * as THREE from 'three';
import './coupe-orientation.css';
import { auSurvol } from './coupe-ronde.js';

const PI = Math.PI, RAD = PI / 180;
// réglages à l'œil (valeurs non validées)
const LIBRE = 20 * RAD, TRAINE = 25 * RAD, OBLIQUE_MAX = 55 * RAD; // coupe : fixe, entraînée, au plus à cet angle de la caméra
const SUIT = 16; // 1/s : la vue suit le pointeur (amorti)
const ELAN = 0.28; // s : la vue continue un peu sur son élan quand on lâche
const ELAN_MAX = 75 * RAD; // au plus, en tout (au téléphone, un coup de pouce faisait plus d'un tour)
const T_VUE = 0.75; // s : retour à la vue de départ, vues rapides
const RECUL_MAX = 5; // recul le plus loin (× la distance du cadrage de base)
const SEUIL = { mouse: 3, touch: 6, pen: 5 }; // px avant qu'un appui devienne un geste
const PAS_CLAVIER = 12 * RAD;
const AXE_MAX = Math.sin(55 * RAD); // séquence : d'une étape à l'autre, l'angle gardé reste à 35° au moins de l'axe des tiges (sinon elles cachent l'action)
const DIAGONALE = 0.6; // rad : dessin plus haut que large (téléphone debout) : la caméra se penche, le trou passe en diagonale et ses pièces sont plus grosses
const BIAIS_MAX = 0.9; // rad : part du biais d'une étape reportée de l'autre côté du trou (recaler ; sous 1, sinon deux angles pour un)

const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const tour = (a) => a - 2 * PI * Math.round(a / (2 * PI)); // angle ramené dans [−π, π]
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/**
 * vue : zone des gestes ; panneau : fenêtre de la coupe ; camera ; bDepart : bouton « vue de départ » ; ouvrirSous(x, y) :
 * double-clic (rend vrai s'il a ouvert une pièce) ; coteChange(haut, sigma) : voir haut ; rectDans(el) : boîte d'un élément
 * dans le repère des noms ; enSequence() : la séquence est ouverte (← et → sont aux étapes, l'angle choisi suit l'action).
 */
export function creerOrientation({ vue, panneau, camera, bDepart, ouvrirSous, rectDans, surCote, enSequence = () => false }) {
  const calme = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const etat = () => ({ lacet: 0, tangage: 0, zoom: 1, decal: new THREE.Vector3() });
  const copier = (a, b) => { a.lacet = b.lacet; a.tangage = b.tangage; a.zoom = b.zoom; a.decal.copy(b.decal); };
  const voulu = etat(), montre = etat(); // réglages de l'utilisateur, ajoutés au cadrage de base : voulus, et montrés (amortis)

  // cadrage de base de l'image : point visé, distance, angles ; repère du trou montré (coupe ou vue « Tête »)
  const base = { c: new THREE.Vector3(), v: new THREE.Vector3(), zoom: 1, r: 1, phi: PI / 2, theta: 0, x: null, scene: null, pret: false };
  let trou = { scene: 'trou', angle: 0, axe: X, rayon: 0.2, bout: 0, recul: 20 };
  let prise = null; // point de vue pris : { off, v, zoom, x }
  let rendu = null; // retour en douceur au cadrage automatique : { t, c, v, zoom }
  let trajet = null; // retour ou vue rapide : { t, T, de, vers, a0, a1, retour }
  let elan = null; // { vx, vy } px/s : la vue continue sur sa lancée
  let essai = null; // explorer() : pose voulue d'un coup, coupe posée comme si on y était venu à la main

  // coupe : angle (rad) voulu et montré ; angle de la caméra autour de l'axe, déroulé (relatif au cadrage de base)
  let aVoulu = 0, aCoupe = 0, aCam = 0;
  let haut = 1, sigma = 1; // sens de l'axe y de la coupe à l'écran (1 : vers le haut), et le même en douceur (lumières)
  const dir = new THREE.Vector3(0, 0, 1), dirPrec = new THREE.Vector3(0, 0, 1);
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(); // caméra (vrai repère du monde)
  const pivot = new THREE.Vector3(); // point visé, repère de la coupe
  let rayonVu = 1; // distance de la caméra au point visé
  const ecartV = new THREE.Vector3(); // point visé hors de l'axe (paroi du haut) : ce que la coupe, en tournant, lui ajoute
  const _o = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _f = new THREE.Vector3(), _n = new THREE.Vector3(), _w = new THREE.Vector3();
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Spherical();

  /** Orientation de la caméra pour les réglages e (tangage libre : passé la verticale, l'image continue de tourner). */
  function orienter(e, sortie) {
    _q2.setFromAxisAngle(Y, base.theta + e.lacet);
    return sortie.copy(_q2).multiply(_q.setFromAxisAngle(X, base.phi - e.tangage - PI / 2));
  }
  const roulis = new THREE.Quaternion();
  let penche = 0; // rad : de combien la caméra se penche
  /** Dessin debout : la caméra (q) se penche du côté où le trou descend à l'écran ; vu de dos, de l'autre côté ; dans l'axe du trou, pas du tout. */
  function pencher() {
    penche = camera.aspect < 1 ? DIAGONALE * _p.copy(trou.axe).applyQuaternion(_q2.copy(q).conjugate()).x : 0;
    if (penche) q.multiply(roulis.setFromAxisAngle(Z, penche));
  }
  const direction = (e, sortie) => { orienter(e, _qd); return sortie.set(0, 0, 1).applyQuaternion(_qd); };
  const _qd = new THREE.Quaternion();
  /** Angle d'une direction autour de l'axe du trou (0 : face au plan z = 0 ; + : vers le haut) et sinus de l'angle à l'axe. */
  const autour = (d) => Math.atan2(-d.x * Math.sin(trou.angle) + d.y * Math.cos(trou.angle), d.z);
  const horsAxe = (d) => Math.hypot(-d.x * Math.sin(trou.angle) + d.y * Math.cos(trou.angle), d.z);
  let a0 = 0; // angle du cadrage de base
  /** La coupe suit la caméra passée de la direction dirPrec à d (voir l'en-tête). */
  function entrainer(d) {
    const ds = Math.acos(borne(d.dot(dirPrec), -1, 1));
    aCam += tour(autour(d) - a0 - aCam);
    dirPrec.copy(d);
    let e = aCam - aVoulu;
    if (Math.abs(e) > LIBRE) { const t = Math.abs(e) - LIBRE; aVoulu += Math.sign(e) * Math.min(t, (t / TRAINE) * ds); e = aCam - aVoulu; }
    const max = mix(PI, OBLIQUE_MAX, entre(horsAxe(d), 0.12, 0.5));
    if (Math.abs(e) > max) aVoulu += Math.sign(e) * (Math.abs(e) - max);
  }

  // ---------------------------------------------------------------- pose de la caméra
  /** Point de vue pris par l'utilisateur. c, v, zoom : cadrage automatique de l'image (changés sur place) ; x : place de la
   *  pièce suivie le long du trou, ou null ; t : repère du trou de cette image. Rend le zoom de l'objectif. */
  function tenir(c, v, zoom, x, t, dt) {
    const autre = t.scene !== trou.scene, saut = autre || (base.pret && Math.abs(v.distanceTo(base.auto)) > Math.max(3 * t.rayon, 0.5 * base.r) && !x);
    trou = t;
    (base.auto ||= new THREE.Vector3()).copy(v);
    if (saut) { // autre scène, ou cadrage posé ailleurs d'un coup : rien ne vole d'une vue à l'autre
      rendu = null;
      if (autre) { prise = null; veut = false; pres = null; }
      if (autre || trajet?.retour) finir();
      if (autre && !essai) { voulu.decal.set(0, 0, 0); voulu.zoom = 1; copier(montre, voulu); } // (les deux scènes n'ont pas la même échelle)
    }
    if (prise) {
      if (x != null && prise.x != null) prise.v.addScaledVector(t.axe, x - prise.x);
      if (x != null) prise.x = x;
      v.copy(prise.v); c.copy(prise.v).add(prise.off); zoom = prise.zoom;
    } else if (rendu) {
      rendu.t += dt;
      const w = lisse(rendu.t / T_VUE);
      if (w >= 1 || calme.matches) rendu = null;
      else { c.lerpVectors(rendu.c, c, w); v.lerpVectors(rendu.v, v, w); zoom = Math.exp(mix(Math.log(rendu.zoom), Math.log(zoom), w)); }
    }
    base.c.copy(c); base.v.copy(v); base.zoom = zoom; base.x = x; base.pret = true; base.vole = !!t.vole;
    if (!prise) { base.c.add(ecartV); base.v.add(ecartV); }
    if (veut) { prendre(); if (prise) { c.copy(base.c); v.copy(base.v); } }
    return zoom;
  }
  /** L'utilisateur prend la caméra (premier geste) : le cadrage automatique s'arrête là. Pendant que la vue vole encore vers
   *  le cadrage d'un chapitre (fondu, retour), elle finit sa course et les gestes s'ajoutent par-dessus tout de suite ;
   *  figée en chemin, elle restait entre deux cadrages, sans la pièce du chapitre. */
  let veut = false;
  function prendre() {
    if (!prise && (!base.pret || base.vole || rendu || trajet)) return;
    prise ||= { off: base.c.clone().sub(base.v), v: base.v.clone(), zoom: base.zoom, x: base.x };
    veut = false;
  }
  /** seul : on ne fait que tourner ; en séquence, le cadrage continue alors sous l'angle choisi. */
  function saisir(seul = false) {
    if (trajet?.retour) trajet.main = true;
    else if (trajet) { trajet = null; copier(voulu, montre); }
    elan = null;
    if (seul !== true || !enSequence()) { veut = true; prendre(); }
    panneau.classList.add('explore'); // l'aide des gestes s'efface après le premier geste
  }
  /** Fin d'un retour ou d'une vue rapide : pose d'un coup. */
  function finir() {
    if (trajet) { if (!trajet.main) copier(voulu, trajet.vers); aVoulu = aCoupe = trajet.a1; trajet = null; }
    copier(montre, voulu);
    if (!explore()) { aVoulu = aCoupe = 0; aCam = 0; }
    elan = null;
  }
  const explore = () => Math.abs(voulu.lacet) > 0.005 || Math.abs(voulu.tangage) > 0.005 || Math.abs(voulu.zoom - 1) > 0.005 || voulu.decal.lengthSq() > 1e-6;
  /** Rejoint en douceur les réglages vers, la coupe ouverte à l'angle a. */
  function rejoindre(vers, a, retour = false) {
    elan = null;
    for (const e of [montre, voulu]) { e.lacet = tour(e.lacet); e.tangage = tour(e.tangage); } // (par le plus court, après plusieurs tours)
    aCoupe = tour(aCoupe);
    const de = etat(); copier(de, montre);
    copier(voulu, vers);
    voulu.lacet = montre.lacet + tour(vers.lacet - montre.lacet);
    const fin = etat(); copier(fin, voulu);
    trajet = { t: 0, T: calme.matches ? 0 : T_VUE, de, vers: fin, a0: aCoupe, a1: aCoupe + tour(a - aCoupe), retour };
  }
  // cliquer un nom : la caméra s'approche de sa pièce (PRES : part de la distance qui reste, à l'œil) ; un second clic, ou
  // « Vue de départ », la ramène d'où elle venait
  const PRES = 0.45;
  let pres = null; // { nom, avant (réglages d'avant), libre (la vue n'était pas prise) }
  /** (cx, cy) : la pièce, en px de la fenêtre. */
  function approcher(cx, cy, nom) {
    if (!base.pret) return;
    if (pres?.nom === nom) { reculer(); return; }
    if (!pres) { pres = { libre: !prise && !veut, avant: etat() }; copier(pres.avant, voulu); }
    pres.nom = nom;
    saisir();
    // la pièce est où le regard perce le plan de la coupe ; coupe vue par la tranche : au plus près de l'axe du trou
    const d = rayon(cx, cy).clone(), P = new THREE.Vector3(), b = d.dot(trou.axe), e = pos.dot(trou.axe);
    const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(trou.axe, -aCoupe), dn = d.dot(n);
    let t = -pos.dot(n) / dn;
    P.copy(pos).addScaledVector(d, t);
    if (!(t > 0) || Math.abs(dn) < 0.2 || P.addScaledVector(trou.axe, -P.dot(trou.axe)).length() > 2.5 * trou.rayon) t = b * b > 0.88 ? (trou.bout - e) / b : (b * e - pos.dot(d)) / (1 - b * b);
    if (!(t > 0)) return;
    P.copy(pos).addScaledVector(d, t);
    const v = etat(); v.lacet = voulu.lacet; v.tangage = voulu.tangage;
    v.decal.copy(P).sub(base.v);
    const loin = t * d.dot(direction(v, _w).negate()); // de la caméra à la pièce, le long du regard
    v.zoom = Math.max(bornerZoom((PRES * loin) / base.r), sortie(P, direction(v, _w)) / base.r, (0.4 * trou.rayon) / tanV() / base.r);
    rejoindre(v, aCoupe);
  }
  function reculer() {
    const { avant, libre } = pres;
    pres = null;
    if (!libre) rejoindre(avant, aCoupe); else if (enSequence()) { avantBout = avant; garderAngle(); } else vueDepart();
  }

  /** Le cadrage automatique reprend, en douceur, d'où l'utilisateur l'avait laissé. */
  function lacher() {
    if (prise) {
      rendu = { t: 0, c: base.c.clone(), v: base.v.clone(), zoom: base.zoom };
      horsAxeTourne(rendu.v, -1); rendu.c.sub(ecartV); rendu.v.sub(ecartV); // (poser le lui rendra)
      prise = null;
    }
    essai = null; veut = false; pres = null;
  }
  /** Revenir au cadrage prévu (en douceur) : la caméra est rendue à la vue. */
  function vueDepart() { lacher(); avantBout = null; rejoindre(etat(), 0, true); }
  /** Séquence, l'étape change : l'angle choisi reste, le zoom et le déplacement non (« Bout » : l'angle d'avant). */
  function garderAngle() {
    const v = etat(), { lacet, tangage } = avantBout || voulu;
    v.lacet = lacet; v.tangage = tangage;
    if (geste !== 'tourner') degager(v);
    const tourne = Math.abs(tour(v.lacet - voulu.lacet)) > 1e-3 || Math.abs(v.tangage - voulu.tangage) > 1e-3;
    const rien = !prise && !veut && !tourne && Math.abs(voulu.zoom - 1) < 1e-3 && voulu.decal.lengthSq() < 1e-8;
    const a = tourne ? coupeA(v) : aVoulu;
    lacher(); avantBout = null;
    if (!rien) rejoindre(v, a, true);
  }
  /** Angle de la coupe pour les réglages v, comme si on y était venu à la main depuis la vue de départ. */
  function coupeA(v) {
    const e = etat(), a = aVoulu, k = aCam, d = dirPrec.clone();
    aVoulu = aCam = 0; direction(e, dirPrec);
    for (let i = 1; i <= 60; i++) { e.lacet = (v.lacet * i) / 60; e.tangage = (v.tangage * i) / 60; entrainer(direction(e, _w)); }
    const r = aVoulu;
    aVoulu = a; aCam = k; dirPrec.copy(d);
    return r;
  }
  /** Le même angle choisi, quand le biais du cadrage passe de a à b (étapes vues de trois quarts, ou le long des tiges).
   *  Un biais qui montre la couronne de face la montre aussi vue de dos : il est reporté en miroir de l'autre côté du trou,
   *  et s'efface vu de dessus. Angle total : x + A cos x cos t + (biais − A) ; x : l'angle choisi si l'étape était de face. */
  function recaler(l, t, a, b) {
    const k = Math.cos(t), A = borne(a, -BIAIS_MAX, BIAIS_MAX), B = borne(b, -BIAIS_MAX, BIAIS_MAX);
    let x0 = l - 2, x1 = l + 2;
    for (let i = 0; i < 26; i++) { const x = (x0 + x1) / 2; if (x + A * (Math.cos(x) * k - 1) < l) x0 = x; else x1 = x; }
    const x = (x0 + x1) / 2;
    return x + B * (Math.cos(x) * k - 1);
  }
  /** Presque dans l'axe des tiges, on ne verrait pas l'étape suivante : l'angle gardé s'en écarte un peu. */
  function degager(v) {
    const k = Math.cos(v.tangage), l = recaler(v.lacet, v.tangage, base.theta, 0), s = Math.sin(l) * k;
    if (Math.abs(s) <= AXE_MAX) return;
    const x = Math.asin((Math.sign(s) * AXE_MAX) / k);
    v.lacet = recaler(l + tour((Math.cos(l) < 0 ? PI - x : x) - l), v.tangage, 0, base.theta);
  }
  /** Écart (ecartV) à ajouter au point visé p pour qu'il reste, hors de l'axe, à la même place de l'image quand la coupe
   *  tourne autour du trou (sens 1) ; sens −1 : p est déjà tourné, écart qu'il contient. */
  function horsAxeTourne(p, sens = 1) {
    _o.copy(p).addScaledVector(trou.axe, -p.dot(trou.axe));
    const sy = -Math.sin(trou.angle), cy = Math.cos(trou.angle), s = sens > 0 ? sigma : 1 / (Math.abs(sigma) < 0.2 ? 0.2 * haut : sigma);
    const y = _o.x * sy + _o.y * cy, z = _o.z, c = Math.cos(aCoupe), n = Math.sin(aCoupe);
    // repère de la coupe : y vers le haut du trou, z vers nous ; tourner de aCoupe autour de l'axe amène y sur z
    const y1 = sens > 0 ? s * y * c + z * n : s * (y * c - z * n), z1 = sens > 0 ? -s * y * n + z * c : y * n + z * c;
    const dy = (y1 - y) * sens, dz = (z1 - z) * sens;
    return ecartV.set(dy * sy, dy * cy, dz);
  }

  /** La vue glisse le long du trou jusqu'à la place x (unités, le long de l'axe) : cadre de la règle de lecture (coupe-regle.js). */
  function glisser(x) {
    if (!base.pret) return;
    saisir();
    voulu.decal.addScaledVector(trou.axe, x - _p.copy(base.v).add(voulu.decal).dot(trou.axe));
    bornerDecal();
  }

  /** Caméra tenue hors des tiges et de la couronne : si p est dedans, elle ressort de côté, au plus court (cylindre fermé
   *  d'une demi-boule devant la couronne : rien ne saute en passant d'un côté à l'autre). Rend l'écart entre elle et les tiges. */
  function sortir(p) {
    const R = trou.rayon * 1.12;
    _o.copy(p).addScaledVector(trou.axe, -Math.min(p.dot(trou.axe), trou.bout - 0.3 * trou.rayon));
    const l = _o.length();
    if (l >= R) return l - trou.rayon;
    if (l < 1e-6) _o.set(0, 1e-6, 0);
    p.addScaledVector(_o, R / Math.max(l, 1e-6) - 1);
    return R - trou.rayon;
  }
  /** Distance au point visé P où la caméra, dans la direction d, sort des tiges (0 : elle n'y est jamais). */
  function sortie(P, d) {
    const R = trou.rayon * 1.12, px = P.dot(trou.axe), dx = d.dot(trou.axe);
    _o.copy(P).addScaledVector(trou.axe, -px); _p.copy(d).addScaledVector(trou.axe, -dx);
    const A = _p.lengthSq(), B = _o.dot(_p), D = B * B - A * (_o.lengthSq() - R * R);
    if (A < 1e-6 || D <= 0) return 0;
    const t = (-B + Math.sqrt(D)) / A, xb = trou.bout + 0.82 * trou.rayon;
    return dx > 1e-6 ? Math.min(t, Math.max(0, (xb - px) / dx)) : t;
  }

  /** Pose la caméra : cadrage de base (c, v) puis rotation, zoom et déplacement voulus par l'utilisateur ; repère de la coupe. */
  function poser(c, v, dt) {
    if (prise || (!aCoupe && sigma === 1)) ecartV.set(0, 0, 0); else horsAxeTourne(v);
    base.c.copy(c).add(ecartV); base.v.copy(v).add(ecartV);
    _s.setFromVector3(_o.copy(c).sub(v));
    if (!essai && !prise && enSequence() && Math.abs(_s.theta - base.theta) > 1e-4) {
      for (const e of [voulu, montre]) e.lacet = recaler(e.lacet, e.tangage, base.theta, _s.theta);
      if (trajet) for (const e of [trajet.de, trajet.vers]) e.lacet = recaler(e.lacet, e.tangage, base.theta, _s.theta);
    }
    base.r = _s.radius; base.phi = _s.phi; base.theta = _s.theta;
    a0 = autour(_d.setFromSpherical(_s).normalize());
    if (elan) { // la vue continue un peu quand on lâche
      tourner(elan.vx * dt, elan.vy * dt);
      const k = Math.exp(-dt / ELAN);
      elan.vx *= k; elan.vy *= k;
      if (Math.hypot(elan.vx, elan.vy) < 12) elan = null;
    }
    if (essai) { // (essais, captures) : même coupe que si on était venu là à la main depuis la vue de départ
      copier(montre, voulu); trajet = null; elan = null;
      const e = etat();
      aVoulu = aCam = 0;
      direction(e, dirPrec);
      for (let i = 1; i <= 60; i++) { e.lacet = (voulu.lacet * i) / 60; e.tangage = (voulu.tangage * i) / 60; entrainer(direction(e, _w)); }
      aCoupe = aVoulu;
    } else if (trajet) {
      trajet.t += dt;
      const w = trajet.T ? lisse(trajet.t / trajet.T) : 1, { de, vers } = trajet;
      montre.lacet = mix(de.lacet, vers.lacet, w); montre.tangage = mix(de.tangage, vers.tangage, w);
      montre.zoom = Math.exp(mix(Math.log(de.zoom), Math.log(vers.zoom), w));
      montre.decal.lerpVectors(de.decal, vers.decal, w);
      if (trajet.main) { // gestes faits pendant le retour
        montre.lacet += voulu.lacet - vers.lacet; montre.tangage += voulu.tangage - vers.tangage;
        montre.zoom *= voulu.zoom / vers.zoom; montre.decal.add(voulu.decal).sub(vers.decal);
      }
      aCoupe = aVoulu = mix(trajet.a0, trajet.a1, w);
      direction(montre, dirPrec);
      aCam = aVoulu + tour(autour(dirPrec) - a0 - aVoulu);
      if (w >= 1) finir();
    } else {
      const k = 1 - Math.exp(-dt * SUIT);
      montre.lacet += (voulu.lacet - montre.lacet) * k;
      montre.tangage += (voulu.tangage - montre.tangage) * k;
      montre.zoom = Math.exp(mix(Math.log(montre.zoom), Math.log(voulu.zoom), k));
      montre.decal.lerp(voulu.decal, k);
      entrainer(direction(montre, _w));
      aCoupe += borne((aVoulu - aCoupe) * (1 - Math.exp(-dt * 10)), -6 * dt, 6 * dt);
    }
    orienter(montre, q); pencher();
    dir.set(0, 0, 1).applyQuaternion(q);
    _n.copy(base.v).add(montre.decal);
    rayonVu = base.r * montre.zoom;
    const ecart = sortir(pos.copy(_n).addScaledVector(dir, rayonVu));
    // dans le repère de la coupe : tourné autour de l'axe du trou
    _q.setFromAxisAngle(trou.axe, aCoupe);
    pivot.copy(_n).applyQuaternion(_q);
    camera.position.copy(pos).applyQuaternion(_q);
    camera.quaternion.copy(_q).multiply(q);
    const proche = borne(Math.min(rayonVu * 0.02, ecart * 0.6), 0.003, 2); // de très près : plan de coupe avant rapproché (de loin, il s'éloigne : profondeur précise)
    const loin = Math.max(40, rayonVu * 4); // de loin : tout reste dans le champ
    if (Math.abs(proche - camera.near) > 1e-4 || loin !== camera.far) { camera.near = proche; camera.far = loin; camera.updateProjectionMatrix(); }
    // haut de l'écran dans la coupe : de l'autre côté du trou, l'image est tournée d'un demi-tour ; les noms, posés au-dessus
    // et au-dessous du trou, et les lumières (le jour vient toujours d'en haut) suivent ce signe. Marge : pas d'hésitation.
    _w.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const h = -_w.x * Math.sin(trou.angle) + _w.y * Math.cos(trou.angle);
    if (h * haut < -0.08) haut = -haut;
    sigma = essai || calme.matches ? haut : Math.abs(haut - sigma) < 0.004 ? haut : sigma + (haut - sigma) * (1 - Math.exp(-dt * 6));
    essai = null;
    surCote(aCoupe, haut, sigma);
    camera.updateMatrixWorld(); // repères projetés avec la pose de cette image
    const lib = explore() || !!prise;
    if (bDepart.hidden === lib) bDepart.hidden = !lib;
    majRepere();
  }

  /**
   * Pièces entières du catalogue (userData.entier) sous racine : tenues dans le vrai repère du trou, donc tournées de a
   * autour de l'axe dans le repère de la coupe, chacune par un pivot à elle (ses propres mouvements restent les siens).
   * haut : −1, tout le reste (rond) est mis en miroir haut-bas pour que « au-dessus du trou » reste en haut de l'écran.
   */
  const pivots = [];
  let nMonter = 0;
  function monter(racine, a, h, nouvelles = false) {
    if (nouvelles || nMonter++ % 90 === 0) chercher(racine); // (pas à chaque image : une fois et demie par seconde environ)
    racine.scale.y = h;
    for (const p of pivots) { p.rotation.x = p.userData.pivotCoupe > 0 ? h * a : -a; p.scale.y = h; }
  }
  /** Un pivot pour chaque pièce entière pas encore montée (et l'inverse pour une demi-forme accrochée à une pièce entière). */
  function chercher(racine) {
    const _liste = [];
    const voir = (o, entier) => { for (const c of o.children) { if (c.userData.pivotCoupe) { voir(c.children[0], !entier); continue; } const e = c.userData.entier ? true : c.userData.demi || c.geometry?.userData.demi ? false : entier; if (e !== entier) _liste.push(c); if (!c.userData.verre) voir(c, e); } };
    voir(racine, false);
    for (const o of _liste) {
      const p = new THREE.Group(), sens = o.userData.entier ? 1 : -1;
      p.userData.pivotCoupe = sens;
      o.parent.add(p); p.add(o);
      pivots.push(p);
    }
  }

  // ---------------------------------------------------------------- gestes
  const tanV = () => Math.tan((camera.fov * PI) / 360) / camera.zoom;
  /** Point visé ramené sur ce qu'on regarde, sans que l'image bouge : le long du regard (ou du rayon du pointeur), au plus
   *  près de l'axe du trou. On tourne et on zoome alors autour de la pièce regardée. d : direction du rayon (monde). */
  function profondeur(d) {
    direction(montre, _d); _f.copy(_d).negate();
    const axe = trou.axe, b = d.dot(axe), den = 1 - b * b, e = pos.dot(axe), dd = pos.dot(d);
    let t = -1;
    if (den > 0.12) {
      t = (b * e - dd) / den; // au plus près de l'axe
      const u = (e - b * dd) / den;
      if (_p.copy(pos).addScaledVector(d, t).addScaledVector(axe, -u).length() > 1.6 * trou.rayon) return; // on regarde à côté
    } else { // presque dans l'axe : la face de la couronne
      t = (trou.bout - e) / b;
      if (_p.copy(pos).addScaledVector(d, t).addScaledVector(axe, -trou.bout).length() > 3 * trou.rayon) return;
    }
    const z = t * d.dot(_f); // profondeur le long du regard
    if (!(z > 0.3 * trou.rayon)) return;
    for (const s of [montre, voulu]) {
      _o.copy(base.v).add(s.decal).addScaledVector(_d, base.r * s.zoom); // caméra pour ces réglages
      const zs = z + _o.sub(pos).dot(_d);
      if (!(zs > 0.05 * z)) continue;
      s.decal.copy(_o.add(pos)).addScaledVector(_f, zs).sub(base.v);
      s.zoom = zs / base.r;
    }
  }
  const _r = new THREE.Vector3();
  /** Direction (monde) du rayon qui passe par le point (cx, cy) de la fenêtre. */
  function rayon(cx, cy) {
    const b = vue.getBoundingClientRect(), t = tanV();
    return _r.set((((cx - b.left) / b.width) * 2 - 1) * t * camera.aspect, (1 - ((cy - b.top) / b.height) * 2) * t, -1).applyQuaternion(q).normalize();
  }
  const bornerZoom = (z) => borne(z, (1.12 * trou.rayon) / base.r / 1.5, Math.max(RECUL_MAX, trou.recul * camera.zoom / base.r));
  /** Zoom de facteur s (< 1 : plus près) vers le point sous le pointeur (cx, cy en px de la fenêtre), qui reste sous lui. */
  function zoomVers(cx, cy, s) {
    const d = rayon(cx, cy);
    if (s < 1) profondeur(d);
    direction(montre, _d);
    const av = voulu.zoom, z = bornerZoom(av * s);
    const au = s < 1 ? sortie(_n.copy(base.v).add(voulu.decal), _d) / base.r : 0; // au plus près : devant les tiges
    voulu.zoom = au > z ? Math.min(av, au) : z;
    const k = voulu.zoom / av;
    if (Math.abs(k - 1) < 1e-6) return;
    // point sous le pointeur, dans le plan du point visé : il ne bouge pas à l'écran
    const l = (base.r * av) / -d.dot(_d);
    _p.copy(_d).multiplyScalar(base.r * av).addScaledVector(d, l); // du point visé au point pointé
    voulu.decal.addScaledVector(_p, 1 - k);
    bornerDecal();
  }
  /** Déplacer la vue de (dx, dy) px : la scène suit le pointeur. */
  function deplacer(dx, dy) {
    const parPx = (2 * base.r * voulu.zoom * tanV()) / Math.max(1, vue.clientHeight);
    voulu.decal.add(_p.set(-dx * parPx, dy * parPx, 0).applyQuaternion(q));
    bornerDecal();
  }
  /** Le trou ne sort jamais de la vue : point visé à moins d'une demi-vue de l'axe. */
  function bornerDecal() {
    _p.copy(base.v).add(voulu.decal);
    const u = _p.dot(trou.axe), max = Math.max(2.5 * trou.rayon, 0.95 * base.r * voulu.zoom * tanV());
    _p.addScaledVector(trou.axe, -u);
    const l = _p.length();
    if (l > max) voulu.decal.addScaledVector(_p, (max - l) / l);
    if (trou.x1 == null) return;
    const marge = 0.3 * base.r * voulu.zoom, dehors = u - borne(u, Math.min(trou.x0, base.v.dot(trou.axe)) - marge, Math.max(trou.x1, base.v.dot(trou.axe)) + marge);
    if (dehors) voulu.decal.addScaledVector(trou.axe, -dehors);
  }
  const parPixel = () => 4.6 / borne(vue.clientHeight, 420, 1000); // rad par px
  let envers = 1; // image à l'envers (passé par-dessus) : le glissé de côté garde son sens à l'écran
  function tourner(dx, dy) {
    // tour complet en une vue de haut environ, quelle que soit la fenêtre (avant : d'après la largeur, trop lent sur grand écran)
    const k = parPixel(), c = Math.cos(penche), s = Math.sin(penche); // (caméra penchée : le geste se compte dans l'image, pas à l'écran)
    voulu.lacet -= (dx * c + dy * s) * k * envers;
    voulu.tangage += (dy * c - dx * s) * k;
  }
  const sensLacet = () => { envers = Math.sin(base.phi - montre.tangage) < 0 ? -1 : 1; };

  const doigts = new Map(); // pointeurs posés : id → { x, y }
  let geste = null; // 'attente' | 'tourner' | 'deplacer' | 'deux' | 'reste' (un doigt levé sur deux)
  let quoi = 'tourner', parcouru = 0, bouge = false; // bouge : l'appui a glissé (ce n'est pas un clic)
  const traces = []; // derniers mouvements (élan)
  const milieu = () => { const [a, b] = doigts.values(); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  const maintenant = () => performance.now();
  function commencer() {
    const seul = geste !== 'deux' && quoi === 'tourner';
    bouge = true; saisir(seul);
    if (geste !== 'deux') geste = quoi;
    if (seul) { if (prise || veut) profondeur(_r.set(0, 0, -1).applyQuaternion(q)); sensLacet(); }
    traces.length = 0;
  }
  const surBas = (ev) => {
    if (ev.target.closest('button')) return;
    if (ev.isPrimary) doigts.clear(); // (un appui dont la fin s'est perdue ne bloque plus les gestes suivants)
    if (doigts.size >= 2) return;
    ev.preventDefault();
    vue.focus?.({ preventScroll: true }); // (flèches du clavier)
    try { vue.setPointerCapture?.(ev.pointerId); } catch { /* pointeur déjà parti */ }
    doigts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    elan = null;
    parcouru = 0; bouge = false;
    if (doigts.size >= 2) { geste = 'deux'; commencer(); return; }
    quoi = ev.button === 1 || ev.button === 2 || ev.shiftKey || ev.ctrlKey || ev.metaKey ? 'deplacer' : 'tourner';
    geste = 'attente';
  };
  const surMouvement = (ev) => {
    const p = doigts.get(ev.pointerId);
    if (!p) return;
    ev.preventDefault();
    if (geste === 'reste') { p.x = ev.clientX; p.y = ev.clientY; return; }
    const seul = geste === 'tourner';
    if (geste !== 'attente' && (trajet || (!prise && !veut && !(seul && enSequence())))) saisir(seul); // (chapitre changé pendant le geste : la main garde la caméra)
    if (geste === 'deux') {
      const av = milieu();
      p.x = ev.clientX; p.y = ev.clientY;
      const ap = milieu();
      if (av.d > 8 && ap.d > 8) zoomVers(ap.x, ap.y, av.d / ap.d);
      deplacer(ap.x - av.x, ap.y - av.y);
      return;
    }
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    if (geste === 'attente') {
      parcouru = Math.hypot(dx, dy);
      if (parcouru < (SEUIL[ev.pointerType] || 3)) return;
      commencer();
    }
    p.x = ev.clientX; p.y = ev.clientY;
    if (geste === 'deplacer') deplacer(dx, dy); else tourner(dx, dy);
    traces.push({ t: maintenant(), dx, dy });
    if (traces.length > 8) traces.shift();
  };
  const surFin = (ev) => {
    if (!doigts.delete(ev.pointerId)) return;
    if (doigts.size === 1) { geste = 'reste'; return; } // après un pincement, le doigt qui reste ne fait plus rien : la vue ne tourne pas toute seule
    if (geste === 'tourner' && ev.type === 'pointerup' && !calme.matches) {
      const t = maintenant(), l = traces.filter((m) => t - m.t < 90);
      if (l.length > 1) {
        const T = Math.max(30, t - l[0].t) / 1000, vx = l.reduce((s, m) => s + m.dx, 0) / T, vy = l.reduce((s, m) => s + m.dy, 0) / T;
        if (Math.hypot(vx, vy) > 120) { const f = Math.min(1, ELAN_MAX / (ELAN * parPixel() * Math.hypot(vx, vy))); elan = { vx: vx * f, vy: vy * f }; }
      }
    }
    geste = null;
  };
  const surMolette = (ev) => {
    ev.preventDefault();
    if (!ev.deltaY) return; // (molette de côté : rien ne bouge, la vue n'est pas prise)
    saisir();
    const pas = ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 400 : 1;
    // (pincement du pavé tactile : Ctrl + molette, petits pas)
    zoomVers(ev.clientX, ev.clientY, Math.exp(borne(ev.deltaY * pas * (ev.ctrlKey && Math.abs(ev.deltaY) < 50 ? 5 : 1), -300, 300) * 0.0016));
  };
  /** Touche pour la vue : flèches (tourner ; maj : déplacer), + et −, Début ou 0 (vue de départ), W A S D R V (comme dans la
   *  galerie : avancer, reculer, de côté, monter, descendre). Rend vrai si elle est prise. */
  function touche(k, maj = false) {
    const f = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k];
    const g = { KeyA: [1, 0], KeyD: [-1, 0], KeyR: [0, 1], KeyV: [0, -1] }[k];
    const z = k === '+' || k === '=' ? 0.8 : k === '-' || k === '_' ? 1.25 : k === 'KeyW' ? 0.9 : k === 'KeyS' ? 1.11 : 0;
    if (k === 'Home' || k === '0') { vueDepart(); panneau.classList.remove('explore'); return true; }
    if (!f && !g && !z) return false;
    saisir(!!f && !maj);
    const b = vue.getBoundingClientRect();
    if (z) zoomVers(b.left + b.width / 2, b.top + b.height / 2, z);
    else if (g) deplacer(g[0] * 40, g[1] * 40);
    else if (maj) deplacer(f[0] * 60, f[1] * 60);
    else { sensLacet(); voulu.lacet -= f[0] * PAS_CLAVIER * envers; voulu.tangage += f[1] * PAS_CLAVIER; }
    return true;
  }
  let parSouris = false; // la vue a le clavier par un clic (pas par Tab) : ← et → restent aux étapes en séquence, et coupe agrandie tant qu'on ne tient pas la vue
  const surTouche = (ev) => {
    if (ev.altKey || ev.metaKey || ev.target !== vue) return;
    if (parSouris && (enSequence() || (!prise && !veut && panneau.classList.contains('grande'))) && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) return;
    if (!touche(ev.key, ev.shiftKey || ev.ctrlKey)) return;
    ev.preventDefault(); ev.stopPropagation(); // (ailleurs, les flèches changent l'étape de la machine)
  };
  const souris = (on) => { parSouris = on; vue.classList.toggle('souris', on); }; // (cliquée, la vue n'a pas le cadre orange du clavier)
  vue.addEventListener('pointerdown', () => souris(true), true);
  vue.addEventListener('blur', () => souris(false));
  vue.tabIndex = 0;
  vue.setAttribute('role', 'application');
  vue.setAttribute('aria-label', 'Vue 3D du trou : flèches pour tourner, plus et moins pour zoomer, Début pour la vue de départ');
  vue.addEventListener('pointerdown', surBas);
  vue.addEventListener('pointermove', surMouvement);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) vue.addEventListener(t, surFin);
  vue.addEventListener('mousedown', (ev) => { if (ev.button === 1) ev.preventDefault(); }); // (Windows : pas de défilement automatique)
  vue.addEventListener('wheel', surMolette, { passive: false });
  vue.addEventListener('contextmenu', (ev) => ev.preventDefault());
  // clic droit glissé et relâché hors de la vue : le menu du navigateur ne s'ouvre pas devant la classe
  const sansMenu = (ev) => ev.preventDefault();
  vue.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 2) return;
    window.addEventListener('contextmenu', sansMenu, true);
    window.addEventListener('pointerup', () => setTimeout(() => window.removeEventListener('contextmenu', sansMenu, true), 300), { once: true });
  });
  vue.addEventListener('keydown', surTouche);
  // Vue « Tête » : double-clic sur une pièce = l'ouvrir pour voir dedans (ou la refermer) ; ailleurs : vue de départ.
  let doigt = false; // (au doigt, deux touchers rapides ouvrent une pièce mais n'effacent pas la vue choisie)
  vue.addEventListener('pointerdown', (ev) => { doigt = ev.pointerType === 'touch'; }, true);
  /** Nom de pièce sous (cx, cy) : { el, nom, x, y } ; (x, y) : le bout de son trait, sur la pièce. Les noms laissent passer
   *  les gestes (pointer-events: none) : glisser à partir d'un nom tourne toujours la vue. */
  function nomSous(cx, cy) {
    if (panneau.classList.contains('sans-aides')) return null;
    for (const el of vue.querySelectorAll('.sm-coupe-noms.visibles > .allume')) {
      const r = el.getBoundingClientRect();
      if (!r.width || cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) continue;
      const e = r.width / (el.offsetWidth || 1), v = (n) => (parseFloat(el.style.getPropertyValue(n)) || 0) * e;
      return { el, nom: (el.querySelector('b') || el).textContent, x: r.left + v('--dx'), y: el.classList.contains('bas') ? r.top - v('--l') - 2 * e : r.bottom + v('--l') + 2 * e };
    }
    return null;
  }
  let tNom = -1e9, nomVise = null, tVise = 0;
  vue.addEventListener('click', (ev) => {
    if (bouge || ev.detail > 1 || ev.target.closest('button')) return;
    const n = nomSous(ev.clientX, ev.clientY);
    if (n) { tNom = maintenant(); approcher(n.x, n.y, n.nom); }
  });
  vue.addEventListener('pointermove', (ev) => { // (le nom qu'on peut cliquer se cerne)
    if (ev.pointerType !== 'mouse' || ev.buttons || maintenant() - tVise < 50) return;
    tVise = maintenant();
    const el = nomSous(ev.clientX, ev.clientY)?.el || null;
    if (el === nomVise) return;
    nomVise?.classList.remove('vise'); el?.classList.add('vise');
    nomVise = el; vue.classList.toggle('sur-nom', !!el);
  });
  vue.addEventListener('dblclick', (ev) => { if (bouge || maintenant() - tNom < 700 || ev.target.closest('button')) return; if (!ouvrirSous(ev.clientX, ev.clientY) && !doigt) vueDepart(); });
  // vue de départ : l'aide des gestes revient, et le clavier reste à la vue (le bouton se cache)
  bDepart.addEventListener('click', (ev) => { vueDepart(); panneau.classList.remove('explore'); vue.focus({ preventScroll: true }); souris(ev.detail > 0); });

  // ---------------------------------------------------------------- repère d'orientation et vues rapides
  const VUES = { face: 'Face', dos: 'Dos', dessus: 'Dessus', dessous: 'Dessous', bout: 'Bout' };
  const repere = document.createElement('div');
  repere.className = 'sm-repere';
  repere.innerHTML = `<div class="sm-repere-vues" role="group" aria-label="Vues rapides" hidden>${Object.entries(VUES).map(([id, nom]) => `<button type="button" class="sm-btn sm-coupe-btn" data-vue="${id}"${id === 'bout' ? ' title="Dans l\'axe du trou, face à la bit (couronne)"' : ''}>${nom}</button>`).join('')}</div>
    <button type="button" class="sm-repere-axe" aria-expanded="false" title="Sens de la vue ; vues rapides"><svg viewBox="-60 -34 120 68" aria-hidden="true"><g class="sm-rp-eaux"><path class="sm-rp-dehors"/><path class="sm-rp-plein"/><path class="sm-rp-dedans"/><g class="sm-rp-file"><path class="sm-rp-dehors"/><path class="sm-rp-dedans"/></g><path class="sm-rp-sort"/></g><path class="sm-rp-tube"/><circle class="sm-rp-collet" r="5"/><circle class="sm-rp-fond" r="5" style="fill:#56636f;stroke:#dfe6ee;stroke-width:2"/><text class="sm-rp-tc">collar<tspan dx="4" style="font-size:14.5px;font-weight:600;fill:#c9d3dc">(collet)</tspan></text><text class="sm-rp-tf" style="fill:#eef2f6">bottom<tspan dx="4" style="font-size:14.5px;font-weight:600;fill:#c9d3dc">(fond)</tspan></text><g class="sm-rp-ici"><rect x="-14" y="-8.5" width="28" height="17" rx="8.5" style="fill:#ff8a00;stroke:#2a1604;stroke-width:1.5"/><text y="5" style="font:800 14.5px/1 'IBM Plex Sans',system-ui,sans-serif;text-anchor:middle;fill:#1b0f02">ici</text></g></svg><span class="sm-repere-nom" data-repos="Vues">Face</span></button>`;
  repere.insertBefore(bDepart, repere.querySelector('.sm-repere-axe')); // « Vue de départ » : au-dessus du repère (à côté sur un petit écran)
  vue.appendChild(repere);
  const bAxe = repere.querySelector('.sm-repere-axe'), vues = repere.querySelector('.sm-repere-vues'), nomVue = repere.querySelector('.sm-repere-nom');
  const el = { tube: repere.querySelector('.sm-rp-tube'), c: repere.querySelector('.sm-rp-collet'), f: repere.querySelector('.sm-rp-fond'), tc: repere.querySelector('.sm-rp-tc'), tf: repere.querySelector('.sm-rp-tf'), ici: repere.querySelector('.sm-rp-ici'), svg: repere.querySelector('.sm-repere-axe svg'), file: repere.querySelector('.sm-rp-file'), dedans: [...repere.querySelectorAll('.sm-rp-dedans')], dehors: [...repere.querySelectorAll('.sm-rp-dehors')], plein: repere.querySelector('.sm-rp-plein'), sort: repere.querySelector('.sm-rp-sort') };
  let ici = null, iciVu = NaN; // où l'on regarde le long du trou (0 : collet, 1 : fond ; null : pas dans le trou), et la place dessinée
  const bBout = vues.querySelector('[data-vue="bout"]');
  const vuPrec = new THREE.Quaternion(0, 0, 0, 0);
  let nomPrec = '';
  function deplier(on = vues.hidden) { vues.hidden = !on; bAxe.setAttribute('aria-expanded', String(on)); return on; }
  const survol = auSurvol([repere], { ouvert: () => !vues.hidden, ouvrir: () => deplier(true), fermer: () => deplier(false) }); // (la souris suffit ; un clic garde le menu)
  bAxe.addEventListener('click', survol.clic);
  vues.addEventListener('click', (ev) => { const b = ev.target.closest('[data-vue]'); if (!b) return; vueRapide(b.dataset.vue); if (vue.clientWidth < 640 || b.dataset.vue === 'dos') deplier(false); }); // (de dos, les noms passent où est le menu)
  vue.addEventListener('pointerdown', (ev) => { if (!vues.hidden && !repere.contains(ev.target)) deplier(false); }); // (on revient au dessin : le menu se referme)
  let avantBout = null; // réglages d'avant la vue « Bout »
  /** Vue rapide : face, dos, dessus, dessous (même distance, même pièce au milieu), bout (la couronne dans l'axe), depart. */
  function vueRapide(id) {
    if (id === 'depart') { vueDepart(); return; }
    if (!base.pret || !(id in VUES)) return;
    const v = etat(), suivait = enSequence() && (avantBout ? avantBout.suivait : !prise && !veut);
    copier(v, avantBout || voulu);
    if (id !== 'bout' && suivait && avantBout) lacher(); // (de « Bout » à une autre vue : le cadrage de l'étape reprend)
    saisir(id !== 'bout');
    if (id === 'bout') { avantBout ||= { ...etat(), suivait }; copier(avantBout, v); } else avantBout = null;
    const haut0 = PI / 2 - base.phi; // la caméra du cadrage de base regarde d'un peu plus haut
    let a = 0;
    v.lacet = id === 'dos' ? PI - 2 * tour(base.theta) : 0;
    v.tangage = id === 'dessus' ? 84 * RAD - haut0 : id === 'dessous' ? -84 * RAD - haut0 : 0;
    if (enSequence()) v.lacet = recaler(id === 'dos' ? PI : 0, v.tangage, 0, base.theta);
    if (id === 'dos') a = PI;
    if (id === 'bout') { // face à la couronne, à peine de côté (on garde du relief)
      v.lacet = 78 * RAD - base.theta; v.tangage = 2 * RAD - haut0;
      v.decal.copy(trou.axe).multiplyScalar(trou.bout).sub(base.v);
      v.zoom = bornerZoom(trou.rayon / 0.6 / tanV() / base.r);
    }
    if (id === 'dessus' || id === 'dessous' || id === 'bout') a = autour(direction(v, _w)) - (id === 'bout' ? 0 : a0);
    rejoindre(v, a);
  }
  let eauVue = '', coule = 0, couleVu = 0; // ce que fait l'eau du trou, l'avance de ses traits (unités du dessin), et celle qu'on voit
  /** La boucle de l'eau dans le repère : « coule » (bleue dans les tiges jusqu'au fond, brune dehors jusqu'au collet), « pousse » (le tube
   *  vide, jusqu'à lui ; dehors, l'eau qu'il chasse), « bute » (la bille ou les soupapes la bouchent), « dort » (pompe arrêtée), '' (rien).
   *  dt : s de l'écoulement (0 en pause : elle s'arrête avec l'image). */
  function majEau(etat, dt = 0) {
    if (etat !== eauVue) { eauVue = etat; el.svg.dataset.eau = etat; iciVu = NaN; }
    if (!dt || (etat !== 'coule' && etat !== 'pousse')) return;
    coule = (coule + 15 * dt) % 13;
    if (Math.abs(coule - couleVu) > 0.6) { couleVu = coule; el.file.style.strokeDashoffset = (-coule).toFixed(1); }
  }
  /** Dessin du repère : l'axe du trou vu par la caméra, ses deux bouts (blancs), où l'on regarde (« ici », orange), et le nom du côté d'où l'on regarde. */
  function majRepere() {
    if (Math.abs(vuPrec.dot(q)) > 0.99999 && (ici === iciVu || Math.abs(ici - iciVu) < 0.003)) return;
    vuPrec.copy(q); iciVu = ici;
    _p.copy(trou.axe).applyQuaternion(_q.copy(q).conjugate()); // axe vu à l'écran : x à droite, y en haut, z vers nous
    const L = Math.min(34, Math.min(12, 15.5 - (8.8 * Math.abs(_p.x)) / (Math.hypot(_p.x, _p.y) || 1)) / Math.max(0.01, Math.abs(_p.y))), x = _p.x * L, y = -_p.y * L, z = _p.z; // (penché, plus court : ses deux mots restent dans la carte, hors de l'eau)
    // deux bords d'un tube : même axe, écartés en travers
    const l = Math.hypot(x, y) || 1, nx = (-y / l) * 4, ny = (x / l) * 4;
    el.tube.setAttribute('d', `M${(-x + nx).toFixed(1)} ${(-y + ny).toFixed(1)}L${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}M${(-x - nx).toFixed(1)} ${(-y - ny).toFixed(1)}L${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`);
    // la boucle de l'eau : une ligne dans les tiges, du collet au fond (tube poussé par la pompe : jusqu'à lui), et une de chaque côté, du fond au collet, avec sa pointe
    const trait = (e, a, b) => `M${(a * x + e * nx).toFixed(1)} ${(a * y + e * ny).toFixed(1)}L${(b * x + e * nx).toFixed(1)} ${(b * y + e * ny).toFixed(1)}`, au = eauVue === 'pousse' || eauVue === 'bute' ? 2 * (ici ?? 1) - 1 : 1;
    el.plein.setAttribute('d', trait(0, -1, 1)); // (l'eau déjà là, sous le tube vide)
    for (const p of el.dedans) p.setAttribute('d', trait(0, -1, au));
    for (const p of el.dehors) p.setAttribute('d', trait(1.85, 1, -1) + trait(-1.85, 1, -1));
    el.sort.setAttribute('d', [1.85, -1.85].map((e) => `M${(-x + e * nx - (5.5 * x) / l).toFixed(1)} ${(-y + e * ny - (5.5 * y) / l).toFixed(1)}l${((5.5 * x) / l + 0.8 * nx).toFixed(1)} ${((5.5 * y) / l + 0.8 * ny).toFixed(1)}l${(-1.6 * nx).toFixed(1)} ${(-1.6 * ny).toFixed(1)}z`).join(''));
    const bout = (c, t, sx, sy, sz, r) => {
      c.setAttribute('cx', sx.toFixed(1)); c.setAttribute('cy', sy.toFixed(1)); c.setAttribute('r', (r * (1 + 0.35 * sz)).toFixed(1));
      const dedans = Math.abs(sx) < 14; // dans l'axe : le mot passe au-dessus ou au-dessous
      t.setAttribute('x', dedans ? '0' : sx < 0 ? '-58' : '58'); t.style.textAnchor = dedans ? 'middle' : sx < 0 ? 'start' : 'end'; t.setAttribute('y', (dedans ? (Math.abs(sy) < 4 ? c !== el.f : sy < 0) ? Math.max(-20, Math.min(-16, sy - 11)) : Math.min(30, Math.max(27, sy + 21)) : sy < 0 ? Math.max(-20, sy - 11) : Math.min(30, sy + 21)).toFixed(1)); // (jamais hors de la carte)
    };
    bout(el.c, el.tc, -x, -y, -z, 4.5); bout(el.f, el.tf, x, y, z, 4.5);
    (z > 0 ? el.f : el.c).parentNode.appendChild(z > 0 ? el.f : el.c); // le bout le plus proche par-dessus
    el.ici.style.display = ici == null ? 'none' : ''; el.ici.parentNode.appendChild(el.ici);
    if (ici != null) el.ici.setAttribute('transform', `translate(${((2 * ici - 1) * x).toFixed(1)} ${((2 * ici - 1) * y).toFixed(1)})`);
    const xa = dir.dot(trou.axe), az = Math.abs(autour(dir)) / RAD, vers = autour(dir) > 0;
    const nom = xa > 0.82 ? 'Bout' : xa < -0.82 ? 'Collet' : az < 32 ? 'Face' : az > 148 ? 'Dos' : az > 58 && az < 122 ? (vers ? 'Dessus' : 'Dessous') : `${az < 90 ? 'Face' : 'Dos'}, ${vers ? 'dessus' : 'dessous'}`;
    if (nom !== nomPrec) { nomPrec = nom; nomVue.textContent = nom; bAxe.setAttribute('aria-label', `Vue : ${nom}. Ouvrir les vues rapides`); }
    const tete = trou.scene !== 'trou';
    if (bBout.hidden !== tete) bBout.hidden = tete;
  }

  return {
    pivot, tenir, poser, monter, vueDepart, garderAngle, saisir, explore, vueRapide, deplier, glisser, touche,
    get rayon() { return rayonVu; },
    /** Trou en diagonale (dessin debout) : 0 (couché, ou vu dans son axe) à 1. */
    get diagonale() { return Math.abs(penche) / DIAGONALE; },
    /** Repère : où l'on regarde le long du trou (0 : au collet, 1 : au fond ; null : le carottier hors du trou). */
    ici(f) { ici = f; },
    eau: majEau,
    get vuesOuvertes() { return !vues.hidden; },
    /** Tour de la vue : a (rad), angle des pièces dans le repère de la coupe ; haut (±1), sens de son axe y à l'écran. */
    get tour() { return { a: aCoupe, haut }; },
    get prise() { return !!prise || veut; },
    /** Le nom cliqué dont la caméra s'est approchée (anglais), ou null. */
    get nomPres() { return pres?.nom || null; },
    /** Boîtes du repère et de ses vues rapides, dans le repère des noms (aucun nom dessous). */
    rects() { const l = [rectDans(repere)]; if (!vues.hidden) l.push(rectDans(vues)); return l; },
    /** Réglages posés d'un coup (essais) : { lacet, tangage, zoom, decal: [x, y, z] }. */
    explorer(o = {}) {
      if (trajet) finir();
      for (const c of ['lacet', 'tangage', 'zoom']) if (o[c] !== undefined) voulu[c] = montre[c] = o[c];
      if (o.decal) { voulu.decal.fromArray(o.decal); montre.decal.fromArray(o.decal); }
      essai = true;
    },
    /** Cadrage posé d'un coup à la prochaine image (saut de chapitre des essais). */
    dUnCoup() { rendu = null; prise = null; veut = false; if (trajet) finir(); },
    /** Pose de la caméra (essais) : réglages voulus et montrés, angle de la coupe, place dans le vrai repère du monde. */
    get pose() {
      return {
        voulu: { lacet: voulu.lacet, tangage: voulu.tangage, zoom: voulu.zoom, decal: voulu.decal.toArray() },
        montre: { lacet: montre.lacet, tangage: montre.tangage, zoom: montre.zoom, decal: montre.decal.toArray() },
        coupe: aCoupe, camera: aCam, haut, dist: rayonVu, pos: pos.toArray(), dir: dir.toArray(), prise: !!prise, tournee: explore(), pres: pres?.nom || null, enRoute: !!trajet || !!elan, scene: trou.scene, pret: base.pret, base: base.v.toArray(),
      };
    },
  };
}
