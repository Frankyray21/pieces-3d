// Coupe du trou : le bruit du coup de chaque étape (« clac ! », « toc ! », « casse ! », « ferment ! »). François, 2026-12-21,
// devant la bille qui passe d'un coup : « j'aime ce genre d'animation, applique aux autres étapes ». Quand le son de la
// simulation est allumé, on entend le coup au moment où l'on voit l'éclat : on le retient mieux.
//
// Sons fabriqués (Web Audio, aucun fichier) et joués par l'appareil de sons.js : même réglage (touche M), même volume, même
// déblocage au premier geste. Un son par sorte de contact (SONS) : 60 à 500 ms, attaque adoucie, un peu différent à chaque
// fois ; au ralenti, un peu plus grave et plus long ; encore plus quand on revoit le coup.
//
// Ce qui le déclenche : l'éclat lui-même (aides.coup, coupe-pedago.js). Un éclat ajouté à n'importe quel chapitre a donc son
// bruit, au bon moment, sans rien écrire ici. Lequel ? Celui que demande l'appel (choc(…, { son: 'toc' })), sinon celui de
// COUPS_SONORES (par chapitre, le moment le plus proche), sinon un coup neutre.
// Jamais en pause, jamais en sautant d'une étape à l'autre ; une fois par passage, et une fois de plus pour « On revoit ».
//
// Timbres, durées et volumes : valeurs non validées (sons de synthèse, pas d'enregistrement de référence).
import { COUPS } from './coupe-coups.js';
import { POSE } from './pression-eau.js';

// ------------------------------------------------------------------ fabrique
/** Un son en construction : notes qui s'éteignent et bouffées de bruit filtré, vers une même sortie. Chaque source s'arrête
 *  d'elle-même ; à la dernière, tout est débranché (fini) : rien ne reste en mémoire. h : hauteur, d : durée, a : force. */
function etabli({ ctx, vers, bruit, t }, { h, d, a }, fini) {
  const sortie = ctx.createGain();
  sortie.gain.value = a;
  sortie.connect(vers);
  let n = 0;
  /** Monte à v en m (s), puis s'éteint : tau, temps pour tomber à 37 % ; arrêtée à −60 dB, sans claquement. */
  function lancer(src, bout, de, v, m, tau, depart) {
    const g = ctx.createGain(), t0 = t + de * d, t1 = t0 + m, t2 = t1 + 7 * tau * d;
    v *= 0.88 + 0.24 * Math.random(); // (timbre un peu différent à chaque fois)
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(v, t1);
    g.gain.exponentialRampToValueAtTime(v * 0.0009, t2);
    bout.connect(g).connect(sortie);
    n++;
    src.onended = () => { g.disconnect(); if (--n === 0) { sortie.disconnect(); fini(); } };
    src.start(t0, ...depart);
    src.stop(t2 + 0.004);
  }
  const glisser = (p, f, f2, de, T) => { p.setValueAtTime(f * h, t + de * d); if (f2 !== f) p.exponentialRampToValueAtTime(f2 * h, t + (de + T) * d); };
  return {
    /** Note de f à f2 (Hz, en T s), force v, montée m (s), extinction tau (s), partie de s après le début. */
    note(de, f, v, tau, { f2 = f, T = 3 * tau, m = 0.003, type = 'sine' } = {}) {
      const o = ctx.createOscillator();
      o.type = type;
      glisser(o.frequency, f, f2, de, T);
      lancer(o, o, de, v, m, tau, []);
    },
    /** Bouffée de bruit filtré (type, de f à f2 en T s, finesse q). */
    souffle(de, type, f, q, v, tau, { f2 = f, T = 3 * tau, m = 0.002 } = {}) {
      const s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
      s.buffer = bruit; b.type = type; b.Q.value = q;
      glisser(b.frequency, f, f2, de, T);
      s.connect(b);
      lancer(s, b, de, v, m, tau, [Math.random() * (bruit.duration - 1.5)]);
    },
  };
}

