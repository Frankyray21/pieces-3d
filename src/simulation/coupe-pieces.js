// Coupe du trou (coupe.js), vues choisies par le formateur hors de la séquence (« Pièces », « Bit », direct) : à quoi sert
// chaque pièce, arrêts de près du bouton « Pièces », phrases de ces vues. (Critique « modes » : la vue « Pièces »
// commençait et finissait sur un trait de 15 px, et presque aucune pièce ne disait à quoi elle sert.)
//
//  - ROLES : le rôle de chaque pièce, 4 mots au plus, dans la pastille de son nom (coupe-noms.js : etat). Sources :
//    faits.md, § 1, 3 et 4 (Boart Longyear, Epiroc, vidéo Fordia).
//  - arretsPieces(…) : la caméra s'arrête de près sur l'overshot, la tête, puis la bit, et finit sur la bit.
//  - IDEES_VUES : une phrase par vue ou par arrêt (coupe-pedago.js : IDEES).

/** À quoi sert la pièce (id des tables PIECES et NOMS_BAS de coupe.js). */
export const ROLES = {
  overshot: 'va chercher le tube',
  tete: 'verrouille le tube',
  raccords: 'bloquent les latches',
  exterieur: 'fait tourner la bit',
  interieur: 'reçoit le core',
  carotte: 'échantillon de roc',
  arrache: 'retient le core',
  boitier: 'porte le core\u00a0lifter',
  arretoir: 'arrête le core\u00a0lifter',
  epaulement: 'appui quand on\u00a0lève',
  alesoir: 'garde le diamètre',
  couronne: 'coupe le roc',
  matrice: 'tient les diamants',
  passages: 'laissent passer l\'eau',
};

/** Noms gardés d'abord à chaque arrêt, quand il n'y a pas la place de tous (1 : overshot, 2 : tête, 3 : bit). */
export const PRIO_ARRETS = [null, ['overshot', 'tete', 'exterieur'], ['tete', 'raccords', 'overshot', 'interieur', 'exterieur', 'carotte'], ['couronne', 'arrache', 'alesoir', 'boitier', 'carotte', 'interieur', 'exterieur']];

const doux = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * k * (k * (k * 6 - 15) + 10));
// fin de chaque arrêt et durée du trajet vers le suivant (s ; valeurs non validées, à l'œil : 4 s se lisent)
const VERS = [[1.2, 1.8], [7, 1.8], [12.8, 2.6]];
/** Arrivée au dernier arrêt, la bit (s). */
export const T_BIT = VERS[2][0] + VERS[2][1];

const Q = { x: 0, large: 0, passe: 0, arret: 0 };
/** Bouton « Pièces » (t : s depuis que l'overshot a remis le tube) : un instant dans le cadre de la sortie, puis trois arrêts de près :
 *  overshot, tête, bit (où l'on reste). v : [x, demi-largeur vue] du départ, puis de chaque arrêt ; pres : la demi-largeur qui
 *  sert d'échelle de près (large : 0) ; tout : celle de tout l'ensemble (large : 1). Entre la tête et
 *  la bit (3 m de carotte), la caméra recule puis revient : on garde le fil. Rend (toujours le même objet) { x, large, passe
 *  (0 : pas encore, 1 : on y est), arret (0 à 3) }. */
export function arretsPieces(t, pres, tout, ...v) {
  const echelle = Math.log(tout / pres), large = (d) => Math.log(d / pres) / echelle;
  let i = 0;
  while (i < VERS.length && t >= VERS[i][0] + VERS[i][1]) i++;
  const x0 = v[2 * i], l0 = large(v[2 * i + 1]);
  Q.x = x0; Q.large = l0; Q.passe = i ? 1 : 0; Q.arret = i;
  if (i === VERS.length || t <= VERS[i][0]) return Q;
  const k = (t - VERS[i][0]) / VERS[i][1], w = doux(k), x1 = v[2 * i + 2], l1 = large(v[2 * i + 3]);
  // recul au milieu du trajet : assez pour voir d'où l'on vient et où l'on va
  const loin = i ? Math.max(0, large(Math.abs(x1 - x0) * 0.55) - Math.max(l0, l1)) : 0;
  Q.x = x0 + (x1 - x0) * w; Q.large = l0 + (l1 - l0) * w + loin * 4 * w * (1 - w); Q.passe = 1;
  if (k > 0.6) Q.arret = i + 1;
  return Q;
}

