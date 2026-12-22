// Contrôle du train de tiges piloté par l'opérateur (simulateur DU, sans navigateur) : la foreuse en position de
// forage, un opérateur virtuel suit pas à pas les procédures du manuel de l'utilisateur et le contrôle vérifie,
// à chaque étape, que le train fait ce que le manuel décrit :
//   - amorçage du trou et forage du marteau sur toute la course (p. 232 à 234) ;
//   - ajout d'une tige (p. 200 à 202), puis forage verrouillé jusqu'en fin de course ;
//   - remontée des tiges avec le piston cannelé (p. 204 à 207), puis marteau rangé dans le centreur ;
//   - commandes refusées : celles qui feraient tomber le train, plier le bras ou casser le piston cannelé ;
//   - forces d'avance selon le sous-mode : abaissement, retenue, débit d'eau, Accrafeed et antiblocage, forage inversé,
//     sous-mode par défaut (p. 141 à 148, 182 à 186, 217, 230 à 235, 253-254) ;
//   - carrousel : immobile au redémarrage après un arrêt d'urgence pendant un indexage, rotation permise selon la
//     course du bras (p. 44-45, 200, 202).
//
// Usage : node scripts/check-train.mjs [-v]
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import * as shapes from '../src/viewer/shapes.js';
import builders from '../src/models/du311-std/index.js';
import { Rig } from '../src/sim/kinematics.js';
import { BODIES, RULES, groundClearance, HAMMER_STOW, PIED_MAT, carouselAngle, CLAMP_STROKE, HYDRAULICS } from '../src/sim/du311-std.js';
import { FEED } from '../src/models/du311-std/feed.js';
import { feedToMachine as fm } from '../src/models/du311-std/machine.js';
import { createPlant } from '../src/sim/plant.js';
import { actuatorAreas, LPM } from '../src/sim/hydraulics.js';
import { creerTrain, MARTEAU, TIGE, ROP, F_AVANCE_MAX, CHARGE_CONSEILLEE, P_ANTIBLOCAGE, MASSE_TETE } from '../src/simulateur-du/train.js';

const VERBEUX = process.argv.includes('-v');
let echecs = 0;
const mm = (x) => `${Math.round(x * 1000)} mm`;

const model = buildProcedural(builders, 'P010');
const rig = new Rig(model.root, { bodies: BODIES, rules: RULES }, shapes);
const plant = createPlant(rig);
plant.hyd.drivers.get('elec').on = true;
const scene = new THREE.Scene();

let t = 0;
const evts = [];
const train = creerTrain({
  rig, root: model.root, scene, S: shapes, plant, hSol: () => 0,
  emit: (e) => { evts.push({ t, ...e }); if (VERBEUX) console.log(`    · ${t.toFixed(2)} s ${e.type}${e.item !== undefined ? ` (${e.item})` : ''}${e.cle ? ` [${e.cle}]` : ''}`); },
  dire: () => {}, t2: (fr) => fr,
});
const G = train.geometrie;
const MARTEAU_BIT = MARTEAU.bit;

// ---------------------------------------------------------------- position de forage : pied du mât (bord de
// l'entonnoir P034, PIED_MAT) à 1 cm du sol, comme la pose de forage du simulateur
function positionForage() {
  for (const b of rig.bodies.values()) if (b.min !== undefined) rig.set(b.name, 0 >= b.min && 0 <= b.max ? 0 : b.min);
  let lo = 0.3, hi = -0.15;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    rig.set('ext', m);
    if (groundClearance(rig, 'ext') < 0.01) hi = m; else lo = m;
  }
  rig.set('ext', lo);
  rig.apply();
}

// ---------------------------------------------------------------- pupitre virtuel
const s0 = () => ({
  lock: false, air: false, eau: false, manual: false, accrafeed: false, makeup: false, spline: false, collar: false,
  rotationVitesse: 50, pulldown: 30, holdback: 0, debitEau: 44, preset: 0, profondeur: 0, recul: 0, profondeurAtteinte: false,
  tiges: 0, R: { x: 0, y: 0 }, estop: false, pompe: true, compresseur: true,
});
let s = s0();
const DT = 0.05;
function pas(cmd = {}) {
  const dem = train.preparer(DT, cmd, s, true);
  const res = plant.solve(dem);
  train.appliquer(res, DT, s, true);
  t += DT;
}
const etat = () => train.etat();
const depuis = (t0) => evts.filter((e) => e.t >= t0);

let sequence = '';
let n = 0;
/** Étape : maintient cmd jusqu'à ce que fin(état) soit vrai (au plus max secondes). */
function etape(label, cmd, fin, max = 30) {
  n++;
  const t0 = t;
  for (let k = 0; k < max / DT && !fin(etat()); k++) pas(cmd);
  const e = etat();
  const ok = fin(e);
  if (!ok) {
    echecs++;
    console.log(`✕ ${sequence} — ${label} : pas atteint en ${max} s`);
    console.log(`    état : f ${e.f.toFixed(3)}, tête ${JSON.stringify(e.td)}, chaîne [${e.chaine}], plaque ${e.plaque} (${e.plaqueSur}), pinces ${e.pince} (${e.pinceSur}), bras ${e.bras.toFixed(2)}, stage ${e.stage}, profondeur ${e.profondeur.toFixed(3)}`);
    console.log(`    axe : ${e.axe.map((a) => `${a.id}@${a.y.toFixed(3)}${a.bas ? `[${a.bas.eng.toFixed(2)}${a.bas.casse ? ' cassé' : ''}]` : ''}`).join(' ')}`);
    const r = depuis(t0).filter((x) => x.type === 'verrou').map((x) => x.cle);
    if (r.length) console.log(`    refus : ${[...new Set(r)].join(', ')}`);
  } else if (VERBEUX) console.log(`  ✓ ${label} (${(t - t0).toFixed(1)} s)`);
  return ok;
}
/** Vérifie une condition ; affiche le message en cas d'échec. */
function verifier(cond, msg) {
  if (!cond) { echecs++; console.log(`✕ ${sequence} — ${msg}`); }
  return cond;
}
/** Commande qui doit être refusée (clé du refus attendu) sans rien changer d'important. */
function refus(label, cmd, cle, duree = 0.5) {
  const t0 = t;
  const avant = etat();
  for (let k = 0; k < duree / DT; k++) pas(cmd);
  const vu = depuis(t0).some((e) => e.type === 'verrou' && e.cle === cle);
  verifier(vu, `${label} : refus « ${cle} » attendu (vu : ${[...new Set(depuis(t0).filter((e) => e.type === 'verrou').map((e) => e.cle))].join(', ') || 'aucun'})`);
  const apres = etat();
  verifier(apres.tigesTrou === avant.tigesTrou && apres.carrousel === avant.carrousel, `${label} : le train a changé malgré le refus`);
  pas({}); // relâché
}
const vu = (t0, type) => depuis(t0).some((e) => e.type === type);

// position de chaque tige et du marteau (maillage placé) dans le repère de l'avance, comparée à son support
const O = fm([0, 0, 0]);
function geometrie(label) {
  train.placer();
  const inv = rig.bodyMatrix('ext', new THREE.Matrix4()).invert();
  const P = new THREE.Vector3();
  let pire = 0, quoi = '';
  const beta = rig.get('carousel');
  for (const it of train.items) {
    P.setFromMatrixPosition(inv.clone().multiply(it.mesh.matrix));
    const f = [O[2] - P.z, P.y - O[1], P.x - O[0]];
    let att;
    if (it.lieu === 'axe') att = [0, it.y, FEED.AX];
    else if (it.lieu === 'poche') {
      const a = FEED.pocketA0 + it.k * (2 * Math.PI / 17) + beta;
      att = [FEED.car.x + FEED.car.rp * Math.cos(a), it.y, FEED.car.z - FEED.car.rp * Math.sin(a)];
    } else {
      const g = rig.get('clamp') / CLAMP_STROKE; // 0 sur l'axe, 1 au transfert
      if (g > 0.999) att = [FEED.transfer[0], it.y, FEED.transfer[1]];
      else if (g < 0.001) att = [0, it.y, FEED.AX];
      else continue;
    }
    const d = Math.hypot(f[0] - att[0], f[1] - att[1], f[2] - att[2]);
    if (d > pire) { pire = d; quoi = `${it.kind} ${it.id} (${it.lieu})`; }
  }
  verifier(pire < 0.002, `${label} : ${quoi} à ${mm(pire)} de sa place`);
}
const arret = (sec = 0.3) => { for (let k = 0; k < sec / DT; k++) pas({}); };

