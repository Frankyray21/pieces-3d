// Train de tiges du DU311 piloté par l'opérateur (simulateur d'opérateur, hors site) : 17 tiges Ø 3 1/2 po × 6 pi
// dans le carrousel, marteau fond-de-trou vissé sous la tête de rotation, plaque coulissante, pinces du bras de
// tiges, mâchoires du guide-mèche, piston cannelé, percussion et pénétration (manuel de l'utilisateur, p. 186 à 207
// et 232 à 235).
//
// Rien n'est automatique hors du verrouillage de la foreuse (Drill Lock : avance et rotation pendant le forage, recul
// de deux secondes à la fin) : chaque joint fileté se visse ou se dévisse sous la rotation de la tête, chaque tige ne
// bouge que tenue par quelque chose (filet, plaque engagée sur ses méplats, pinces serrées, alvéole, fond du trou).
// Une commande qui ferait tomber une tige, plier le bras ou entrer en collision est refusée, avec la page du manuel.
//
// Repère de l'avance (pied du mât à y = 0, axe de forage en x = 0, z = FEED.AX). Chaque objet (tige, marteau) est
// décrit par la hauteur y de son bas (face du manchon d'une tige, face du taillant du marteau) ; son épaulement
// supérieur est à y + L, son filet mâle de y + L à y + L + PIN (le filet mâle est en haut : le train tenu par la
// plaque présente son filet mâle, p. 202, étape 11 ; la tête a un raccord d'usure à manchon). Un joint engagé à la
// fraction e (0 : début du filet, 1 : serré) met le bas de l'objet du dessus à PIN·(1 − e) au-dessus de l'épaulement
// de celui du dessous.
import * as THREE from 'three';
import { FEED } from '../models/du311-std/feed.js';
import { feedToMachine as fm } from '../models/du311-std/machine.js';
import { CENT, SLIP } from '../models/du311-std/parts/_feedcent.js';
import { carouselAngle, CLAMP_STROKE, HAMMER_STOW } from '../sim/du311-std.js';

const DEG = Math.PI / 180;
const IN = 0.0254;
const PI_M = 0.3048;
const RAD = (2 * Math.PI) / 60; // tr/min → rad/s
const N = 17;
const PAS = (2 * Math.PI) / N;
const C = FEED.car;

export const TIGE = { L: 72 * IN, r: 1.75 * IN, masse: 30 };
// Marteau et taillant : face du taillant à y = 0 ; taillant Ø 120 mm, corps Ø 100 mm, embout supérieur à méplats.
export const MARTEAU = { L: 1.1, r: 0.05, bit: 0.06, bitL: 0.1, sub: 0.25, masse: 48 };
const SECTIONS = [[0, MARTEAU.bitL, MARTEAU.bit], [MARTEAU.bitL, MARTEAU.L - MARTEAU.sub, MARTEAU.r], [MARTEAU.L - MARTEAU.sub, MARTEAU.L, TIGE.r]];
export const PIN = 0.05; // longueur du filet mâle
const EMBOUT = 0.25; // embout supérieur (méplats) d'une tige
const TOURS = 3; // tours de filet du début de l'engagement au serrage
const RUPT = 15 * DEG; // rotation inverse qui casse un joint serré
// Plaque coulissante de 1 1/4 po posée sur le caisson du centreur.
export const PLAQUE = { bas: CENT.top, haut: CENT.top + SLIP.T };
// Haut (épaulement) du train posé sur la plaque engagée : le filet mâle finit 5 mm sous la rampe du carrousel, la
// tige amenée par le bras passe au-dessus. Les méplats (90 mm) laissent au train 58 mm de jeu vertical dans la plaque.
// En fin de course, la tête est 2,5 mm sous cette hauteur (« relever jusqu'à ce que les méplats soient alignés »,
// p. 200, étape 1) : le train posé sur la plaque y pend au-dessus du fond du trou, la plaque porte son poids.
const RAMPE = C.y0 + 0.0375; // dessus de la rampe du carrousel : bas d'une tige rangée
export const JOINT = RAMPE - 0.005 - PIN;
export const FENETRE = 0.058;
const MEP = { haut: JOINT - PLAQUE.haut, bas: JOINT + FENETRE - PLAQUE.bas }; // méplats sous l'épaulement
const SAVER = FEED.tdY - 0.37; // face du raccord d'usure de la tête à course nulle
const BRAS = FEED.clamp.arms;
const BRAS_HAUT = Math.max(...BRAS) + 0.06; // dessus des pinces du haut, avec jeu
const GUIDE = { bande: [-0.011, 0.046], r0: 0.0452, max: 0.0658, v: 0.06, guide: 0.0058 };
const POUCE_MAX = 100 * DEG;
const V_POUCE = 0.8; // fraction d'ouverture par seconde
const SERRE = 0.03; // pinces serrées sous 3 % d'ouverture
const OUVERT = 0.45; // pinces ouvertes au-delà de 45 % : la tige entre ou sort de la fourche
export const STAGE2 = -0.06; // course : tête proche de la position haute (indicateur STAGE 2)
const STAGE1 = 0.06; // bas de la tige tenue par la tête jusqu'à 6 cm au-dessus de la rampe : indicateur STAGE 1
const COLLET = 0.25; // m : collier de roche qui guide le taillant (p. 233, étape 9)
export const ROP = 0.01; // m/s : pénétration d'un marteau fond-de-trou (ordre de grandeur)
const LEVE = 0.004; // levée qui retire le poids de la plaque (p. 202, étape 14)
const RPM_MAX = 70; // p. 95 et 181
const RPM_VISSAGE = 60;
const V_VISSAGE = 0.04, V_DEVISSAGE = 0.02, V_RECUL = 0.02, T_RECUL = 2;
const BIT_LOAD = 8000; // N
const COUPLE = { libre: 300, forage: 600, parMetre: 60, cale: 4000 }; // N·m (estimés)

const TROU = new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 1 });
const DEBLAIS = new THREE.MeshStandardMaterial({ color: 0x8a8173, roughness: 1 });

/** Section à méplats (deux plats parallèles de largeur l) extrudée le long de Y, de y0 à y1. */
function meplats(S, r, l, y0, y1, mat) {
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    pts.push([Math.max(-l / 2, Math.min(l / 2, Math.cos(a) * r)), Math.sin(a) * r]);
  }
  const m = S.extrude(pts, y1 - y0, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = (y0 + y1) / 2;
  return m;
}

/** Tige : manchon (filet femelle) en bas, tube, embout supérieur à méplats, filet mâle en haut. */
function maillageTige(S) {
  const { L, r } = TIGE;
  const m0 = L - MEP.bas, m1 = L - MEP.haut;
  return S.group(
    S.at(S.cyl(r, 0.12, 'steel', { seg: 24 }), [0, 0.06, 0]),
    S.at(S.cyl(r * 0.99, L - 0.12 - EMBOUT, 'charcoal', { seg: 24 }), [0, 0.12 + (L - 0.12 - EMBOUT) / 2, 0]),
    S.at(S.cyl(r, m0 - (L - EMBOUT), 'steel', { seg: 24 }), [0, (L - EMBOUT + m0) / 2, 0]),
    meplats(S, r, 0.074, m0, m1, 'steel'),
    S.at(S.cyl(r, L - m1, 'steel', { seg: 24 }), [0, (m1 + L) / 2, 0]),
    S.at(S.cyl(0.033, PIN, 'steel', { r2: 0.026, seg: 16 }), [0, L + PIN / 2, 0]),
  );
}

