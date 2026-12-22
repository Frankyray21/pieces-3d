// STM-1500, unité MRI 2873 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import * as THREE from 'three';
import { base, foreusePosee, tige, outilsPose, prise, k } from '../_machines/stm.js';
import { plancher } from '../_machines/plancher.js';
import { placeStm, rabattreCapot, capuchon } from '../_machines/stm-place.js';
import { peinture, repeindre, user } from '../_machines/peinture.js';
import { poserConsoleSystem, poserPorte, piedAFentes, pine, raccordBroche } from './details.js';

export const POSE = { incl: 0, relevage: 600, avance: 1500, treuil: -1000, rallonge: false };
const fini = { fine: 0.02, wave: 0.006, rough: 0.24, tint: 0.09, fs: 27, cs: 0.9, env: 1, large: 0.14, rs: 13 };
/** Peintures de la machine : rouge vif un peu poussiéreux, noir gras, moteur gris sali, serre-tiges noir rouillé, groupe écaillé. */
const teintes = () => ({
  ROUGE: peinture('rouge2873', 'red', 0xbd0f1b, { ...fini, craie: 0.12, rust: 0 }),
  ROUGE_GROUPE: peinture('rougeGroupe2873', 'red', 0xa8141d, { ...fini, craie: 0.3, rust: 0.05, rs: 6 }),
  NOIR: peinture('noirTraineau2873', 'black', 0x131314, { ...fini, craie: 0.06, rust: 0.03 }, { clearcoat: 0.35, clearcoatRoughness: 0.4, roughness: 0.55 }),
  GRIS: peinture('grisMoteur2873', 'blackCast', 0x7f7a6e, { ...fini, fine: 0.05, craie: 0.35, rust: 0.16, rs: 16 }, { clearcoat: 0.05, roughness: 0.8 }),
  SERRE: peinture('serreTiges2873', 'black', 0x2b2825, { ...fini, rust: 0.2, rs: 10 }, { clearcoat: 0.1, roughness: 0.75 }),
  BRIDE: peinture('brideRouillee2873', 'black', 0x7a5a38, { ...fini, rust: 0.2, rs: 14 }, { clearcoat: 0, roughness: 0.85 }),
  TIGE: peinture('tigeRouillee2873', 'black', 0x8c5a28, { ...fini, craie: 0.3, tint: 0.2, rust: 0.1, rs: 16, rc: 0.8 }, { clearcoat: 0, roughness: 0.82 }),
  GALET: peinture('tambourRouille2873', 'black', 0x2c2825, { ...fini, rust: 0.14, rs: 10 }, { clearcoat: 0.1, roughness: 0.7 }),
});

let bois = null;
const PLANCHES = (m) => (bois ??= Object.assign(m.clone(), { name: 'planches-2873', color: new THREE.Color(0x7d6a58), roughness: 0.6 }));

const P010 = (api) => {
  const C = teintes(), rouges = { red: C.ROUGE, umBlue: C.ROUGE, redDark: C.ROUGE };
  const r = foreusePosee(api, POSE, {
    sans: ['20'],
    peintures: { 1: { black: C.NOIR }, 4: { black: C.GALET }, 16: { black: C.SERRE, steel: C.BRIDE }, 9: { ...rouges, blackCast: C.GRIS, castAlu: C.GRIS }, '*': rouges },
    usure: { 1: { graisse: 0.95, haut: 0.42 }, 4: { graisse: 0.8 }, 16: { graisse: 0.6 }, 2: { graisse: 0.25, frotte: 0.4 }, 11: { graisse: 0.3, frotte: 0.3 }, 5: { graisse: 0.35 }, 18: { graisse: 0.6 } },
    retouche: (ref, o) => { if (ref === '4') rabattreCapot(o); if (ref === '3') return piedAFentes(o, C.ROUGE); },
  });
  return { ...r, view: { dir: [-0.3, 0.42, 1] } };
};

