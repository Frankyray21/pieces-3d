// Boyaux du châssis et de la machine : [départ, arrivée, grosseur JIC, circuit, options]. D'après les schémas du manuel : hydraulique
// (feuilles P424 et suivantes) et air (P418 et suivantes). Les prises portent le nom de leur feuille ; « /1 », « /2 » : sorties d'un té.
// Aucune liste ne nomme ces boyaux : ils sont ajoutés sans repère. Après tout changement : node src/refonte/_du311/chassis-tvk/calculer.mjs
import { LIENS as LAV } from '../avance-tvk/reseau.js';
export const RB = { 4: 0.007, 6: 0.009, 8: 0.011, 12: 0.015, 16: 0.019, 20: 0.024, 24: 0.028, 32: 0.034, 33: 0.0318, 40: 0.0385 };
export const CIRCUITS = {
  mat: 'Hydraulique du mât (cloison vers avance, tête, mors)',
  p1: 'Hydraulique : pression, pompe 100 cc', p2: 'Hydraulique : pression, pompe 74 cc (avance)', pd: 'Hydraulique : pompe diesel', moteur: 'Moteur diesel : filtres à huile et à carburant', asp: 'Hydraulique : aspiration des pompes', ret: 'Hydraulique : retour au réservoir',
  dr: 'Hydraulique : drains', ls: 'Hydraulique : pilotage (LS)', rot: 'Rotation et tête', av: 'Avance', mors: 'Mors, centreur et serrage', bras: 'Bras à tiges', sting: 'Stabilisateurs du mât (stingers)',
  gli: 'Glissière : coulissement, pivot, bascule', ext: "Extension de l'avance", jam: 'Stabilisateurs de la machine', trans: 'Translation des chenilles', act: "Vanne d'air de forage (actionneur)",
  air: 'Air haute pression', airp: 'Air de commande et décharge', eau: 'Eau', pe: "Pompe à eau (moteur hydraulique)", gr: 'Graisse', mes: 'Mesure (capteurs et manomètres)', rem: 'Remplissage du réservoir',
};
/** Boyaux de l'avance retracés dans la machine : ceux de P088 et P090, l'arrivée d'air (46) et ceux qui, l'avance montée, passeraient dans la plaque
 * P024, ses vérins ou le cadre de la glissière P168. Mêmes prises et mêmes grosseurs que dans avance-tvk/reseau.js. */