// ---------------------------------------------------------------- 1 — amorçage et forage du marteau (p. 232 à 234)
positionForage();
train.depart('forage');
sequence = 'amorçage (p. 232-234)';
{
  const e = etat();
  verifier(e.marteauRange && e.guide > 0.06 && e.carrousel === 16 && e.pinceSur === 1, `départ : marteau rangé ${e.marteauRange}, guide ${mm(e.guide)}, ${e.carrousel} tiges au carrousel, pinces sur ${e.pinceSur}`);
  const sol = train.solAxe();
  // mât dressé, le sol est à 1 cm sous le pied du mât, sous le taillant rangé
  verifier(sol < HAMMER_STOW && Math.abs(sol - (PIED_MAT.y - 0.01)) < 0.002, `sol sur l'axe à ${mm(sol)} (pied du mât à ${mm(PIED_MAT.y)}, taillant rangé à ${mm(HAMMER_STOW)})`);
}
geometrie('départ « forage »');
etape('3. mâchoires du guide-mèche fermées sur le marteau', { guide: 1 }, (e) => e.guide < 0.0049, 5);
Object.assign(s, { mode: 'drill', manual: true, collar: true, eau: true });
let t0 = t;
etape('7. avance lente jusqu\'au contact : percussion', { avance: 0.3 }, (e) => e.percussion, 10);
verifier(vu(t0, 'trou'), 'trou ouvert au premier coup');
verifier(!vu(t0, 'air-tot') && !vu(t0, 'guide-ouvert'), 'aucune faute d\'amorçage');
etape('8-9. rotation lente jusqu\'au collet solide', { avance: 0.3, rotation: 0.3 }, (e) => e.collet, 300);
Object.assign(s, { collar: false, air: true, lock: true });
t0 = t;
etape('11-14. air de forage, Drill Lock jusqu\'en fin de course', {}, () => vu(t0, 'fin-course'), 200);
verifier(!vu(t0, 'joint-lache'), 'joint de la tête serré pendant le forage');
s.lock = false;
etape('15. Drill Lock coupé : recul de deux secondes', {}, (e) => e.recul === 0 && e.f > -2.05 + 0.035, 4);
{
  const e = etat();
  verifier(e.aligne, `16. méplats de l'embout du marteau alignés sur la plaque (épaulement à ${mm(e.f + G.SAVER)}, fenêtre ${mm(G.JOINT)} à ${mm(G.JOINT + G.FENETRE)})`);
  // étape 16 (p. 233) : l'avance est ajustée à la main après le recul ; sans geste, l'étape du scénario reste ouverte
  verifier(!e.ajuste, '16. avance pas encore ajustée à la main juste après le recul (étape « méplats alignés » non cochée sans geste)');
  for (let k = 0; k < 0.05 / DT; k++) pas({ avance: -0.05 });
  arret(0.1);
  const e2 = etat();
  verifier(e2.ajuste && e2.aligne, `16. petit mouvement d'avance à la main : ajustée (${e2.ajuste}), méplats toujours alignés (${e2.aligne})`);
  console.log(`✓ marteau foré sur toute la course : trou de ${mm(e.profondeur)}, collet à ${mm(G.COLLET)}`);
}
s.eau = false; arret(); s.air = false; arret();

// ---------------------------------------------------------------- 2 — ajout d'une tige (p. 200 à 202)
sequence = 'ajout de tige (p. 200-202)';
refus('bras sur l\'axe avant STAGE 2', { bras: 1 }, 'stage2');
etape('4. plaque coulissante engagée sur les méplats', { plaque: 1 }, (e) => e.plaque === 'engagee' && e.plaqueSur === 0, 5);
refus('tourner vers l\'avant contre la plaque', { rotation: 0.5 }, 'cale');
t0 = t;
etape('5. Breakout : joint de la tête dévissé', { vissage: -1 }, (e) => !e.td, 20);
verifier(vu(t0, 'casse') && vu(t0, 'separe'), '5. joint cassé puis séparé');
etape('6. avance en marche arrière jusqu\'à STAGE 2', { avance: -1 }, (e) => e.stage === 2, 20);
{
  const e = etat();
  const h = e.axe.find((a) => a.id === 0);
  verifier(h && h.y + 1.1 + 0.05 < G.RAMPE - 0.002, `train sous la rampe : filet mâle du marteau à ${mm(h.y + 1.15)}, rampe à ${mm(G.RAMPE)}`);
}
geometrie('bras au carrousel, tige 1 serrée');
etape('7. bras rentré, tige 1 sur l\'axe', { bras: 1 }, (e) => e.bras < 0.001 && e.axe.some((a) => a.id === 1), 10);
geometrie('tige 1 sur l\'axe');
t0 = t;
etape('8. avance jusqu\'au contact de la tige', { avance: 1 }, () => vu(t0, 'verrou') || etat().f < -0.11, 10);
etape('9. Makeup : tête vissée sur la tige', { vissage: 1 }, (e) => e.td?.id === 1 && e.td.eng === 1, 20);
etape('10. pinces légèrement desserrées (guide)', { pinces: -1 }, (e) => e.pince === 'guide', 2);
t0 = t;
etape('11. descente jusqu\'au filet mâle du marteau', { avance: 0.5 }, () => depuis(t0).some((x) => x.cle === 'contact'), 10);
etape('12. Makeup : joint final serré', { vissage: 1 }, (e) => e.axe.find((a) => a.id === 1)?.bas?.eng === 1, 20);
etape('13. pinces ouvertes', { pinces: -1 }, (e) => e.o >= 1, 3);
etape('13. bras sorti dans le carrousel', { bras: -1 }, (e) => e.bras > 0.999, 10);
pas({ carrousel: 1 }); pas({});
etape('13. carrousel : tige suivante au transfert', {}, (e) => e.transfert === 1 && Math.abs(rig.get('carousel') - (-2 * Math.PI / 17)) < 1e-4, 10);
etape('13. pinces fermées sur la tige 2', { pinces: 1 }, (e) => e.pinceSur === 2 && e.pince === 'serree', 3);
geometrie('carrousel tourné, tige 2 serrée');
s.manual = true;
refus('14. plaque dégagée sous le poids du train', { plaque: -1 }, 'chargee');
etape('14. avance en marche arrière : poids retiré de la plaque', { avance: -0.1 }, (e) => !e.chargee, 3);
etape('14. plaque dégagée', { plaque: -1 }, (e) => e.plaque === 'ouverte', 5);
Object.assign(s, { air: true, eau: true });
t0 = t;
etape('15. rotation et avance jusqu\'au contact', { avance: 0.5, rotation: 0.5 }, (e) => e.percussion, 10);
s.lock = true;
etape('15. Drill Lock jusqu\'en fin de course', {}, () => vu(t0, 'fin-course'), 300);
verifier(!vu(t0, 'joint-lache'), 'joints serrés avant le forage');
s.lock = false;
etape('recul de deux secondes', {}, (e) => e.recul === 0 && e.f > -2.05 + 0.035, 4);
{
  const e = etat();
  verifier(e.tigesTrou === 1 && e.aligne, `marteau + 1 tige, méplats alignés (${e.tigesTrou} tige, aligné ${e.aligne})`);
  console.log(`✓ tige ajoutée et forée : trou de ${mm(e.profondeur)}, ${e.tigesTrou} tige dans le trou, ${e.carrousel} au carrousel`);
}
s.eau = false; arret(); s.air = false; arret();

