// STM-1500, unité MRI 2873 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import * as THREE from 'three';
import { base, foreusePosee, tige, outilsPose, prise, k } from '../_machines/stm.js';
import { plancherStm } from '../_machines/stm-plancher.js';
import { avecPatine } from '../_machines/patine.js';
import { avecFini } from '../_machines/stm-fini.js';
import { gainesTextiles } from '../_machines/stm-boyaux.js';
import { PATINE, PATINE_PLACE, BOIS } from './patine.js';
import { rabattreCapot } from '../_machines/stm-place.js';
import { ajouterTraces } from '../stm-1500/pose-boyau.js';
import TRACES from './traces.js';
import { boyaux2873 } from './boyaux.js';
import { peinture, repeindre, user } from '../_machines/peinture.js';
import { poserConsoleSystem, poserPorte, piedAFentes, boutsFourche, pine, raccordBroche, peauBoyau, echelleBoyaux } from './details.js';

ajouterTraces(TRACES);
export const POSE = { incl: 0, relevage: 600, avance: 1500, treuil: -735, rallonge: false };
const fini = { fine: 0.02, wave: 0.006, rough: 0.24, tint: 0.09, fs: 27, cs: 0.9, env: 1, large: 0.14, rs: 13 };
/** Peintures de la machine : rouge vif un peu poussiéreux, noir gras, moteur gris sali, serre-tiges noir rouillé, groupe écaillé. */
const teintes = () => ({
  ROUGE: peinture('rouge2873', 'red', 0xa61019, { ...fini, craie: 0.12, rust: 0 }),
  // vieille laque sourde : elle ne renvoie plus le ciel, qui faisait virer les panneaux au rose
  ROUGE_GROUPE: peinture('rougeGroupe2873', 'red', 0x8d1419, { ...fini, craie: 0.08, rust: 0.018, rs: 17, rz: 0.4, re: 1, rh: 0.9 }, { clearcoat: 0.2, clearcoatRoughness: 0.5, roughness: 0.62 }),
  NOIR: peinture('noirTraineau2873', 'black', 0x131314, { ...fini, craie: 0.06, rust: 0.03 }, { clearcoat: 0.35, clearcoatRoughness: 0.4, roughness: 0.55 }),
  GRIS: peinture('grisMoteur2873', 'blackCast', 0x7f7a6e, { ...fini, fine: 0.05, craie: 0.35, rust: 0.16, rs: 16 }, { clearcoat: 0.05, roughness: 0.8 }),
  SERRE: peinture('serreTiges2873', 'black', 0x2b2825, { ...fini, rust: 0.2, rs: 10 }, { clearcoat: 0.1, roughness: 0.75 }),
  BRIDE: peinture('brideRouillee2873', 'black', 0x7a5a38, { ...fini, rust: 0.2, rs: 14 }, { clearcoat: 0, roughness: 0.85 }),
  TIGE: peinture('tigeRouillee2873', 'black', 0x8c5a28, { ...fini, craie: 0.3, tint: 0.2, rust: 0.1, rs: 16, rc: 0.8 }, { clearcoat: 0, roughness: 0.82 }),
  GALET: peinture('tambourRouille2873', 'black', 0x2c2825, { ...fini, rust: 0.14, rs: 10 }, { clearcoat: 0.1, roughness: 0.7 }),
});

const NOIRS = () => (noirs ??= peauBoyau('boyauNoir2873', 0x19191b, { texte: 'HYDRAULIC HOSE  SAE 100R2AT' }));
let noirs = null, jaunes = null;
/** Boyaux noirs peu poussiéreux : la boue ne tient qu'au ras du plancher. */
const propre = (g) => g.traverse((o) => { if (o.isMesh && /^(boyau|ruban)/.test(o.material.name)) { o.userData.hautUsure = 0.7; o.userData.usureProfil = { graisse: 0.9 }; } });


