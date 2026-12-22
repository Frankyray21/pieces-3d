// Pilote : relie la console ERIS (modèle d'état de prise-en-main/eris.js, manuel p. 121 à 147) à la machine
// articulée (src/sim : corps, circuit hydraulique) et au train de tiges (train.js). Chaque fonction d'un axe de
// manette ouvre le tiroir de sa section, en proportion de la course de la manette ; la vitesse et la pression
// viennent du circuit. Les verrouillages de la machine, le contact au sol et au toit, les parois de la galerie
// arrêtent les mouvements. Rien ne se téléporte : la simulation est continue, chaque objet garde son état.
//
// Événements (pour les scénarios et les sons) : pilote.on(fn) reçoit { type, ... } :
//   deplace (ds), collision (quoi : paroi, toit, personne, obstacle), verrou (msg, cle), contact (quoi), toit, klaxon,
//   estop, eteinte (console éteinte : compresseur, pompe encore en marche), mat-train, et ceux du train de tiges (train.js) : trou, collet, fin-course, profondeur, engage, serre,
//   casse, separe, quart-tour, plaque, tige-axe, tige-prise, tige-rangee, cannelure, cannelure-avant, chute,
//   plaque-chargee, air-tot, guide-ouvert, joint-lache, eau-air.
import * as THREE from 'three';
import { INTERLOCKS, driveStep, steerStep, groundClearance, matCouche, appuiSupport, decalageAppui, WHEEL_R, REEL_DRUM, RATIO, SPEEDS } from '../sim/du311-std.js';
import { FEED } from '../models/du311-std/feed.js';
import { feedToMachine as fm } from '../models/du311-std/machine.js';
import { GALERIE } from './scene.js';

const DEG = Math.PI / 180;

// Articulations de mise en place commandées par la console : corps du rig (une commande peut en mener deux).
// Élindes et stabilisateurs avant : un corps par côté (élindes indépendantes, p. 176 ; soupapes séparées de la rangée
// de configuration, p. 104) ; stabilisateurs arrière liés (une soupape pour les deux, p. 107, repère 2).
const ART = {
  front: ['front'], tilt: ['tilt'], shift: ['shift'], roll: ['roll'], ext: ['ext'],
  stingUpL: ['stingUpL'], stingUpR: ['stingUpR'], stingDnL: ['stingDnL'], stingDnR: ['stingDnR'],
  outL: ['outL'], outR: ['outR'], jacks: ['jackL', 'jackR'],
};
const NOM = {
  front: { fr: 'Direction', en: 'Steering' }, tilt: { fr: 'Déchargement (Dump)', en: 'Dump' }, shift: { fr: 'Glissement du mât', en: 'Mast slide' },
  roll: { fr: 'Balancement (Swing)', en: 'Swing' }, ext: { fr: 'Extension de l’avance', en: 'Feed extension' },
  stingUpL: { fr: 'Élinde supérieure gauche', en: 'Left upper stinger' }, stingUpR: { fr: 'Élinde supérieure droite', en: 'Right upper stinger' },
  stingDnL: { fr: 'Élinde inférieure gauche', en: 'Left lower stinger' }, stingDnR: { fr: 'Élinde inférieure droite', en: 'Right lower stinger' },
  outL: { fr: 'Stabilisateur avant gauche', en: 'Left front outrigger' }, outR: { fr: 'Stabilisateur avant droit', en: 'Right front outrigger' },
  jacks: { fr: 'Stabilisateurs arrière', en: 'Rear outriggers' },
};

// Fonction d'un axe de manette ERIS → mouvement de mise en place. dir : +1 vers le maximum du corps, -1 vers le
// minimum. Sens choisis d'après le manuel : les commandes sont alignées sur l'opérateur, debout devant l'unité et
// face à elle (p. 138) ; stabilisateur « down » = appui au sol (levée 0) ; « Feed Extend » amène le pied du mât au
// contact du sol (p. 171) ; « Dump Up » redresse le mât.
const AXE = {
  'steering-left': ['front', -1], 'steering-right': ['front', 1],
  'dump-down': ['tilt', 1], 'dump-up': ['tilt', -1],
  'swing-clockwise': ['roll', -1], 'swing-counterclockwise': ['roll', 1],
  'feed-extend': ['ext', -1], 'feed-retract': ['ext', 1],
  'mast-slide-left': ['shift', 1], 'mast-slide-right': ['shift', -1],
  'upper-stinger-out': ['stingUp', 1], 'upper-stinger-in': ['stingUp', -1],
  'lower-stinger-out': ['stingDn', 1], 'lower-stinger-in': ['stingDn', -1],
  'front-outrigger-down': ['outF', -1], 'front-outrigger-up': ['outF', 1],
  'rear-outrigger-down': ['jacks', -1], 'rear-outrigger-up': ['jacks', 1],
};
// Côté mené par chaque manette pour les élindes et les stabilisateurs avant. Les mêmes libellés (Upper / Lower Stinger,
// Front Outrigger) figurent sur les deux manettes (figure U140) et le manuel ne dit pas quelle manette mène quel côté ;
// les deux côtés sont séparés (soupapes de la rangée de configuration, p. 104, repères 1-2 et 7 à 10 ; interrupteurs
// des stabilisateurs avant gauche et droit, p. 118, repères 5-6). Interprétation retenue (hypothèse) : chaque manette
// mène le côté qui est du sien pour l'opérateur, puisque « toutes les commandes sont alignées autour de l'opérateur qui
// se trouve devant l'unité et fait face à celle-ci » (p. 138), comme Mast Slide Left qui mène le mât vers sa gauche
// (+Z, AXE). Face à l'unité, sa gauche est la droite de la machine : la manette gauche mène l'élinde et le stabilisateur
// avant droits de la machine (R, +Z), la droite ceux de gauche (L, −Z, côté carrousel). Gauche et droite des noms
// (NOM, soupapes de la p. 104) sont ceux de la machine. Stabilisateurs arrière liés (une soupape, p. 107, repère 2) :
// Rear Outrigger, manette droite seule (U140).
const PAR_COTE = {
  stingUp: { L: 'stingUpR', R: 'stingUpL' },
  stingDn: { L: 'stingDnR', R: 'stingDnL' },
  outF: { L: 'outR', R: 'outL' },
};
// Fonctions du train de tiges (train.js, mode DRILL) : commande et sens.
const TRAIN = {
  'feed-forward': ['avance', 1], 'feed-reverse': ['avance', -1],
  'rotation-forward': ['rotation', 1], 'rotation-reverse': ['rotation', -1],
  makeup: ['vissage', 1], breakout: ['vissage', -1],
  'slip-in': ['plaque', 1], 'slip-out': ['plaque', -1],
  'centralizer-in': ['guide', 1], 'centralizer-out': ['guide', -1],
  'arm-in': ['bras', 1], 'arm-out': ['bras', -1],
  'clamp-close': ['pinces', 1], 'clamp-open': ['pinces', -1],
  'carousel-rotate-in': ['carrousel', 1], 'carousel-rotate-out': ['carrousel', -1],
};
// mouvements du mât et du porteur interdits avec le train dans le trou (p. 173 et 175)
const MAT = ['tilt', 'roll', 'shift', 'ext', 'outL', 'outR', 'jacks', 'front'];
// Garde au toit (m) en deçà de laquelle un mouvement qui en rapproche le mât est refusé, avec la faute « toit » :
// 2 cm, valeur estimée (le manuel n'en donne pas). Les points de contrôle sont les coins des boîtes des pièces ; entre
// deux coins, le relief du toit maillé peut descendre plus bas (jusqu'à 1,5 cm mesuré à la revue, mât incliné de 25°
// et balancé de 45°) : la marge le couvre. Une élinde supérieure calée au toit y appuie sans faute (gardeCalee).
const GARDE_TOIT = 0.02;
// La tête et le porteur, menés pas à pas sans appui qui les bloque, ne recomptent la faute qu'après s'être écartés du
// toit de 1 cm de plus (estimé) : une avance hachée près du toit ne fait pas une faute par pas.
const REARME_TOIT = 0.01;
// Appui d'une élinde : son patin s'arrête au contact du sol ou du toit (course linéaire du vérin : la position du
// contact est interpolée dans le pas). Il reste en appui tant qu'il est à moins de 3 mm (estimé, le manuel n'en donne
// pas) du sol ou du toit ; un mouvement du mât ou du porteur qui l'en écarte le libère (revaliderAppuis), et l'élinde
// se sort de nouveau jusqu'au contact.
const JEU_APPUI = 0.003;
const ELINDES = ['stingUpL', 'stingUpR', 'stingDnL', 'stingDnR'];
// Mât couché : décalage d'appui (decalageAppui, rad) sous lequel il est tenu pour posé sur son support, soit moins de
// 3 cm de jeu au berceau (Swing à 0,7° près, Mast Slide centré). Tolérance du simulateur : le manuel n'en donne pas.
const DECALE_POSE = 0.5 * DEG;

