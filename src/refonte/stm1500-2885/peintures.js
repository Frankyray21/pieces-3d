// Peintures et saleté de l'unité 2885, d'après ses photos : flanc de poutre noir de crasse à bords rouges, table usée
// jusqu'au métal, tête rouge profond, rallonge et poulie rouge terni, jambes rouges en haut et brunes en bas, traîneau et
// treuil noirs ternes.
import * as THREE from 'three';
import { peinture, repeindre } from '../_machines/peinture.js';
import { outilsPose } from '../_machines/stm.js';
import { sansBoutDeCable } from '../_machines/stm-mat.js';

const TERNE = { clearcoat: 0.05, roughness: 0.78 };
const m = {
  tete: () => peinture('rouge-2885-tete', 'red', 0xa3201a, { rust: 0.035, rs: 16, rz: 0.7, re: 0.7, rh: 0.25, rc: 0.2 }, { clearcoat: 0.3, clearcoatRoughness: 0.35, roughness: 0.55 }),
  bord: () => peinture('rouge-2885-bord', 'red', 0x7d2620, { rust: 0.16, rs: 9, rz: 0.8, re: 0.7, rh: 0.6, rc: 0.3 }, { clearcoat: 0.08, roughness: 0.7 }),
  flanc: () => peinture('crasse-2885-flanc', 'red', 0x3b1a19, { rust: 0.05, rs: 6, rz: 0.9, re: 0.5, rh: 0.6, rc: 0 }, { clearcoat: 0.12, clearcoatRoughness: 0.5, roughness: 0.62 }),
  table: () => peinture('rouge-2885-table', 'red', 0x7c211d, { rust: 0.14, rs: 11, rz: 0.75, re: 0.8, rh: 0.5, rc: 0.3 }, { clearcoat: 0.1, roughness: 0.66 }),
  plateau: () => peinture('metal-2885-plateau', 'steel', 0x8d857a, null, { metalness: 0.55, roughness: 0.55 }),
  support: () => peinture('rouge-2885-support', 'red', 0x50251d, { rust: 0.1, rs: 8, rz: 0.8, re: 0.7, rh: 0.7, rc: 0.25 }, { clearcoat: 0.04, roughness: 0.76 }),
  terni: () => peinture('rouge-2885-terni', 'red', 0x93473c, { rust: 0.05, rs: 10, rz: 0.8, re: 0.8, rh: 0.7, rc: 0.55 }, { clearcoat: 0.04, roughness: 0.78 }),
  jambe: () => peinture('rouge-2885-jambe', 'red', 0x5f1f1a, { rust: 0.05, rs: 9, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.1 }, { clearcoat: 0.15, roughness: 0.62 }),
  pied: () => peinture('brun-2885-jambe', 'black', 0x3f3028, { rust: 0.12, rs: 8, rz: 0.6, re: 0.6, rh: 0.6, rc: 0.1 }, TERNE),
  noir: () => peinture('noir-2885', 'black', 0x3d342a, { rust: 0.1, rs: 9, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.15 }, TERNE),
  tige: () => peinture('chrome-2885-tige', 'chrome', 0x8d97a3, null, { roughness: 0.12 }),
  boulon: () => peinture('visserie-2885', 'zinc', 0x8b8175, null, { roughness: 0.55, metalness: 0.75 }),
  boue: () => peinture('boue-2885', 'castIron', 0x5b3b22, null, { metalness: 0, roughness: 0.95 }),
  // Émerillon d'eau : bleu et étiqueté au manuel, bloc d'acier nu jauni de graisse sur la photo de la tête.
  emerillon: () => peinture('acier-2885-emerillon', 'castIron', 0x857a58, null, { metalness: 0.45, roughness: 0.6 }),
  cable: () => peinture('cable-2885', 'plastic', 0x363c47, null, { roughness: 0.7 }),
  fonte: () => peinture('fonte-2885', 'blackCast', 0x40362b, null, TERNE),
};
/** Gaines des boyaux de la tête : ruban de plastique blanc jaunâtre, luisant sous la poussière ; noir pour le boyau d'eau. */
export const gaineGrise = () => peinture('spirale-2885', 'plastic', 0xbfb9a3, null, { roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.4 });
export const gaineNoire = () => peinture('spirale-2885-noire', 'plastic', 0x4a494b, null, { roughness: 0.42 });
const rouge = (n) => ({ red: n, umBlue: n, redDark: n });
export const PEINTURES = () => ({
  '*': { blackCast: m.fonte(), zinc: m.boulon() },
  1: { ...rouge(m.support()), black: m.noir() }, 4: { ...rouge(m.noir()), black: m.noir() },
  2: rouge(m.bord()), 3: rouge(m.support()), 5: rouge(m.support()), 9: { red: m.tete() }, 10: rouge(m.terni()), 11: rouge(m.table()),
  12: { ...rouge(m.support()), black: m.noir() }, 15: rouge(m.support()), 16: { black: m.noir(), red: m.support() }, 18: { ...rouge(m.support()), black: m.noir() }, 19: { ...rouge(m.bord()), bleuRoi: m.cable() }, 20: { bleuRoi: m.emerillon(), white: m.emerillon() },
});
export const USURE = { 1: { graisse: 0.35, haut: 0.42 }, 2: { graisse: 0.55 }, 4: { graisse: 0.35 }, 9: { graisse: 0.3 }, 11: { graisse: 0.6 }, 14: { graisse: 0.2, haut: 0.7 } };