// ---------------------------------------------------------------- 3 — remontée (p. 204 à 207)
sequence = 'remontée (p. 204-207)';
s.manual = false;
etape('4. plaque engagée sur les méplats de la tige 1', { plaque: 1 }, (e) => e.plaqueSur === 1, 5);
t0 = t;
etape('5. rotation inverse de 60 à 90° : joint de la tête cassé', { rotation: -0.25 }, () => vu(t0, 'casse'), 5);
for (let k = 0; k < 0.4 / DT; k++) pas({ rotation: -0.25 }); // jusqu'à ~ 75°
verifier(!vu(t0, 'quart-tour'), '5. pas plus d\'un quart de tour');
{
  const e = etat();
  verifier(e.td?.casse && e.td.eng > 0.9, `5. joint de la tête cassé mais en prise (${e.td && e.td.eng.toFixed(3)})`);
}
s.spline = true;
pas({});
verifier(etat().spline, '6. piston cannelé engagé');
refus('rotation vers l\'avant avec le piston cannelé', { rotation: 0.5 }, 'cannelure');
etape('7. plaque dégagée', { plaque: -1 }, (e) => e.plaque === 'ouverte', 5);
etape('8. train relevé : méplats de l\'embout du marteau à la plaque', { avance: -1 }, (e) => e.axe.find((a) => a.id === 0).y + 1.1 > G.JOINT + 0.03, 20);
etape('8. plaque engagée sur le marteau', { plaque: 1 }, (e) => e.plaqueSur === 0, 5);
etape('9. pinces ouvertes : la tige 2 reste dans son alvéole', { pinces: -1 }, (e) => e.o >= 1 && e.pinceSur === null && e.alveolePleine, 3);
pas({ carrousel: -1 }); pas({});
etape('9. carrousel tourné vers l\'extérieur : alvéole vide au transfert', {}, (e) => e.transfert === 0 && !e.alveolePleine && Math.abs(rig.get('carousel')) < 1e-4, 10);
etape('10. bras rentré sur la tige 1', { bras: 1 }, (e) => e.bras < 0.001, 10);
etape('10. pinces serrées', { pinces: 1 }, (e) => e.pinceSur === 1 && e.pince === 'serree', 3);
etape('10. pinces légèrement desserrées (guide)', { pinces: -1 }, (e) => e.pince === 'guide', 2);
t0 = t;
etape('11-12. rotation inverse puis Breakout : joint inférieur séparé', { vissage: -1 }, () => vu(t0, 'separe'), 20);
verifier(depuis(t0).some((x) => x.type === 'separe' && x.joint === 'train'), '11. c\'est le joint inférieur qui se sépare (piston cannelé)');
etape('12. avance jusqu\'à STAGE 1', { avance: -0.15 }, (e) => e.stage === 1, 10);
s.spline = false;
etape('13. piston cannelé désengagé, pinces serrées', { pinces: 1 }, (e) => !e.spline && e.pince === 'serree', 2);
etape('14. Breakout : joint de la tête séparé', { vissage: -1 }, (e) => !e.td, 20);
etape('14. avance jusqu\'à STAGE 2', { avance: -1 }, (e) => e.stage === 2, 10);
etape('15. bras sorti : tige 1 dans le carrousel', { bras: -1 }, (e) => e.bras > 0.999, 10);
t0 = t;
etape('15. pinces ouvertes : tige 1 rangée dans son alvéole', { pinces: -1 }, (e) => e.o >= 1, 3);
verifier(depuis(t0).some((x) => x.type === 'tige-rangee' && x.item === 1 && x.k === 0), '15. tige 1 rangée dans l\'alvéole 1');
etape('16. tête abaissée jusqu\'au marteau', { avance: 1 }, () => depuis(t0).some((x) => x.cle === 'contact'), 20);
etape('17. Makeup sur le marteau', { vissage: 1 }, (e) => e.td?.id === 0 && e.td.eng === 1, 20);
refus('plaque dégagée sous le poids', { plaque: -1 }, 'chargee');
etape('poids retiré de la plaque', { avance: -0.1 }, (e) => !e.chargee, 3);
etape('plaque dégagée', { plaque: -1 }, (e) => e.plaque === 'ouverte', 5);
etape('marteau remonté dans le centreur', { avance: -1 }, (e) => e.marteauRange, 30);
{
  const e = etat();
  verifier(e.carrousel === 17 && e.tigesTrou === 0, `17 tiges au carrousel (${e.carrousel}), aucune dans le trou`);
  const poches = train.items.filter((it) => it.kind === 'tige').every((it) => it.lieu === 'poche' && it.k === it.id - 1);
  verifier(poches, 'chaque tige dans son alvéole');
  geometrie('train remonté');
  if (!echecs) console.log(`✓ train remonté : ${e.carrousel} tiges au carrousel, marteau rangé, trou de ${mm(e.profondeur)} laissé au sol`);
}

