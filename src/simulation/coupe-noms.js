// Noms des pièces sur la coupe du trou : une seule façon de les écrire et une seule façon de les poser, pour la coupe
// (pièces qui bougent, pièces du bas), la vue « Tête » et la vue « Pièces » (François, 2026-12-21 : « texte trop petit »).
//
// Écriture : le terme anglais en gras, le français dessous, plus léger (François, 2026-12-21 : « met terme anglais en
// premier et ensuite francais ») ; l'état à part, dans une pastille (« tourne », « ne tourne pas », « descend »). Couleurs : orange = ce qui bouge ou tourne ; bleu = l'eau ; blanc = nom de pièce.
// Pose : un trait vertical fin part du nom et finit par un point sur la pièce. Le nom se met au-dessus ou au-dessous du
// carottier, hors du dessin s'il y a la place. Un nom ne touche ni un autre nom, ni le trait d'un autre, ni un bouton, et
// reste dans le cadre ; s'il manque de place, les moins importants ne sont pas montrés.
// Stable : la disposition trouvée est gardée d'une image à l'autre, les noms suivent leurs pièces ; un nom ne change de
// place que s'il en touche un autre, et il y glisse. Toutes les mesures sont dans le repère du calque (vue ÷ --ech).
import * as THREE from 'three';