/** Triangles d'un maillage choisis par test(normale, centre) passés à une autre matière (géométrie clonée, deux groupes). */
export function peindreFaces(o, nom, matiere, test) {
  const l = [];
  o.updateMatrixWorld(true);
  o.traverse((q) => { if (q.isMesh && q.visible && q.material.name === nom) l.push(q); });
  const inv = o.matrixWorld.clone().invert(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), g = new THREE.Vector3();
  for (const q of l) {
    const M = inv.clone().multiply(q.matrixWorld), geo = q.geometry, P = geo.attributes.position, I = geo.index, N = I ? I.count : P.count, oui = [], non = [];
    for (let i = 0; i < N; i += 3) {
      const t = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j));
      a.fromBufferAttribute(P, t[0]).applyMatrix4(M); b.fromBufferAttribute(P, t[1]).applyMatrix4(M); c.fromBufferAttribute(P, t[2]).applyMatrix4(M);
      g.copy(a).add(b).add(c).divideScalar(3); n.copy(b).sub(a).cross(c.sub(a)).normalize();
      (test(n, g) ? oui : non).push(...t);
    }
    if (!oui.length) continue;
    const part = (idx) => { const h = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(geo.attributes)) h.setAttribute(k, v); h.setIndex(idx); h.userData = { ...geo.userData }; return h; };
    const r = new THREE.Mesh(part(oui), matiere);
    r.position.copy(q.position); r.quaternion.copy(q.quaternion); r.scale.copy(q.scale); r.userData = { ...q.userData };
    if (non.length) q.geometry = part(non); else q.visible = false;
    q.parent.add(r);
  }
  return o;
}

/** Dernier mot sur une pièce : crasse du flanc, plateau de table à nu, jambes en deux tons. */
export function retouche(ref, o) {
  if (ref === '2') peindreFaces(o, 'rouge-2885-bord', m.flanc(), (n, p) => Math.abs(n.z) > 0.85 && p.y > 0.735 && p.y < 0.945 && n.z * p.z > 0);
  // Dedans de la poutre et dessus du longeron −Z : terre et rouille (croûte et rails polis : poutre.js).
  if (ref === '2') { peindreFaces(o, 'rouge-2885-bord', m.boue(), (n, p) => (Math.abs(n.z) > 0.85 && n.z * p.z < 0 && Math.abs(p.z) > 0.2) || (n.y > 0.9 && p.z < -0.15)); }
  if (ref === '4') {
    // Le brin libre du tambour est retiré ; une géométrie vidée de tous ses triangles fausserait le cadrage.
    sansBoutDeCable(o);
    const vides = []; o.traverse((q) => { if (q.isMesh && !q.geometry.attributes.position.count) vides.push(q); }); for (const q of vides) q.removeFromParent();
    return o;
  }
  if (ref === '17') repeindre(o, { steel: m.tige(), chrome: m.tige() });
  if (ref === '11') peindreFaces(o, 'rouge-2885-table', m.plateau(), (n, p) => n.y > 0.9 && p.y > 0.985 && p.y < 1.002);
  if (ref === '14') {
    o.traverse((q) => { if (q.isMesh && /^(black|steel)$/.test(q.material.name)) q.material = m.jambe(); });
    // Tube du bas (sous le milieu de la jambe) : brun de rouille, la peinture n'y est plus.
    peindreFaces(o, 'rouge-2885-jambe', m.pied(), (n, p) => p.y < 0.95);
  }
  return o;
}