// ---------------------------------------------------------------- 4 — refus qui protègent le train
sequence = 'refus';
positionForage();
train.depart('fore', 2);
s = s0();
{
  const e = etat();
  verifier(e.tigesTrou === 2 && e.td?.id === 2 && e.aligne, `départ « fore 2 » : ${e.tigesTrou} tiges, tête sur ${e.td?.id}, aligné ${e.aligne}`);
}
etape('plaque engagée sur la tige 2', { plaque: 1 }, (e) => e.plaqueSur === 2, 5);
t0 = t;
for (let k = 0; k < 1.6 / DT; k++) pas({ rotation: -0.25 });
pas({});
verifier(vu(t0, 'casse') && vu(t0, 'quart-tour'), 'rotation inverse de plus d\'un quart de tour : faute « quart-tour » (p. 205, étape 5)');
verifier(etat().td?.id === 2, 'la tige reste vissée à la tête malgré le demi-tour');
s.spline = true;
pas({});
etape('plaque dégagée (la tête porte le train)', { plaque: -1 }, (e) => e.plaque === 'ouverte', 5);
const ep1 = () => { const a = etat().axe.find((x) => x.id === 1); return a.y + TIGE.L; };
etape('train relevé : méplats de la tige 1 à la plaque', { avance: -1 }, () => ep1() > G.JOINT + 0.03, 20);
etape('plaque engagée sur la tige 1', { plaque: 1 }, (e) => e.plaqueSur === 1, 5);
etape('pinces ouvertes : la tige 3 reste dans son alvéole', { pinces: -1 }, (e) => e.o >= 1 && e.alveolePleine, 3);
pas({ carrousel: -1 }); pas({});
etape('carrousel : alvéole 2 (vide) au transfert', {}, (e) => e.transfert === 1 && !e.alveolePleine && Math.abs(rig.get('carousel') - carouselAngle(1)) < 1e-4, 10);
etape('pinces fermées à vide', { pinces: 1 }, (e) => e.o === 0, 3);
refus('bras amené sur la tige avec les pinces fermées', { bras: 1 }, 'bras-ouvrir');
etape('pinces ouvertes', { pinces: -1 }, (e) => e.o >= 1, 3);
pas({ carrousel: 1 }); pas({});
etape('carrousel : tige 3 au transfert', {}, (e) => e.transfert === 2 && e.alveolePleine && Math.abs(rig.get('carousel') - carouselAngle(2)) < 1e-4, 10);
etape('pinces fermées sur la tige 3', { pinces: 1 }, (e) => e.pinceSur === 3, 3);
refus('carrousel tourné avec les pinces fermées sur une tige', { carrousel: 1 }, 'car-pinces');
etape('pinces ouvertes : tige 3 rendue à son alvéole', { pinces: -1 }, (e) => e.o >= 1 && e.pinceSur === null && e.alveolePleine, 3);
etape('bras rentré (vide)', { bras: 1 }, (e) => e.bras < 0.001, 10);
etape('pinces serrées sur la tige 2', { pinces: 1 }, (e) => e.pinceSur === 2 && e.pince === 'serree', 3);
etape('pinces desserrées (guide)', { pinces: -1 }, (e) => e.pince === 'guide', 2);
t0 = t;
etape('Breakout avec le piston cannelé : joint tige 2 / tige 1 séparé', { vissage: -1 }, () => depuis(t0).some((x) => x.type === 'separe' && x.joint === 'train'), 20);
etape('STAGE 1', { avance: -0.15 }, (e) => e.stage === 1, 10);
s.spline = false;
etape('pinces serrées', { pinces: 1 }, (e) => e.pince === 'serree', 2);
etape('Breakout : tête séparée de la tige 2', { vissage: -1 }, (e) => !e.td, 20);
etape('STAGE 2', { avance: -1 }, (e) => e.stage === 2, 10);
refus('tige rangée dans une alvéole occupée', { bras: -1 }, 'alveole');
pas({ carrousel: -1 }); pas({});
etape('carrousel : alvéole 2 vide au transfert (bras sur l\'axe)', {}, (e) => e.transfert === 1 && !e.alveolePleine && Math.abs(rig.get('carousel') - carouselAngle(1)) < 1e-4, 10);
etape('bras sorti avec la tige 2', { bras: -1 }, (e) => e.bras > 0.999, 10);
t0 = t;
etape('pinces ouvertes : tige 2 rangée', { pinces: -1 }, (e) => e.o >= 1, 3);
verifier(depuis(t0).some((x) => x.type === 'tige-rangee' && x.item === 2 && x.k === 1), 'tige 2 rangée dans l\'alvéole 2');
refus('plaque dégagée sans tête vissée : le train tomberait', { plaque: -1 }, 'chute');
t0 = t;
etape('tête abaissée jusqu\'à la tige 1', { avance: 1 }, () => depuis(t0).some((x) => x.cle === 'contact'), 20);
etape('Makeup sur la tige 1', { vissage: 1 }, (e) => e.td?.id === 1 && e.td.eng === 1, 20);
// une faute du quart de tour par joint de tête cassé (p. 191 ; p. 205, étape 5) : le joint de la tige 1, tourné à son
// tour un peu au-delà de 90°, en donne une seconde
t0 = t;
for (let k = 0; k < 5 / DT && !(train.E.td?.quart > 92 * Math.PI / 180); k++) pas({ rotation: -0.25 });
pas({});
verifier(vu(t0, 'casse') && vu(t0, 'quart-tour'), `joint de la tête sur la tige 1 tourné de ${(train.E.td.quart * 180 / Math.PI).toFixed(0)}°, plus d'un quart de tour : seconde faute « quart-tour » (une par joint)`);
etape('Makeup : joint de la tête resserré sur la tige 1', { vissage: 1 }, (e) => e.td?.id === 1 && e.td.eng === 1 && !e.td.casse, 20);
refus('plaque dégagée sous le poids du train', { plaque: -1 }, 'chargee');
etape('poids retiré de la plaque', { avance: -0.1 }, (e) => !e.chargee, 3);
etape('plaque dégagée', { plaque: -1 }, (e) => e.plaque === 'ouverte', 5);
verifier(!vu(0, 'chute-train'), 'aucune tige tombée');

// ---------------------------------------------------------------- 5 — forces d'avance (p. 141 à 148, 182 à 186, 217,
// 230 à 235, 253-254)
sequence = 'abaissement, retenue, eau (p. 145, 184, 186, 253)';
positionForage();
train.depart('forage-en-cours');
s = s0();
Object.assign(s, { mode: 'drill', manual: true, air: true, eau: true, lock: true });
// tête, chariot, marteau et tige 1 tenus par la tête, mât dressé
const poids1 = 9.81 * (MASSE_TETE + train.marteau.m + TIGE.masse);
const mmS = (x) => `${(x * 1000).toFixed(2)} mm/s`;
const kN = (x) => `${(x / 1000).toFixed(1)} kN`;
const proche = (a, b, tol = 0.03) => Math.abs(a - b) <= tol * Math.abs(b) + 1e-9;
/** Réglages o, mise en régime, puis pénétration moyenne (m/s) et course de l'avance sur sec secondes. */
function mesure(o, sec = 1, cmd = {}) {
  const t0 = t;
  Object.assign(s, o);
  for (let k = 0; k < 0.5 / DT; k++) pas(cmd);
  const p0 = train.profondeur(), f0 = rig.get('feed'), t1 = t;
  for (let k = 0; k < sec / DT; k++) pas(cmd);
  return { v: (train.profondeur() - p0) / sec, df: rig.get('feed') - f0, e: etat(), t0, t1 };
}
{
  // Drill Lock en forage manuel : la charge sur le taillant vient de l'abaissement et du poids du train (p. 145, 234)
  const k5 = 0.3 + 0.7 * (0.05 * F_AVANCE_MAX + poids1) / CHARGE_CONSEILLEE.forage;
  const r5 = mesure({ pulldown: 5 });
  verifier(proche(r5.e.charge, 0.05 * F_AVANCE_MAX + poids1, 0.01), `abaissement 5 % : charge ${kN(r5.e.charge)} (attendu ${kN(0.05 * F_AVANCE_MAX + poids1)})`);
  verifier(proche(r5.v, k5 * ROP), `abaissement 5 % : pénétration ${mmS(r5.v)} (attendu ${mmS(k5 * ROP)} : charge insuffisante, p. 184)`);
  const r30 = mesure({ pulldown: 30 });
  verifier(proche(r30.v, ROP), `abaissement 30 % : pénétration ${mmS(r30.v)} (attendu ${mmS(ROP)} : charge conseillée atteinte, p. 184)`);
  verifier(r30.e.pRot > 8 && r30.e.pRot < P_ANTIBLOCAGE && proche(s.pressions.rotation, r30.e.pRot / 207, 1e-6) && proche(s.pressions.abaissement, 0.3, 1e-6),
    `jauges : rotation ${r30.e.pRot.toFixed(1)} bar (${s.pressions.rotation.toFixed(3)}), abaissement ${s.pressions.abaissement.toFixed(3)}`);
  // retenue plus forte que l'abaissement et le poids : l'avance ne descend plus (p. 253)
  const rb = mesure({ pulldown: 5, holdback: 100 });
  verifier(depuis(rb.t0).some((e) => e.type === 'verrou' && e.cle === 'retenue'), 'retenue 100 % à 5 % d\'abaissement : refus « retenue » attendu (p. 253)');
  verifier(Math.abs(rb.df) < 1e-6 && rb.v === 0 && !rb.e.percussion && rb.e.charge === 0, `retenue 100 % : avance immobile (${mm(rb.df)}), percussion ${rb.e.percussion}, pénétration ${mmS(rb.v)}`);
  // débit d'eau (p. 186, 217) : 10 % ≈ 2 l/min, sous 8 l/min
  const r10 = mesure({ holdback: 0, pulldown: 30, debitEau: 10 });
  verifier(proche(r10.v, 0.7 * ROP), `débit d'eau 10 % : pénétration ${mmS(r10.v)} (attendu ${mmS(0.7 * ROP)})`);
  const r44 = mesure({ debitEau: 44 });
  verifier(proche(r44.v, ROP), `débit d'eau 44 % : pénétration ${mmS(r44.v)} (attendu ${mmS(ROP)})`);
  console.log(`✓ forage manuel verrouillé : ${mmS(r5.v)} à 5 % d'abaissement, ${mmS(r30.v)} à 30 %, avance arrêtée à 100 % de retenue, ${mmS(r10.v)} à 10 % de débit d'eau`);
}