// ------------------------------------------------------------------ les sons
// (toujours un médium entre 300 et 2000 Hz : un portable ou un projecteur ne rend pas les graves)
// Force de tous les coups : aucun ne dépasse la porte de la clôture qui se ferme (sons.js : le plus fort des sons de manœuvre),
// pour ne faire sursauter personne en classe. Mesuré à la sortie, compresseur compris : −24 à −27 dBA (la porte : −24 ; le
// forage : −28, et −45 derrière la grande coupe), crêtes sous −3,5 dBFS.
const FORCE = 0.68;
export const SONS = {
  // acier sur acier : deux becs qui battent à 11 ms, une courte sonnerie, le tube qui répond
  clac(E) {
    for (const [de, k, v] of [[0, 1, 1], [0.011, 1.07, 0.6]]) {
      E.souffle(de, 'bandpass', 2600 * k, 0.9, 0.6 * v, 0.0045);
      E.note(de, 1180 * k, 0.15 * v, 0.022);
      E.note(de, 1870 * k, 0.12 * v, 0.016);
      E.note(de, 2930 * k, 0.07 * v, 0.01);
      E.note(de, 330 * k, 0.17 * v, 0.014, { f2: 235 * k });
    }
    E.note(0.002, 545, 0.055, 0.042);
    E.note(0.002, 862, 0.035, 0.032);
  },
  // masse d'acier qui se pose et s'arrête net : sourd et lourd, presque sans sonnerie
  toc(E) {
    E.note(0, 104, 0.3, 0.052, { f2: 66, m: 0.004 });
    E.note(0, 208, 0.25, 0.034, { f2: 150, m: 0.004 });
    E.note(0, 415, 0.27, 0.025, { f2: 360 });
    E.note(0, 640, 0.15, 0.018, { f2: 590 });
    E.note(0, 905, 0.04, 0.022);
    E.souffle(0, 'lowpass', 900, 0.7, 0.42, 0.01, { m: 0.003 });
    E.souffle(0.012, 'lowpass', 260, 0.7, 0.16, 0.05, { m: 0.012 });
  },
  // la carotte casse : quelques éclats secs, très serrés, un coup sourd, puis des grains qui retombent
  craque(E) {
    for (const [de, f, v] of [[0, 1350, 1], [0.009, 2300, 0.55], [0.021, 1150, 0.8], [0.034, 1900, 0.4]]) {
      E.souffle(de, 'bandpass', f, 0.8, 1.15 * v, 0.0055, { m: 0.0015 });
      E.note(de, 0.42 * f, 0.17 * v, 0.007, { m: 0.0015 });
    }
    E.note(0, 190, 0.17, 0.022, { f2: 112 });
    E.souffle(0.004, 'lowpass', 700, 0.7, 0.2, 0.014);
    for (let i = 0; i < 4; i++) E.souffle(0.075 + 0.045 * i + 0.022 * Math.random(), 'bandpass', 2000 + 1500 * Math.random(), 2, 0.2 * (1 - i / 5), 0.0045);
  },
  // les soupapes de caoutchouc touchent la paroi (coup mou) ; derrière, le filet d'eau s'étrangle : son timbre tombe, puis rien
  caoutchouc(E) {
    E.note(0, 152, 0.24, 0.042, { f2: 88, m: 0.007 });
    E.note(0, 330, 0.18, 0.032, { f2: 210, m: 0.007 });
    E.souffle(0, 'lowpass', 700, 0.8, 0.24, 0.018, { m: 0.006 });
    E.note(0.015, 470, 0.09, 0.045, { f2: 285, m: 0.018, type: 'triangle' }); // il frotte et s'écrase
    E.souffle(0, 'bandpass', 2400, 1.2, 0.6, 0.085, { f2: 330, T: 0.3, m: 0.012 });
  },
  // la bille force sa bague et passe : « pop », la note monte comme un bouchon qui saute ; un peu d'eau la suit
  pop(E) {
    E.note(0, 285, 0.42, 0.024, { f2: 780, T: 0.05 });
    E.note(0, 120, 0.17, 0.028, { f2: 82 });
    E.souffle(0, 'bandpass', 950, 0.9, 0.34, 0.007);
    E.souffle(0.02, 'bandpass', 1600, 0.8, 0.12, 0.045, { f2: 750, m: 0.03 });
  },
  // la bille d'acier sur son siège : petit choc clair
  siege(E) {
    E.note(0, 1720, 0.1, 0.02);
    E.note(0, 2790, 0.06, 0.013);
    E.note(0, 520, 0.15, 0.012, { f2: 430 });
    E.souffle(0, 'bandpass', 2700, 1, 0.16, 0.0035);
  },
  // les verrous butent et retiennent : coup d'acier étouffé, puis l'effort qui dure un peu
  butee(E) {
    E.note(0, 236, 0.24, 0.028, { f2: 190 });
    E.note(0, 492, 0.22, 0.023);
    E.note(0, 1015, 0.13, 0.014);
    E.note(0, 1660, 0.06, 0.009);
    E.souffle(0, 'lowpass', 1800, 0.7, 0.24, 0.006);
    E.note(0.025, 118, 0.12, 0.05, { f2: 108, m: 0.03, type: 'triangle' });
  },
  // la pompe repart : un léger souffle d'eau
  eau(E) {
    E.souffle(0, 'bandpass', 620, 0.6, 0.24, 0.048, { f2: 1500, T: 0.3, m: 0.15 });
    E.souffle(0.03, 'highpass', 2600, 0.5, 0.03, 0.045, { m: 0.13 });
  },
  // la pompe s'arrête : le souffle de l'eau descend et s'éteint (l'inverse de « eau »)
  tarit(E) {
    E.souffle(0, 'bandpass', 1500, 0.6, 0.2, 0.17, { f2: 380, T: 1, m: 0.12 });
    E.souffle(0, 'highpass', 2600, 0.5, 0.025, 0.09, { m: 0.1 });
  },
  // éclat sans son à lui : un coup neutre, léger
  coup(E) {
    E.note(0, 270, 0.2, 0.026, { f2: 210 });
    E.note(0, 655, 0.15, 0.017);
    E.note(0, 1290, 0.045, 0.01);
    E.souffle(0, 'lowpass', 1700, 0.7, 0.22, 0.006);
  },
};