export function creerPilote({ rig, plant, train, eris, model }) {
  const hyd = plant.hyd;
  const s = eris.s;
  const v = (b) => rig.get(b);
  const ecouteurs = [];
  const emit = (e) => { for (const f of ecouteurs) f(e); };
  const etat = {
    pose: { x: 0, z: 0, heading: 0 },
    contact: new Map(),
    msg: null,
    debit: 0,           // débit total demandé (sons)
    mouvement: 0,       // vitesse de translation (m/s)
    arretTram: Infinity, // temps d'arrêt du porteur (s) depuis son dernier mouvement (départ : ARRET_DEPART s ou plus)
    collision: false,
  };
  let enLangue = () => false;
  const t2 = (fr, en) => (enLangue() ? en : fr);
  // message affiché : un même texte n'est redit qu'après 3 s
  let dernierTexte = '', dernierT = -1e9;
  const dire = (texte, ton = 'warn') => {
    const now = performance.now();
    if (texte === dernierTexte && now - dernierT < 3000) { dernierT = now; return; }
    dernierTexte = texte; dernierT = now;
    etat.msg = { texte, ton, t: now };
  };

  // ------------------------------------------------------------------ géométrie utile

  const _m = new THREE.Matrix4();
  /** Point où l'axe de forage coupe le plan du sol (monde), et direction du forage. */
  function axeForage() {
    model.root.updateWorldMatrix(true, false);
    rig.computeJ();
    const J = new THREE.Matrix4().multiplyMatrices(model.root.matrixWorld, rig.bodyMatrix('ext', _m));
    const a = new THREE.Vector3(...fm([0, 0, FEED.AX])).applyMatrix4(J);
    const b = new THREE.Vector3(...fm([0, 1, FEED.AX])).applyMatrix4(J);
    const dir = a.clone().sub(b).normalize();
    const dy = b.y - a.y;
    const t = Math.abs(dy) < 1e-6 ? 0 : -a.y / dy;
    return { point: a.clone().lerp(b, t), dir, pied: a };
  }

  // Pièces du mât (hauteur de la machine).
  const mat = [];
  rig.objects.forEach((o) => {
    const n = rig.bodyNames(o.body), obj = o.obj || o.object || o;
    if (n.includes('ext') || n.includes('roll')) mat.push(obj);
  });
  const _b = new THREE.Box3();
  /** Point le plus haut d'un groupe de pièces, pose courante du rig (matrices recalculées : la chaîne de chaque pièce
   *  jusqu'à la racine, pas toute la machine). Gardé tant que la pose ne change pas (valeurs du rig, place de la
   *  machine) : la pose essayée à un pas est celle de départ du pas suivant. */
  let clePose = '';
  const memoHaut = new Map();
  function hauteur(objets) {
    const r = model.root;
    let cle = `${r.position.x},${r.position.y},${r.position.z},${r.rotation.y}`;
    for (const b of rig.bodies.values()) cle += `,${b.value}`;
    if (cle !== clePose) { clePose = cle; memoHaut.clear(); }
    if (memoHaut.has(objets)) return memoHaut.get(objets);
    rig.apply();
    const parents = new Set();
    for (const o of objets) if (o?.isObject3D && o.parent) parents.add(o.parent);
    for (const p of parents) p.updateWorldMatrix(true, false);
    let y = -Infinity;
    for (const o of objets) { if (!o?.isObject3D) continue; _b.setFromObject(o); y = Math.max(y, _b.max.y); }
    memoHaut.set(objets, y);
    return y;
  }
  const hautMachine = () => hauteur(mat);

  // Garde au toit pendant les mouvements du mât, de la tête de rotation et du porteur (« suffisamment bas pour dégager
  // les obstacles aériens », p. 155). Points de contrôle : les huit coins de la boîte englobante de chaque pièce portée
  // par l'actionneur rotatif (MCP, mât, carrousel, tête de rotation, élindes…), posés dans le repère du rig au repos,
  // où le mât est dressé : les boîtes collent aux faces des pièces. Les flexibles (boucle de boyaux de la tête) donnent
  // leurs points de passage, haussés de leur rayon. Les vérins restent dans l'enveloppe du mât. Le toit est la surface
  // maillée de la galerie (setToit) ; sans décor, le plan calé de GALERIE.toit. Les coins d'une pièce forment un amas
  // (centre, rayon) : un amas sous 3 m, ou trop bas sous le toit le plus bas de son emprise (hauteurToit.minZone,
  // galerie.js) pour battre la garde déjà trouvée, est sauté sans changer le résultat.
  const porteParRoll = (spec) => rig.bodyNames(spec).every((n) => rig.chain(n).some((b) => b.name === 'roll'));
  const groupesToit = (() => {
    const parCorps = new Map();
    const c = new THREE.Vector3();
    // un amas de points d'un même corps (elinde : élinde supérieure qui le porte, s'il en est une)
    const amas = (spec, pts, marge) => {
      const k = JSON.stringify(spec);
      let g = parCorps.get(k);
      if (!g) parCorps.set(k, (g = { spec, elinde: rig.bodyNames(spec).find((n) => n.startsWith('stingUp')) ?? null, pts: [], amas: [] }));
      const i0 = g.pts.length / 4;
      c.set(0, 0, 0);
      for (const p of pts) { g.pts.push(p.x, p.y, p.z, marge); c.add(p); }
      c.divideScalar(pts.length);
      let r = 0;
      for (const p of pts) r = Math.max(r, c.distanceTo(p));
      g.amas.push(c.x, c.y, c.z, r + marge, i0, i0 + pts.length);
    };
    const coins = Array.from({ length: 8 }, () => new THREE.Vector3());
    const entrees = new Set(rig.objects.map((e) => e.obj));
    // pièce propre à l'entrée haut (pas à une sous-entrée d'un autre corps), hors vérins et flexibles, visible
    const propre = (m, haut) => {
      for (let a = m; a; a = a.parent) {
        if ((a !== haut && entrees.has(a)) || a.userData.ram || a.userData.flex || !a.visible) return false;
        if (a === haut) return true;
      }
      return false;
    };
    const M = new THREE.Matrix4();
    for (const e of rig.objects) {
      // maillages fondus pour l'affichage (fusion.js) : leurs pièces d'origine gardent leur boîte englobante
      if (e.obj.userData.fusion || !porteParRoll(e.body)) continue;
      e.obj.traverse((m) => {
        if (!m.isMesh || m.isInstancedMesh || !propre(m, e.obj)) return;
        const geo = m.geometry;
        if (!geo.boundingBox) { if (!geo.attributes?.position) return; geo.computeBoundingBox(); }
        const bb = geo.boundingBox;
        if (bb.isEmpty()) return;
        M.identity();
        for (let o = m; o !== e.obj; o = o.parent) { o.updateMatrix(); M.premultiply(o.matrix); }
        M.premultiply(e.rest);
        for (let i = 0; i < 8; i++) coins[i].set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(M);
        amas(e.body, coins, 0);
      });
    }
    // flexibles : rayon et 2 cm (estimés) pour le cintrage entre deux points de passage
    for (const f of rig.flexes) f.rest.forEach((p, i) => { if (porteParRoll(f.bodies[i])) amas(f.bodies[i], [p], f.r + 0.02); });
    return [...parCorps.values()].map((g) => ({ ...g, pts: new Float32Array(g.pts), amas: new Float32Array(g.amas) }));
  })();
  let hauteurToit = () => GALERIE.toit;
  // Élindes supérieures gauche et droite : coins des boîtes de leurs pièces (tige, capuchon, piston…), pris dans les
  // groupes du toit ; leur pose se calcule sans recalculer les matrices des pièces (à chaque pas).
  const groupesElinde = { L: groupesToit.filter((g) => g.elinde === 'stingUpL'), R: groupesToit.filter((g) => g.elinde === 'stingUpR') };
  const _Je = new THREE.Matrix4(), _Be = new THREE.Matrix4();
  /**
   * Élinde supérieure d'un côté (c : 'L' ou 'R'), pose courante, monde : sommet (y) et centre (x, z) de ses pièces (mât
   * dressé, sur l'axe de la tige, sous le patin) ; jeu : plus petit écart entre le toit maillé et un coin de ses pièces
   * (négatif : dans le roc).
   */
  function patinHaut(c) {
    rig.computeJ();
    model.root.updateWorldMatrix(true, false);
    let y = -Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, jeu = Infinity;
    for (const g of groupesElinde[c]) {
      const e = _Je.multiplyMatrices(model.root.matrixWorld, rig.bodyMatrix(g.spec, _Be)).elements, p = g.pts;
      for (let i = 0; i < p.length; i += 4) {
        const wx = e[0] * p[i] + e[4] * p[i + 1] + e[8] * p[i + 2] + e[12];
        const wy = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2] + e[13];
        const wz = e[2] * p[i] + e[6] * p[i + 1] + e[10] * p[i + 2] + e[14];
        if (wy > y) y = wy;
        if (wx < x0) x0 = wx; if (wx > x1) x1 = wx; if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
        const d = hauteurToit(wx, wz) - wy;
        if (d < jeu) jeu = d;
      }
    }
    return { y, x: (x0 + x1) / 2, z: (z0 + z1) / 2, jeu };
  }
  const hautElinde = () => Math.max(patinHaut('L').y, patinHaut('R').y);
  /** Jeu (m) entre le patin d'une élinde (stingUpL…, stingDnR) et le toit ou le sol (négatif : dans le roc). */
  const jeuElinde = (a) => (a.startsWith('stingDn') ? groundClearance(rig, a) : patinHaut(a.slice(-1)).jeu);
  const _Jt = new THREE.Matrix4(), _Bt = new THREE.Matrix4();
  // point le plus proche du toit au dernier appel : mesuré d'abord, il donne aussitôt une garde voisine du résultat,
  // et les amas trop bas sont sautés dès le début
  let dernier = null;
  /** Élinde supérieure calée au toit : sortie par son vérin jusqu'au roc (p. 176 ; contact posé par pas). */
  const calee = (el) => el !== null && etat.contact.get(el) === 1;
  /**
   * Garde au toit de la pose courante du rig (m, négative : dans le roc) : plus petit écart entre le toit et un point
   * de contrôle au-dessus de 3 m, hors élindes supérieures calées. corps, ou : corps et position (monde) de ce point ;
   * elinde : l'élinde supérieure (non calée) qui le porte, s'il en est une ; flexible : point de passage d'un flexible.
   * gardeCalee, cale : même écart pour les points des élindes calées au toit, et l'élinde du plus proche.
   */
  function gardeToit() {
    rig.computeJ();
    model.root.updateWorldMatrix(true, false);
    const minZone = hauteurToit.minZone;
    let garde = Infinity, pire = null, k = 0, ox = 0, oy = 0, oz = 0, gardeCalee = Infinity, cale = null;
    if (dernier && !calee(dernier.g.elinde)) {
      const p = dernier.g.pts, i = dernier.i;
      const e = _Jt.multiplyMatrices(model.root.matrixWorld, rig.bodyMatrix(dernier.g.spec, _Bt)).elements;
      const wy = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2] + e[13] + p[i + 3];
      if (wy >= 3) {
        ox = e[0] * p[i] + e[4] * p[i + 1] + e[8] * p[i + 2] + e[12]; oz = e[2] * p[i] + e[6] * p[i + 1] + e[10] * p[i + 2] + e[14];
        oy = wy; garde = hauteurToit(ox, oz) - wy; pire = dernier.g; k = i;
      }
    }
    for (const g of groupesToit) {
      const cg = calee(g.elinde);
      const e = _Jt.multiplyMatrices(model.root.matrixWorld, rig.bodyMatrix(g.spec, _Bt)).elements, p = g.pts, a = g.amas;
      for (let j = 0; j < a.length; j += 6) {
        const ax = a[j], ay = a[j + 1], az = a[j + 2], r = a[j + 3];
        const haut = e[1] * ax + e[5] * ay + e[9] * az + e[13] + r;
        if (haut < 3) continue;
        if (minZone) {
          const cx = e[0] * ax + e[4] * ay + e[8] * az + e[12], cz = e[2] * ax + e[6] * ay + e[10] * az + e[14];
          if (minZone(cx - r, cx + r, cz - r, cz + r) - haut >= (cg ? gardeCalee : garde)) continue;
        }
        for (let i = a[j + 4] * 4, fin = a[j + 5] * 4; i < fin; i += 4) {
          const x = p[i], y = p[i + 1], z = p[i + 2];
          const wy = e[1] * x + e[5] * y + e[9] * z + e[13] + p[i + 3];
          if (wy < 3) continue;
          const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
          const d = hauteurToit(wx, wz) - wy;
          if (cg) { if (d < gardeCalee) { gardeCalee = d; cale = g.elinde; } } else if (d < garde) { garde = d; pire = g; k = i; ox = wx; oy = wy; oz = wz; }
        }
      }
    }
    dernier = pire ? { g: pire, i: k } : null;
    return {
      garde, elinde: pire?.elinde ?? null, corps: pire?.spec, ou: pire ? [ox, oy, oz] : null, flexible: !!pire && pire.pts[k + 3] > 0,
      gardeCalee, cale,
    };
  }
  /** Le mât (ou le haut de l'avance) touche le toit : une faute par appui ; cle : l'axe ou le mouvement qui l'y pousse. */
  function toucheToit(cle) {
    if (!etat.contact.has(`toit:${cle}`)) emit({ type: 'collision', quoi: 'toit' });
    etat.contact.set(`toit:${cle}`, 1);
  }
  /** Refus d'un mouvement par le toit : la pose essayée (g1) passe sous la garde et s'en approche depuis g0. */
  const refusToit = (g0, g1) => g1.garde < GARDE_TOIT && g1.garde < g0.garde - 1e-4;
  // message du dernier refus de la tête par le toit (le train de tiges la mène, dans pas)
  let msgTete = '';
  /**
   * Tête de rotation qui monte (axe feed, de f0 à f1 > f0, train.js) : permise tant que le haut de l'avance (tête,
   * boucle de flexibles) garde ses 2 cm sous le toit, comme le mât ; sinon faute « toit » et la tête reste en f0.
   */
  function teteSousToit(f0, f1) {
    const g0 = gardeToit();
    rig.set('feed', f1);
    const g1 = gardeToit();
    rig.set('feed', f0);
    rig.computeJ();
    if (refusToit(g0, g1)) {
      toucheToit('feed');
      msgTete = t2('Le haut de l’avance (tête de rotation, boucle de flexibles) touche le toit : arrêter la remontée de la tête, ou sortir l’avance (Feed Extend) pour abaisser le mât.',
        'The top of the feed (top drive, hose loop) hits the back (roof): stop raising the top drive, or extend the feed to lower the mast.');
      return false;
    }
    if (g1.garde >= GARDE_TOIT + REARME_TOIT) etat.contact.delete('toit:feed');
    return true;
  }
  train.setLimiteToit?.(teteSousToit);

  // Emprise au sol de la machine (repère machine) : châssis arrière et avant, mât couché compris.
  const COINS_AR = [[-4.45, -1.08], [-4.45, 1.08], [0, -1.1], [0, 1.1]];
  const COINS_AV = [[0, -1.1], [0, 1.1], [2.3, -1.05], [2.3, 1.05], [4.6, -0.75], [4.6, 0.75]];
  function emprise(pose = etat.pose, gamma = v('front')) {
    const pts = [];
    const c = Math.cos(pose.heading), sn = Math.sin(pose.heading);
    const tr = ([x, z]) => [pose.x + x * c + z * sn, pose.z - x * sn + z * c];
    COINS_AR.forEach((p) => pts.push(tr(p)));
    const cg = Math.cos(gamma), sg = Math.sin(gamma);
    COINS_AV.forEach(([x, z]) => pts.push(tr([x * cg + z * sg, -x * sg + z * cg])));
    return pts;
  }
  const hors = (pts) => pts.some(([x, z]) => Math.abs(z) > GALERIE.demiLargeur - 0.12 || x < GALERIE.x0 + 0.3 || x > GALERIE.x1 - 0.3);

  // Obstacles au sol (opérateur, aide, télécommande, câble) : cercles { x, z, r, quoi } donnés par la scène à chaque pas
  // (une personne marche). La foreuse s'arrête avant de les toucher, comme la DU311-T (t/pilote-t.js) : personne dans la
  // zone de danger (p. 39, 2.4), zone exempte de personnes et d'obstacles (p. 161, étape 4).
  let obstacles = () => [];
  const contour = (coins) => [...coins.filter(([, z]) => z < 0), ...coins.filter(([, z]) => z > 0).reverse()];
  const CONTOUR_AR = contour(COINS_AR), CONTOUR_AV = contour(COINS_AV);
  /** Distance (m) du point (x, z) au contour convexe P, négative dedans. */
  function ecartContour(P, x, z) {
    let d = Infinity, droite = -Infinity;
    for (let i = 0; i < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], ux = bx - ax, uz = bz - az, l2 = ux * ux + uz * uz;
      const k = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / l2));
      d = Math.min(d, Math.hypot(x - ax - k * ux, z - az - k * uz));
      droite = Math.max(droite, ((x - ax) * uz - (z - az) * ux) / Math.sqrt(l2));
    }
    return droite < 0 ? -d : d;
  }
  /** Jeu entre l'emprise au sol de la foreuse (pose, articulation gamma) et l'obstacle le plus proche (m, négatif s'ils
   *  se touchent). */
  function jeuObstacles(pose = etat.pose, gamma = v('front')) {
    let jeu = Infinity, lequel = null;
    const c = Math.cos(pose.heading), sn = Math.sin(pose.heading), cg = Math.cos(gamma), sg = Math.sin(gamma);
    for (const o of obstacles()) {
      // centre de l'obstacle dans le repère du châssis arrière, puis dans celui du châssis avant (inverse d'emprise)
      const dx = o.x - pose.x, dz = o.z - pose.z, x = dx * c - dz * sn, z = dx * sn + dz * c;
      const d = Math.min(ecartContour(CONTOUR_AR, x, z), ecartContour(CONTOUR_AV, x * cg - z * sg, x * sg + z * cg)) - o.r;
      if (d < jeu) { jeu = d; lequel = o; }
    }
    return { jeu, lequel };
  }
  /** Un pas qui rapproche d'un obstacle touché est refusé ; celui qui en écarte reste permis. Rend l'obstacle, ou null. */
  const heurte = (o0, o1) => (o1.jeu < 0 && o1.jeu < o0.jeu - 1e-6 ? o1.lequel : null);
  const msgObstacle = (quoi) => (quoi === 'personne'
    ? t2('Une personne est devant la foreuse : elle s’arrête. Ne jamais avancer vers quelqu’un.', 'A person is in front of the rig: it stops. Never tram towards someone.')
    : t2('Obstacle devant la foreuse (télécommande, câble) : elle s’arrête. Reculer.', 'Obstacle in front of the rig (remote, cable): it stops. Back up.'));

  // ------------------------------------------------------------------ console → fonctions

  /** Fonctions des axes actifs d'une manette : [id, amplitude 0..1 (course de la manette, s.ampli), manette]. */
  function fonctions(side) {
    const p = s[side];
    if (!s.power || (!p.x && !p.y)) return [];
    if (side === 'L' && s.modeKey) return [];
    const ax = eris.axes();
    if (side === 'R' && !ax.pointeursR) return [];
    const a = ax[side], k = s.ampli?.[side] || { x: 1, y: 1 };
    return [
      [p.x < 0 ? a.left : p.x > 0 ? a.right : null, k.x ?? 1, side],
      [p.y > 0 ? a.up : p.y < 0 ? a.down : null, k.y ?? 1, side],
    ].filter(([id]) => id);
  }
  const fonctionsAxe = (side) => fonctions(side).map(([id]) => id);

  function bloque(cmd, dir) {
    const r = INTERLOCKS.find((x) => x.cmd === cmd && (!x.dir || x.dir === dir) && x.when(v));
    return r ? { fr: r.msg, en: r.msgEn || r.msg } : null;
  }

  let klaxonPrec = 0;
  let estopPrec = false;
  let airPrec = false;
  let compPrec = false; // compresseur en marche au pas précédent (l'arrêt d'urgence l'arrête aussitôt)
  let pompePrec = false, allumePrec = false; // pompe hydraulique en marche, console allumée au pas précédent
  let eauPrec = false;
  // alarme 3 (bas niveau d'eau de la mine) : le surpresseur à piston s'arrête après un délai, « généralement de 30 s »
  // (p. 132 ; surpresseur à piston du DU311, p. 151-152) ; décompte en temps réel, annulé si l'alarme disparaît
  const DELAI_ALARME_3 = 30;
  let t3 = 0, a3Prec = false;
  // temps depuis le dernier pas de translation (départ : premier mouvement, ou reprise après 3 s d'arrêt, p. 161)
  const ARRET_DEPART = 3;
  let arretTram = Infinity;
  let roulaitDresse = false; // un événement « mat-dresse » par mât dressé, pas un par image
  // refus signalés : un événement « verrou » par appui (front montant), pas un par image
  let refusPrec = new Set(), refusCour = new Set();
  // message de l'arrêt d'une articulation en appui (sol, support du mât, toit), redit tant que la commande pousse :
  // [français, anglais], traduit à chaque affichage (la langue peut changer pendant l'appui)
  const msgContact = new Map();
  /** m : { fr, en } ; l'événement garde les deux langues (bilan de la partie, bilan.js). */
  function refuser(cle, m) {
    refusCour.add(cle);
    if (refusPrec.has(cle)) return;
    const msg = t2(m.fr, m.en);
    emit({ type: 'verrou', msg, cle, refus: m }); dire(msg);
  }
  /** Message de l'appui d'une élinde : patin supérieur au toit, patin inférieur au sol. */
  const msgAppui = (a) => (a.startsWith('stingUp')
    ? [`${NOM[a].fr} : appui au toit.`, `${NOM[a].en}: bearing on the back (roof).`]
    : [`${NOM[a].fr} : contact au sol.`, `${NOM[a].en}: ground contact.`]);
  /** Appui d'une élinde (stingUpL…, stingDnR), posé au pas ou par une pose de départ (main.js) : contact et message. */
  function poserAppui(a) {
    etat.contact.set(a, 1);
    msgContact.set(a, msgAppui(a));
  }
  /**
   * Appuis des élindes encore réels après un mouvement du mât ou du porteur : un patin écarté du sol ou du toit de plus
   * de JEU_APPUI (Feed Retract, Feed Extend, Dump…) n'est plus en appui, et l'élinde peut de nouveau sortir.
   */
  function revaliderAppuis() {
    for (const a of ELINDES) if (etat.contact.get(a) === 1 && jeuElinde(a) > JEU_APPUI) { etat.contact.delete(a); msgContact.delete(a); }
  }
  /** Élinde (corps du rig) menée jusqu'au contact entre cur (jeu j0) et nv (jeu j1 < 0) : course linéaire, interpolée. */
  function auContact(corps, cur, nv, j0, j1) {
    const f = j0 > 0 ? j0 / (j0 - j1) : 0;
    corps.forEach((b) => rig.set(b, cur + f * (nv - cur)));
    rig.apply();
  }

  /** Un pas de simulation (dt en secondes). */
  function pas(dt) {
    const ok = s.power && s.pompe && !s.estop;
    hyd.drivers.get('elec').on = ok;
    hyd.drivers.get('diesel').on = ok;
    let msg = '';
    let bouge = false;
    refusPrec = refusCour; refusCour = new Set();

    // klaxon, arrêt d'urgence : événements
    if (s.klaxon > 0 && klaxonPrec <= 0) emit({ type: 'klaxon' });
    klaxonPrec = s.klaxon;
    if (s.klaxon > 0) s.klaxon = Math.max(0, s.klaxon - dt);
    if (s.estop && !estopPrec) emit({ type: 'estop', compresseur: compPrec });
    estopPrec = s.estop;
    // console éteinte : l'interrupteur coupe aussi ce qui tournait encore (eris.js, power)
    if (!s.power && allumePrec) emit({ type: 'eteinte', compresseur: compPrec, pompe: pompePrec });
    allumePrec = s.power;
    // air coupé avant l'eau (p. 204 : toujours couper l'eau avant l'air) : faute de l'opérateur, pas d'une alarme
    // (air de forage ou air de collier ; passer de l'un à l'autre n'est pas une coupure). Compresseur en marche au pas
    // précédent : l'arrêter coupe l'air dans le même pas (eris.js), et c'est aussi couper l'air avant l'eau.
    const airOn = s.air || s.collar;
    if (airPrec && !airOn && s.eau && compPrec && !s.estop && !s.alarmes.length) emit({ type: 'eau-air' });
    airPrec = airOn;
    // eau ouverte sans air vers le marteau (p. 217 : toujours activer l'air avant de mettre la pompe à eau en marche) ;
    // hors arrêt d'urgence et hors alarme
    if (s.eau && !eauPrec && !airOn && !s.estop && !s.alarmes.length) emit({ type: 'eau-avant-air' });
    eauPrec = s.eau;
    compPrec = s.compresseur && !s.estop;
    pompePrec = s.pompe && !s.estop;
    // alarme 3 : arrêt différé du surpresseur (p. 132)
    const a3 = s.alarmes.some((a) => a.n === 3);
    if (a3 && !a3Prec) t3 = DELAI_ALARME_3;
    if (!a3) t3 = 0;
    else if (t3 > 0) {
      t3 = Math.max(0, t3 - dt);
      if (t3 === 0 && s.compresseur) {
        Object.assign(s, { compresseur: false, air: false, collar: false, lock: false });
        compPrec = false; airPrec = false;
        dire(t2('Alarme 3 : le compresseur s’arrête (délai de 30 s, p. 132).', 'Alarm 3: the compressor stops (30 s delay, p. 132).'));
      }
    }
    a3Prec = a3;

    // réglages continus de la console (débit d'eau, abaissement, retenue, vitesse de rotation) ; vitesses de réglage
    // estimées (le manuel ne les donne pas) : 20 %/s pour l'abaissement, la retenue et la rotation, 10 %/s pour l'eau
    const fns = [...fonctions('L'), ...fonctions('R')];
    for (const [id, k] of fns) {
      if (!ok) continue;
      const pasR = (id.endsWith('increase') ? 1 : -1) * 20 * k * dt;
      const c = (x) => Math.min(100, Math.max(0, x));
      if (id.startsWith('water-flow')) s.debitEau = c(s.debitEau + pasR / 2);
      if (id.startsWith('pulldown-')) s.pulldown = c(s.pulldown + pasR);
      if (id.startsWith('holdback-')) s.holdback = c(s.holdback + pasR);
      if (id === 'rotation-increase' || id === 'rotation-decrease') s.rotationVitesse = c(s.rotationVitesse + pasR);
    }

    // compresseur : poulie et volant du surpresseur
    if (s.compresseur && !s.estop) {
      rig.set('sheave', v('sheave') - SPEEDS.sheave * dt);
      rig.set('flywheel', v('flywheel') - SPEEDS.sheave * RATIO * dt);
    }

    // ---------------------------------------------------------------- commandes
    const cmd = { avance: 0, rotation: 0, vissage: 0, plaque: 0, guide: 0, bras: 0, pinces: 0, carrousel: 0 };
    const jog = new Map();
    let drive = 0;
    for (const [id, k, side] of fns) {
      // élindes et stabilisateurs avant : le côté de la manette (PAR_COTE)
      if (AXE[id]) { const [g, d] = AXE[id]; jog.set(PAR_COTE[g]?.[side] ?? g, [d, k]); continue; }
      if (TRAIN[id]) { const [c, d] = TRAIN[id]; cmd[c] = c === 'carrousel' ? d : d * k; continue; }
      if (id === 'tram-forward') drive = k;
      if (id === 'tram-reverse') drive = -k;
      if (id === 'cable-reel-in' && ok) { rig.set('reel', v('reel') + 0.8 * dt); bouge = true; }
    }
    // Pendant le forage verrouillé, la manette droite n'agit que sur la vitesse de rotation (p. 145).
    if (s.lock) { cmd.avance = 0; cmd.rotation = 0; cmd.vissage = 0; }
    const dansTrou = train.dansTrou();
    // taillant sur le point de toucher le roc : la machine doit être prête (manuel 4.4.8)
    if (ok && (cmd.avance > 0 || s.lock) && !train.E.trou && train.presDuSol()) {
      const pret = pretAForer();
      if (pret) { cmd.avance = 0; cmd.rotation = 0; s.lock = false; refuser('pret', pret); }
    }

    const demandes = [];
    const mobiles = [];
    const gAvant = v('front');   // articulation avant ce pas (braquage à l'arrêt : les deux châssis pivotent)
    let deplace = false; // le mât ou le porteur a bougé (appuis des élindes à revalider)
    for (const [a, [d, k]] of jog) {
      const corps = ART[a];
      const cle = a === 'outL' || a === 'outR' ? 'outriggers' : a === 'jacks' ? 'jacks' : corps[0];
      if (!ok) continue;
      if (dansTrou && MAT.includes(a)) {
        refuser('mat-train', { fr: 'Train de tiges dans le trou : ne pas déplacer le mât, le porteur ni les stabilisateurs (remonter le train d’abord).', en: 'Drill string in the hole: do not move the mast, the carrier or the outriggers (pull the string first).' });
        if (!refusPrec.has('mat-train')) emit({ type: 'mat-train', art: a });
        continue;
      }
      const why = bloque(cle, d);
      if (why) { refuser(`il-${cle}`, why); continue; }
      const b0 = rig.bodies.get(corps[0]);
      const cible = d > 0 ? b0.max : b0.min;
      // en appui dans ce sens (sol, support du mât) : le vérin pousse à la pression maximale sans bouger ; le message de
      // l'arrêt reste affiché (sinon le message générique le remplacerait dès l'image suivante)
      if (etat.contact.get(a) === d) { msg = t2(...(msgContact.get(a) ?? [`${NOM[a].fr} : en appui (pression maximale).`, `${NOM[a].en}: bearing (maximum pressure).`])); continue; }
      // Dump Down en butée à l'horizontale (déchargement de 105°, p. 173) sans que le mât touche son support : avance
      // trop sortie, berceau hors d'atteinte dans le modèle (APPUI, du311-std.js) ; pour la translation, le mât repose
      // sur le support (p. 161)
      if (a === 'tilt' && d > 0 && v('tilt') >= b0.max - 1e-7) {
        msg = t2('Mât à l’horizontale, en fin de course, au-dessus de son support : le relever un peu (Dump Up), rentrer l’avance (Feed Retract), puis le poser (Dump Down).',
          'Mast horizontal, at the end of its travel, above its support: raise it a little (Dump Up), retract the feed (Feed Retract), then lower it (Dump Down).');
        continue;
      }
      for (const b of corps) { const dm = plant.toward(b, cible, Math.max(0.12, k)); if (dm) demandes.push(dm); }
      mobiles.push({ a, corps, cible, d });
    }

    // translation : Tram Enable maintenu (pointeurs), stabilisateurs relevés. Facteur 0,3 : part estimée de la vitesse
    // maximale de translation (5 km/h estimés, du311-std.js), soit environ 0,42 m/s pour approcher le trou depuis la
    // console ERIS ; le manuel ne donne aucune vitesse (p. 166 : sélecteur de vitesse lente/rapide, sans valeur)
    if (ok && drive) {
      const why = bloque('drive');
      if (why) refuser('il-drive', why);
      else if (dansTrou) {
        refuser('mat-train', { fr: 'Train de tiges dans le trou : déplacement interdit.', en: 'Drill string in the hole: tramming not allowed.' });
        if (!refusPrec.has('mat-train')) emit({ type: 'mat-train', art: 'drive' });
      } else if (!matCouche(v) && (ELINDES.some((a) => etat.contact.get(a) === 1) || groundClearance(rig, 'ext') < 0.003)) {
        // élindes contre le toit ou le sol, ou pied du mât au sol : la foreuse est tenue en place
        refuser('il-drive', { fr: 'Élindes ou pied du mât en appui : rentrer les élindes (SETUP, couche Stinger), relever le pied (Feed Retract) et coucher le mât sur son support avant de déplacer la foreuse (p. 161).',
          en: 'Stingers or mast foot bearing: retract the stingers (SETUP, Stinger layer), raise the foot (Feed Retract) and lay the mast on its support before tramming (p. 161).' });
      } else {
        // p. 161 : pendant le déplacement, mât à l'horizontale, reposant sur son support. Le manuel ne décrit pas de
        // verrouillage : la foreuse roule, avec un avertissement (et une faute dans le scénario « Déplacer »)
        const dresse = !matCouche(v);
        if (dresse) {
          msg = t2('Mât dressé : pour se déplacer, le mât doit être à l’horizontale et reposer sur son support (p. 161).', 'Mast raised: to tram, the mast must be horizontal and rest on its support (p. 161).');
          if (!roulaitDresse) emit({ type: 'mat-dresse' });
        }
        roulaitDresse = dresse;
        demandes.push({ fn: 'drive', s: drive * 0.3 });
      }
    }

    // train de tiges : avance, rotation, plaque coulissante, guide-mèche, bras, pinces, carrousel
    demandes.push(...train.preparer(dt, cmd, s, ok));

    const res = plant.solve(demandes);
    etat.debit = [...res.values()].reduce((q, r) => q + Math.abs(r.Q || 0), 0);

    for (const { a, corps, cible } of mobiles) {
      const qs = corps.map((b) => res.get(b)?.qdot ?? 0);
      const qdot = qs.reduce((x, q) => (Math.abs(q) < Math.abs(x) ? q : x));
      if (!qdot) continue;
      const cur = v(corps[0]);
      const nv = plant.step(corps[0], qdot, dt, cible);
      const sol0 = groundClearance(rig);
      // mouvements du mât de la couche Feed (Dump, Swing, Feed Extend / Retract, Mast Slide) et direction (le châssis
      // avant porte le mât, BODIES) : garde au toit ; appui du mât couché sur son support (même châssis avant)
      const mat = a === 'tilt' || a === 'ext' || a === 'roll' || a === 'shift';
      const toit = mat || a === 'front';
      const g0 = toit ? gardeToit() : null;
      const p0 = mat ? appuiSupport(v) : 0; // enfoncement du mât dans son support (rad), avant le mouvement
      // élinde qui sort : jeu de son patin au toit (supérieure) ou au sol (inférieure) avant le mouvement
      const elinde = ELINDES.includes(a) && qdot > 0;
      const j0 = elinde ? jeuElinde(a) : 0;
      corps.forEach((b) => rig.set(b, nv));
      const sol1 = groundClearance(rig);
      const retour = () => { corps.forEach((b) => rig.set(b, cur)); rig.apply(); };
      // direction : le braquage s'arrête quand le châssis avant toucherait la paroi (emprise au sol, comme la
      // translation), avant le contrôle du toit : le mât qu'il porte n'est jamais mesuré dans la paroi
      if (a === 'front' && hors(emprise())) { retour(); continue; }
      // élinde sortie jusqu'au roc (p. 171, étape 5 ; p. 176) : patin inférieur au sol, patin supérieur contre le toit
      // maillé de la galerie (hauteurToit : surface du treillis) ; il s'arrête au contact, sans entrer dans le roc
      if (elinde) {
        const j1 = jeuElinde(a);
        if (j1 < 0 && j1 < j0) {
          auContact(corps, cur, nv, j0, j1);
          bouge = true;
          poserAppui(a);
          emit({ type: a.startsWith('stingUp') ? 'toit' : 'contact', quoi: a });
          msg = t2(...msgContact.get(a));
          continue;
        }
      }
      if (sol1 < -0.002 && sol1 < sol0) {
        // le mât qui descend peut buter sur le patin d'une élinde inférieure sortie jusqu'au sol, avant son pied
        const patins = ['stingDnL', 'stingDnR'].filter((b) => b !== a && groundClearance(rig, b) < -0.002);
        retour();
        etat.contact.set(a, Math.sign(qdot));
        emit({ type: 'contact', quoi: a });
        const m = patins.length > 1
          ? ['Élindes inférieures au sol : les rentrer (Lower Stinger In) avant de descendre le mât.', 'Lower stingers on the floor: retract them (Lower Stinger In) before lowering the mast.']
          : patins.length
            ? [`${NOM[patins[0]].fr} au sol : la rentrer (Lower Stinger In) avant de descendre le mât.`, `${NOM[patins[0]].en} on the floor: retract it (Lower Stinger In) before lowering the mast.`]
            : a === 'tilt'
              ? ['Pied du mât au sol : rentrer un peu l’avance (Feed Retract) pour finir de dresser le mât.', 'Mast foot on the ground: retract the feed a little to finish standing the mast up.']
              : [`${NOM[a].fr} : contact au sol.`, `${NOM[a].en}: ground contact.`];
        msg = t2(...m);
        msgContact.set(a, m);
        continue;
      }
      // mât couché : il se pose sur son support (berceau en V du support de mât P228, p. 159 et 161) et s'y arrête,
      // sans faute ; un mouvement qui l'enfoncerait dans le berceau s'arrête aussi (Feed Retract, Swing, Mast Slide).
      // Angle d'appui mesuré sur le modèle (appuiSupport, du311-std.js) ; un mouvement qui l'en éloigne reste permis.
      if (mat) {
        const p1 = appuiSupport(v);
        if (p1 > 1e-7 && p1 > p0 + 1e-9) {
          // Dump Down : le mât descend jusqu'au contact (l'enfoncement varie comme le basculement)
          if (a === 'tilt' && p0 < 0) { rig.set('tilt', cur - p0); rig.apply(); bouge = true; } else retour();
          etat.contact.set(a, Math.sign(qdot));
          emit({ type: 'contact', quoi: 'support' });
          // posé seulement centré (DECALE_POSE) ; décalé, le mât s'arrête au-dessus du berceau (decalageAppui)
          const m = a !== 'tilt'
            ? a === 'ext'
              ? ['L’avance bute contre le support du mât : relever le mât (Dump Up) avant de la rentrer.', 'The feed bears on the mast support: Dump Up before retracting it.']
              : ['Mât contre son support : le relever (Dump Up) avant le balancement ou le glissement.', 'Mast against its support: Dump Up before Swing or Mast Slide.']
            : decalageAppui(v) <= DECALE_POSE
              ? ['Mât posé sur son support.', 'Mast resting on its support.']
              : ['Mât décalé, arrêté au-dessus de son support : le relever un peu (Dump Up), le centrer (Swing à -90.0 à l’écran, Mast Slide), puis le poser (Dump Down).', 'Mast off centre, stopped above its support: raise it a little (Dump Up), centre it (Swing at -90.0 on the screen, Mast Slide), then lower it (Dump Down).'];
          msg = t2(...m);
          msgContact.set(a, m);
          continue;
        }
      }
      // le mât ne doit pas approcher le toit (surface maillée) à moins de GARDE_TOIT : la pose essayée est mesurée, et
      // un mouvement qui l'en éloigne reste permis
      if (toit) {
        const g1 = gardeToit();
        if (refusToit(g0, g1)) {
          // mât, tête ou élinde non calée (rentrée, ou sortie sans toucher le roc) contre le toit : faute, une par appui
          // de chaque axe (pas une par image) ; l'axe reste en appui dans ce sens, comme au sol, jusqu'à ce qu'un
          // mouvement le dégage
          retour();
          toucheToit(a);
          etat.contact.set(a, Math.sign(qdot));
          const m = a === 'front'
            ? ['Le mât touche le toit : la foreuse s’arrête. Pour le déplacement, le mât est couché sur son support (p. 161).', 'The mast hits the back (roof): the rig stops. For tramming, the mast lies on its support (p. 161).']
            : ['Le mât touche le toit : arrêter. Sortir l’avance (Feed Extend) pour abaisser le haut du mât, puis continuer.', 'The mast hits the back (roof): stop. Extend the feed to lower the top of the mast, then go on.'];
          msg = t2(...m);
          msgContact.set(a, m);
          continue;
        }
        if (g1.gardeCalee < -0.002 && g1.gardeCalee < g0.gardeCalee - 1e-4) {
          // élinde supérieure calée au toit par son vérin (p. 171, étape 5 ; p. 176) : le mouvement qui l'y enfoncerait
          // s'arrête, sans faute
          retour();
          if (!etat.contact.has(`toit-elinde:${a}`)) emit({ type: 'toit', quoi: g1.cale });
          etat.contact.set(`toit-elinde:${a}`, 1);
          etat.contact.set(a, Math.sign(qdot));
          const m = [`${NOM[g1.cale].fr} : appui au toit.`, `${NOM[g1.cale].en}: bearing on the back (roof).`];
          msg = t2(...m);
          msgContact.set(a, m);
          continue;
        }
        etat.contact.delete(`toit:${a}`);
        etat.contact.delete(`toit-elinde:${a}`);
      }
      etat.contact.delete(a);
      msgContact.delete(a);
      // un autre mouvement a pu dégager le contact au sol (ex. Feed Retract libère Dump Up) : on réessaiera. Les appuis
      // au toit de chaque axe restent ; ceux des élindes restent tant que leur patin touche (revaliderAppuis).
      for (const c of [...etat.contact.keys()]) if (!c.startsWith('toit') && !ELINDES.includes(c)) { etat.contact.delete(c); msgContact.delete(c); }
      bouge = true;
      deplace = true;
    }
    // Braquage : un porteur articulé ne pivote pas seulement l'avant autour de l'articulation. Les pneus ne glissent
    // pas de côté : le châssis arrière tourne en sens inverse autour de son essieu (roues arrière en sens contraires,
    // différentiel) et l'essieu avant roule un peu ; à l'arrêt, les deux moitiés se replient l'une vers l'autre.
    const dg = v('front') - gAvant;
    if (Math.abs(dg) > 1e-7) {
      const p0 = { ...etat.pose }, o0 = jeuObstacles(p0, gAvant);
      const dsAv = steerStep(etat.pose, gAvant, dg);
      const touche = heurte(o0, jeuObstacles());
      if (touche || hors(emprise())) {
        Object.assign(etat.pose, p0);
        rig.set('front', gAvant);
        const quoi = touche?.quoi ?? 'paroi';
        if (!etat.collision) emit({ type: 'collision', quoi });
        etat.collision = true;
        msg = touche ? msgObstacle(quoi)
          : t2('Paroi de la galerie : le braquage s’arrête. Avancer ou reculer un peu, puis braquer.', 'Gallery wall: steering stops. Move forward or back a little, then steer.');
      } else {
        for (const w of ['wFL', 'wFR']) rig.set(w, v(w) - dsAv / WHEEL_R);
        poser();
        bouge = true;
        deplace = true;
      }
    }
    etat.mouvement = 0;
    if (res.get('drive')?.qdot) {
      const p0 = { ...etat.pose };
      const ds = res.get('drive').qdot * dt;
      // mât dressé : le porteur ne doit pas l'amener sous un toit plus bas (« suffisamment bas pour dégager les
      // obstacles aériens lors du déplacement », p. 155) ; mât couché, tout est sous 3 m et la garde ne joue pas
      const g0 = gardeToit(), o0 = jeuObstacles();
      driveStep(etat.pose, v('front'), ds);
      const touche = heurte(o0, jeuObstacles());
      const arret = touche?.quoi ?? (hors(emprise()) ? 'paroi' : null);
      if (!arret) poser();
      const g1 = arret ? null : gardeToit();
      if (arret) {
        Object.assign(etat.pose, p0);
        if (!etat.collision) emit({ type: 'collision', quoi: arret });
        etat.collision = true;
        msg = touche ? msgObstacle(arret) : t2('Paroi de la galerie : la foreuse s’arrête. Reculer et braquer.', 'Gallery wall: the rig stops. Back up and steer.');
      } else if (refusToit(g0, g1)) {
        Object.assign(etat.pose, p0);
        poser();
        toucheToit('drive');
        msg = t2('Le mât touche le toit : la foreuse s’arrête. Pour le déplacement, le mât est couché sur son support (p. 161).', 'The mast hits the back (roof): the rig stops. For tramming, the mast lies on its support (p. 161).');
      } else {
        etat.collision = false;
        if (g1.garde >= GARDE_TOIT + REARME_TOIT) etat.contact.delete('toit:drive');
        for (const w of ['wFL', 'wFR', 'wRL', 'wRR']) rig.set(w, v(w) - ds / WHEEL_R);
        // le câble se déroule quand la foreuse avance (s'éloigne de la prise), s'enroule quand elle recule
        rig.set('reel', v('reel') - ds / REEL_DRUM);
        etat.mouvement = dt > 0 ? ds / dt : 0;   // dt nul (pause, pas forcé) : pas de NaN
        emit({ type: 'deplace', ds });
        bouge = true;
        deplace = true;
      }
    }
    if (deplace) revaliderAppuis();
    // départ du porteur : premier mouvement, ou reprise après au moins ARRET_DEPART s d'arrêt (p. 161, étapes 7-8 :
    // avertir avant que le véhicule se déplace)
    if (etat.mouvement) { if (arretTram >= ARRET_DEPART) emit({ type: 'depart' }); arretTram = 0; } else arretTram += dt;
    etat.arretTram = arretTram;

    bouge = train.appliquer(res, dt, s, ok) || bouge;
    // tête de rotation arrêtée par le toit pendant ce pas (teteSousToit)
    if (msgTete) { msg = msgTete; msgTete = ''; }

    // État affiché par la console ERIS (cadrans du mode SETUP, U139 et U140, p. 139-140 : « Swing: -90.0 DEG » et
    // « Dump: 90.0 DEG », les deux aiguilles vers le bas, mât dressé). Valeurs : angles de l'avance par rapport à
    // l'horizontale, comme les graduations des cadrans (0 à 3 h et à 9 h, 90 en haut). Aiguilles (swingAig, dumpAig) :
    // degrés, sens horaire depuis 3 h.
    // Swing, vu par l'opérateur debout devant l'unité et face à elle (p. 138) : -90 avance vers le bas, 0 couchée sur
    // le côté, 90 vers le haut (rotation de 360°, p. 174) ; Swing Clockwise tourne l'aiguille dans le sens horaire
    // (hypothèse : le manuel ne montre que le mât vertical).
    const r = v('roll') / DEG; // -180 à 180 (BODIES)
    s.swing = Math.abs(r) - 90;
    s.swingAig = 90 - r;
    // Dump, vu du côté droit (hypothèse) : 0 avance couchée, guide-mèche vers l'avant, à l'opposé de la cabine (p. 159),
    // aiguille à 3 h ; 90 avance verticale ; jusqu'à 15° au-delà de la verticale (déchargement de 105°, p. 173).
    // s.dump : angle de déchargement, de 0 à 105. Au-delà de 90, le manuel ne montre pas la valeur affichée : l'écran
    // affiche la graduation de U139 sous l'aiguille, de -89.9 à -75.0 (DUMP_BAS, ecran.js ; hypothèse).
    s.dump = 90 - v('tilt') / DEG;
    s.dumpAig = s.dump;
    // pastille « Outrigger Up » : les quatre relevés au seuil du verrouillage de la translation
    s.stabAvant = v('outL') < 0.23 || v('outR') < 0.23;
    s.stabArriere = v('jackL') < 0.17 || v('jackR') < 0.17;
    s.position = 0;
    s.cap = -v('front') / DEG;

    if (msg) dire(msg);
    return bouge;
  }

  /** Mât couché, posé sur son support et centré (p. 161 ; étapes de « Replier et finir le quart »). */
  const matPose = () => matCouche(v) && appuiSupport(v) > -0.1 * DEG && decalageAppui(v) <= DECALE_POSE;

  /** Conditions de la machine avant d'enfoncer le marteau (manuel 4.4.8) ; message { fr, en } si non prête, sinon null. */
  function pretAForer() {
    if (['outL', 'outR', 'jackL', 'jackR'].some((b) => v(b) > 0.03)) return { fr: 'Abaisser d’abord les stabilisateurs avant et arrière (mode SETUP, couche Outrigger).', en: 'Lower the front and rear outriggers first (SETUP mode, Outrigger layer).' };
    if (v('tilt') > 3 * DEG) return { fr: 'Mât pas encore dressé : mode SETUP, couche Feed, Dump Up jusqu’à 90°.', en: 'Mast not upright: SETUP mode, Feed layer, Dump Up to 90°.' };
    // le mât peut aller jusqu'à 15° au-delà de la verticale (p. 173), mais on ne fore qu'à 90° (± 3°)
    if (v('tilt') < -3 * DEG) return { fr: 'Mât au-delà de 90° : Dump Down jusqu’à 90°.', en: 'Mast past 90°: Dump Down to 90°.' };
    if (groundClearance(rig, 'ext') > 0.08) return { fr: 'Pied du mât au-dessus du sol : Feed Extend jusqu’au contact du sol (manuel 4.4.8, étape 4).', en: 'Mast foot above the ground: Feed Extend until it touches the ground (manual 4.4.8, step 4).' };
    return null;
  }

  // ---------------------------------------------------------------- pose

  // Mise à niveau non simulée : le sol du poste de forage est plat ; la machine y est de niveau quand les quatre
  // stabilisateurs portent (p. 101 ; inclinaisons avant et latérale de 0° pendant le forage, p. 37). Abaisser un
  // stabilisateur pose son patin au sol sans soulever ni incliner le porteur : racine à y = 0, cap seul.
  function poser() {
    model.root.position.set(etat.pose.x, 0, etat.pose.z);
    model.root.rotation.y = etat.pose.heading;
  }

  /** Nouveau départ (pose de transport ou de forage, main.js) : appuis, messages d'appui et refus oubliés. */
  function oublierContacts() {
    etat.contact.clear();
    msgContact.clear();
    refusPrec = new Set(); refusCour = new Set();
    msgTete = '';
    etat.collision = false;
    arretTram = Infinity; etat.arretTram = Infinity; t3 = 0; a3Prec = false;
  }

  return {
    etat, pas, axeForage, emprise, poser, fonctionsAxe, hautMachine, hautElinde, patinHaut, jeuElinde, gardeToit,
    poserAppui, oublierContacts, JEU_APPUI, ARRET_DEPART, matPose,
    /** Message de pretAForer dans la langue de la page, '' si la machine est prête. */
    pretAForer: () => { const m = pretAForer(); return m ? t2(m.fr, m.en) : ''; },
    /** Toit de la galerie maillée : hauteur (m) sous un point (x, z) du monde (decor.hauteurToit). */
    setToit: (f) => { hauteurToit = f; },
    /** f() : obstacles au sol du moment, [{ x, z, r, quoi: 'personne' | 'obstacle' }] (main.js). */
    setObstacles: (f) => { obstacles = f; },
    on: (f) => ecouteurs.push(f),
    off: (f) => { const i = ecouteurs.indexOf(f); if (i >= 0) ecouteurs.splice(i, 1); },
    emit,
    setLangue: (f) => { enLangue = f; },
    t2: (fr, en) => t2(fr, en),
    dire,
  };
}