/** Marteau fond-de-trou et taillant à boutons. */
function maillageMarteau(S) {
  const { L, r, bit, bitL, sub } = MARTEAU;
  const m0 = L - MEP.bas, m1 = L - MEP.haut;
  return S.group(
    S.at(S.cyl(bit, bitL, 'steel', { seg: 28 }), [0, bitL / 2, 0]),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2, rr = i % 3 === 0 ? bit * 0.35 : bit * 0.72;
      return S.at(S.cyl(0.007, 0.01, 'darkSteel', { seg: 8 }), [Math.cos(a) * rr, -0.003, Math.sin(a) * rr]);
    }),
    S.at(S.cyl(r, L - sub - bitL, 'darkSteel', { seg: 28 }), [0, bitL + (L - sub - bitL) / 2, 0]),
    S.at(S.cyl(TIGE.r, m0 - (L - sub), 'steel', { seg: 24 }), [0, (L - sub + m0) / 2, 0]),
    meplats(S, TIGE.r, 0.074, m0, m1, 'steel'),
    S.at(S.cyl(TIGE.r, L - m1, 'steel', { seg: 24 }), [0, (m1 + L) / 2, 0]),
    S.at(S.cyl(0.033, PIN, 'steel', { r2: 0.026, seg: 16 }), [0, L + PIN / 2, 0]),
  );
}

/** Alvéole k au repos du carrousel (repère de l'avance). */
const pocheXZ = (k) => {
  const a = FEED.pocketA0 + k * PAS;
  return [C.x + C.rp * Math.cos(a), C.z - C.rp * Math.sin(a)];
};

/**
 * @param o.rig, o.root (racine du modèle), o.scene, o.S (formes), o.plant
 * @param o.hSol (x, z) → hauteur du sol (monde)
 * @param o.emit (événement) ; o.dire (texte) ; o.t2 (fr, en) → texte dans la langue affichée
 */