// ---------------------------------------------------------------- « Pièces » : aller à un arrêt et y rester
/** Les trois arrêts et tout l'ensemble, choisis au doigt (même groupe que « Entière · Ouverte · De face ») : [numéro, bouton, titre]. */
export const ARRETS = [
  [1, 'Overshot', 'Rester sur l\'overshot, au bout du wireline (câble)'],
  [2, 'Head', 'Rester sur le head assembly (tête) du tube intérieur'],
  [3, 'Bit', 'Rester sur la bit (couronne) ouverte en deux'],
  [0, 'Tout', 'Rester sur tout le core barrel (carottier)'],
];
export const boutonsArrets = () => ARRETS.map(([n, nom, titre]) => `<button type="button" class="sm-btn sm-coupe-btn" data-arret="${n}" aria-pressed="false" title="${titre} ; encore une fois : la visite repart">${nom}</button>`).join('');
// moment de la visite (arretsPieces : t) où chaque arrêt est posé (0 : tout l'ensemble) ; trajet vers l'arrêt choisi (s, à l'œil)
const POSES = [0, 3.5, 9.3, T_BIT + 0.6], ALLER = 1.8;
// visite qui avance toute seule : fin du dernier arrêt (la bit ouverte, puis de face, a été lue ; t, s), et temps sur tout l'ensemble (s) ; à l'œil
const FIN = T_BIT + 12, TOUT = 8;
/** Visite des pièces. Sans choix, elle passe d'un arrêt à l'autre ; aller(n) : la caméra va à l'arrêt n (0 : tout) et y reste. */
export function creerVisite() {
  const de = { x: 0, large: 1, fin: 0 }, vu = { x: 0, large: 1, fin: 0 };
  let n = null, k = 1, reste = 0; // reste : s sur tout l'ensemble avant de recommencer (0 : l'arrêt a été choisi, ou la visite est en route)
  return {
    get choisi() { return n; },
    /** Un arrêt choisi : on y reste. */
    get tenu() { return n != null && !(reste > 0); },
    /** Visite qui avance toute seule (t : comme arretsPieces) : après le dernier arrêt, tout l'ensemble ('tout'), puis elle recommence ('debut') ; sinon null. */
    tourner(t, dt) {
      if (this.tenu) return null;
      if (reste > 0) { if ((reste -= dt) > 0) return null; this.lacher(); return 'debut'; }
      if (t < FIN) return null;
      this.aller(0); reste = TOUT;
      return 'tout';
    },
    /** La caméra est en route vers l'arrêt choisi (elle y va aussi en Pause). */
    get enRoute() { return k < 1; },
    aller(i) { n = i; k = 0; reste = 0; Object.assign(de, vu); return POSES[i]; },
    lacher() { n = null; k = 1; reste = 0; },
    /** Cadrage q (arretsPieces) mêlé au trajet ; pres, tout : demi-largeurs vues (de près, tout l'ensemble) ; fin : bout d'où l'on
     *  regarde l'ensemble (0 : l'overshot, 1 : la bit). Rend fin, mêlé aussi. */
    maj(q, fin, dt, pres, tout) {
      if (k < 1) {
        k = Math.min(1, k + dt / ALLER);
        const w = doux(k), dit = Math.log(tout / pres), loin = Math.max(0, Math.log(Math.max(1e-6, Math.abs(q.x - de.x)) * 0.55 / pres) / dit - Math.max(q.large, de.large));
        q.x = de.x + (q.x - de.x) * w; q.large = de.large + (q.large - de.large) * w + Math.min(1, loin) * 4 * w * (1 - w); fin = de.fin + (fin - de.fin) * w;
      }
      vu.x = q.x; vu.large = q.large; vu.fin = fin;
      return fin;
    },
  };
}