const REPRIS = /^(P054\.(3|5|6)|P058\.14|P064\.(11|12|13|14|15|16|21|22|23|24)|P084\.(4|12))\./;
/** Bouts de P088 côté mât, dans l'ordre des passe-cloisons. */
export const MAT = LAV.filter((l) => l.kit === 'P088').map((l) => [l.b, l.t]);
/** Tés tournants vissés sur un orifice : [prise, grosseur, sorties]. */
export const TES = [
  ['P374.1', 6, [[-1, 0, 0], [1, 0, 0]]], ['P350.arret_A', 12, [[1, 0, 0], [0, 1, 0]]], ['P350.arret_B', 12, null], ['P282.decharge_milieu', 6, [[0, 0, 1], [0, 0, -1]], 'f'],
  ['P176G.A', 6, null], ['P176G.B', 6, null], ['P368.graisse', 6, null], ['P204.selecteur_1', 6, null],
];
export const LIENS = [];
// « mN » / « cN » : passe-cloison N, côté machine / côté mât ; « jN » / « kN » : joint JIC N, côté machine / côté cloison.
const L = (c, ou) => (a, b, t, o = {}) => LIENS.push({ id: `${a}>${b}`, a, b, t, c, ou, ...o });
const paire = (f, a, b, t, o) => { f(a[0], b[0], t, o); f(a[1], b[1], t, o); };
// --- gros boyaux d'abord : ils prennent la meilleure place
let l = L('asp', 'P212'); [40, 33, 33].forEach((t, i) => l(`P212.asp${i + 1}a`, `P212.asp${i + 1}b`, t, { nu: true, va: 0, vb: 0, droit: !i })); // aspiration : bouts cannelés de P212
l = L('air', 'P222'); l('P274.refoulement', 'P222.boyau6a', 32, { va: 0, vb: 0 }); l('P222.boyau6b', 'P392.entree2', 32);
l = L('air', 'P392'); l('P308.sortie', 'P392.boyau3', 32);
l = L('air', 'av'); l('P322.sortieAir', 'P156.airBas', 32, { av: 'P032.46.0', via: [[1.98, 0.45, 0.74]], va: 0, vb: 0 });
l = L('moteur', 'P242'); for (const i of [0, 1]) l(`moteur.huile${i}a`, `moteur.huile${i}b`, 12); for (const i of [0, 1]) l(`moteur.carb${i}a`, `moteur.carb${i}b`, 4); // boyaux du moteur : même ordre que dans P264 et P262
l = L('p1', 'c'); l('P272.sortie100', 'P350.entree1', 16); l('P350.sortie1', 'P346.P', 16); l('P346.P1', 'P194.P', 12); l('P346.P2', 'P214.P', 12); l('P346.P3', '14.a', 12); l('14.b', 'P192.P', 12); l('14.c', 'P196.P', 12);
l = L('p2', 'c'); l('P272.sortie74', 'P350.entree2', 16, { via: [[-1.9, 0.92, 0.60]] }); l('P350.sortie2', 'P190.P', 16);
l = L('pd', 'c'); l('P242.pompeRefoulement1', 'P350.arret_A/1', 12); l('P242.pompeRefoulement2', 'P350.arret_A/2', 12); paire(l, ['P350.arret_B/1', 'P350.arret_B/2'], ['P350.pont1', 'P350.pont2'], 12);
l = L('ret', 'c'); l('P376.T', 'P224.huileEntree', 20); l('P224.huileSortie', 'P378.retour_te', 20); l('P194.T', 'P376.T2', 16); l('P192.T', 'P376.T1', 16); l('P196.T', 'P376.T3', 12); l('P190.T', 'P376.T4', 12); l('P388.T', 'P376.T5', 12);
l('P214.T', 'P256.refroidisseurHaut', 16); l('P256.refroidisseurBas', 'P378.retour', 16);
// --- translation : un bloc d'équilibrage par chenille
l = L('trans', 'c'); paire(l, ['P214.A5', 'P214.B5'], ['P364.V1', 'P364.V2'], 12); paire(l, ['P214.A6', 'P214.B6'], ['P362.V1', 'P362.V2'], 12);
paire(l, ['P364.C1', 'P364.C2'], ['P344.B_g', 'P344.A_g'], 12); paire(l, ['P362.C1', 'P362.C2'], ['P344.A_d', 'P344.B_d'], 12); l('P374.1/1', 'P344.frein_g', 6); l('P374.1/2', 'P344.frein_d', 6); l('P344.pilote_g', 'P344.pilote_d', 6); l('P214.jauge', 'P374.3', 6);
l = L('jam', 'c'); [['1', 'AVG'], ['2', 'AVD'], ['3', 'ARG'], ['4', 'ARD']].forEach(([n, k]) => paire(l, [`P214.A${n}`, `P214.B${n}`], [`P332${k}.E`, `P332${k}.R`], 6));
// --- bancs de forage vers la cloison, la glissière et les organes
l = L('rot', 'm'); paire(l, ['P194.A1', 'P194.B1'], ['m1', 'm2'], 12);
l = L('av', 'm'); l('P190.A1', 'm3', 12); l('P236.verin', 'm4', 12); l = L('av', 'c'); l('P190.B1', 'P236.pompe', 12); l('P236.pilote', 'P204.selecteur_2', 6); l('P236.drain', 'P376.T6', 6);
l('P190.LSB1', 'P204.forage_inverse_1', 6); l('P190.LSA1', 'P204.forage_inverse_3', 6); l('P204.forage_inverse_2', 'P204.avance_rapide_2', 6); l('P204.avance_rapide_1', 'P204.tirage_flanc', 6); l('P204.selecteur_3', 'P204.verrou_retenue_2', 6); l('P204.verrou_retenue_3', 'P204.retenue_te1', 6);
l = L('pe', 'c'); paire(l, ['P194.A2', 'P194.B2'], ['P326.moteurA', 'P326.moteurB'], 8);
l = L('mors', 'm'); paire(l, ['P194.A3', 'P194.B3'], ['j10', 'j11'], 8); paire(l, ['P194.A4', 'P194.B4'], ['m14', 'j1'], 6); paire(l, ['P194.A5', 'P194.B5'], ['m8', 'm9'], 6);
l = L('act', 'c'); paire(l, ['P194.A6', 'P194.B6'], ['P322.ouvrir', 'P322.fermer'], 6);
l = L('sting', 'm'); paire(l, ['P192.A1', 'P192.B1'], ['j2', 'j3'], 6); paire(l, ['P192.A2', 'P192.B2'], ['j4', 'j5'], 6); paire(l, ['P192.A3', 'P192.B3'], ['m10', 'm11'], 6); paire(l, ['P192.A4', 'P192.B4'], ['m12', 'm13'], 6);
l = L('ext', 'm'); paire(l, ['P192.A5', 'P192.B5'], ['m6', 'm7'], 6); paire(l, ['P032.P042_MA1', 'P032.P042_VA1'], ['P028G.fond', 'P028G.tige'], 6); paire(l, ['P032.P042_MA2', 'P032.P042_VA2'], ['P028D.fond', 'P028D.tige'], 6);
l = L('gli', 'm'); paire(l, ['P192.A6', 'P192.B6'], ['P168.act_basG1', 'P168.act_basD1'], 6); paire(l, ['P192.A7', 'P192.B7'], ['P168.coul_bas_sortie', 'P168.coul_bas_rentree'], 6); paire(l, ['P178B.sortie1', 'P178B.rentree1'], ['P178H.sortie1', 'P178H.rentree1'], 6);
paire(l, ['P192.A8', 'P192.B8'], ['P176G.A/1', 'P176G.B/1'], 6); paire(l, ['P176G.A/2', 'P176G.B/2'], ['P176D.A', 'P176D.B'], 6);
l = L('bras', 'm'); paire(l, ['P196.A1', 'P196.B1'], ['j6', 'j7'], 6); paire(l, ['P196.A2', 'P196.B2'], ['j8', 'j9'], 6);
// --- P088 (26 boyaux) et P090 (12) : la cloison est posée sur le châssis, leurs tracés sont refaits jusqu'au mât
const de = (kit) => LAV.filter((l) => l.kit === kit).map((l) => l.id), k88 = de('P088'), k90 = de('P090');
l = L('mat', 'av'); MAT.forEach(([b, t], i) => l(`c${i + 1}`, b, t, { av: k88[i] })); for (let i = 1; i <= 12; i++) l(`m${i + 14}`, `k${i}`, 6, { av: k90[i - 1] });
for (const x of LAV) if (REPRIS.test(x.id)) l(x.a, x.b, x.t, { av: x.id });
// --- pilotage, drains
l = L('ls', 'c'); l('P194.LS', 'P358.entree3', 6); l('P192.LS', 'P358.entree1', 6); l('P196.LS', 'P358.entree2', 6); l('P388.LS', 'P358.entree4', 6); l('P358.sortie1', 'P386.LS_forage', 6); l('P214.LS', 'P386.LS_translation', 6); l('P386.sortie', 'P252.2a', 6); l('P252.1', 'P208.LS1', 6); l('P252.3', 'P204.selecteur_pompe_1', 6); l('P190.LS', 'P204.selecteur_pompe_2', 6); l('P204.selecteur_pompe_3', 'P208.LS2', 6);
l = L('dr', 'c'); l('P208.T1', 'P380.retour1_d', 16); l('P208.T2', 'P380.retour2_d', 16, { va: [0, 1, 0] }); l('P344.drain_g', 'P380.retour1_g', 8); l('P344.drain_d', 'P380.retour2_g', 8); l('P326.drain', 'P376.T7', 6); l = L('dr', 'm'); l('m5', 'P204.selecteur_1/1', 6); l('j12', 'P204.selecteur_1/2', 6);
l = L('rem', 'c'); l('P350.remplissage', 'P378.remplissage', 8);
// --- eau
l = L('eau', 'c'); l('P366.versPompe', 'P224.eauEntree', 16, { via: [[-2.4, 0.86, -0.32]] }); l('P224.eauSortie', 'P222.eauEntree', 16); l('P222.eauSortie', 'P326.entreeEau', 12); l('P326.vers3voies', 'P324.pompe', 8); l('P324.forage', 'P322.entreeEau1', 8); l('P324.lavage', 'P238.alimentation', 8); l('P326.retourMine', 'P366.derivation', 8);
// --- air de commande, graisse, mesures
l = L('airp', 'c'); l('P392.air8', 'P270.pilote1', 8); l('P270.decharge1', 'P226.navette_1', 6); l('P270.pilote2', 'P226.v1_P', 6); l('P226.navette_2', 'P282.decharge_milieu/1', 6); l('P282.decharge_milieu/2', 'P282.decharge_gauche', 6); l('P226.v1_A', 'P282.decharge_droite', 6);
l('P312.sortie', 'P360.air_entree', 6); l('P360.air_regle', 'P360.ev_entree', 6); l('P360.ev_sortie', 'P368.air', 6); l('P360.ev_sortie2', 'P368.air2', 6);
l = L('gr', 'c'); paire(l, ['P368.graisse/1', 'P368.graisse/2'], ['P218.entreeA', 'P218.entreeB'], 6); l('P218.sortieV30', 'P396.graisse', 6);
l = L('mes', 'c'); l('P204.retenue_haut', 'P394.retenue', 6); l('P204.tirage_haut', 'P394.avance', 6); l('P366.manometre', 'P394.eauMine', 6); l('P392.pressionReservoir', 'P394.reservoir', 6); l('P322.pressionAir', 'P394.airForage', 6); l('P314.lecture_2', 'P394.airMine', 6);
l('P394.rotation1b', 'P220.rotation', 6); l('P394.huileCompresseur2', 'P220.huileCompresseur', 6); l('P314.lecture_1', 'P220.airMine', 6);
/** Boyaux de P032 que la machine remplace : identifiant dans l'avance -> identifiant ici. */
export const REMPLACE = new Map(LIENS.filter((x) => x.av).map((x) => [x.av, x.id]));
