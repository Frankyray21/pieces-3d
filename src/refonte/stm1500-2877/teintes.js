// Peintures et saleté de l'unité 2877, relevées sur ses photos : boîte de la tête rouge vif, table et support bruns de graisse et de
// rouille, noirs rouillés, jambes brun rouille. La rouille piquée reste aux arêtes (rust faible) ; les grandes salissures sont des
// voiles continus, posés là où ça frotte ou s'accumule (salir()).
import { peinture, voile } from '../_machines/peinture.js';
import { acierStrie } from '../_machines/patine.js';
import { outilsPose } from '../_machines/stm.js';

const AXE = [Math.cos(Math.PI / 5), Math.sin(Math.PI / 5), 0];   // mât basculé de 36°
const R = (nom, couleur, rust, rs) => peinture(`rouge-2877-${nom}`, 'rougeMine', couleur, { rust, rs, rz: 0.7, re: 0.6, rh: 0.9, rc: 0.4 });
export const matieres = () => {
  const mat = R('mat', 0xb03a3c, 0.05, 12), table = R('table', 0x9e3a36, 0.07, 12), tete = R('tete', 0xba3c3e, 0.03, 13), poulie = R('poulie', 0xc4444a, 0.02, 14), support = R('support', 0x8e4038, 0.09, 11);
  const noir = peinture('noir-2877', 'blackCast', 0x2c251e, { rust: 0.14, rs: 11, rz: 0.6, re: 0.7, rh: 0.9, rc: 0.4 }, { clearcoat: 0, roughness: 0.78 });
  const capot = peinture('noir-2877-treuil', 'blackCast', 0x33291f, { rust: 0.14, rs: 10, rz: 0.6, re: 0.7, rh: 0.9, rc: 0.5 }, { clearcoat: 0, roughness: 0.7 });
  const jambe = peinture('rouille-2877-jambes', 'blackCast', 0x57443b, { rust: 0.2, rs: 10, rz: 0.5, re: 0.5, rh: 0.8, rc: 0.45 }, { clearcoat: 0, roughness: 0.8 });
  const rail = acierStrie('glissiere-2877-claire', 'steel', 0xc6cacc, { axe: AXE, gras: 0.16, metal: 0.6, rugosite: 0.36 }), gras = acierStrie('glissiere-2877-grasse', 'darkSteel', 0x7e7c76, { axe: AXE, gras: 0.5, metal: 0.45 });
  const tole = peinture('tole-2877', 'steel', 0x8a5a34, null, { metalness: 0.15, roughness: 0.85 });
  const tige = peinture('tige-2877', 'steel', 0x67573f, null, { metalness: 0.45, roughness: 0.62 }), tube = peinture('tube-2877', 'steel', 0xb4b3ab, null, { roughness: 0.42 });
  const vis = peinture('vis-2877', 'darkSteel', 0x554a40, null, { metalness: 0.3, roughness: 0.75 }), cable = peinture('cable-2877', 'darkSteel', 0x2e2a25, null, { metalness: 0.35, roughness: 0.65 });
  const raccord = peinture('raccord-2877-terni', 'darkSteel', 0x6b6358, null, { metalness: 0.55, roughness: 0.6 }), laiton = peinture('laiton-2877-terni', 'brass', 0x7d6538, null, { metalness: 0.6, roughness: 0.6 });
  const platGras = peinture('plat-2877-gras', 'darkSteel', 0x4d463f, null, { metalness: 0.3, roughness: 0.6 }), platRouille = peinture('plat-2877-rouille', 'steel', 0x8a6531, null, { metalness: 0.12, roughness: 0.82 });
  const v = { blackOxide: vis, zinc: vis }, rouge = (m) => ({ red: m, redDark: m, umBlue: m, ...v });
  const n = { black: noir, blackCast: noir, charcoal: noir, ...v };
  return {
    rail, gras, tole, tige, tube, jambe, noir, raccord, laiton, platGras, platRouille,
    peintures: {
      1: { ...n, red: noir }, 4: { black: capot, blackCast: noir, steel: cable, ...v }, 14: { black: jambe, red: jambe, steel: jambe, ...v },
      2: rouge(mat), 10: rouge(poulie), 11: rouge(table), 3: rouge(support), 5: rouge(support), 9: rouge(tete), 12: { ...rouge(support), black: noir }, 15: rouge(support), 16: rouge(support), 17: { ...rouge(support), steel: gras, chrome: gras }, 18: { ...rouge(support), black: noir }, 19: rouge(mat),
    },
    usure: { 2: { graisse: 0.6 }, 11: { graisse: 0.75 }, 9: { graisse: 0.42 }, 17: { graisse: 0.7 }, 16: { graisse: 0.8 }, 15: { graisse: 0.8 }, 3: { graisse: 0.6 }, 1: { graisse: 0.85, haut: 0.4 }, 4: { graisse: 0.7, haut: 0.5 }, 14: { graisse: 0.4, haut: 0.6 } },
  };
};