/** Patine : peinture écaillée en plaques inégales sur rouille ocre, terre et poussière brun-jaune sur l'assise, les vérins et les dessus. */
export const PATINE = (pose) => {
  const O = outilsPose(pose), P = (q, r) => [...O.m(O.tete(q)), r], M = (q, r) => [...O.m(O.mat(q)), r];
  return {
    cle: '2885', axe: O.dir([1, 0, 0]),
    foyers: [P([-40, 1235, 0], 0.25), P([420, 1235, 0], 0.18), P([200, 1290, -330], 0.3), M([-600, 1235, 0], 0.32), O.m([0, 560, 0]).concat(0.4), P([150, 1010, 330], 0.25)],
    defaut: { creux: 0.8, dessus: 0.7, poussiere: 0x55452f, fine: 0.45, encrasse: 0.75, graisse: 0.8, aretes: 0.75, eraflures: 0.6, ecailles: 0.36, sousPeinture: 0x5a3822, coulures: 0.85, lustre: 0.9, terni: 0.75, mains: 0.8 },
    pieces: {
      9: { encrasse: 0.3, creux: 0.9, dessus: 0.45, fine: 0.25, ecailles: 0.18, sousPeinture: 0x4a3226, eraflures: 0.45 }, 10: { encrasse: 0.4, creux: 0.6, dessus: 0.5, graisse: 0.2, ecailles: 0.5, sousPeinture: 0x7a5236, mains: 0.5 }, 11: { eraflures: 1, aretes: 1 },
      2: { creux: 0.6, ecailles: 0.3 },
      // Assise : acier brun-noir gras, arêtes polies, boue sombre à plat (vue arrière, vue de côté).
      1: { boue: 0.95, hautBoue: 0.32, teinteBoue: 0x453622, dessus: 0.65, ecailles: 0.36, aretes: 1, mains: 0 }, 4: { boue: 0.75, hautBoue: 0.42, teinteBoue: 0x453622, dessus: 0.75, ecailles: 0.32, aretes: 1, mains: 0 }, 5: { boue: 0.6, hautBoue: 0.6, teinteBoue: 0x453622, dessus: 0.75 },
      18: { boue: 0.6, hautBoue: 0.6, teinteBoue: 0x453622, dessus: 0.75 }, 12: { dessus: 0.8 }, 14: { boue: 0.5, hautBoue: 0.5, teinteBoue: 0x453622, ecailles: 0.42, encrasse: 0.9, eraflures: 0.9, fine: 0.6 },
    },
    sauf: /^(chrome|boue|acier-2885)/,
  };
};
export const PATINE_PLACE = {
  cle: '2885-place', defaut: { creux: 0.95, dessus: 0.8, poussiere: 0x625239, fine: 0.9, encrasse: 0.6, boue: 0.85, hautBoue: 0.24, teinteBoue: 0x483823, aretes: 0.75, eraflures: 0.55, ecailles: 0.38, sousPeinture: 0x4e3524, coulures: 0.85, lustre: 0.85, terni: 0.55, mains: 0.75 },
  pieces: { 3: { ecailles: 0, dessus: 0.65, fine: 0.4 } }, sauf: /^chrome/,
};