sequence = 'Accrafeed (p. 147, 230, 231, 235)';
{
  Object.assign(s, { manual: false, accrafeed: true });
  // trépan qui force : la pression de rotation monte, la retenue suit et soulage le taillant (p. 230, 231)
  train.E.blocage = 0.8;
  const ra = mesure({}, 4);
  verifier(ra.e.retenueAuto > 0.02 && ra.e.pRot < P_ANTIBLOCAGE && !vu(ra.t0, 'antiblocage'),
    `retenue liée à la pression de rotation : ${(ra.e.retenueAuto * 100).toFixed(1)} % à ${ra.e.pRot.toFixed(1)} bar, sans antiblocage`);
  verifier(proche(ra.e.charge, 0.3 * F_AVANCE_MAX + poids1 - ra.e.retenueAuto * F_AVANCE_MAX, 0.02), `charge ${kN(ra.e.charge)} réduite par la retenue`);
  const ps = [];
  for (let k = 0; k < 2 / DT; k++) { pas({}); ps.push(train.E.pRot); }
  verifier(Math.max(...ps) - Math.min(...ps) < 1, `pression de rotation stable (${Math.min(...ps).toFixed(2)} à ${Math.max(...ps).toFixed(2)} bar)`);
  // trépan coincé : 1200 psi ou plus, l'avance recule pendant deux secondes, la rotation continue (p. 230, 235)
  train.E.blocage = 3;
  const t1 = t;
  for (let k = 0; k < 2 / DT && !vu(t1, 'antiblocage'); k++) pas({});
  verifier(vu(t1, 'antiblocage'), 'trépan coincé : antiblocage attendu (1200 psi, p. 230)');
  const fa = rig.get('feed');
  let rpmMin = Infinity, perc = false, jauges = null;
  for (let k = 0; k < 1.9 / DT; k++) { pas({}); rpmMin = Math.min(rpmMin, train.E.rpm); perc ||= train.E.percussion; if (k === 30) jauges = { ...s.pressions }; }
  verifier(rig.get('feed') - fa > 0.03 && s.lock && rpmMin > 5 && !perc,
    `antiblocage : avance relevée de ${mm(rig.get('feed') - fa)} en deux secondes, rotation ${rpmMin.toFixed(0)} tr/min, Drill Lock ${s.lock}, percussion ${perc}`);
  // l'avance lève : jauge Pulldown au repos, jauge Holdback à la pression de levage (p. 234)
  verifier(jauges.abaissement === 0 && jauges.retenue > 8 / 207, `antiblocage : jauges abaissement ${jauges.abaissement}, retenue ${jauges.retenue.toFixed(3)}`);
  const t2 = t;
  for (let k = 0; k < 4 / DT; k++) pas({});
  const n2 = depuis(t2).filter((e) => e.type === 'antiblocage').length;
  verifier(n2 >= 1, `pression restée à 1200 psi ou plus : nouveau cycle d'antiblocage (« cycle continu », p. 230) : ${n2}`);
  // trépan dégagé : le forage reprend, la retenue retombe
  train.E.blocage = 0;
  for (let k = 0; k < 5 / DT && (train.E.antiblocage > 0 || !train.E.percussion); k++) pas({});
  const rf = mesure({}, 3);
  verifier(rf.e.percussion && rf.v > 0.9 * ROP && !vu(rf.t1, 'antiblocage') && rf.e.retenueAuto < 0.01,
    `trépan dégagé : forage repris à ${mmS(rf.v)}, retenue ${(rf.e.retenueAuto * 100).toFixed(1)} %`);
  console.log(`✓ Accrafeed : retenue liée à la pression de rotation, antiblocage à 1200 psi (${(P_ANTIBLOCAGE).toFixed(1)} bar), forage repris`);
}

sequence = 'forage inversé (p. 148, 234)';
{
  s.lock = false;
  arret(2.5); // recul de deux secondes
  Object.assign(s, { accrafeed: false, manual: true, reverse: true, pulldown: 0 });
  const f0 = rig.get('feed');
  refus('levage du train à 0 % d\'abaissement', { avance: -1 }, 'palan');
  verifier(Math.abs(rig.get('feed') - f0) < 1e-6, `palan à 0 % : avance immobile (${mm(rig.get('feed') - f0)})`);
  // 5 % ≈ 10 bar : assez pour le poids du marteau et d'une tige (≈ 2 bar), pas pour la tête et son chariot en plus
  s.pulldown = 5;
  refus('levage du train à 5 % d\'abaissement', { avance: -1 }, 'palan');
  pas({ avance: -1 });
  verifier(Math.abs(rig.get('feed') - f0) < 1e-6 && proche(etat().pLevage, 0.05 * 207, 1e-6) && proche(s.pressions.retenue, 0.05, 1e-6),
    `palan à 5 % : avance immobile (${mm(rig.get('feed') - f0)}), vérin et jauge Holdback à la pression du palan (${etat().pLevage.toFixed(1)} bar)`);
  pas({});
  s.pulldown = 15;
  for (let k = 0; k < 0.3 / DT; k++) pas({ avance: -1 });
  const f1 = rig.get('feed');
  for (let k = 0; k < 0.5 / DT; k++) pas({ avance: -1 });
  const vLev = (rig.get('feed') - f1) / 0.5;
  const vAtt = (0.6 * 100 * LPM) / actuatorAreas(HYDRAULICS.functions.find((f) => f.id === 'feed').act).ret;
  verifier(proche(vLev, vAtt, 0.02), `palan à 15 % : le train monte à ${vLev.toFixed(3)} m/s (attendu ${vAtt.toFixed(3)})`);
  // pression de levage calculée par le circuit : frottement du vérin (8 bar), tête, chariot, marteau et tige
  const pLev = etat().pLevage;
  verifier(proche(pLev, 8 + poids1 / F_AVANCE_MAX * 207, 0.02) && pLev < 0.15 * 207 && proche(s.pressions.retenue, pLev / 207, 1e-6),
    `jauge Holdback : pression de levage pendant la montée (p. 234) : ${pLev.toFixed(1)} bar (${s.pressions.retenue.toFixed(3)})`);
  pas({});
  // Drill Lock en forage inversé : la poussée n'est pas réglée par l'abaissement (maximale)
  Object.assign(s, { pulldown: 0, lock: true });
  for (let k = 0; k < 10 / DT && !train.E.percussion; k++) pas({});
  verifier(train.E.percussion && proche(train.E.charge, F_AVANCE_MAX + poids1, 0.01), `Drill Lock inversé à 0 % : charge ${kN(train.E.charge)} (poussée maximale)`);
  s.pulldown = 15; arret(0.5);
  verifier(proche(train.E.charge, F_AVANCE_MAX + poids1, 0.01), `Drill Lock inversé à 15 % : charge ${kN(train.E.charge)} (poussée maximale)`);
  // fin du Drill Lock à 0 % : le recul de deux secondes demande au palan de lever le train
  s.pulldown = 0;
  const t1 = t, fr = rig.get('feed');
  s.lock = false;
  arret(1);
  verifier(depuis(t1).some((e) => e.cle === 'palan') && Math.abs(rig.get('feed') - fr) < 1e-6, `recul de fin de Drill Lock à 0 % : refus « palan », avance immobile (${mm(rig.get('feed') - fr)})`);
  arret(1.5);
  console.log(`✓ forage inversé : l'abaissement règle le palan (refus à 0 et 5 %, ${vLev.toFixed(3)} m/s à 15 %, levage à ${pLev.toFixed(1)} bar), poussée maximale en Drill Lock`);
}