/** Bords d'un rond à l'écran (bit vue de face), pour poser les noms autour (coupe-noms.js : bords) ; c, b : son centre et un
 *  point de son bord dans le calque des noms (null : hors de la vue). Seuls les deux bouts d'un nom sont lus : au milieu du
 *  rond, son bord compte partout comme son sommet, sinon un nom le mordrait entre ses deux bouts. */
export function bordsRond(c, b) {
  if (!c || !b) return null;
  const r = Math.hypot(b.x - c.x, b.y - c.y), h = (x) => (Math.abs(x - c.x) < 0.6 * r ? r : Math.sqrt(Math.max(0, r * r - (x - c.x) * (x - c.x))));
  return { haut: (x) => (Math.abs(x - c.x) < r ? c.y - h(x) : 1e9), bas: (x) => (Math.abs(x - c.x) < r ? c.y + h(x) : -1e9) };
}

/** Le même rond en huit rectangles : aucun nom ne s'y pose (leurs traits, eux, y passent : trait). */
export function zonesRond(c, b) {
  const r = c && b ? 1.02 * Math.hypot(b.x - c.x, b.y - c.y) : 0;
  return r ? Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 16) * Math.PI, w = r * Math.cos(a), h = r * Math.sin(a); return { x0: c.x - w, x1: c.x + w, y0: c.y - h, y1: c.y + h, trait: false }; }) : [];
}

/** Une phrase par vue (idée, pourquoi), comme IDEES (coupe-pedago.js). */
export const IDEES_VUES = {
  'pieces-1': ['L\'overshot va chercher le tube plein', 'Au bout du wireline (câble) : les rods (tiges) restent dans le trou.'],
  'pieces-2': ['Le head assembly (tête) tient le tube en place', 'Ses latches (verrous) se bloquent sous le locking coupling (raccord).'],
  'pieces-3': ['La bit (couronne) coupe, le core lifter retient', 'Le core (carotte) entre par le centre ; il ne peut plus ressortir.'],
  'bit-arret': ['La bit (couronne) : des diamants dans du métal', 'Les waterways (passages d\'eau) laissent sortir l\'eau et la poudre de roc.'],
  'tete-arret': ['Le head assembly (tête) reste verrouillé au fond', 'Posé sur la landing ring (bague d\'appui), latches (verrous) sortis.'],
  'tete-eau': ['L\'eau traverse la tête', 'Elle ressort plus bas, puis descend entre les deux tubes.'],
  'direct-arret': ['Au fond du trou, rotation arrêtée', 'Le core (carotte) reste dans l\'inner tube (tube intérieur).'],
  'direct-pret': ['Au fond du trou, rotation arrêtée', 'L\'inner tube (tube intérieur) est vide, prêt à recevoir le core (carotte).'],
  'direct-eau': ['L\'eau circule d\'abord', 'Elle descend entre les deux tubes et refroidit la bit (couronne).'],
  'direct-parti': ['Vide : l\'inner tube est remonté avec le core', 'L\'outer tube et la landing ring (bague d\'appui) restent : l\'autre tube s\'y posera.'],
  'direct-descente': [
    ['Du collar (collet) au fond, le long des rods (tiges)', 'Chaque tige fait 3 m ; toutes sont vissées l\'une à l\'autre.'],
    [1, 'Le head assembly (tête) tient le tube en place', 'Posé sur la landing ring (bague d\'appui), latches (verrous) sortis.'],
    [2, 'Au fond : le core barrel (carottier)', 'L\'inner tube (tube intérieur) reçoit le core (carotte).'],
  ],
  'direct-remontee': [
    ['Du fond au collar (collet)', 'D\'abord l\'inner tube (tube intérieur), puis les rods (tiges).'],
    [1, 'Le head assembly (tête) tient le tube en place', 'Posé sur la landing ring (bague d\'appui), latches (verrous) sortis.'],
    [2, 'Le long des rods (tiges), jusqu\'au collar (collet)', 'En haut : la place de travail.'],
  ],
};
