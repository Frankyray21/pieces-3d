// Contrôle du train de tiges piloté par l'opérateur (simulateur DU, sans navigateur) : la foreuse en position de
// forage, un opérateur virtuel suit pas à pas les procédures du manuel de l'utilisateur et le contrôle vérifie,
// à chaque étape, que le train fait ce que le manuel décrit :
//   - amorçage du trou et forage du marteau sur toute la course (p. 232 à 234) ;
//   - ajout d'une tige (p. 200 à 202), puis forage verrouillé jusqu'en fin de course ;
//   - remontée des tiges avec le piston cannelé (p. 204 à 207), puis marteau rangé dans le centreur ;
//   - commandes refusées : celles qui feraient tomber le train, plier le bras ou casser le piston cannelé.
//
// Usage : node scripts/check-train.mjs [-v]
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import * as shapes from '../src/viewer/shapes.js';
import builders from '../src/models/du311-std/index.js';
import { Rig } from '../src/sim/kinematics.js';
import { BODIES, RULES, groundClearance, HAMMER_STOW, carouselAngle, CLAMP_STROKE } from '../src/sim/du311-std.js';
import { FEED } from '../src/models/du311-std/feed.js';
import { feedToMachine as fm } from '../src/models/du311-std/machine.js';
import { createPlant } from '../src/sim/plant.js';
import { creerTrain, TIGE } from '../src/simulateur-du/train.js';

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

// ---------------------------------------------------------------- position de forage : pied du mât à 1 cm du sol
function positionForage() {
  for (const b of rig.bodies.values()) if (b.min !== undefined) rig.set(b.name, 0 >= b.min && 0 <= b.max ? 0 : b.min);
  let lo = 0.3, hi = -0.15;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    rig.set('ext', m);
    if (groundClearance(rig) < 0.01) hi = m; else lo = m;
  }
  rig.set('ext', lo);
  rig.apply();
}

// ---------------------------------------------------------------- pupitre virtuel
const s0 = () => ({
  lock: false, air: false, eau: false, manual: false, accrafeed: false, makeup: false, spline: false, collar: false,
  rotationVitesse: 50, pulldown: 30, holdback: 0, preset: 0, profondeur: 0, recul: 0, profondeurAtteinte: false,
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
  verifier(sol < HAMMER_STOW && sol > HAMMER_STOW - 0.1, `sol sur l'axe à ${mm(sol)} (taillant rangé à ${mm(HAMMER_STOW)})`);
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
refus('plaque dégagée sous le poids du train', { plaque: -1 }, 'chargee');
etape('poids retiré de la plaque', { avance: -0.1 }, (e) => !e.chargee, 3);
etape('plaque dégagée', { plaque: -1 }, (e) => e.plaque === 'ouverte', 5);
verifier(!vu(0, 'chute-train'), 'aucune tige tombée');

console.log(echecs ? `✕ ${echecs} écart(s)` : `✓ train de tiges conforme aux procédures (${n} étapes, ${Math.round(t)} s simulées)`);
process.exit(echecs ? 1 : 0);