sequence = 'sous-mode par défaut (p. 141, 254)';
{
  // pression d'avance maximale et retenue minimale, non réglables : les réglages n'agissent pas
  Object.assign(s, { manual: false, reverse: false, accrafeed: false, lock: false, pulldown: 0, holdback: 100 });
  for (let k = 0; k < 10 / DT && !train.E.percussion; k++) pas({ avance: 0.3, rotation: 0.5 });
  pas({ avance: 0.3, rotation: 0.5 });
  verifier(train.E.percussion && proche(train.E.charge, F_AVANCE_MAX + poids1, 0.01) && s.pressions.abaissement === 1 && s.pressions.retenue === 0,
    `poussée : charge ${kN(train.E.charge)}, jauges abaissement ${s.pressions.abaissement} et retenue ${s.pressions.retenue}`);
  arret(0.5);
  console.log(`✓ sous-mode par défaut : poussée maximale (${kN(F_AVANCE_MAX)}), retenue minimale`);
}

// ---------------------------------------------------------------- 6 — carrousel : arrêt pendant un indexage, bras
sequence = 'carrousel (p. 44-45, 200, 202)';
{
  positionForage();
  train.depart('fore', 2);
  s = s0();
  /** Un pas pompe arrêtée (arrêt d'urgence) : circuit hydraulique indisponible. */
  const pasArret = (cmd = {}) => {
    plant.hyd.drivers.get('elec').on = false;
    train.appliquer(plant.solve(train.preparer(DT, cmd, s, false)), DT, s, false);
    plant.hyd.drivers.get('elec').on = true;
    t += DT;
  };
  const car = () => rig.get('carousel');
  const sur = (k) => Math.abs(car() - carouselAngle(k)) < 1e-4;
  const deg = (x) => `${(x * 180 / Math.PI).toFixed(2)}°`;
  etape('pinces ouvertes : la tige 3 reste dans son alvéole', { pinces: -1 }, (e) => e.o >= 1 && e.pinceSur === null, 3);
  pas({ carrousel: -1 }); pas({});
  etape('Rotate Out : alvéole 2 au transfert', {}, () => sur(1), 10);
  // arrêt d'urgence pendant l'indexage suivant : toutes les fonctions en cours s'arrêtent (p. 44-45) ; au redémarrage,
  // manettes au neutre, le carrousel ne repart pas seul (mouvements inopinés du carrousel, p. 200)
  pas({ carrousel: -1 }); pas({});
  for (let k = 0; k < 1 / DT; k++) pasArret();
  const cStop = car();
  arret(2);
  verifier(!sur(0) && !sur(1) && Math.abs(car() - cStop) < 1e-9,
    `carrousel arrêté entre deux alvéoles à ${deg(cStop)} : ${deg(car())} deux secondes après le redémarrage`);
  // carrousel entre deux alvéoles : les pinces ne se ferment pas dans le carrousel (la fourche traverserait une tige
  // rangée), et le bras, fourche ouverte et vide, n'y entre pas au-delà de sa course dégagée
  const gArret = rig.get('clamp'), o0 = train.E.o;
  refus('pinces fermées dans le carrousel arrêté entre deux alvéoles', { pinces: 1 }, 'car-index-pinces');
  verifier(train.E.o === o0, `pinces restées ouvertes après le refus (${(train.E.o * 100).toFixed(0)} %)`);
  rig.set('clamp', 0.3 * CLAMP_STROKE);
  refus('Arm Out depuis 30 % vers le carrousel arrêté entre deux alvéoles', { bras: -1 }, 'car-index');
  const bArret = rig.get('clamp') / CLAMP_STROKE;
  verifier(bArret < 0.5, `bras arrêté à ${(bArret * 100).toFixed(1)} % de sa course, avant le volume balayé par le carrousel (50 %)`);
  rig.set('clamp', gArret);
  // un appui mène à l'alvéole voisine dans le sens demandé, sans en sauter une
  pas({ carrousel: -1 }); pas({});
  etape('Rotate Out depuis l\'arrêt : alvéole voisine (alvéole 1) au transfert', {}, () => sur(0), 10);
  // appui tenu pendant l'arrêt de la pompe : sans effet au redémarrage tant qu'il reste tenu
  for (let k = 0; k < 0.5 / DT; k++) pasArret({ carrousel: 1 });
  for (let k = 0; k < 1 / DT; k++) pas({ carrousel: 1 });
  verifier(sur(0), `Rotate In tenu pendant l'arrêt et au redémarrage : carrousel immobile (${deg(car())})`);
  pas({});
  // le carrousel peut tourner à tout moment (p. 202, remarque de l'étape 13), sauf bras dans le volume qu'il balaie
  const g0 = rig.get('clamp');
  rig.set('clamp', 0.3 * CLAMP_STROKE);
  pas({ carrousel: 1 }); pas({});
  etape('bras à 30 % de sa course, pinces grandes ouvertes : Rotate In accepté', {}, () => sur(1), 10);
  rig.set('clamp', 0.8 * CLAMP_STROKE);
  refus('bras à 80 % de sa course : Rotate In', { carrousel: 1 }, 'car-bras');
  verifier(sur(1), `carrousel immobile après le refus (${deg(car())})`);
  rig.set('clamp', g0);
  if (!echecs) console.log('✓ carrousel : immobile au redémarrage après un arrêt d\'urgence pendant un indexage, ni bras ni pinces dans le carrousel entre deux alvéoles, appui suivant vers l\'alvéole voisine, rotation permise bras dégagé');
}

// ---------------------------------------------------------------- 7 — temps accéléré, jauges, tête vide, rotation calée
sequence = 'commandes de forage (p. 44-45, 145, 230, 234, 253)';
{
  const e0 = echecs;
  const pasArret = (cmd = {}) => {
    plant.hyd.drivers.get('elec').on = false;
    train.appliquer(plant.solve(train.preparer(DT, cmd, s, false)), DT, s, false);
    plant.hyd.drivers.get('elec').on = true;
    t += DT;
  };
  const mmS = (x) => `${(x * 1000).toFixed(1)} mm/s`;
  const proche = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b) + 1e-9;
  positionForage();
  train.depart('forage-en-cours');
  s = s0();
  // Drill Lock en temps accéléré (×20) à 15 % d'abaissement : la vitesse d'avance automatique (p. 145) suit le fond
  Object.assign(s, { mode: 'drill', manual: true, air: true, eau: true, lock: true, pulldown: 15 });
  train.E.vitesse = 20;
  arret(1);
  let bascules = 0, prec = train.E.percussion;
  const p0 = train.profondeur();
  for (let k = 0; k < 3 / DT; k++) { pas({}); if (train.E.percussion !== prec) bascules++; prec = train.E.percussion; }
  const v20 = (train.profondeur() - p0) / 3;
  verifier(bascules === 0 && proche(v20, 20 * ROP, 0.01), `Drill Lock ×20 à 15 % : ${bascules} bascule(s) de la percussion, ${mmS(v20)} (attendu ${mmS(20 * ROP)})`);
  train.E.vitesse = 1;
  // pompe arrêtée (arrêt d'urgence), manette droite poussée : pas de pression, jauges au repos (p. 44-45)
  s.lock = false;
  for (let k = 0; k < 0.5 / DT; k++) pasArret({ avance: 1 });
  verifier(s.pressions.abaissement === 0 && s.pressions.retenue === 0 && s.pressions.rotation === 0, `pompe arrêtée : jauges ${JSON.stringify(s.pressions)}`);
  arret(2.5);

  // tête vide, forage manuel à 0 % d'abaissement et 0 % de retenue : la tête et son chariot descendent par leur poids
  positionForage();
  train.depart('fin-marteau');
  s = s0();
  Object.assign(s, { mode: 'drill' });
  etape('plaque sur les méplats du marteau', { plaque: 1 }, (e) => e.plaque === 'engagee', 10);
  // joint de la tête serré, marteau tenu par la plaque : rotation calée, la pression de rotation monte (p. 234)
  const t0 = t;
  for (let k = 0; k < 1 / DT; k++) pas({ rotation: 1 });
  const pCale = train.E.pRot;
  verifier(depuis(t0).some((e) => e.cle === 'cale') && train.E.pRot > 100 && s.pressions.rotation > 0.5,
    `rotation calée : pression de rotation ${train.E.pRot.toFixed(0)} bar (jauge ${s.pressions.rotation.toFixed(2)})`);
  pas({});
  etape('Breakout : tête dévissée du marteau', { vissage: -1 }, (e) => !e.td, 20);
  pas({});
  for (let k = 0; k < 0.5 / DT; k++) pas({ avance: -1 });
  pas({});
  Object.assign(s, { manual: true, pulldown: 0, holdback: 0 });
  const f0 = rig.get('feed'), t1 = t;
  for (let k = 0; k < 0.3 / DT; k++) pas({ avance: 1 });
  const jaugeAir = s.pressions.abaissement;
  verifier(rig.get('feed') < f0 - 0.05 && !depuis(t1).some((e) => e.type === 'verrou' && (e.cle === 'retenue' || e.cle === 'abaissement')),
    `tête vide à 0 % d'abaissement et de retenue : descente de ${mm(f0 - rig.get('feed'))}, refus ${JSON.stringify([...new Set(depuis(t1).filter((e) => e.type === 'verrou').map((e) => e.cle))])}`);
  // descente libre : le vérin d'avance est à la pression de sa charge, pas à la pression réglée (sous-mode par défaut)
  Object.assign(s, { manual: false });
  pas({ avance: -1 }); pas({});
  for (let k = 0; k < 0.2 / DT; k++) pas({ avance: 1 });
  verifier(jaugeAir < 0.05 && s.pressions.abaissement < 0.05, `descente libre : jauge Pulldown ${s.pressions.abaissement.toFixed(3)} (forage manuel : ${jaugeAir.toFixed(3)})`);
  pas({});
  if (echecs === e0) console.log(`✓ commandes : Drill Lock ×20 sans à-coups (${mmS(v20)}), jauges au repos pompe arrêtée, rotation calée à ${pCale.toFixed(0)} bar, tête vide descendue à 0 % (jauge Pulldown ${jaugeAir.toFixed(3)})`);
}