const P002 = (api) => {
  const C = teintes(), O = outilsPose(POSE), F = api.sub('P010', { quality: 0.7 }), tete = (q) => O.m(O.tete(q));
  api.part('1', F);
  const GRIS = peinture('boyauGris2873', 'hose', 0x5e6163), JAUNE = peinture('boyauJaune2873', 'hose', 0xe0ac24), a = new THREE.Group();
  const W = placeStm(api, POSE, F, { bloc: 1.52, via: { T_TREUIL: ([, , ...fin]) => [[1.2, 0.2, -0.62], [0.95, 0.04, -0.68], [0.45, 0.04, -0.66], ...fin] }, capuchons: ['SETUP_2'], boyau: peinture('boyauNoir2873', 'hose', 0x19191b) });
  // Tige brun rouille : à travers le serre-tiges, la broche et le mandrin, puis le raccord et le boyau gris (branché à la sortie
  // « pompe à eau » du bloc du traîneau : hypothèse, son autre bout est hors champ).
  const RB = raccordBroche(470, C.TIGE), decale = (o, dx) => { const g = new THREE.Group(); g.add(o); g.position.x = dx * k; return g; };
  const T = new THREE.Group(); T.add(tige(api, POSE, -1060, 470 + POSE.avance, C.TIGE), decale(RB.o, POSE.avance - POSE.relevage));
  api.part('5', T);
  const bB = prise(tete(RB.bout), [1, 0, 0]);
  W.mener('BROCHE', bB, W.bloc.sortie('WATER_PUMP'), 0.019, [[2.0, 1.25, -0.05], [2.3, 1.24, -0.15], [2.52, 0.85, -0.3], [2.6, 0.3, -0.5], [2.55, 0.03, -0.9], [2.1, 0.03, -1.2], [1.45, 0.03, -1.0], [1.18, 0.06, -0.74], [1.2, 0.36, -0.52]], ['eau', 'Eau de forage', 'Bloc de raccords du traîneau', 'Broche'], { matiere: GRIS, versB: [-0.7, 0, -1], courbe: 10, boites: [[1.85, 2.44, 0.45, 1.175, -0.115, 0.115], [1.8, 1.93, 0.78, 1.06, -0.2, 0.2]] });
  // Serre-tiges : le boyau noir tombe du dessus du corps au plancher (photo 60918) ; branché à SETUP 1 du bloc (hypothèse).
  W.mener('SERRE', prise(O.m(O.mat([-515, 1235 + 148, 0])), [0, 1, 0]), W.bloc.sortie('SETUP_1'), 0.0125, [[-1.1, 1.4, -0.32], [-0.98, 1.0, -0.52], [-0.96, 0.4, -0.72], [-0.9, 0.03, -0.92], [-0.2, 0.03, -0.95], [0.9, 0.03, -0.9], [1.52, 0.05, -0.76], [1.6, 0.3, -0.56]], ['serre-tiges', 'Serre-tiges', 'Bloc de raccords du traîneau', 'Serre-tiges'], { versA: [0, 0, -1], versB: [0, 0, -1], courbe: 9 });
  // Deux boyaux d'eau jaunes : embouts du refroidisseur, puis au plancher ; l'autre bout, invisible, est bouché et posé au sol.
  [[1404, [-237, 1404, -436], [0, 1, 0], [-1, 0, 0]], [1115, [-277, 1118, -436], [-1, 0, 0], null]].forEach(([, p, d, vers], i) => {
    const A = prise(tete(p), d), B = prise([2.62 + i * 0.16, 0.027, -1.5 - i * 0.12], [-0.94, 0, -0.34]);
    const h = i ? 0.95 : 1.2, x = i ? 0.26 : 0.18;
    W.mener('EAU' + i, A, B, 0.0175, [[x - 0.05, h, -0.6 - i * 0.05], [x - 0.36, 0.72, -0.86], [x - 0.48, 0.25, -1.08 - i * 0.06], [x - 0.2, 0.03, -1.42 - i * 0.09], [x + 0.8, 0.03, -1.52 - i * 0.09], [1.75, 0.03, -1.28 - i * 0.09], [2.2, 0.03, -1.62 - i * 0.1]], ['eau', `Eau du refroidisseur ${i + 1}`, 'Hors champ (bouché)', 'Refroidisseur de la tête'], { matiere: JAUNE, versA: vers, raccordB: { adapt: false }, courbe: 9 });
    a.add(capuchon({ p: B.p, d: B.d.clone().negate() }, 0.019, 'yellow'));
  });
  a.add(pine(-POSE.relevage, C.BRIDE));
  // Boyaux noirs peu poussiéreux : la boue ne tient qu'au ras du plancher.
  W.boyaux.traverse((o) => { if (o.isMesh && /^(boyau|ruban)/.test(o.material.name)) { o.userData.hautUsure = 0.7; o.userData.usureProfil = { graisse: 0.9 }; } });
  // Console et groupe de la machine.
  poserConsoleSystem(W.console.o); repeindre(W.groupe.o, { red: C.ROUGE_GROUPE }); poserPorte(W.groupe.o, C.ROUGE_GROUPE); user(W.groupe.o, { graisse: 0.4 });
  api.part('2', W.groupe.o); api.part('3', W.console.o); api.add(W.boyaux); api.add(a);
  // Planches brun foncé, mouillées et boueuses.
  const sol = plancher({ x0: -2.1, x1: 4.9, z0: -5.4, z1: 1.6, eau: 1, graine: 3 });
  sol.traverse((o) => { if (o.isMesh && o.material.name === 'planches-place') o.material = PLANCHES(o.material); });
  api.part('4', sol);
  return { view: { dir: [-0.3, 0.42, 1] } };
};
export default { ...base, P002, P010 };
export const refonte = { date: '2026-12-22', sources: "Photos de la machine réelle, manuel FBRA-002" };