export function creerTrain({ rig, root, scene, S, plant, hSol = () => 0, emit = () => {}, dire = () => {}, t2 = (fr) => fr }) {
  const v = (b) => rig.get(b);
  const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _r = new THREE.Matrix4(), _J = new THREE.Matrix4();
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const _mE = new THREE.Matrix4(), _mC = new THREE.Matrix4(), _mK = new THREE.Matrix4();

  // ---------------------------------------------------------------- objets
  const items = [];
  for (let k = 0; k < N; k++) {
    const mesh = maillageTige(S);
    mesh.name = `tige ${k + 1}`;
    items.push({ id: k + 1, kind: 'tige', mesh, L: TIGE.L, m: TIGE.masse, lieu: 'poche', k, y: RAMPE, ang: 0, bas: null });
  }
  const marteau = { id: 0, kind: 'marteau', mesh: maillageMarteau(S), L: MARTEAU.L, m: MARTEAU.masse, lieu: 'axe', y: HAMMER_STOW, ang: 0, bas: null };
  marteau.mesh.name = 'marteau fond-de-trou';
  items.push(marteau);
  for (const it of items) {
    it.mesh.matrixAutoUpdate = false;
    it.mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    root.add(it.mesh);
  }

  const E = {
    axe: [marteau],   // objets sur l'axe de forage, du bas vers le haut
    td: null,         // joint de la tête : { item, eng, casse, rupt, quart }
    pince: null,      // objet dans la fourche du bras (pinces fermées autour)
    o: 0,             // ouverture des pinces du bras (0 serrées, 1 grandes ouvertes)
    c: GUIDE.guide,   // ouverture des mâchoires du guide-mèche (m, de chaque côté)
    plaqueSur: null,  // objet tenu par la plaque engagée sur ses méplats
    plaqueBute: false,
    spline: false,    // piston cannelé engagé
    trou: null,       // { sol, fond, collet, groupe, x, z }
    trous: [],
    rpm: 0, percussion: false, taux: 0, pression: 0,
    carCible: 0, recul: 0, lockPrec: false, finCourse: false, indexPrec: 0, quartFaute: false,
    surFond: false, refus: new Map(), fautes: new Set(), vitesse: 1, rocDur: 1, eauBasse: false,
    masses: [],
  };

  const haut = (it) => it.y + it.L;
  const pointe = (it) => it.y + it.L + PIN;
  const transfert = () => (((Math.round(-v('carousel') / PAS)) % N) + N) % N;
  const indexe = () => Math.abs(v('carousel') - carouselAngle(Math.round(-v('carousel') / PAS))) < 0.004;
  const pleine = (k) => items.some((it) => it.lieu === 'poche' && it.k === k);
  const brasAxe = () => Math.abs(v('clamp')) < 2e-3;
  const brasCarrousel = () => Math.abs(v('clamp') - CLAMP_STROKE) < 2e-3;
  const presAxe = () => Math.abs(v('clamp')) < Math.abs(CLAMP_STROKE) * 0.6;
  const serre = () => E.o < SERRE;
  const ouvert = () => E.o >= OUVERT;
  const dansZoneBras = (it) => it.y < BRAS[1] + 0.06 && pointe(it) > BRAS[0] - 0.06;

  /** Objets liés à la tête par leurs filets, du haut vers le bas. */
  function chaine() {
    if (!E.td) return [];
    const out = [E.td.item];
    for (let i = E.axe.indexOf(E.td.item); i > 0 && E.axe[i].bas; i--) out.push(E.axe[i - 1]);
    return out;
  }
  /** Joint k de la chaîne : 0 = tête ↔ ch[0], k = ch[k-1] ↔ ch[k]. */
  const joint = (ch, k) => (k === 0 ? E.td : ch[k - 1].bas);
  /** Place la chaîne d'après la course f de la tête. */
  function poserChaine(f, ch = chaine()) {
    if (!ch.length) return;
    let top = SAVER + f - (1 - E.td.eng) * PIN;
    for (let k = 0; k < ch.length; k++) {
      const it = ch[k];
      it.y = top - it.L;
      if (k + 1 < ch.length) top = it.y - (1 - it.bas.eng) * PIN;
    }
  }
  const tenuRot = (it) => it === E.plaqueSur || (it === E.pince && serre());

  // ---------------------------------------------------------------- sol et trou
  /** Hauteur (repère de l'avance) où l'axe de forage coupe le sol ; -Infinity si l'axe n'est pas tourné vers le sol. */
  function solAxe() {
    // seule la matrice de la racine sert (le reste vient du rig) : pas de parcours de toute la machine
    root.updateWorldMatrix(true, false);
    rig.computeJ();
    _J.multiplyMatrices(root.matrixWorld, rig.bodyMatrix('ext', _m));
    _a.set(...fm([0, 0, FEED.AX])).applyMatrix4(_J);
    _b.set(...fm([0, 1, FEED.AX])).applyMatrix4(_J);
    const dy = _b.y - _a.y;
    if (dy < 0.5) return -Infinity;
    let y = -_a.y / dy;
    for (let i = 0; i < 3; i++) y = (hSol(_a.x + y * (_b.x - _a.x), _a.z + y * (_b.z - _a.z)) - _a.y) / dy;
    return y;
  }
  let solCache = null;
  const fondEff = () => (E.trou ? E.trou.fond : (solCache ??= solAxe()));

  /** Point de l'axe de forage à la hauteur y du repère de l'avance (monde). */
  function pointAxe(y, out = new THREE.Vector3()) {
    root.updateWorldMatrix(true, false);
    rig.computeJ();
    _J.multiplyMatrices(root.matrixWorld, rig.bodyMatrix('ext', _m));
    return out.set(...fm([0, y, FEED.AX])).applyMatrix4(_J);
  }
  /** Le trou en cours reste celui de l'axe tant que le marteau y est ; marteau sorti et mât déplacé : nouveau trou. */
  function suivreTrou() {
    if (!E.trou || marteau.y < E.trou.sol + 0.005) return;
    const p = pointAxe(E.trou.sol, _a);
    if (Math.hypot(p.x - E.trou.x, p.z - E.trou.z) > 0.03) E.trou = null;
  }

  function ouvrirTrou(sol) {
    const p = pointAxe(sol);
    const y = hSol(p.x, p.z);
    const bouche = S.at(S.cyl(MARTEAU.bit + 0.012, 0.006, TROU, { seg: 28 }), [p.x, y + 0.002, p.z]);
    const tas = S.at(S.cyl(MARTEAU.bit + 0.014, 0.03, DEBLAIS, { r2: MARTEAU.bit + 0.012, seg: 28 }), [p.x, y + 0.004, p.z]);
    tas.scale.set(1, 0.05, 1);
    const groupe = S.group(bouche, tas);
    groupe.name = `trou ${E.trous.length + 1}`;
    groupe.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
    scene.add(groupe);
    E.trou = { sol, fond: sol, collet: false, groupe, tas, x: p.x, z: p.z };
    E.trous.push(E.trou);
  }
  const profondeur = () => (E.trou ? Math.max(0, E.trou.sol - E.trou.fond) : 0);

  // ---------------------------------------------------------------- refus (un message par appui)
  const actifs = new Set();
  function refuser(cle, fr, en, evt) {
    actifs.add(cle);
    if (E.refus.has(cle)) return;
    const msg = t2(fr, en);
    E.refus.set(cle, msg);
    dire(msg);
    emit({ type: 'verrou', msg, cle });
    if (evt) emit({ type: evt });
  }

  // ---------------------------------------------------------------- rotation et filets
  /**
   * Rotation de la tête de da (rad, positif vers l'avant : sens horaire vu de dessus, sens du forage).
   * Le couple passe par les joints entre la tête et le premier objet tenu en rotation (plaque, pinces serrées) :
   * vers l'avant, le premier joint non serré se visse ; vers l'arrière, le premier joint desserré se dévisse, sinon le
   * premier joint candidat casse (15°). Le piston cannelé bloque le joint de la tête. Sans objet tenu, tout tourne.
   * Retourne { da (rotation de la broche), df (déplacement imposé par le filet), cale }.
   */
  function tourner(da, manuel) {
    const ch = chaine();
    if (!ch.length || !da) return { da, df: 0 };
    const avec = (k, a) => { for (let i = 0; i < k; i++) ch[i].ang -= a; }; // objets au-dessus du joint k : avec la tête
    let h = ch.findIndex(tenuRot);
    // taillant au fond : le frottement sur la roche retient le train, la rotation du forage serre un joint lâche (p. 203)
    const fond = h < 0 && da > 0 && E.surFond && ch[ch.length - 1] === marteau;
    if (fond) h = ch.length - 1;
    if (h < 0) { avec(ch.length, da); return { da, df: 0 }; }
    if (da > 0) {
      let k = -1;
      for (let i = 0; i <= h; i++) { if (i === 0 && E.spline) continue; if (joint(ch, i).eng < 1) { k = i; break; } }
      if (k < 0 && fond) { avec(ch.length, da); return { da, df: 0 }; }
      if (k < 0) return { da: 0, df: 0, cale: true };
      const J = joint(ch, k);
      const d = Math.min(1 - J.eng, da / (2 * Math.PI * TOURS));
      J.eng += d; J.rupt = 0;
      if (J.eng >= 1 - 1e-9) {
        J.eng = 1; J.casse = false; J.quart = 0;
        emit({ type: 'serre', joint: k === 0 ? 'tete' : 'train', item: ch[Math.min(k, ch.length - 1)].id });
      }
      const a = d * 2 * Math.PI * TOURS;
      avec(k, a);
      return { da: a, df: -PIN * d };
    }
    const a = -da;
    const cand = [];
    for (let i = 0; i <= h; i++) if (!(i === 0 && E.spline)) cand.push(i);
    if (!cand.length) return { da: 0, df: 0, cale: true };
    const lache = cand.find((i) => joint(ch, i).casse || joint(ch, i).eng < 1);
    if (lache !== undefined) {
      const J = joint(ch, lache);
      const d = Math.min(J.eng, a / (2 * Math.PI * TOURS));
      J.eng -= d;
      const ad = d * 2 * Math.PI * TOURS;
      J.quart = (J.quart || 0) + ad;
      // procédure de désaccouplement : rotation inverse de 60 à 90°, pas plus d'un quart de tour (p. 205, étape 5)
      if (lache === 0 && manuel && E.plaqueSur && J.quart > 100 * DEG && !E.quartFaute) { E.quartFaute = true; emit({ type: 'quart-tour' }); }
      avec(lache, -ad);
      if (J.eng <= 1e-9) separer(ch, lache);
      return { da: -ad, df: PIN * d };
    }
    const k = cand[0];
    const J = joint(ch, k);
    J.rupt = (J.rupt || 0) + a;
    avec(k, -a);
    if (J.rupt >= RUPT) { J.casse = true; J.quart = J.rupt; emit({ type: 'casse', joint: k === 0 ? 'tete' : 'train', item: ch[Math.min(k, ch.length - 1)].id }); }
    return { da: -a, df: 0 };
  }

  function separer(ch, k) {
    if (k === 0) {
      emit({ type: 'separe', joint: 'tete', item: E.td.item.id });
      E.td = null;
    } else {
      emit({ type: 'separe', joint: 'train', item: ch[k - 1].id });
      ch[k - 1].bas = null;
    }
  }

  // ---------------------------------------------------------------- limites de la tête
  function limites(f0, ch = chaine()) {
    const fb = rig.bodies.get('feed');
    const L = { lo: fb.min, hi: fb.max, rLo: 'course', rHi: 'course', sous: null };
    const plancher = (f, r, it = null) => { if (f > L.lo) { L.lo = f; L.rLo = r; L.sous = it; } };
    const plafond = (f, r) => { if (f < L.hi) { L.hi = f; L.rHi = r; } };
    const bas = ch.length ? ch[ch.length - 1] : null;
    const yBas = bas ? bas.y : SAVER + f0;
    const iBas = bas ? E.axe.indexOf(bas) : E.axe.length;
    const dessous = iBas > 0 ? E.axe[iBas - 1] : null;
    if (dessous) plancher(f0 + pointe(dessous) - yBas, 'contact', dessous);
    if (presAxe()) plancher(BRAS_HAUT - SAVER, 'bras');
    for (const it of ch) {
      if (it === E.plaqueSur) { plancher(f0 + JOINT - haut(it), 'plaque'); plafond(f0 + JOINT + FENETRE - haut(it), 'plaque-haut'); }
      if (it === E.pince && serre()) { plancher(f0, 'pinces'); plafond(f0, 'pinces'); }
      if (it.kind === 'marteau') {
        const fond = fondEff();
        if (fond > -Infinity) plancher(f0 + fond - it.y, 'fond');
        plafond(f0 + HAMMER_STOW - it.y, 'racleurs');
        for (const [y0, y1, r] of SECTIONS) {
          if (r <= GUIDE.r0 + E.c + 1e-4) continue;
          const a = it.y + y0, b = it.y + y1;
          if (b <= GUIDE.bande[0] + 1e-4) plafond(f0 + GUIDE.bande[0] - b, 'guide');
          else if (a >= GUIDE.bande[1] - 1e-4) plancher(f0 + GUIDE.bande[1] - a, 'guide');
        }
      }
    }
    if (!E.plaqueSur && v('slip') < 0.05 && yBas >= PLAQUE.haut - 1e-4) plancher(f0 + PLAQUE.haut - yBas, 'plaque-fermee');
    if (L.lo > L.hi) L.hi = L.lo = Math.min(Math.max(f0, L.lo), L.hi);
    return L;
  }

  // ---------------------------------------------------------------- objets à la hauteur de la plaque et du guide
  const aLaPlaque = () => E.axe.find((it) => it.y < PLAQUE.haut && haut(it) > PLAQUE.bas) || null;
  const meplatsAlignes = (it) => it && haut(it) >= JOINT - 1e-4 && haut(it) <= JOINT + FENETRE + 1e-4;
  /** Ouverture minimale des mâchoires du guide-mèche (contact avec la section dans la bande). */
  function guideMin() {
    let c = 0;
    for (const it of E.axe) {
      const secs = it.kind === 'marteau' ? SECTIONS : [[0, it.L, TIGE.r]];
      for (const [y0, y1, r] of secs) {
        if (it.y + y1 > GUIDE.bande[0] && it.y + y0 < GUIDE.bande[1]) c = Math.max(c, r - GUIDE.r0);
      }
    }
    return c;
  }

  // ---------------------------------------------------------------- commandes → demandes au circuit
  let cmdCour = {};
  /**
   * cmd : { avance (-1..1, + vers l'avant), rotation (-1..1, + vers l'avant), vissage (+1 Makeup, -1 Breakout),
   *         plaque (+1 Slip In, -1 Slip Out), guide (+1 Centralizer In, -1 Out), bras (+1 Arm In, -1 Arm Out),
   *         pinces (+1 Clamp Close, -1 Clamp Open), carrousel (+1 Rotate In, -1 Rotate Out) }
   * s : état de la console ERIS ; ok : circuit hydraulique disponible.
   */
  function preparer(dt, cmd, s, ok) {
    cmdCour = cmd;
    // un refus reste affiché tant que la commande refusée est maintenue (un message par appui)
    for (const cle of [...E.refus.keys()]) if (!actifs.has(cle)) E.refus.delete(cle);
    actifs.clear();
    const dem = [];
    solCache = null;
    suivreTrou();
    const ch = chaine();
    const auFond = E.surFond;
    // ---- verrouillage de la foreuse (p. 145) : avance et rotation automatiques ; recul de 2 s quand il tombe
    if (E.lockPrec && !s.lock && (ch.some((it) => it.kind === 'marteau') && E.trou && (marteau.y - E.trou.fond) < 0.06)) {
      E.recul = T_RECUL;
      emit({ type: 'recul' });
    }
    E.lockPrec = s.lock;
    if (!s.lock) E.finCourse = false;
    if (!ok) { E.recul = 0; return dem; }
    let rpm = 0, feed = null, manuel = false;
    if (E.recul > 0) {
      feed = { fn: 'feed', v: V_RECUL };
    } else if (s.lock) {
      rpm = RPM_MAX * Math.max(0.15, s.rotationVitesse / 100);
      feed = { fn: 'feed', s: -(0.25 + 0.5 * s.pulldown / 100), ext: auFond ? BIT_LOAD : 0 };
    } else if (cmd.vissage > 0) {
      rpm = RPM_VISSAGE * cmd.vissage;
      feed = { fn: 'feed', v: -V_VISSAGE };
    } else if (cmd.vissage < 0) {
      rpm = -RPM_VISSAGE * -cmd.vissage;
      feed = { fn: 'feed', v: V_DEVISSAGE };
    } else {
      if (cmd.rotation) { rpm = RPM_MAX * cmd.rotation; manuel = cmd.rotation < 0; }
      if (cmd.avance) feed = { fn: 'feed', s: -cmd.avance * (s.manual || s.accrafeed ? 0.6 : 1), ext: cmd.avance > 0 && auFond ? BIT_LOAD * (0.3 + 0.7 * s.pulldown / 100) : 0 };
    }
    E.manuelInverse = manuel;
    // rotation vers l'avant interdite avec le piston cannelé engagé (p. 203)
    if (rpm > 0 && E.spline) {
      refuser('cannelure', 'Piston cannelé engagé : ne jamais tourner vers l’avant (p. 203). Le désengager d’abord.',
        'Spline piston engaged: never rotate forward (p. 203). Disengage it first.', 'cannelure-avant');
      rpm = 0;
    }
    if (rpm) {
      const couple = s.lock || (cmd.rotation > 0 && auFond) ? COUPLE.forage + COUPLE.parMetre * profondeur() : COUPLE.libre;
      dem.push({ fn: 'spin', v: -rpm * RAD, ext: couple });
    }
    if (feed) dem.push(feed);

    // ---- plaque coulissante
    if (cmd.plaque > 0) {
      if (Math.abs(E.rpm) > 1 || rpm) refuser('plaque-rot', 'Arrêter la rotation avant d’engager la plaque coulissante (p. 200, étape 2).', 'Stop rotation before engaging the slip plate (p. 200, step 2).');
      else { const d = plant.toward('slip', 0); if (d) dem.push(d); }
    } else if (cmd.plaque < 0 && v('slip') < rig.bodies.get('slip').max) {
      const X = E.plaqueSur;
      const lieAuTd = X && chaine().includes(X);
      const tenuBras = X && (segmentDe(X).includes(E.pince) && serre());
      if (X && !lieAuTd && !tenuBras && !surFondSeg(segmentDe(X))) {
        refuser('chute', 'Le train tomberait dans le trou : visser d’abord la tête sur le train (p. 207, étapes 16 et 17).', 'The string would drop into the hole: make up the top drive on it first (p. 207, steps 16-17).', 'chute');
      } else if (X && lieAuTd && haut(X) < JOINT + LEVE && !surFondSeg(segmentDe(X))) {
        refuser('chargee', 'Retirer d’abord le poids de la plaque : avance en marche arrière, un peu (p. 202, étape 14).', 'Lift the weight off the slip plate first: feed reverse a little (p. 202, step 14).', 'plaque-chargee');
      } else { const d = plant.toward('slip', rig.bodies.get('slip').max); if (d) dem.push(d); }
    }

    // ---- bras de tiges
    if (cmd.bras > 0 && v('clamp') < 0) {
      const R = E.pince && E.pince.lieu === 'bras' ? E.pince : null;
      const haute = E.axe.length ? E.axe[E.axe.length - 1] : null;
      if (SAVER + v('feed') < BRAS_HAUT && !R) refuser('bras-td', 'Tête trop basse : la remonter au-dessus des bras avant de les amener sur l’axe.', 'Top drive too low: raise it above the arms before bringing them to the axis.');
      else if (R && SAVER + v('feed') < pointe(R) + 0.005) refuser('stage2', 'Remonter la tête jusqu’à STAGE 2 avant d’amener la tige sur l’axe (p. 201, étape 6).', 'Raise the top drive to STAGE 2 before bringing the rod to the axis (p. 201, step 6).');
      else if (R && haute && pointe(haute) > R.y - 0.002) refuser('axe-encombre', 'Axe de forage encombré : le train dépasse sous la tige (méplats sur la plaque, p. 200, étape 1).', 'Drill axis obstructed: the string sticks up under the rod (flats on the slip plate, p. 200, step 1).');
      else if (!R && !ouvert() && E.axe.some(dansZoneBras)) refuser('bras-ouvrir', 'Ouvrir complètement les pinces avant d’amener le bras sur la tige (p. 206, étape 10).', 'Open the clamp fully before bringing the arm to the rod (p. 206, step 10).');
      else if (R && !serre()) refuser('bras-guide', 'Serrer les pinces sur la tige avant de déplacer le bras (p. 201, étape 7).', 'Close the clamp on the rod before moving the arm (p. 201, step 7).');
      else { const d = plant.toward('clamp', 0); if (d) dem.push(d); }
    } else if (cmd.bras < 0 && v('clamp') > CLAMP_STROKE) {
      const X = E.pince;
      const lie = X && X.lieu === 'axe' && (chaine().includes(X) || X.bas || E.axe[E.axe.indexOf(X) + 1]?.bas);
      const k = transfert();
      if (X && lie && !ouvert()) refuser('bras-lie', 'Tige encore vissée : ouvrir complètement les pinces, ou la dévisser d’abord (p. 202, étape 13 ; p. 207, étape 14).', 'Rod still made up: open the clamp fully, or break it out first (p. 202, step 13; p. 207, step 14).');
      else if (X && !lie && !serre()) refuser('bras-guide', 'Serrer les pinces sur la tige avant de déplacer le bras (p. 207, étape 13).', 'Close the clamp on the rod before moving the arm (p. 207, step 13).');
      else if (X && !lie && (X.y < RAMPE - 0.002 || X.y > RAMPE + STAGE1)) refuser('stage1', 'Hauteur de la tige : la placer au niveau du carrousel (STAGE 1) avant de la ranger (p. 207, étape 12).', 'Rod height: bring it level with the carousel (STAGE 1) before storing it (p. 207, step 12).');
      else if (X && !lie && (pleine(k) || !indexe())) refuser('alveole', 'Alvéole du carrousel occupée : tourner le carrousel vers l’extérieur jusqu’à une alvéole vide (p. 207, étape 15).', 'Carousel slot occupied: rotate the carousel out to an empty slot (p. 207, step 15).');
      else if (!X && !ouvert() && (pleine(k) || !indexe())) refuser('fourche', 'Ouvrir les pinces : la fourche fermée ne peut pas entrer dans l’alvéole occupée.', 'Open the clamp: the closed fork cannot enter the occupied slot.');
      else { const d = plant.toward('clamp', CLAMP_STROKE); if (d) dem.push(d); }
    }

    // ---- carrousel : un appui = une alvéole (Rotate In : tige suivante ; Rotate Out : alvéole précédente)
    if (cmd.carrousel && cmd.carrousel !== E.indexPrec) {
      if (Math.abs(v('clamp')) > Math.abs(CLAMP_STROKE) * 0.05 && !brasCarrousel()) refuser('car-bras', 'Bras en mouvement : attendre qu’il soit sur l’axe ou dans le carrousel.', 'Arm moving: wait until it is on the axis or in the carousel.');
      else if (brasCarrousel() && !ouvert()) refuser('car-pinces', 'Ouvrir complètement les pinces du bras avant de tourner le carrousel (p. 202, étape 13).', 'Open the arm clamp fully before rotating the carousel (p. 202, step 13).');
      else {
        const k = Math.round(-E.carCible / PAS) + cmd.carrousel;
        E.carCible = carouselAngle(k);
      }
    }
    E.indexPrec = cmd.carrousel || 0;
    if (Math.abs(E.carCible - v('carousel')) > 1e-6) { const d = plant.toward('carousel', E.carCible); if (d) dem.push(d); }

    return dem;
  }

  /** Segment (objets liés par leurs filets) qui contient it, du bas vers le haut. */
  function segmentDe(it) {
    let i = E.axe.indexOf(it);
    if (i < 0) return [it];
    while (i > 0 && E.axe[i].bas) i--;
    const out = [E.axe[i]];
    while (i + 1 < E.axe.length && E.axe[i + 1].bas) out.push(E.axe[++i]);
    return out;
  }
  const surFondSeg = (seg) => seg[0].kind === 'marteau' && E.trou && seg[0].y - E.trou.fond < 0.002;

  // ---------------------------------------------------------------- application d'un pas
  function appliquer(res, dt, s, ok) {
    const cmd = cmdCour;
    let bouge = false;
    // ---- rotation
    const rs = res.get('spin');
    let tour = { da: 0, df: 0 };
    if (rs?.qdot) {
      const daCmd = -rs.qdot * dt; // > 0 vers l'avant
      tour = tourner(daCmd, E.manuelInverse);
      if (tour.cale && !cmd.vissage) {
        refuser('cale', 'Rotation calée : joint serré et objet tenu (plaque ou pinces). Vérifier la plaque, les pinces et le piston cannelé.',
          'Rotation stalled: tight joint and a held part (plate or clamp). Check the plate, the clamp and the spline piston.');
      }
      if (tour.da) { rig.set('spin', v('spin') - tour.da); bouge = true; }
    }
    E.rpm = dt > 0 ? (tour.da / dt) / RAD : 0;
    E.pression = tour.cale ? 1 : 0;

    // ---- avance
    const f0 = v('feed');
    const ch = chaine();
    const lim = limites(f0, ch);
    let f1 = f0;
    if (tour.df) f1 = Math.min(rig.bodies.get('feed').max, Math.max(rig.bodies.get('feed').min, f0 + tour.df));
    else if (res.get('feed')?.qdot) f1 = Math.min(lim.hi, Math.max(lim.lo, f0 + res.get('feed').qdot * dt));
    if (f1 !== f0) { rig.set('feed', f1); bouge = true; }
    poserChaine(v('feed'), ch);
    const contre = res.get('feed')?.qdot < 0 && v('feed') <= lim.lo + 1e-6 ? lim.rLo : '';
    const libre = !cmd.vissage && !tour.df; // avance commandée seule (le vissage impose la course par le filet)
    if (libre && contre === 'bras') refuser('td-bras', 'Tête bloquée : écarter le bras de tiges de l’axe avant de descendre.', 'Top drive blocked: swing the rod arm away from the axis before lowering.');
    if (libre && contre === 'pinces') refuser('td-pinces', 'Tige serrée par les pinces du bras : les desserrer légèrement pour la descendre (p. 202, étape 10).', 'Rod held by the arm clamp: loosen it slightly to lower it (p. 202, step 10).');
    if (libre && contre === 'plaque') refuser('td-plaque', 'Train posé sur la plaque coulissante : elle porte le poids.', 'String resting on the slip plate: it carries the weight.');
    if (libre && contre === 'guide') refuser('td-guide', 'Mâchoires du guide-mèche fermées : le taillant ne passe pas.', 'Centralizer jaws closed: the bit cannot pass.');
    if (res.get('feed')?.qdot > 0 && v('feed') >= lim.hi - 1e-6 && lim.rHi === 'racleurs' && ch.length) refuser('racleurs', 'Marteau rangé : le taillant est sous les racleurs du centreur.', 'Hammer stored: the bit is under the centralizer wipers.');

    // ---- début de vissage au contact (Makeup ou rotation vers l'avant) : l'objet du dessous doit être tenu
    if (contre === 'contact' && lim.sous && (cmd.vissage > 0 || cmd.rotation > 0)) {
      const sous = lim.sous;
      if (tenuRot(sous) || segmentDe(sous).some(tenuRot)) {
        if (ch.length) ch[ch.length - 1].bas = { eng: 1e-3, casse: false, rupt: 0, quart: 0 };
        else E.td = { item: sous, eng: 1e-3, casse: false, rupt: 0, quart: 0 };
        if (!ch.length && E.spline) E.spline = false;
        emit({ type: 'engage', item: sous.id });
      } else refuser('vis-libre', 'Objet du dessous libre en rotation : fermer la plaque sur ses méplats ou serrer les pinces avant de visser.', 'Part below free to turn: close the slip plate on its flats or clamp it before making up.');
    } else if (contre === 'contact' && !cmd.vissage && !s.lock) refuser('contact', 'Contact des filets : passer en Mise en place (Makeup) pour visser (p. 201, étape 9).', 'Threads in contact: use Makeup to screw them together (p. 201, step 9).');

    // ---- piston cannelé (p. 205, étape 6) : s'engage dans les cannelures de l'objet vissé à la tête
    const sp = !!s.spline && !!E.td && E.td.eng > 0.8;
    if (sp !== E.spline) { E.spline = sp; emit({ type: sp ? 'cannelure' : 'cannelure-off' }); }

    // ---- plaque coulissante
    const rsl = res.get('slip');
    if (rsl?.qdot) {
      const s0 = v('slip');
      let s1 = plant.step('slip', rsl.qdot, dt, rsl.qdot < 0 ? 0 : rig.bodies.get('slip').max);
      const X = aLaPlaque();
      E.plaqueBute = false;
      if (rsl.qdot < 0 && X && !meplatsAlignes(X)) { if (s1 < 0.05) { s1 = Math.min(s0, Math.max(s1, 0.05)); E.plaqueBute = true; } }
      rig.set('slip', s1);
      if (s1 < 0.045 && X && meplatsAlignes(X) && E.plaqueSur !== X) { E.plaqueSur = X; emit({ type: 'plaque', item: X.id }); }
      if (s1 >= 0.045 && E.plaqueSur) { emit({ type: 'plaque-libre', item: E.plaqueSur.id }); E.plaqueSur = null; }
      bouge = true;
    }
    if (E.plaqueBute && cmd.plaque > 0) refuser('plaque-bute', 'La plaque bute sur la tige : aligner les méplats sur la plaque (p. 200, étape 1).', 'The plate bears on the rod: align the flats with the plate (p. 200, step 1).');

    // ---- mâchoires du guide-mèche (cinématique, pompe en marche)
    if (ok && cmd.guide) {
      const c1 = Math.min(GUIDE.max, Math.max(guideMin(), E.c - cmd.guide * GUIDE.v * dt));
      if (c1 !== E.c) { E.c = c1; bouge = true; }
    }

    // ---- bras
    const rcl = res.get('clamp');
    if (rcl?.qdot) {
      const g0 = v('clamp');
      const tgt = rcl.qdot > 0 ? 0 : CLAMP_STROKE;
      const X = E.pince;
      // tige libre serrée qui quitte l'axe : elle suit le bras
      if (X && X.lieu === 'axe' && rcl.qdot < 0 && serre()) { E.axe.splice(E.axe.indexOf(X), 1); X.lieu = 'bras'; }
      // fourche ouverte qui quitte une tige vissée
      if (X && X.lieu === 'axe' && rcl.qdot < 0 && ouvert()) E.pince = null;
      rig.set('clamp', plant.step('clamp', rcl.qdot, dt, tgt));
      if (v('clamp') !== g0) bouge = true;
      // tige amenée sur l'axe : elle rejoint la colonne de l'axe
      if (brasAxe() && E.pince && E.pince.lieu === 'bras') {
        const R = E.pince;
        R.lieu = 'axe';
        const i = E.axe.findIndex((it) => it.y > R.y);
        E.axe.splice(i < 0 ? E.axe.length : i, 0, R);
        emit({ type: 'tige-axe', item: R.id });
      }
    }

    // ---- pinces du bras (cinématique)
    if (ok && cmd.pinces) {
      let o1 = Math.min(1, Math.max(0, E.o - cmd.pinces * V_POUCE * dt));
      const X = E.pince;
      if (cmd.pinces < 0 && X && o1 >= SERRE) {
        // desserrer : la tige ne doit pas tomber (vissée, posée sur la plaque ou au fond, ou rendue à l'alvéole)
        const enPoche = brasCarrousel() && X.lieu === 'bras' && indexe() && !pleine(transfert());
        const tenue = X.lieu === 'axe' && (chaine().includes(X) || segmentDe(X).some((it) => it === E.plaqueSur) || segmentDe(X).length > 1);
        if (!enPoche && !tenue) {
          o1 = Math.min(o1, SERRE - 1e-3);
          refuser('pinces-chute', 'La tige tomberait : la visser d’abord, ou la ranger dans une alvéole vide.', 'The rod would drop: make it up first, or store it in an empty slot.');
        } else if (enPoche && X.lieu === 'bras') {
          X.lieu = 'poche'; X.k = transfert();
          E.pince = null;
          emit({ type: 'tige-rangee', item: X.id, k: X.k });
        }
      }
      if (o1 !== E.o) { E.o = o1; bouge = true; }
    }
    // fourche fermée autour d'un objet
    if (!E.pince && E.o < OUVERT) {
      if (brasAxe()) E.pince = E.axe.find((it) => it.kind === 'tige' && it.y < BRAS[0] && haut(it) > BRAS[1]) || null;
      else if (brasCarrousel() && indexe()) {
        const R = items.find((it) => it.lieu === 'poche' && it.k === transfert());
        if (R && E.o < SERRE) { R.lieu = 'bras'; E.pince = R; emit({ type: 'tige-prise', item: R.id }); }
      }
    }
    if (E.pince && E.o >= OUVERT) {
      if (E.pince.lieu === 'bras' && brasCarrousel()) { E.pince.lieu = 'poche'; E.pince.k = transfert(); }
      E.pince = null;
    }

    // ---- carrousel
    const rk = res.get('carousel');
    if (rk?.qdot) { rig.set('carousel', plant.step('carousel', rk.qdot, dt, E.carCible)); bouge = true; }

    // ---- percussion et pénétration
    bouge = forer(dt, s, ok) || bouge;

    // ---- objets non liés à la tête : ils reposent sur la plaque, le fond, ou l'objet du dessous
    const ch2 = chaine();
    for (const seg of segments()) {
      if (ch2.includes(seg[0]) || ch2.includes(seg[seg.length - 1])) continue;
      if (seg.includes(E.pince) && serre()) continue;
      let rest = -Infinity;
      if (E.plaqueSur && seg.includes(E.plaqueSur)) rest = Math.max(rest, JOINT - (haut(E.plaqueSur) - seg[0].y));
      if (seg[0].kind === 'marteau') rest = Math.max(rest, fondEff());
      const i = E.axe.indexOf(seg[0]);
      if (i > 0) rest = Math.max(rest, pointe(E.axe[i - 1]));
      if (!E.plaqueSur && v('slip') < 0.05 && seg[0].y >= PLAQUE.haut - 1e-3) rest = Math.max(rest, PLAQUE.haut);
      if (rest === -Infinity) rest = seg[0].y - 1;
      const dy = rest - seg[0].y;
      if (Math.abs(dy) < 1e-7) continue;
      const pas = dy < 0 ? Math.max(dy, -1 * dt) : dy;
      for (const it of seg) it.y += pas;
      bouge = true;
    }
    { const fd = fondEff(); E.surFond = fd > -Infinity && E.axe.includes(marteau) && marteau.y - fd < 0.002; }
    for (const it of items) if (it.lieu === 'poche' && it.y !== RAMPE) { it.y = it.y > RAMPE ? Math.max(RAMPE, it.y - dt) : RAMPE; bouge = true; }

    // ---- état affiché et masses portées
    afficher(s);
    E.masses = calculerMasses();
    return bouge;
  }

  /** Groupes d'objets de l'axe liés par leurs filets, du bas vers le haut. */
  function segments() {
    const out = [];
    let cur = null;
    for (const it of E.axe) { if (cur && it.bas) cur.push(it); else { cur = [it]; out.push(cur); } }
    return out;
  }

  // ---------------------------------------------------------------- forage
  function forer(dt, s, ok) {
    const ch = chaine();
    const lie = ch.includes(marteau);
    const fond = fondEff();
    E.surFond = fond > -Infinity && marteau.y - fond < 0.002;
    const pousse = lie && (s.lock || cmdCour.avance > 0) && !(E.recul > 0);
    const air = ok && (s.air || s.collar) && s.compresseur && !s.estop;
    E.percussion = E.surFond && pousse && air && ok;
    E.taux = 0;
    if (E.recul > 0) E.recul = Math.max(0, E.recul - dt);
    s.recul = E.recul;
    if (!E.percussion) {
      // fin de course pendant le forage verrouillé (p. 233, étape 14)
      if (s.lock && lie && v('feed') <= rig.bodies.get('feed').min + 1e-4 && !E.finCourse) {
        E.finCourse = true;
        emit({ type: 'fin-course' });
        dire(t2('Fin de course de l’avance : désactiver Drill Lock, l’avance recule pendant deux secondes (p. 233, étape 15).', 'End of feed stroke: turn Drill Lock off; the feed backs off for two seconds (p. 233, step 15).'));
      }
      return false;
    }
    if (!E.trou) { ouvrirTrou(fond); emit({ type: 'trou' }); }
    const p0 = profondeur();
    // fautes d'amorçage (p. 232 et 233)
    if (p0 < COLLET && s.air && !E.fautes.has('air-tot')) { E.fautes.add('air-tot'); emit({ type: 'air-tot' }); }
    if (p0 < COLLET && E.c > 0.02 && !E.fautes.has('guide-ouvert')) { E.fautes.add('guide-ouvert'); emit({ type: 'guide-ouvert' }); }
    if (ch.some((it, k) => joint(ch, k).eng < 0.98 || joint(ch, k).casse) && !E.fautes.has('joint-lache')) {
      E.fautes.add('joint-lache'); emit({ type: 'joint-lache' });
      dire(t2('Joint fileté pas serré : le serrer avant de forer, avec la pleine puissance de la tête (p. 203).', 'Threaded joint not tight: make it up before drilling, with full top drive power (p. 203).'));
    }
    const kAir = s.air ? 1 : 0.35;
    const kRot = E.rpm > 5 ? 1 : 0.25;
    const kPd = s.lock ? 0.6 + 0.4 * Math.min(1, s.pulldown / 40) : 0.4 + 0.6 * Math.min(1, Math.abs(cmdCour.avance || 0));
    const eau = s.eau && !E.eauBasse ? 1 : 0.6;
    const taux = (ROP * kAir * kRot * kPd * eau) / (E.rocDur || 1);
    E.taux = taux;
    E.trou.fond -= taux * (E.vitesse || 1) * dt;
    const p1 = profondeur();
    s.profondeurTotale = (s.profondeurTotale || 0) + (p1 - p0) / PI_M;
    if (!E.trou.collet && p1 >= COLLET) { E.trou.collet = true; emit({ type: 'collet' }); }
    E.trou.tas.scale.set(1 + Math.min(2.5, p1 * 0.5), Math.min(1, 0.05 + p1 * 0.25), 1 + Math.min(2.5, p1 * 0.5));
    // profondeur prédéfinie (p. 137) : le forage s'arrête et l'avance recule pendant deux secondes
    if (s.lock && s.preset > 0 && p1 >= s.preset * PI_M) {
      s.lock = false; s.profondeurAtteinte = true; s.R = { x: 0, y: 0 };
      E.recul = T_RECUL; E.lockPrec = false;
      emit({ type: 'profondeur', depth: p1 });
      emit({ type: 'recul' });
      dire(t2('Profondeur de trou prédéfinie atteinte : le forage s’arrête et l’avance recule pendant deux secondes.', 'Preset hole depth reached: drilling stops and the feed backs off for two seconds.'));
    }
    return true;
  }

  // ---------------------------------------------------------------- affichage
  function stage() {
    const f = v('feed');
    const td = E.td?.item;
    if (td && td.kind === 'tige' && !td.bas && td.y >= RAMPE - 0.002 && td.y <= RAMPE + STAGE1) return 1;
    if (!td && f >= STAGE2) return 2;
    return 0;
  }
  function afficher(s) {
    s.stage = stage();
    s.rpm = E.rpm;
    s.taux = (E.taux / PI_M) * 60;
    s.profondeur = profondeur() / PI_M;
    s.tiges = dansLeTrou();
  }
  /** Tiges sous la plaque ou engagées dans le trou (vissées sur le marteau). */
  function dansLeTrou() {
    const seg = segmentDe(marteau);
    return seg.filter((it) => it.kind === 'tige').length;
  }

  function calculerMasses() {
    const ch = new Set(chaine());
    const f = v('feed');
    return items.map((it) => {
      const yc = it.y + it.L / 2;
      if (it.lieu === 'poche') { const [x, z] = pocheXZ(it.k); return { body: 'carousel', m: it.m, c: new THREE.Vector3(...fm([x, yc, z])) }; }
      if (it.lieu === 'bras') return { body: 'clamp', m: it.m, c: new THREE.Vector3(...fm([0, yc, FEED.AX])) };
      if (ch.has(it)) return { body: 'feed', m: it.m, c: new THREE.Vector3(...fm([0, yc - f, FEED.AX])) };
      return { body: 'ext', m: it.m, c: new THREE.Vector3(...fm([0, yc, FEED.AX])) };
    });
  }
  plant.setCarried(() => E.masses);

  /** Matrices des tiges et du marteau d'après leur support (après rig.apply). */
  function placer() {
    rig.computeJ();
    rig.set('pouce', -E.o * POUCE_MAX);
    rig.set('cjawA', E.c);
    rig.set('cjawB', E.c);
    rig.computeJ();
    const Je = rig.bodyMatrix('ext', _mE), Jc = rig.bodyMatrix('clamp', _mC), Jk = rig.bodyMatrix('carousel', _mK);
    const beta = v('carousel'), gamma = v('clamp');
    for (const it of items) {
      let J = Je, x = 0, z = FEED.AX, yaw = 0;
      if (it.lieu === 'poche') { J = Jk; [x, z] = pocheXZ(it.k); yaw = beta; } else if (it.lieu === 'bras') { J = Jc; yaw = gamma; }
      _t.makeTranslation(...fm([x, it.y, z]));
      _r.makeRotationY(it.ang - yaw);
      it.mesh.matrix.multiplyMatrices(J, _t).multiply(_r);
      it.mesh.matrixWorldNeedsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- états de départ
  /**
   * nom : 'transport' (marteau rangé, guide-mèche fermé), 'forage' (idem, guide-mèche ouvert), 'fin-marteau' (marteau
   * foré sur toute la course, recul fait), 'fore' (marteau et n tiges dans le trou, fin de course et recul faits),
   * 'forage-en-cours' (marteau et tige 1, taillant au fond).
   */
  function depart(nom, n = 1) {
    for (const t of E.trous) { scene.remove(t.groupe); t.groupe.traverse((o) => o.geometry?.dispose?.()); }
    Object.assign(E, {
      axe: [marteau], td: null, pince: null, o: 0, c: GUIDE.guide, plaqueSur: null, plaqueBute: false, spline: false,
      trou: null, trous: [], rpm: 0, percussion: false, taux: 0, recul: 0, lockPrec: false, finCourse: false,
      indexPrec: 0, quartFaute: false, surFond: false, fautes: new Set(), eauBasse: false,
    });
    E.refus.clear();
    for (const it of items) { it.ang = 0; it.bas = null; if (it.kind === 'tige') { it.lieu = 'poche'; it.k = it.id - 1; it.y = RAMPE; } }
    marteau.lieu = 'axe';
    rig.set('slip', rig.bodies.get('slip').max);
    let nTrou = 0, f = HAMMER_STOW + MARTEAU.L - SAVER, idx = 0;
    if (nom === 'forage') E.c = GUIDE.max;
    if (nom === 'fin-marteau') { f = 0.32 - SAVER; }
    if (nom === 'fore') { nTrou = n; f = 0.32 - SAVER; idx = n; }
    if (nom === 'forage-en-cours') { nTrou = 1; f = -0.6; idx = 1; }
    // tiges dans le trou, vissées
    const pile = [marteau];
    for (let i = 0; i < nTrou; i++) {
      const it = items[i];
      it.lieu = 'axe'; it.bas = { eng: 1, casse: false, rupt: 0, quart: 0 };
      pile.push(it);
    }
    E.axe = pile;
    E.td = { item: pile[pile.length - 1], eng: 1, casse: false, rupt: 0, quart: 0 };
    rig.set('feed', f);
    poserChaine(f);
    // carrousel : alvéole idx au transfert, sa tige serrée par le bras
    rig.set('carousel', carouselAngle(idx));
    E.carCible = carouselAngle(idx);
    rig.set('clamp', CLAMP_STROKE);
    const R = items.find((it) => it.lieu === 'poche' && it.k === idx);
    if (R) { R.lieu = 'bras'; E.pince = R; }
    E.o = R ? 0 : 1;
    rig.computeJ();
    if (nom !== 'transport' && nom !== 'forage') {
      const sol = solAxe();
      if (sol > -Infinity) {
        ouvrirTrou(sol);
        E.trou.fond = nom === 'forage-en-cours' ? marteau.y : marteau.y - 0.04;
        E.trou.collet = true;
        const p = profondeur();
        E.trou.tas.scale.set(1 + Math.min(2.5, p * 0.5), Math.min(1, 0.05 + p * 0.25), 1 + Math.min(2.5, p * 0.5));
      }
    }
    E.masses = calculerMasses();
    placer();
  }

  /** Reprend après un arrêt (le recul automatique ne reprend pas). */
  function etat() {
    const ch = chaine();
    return {
      f: v('feed'), td: E.td ? { id: E.td.item.id, eng: E.td.eng, casse: E.td.casse } : null,
      chaine: ch.map((it) => it.id), axe: E.axe.map((it) => ({ id: it.id, y: it.y, bas: it.bas && { ...it.bas } })),
      plaque: E.plaqueSur ? 'engagee' : v('slip') >= rig.bodies.get('slip').max - 1e-4 ? 'ouverte' : E.plaqueBute ? 'bute' : 'fermee',
      plaqueSur: E.plaqueSur?.id ?? null, aligne: meplatsAlignes(aLaPlaque()), chargee: !!E.plaqueSur && haut(E.plaqueSur) < JOINT + LEVE,
      pince: E.o < SERRE ? 'serree' : E.o < OUVERT ? 'guide' : 'ouverte', pinceSur: E.pince?.id ?? null, o: E.o,
      bras: v('clamp') / CLAMP_STROKE, guide: E.c, spline: E.spline, stage: stage(), percussion: E.percussion,
      profondeur: profondeur(), collet: !!E.trou?.collet, trou: !!E.trou, surFond: E.surFond,
      tigesTrou: dansLeTrou(), carrousel: items.filter((it) => it.lieu === 'poche').length, transfert: transfert(),
      alveolePleine: pleine(transfert()), marteauRange: chaine().includes(marteau) && marteau.y >= HAMMER_STOW - 0.01,
      rpm: E.rpm, taux: E.taux, recul: E.recul,
    };
  }

  depart('transport');
  return {
    E, items, marteau, depart, preparer, appliquer, placer, etat, profondeur, dansLeTrou, solAxe, stage,
    dansCarrousel: () => items.filter((it) => it.lieu === 'poche').length,
    /** Taillant sous le collet : le mât, le porteur et les stabilisateurs ne bougent plus (p. 173 et 175). */
    dansTrou: () => !!E.trou && E.axe.includes(marteau) && marteau.y < E.trou.sol - 0.005,
    /** Taillant vissé à la tête et à moins de 5 cm du roc (ou du fond du trou) : le forage va commencer. */
    presDuSol: () => chaine().includes(marteau) && marteau.y - fondEff() < 0.05,
    geometrie: { SAVER, RAMPE, JOINT, FENETRE, PIN, PLAQUE, BRAS_HAUT, STAGE2, COLLET, MEP },
  };
}