// ---------------------------------------------------------------- 8 — Reset Hole Depth et profondeur prédéfinie (p. 137)
// « avancer le foret jusqu'au contact de la surface, puis réinitialiser la profondeur du trou » ; en forage verrouillé,
// arrêt et recul de deux secondes à la profondeur prédéfinie, comptée depuis la remise à zéro
sequence = 'Reset Hole Depth (p. 137)';
{
  const e0 = echecs;
  const PI = 0.3048;
  positionForage();
  train.depart('forage-en-cours');
  s = s0();
  Object.assign(s, { mode: 'drill', manual: true, air: true, eau: true, lock: true, pulldown: 15 });
  train.E.vitesse = 20;
  arret(1.5);
  const reel0 = train.profondeur();
  verifier(Math.abs(s.profondeur * PI - reel0) < 1e-6, `avant la remise à zéro : profondeur affichée ${mm(s.profondeur * PI)} = réelle ${mm(reel0)}`);
  const tot0 = s.profondeurTotale;
  // la console (eris.js) met s.profondeur à 0 et compte la remise à zéro
  s.profondeur = 0; s.resetProfondeur = (s.resetProfondeur || 0) + 1;
  pas({});
  const reel1 = train.profondeur();
  verifier(s.profondeur * PI < 0.02, `juste après Reset Hole Depth : ${mm(s.profondeur * PI)} affichés (réelle ${mm(reel1)})`);
  verifier(s.profondeurTotale >= tot0, `profondeur totale gardée : ${(s.profondeurTotale * PI).toFixed(3)} m (avant ${(tot0 * PI).toFixed(3)} m)`);
  arret(1);
  const aff = s.profondeur * PI, reel2 = train.profondeur();
  verifier(aff > 0.05 && Math.abs(aff - (reel2 - reel1)) < 0.03, `après une seconde : ${mm(aff)} affichés, ${mm(reel2 - reel1)} forés depuis la remise à zéro`);
  // profondeur prédéfinie à 0,3 m sous la remise à zéro : arrêt quand la profondeur affichée l'atteint
  s.preset = 0.3 / PI;
  const t1 = t;
  for (let k = 0; k < 10 / DT && s.lock; k++) pas({});
  const ev = depuis(t1).find((x) => x.type === 'profondeur');
  verifier(ev && !s.lock && s.profondeurAtteinte && Math.abs(s.profondeur * PI - 0.3) < 0.03,
    `profondeur prédéfinie de 300 mm depuis la remise à zéro : ${ev ? `arrêt à ${mm(s.profondeur * PI)} affichés (réelle ${mm(ev.depth)})` : 'pas d\'arrêt'}`);
  train.E.vitesse = 1;
  s.lock = false; arret(2.5);
  // nouveau départ : la profondeur affichée redevient la profondeur réelle
  positionForage();
  train.depart('forage-en-cours');
  pas({});
  verifier(Math.abs(s.profondeur * PI - train.profondeur()) < 1e-6, `nouveau départ : profondeur affichée ${mm(s.profondeur * PI)} = réelle ${mm(train.profondeur())}`);
  if (echecs === e0) console.log(`✓ Reset Hole Depth : affichage remis à zéro à ${mm(reel1)} réels, total gardé, arrêt à la profondeur prédéfinie comptée depuis la remise à zéro`);
}

// ---------------------------------------------------------------- 9 — Drill Lock coupé par l'arrêt d'urgence (p. 44-45)
// l'arrêt d'urgence coupe Drill Lock (eris.js, arretTotal) : tout s'arrête, l'avance ne recule pas (pas de 'recul') ;
// une coupure normale de Drill Lock fait toujours reculer l'avance de 2 s (p. 233, étape 15)
sequence = 'Drill Lock et arrêt d\'urgence (p. 44-45, 233)';
{
  const e0 = echecs;
  positionForage();
  train.depart('forage-en-cours');
  s = s0();
  Object.assign(s, { mode: 'drill', manual: true, air: true, eau: true, lock: true, pulldown: 15 });
  arret(1);
  const t1 = t;
  // arrêt d'urgence : Drill Lock, air, eau coupés, machine hors service (ok faux)
  Object.assign(s, { estop: true, lock: false, air: false, eau: false, pompe: false, compresseur: false });
  for (let k = 0; k < 3 / DT; k++) { const dem = train.preparer(DT, {}, s, false); train.appliquer(plant.solve(dem), DT, s, false); t += DT; }
  verifier(!vu(t1, 'recul') && train.E.recul === 0, `arrêt d'urgence avec Drill Lock au fond : pas de recul (événements : ${[...new Set(depuis(t1).map((x) => x.type))].join(', ') || 'aucun'})`);
  // redémarrage, Drill Lock repris puis coupé normalement : recul de 2 s
  Object.assign(s, { estop: false, pompe: true, compresseur: true, air: true, eau: true, lock: true });
  arret(1);
  const t2 = t;
  s.lock = false;
  pas({});
  verifier(vu(t2, 'recul') && train.E.recul > 0, 'coupure normale de Drill Lock : recul de deux secondes');
  if (echecs === e0) console.log('✓ Drill Lock coupé par l\'arrêt d\'urgence : pas de recul ; coupure normale : recul de 2 s');
}