// ------------------------------------------------------------------ quel son pour quel coup
// Éclats, par id de chapitre (coupe.js) : [[moment, son, réglages], …] ; plusieurs coups : le moment le plus proche (dans
// l'unité du chapitre, comme COUPS). Réglages : a (force), h (hauteur), d (durée).
const COUPS_SONORES = {
  ensembles: [[0, 'clac']], // l'overshot accroche la tête
  forage: [[0, 'coup']],
  roulements: [[0, 'coup', { a: 0.8 }]],
  eau: [[0, 'caoutchouc', { a: 0.6, h: 1.12 }]], // l'eau bute sur l'épaulement posé : un coup mou, son bruit s'éteint
  ecart: [[0, 'butee', { a: 0.7, h: 1.2 }]], // le contre-écrou resserré
  verrous: [[0, 'butee']], // la carotte pousse, ils retiennent
  appui: [[0, 'toc', { a: 0.7 }]], // l'épaulement porte
  plein: [[COUPS.ferme, 'caoutchouc']],
  leve: [[COUPS.fond, 'toc', { a: 0.85 }]], // le tube s'appuie dans la couronne, ressort écrasé
  casse: [[COUPS.casse, 'craque']],
  descend: [[0, 'toc', { a: 0.6, h: 1.1 }]],
  accroche: [[COUPS.accroche, 'clac']],
  replie: [[COUPS.libre, 'clac', { a: 0.7, h: 1.12 }]], // rentrés : un clac plus léger
  remonte: [[0, 'toc', { a: 0.7, h: 1.15 }]], // le tube plein quitte la bague d'appui
  surface: [[0.668, 'clac', { a: 0.55, h: 0.88 }], [0.673, 'toc', { a: 0.55, h: 1.2 }]], // il sort des tiges ; le tube vide y entre
  pompe: [[0, 'eau', { a: 1.4 }]], // l'eau pousse le tube vide
  arrive: [[COUPS.toc, 'toc']],
  pression: [[POSE.cede, 'pop']],
  verrouille: [[COUPS.clac, 'clac']],
  reprise: [[COUPS.avance, 'coup']],
};
// Bruits qui n'ont pas d'éclat : la bille qui rebondit sur son siège (tete-bille.js : 3 contacts), la pompe qui s'arrête, qui repart
const rebond = (u) => POSE.tombe + u * (POSE.calme - POSE.tombe);
const SANS_ECLAT = {
  pression: [[rebond(0), 'siege'], [rebond(0.5), 'siege', { a: 0.5, h: 1.05 }], [rebond(0.8), 'siege', { a: 0.25, h: 1.09 }]],
  leve: [[0.0006, 'tarit']], // (au début du chapitre : ARRET_POMPE, eau-front.js)
  pompe: [[0.6825, 'eau']],
  reprise: [[COUPS.eau, 'eau']],
};
// Vitesse montrée (marque du ralenti, coupe-coups.js) : [hauteur, durée]
const LENT = { '': [1, 1], r: [0.91, 1.2], v: [0.8, 1.5] };
// La séquence n'est pas la machine : part laissée aux sons de la foreuse pendant qu'elle joue, coupe agrandie (la machine est
// cachée) ou petite (on la voit à côté) ; séquence arrêtée : plus rien derrière la grande coupe.
const MACHINE_CACHEE = 0.15, MACHINE_VUE = 0.5;
const RIEN = [], NEUTRE = [0, 'coup'];
// Téléphone, tablette : le coup se sent aussi dans la main, son coupé ou non (ms, valeurs non validées) ; les bruits mous, non.
const VIBRE = { clac: 30, toc: 35, craque: 25, pop: 25, butee: 20 };
const auDoigt = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : { matches: false };