const BOUE = [0x21160f, 0x553720], GRAISSE = [0x120e0b, 0x2e241b], OCRE = [0x2a1e13, 0x5f472b];
const dessus = (n) => n.y > 0.7, peint = (m) => /^(rouge|noir)-2877/.test(m);
/** Voiles d'une pièce, dans son repère au repos (m) ; places et teintes d'après les photos 2 à 5. */
export function salir(repere, o) {
  const boue = (q) => voile(o, { nom: 'voile-boue-2877', couleurs: BOUE, rugosite: 0.8, matieres: peint, mini: 0.007, ...q }), graisse = (q) => voile(o, { nom: 'voile-graisse-2877', couleurs: GRAISSE, rugosite: 0.5, matieres: peint, mini: 0.007, ...q }), ocre = (q) => voile(o, { nom: 'voile-ocre-2877', couleurs: OCRE, rugosite: 0.75, matieres: peint, mini: 0.007, ...q });
  if (repere === '11') {
    // Table : dessus presque tout brun, traînées dans le sens du mât ; flancs salis au bas.
    boue({ face: dessus, zone: (p) => 0.9 - 0.45 * Math.max(0, Math.abs(p.z) - 0.27) / 0.06, grain: [0.17, 0.05, 0.06], force: 0.93, maille: 0.04 });
    graisse({ face: (n) => Math.abs(n.z) > 0.8, zone: (p) => 0.25 + 0.5 * Math.min(1, Math.max(0, (0.94 - p.y) / 0.06)), grain: [0.2, 0.03, 0.05], force: 0.75, maille: 0.05 });
  } else if (repere === '2') {
    // Poutre : dedans des âmes noir de graisse, bas des flancs et semelles bruns ; le haut du flanc +Z reste rouge (photo 5).
    graisse({ face: (n) => Math.abs(n.z) > 0.8, boite: [-0.7, 2.21, 0.72, 0.954, -0.22, 0.22], zone: () => 1, grain: [0.3, 0.05, 0.05], force: 0.93, maille: 0.06 });
    boue({ face: dessus, zone: (p) => (p.y > 0.95 ? 0.6 : 0.8), grain: [0.25, 0.05, 0.04], force: 0.9, maille: 0.06 });
    boue({ face: (n) => Math.abs(n.z) > 0.8, boite: [-0.84, 2.22, 0.71, 0.97, -0.28, 0.28], zone: (p) => (Math.abs(p.z) < 0.228 ? 0 : 0.18 + 0.55 * Math.max(0, (0.85 - p.y) / 0.13)), grain: [0.3, 0.04, 0.05], force: 0.7, maille: 0.06 });
  } else if (repere === '9') {
    // Tête : rouge vif, graisse autour du bas et un voile léger dessus.
    graisse({ face: (n) => n.y < 0.75, zone: (p) => 0.12 + 0.6 * Math.max(0, Math.min(1, (1.12 - p.y) / 0.12)), grain: [0.06, 0.09, 0.06], force: 0.75, maille: 0.06 });
    boue({ face: dessus, zone: () => 0.33, grain: 0.08, force: 0.65, maille: 0.06 });
  } else if (['3', '5', '15', '16', '18', '12'].includes(repere)) {
    boue({ face: dessus, zone: () => 0.72, grain: [0.12, 0.05, 0.06], force: 0.9, maille: 0.09 });
    boue({ face: (n) => n.y <= 0.7 && n.y > -0.5, zone: () => 0.36, grain: [0.12, 0.06, 0.1], force: 0.7, maille: 0.09 });
  } else if (repere === '1') ocre({ face: dessus, zone: () => 0.6, grain: [0.2, 0.05, 0.08], force: 0.75, maille: 0.09 });
  else if (repere === '4') {
    ocre({ face: (n) => n.y > 0.35, zone: () => 0.62, grain: [0.13, 0.08, 0.16], force: 0.85, maille: 0.09 });
    ocre({ face: (n) => n.y <= 0.35 && n.y > -0.3, zone: () => 0.25, grain: [0.05, 0.14, 0.05], force: 0.6, maille: 0.09 });
  }
  return o;
}