const P010 = (api) => {
  const C = teintes(), rouges = { red: C.ROUGE, umBlue: C.ROUGE, redDark: C.ROUGE };
  const r = foreusePosee(api, POSE, {
    sans: ['20'],
    peintures: { 1: { black: C.NOIR }, 4: { black: C.GALET }, 16: { black: C.SERRE, steel: C.BRIDE }, 9: { ...rouges, blackCast: C.GRIS, castAlu: C.GRIS }, '*': rouges },
    usure: { 1: { graisse: 0.95, haut: 0.42 }, 4: { graisse: 0.8 }, 16: { graisse: 0.6 }, 2: { graisse: 0.25, frotte: 0.4 }, 11: { graisse: 0.3, frotte: 0.3 }, 5: { graisse: 0.35 }, 18: { graisse: 0.6 } },
    // Treuil juste derrière le tube de fourche arrière : ses boyaux passent par-dessus les deux tubes, puis par-dessus son bâti.
    boyaux: { cle: 'stm1500-2873', mat: NOIRS(), finir: (g) => { propre(g); echelleBoyaux(g); }, viaA: { via: [[-0.2, 0.3, 0.33], [0.05, 0.2, 0.3], [0.3, 0.22, 0.27], [0.46, 0.36, 0.2]], versB: [-1, 0, 0.1] }, viaB: { via: [[-0.12, 0.2, 0.31], [0.12, 0.16, 0.24], [0.33, 0.2, 0.16], [0.47, 0.4, 0.06], [0.6, 0.48, 0.02]], versB: [-0.35, 0, -1] } },
    retouche: (ref, o) => { if (ref === '4') rabattreCapot(o); if (ref === '1') o.add(boutsFourche(C.NOIR)); if (ref === '3') return piedAFentes(o, C.ROUGE); },
  });
  return { ...r, view: { dir: [-0.3, 0.42, 1] } };
};

const P002 = (api) => {
  const C = teintes(), O = outilsPose(POSE), F = api.sub('P010', { quality: 0.7 }), tete = (q) => O.m(O.tete(q));
  api.part('1', F);
  const GRIS = peinture('boyauGris2873', 'hose', 0x5e6163), JAUNE = (jaunes ??= peauBoyau('boyauJaune2873', 0xb58c2c, { force: 0.2 })), a = new THREE.Group();
  // Tige brun rouille : à travers le serre-tiges, la broche et le mandrin, puis le raccord où arrive le boyau d'eau gris.
  const RB = raccordBroche(470, C.TIGE), decale = (o, dx) => { const g = new THREE.Group(); g.add(o); g.position.x = dx * k; return g; };
  const T = new THREE.Group(); T.add(tige(api, POSE, -1060, 470 + POSE.avance, C.TIGE), decale(RB.o, POSE.avance - POSE.relevage));
  api.part('5', T);
  const W = boyaux2873(api, POSE, F, { bouche: prise(tete(RB.bout), [1, 0, 0]), GRIS, JAUNE, mat: NOIRS() });
  a.add(pine(-POSE.relevage, C.BRIDE));
  // Gaines textiles des gros boyaux du plancher (60917, 60918) ; les minces restent nus.
  gainesTextiles(W.boyaux, { ep: (r, i) => (r > 0.024 ? 0.1 : r > 0.014 ? 0.32 : 0.1 + 0.12 * (i % 3)) * r, garde: (o) => /^boyauNoir/.test(o.material.name) });
  propre(W.boyaux); echelleBoyaux(W.boyaux);
  // Console et groupe de la machine.
  poserConsoleSystem(W.console.o); repeindre(W.groupe.o, { red: C.ROUGE_GROUPE }); poserPorte(W.groupe.o, C.ROUGE_GROUPE); user(W.groupe.o, { graisse: 0.4 });
  api.part('2', W.groupe.o); api.part('3', W.console.o); api.add(W.boyaux); api.add(a);
  // Madriers bruns, mouillés et boueux.
  api.part('4', plancherStm({ x0: -2.1, x1: 5.7, z0: -5.4, z1: 1.6, graine: 3, larg: 0.25, bois: BOIS }));
  return { view: { dir: [-0.3, 0.42, 1] } };
};
/** Foreuse presque propre, groupe gris de poussière (60909, 60921, 60923). */
const FINI = { cle: '2873', poussiere: 0.24, teinte: 0x69635a, face: 1.2, vis: 0.25, pieces: { 1: { poussiere: 0.34 }, 4: { poussiere: 0.34 } } };
export default { ...base, P002: avecFini(avecPatine(P002, PATINE_PLACE, ['2', '3']), { ...FINI, cle: '2873-place', poussiere: 0.36, teinte: 0x544e46 }), P010: avecFini(avecPatine(P010, PATINE(POSE)), FINI) };
export const refonte = { date: '2026-12-22', sources: "Photos de la machine réelle, manuel FBRA-002" };