const SVG = (d, e = 2.2) => `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICONES = {
  fl: SVG('M1.5 8h10M7.5 3.5L12.5 8l-5 4.5'), // sens du mouvement (tournée)
  rot: SVG('M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3.5H9.5'), // tourne
  choc: SVG('M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.6 3.6l1.8 1.8M10.6 10.6l1.8 1.8M12.4 3.6l-1.8 1.8M5.4 10.6l-1.8 1.8', 2), // coup : ça cède, ça bute, ça se referme
  fixe: SVG('M8 2.2a5.8 5.8 0 1 0 0 11.6a5.8 5.8 0 0 0 0-11.6M4 12L12 4', 2), // ne tourne pas
};
// marges (px du calque ; valeurs non validées, à l'œil) : bord du cadre, entre deux noms (à la pose, puis tolérées avant de
// changer de place), trait le plus court
const MARGE = 6, ENTRE = 7, TOLERE = 1.5, TRAIT_MIN = 14;
const PARTS = [0.5, 0.1, 0.9, 0.3, 0.7], PARTS_BOUTS = [...PARTS, 0, 1]; // place du trait dans la largeur du nom (bouts : noms autour d'un rond, le trait peut tomber tout au bout)
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
/** Ancre d'un nom selon le côté où il se pose : le bord du haut de la pièce ou, pour un nom dessous, son bord du bas s'il est
 *  donné (sinon le trait traverserait toute la pièce). */
const ancre = (pt, cote) => (cote < 0 && pt.bas ? { x: pt.bas.x, y: pt.bas.y, m: pt.m, k: pt.bas.k, pointe: pt.bas.pointe } : pt);
/** Deux bords d'une même pièce à l'écran (q : null si on ne le voit pas) → une ancre à deux côtés. */
export const ancreDouble = (p, q) => (!q ? p : q.y < p.y ? { x: q.x, y: q.y, m: p.m, pointe: q.pointe, bas: p } : { x: p.x, y: p.y, m: p.m, pointe: p.pointe, bas: q });

/** « Inner tube (tube intérieur) » → ['Inner tube', 'tube intérieur'] ; sans parenthèse : [nom, '']. */
export function deuxLangues(nom) {
  const m = /^(.+?)\s*\(([^()]+)\)\s*$/.exec(nom);
  return m ? [m[1], m[2]] : [nom, ''];
}
/** Un nom en dit-il déjà un autre ? « Inner tube and its cap » dit « Inner tube » (le terme anglais entier : « Inner tube cap » est
 *  une autre pièce). */
export const ditAussi = (nom, autre) => deuxLangues(nom)[0].toLowerCase().split(/, | and /).includes(deuxLangues(autre)[0].toLowerCase());
/** Plusieurs pièces sous un seul nom : ['Overshot (au bout du câble)', 'Core (carotte)'] → « Overshot and core (…) ». */
export function lierNoms(noms) {
  const l = noms.map(deuxLangues), en = l.map(([a], i) => (i ? a[0].toLowerCase() + a.slice(1) : a));
  return `${en.join(' and ')} (${l.map(([a, b]) => b || a.toLowerCase()).join(' et ')})`;
}

/** Texte trop long pour une ligne (plus de max lettres) : coupé en deux lignes les plus égales possible, sans finir la
 *  première par un petit mot. */
function deuxLignes(t, max) {
  if (t.length <= max) return t;
  let mieux = t, cout = Infinity;
  for (let i = t.indexOf(' '); i > 0; i = t.indexOf(' ', i + 1)) {
    const c = Math.max(i, t.length - i - 1) + (/(^|\s)(et|de|du|des|la|le|les|ses|son|à|au|sur|un|une|and|the|its)$/.test(t.slice(0, i)) ? 4 : 0) + (/^[:;!?»]/.test(t.slice(i + 1)) ? 99 : 0); // (« : » et « ! » restent avec le mot d'avant)
    if (c < cout) { cout = c; mieux = `${t.slice(0, i)}\n${t.slice(i + 1)}`; }
  }
  return mieux;
}

const _a = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Vector3();
/** Bords du dessin à l'écran (repère du calque l × h) : les deux droites qui bordent le cylindre de rayon r et d'axe x dans
 *  obj, vu par la caméra ; x : place sur l'axe près de laquelle on les cherche. Rend { haut: (px) → y, bas: (px) → y }, ou
 *  null si on regarde dans l'axe. */
export function bordsCylindre(camera, obj, x, r, l, h) {
  _c.setFromMatrixPosition(camera.matrixWorld);
  _a.set(x, 0, 0).applyMatrix4(obj.matrixWorld);
  _d.set(1, 0, 0).transformDirection(obj.matrixWorld);
  const pas = _a.distanceTo(_c) * 0.04;
  _n.copy(_a).sub(_c).cross(_d);
  if (_n.lengthSq() < 1e-9) return null;
  _n.normalize();
  if (_n.dot(_p.setFromMatrixColumn(camera.matrixWorld, 1)) < 0) _n.negate(); // vers le haut de l'écran
  const droite = (s) => {
    _p.copy(_a).addScaledVector(_n, s * r).project(camera);
    const x0 = ((_p.x + 1) / 2) * l, y0 = ((1 - _p.y) / 2) * h;
    _p.copy(_a).addScaledVector(_n, s * r).addScaledVector(_d, pas).project(camera);
    const dx = ((_p.x + 1) / 2) * l - x0, dy = ((1 - _p.y) / 2) * h - y0;
    return Math.abs(dx) < 0.5 || !Number.isFinite(dy) ? null : (px) => y0 + ((px - x0) * dy) / dx;
  };
  const haut = droite(1), bas = droite(-1);
  return haut && bas ? { haut, bas } : null;
}

/** Noms d'un calque. poser(items, o) les écrit et les pose à cette image ; rects : boîtes et traits des noms montrés.
 *  items : [{ nom, cle (nom par défaut), etat (mot), genre ('bouge', 'choc', 'eau' ou ''), icone ('fl', 'rot', 'choc', 'fixe'), ang
 *  (degrés, icône 'fl'), prio (0 : le plus important), cote (1 : plutôt au-dessus, −1 : au-dessous), pts : ancres possibles
 *  [{ x, y, m, bas }] (px du calque ; m : place le long de la pièce, pour garder la même d'une image à l'autre ; bas :
 *  { x, y }, ancre d'un nom posé dessous ; pointe : { x, y }, là où finit le trait si la pièce passe sous l'ancre (bit qui
 *  tourne) : le nom reste fixe, son point suit) }].
 *  o : { l, h (calque), zones (rectangles interdits ; trait: false : un trait peut passer dessus ; trait: 2 : s'il le faut (flèche) ; peut : un nom s'y pose s'il n'a pas mieux), max (noms à la fois), bords (bordsCylindre), ecart (au bord du dessin,
 *  px), dt (s), vite (image arrêtée : tout de suite, sans attendre), sujet (étape montrée : quand elle change, rien n'est gardé),
 *  reste (s avant la fin de l'étape), phrase (la phrase de l'étape : ses pièces d'abord), voir (it, ancre) → vrai si la caméra
 *  voit bien sa pièce à ce point (coupe-visee.js) ; un nom dont aucune ancre n'est vue ne se montre pas ; file : la caméra file
 *  (vue « Pièces », où l'ancre glisse avec elle) : pas de nom neuf, cadence (s entre deux noms neufs), suivis (hors séquence : pendant
 *  un vol de caméra, un nom montré reste tant que sa pièce à lui ne file pas) }. */
// en marche (s, à l'œil), pour que rien ne clignote : un nom demandé un instant seulement ne se montre pas (ATTENDRE) ; montré,
// il reste le temps d'être lu (lire), son mot aussi (TENIR ; le mot du coup : TENIR_COUP) ; parti, il ne revient pas tout de suite
// (REVENIR ; une pièce de la phrase, plus tôt) ; aucun nouveau nom à la fin d'une étape s'il n'a pas le temps d'être lu ; deux noms
// neufs, jamais dans la même seconde (NEUF ; les pièces de la phrase d'abord) ; et un nom attend que la caméra se pose (FILE :
// vitesse de sa pièce à l'écran, en largeurs de vue par seconde ; une pièce de la phrase : trois fois plus ; vif, « Descendre » : cinq fois) ; aucun nom neuf juste avant
// un éclat (AVANT_COUP) : l'œil reste sur le contact
const ATTENDRE = 0.3, TENIR = 0.7, TENIR_COUP = 1.2, AVANT_COUP = 0.9, REVENIR = 1.6, FILE = 0.12, NEUF = 1;
/** Temps (s) pour trouver et lire un nom et son mot : 15 signes par seconde, comme les phrases (scripts/check-rythme.mjs), plus le
 *  coup d'œil ; 3,5 s au plus (critique « écrans » du 2026-12-22 : 34 noms sur 90 partaient avant d'être lus). */
export const tempsNom = (nom, mot = '') => Math.min(3.5, 0.3 + (nom.length + mot.length) / 15);
const lire = (n) => tempsNom(n.txt, n.etat || '');
// et pour que rien ne saute : pendant un vol de caméra (la moitié des noms à plus de VOL largeurs de vue par seconde), aucun nom, sauf
// le mot du coup ; un nom qui vient de changer de place la garde au moins PLACE s (quitte à toucher un voisin de SERRES px) ; une place
// à plus de LOIN (largeur de vue) : il s'y rallume au lieu d'y filer ; changer de côté coûte COTE. TRAVERSE : part du carottier qu'un
// trait peut traverser (à l'œil). RAYONS : ancres vérifiées par seconde, en marche (une par image au moins, quatre
// au plus, 0,2 ms chacune : sur un appareil lent, les noms ne tardent pas) ; REVOIR : s avant de revérifier la même
const CROISE = 4; // coût d'un trait qui croise une flèche (sans lui, la pièce qu'on tire n'avait pas de nom : ses flèches sont dessus)
const VOL = 0.4, PLACE = 0.8, SERRES = 12, LOIN = 0.14, COTE = 12, TRAVERSE = 0.72, RAYONS = 60, REVOIR = 0.6;
// deux noms qui se touchent s'écartent (ecarter) : de ECARTE px au plus, et pas deux fois en GLISSER s
const ECARTE = 40, GLISSER = 0.3;
// au bord de la vue (part de sa largeur), pas de nom neuf : sa pièce y passe
const BORD = 0.04;
// un nom qui n'est plus demandé finit son temps de lecture sur sa pièce (enLecture) ou, si on ne sait plus où elle est, à sa dernière place, sauf si elle y filait (GLISSE, largeurs de vue par seconde)
const GLISSE = 0.03;

// ------------------------------------------------------------------ la pièce de la phrase d'abord
// (« core » dans « core lifter » ou « core barrel » n'est pas le core : suites qui font un autre terme)
const SUITES = { core: 'lifter|barrel|spring|table', 'core lifter': 'case', 'inner tube': 'cap|gap', latch: 'piston|retracting' }, _termes = new Map();
// Le mot court de la phrase pour la pièce au nom long : « sous le raccord », « le ressort se comprime », « le tube peut monter »
const COURTS = [
  [/locking coupling/i, 'raccord'], [/lifting dogs/i, 'cliquets'], [/shut-off valves/i, 'valves|soupapes'], [/spring/i, '(?<=(?:un|le|ce|son) )ressort'], [/landing ring/i, 'bague(?! indicatrice)'],
  [/indicator bushing/i, 'bushing|bague indicatrice'], [/latch retracting case/i, 'douille'], [/landing shoulder/i, 'épaulement'], [/^head|top of head/i, 'head|tête'], [/thrust bearings/i, 'roulements'],
  [/inner tube(?! cap)/i, '(?<!(?:outer|split|triple) )tube(?! (?:extérieur|fendu))'], [/^rods/i, 'tiges|rods'],
  [/impregnated matrix/i, 'matrice|diamants'], [/^kerf/i, 'anneau'],
];
const TERME = (t) => new RegExp(`(?<![\\p{L}-])${t}(?![\\p{L}-])${SUITES[t.replace(/s\?$/, '')] ? `(?! (?:${SUITES[t.replace(/s\?$/, '')]}))` : ''}`, 'iu');
/** « Rods and outer tube (tiges et tube extérieur) » → les mots à chercher dans la phrase : rods, outer tube, tiges, tube extérieur. */
function termes(nom) {
  let l = _termes.get(nom);
  if (!l) {
    const [en, fr] = deuxLangues(nom);
    l = [...en.split(/, | and /), ...fr.split(/, | et /)].map((s) => s.trim().toLowerCase().replace(/^(full|empty|broken|top of|thrust and) /, '').replace(/ (plein|vide|cassée)$/, '')).filter((s) => s.length > 2)
      .map((s) => TERME(s === 'latches' ? 'latch(?:es)?' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/s$/, 's?')));
    for (const [r, t] of COURTS) if (r.test(en)) l.push(new RegExp(`(?<![\\p{L}-])(?:${t})(?![\\p{L}-])`, 'iu'));
    _termes.set(nom, l);
  }
  return l;
}
/** Place du nom dans la phrase (0 : au début), ou −1. */
export function dansPhrase(nom, phrase) {
  let p = 1e9;
  for (const t of termes(nom)) { const i = phrase.search(t); if (i >= 0 && i < p) p = i; }
  return p < 1e9 ? p : -1;
}

/** Le mot de la phrase qui nomme la pièce : [place, longueur], ou null (noms-phrase.js : la marque commune). */
export function motDans(nom, phrase) {
  let m = null;
  for (const t of termes(nom)) { const q = t.exec(phrase); if (q && (!m || q.index < m[0] || (q.index === m[0] && q[0].length > m[1]))) m = [q.index, q[0].length]; }
  return m;
}

export function creerNoms(calque) {
  const noms = new Map(); // clé → nom écrit, sa taille et sa place
  const rects = [];
  let aPoser = []; // noms demandés à cette image
  let image = 0, vite = true, sujetVu;
  let L = 0, H = 0, etroit = false, bords = null, ecart = 9, horloge = 0, repos = 0, revu = 0, vol = -9, nVol = 0;
  const vites = [], rangs = new Map(); // rangs : place de chaque nom dans la phrase
  let version = 0; // change quand les noms montrés, leur couleur ou la phrase changent
  let phraseVue = null, rayons = 0, maxRayons = 1, tCoup = -9, tNeuf = -9; // (tNeuf : dernier nom neuf)
  const deLaPhrase = (n) => (rangs.get(n.txt) ?? -1) >= 0;

  if (typeof document !== 'undefined') document.fonts?.ready.then(() => { for (const n of noms.values()) n.w = 0; }); // police arrivée après coup : tailles à relire

  // ------------------------------------------------------------------ écriture
  function ecrire(it, force = false) {
    const cle = it.cle || it.nom;
    let n = noms.get(cle);
    if (!n) {
      const el = document.createElement('span');
      el.innerHTML = '<b></b><small></small><em><i></i><u></u></em>';
      calque.appendChild(el);
      n = { cle, el, b: el.children[0], fr: el.children[1], em: el.children[2], w: 0, h: 0, vu: false, place: null, x: 0, y: 0, rx: 0, ry: 0, a: null, refus: -9, txt: '', etat: null, icone: null, cls: '', sens: null, tr: '', dx: '', lg: '', image: -9, depuis: 0, tEtat: -9, de: -9, tDem: -9, parti: -9, tPlace: -9, px: 0, py: 0, px0: 0, py0: 0, vit: 0, vues: [] };
      n.ic = n.em.firstChild; n.mot = n.em.lastChild;
      noms.set(cle, n);
    }
    // (le mot du coup, lui, n'attend pas)
    if (n.vu && !vite && !force && it.genre !== 'choc' && n.etat !== (it.etat || '') && horloge - n.tEtat < (n.cls === 'choc' ? TENIR_COUP : Math.max(TENIR, 0.3 + n.etat.length / 15))) it = { ...it, etat: n.etat, genre: n.cls, icone: n.icone };
    n.it = it;
    if (n.txt !== it.nom) {
      n.txt = it.nom;
      const [en, fr] = deuxLangues(it.nom);
      n.b.textContent = deuxLignes(en, 27); n.fr.textContent = deuxLignes(fr, 30); n.fr.hidden = !fr; n.w = 0;
    }
    const etat = it.etat || '';
    if (n.etat !== etat || n.etroit !== etroit) { n.tEtat = horloge; n.etat = etat; n.etroit = etroit; n.mot.textContent = deuxLignes(etat, etroit ? 26 : 16); n.em.hidden = !etat; n.w = 0; }
    const icone = etat ? it.icone || '' : '';
    if (n.icone !== icone) { n.icone = icone; n.ic.innerHTML = ICONES[icone] || ''; n.ic.hidden = !icone; n.sens = null; n.w = 0; }
    const sens = icone === 'fl' ? Math.round(it.ang || 0) : 0;
    if (n.sens === null || Math.abs(sens - n.sens) > 1) { n.sens = sens; n.ic.style.transform = sens ? `rotate(${sens}deg)` : ''; }
    const cls = it.genre || '';
    if (n.cls !== cls) { for (const c of ['bouge', 'choc', 'eau', 'info']) n.el.classList.toggle(c, c === (cls || 'info')); n.cls = cls; if (!cls) n.el.classList.add('info'); version++; }
    if (!n.w) { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; }
    return n;
  }

  // ------------------------------------------------------------------ pose
  const touche = (r, q, m) => r.x0 < q.x1 + m && q.x0 < r.x1 + m && r.y0 < q.y1 + m && q.y0 < r.y1 + m;
  const trait = (a, b, cote) => ({ x0: a.x - 1, x1: a.x + 1, y0: cote > 0 ? b.y1 : a.y - 4, y1: cote > 0 ? a.y + 4 : b.y0 });
  /** La boîte b (et son trait jusqu'à l'ancre a) tient-elle avec les noms posés et les places interdites ? m : marge. */
  function tient(b, a, cote, poses, zones, m, court, choc = false) { // (choc : l'éclat est sur la pièce, le trait du mot le croise forcément ; 2 : le mot du coup lui-même, qui n'attend pas que la flèche d'à côté s'en aille)
    if (b.x0 < MARGE - 1 || b.x1 > L - MARGE + 1 || b.y0 < MARGE - 1 || b.y1 > H - MARGE + 1) return false;
    if (a.x < b.x0 + 5 || a.x > b.x1 - 5 || (cote > 0 ? a.y - b.y1 : b.y0 - a.y) < court) return false;
    const t = trait(a, b, cote);
    for (const z of zones) if (!z.peut && (touche(b, z, z.dur ? Math.max(m, -2) : choc === 2 && z.trait === 2 ? -SERRES : m) || (!choc && z.trait !== false && z.trait !== 2 && touche(t, z, m * 0.5)))) return false;
    for (const q of poses) if (touche(b, q.b, m) || touche(t, q.b, m) || touche(b, q.t, m) || (m > TOLERE && touche(t, q.t, 5))) return false;
    return true;
  }
  /** Part de la boîte posée sur le dessin (0 à 1) ; it.bandes : plusieurs pièces côte à côte, les bords de la sienne d'abord. */
  function couvre(b, n) {
    const l = n.it.bandes || (bords && [bords]);
    if (!l) return 1;
    let s = 0;
    for (const B of l) for (const x of [b.x0, (b.x0 + b.x1) / 2, b.x1]) s += borne((Math.min(b.y1, B.bas(x)) - Math.max(b.y0, B.haut(x))) / (b.y1 - b.y0), 0, 1);
    return Math.min(1, s / 3);
  }
  const bande = (n) => n.it.bandes?.[0] || bords;
  // bord du dessin au droit d'une boîte (au-dessus : son plus haut point ; au-dessous : son plus bas), jamais au-delà de l'ancre
  function bord(x0, x1, a, cote, n) {
    const B = bande(n);
    if (cote > 0) return Math.min(a.y - TRAIT_MIN + ecart, B ? Math.min(B.haut(x0), B.haut(x1)) : 1e9);
    return Math.max(a.y + TRAIT_MIN - ecart, B ? Math.max(B.bas(x0), B.bas(x1)) : -1e9);
  }
  /** Le trait traverserait-il presque tout le carottier (pièce du bord d'en face) ? Un mot du coup, lui, le peut. */
  const traverse = (n, a, cote) => {
    const B = bande(n);
    if (!B || n.it.genre === 'choc') return false;
    const h = B.haut(a.x), b = B.bas(a.x);
    return (cote > 0 ? a.y - h : b - a.y) > TRAVERSE * (b - h);
  };
  /** Boîte d'un nom à sa place gardée : au même écart du bord du dessin, ou à la même hauteur du cadre s'il est dessus. Une marque,
   *  un bouton ou la règle (z.dur) sur sa route : il glisse le long tant que son trait le tient (px, py : de combien). */
  function boite(n, p, a, zones) {
    let x0 = borne(a.x - p.f * n.w, MARGE, Math.max(MARGE, L - n.w - MARGE));
    const y = p.e == null ? p.y : p.cote > 0 ? bord(x0, x0 + n.w, a, 1, n) - p.e - n.h : bord(x0, x0 + n.w, a, -1, n) + p.e;
    let y0 = borne(y, MARGE, Math.max(MARGE, H - n.h - MARGE));
    const xn = x0, yn = y0;
    for (const z of zones) {
      if (!z.dur || !touche({ x0, x1: x0 + n.w, y0, y1: y0 + n.h }, z, 1)) continue;
      let mieux = 1e9, xm = x0, ym = y0;
      for (const [x, y] of [[z.x0 - 2 - n.w, y0], [z.x1 + 2, y0], [x0, p.cote > 0 ? z.y1 + 2 : z.y0 - 2 - n.h]]) { // à gauche, à droite, vers la pièce
        const c = Math.abs(x - x0) + Math.abs(y - y0);
        if (c >= mieux || x < MARGE - 1 || x + n.w > L - MARGE + 1 || y < MARGE - 1 || y + n.h > H - MARGE + 1) continue;
        if (a.x < x + 8 || a.x > x + n.w - 8 || (p.cote > 0 ? a.y - y - n.h : y - a.y) < 6) continue;
        mieux = c; xm = x; ym = y;
      }
      x0 = xm; y0 = ym;
    }
    return { x0, x1: x0 + n.w, y0, y1: y0 + n.h, px: x0 - xn, py: y0 - yn };
  }
  /** Meilleure place d'un nom parmi les noms posés, ou null. Coût : longueur du trait, dessin couvert (le plus près possible
   *  du bord du cadre), côté préféré, et changement par rapport à l'image d'avant. */
  function meilleure(n, poses, zones) {
    let mieux = null;
    const pts = n.it.pts;
    const gene = (x0, x1, y0, y1, cote) => { // ancres des autres noms que cette boîte couperait du bord : ils n'auraient plus de place de ce côté
      let g = 0;
      for (const m of aPoser) if (m !== n) { const q = ancre(m.it.pts[0], cote); if (q.x > x0 - 6 && q.x < x1 + 6 && (cote > 0 ? y0 < q.y : y1 > q.y)) g++; if (m.vu && m.place && x0 < m.x + m.w + 4 && x1 > m.x - 4 && y0 < m.y + m.h + 4 && y1 > m.y - 4) g += 4; } // (ni la place d'un nom montré qui n'est pas encore reposé)
      return g;
    };
    for (let k = 0; k < pts.length && k < 6; k++) for (const cote of [1, -1]) {
      const a = ancre(pts[k], cote);
      if (traverse(n, a, cote)) continue;
      for (const f of n.it.bouts ? PARTS_BOUTS : PARTS) {
        const x0 = borne(a.x - borne(f * n.w, 10, n.w - 10), MARGE, L - n.w - MARGE), x1 = x0 + n.w;
        if (a.x < x0 + 8 || a.x > x1 - 8) continue;
        const y = cote > 0 ? bord(x0, x1, a, 1, n) - ecart - n.h : bord(x0, x1, a, -1, n) + ecart;
        const ys = [y, y - cote * n.h * 0.5, y - cote * n.h, y - cote * n.h * 1.6, y - cote * n.h * 2.2, cote > 0 ? MARGE : H - MARGE - n.h];
        for (const q of poses) if (q.b.x0 < x1 + ENTRE && q.b.x1 > x0 - ENTRE) ys.push(q.b.y0 - ENTRE - n.h - 0.5, q.b.y1 + ENTRE + 0.5);
        for (const q of zones) if (q.x0 < x1 + ENTRE && q.x1 > x0 - ENTRE) ys.push(q.y0 - ENTRE - n.h - 0.5, q.y1 + ENTRE + 0.5);
        for (const y0 of ys) {
          if (y0 < MARGE || y0 + n.h > H - MARGE) continue;
          const b = { x0, x1, y0, y1: y0 + n.h };
          const lg = cote > 0 ? a.y - b.y1 : y0 - a.y;
          if (lg < TRAIT_MIN) continue;
          const cv = couvre(b, n);
          let c = lg * 0.045 + Math.abs(f - 0.5) * 1.5 + (cote === (n.it.cote || 1) ? 0 : 1.5) + k * 0.6
            + cv * (9 + (9 * (cote > 0 ? y0 : H - b.y1)) / H) + 1.1 * gene(x0, x1, b.y0, b.y1, cote);
          if (n.vu) c += Math.min(5, (Math.abs(b.x0 - n.x) + Math.abs(b.y0 - n.y)) * 0.02) + (n.place.cote !== cote ? COTE : 0);
          if (mieux && c >= mieux.c) continue;
          if (!tient(b, a, cote, poses, zones, ENTRE, TRAIT_MIN, n.it.genre === 'choc' ? 2 : !!n.it.vise)) continue;
          if (n.it.genre !== 'choc') { const t = trait(a, b, cote); for (const z of zones) if ((z.trait === 2 && touche(t, z, 0)) || (z.peut && touche(b, z, 0))) c += CROISE; if (mieux && c >= mieux.c) continue; }
          mieux = { n, a, b, c, t: trait(a, b, cote), place: { f: (a.x - x0) / n.w, cote, e: cv > 0.03 ? null : cote > 0 ? bord(x0, x1, a, 1, n) - b.y1 : y0 - bord(x0, x1, a, -1, n), y: y0, m: a.m } };
        }
      }
    }
    return mieux;
  }
  // ordres de pose essayés : tous jusqu'à 4 noms ; au-delà, par importance, de gauche à droite, de droite à gauche et une
  // douzaine d'autres, toujours les mêmes (rien au hasard)
  function ordres(liste) {
    if (liste.length <= 4) return liste.reduce((l, n) => l.flatMap((o) => Array.from({ length: o.length + 1 }, (_, k) => [...o.slice(0, k), n, ...o.slice(k)])), [[]]);
    const parX = [...liste].sort((p, q) => p.it.pts[0].x - q.it.pts[0].x), l = [liste, parX, [...parX].reverse()];
    let g = 7;
    for (let k = 0; k < 11; k++) {
      const o = [...parX];
      for (let i = o.length - 1; i > 0; i--) { g = (g * 1103 + 377) % 65536; const j = g % (i + 1); [o[i], o[j]] = [o[j], o[i]]; }
      l.push(o);
    }
    return l;
  }
  /** Disposition complète : plusieurs ordres de pose, chacun repris une fois, on garde la moins chère ; un nom sans place
   *  coûte d'autant plus qu'il est important. */
  function disposer(liste, zones) {
    let mieux = null;
    for (const ordre of ordres(liste)) {
      let poses = [];
      for (let passe = 0; passe < 2; passe++) for (const n of ordre) {
        const autres = passe ? poses.filter((q) => q.n !== n) : poses;
        const r = meilleure(n, autres, zones);
        poses = r ? [...autres, r] : autres;
      }
      let c = 0;
      for (const q of poses) c += q.c;
      if (poses.length < liste.length) for (const n of liste) if (!poses.some((q) => q.n === n)) c += 90 - 6 * Math.min(10, n.it.prio || 0);
      if (!mieux || c < mieux.c - 0.01) mieux = { c, poses };
    }
    return mieux || { c: 0, poses: [] };
  }
  const coutGarde = (q) => (q.place.cote > 0 ? q.a.y - q.b.y1 : q.b.y0 - q.a.y) * 0.045 + couvre(q.b, q.n) * (9 + (9 * (q.place.cote > 0 ? q.b.y0 : H - q.b.y1)) / H);

  /** Ancres de l'item où la caméra voit bien sa pièce (it.pts : [{ x, y, m, k }] ; k : numéro de l'ancre). Peu de rayons par image en
   *  marche (RAYONS), gardés REVOIR s ; pas encore vérifiée : pas montrée ; une seule bonne ancre suffit tant qu'elle a de la place. */
  function ancresVues(n, it, voir) {
    const ok = [], pref = it.cote || 1;
    let doute = false;
    const bon = (k, p) => { // vue ? (null : pas encore vérifiée)
      let v = n.vues[k];
      const vieux = !v || horloge - v.t > REVOIR * (v.ok ? 1 : v.non < 2 ? 0.25 : v.non < 4 ? 0.6 : 2.5) * (n.vu && !vite && n.k !== k ? 4 : 1); // (nom montré : surtout l'ancre dont il se sert)
      if (vieux && rayons < maxRayons && (v || !ok.length || n.vu || horloge - n.refus < 1)) { // (les autres points de la pièce : pour un nom montré, ou resté sans place)
        rayons++;
        const vu = voir(it, p);
        v = n.vues[k] = { ok: vu, t: horloge, non: vu ? 0 : (v?.non || 0) + 1 };
      }
      return v ? v.ok || (n.vu && !vite && n.k === k && v.non < 2) : null; // (montrée : cachée deux fois de suite avant de partir)
    };
    for (const [i, p] of it.pts.entries()) { // chaque bord de la pièce à part, celui du côté préféré d'abord
      const k = 2 * (p.k ?? i), b = p.bas || null;
      const v1 = pref < 0 && b ? bon(k + 1, b) : bon(k, p), v2 = !b ? false : pref < 0 ? bon(k, p) : bon(k + 1, b), h = pref < 0 && b ? v2 : v1, bs = pref < 0 && b ? v1 : v2;
      if (h == null || bs == null) { doute = true; continue; }
      if (h) ok.push({ ...p, k, bas: bs ? { ...b, k: k + 1 } : null }); else if (bs) ok.push({ ...b, m: p.m, k: k + 1, bas: null });
      if (ok.length && !n.vu && horloge - n.refus > 1) break;
    }
    return ok.length ? ok : doute ? null : ok;
  }
  /** Un nom montré reste où il est, un peu serré (marge négative m), plutôt que de changer de côté ou de prendre la place d'un autre. */
  function serre(n, poses, zones, m) {
    const b = boite(n, n.place, n.a, zones);
    return tient(b, n.a, n.place.cote, poses, zones, m, 2, true) ? { n, a: n.a, b, t: trait(n.a, b, n.place.cote), place: n.place } : null;
  }
  /** Un nom montré touche un autre nom ou un bouton (la vue a tourné ou grossi) : il glisse à côté, juste ce qu'il faut, du même
   *  côté du dessin ; son trait reste sur sa pièce. De deux noms, le moins important. Sans place, il ne bouge pas. */
  function ecarter(poses, zones) {
    const glisser = (c, q) => { // le nom c s'écarte du rectangle q
      const { n, a, b, place } = poses[c];
      if (!n.vu || n.place !== place || n.it.genre === 'choc' || horloge - n.tPlace < GLISSER) return false;
      const autres = poses.filter((x) => x.n !== n), hors = (place.cote > 0 ? b.y1 - q.y0 : q.y1 - b.y0) + ENTRE; // (hors : en s'éloignant du dessin)
      const x0 = b.x0 + b.x1 < q.x0 + q.x1 ? q.x0 - ENTRE - n.w : q.x1 + ENTRE;
      for (const neuve of [{ ...place, f: (a.x - x0) / n.w }, ...(hors < n.h ? [{ ...place, e: place.e == null ? null : place.e + hors, y: place.y - place.cote * hors }] : [])]) {
        if (Math.abs(neuve.f - place.f) * n.w > ECARTE || neuve.f * n.w < 8 || neuve.f * n.w > n.w - 8) continue;
        const b1 = boite(n, neuve, a, zones);
        if (!tient(b1, a, place.cote, autres, zones, 0, 2, true)) continue;
        poses[c] = { n, a, b: b1, t: trait(a, b1, place.cote), place: neuve };
        return true;
      }
      return false;
    };
    for (let i = 0; i < poses.length; i++) {
      const z = zones.find((r) => !r.peut && r.trait !== 2 && touche(poses[i].b, r, -3));
      if (z) glisser(i, z);
      for (let j = i + 1; j < poses.length; j++) if (touche(poses[i].b, poses[j].b, -3)) {
        const [c, o] = (poses[i].n.it.prio || 0) > (poses[j].n.it.prio || 0) ? [i, j] : [j, i];
        if (!glisser(c, poses[o].b)) glisser(o, poses[c].b);
      }
    }
  }
  /** Un nom important sans place : le moins important des autres la lui laisse (et se replace s'il peut), plutôt que de tout reposer. */
  function ceder(n, poses, zones, max) {
    const p0 = n.it.prio || 0, cedent = poses.filter((q) => n.it.genre === 'choc' || ((q.n.it.prio || 0) > p0 && (vite || horloge - q.n.de >= lire(q.n)))).sort((p, q) => (q.n.it.prio || 0) - (p.n.it.prio || 0));
    for (const q of cedent) {
      const autres = poses.filter((x) => x !== q), r = meilleure(n, autres, zones);
      if (!r) continue;
      autres.push(r);
      const r2 = autres.length < max ? meilleure(q.n, autres, zones) : null;
      if (r2) autres.push(r2);
      return autres;
    }
    if (deLaPhrase(n)) for (const q of poses) { // une voisine se décale un peu, du même côté, et les deux noms tiennent
      if (cedent.includes(q) || q.n.it.genre === 'choc') continue;
      const autres = poses.filter((x) => x !== q), r = meilleure(n, autres, zones), r2 = r && meilleure(q.n, [...autres, r], zones);
      if (r2 && r2.place.cote === q.place.cote) return [...autres, r, r2];
    }
    return null;
  }

  function poser(items, { l, h, zones = [], max = 6, bords: b = null, ecart: e = 9, dt = 0.016, vite: v = false, sujet, reste: finDans = 1e9, phrase = '', voir = null, file = false, cadence = NEUF, vise = null, coupDans = 1e9, suivis = false } = {}) {
    horloge += dt; ecart = e; vite = v; image++; rayons = 0;
    maxRayons = vite ? 40 : Math.min(4, Math.max(1, Math.round(dt * RAYONS)));
    const garde = !vite && sujet === sujetVu;
    if (sujet !== sujetVu) { sujetVu = sujet; tNeuf = -9; for (const n of noms.values()) n.parti = -9; }
    if (phrase !== phraseVue) { phraseVue = phrase; rangs.clear(); version++; }
    if (l !== L || h !== H) { // vue ou échelle changée : noms à remesurer ; téléphone : l'état passe sous le nom
      L = l; H = h; etroit = l < 520;
      calque.classList.toggle('etroit', etroit);
      for (const n of noms.values()) n.w = 0;
    }
    bords = b;
    const liste = [], attend = [], deja = new Set(), enVol = !vite && horloge - vol < 0.12;
    let nVus = 0;
    for (const n of noms.values()) if (n.vu) nVus++;
    let coup = false; // un mot du coup à cette image : une place de plus, et aucun nom neuf ne le dérange pendant qu'on le lit (TENIR_COUP)
    if (!items.some((it) => it.genre === 'choc' && it.pts.length)) tCoup = -9; else if (tCoup < 0) tCoup = horloge;
    vites.length = 0;
    for (const it of items) if (it.genre === 'choc') { coup ||= it.pts.length > 0; it.prio = -9; } else if (phrase) {
      if (!rangs.has(it.nom)) rangs.set(it.nom, dansPhrase(it.nom, phrase));
      const r = rangs.get(it.nom);
      if (it.etape) it.prio = -2; else if (r >= 0) it.prio = -1 + 0.001 * Math.min(r, 400) + 0.01 * Math.min(it.prio || 0, 20); // (etape : la pièce de l'étape, toujours la première)
    }
    if (vise) for (const it of items) if (it.genre !== 'choc' && deuxLangues(it.nom)[0] === vise) { it.vise = true; it.prio = -5; } // (nom cliqué, vu de près : sa pièce garde son nom, même si son trait croise une flèche)
    items.sort((p, q) => (p.prio || 0) - (q.prio || 0)); // (les pièces de la phrase d'abord, dans l'ordre où elle les dit)
    let neuf = vite ? -1 : 0; // noms neufs à cette image : un seul en marche
    for (const it of items) {
      if (!it.pts.length || deja.has(it.cle || it.nom)) continue;
      const dite = it.prio < 0; // (pièce de la phrase, ou mot du coup)
      const n = ecrire(it);
      const p0 = it.pts[0];
      const pasEcran = Math.hypot(p0.x - n.px, p0.y - n.py), vitAvant = n.vit;
      if (n.image === image - 1 && dt > 0) vites.push(n.vit = pasEcran / dt);
      const part = suivis && n.vit > FILE * L && n.vit - vitAvant > 0.5 * L * dt; // (la caméra accélère, elle s'en va : ce nom ne se montrerait qu'un instant)
      if (n.image !== image - 1 || file || part || pasEcran > (it.vif ? 5 : dite ? 3 : 1) * FILE * L * dt) n.depuis = horloge; // (demandé sans arrêt, et sans bouger à l'écran, depuis)
      n.image = image; n.px = p0.x; n.py = p0.y;
      if (enVol && it.genre !== 'choc' && !(suivis && n.vu && n.vit < VOL * L)) continue;
      if (!n.vu && !vite && it.genre !== 'choc') {
        if (neuf > 0 || nVol || horloge - tNeuf < cadence || finDans < lire(n) || horloge - tCoup < TENIR_COUP || coupDans < AVANT_COUP || horloge - n.depuis < ATTENDRE || horloge - n.parti < (dite ? 0.5 : REVENIR) || horloge - n.refus < 0.5 || p0.x < BORD * L || p0.x > (1 - BORD) * L) {
          if (dite) attend.push(n);
          if (voir && it.piece && horloge - n.refus < 0.5) ancresVues(n, it, voir); // (restée sans place : ses autres points se vérifient en attendant)
          continue;
        }
        if (coup && !dite && nVus >= max) continue; // (la place de plus est pour le mot du coup : un nom en plus y serait chassé avant d'être lu)
        if (it.enPlus && !dite && (horloge - n.depuis < (nVus >= max - 1 ? 2.5 : 1.2) || horloge - n.parti < 6)) continue; // (nom en plus : il laisse une place à la pièce qui va bouger, et une fois parti il ne revient pas)
      }
      if (voir && it.piece) {
        const ok = ancresVues(n, it, voir);
        if (ok?.length) it.pts = ok; else if (it.genre !== 'choc') continue; // (sa pièce est cachée : pas de nom ; le mot du coup, lui, se montre toujours)
      }
      if (!n.vu && !vite && it.genre !== 'choc') neuf++;
      deja.add(n.cle); liste.push(n); n.tDem = horloge;
      // ancre : la plus près de celle d'avant, le long de la pièce
      let k = 0;
      if (n.vu && n.place) for (let j = 1; j < it.pts.length; j++) if (Math.abs(it.pts[j].m - n.place.m) < Math.abs(it.pts[k].m - n.place.m)) k = j;
      const a = ancre(it.pts[k], n.vu && n.place ? n.place.cote : it.cote || 1);
      n.k = a.k ?? it.pts[k].k ?? k;
      n.saut = !n.vu || !n.a || Math.hypot(a.x - n.a.x, a.y - n.a.y) > 0.22 * L; // (saut de chapitre : pas un mouvement)
      if (n.vu && n.a && Math.hypot(a.x - n.a.x, a.y - n.a.y) > 0.6) repos = horloge;
      n.a = a;
    }
    // vol de caméra : la moitié des noms filent, deux images de suite (une seule : un saut de pièce, pas un vol)
    vites.sort((p, q) => p - q);
    nVol = vites.length > 1 && vites[(vites.length - 1) >> 1] > VOL * L ? nVol + 1 : 0;
    if (nVol > 1) vol = horloge;
    if (garde && !enVol) for (const n of noms.values()) if (n.vu && !deja.has(n.cle) && (n.cls === 'choc' ? horloge - n.tEtat < TENIR_COUP : (horloge - n.de < lire(n) || (deLaPhrase(n) && !coup && horloge - n.tDem < 1.5)) && n.vit < GLISSE * L)) { // (à sa dernière place ; son mot, lui, s'en va : le mouvement est fini)
      if (n.cls === 'bouge' && n.etat && (coup || horloge - n.tEtat > TENIR)) ecrire({ ...n.it, etat: '', genre: '', icone: '' }, true);
      deja.add(n.cle); n.saut = false; liste.push(n);
    }
    aPoser = attend.length ? [...liste, ...attend] : liste; // (une pièce de la phrase qui attend son tour : on ne lui prend pas sa place)
    const poids = (n) => (n.it.prio || 0) - (n.vu ? (horloge - n.de < lire(n) ? 5 : 0.6) : 0); // (un nom qu'on n'a pas eu le temps de lire garde sa place)
    liste.sort((p, q) => poids(p) - poids(q));
    if (coup) max++;
    // 1. garder les places d'avant qui tiennent encore ; 2. replacer les autres ; un nom important sans place : un moins important
    // lui laisse la sienne ; 3. vue neuve : tout poser
    let poses = [];
    const reste = [];
    for (const n of liste) {
      if (n.vu && n.place && !n.saut && poses.length < max) {
        // (montré : son trait peut croiser une flèche ou un éclat qui arrive ; il ne s'en va pas pour ça)
        const bn = boite(n, n.place, n.a, zones), neuf = !vite && horloge - n.tPlace < PLACE;
        if (!traverse(n, n.a, n.place.cote) && tient(bn, n.a, n.place.cote, poses, zones, neuf ? -SERRES : TOLERE, neuf ? 2 : 5, n.it.genre === 'choc' ? 2 : true)) { n.place.m = n.a.m; poses.push({ n, a: n.a, b: bn, t: trait(n.a, bn, n.place.cote), place: n.place }); continue; }
      }
      reste.push(n);
    }
    const tout = (!poses.length && !reste.some((n) => n.vu && n.place && !n.saut)) || reste.filter((n) => n.vu && n.saut).length > poses.length; // (des noms montrés, tous un peu gênés : chacun se serre ou glisse, on ne repose pas tout)
    if (!tout) for (const n of reste) {
      if (!n.vu && !vite && n.it.genre !== 'choc' && horloge - n.refus < 0.5) continue;
      const avant = poses, fort = n.it.genre === 'choc' || (n.it.prio || 0) <= 0 || n === liste[0];
      if (poses.length >= max) { if (!fort) break; const moins = poses.reduce((q, p) => ((p.n.it.prio || 0) > (q.n.it.prio || 0) ? p : q)); if ((moins.n.it.prio || 0) <= (n.it.prio || 0) || (n.it.genre !== 'choc' && horloge - moins.n.de < lire(moins.n))) continue; poses = poses.filter((p) => p !== moins); }
      const r = meilleure(n, poses, zones), ici = n.vu && n.place && !n.saut && (!r || r.place.cote !== n.place.cote) ? serre(n, poses, zones, r ? -SERRES / 2 : -SERRES) : null;
      if (ici || r) { poses.push(ici || r); continue; }
      const autres = fort && (!n.vu || n.it.genre === 'choc' || horloge - n.de < lire(n) || deLaPhrase(n)) ? ceder(n, poses, zones, max) : null; // (déjà lu : il s'en va plutôt que de déranger les autres)
      if (autres) { poses = autres; continue; }
      n.refus = horloge; poses = avant; // (sans place : celui qui lui laissait la sienne la garde ; les deux s'éteignaient)
    }
    // image arrêtée depuis un moment : une disposition nettement meilleure est adoptée, une fois (en marche, un nom ne bouge pas pour si peu)
    const calme = vite && !tout && horloge - repos > 0.5 && horloge - revu > 1.5 && revu < repos + 0.6;
    if (tout || calme) {
      const D = disposer(liste.slice(0, max), zones);
      if (tout) poses = D.poses;
      else {
        revu = horloge;
        const cA = D.poses.reduce((s, q) => s + coutGarde(q), 0), cB = poses.reduce((s, q) => s + coutGarde(q), 0);
        if (D.poses.length > poses.length || (D.poses.length === poses.length && cA < cB - 4)) poses = D.poses;
      }
      for (const n of liste) { // place restante : les noms suivants
        if (poses.length >= max || poses.some((q) => q.n === n)) continue;
        const r = meilleure(n, poses, zones);
        if (r) poses.push(r); else n.refus = horloge;
      }
    }
    if (!tout && (!vite || horloge - repos > 0.3)) ecarter(poses, zones);
    // ----- à l'écran
    rects.length = 0;
    const montres = new Set(), k = Math.exp(-dt * 14);
    for (const q of poses) {
      const { n, a, b: bn, place } = q;
      montres.add(n);
      const dit = deLaPhrase(n);
      if (n.dit !== dit) { n.dit = dit; n.el.classList.toggle('dit', dit); version++; } // (même trait sous le nom et sous son mot dans la phrase)
      if (!n.vu) { version++; n.vu = true; n.de = n.tPlace = n.tEtat = horloge; if (n.it.genre !== 'choc') tNeuf = horloge; n.rx = n.ry = 0; n.el.classList.add('allume'); } else if (n.place !== place) {
        // changement de place : le nom y glisse ; de l'autre côté du dessin, ou saut de vue : il y réapparaît
        n.tPlace = horloge;
        if (n.saut || n.place.cote !== place.cote || Math.hypot(n.x - bn.x0, n.y - bn.y0) > LOIN * L) { n.rx = n.ry = 0; n.el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); } else { n.rx = n.x - bn.x0; n.ry = n.y - bn.y0; }
      } else { // poussé par une marque qui paraît (ou rendu à sa place) : il y glisse
        const px = (bn.px || 0) - n.px0, py = (bn.py || 0) - n.py0;
        if (Math.abs(px) + Math.abs(py) > 4) { n.rx -= px; n.ry -= py; }
      }
      n.px0 = bn.px || 0; n.py0 = bn.py || 0;
      n.place = place; n.a = a;
      n.rx = Math.abs(n.rx) < 0.4 ? 0 : n.rx * k; n.ry = Math.abs(n.ry) < 0.4 ? 0 : n.ry * k;
      n.x = bn.x0 + n.rx; n.y = bn.y0 + n.ry;
      const haut = place.cote > 0, v = a.pointe || a;
      if (n.haut !== haut) { n.haut = haut; n.el.classList.toggle('bas', !haut); }
      const tr = `translate(${n.x.toFixed(1)}px, ${n.y.toFixed(1)}px)`, dx = `${borne(v.x - n.x, 3, n.w - 3).toFixed(1)}px`, lg = `${Math.max(0, haut ? v.y - n.y - n.h : n.y - v.y).toFixed(1)}px`;
      if (tr !== n.tr) n.el.style.transform = n.tr = tr;
      if (dx !== n.dx) n.el.style.setProperty('--dx', n.dx = dx);
      if (lg !== n.lg) n.el.style.setProperty('--l', n.lg = lg);
      rects.push(bn, q.t);
    }
    for (const n of noms.values()) if (n.vu && !montres.has(n)) { version++; n.vu = false; n.parti = horloge; n.el.classList.remove('allume'); }
    return poses;
  }
  return {
    poser,
    rects,
    get version() { return version; },
    /** Noms montrés que la phrase dit : [{ nom, genre }]. */
    get dits() { return [...noms.values()].filter((n) => n.vu && n.dit).map((n) => ({ nom: n.txt, genre: n.cls || 'info' })); },
    /** Noms demandés mais pas montrés, et pourquoi (essais). */
    get manques() { return [...noms.values()].filter((n) => !n.vu && n.image === image).map((n) => `${n.txt} (${n.vues.length && n.vues.every((v) => !v?.ok) ? 'caché' : horloge - n.refus < 1 ? 'pas de place' : 'en trop, ou attend'}, prio ${(n.it.prio || 0).toFixed(2)})`); },
    /** Ce nom (sa clé) est-il montré ? Son texte, ou ''. */
    montre: (cle) => { const n = noms.get(cle); return n?.vu ? n.txt : ''; },
    /** Noms montrés que cette liste ne demande plus, mais qu'on n'a pas eu le temps de lire (la caméra les redemande sur leur pièce). */
    enLecture: (items) => (vite ? [] : [...noms.values()].filter((n) => n.vu && n.cls !== 'choc' && horloge - n.de < lire(n) && !items.some((it) => (it.cle || it.nom) === n.cle)).map((n) => n.it)),
    /** Un nom montré porte-t-il ce mot ? */
    dit(re) { for (const n of noms.values()) if (n.vu && re.test(n.etat)) return true; return false; },
    /** Noms montrés, avec leur ancre et la pièce attendue (contrôle : coupe-visee.js). */
    get ancres() { return [...noms.values()].filter((n) => n.vu).map((n) => ({ cle: n.cle, nom: n.txt, mot: n.etat, genre: n.cls, x: (n.a.pointe || n.a).x, y: (n.a.pointe || n.a).y, k: n.k, piece: n.it.piece || null, garde: n.image !== image })); },
    /** Noms montrés (essais) : [{ cle, nom, bouge, place, trait }]. */
    get montres() { return [...noms.values()].filter((n) => n.vu).map((n) => ({ id: n.cle, nom: n.txt, bouge: n.cls === 'bouge', place: n.tr, trait: n.lg })); },
    vider() { for (const n of noms.values()) n.el.remove(); noms.clear(); rects.length = 0; version++; },
  };
}