// ---------------------------------------------------------------- 10 — déblais du trou en cours (p. 186)
// bourrelet annulaire ouvert au centre : la bouche reste visible (aucun sommet en deçà du rayon de la bouche), il ne
// fait que grossir pendant le forage, reste mince (crête ≤ 4 cm) et ne rapetisse pas quand la percussion s'arrête ;
// l'eau injectée le mouille (couleur plus foncée), sans retour en arrière
sequence = 'déblais du trou (p. 186)';
{
  const e0 = echecs;
  positionForage();
  train.depart('forage-en-cours');
  s = s0();
  Object.assign(s, { mode: 'drill', manual: true, air: true, eau: false, lock: true, pulldown: 15 });
  train.E.vitesse = 20;
  const T = () => train.E.trou;
  const mesure = () => {
    const P = T().tas.geometry.attributes.position;
    let rMin = Infinity, rMax = 0, h = -Infinity;
    for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)); rMin = Math.min(rMin, r); rMax = Math.max(rMax, r); h = Math.max(h, P.getY(i)); }
    return { V: T().volume, rMin, rMax, h, m: T().mouille, lum: T().tas.material.color.getHSL({}).l };
  };
  const m0 = mesure();
  let recule = 0, prec = m0;
  for (let k = 0; k < 3 / DT; k++) { pas({}); const m = mesure(); if (m.V < prec.V - 1e-12 || m.rMax < prec.rMax - 1e-9) recule++; prec = m; }
  const m1 = mesure();
  s.eau = true;
  for (let k = 0; k < 3 / DT; k++) { pas({}); const m = mesure(); if (m.V < prec.V - 1e-12 || m.rMax < prec.rMax - 1e-9 || m.m < prec.m) recule++; prec = m; }
  const m2 = mesure();
  s.lock = false; arret(2.5);
  const m3 = mesure();
  train.E.vitesse = 1;
  const bouche = MARTEAU_BIT + 0.012;
  verifier(m1.V > m0.V && m2.V > m1.V && m3.V >= m2.V && m2.rMax > m0.rMax && !recule, `bourrelet : volume ${m0.V.toExponential(2)} → ${m1.V.toExponential(2)} → ${m2.V.toExponential(2)} m³, rayon ${mm(m0.rMax)} → ${mm(m2.rMax)}, ${recule} recul(s)`);
  verifier(m2.rMin >= bouche - 1e-6, `bouche visible : bourrelet dès ${mm(m2.rMin)} de l'axe (bouche ${mm(bouche)})`);
  verifier(m2.h <= 0.04 + 1e-6 && m2.rMax <= 0.55 + 1e-6, `bourrelet mince : crête ${mm(m2.h)}, rayon extérieur ${mm(m2.rMax)}`);
  verifier(m1.m === m0.m && m2.m > m1.m && m2.lum < m1.lum && m3.m >= m2.m, `déblais mouillés par l'eau injectée seulement : ${m0.m.toFixed(2)} → ${m1.m.toFixed(2)} (air seul) → ${m2.m.toFixed(2)} (eau), luminance ${m1.lum.toFixed(2)} → ${m2.lum.toFixed(2)}`);
  if (echecs === e0) console.log(`✓ déblais : bourrelet ouvert (bouche à ${mm(bouche)}) qui grossit sans reculer (rayon ${mm(m0.rMax)} → ${mm(m2.rMax)}, crête ${mm(m2.h)}), mouillé par l'eau seulement (${m2.m.toFixed(2)})`);
}

// ---------------------------------------------------------------- 11 — trou qui se bloque (p. 240, 241)
// signes : débris qui diminuent, pression de rotation qui monte, pénétration qui baisse ; le trou se nettoie taillant
// décollé et tête en rotation, avec ou sans air, jamais sans rotation ; frapper de nouveau avant est signalé
sequence = 'trou qui se bloque (p. 240, 241)';
{
  const e0 = echecs, forage = { mode: 'drill', manual: true, air: true, eau: true, lock: true, pulldown: 15 };
  const psi = (b) => `${Math.round(b * 14.5038)} psi`;
  const bloque = (sec) => {
    positionForage();
    train.depart('forage-en-cours');
    s = Object.assign(s0(), forage);
    train.E.vitesse = 1;
    arret(1);
    const sain = { p: train.E.pRot, taux: train.E.taux, debris: train.E.debris };
    train.fracturer(0.02);
    const t0 = t;
    for (let k = 0; k < 10 / DT && !vu(t0, 'blocage'); k++) pas({});
    verifier(vu(t0, 'blocage') && train.profondeur() > 0.02, 'roche fracturée atteinte : le trou commence à se bloquer');
    for (let k = 0; k < sec / DT; k++) pas({});
    return { t0, sain };
  };
  const { t0, sain } = bloque(4);
  verifier(sain.debris === 1 && train.E.pRot > 1.6 * sain.p && train.E.debris < 0.5 && train.E.taux < 0.9 * sain.taux, `après 4 s : ${psi(sain.p)} → ${psi(train.E.pRot)}, débris ${train.E.debris.toFixed(2)}, pénétration ${mmS(sain.taux)} → ${mmS(train.E.taux)}`);
  const signes = `${psi(sain.p)} → ${psi(train.E.pRot)} et débris à ${Math.round(100 * train.E.debris)} % en 4 s`;
  // rien fait : train coincé, plus de débris ni d'avance, sous le seuil de l'antiblocage (p. 230)
  for (let k = 0; k < 20 / DT && !vu(t0, 'coince'); k++) pas({});
  verifier(vu(t0, 'coince') && train.E.debris === 0 && train.E.taux === 0 && train.E.pRot < P_ANTIBLOCAGE, `rien fait : train coincé (${psi(train.E.pRot)}, débris ${train.E.debris})`);
  // percussion coupée, avance reculée sans rotation : rien ne se nettoie, c'est signalé ; avec la rotation, le trou se nettoie
  s.lock = false;
  for (let k = 0; k < 6 / DT; k++) pas({ avance: -0.3 });
  verifier(train.E.bouchon === 1 && vu(t0, 'sans-rotation'), `recul sans rotation : bouchon ${train.E.bouchon.toFixed(2)}, signalé ${vu(t0, 'sans-rotation')}`);
  const t1 = t;
  for (let k = 0; k < 20 / DT && !vu(t1, 'trou-propre'); k++) pas({ rotation: 1 });
  const net = t - t1;
  verifier(vu(t1, 'trou-propre') && train.E.debris === 1 && train.E.blocage === 0 && !vu(t0, 'force'), `rotation, taillant décollé : trou propre en ${net.toFixed(1)} s`);
  // repris sans nettoyer : signalé
  const B = bloque(4);
  s.lock = false;
  for (let k = 0; k < 2.2 / DT; k++) pas({});
  s.lock = true;
  for (let k = 0; k < 2 / DT && !vu(B.t0, 'force'); k++) pas({});
  verifier(vu(B.t0, 'force'), 'percussion remise avant le nettoyage : signalée');
  // air de rinçage réduit ou coupé, comme le manuel le recommande (p. 241) : pas plus lent qu'avec l'air à fond
  const nettoie = (air) => {
    bloque(4);
    Object.assign(s, { lock: false, air: false, collar: false, eau: air !== null });
    if (air) s[air] = true;
    const t2 = t;
    for (let k = 0; k < 30 / DT && !vu(t2, 'trou-propre'); k++) pas({ rotation: 1, avance: rig.get('feed') < -0.4 ? -0.3 : 0 });
    return vu(t2, 'trou-propre') ? t - t2 : Infinity;
  };
  const [plein, reduit, coupe] = ['air', 'collar', null].map(nettoie);
  verifier(coupe < 30 && reduit <= plein + DT && coupe <= plein + DT, `nettoyage : ${plein.toFixed(1)} s à l'air de forage, ${reduit.toFixed(1)} s à l'air de collier, ${coupe.toFixed(1)} s air coupé`);
  if (echecs === e0) console.log(`✓ trou qui se bloque : ${signes}, train coincé si rien n'est fait, nettoyé en ${net.toFixed(0)} s taillant décollé et tête en rotation seulement`);
}

console.log(echecs ? `✕ ${echecs} écart(s)` : `✓ train de tiges conforme aux procédures (${n} étapes, ${Math.round(t)} s simulées)`);
process.exit(echecs ? 1 : 0);