// ------------------------------------------------------------------ patine (photos 1 à 5)
/** Rouge foncé inégal, graisse brune sur le chariot, le support et le mandrin, bas du châssis terreux, visserie brune. */
export const PATINE = (pose) => {
  const O = outilsPose(pose), P = (q, r) => [...O.m(O.tete(q)), r], M = (q, r) => [...O.m(O.mat(q)), r];
  return {
    cle: '2877', axe: O.dir([1, 0, 0]),
    foyers: [P([-40, 1235, 0], 0.26), P([420, 1235, 0], 0.22), P([150, 1010, 330], 0.34), M([-600, 1235, 0], 0.34), O.m([0, 560, 0]).concat(0.55), P([200, 1290, -330], 0.3)],
    defaut: { creux: 0.9, dessus: 0.65, poussiere: 0x4e3d2c, fine: 0.6, encrasse: 0.7, graisse: 0.95, aretes: 0.75, eraflures: 0.5, ecailles: 0.32, sousPeinture: 0x4a3022, coulures: 0.85, lustre: 0.9, terni: 0.8, mains: 0.8 },
    pieces: {
      9: { encrasse: 0.35, dessus: 0.45, ecailles: 0.2, eraflures: 0.4, fine: 0.4 }, 11: { dessus: 0.7, eraflures: 0.9, aretes: 1, ecailles: 0.45 },
      1: { boue: 0.95, hautBoue: 0.34, teinteBoue: 0x4b3827, dessus: 0.6, ecailles: 0.4, sousPeinture: 0x553620, aretes: 0.9, mains: 0 }, 4: { boue: 0.75, hautBoue: 0.4, teinteBoue: 0x4b3827, dessus: 0.65, ecailles: 0.42, sousPeinture: 0x5a3a22, mains: 0 },
      14: { boue: 0.6, hautBoue: 0.5, teinteBoue: 0x4b3827, ecailles: 0.35, sousPeinture: 0x553620 }, 10: { encrasse: 0.3, creux: 0.6, dessus: 0.35, graisse: 0.2, ecailles: 0.26, mains: 0.5 },
    },
    sauf: /^(chrome|glissiere|tige|tube)/,
  };
};
export const PATINE_PLACE = {
  cle: '2877-place', defaut: { creux: 0.95, dessus: 0.8, poussiere: 0x5f5140, fine: 0.9, encrasse: 0.6, boue: 0.85, hautBoue: 0.24, teinteBoue: 0x4b3a29, aretes: 0.75, eraflures: 0.6, ecailles: 0.36, sousPeinture: 0x432f25, coulures: 0.85, lustre: 0.85, terni: 0.55, mains: 0.75 },
  pieces: { 3: { ecailles: 0, dessus: 0.6, fine: 0.4, coulures: 0.7 } }, sauf: /^chrome/,
};
/** Madriers brun-jaune, passages mouillés presque noirs, miettes de boue ocre (photos 1 à 5). */
export const BOIS = { nom: 'planches-2877', teinte: 0x866a43, roux: 0x65492d, use: 0x9c8358, crasse: 0x463a2a, ocre: 0x8a734c, contraste: 0.28, usure: 0.4, boue: 0.66, eau: 0.85, pieds: [[0.4, 0, 1.6, 0.34], [3.9, -4.75, 0.8, 0.6]] };