/** sons : creerSons() (sons.js), ou rien (essais sans son). */
export function creerSonsCoupe(sons) {
  let vivants = 0;
  const avant = { chap: null, v: null, t: null, e: -1 };
  const alea = (x) => 1 + x * (2 * Math.random() - 1);
  /** Joue un son tout de suite ; rend son instant (s, horloge du son), ou null si on n'entend rien (son coupé). */
  function jouer(nom, { a = 1, h = 1, d = 1 } = {}, marque = '') {
    const S = sons?.atelier;
    if (!S) return null;
    const [hm, dm] = LENT[marque] || LENT[''];
    vivants++;
    (SONS[nom] || SONS.coup)(etabli(S, { a: FORCE * a * alea(0.07), h: h * hm * alea(0.02), d: d * dm * alea(0.05) }, () => { vivants--; }));
    return S.t;
  }
  /** Son d'un éclat vu au moment v du chapitre : sa ligne de COUPS_SONORES, au moment le plus proche. */
  function sonDe(chap, v) {
    let r = NEUTRE;
    for (const x of COUPS_SONORES[chap] || RIEN) if (r === NEUTRE || Math.abs(v - x[0]) < Math.abs(v - r[0])) r = x;
    return r;
  }
  const api = {
    /** Essais : tableau où noter les sons joués ({ nom, chap, v, t (s dans le chapitre), marque, signal (s) }), ou null. */
    journal: null,
    /** Essais : sons pas encore finis. */
    get vivants() { return vivants; },
    jouer,
    /**
     * À chaque image, après les aides. coup : aides.coup { e (avance de l'éclat le plus jeune, −1 : aucun), son, chap, v
     * (moment, dans l'unité du chapitre) }. dt : 0 en pause ; t : s dans le chapitre (null : pas de séquence) ; marque :
     * ralenti ; grande : la coupe couvre la machine ; arret : séquence en pause, finie ou en attente.
     */
    maj(coup, dt, t, marque, grande, arret) {
      const { e, chap, v } = coup;
      if (t != null) sons?.devant?.(!grande ? MACHINE_VUE : arret ? 0 : MACHINE_CACHEE);
      // en marche et sans saut : le même chapitre, juste un peu plus loin que l'image d'avant
      if (dt > 0 && chap === avant.chap && (t == null) === (avant.t == null) && (t != null ? t > avant.t && t - avant.t < 0.15 : Math.abs(v - avant.v) < 0.01)) {
        if (e >= 0 && (avant.e < 0 || e < avant.e)) { // un éclat part
          const x = sonDe(chap, v), ms = VIBRE[coup.son || x[1]];
          if (ms && auDoigt.matches) try { navigator.vibrate?.(ms); } catch { /* refusé par le navigateur */ }
          noter(coup.son || x[1], coup.son ? undefined : x[2], chap, v, t, marque);
        }
        for (const x of SANS_ECLAT[chap] || RIEN) if (avant.v < x[0] && v >= x[0]) noter(x[1], x[2], chap, v, t, marque);
      }
      avant.chap = chap; avant.v = v; avant.t = t; avant.e = e;
    },
  };
  function noter(nom, r, chap, v, t, marque) {
    const signal = jouer(nom, r, marque);
    if (signal != null) api.journal?.push({ nom, chap, v, t, marque: marque || '', signal });
  }
  return api;
}
