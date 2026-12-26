// DR1500-U, unité MRI 2912 : machine réelle refaite à neuf par Opus 5.6 d'après ses trois photos (RELEVE.md). La foreuse est
// remontée ici dans sa pose à partir des sous-ensembles refaits de la DR1500-U ; les feuilles du manuel restent les siennes.
import * as THREE from 'three';
import base from '../dr1500-u/index.js';
import { blocIO, ancrage } from '../dr1500-u/structure.js';
import { montage } from '../dr1500-u/boyles.js';
import { SELLE, SERRE_X, AXE, TREUIL, TABLE } from '../dr1500-u/cotes.js';
import { peinture, repeindre, pieces, user } from '../_machines/peinture.js';
import { POSE, poser, dir } from './pose.js';
import { assise, frame, verin, axeVerin, patte, gousset, patteGalet, matUnite } from './structure.js';
import { treuil as treuilUnite } from './treuil.js';
import { matSouple } from './toile.js';
import { fusion } from '../dr1500-u/_outils.js';
import { place } from './place.js';
import { patiner } from './patine.js';

// ------------------------------------------------------------------ peintures lues sur les photos
// Rouge franc de la glissière ; tôles du kit et de l'ancrage passées, plus ternes ; l'usure de la vue les écaille aux arêtes.
const ROUGE = () => peinture('rouge-2912', 'red', 0xc41a1f, null);
const ROSE = () => peinture('rouge-2912-poudre', 'red', 0xad3a40, null);
const CARTER = () => peinture('rouge-2912-carter', 'red', 0xa92a30, { rust: 0.006, rs: 8, rz: 0.6, re: 0.5, rh: 0.8, rc: 0.5 });
const BRUN = () => peinture('brun-2912-fond', 'black', 0x4a3a2c, { rust: 0.3, rs: 5, rz: 0.6, re: 0.5, rh: 1, rc: 0 }, { roughness: 0.9, clearcoat: 0, metalness: 0 });
const GRAS = () => matSouple('plastique-graisse-2912', 'hose', 0x24211d, 0.6);
const LAITON = () => peinture('bronze-2912', 'steel', 0x8c7647, null, { roughness: 0.5 });
const VIS = () => peinture('zinc-2912-vis', 'zinc', 0x6e675c, null, { roughness: 0.68 });
const GRIS = () => peinture('gris-2912-assise', 'black', 0x555a5f, null, { roughness: 0.62, clearcoat: 0.1, metalness: 0 });
const NOIR = () => peinture('noir-2912-frame', 'black', 0x353535, null, { roughness: 0.85, clearcoat: 0, metalness: 0 });
const TREUILN = () => peinture('noir-2912-treuil', 'black', 0x303030, null, { roughness: 0.8, clearcoat: 0, metalness: 0 });
const ENCRASSE = () => peinture('noir-2912-encrasse', 'black', 0x262625, null, { roughness: 0.7, clearcoat: 0.1, metalness: 0 });
const RAIL = () => peinture('acier-2912-glissiere', 'steel', 0x87827a, null, { roughness: 0.56, metalness: 0.78 });   // bandes d'usure : acier gras et poussiéreux, plus de blanc poli
const USE = () => peinture('gris-2912-moteur', 'black', 0x4e4b46, null, { roughness: 0.8, clearcoat: 0, metalness: 0 });
/** Boulonnerie jaune et bronzes de la machine neuve : ternis par la graisse et la boue. */
const ternir = (o) => repeindre(o, { 'dr-zinc-jaune': VIS(), 'dr-bronze': LAITON() });
/** Repeint tout sauf la boulonnerie zinguée. */
const toutEn = (o, m, garde = /zinc|bronze|chrome|rubber|ressort/) => { o.traverse((q) => { if (!q.isMesh) return; const f = (x) => (garde.test(x.name) ? x : m); q.material = Array.isArray(q.material) ? q.material.map(f) : f(q.material); }); return o; };
const decaler = (o, dx, dy = 0, dz = 0) => { for (const q of [o.position, o.userData.basePos]) if (q) { q.x += dx; q.y += dy; q.z += dz; } return o; };

/** Assise de l'unité : tôlerie de structure.js, goulotte et petites pièces de la p. 3 ramenées à l'entraxe de la photo. */
function P003(api, o = {}) {
  if (!o.unite) return base.P003(api, o);
  const r = api.sub('P003'), court = 1.64 - POSE.entraxe;
  for (const p of r.children) {
    const ref = p.userData.partRef, x = p.position.x;
    if (ref === '1') { const g = p.children.at(-1); p.clear(); p.add(assise(), g); g.position.x += 0.02; }
    else if (['2', '9'].includes(ref)) decaler(p, x < -1.5 ? court : x < -1 ? 0.25 : 0);
    else if (['3', '4'].includes(ref)) decaler(p, x < -1 ? court : 0);
    else if (['5', '7'].includes(ref)) decaler(p, 0.4, -0.063, Math.sign(p.position.z) * 0.04 + (ref === '5' ? Math.sign(Math.abs(p.position.z) - 0.54) * Math.sign(p.position.z) * -0.008 : 0));
    else if (['6', '8'].includes(ref)) decaler(p, POSE.glisse);
  }
  for (const p of [...r.children]) { r.remove(p); const e = p.userData; api.part(e.partRef, p, e.explode?.toArray() || null, { noLabel: e.noLabel, ...(e.labelAt ? { labelAt: e.labelAt.toArray() } : {}) }); }
  return { view: { dir: [0.75, 0.75, -1] } };
}

/** Vérin d'avance (P004, repère 8) allongé du recul de la table : la tige s'étire, le corps suit la table. */
const etirer = (piece, x0, dx) => deplacer(piece, (x) => x < x0, dx);
/** Déplace selon x les sommets choisis d'une pièce fusionnée. */
function deplacer(piece, choix, dx) {
  piece.traverse((m) => {
    if (!m.isMesh) return;
    m.updateMatrix();
    const g = m.geometry.clone(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (choix(p.getX(i), p.getY(i), p.getZ(i))) p.setX(i, p.getX(i) + dx);
    g.computeBoundingBox(); g.computeBoundingSphere(); m.geometry = g;
  });
  return piece;
}

/** Familles de peinture qui reçoivent la patine. */
const ROUGES = { rougePasse: /^rouge-2912-poudre/, rouge: /^rouge-2912/ }, FER = { acier: /^noir-2912-(frame|treuil)$/, rouge: /^rouge-2912/ };
/** Foreuse de l'unité (p. 2), mât basculé. */
export function P002(brut) {
  const api = { ...brut, part: (ref, o, ...x) => brut.part(ref, ternir(o), ...x) };
  const R = ROUGE(), mat = (o) => repeindre(o, { red: R });
  api.part(13, patiner(repeindre(frame(), { red: NOIR() }), FER), [0, 0, 0]);
  for (const s of [-1, 1]) {
    api.part(12, patiner(verin(s), { gris: /^grey$/ }), [0, 0, s * 0.35], { noLabel: s > 0 });
    api.part(15, axeVerin(s), [0, 0, s * 0.55], { noLabel: s > 0 });
    api.part(8, patiner(mat(patte(s)), { ecaille: /^rouge-/ }), [-0.2, 0, s * 0.4], { noLabel: s > 0 });
  }
  api.part(7, patiner(poser('assise', repeindre(user(api.sub('P003', { unite: true }), { graisse: 0.4 }), { red: GRIS() })), { gris: /^gris-2912/ }), dir([0, 0.2, 0]));
  const tr = treuilUnite(api);
  for (const p of tr.children[0].children) { repeindre(p, { red: p.userData.partRef === '20' ? CARTER() : TREUILN(), zinc: VIS() }); }
  tr.position.set(TREUIL.x, TREUIL.y + POSE.treuil, 0);
  api.part(14, patiner(tr, FER, { mini: 0.05 }), [-0.5, 0, 0]);
  // Mât, plaque d'ancrage, serre-tiges et kit de poulie : glissés avec le mât.
  const m4 = repeindre(api.sub('P004'), { red: R, steel: RAIL() });
  for (const p of pieces(m4, 8)) etirer(p, -0.17, -POSE.recul);
  m4.add(fusion(...matUnite({ brun: BRUN(), gras: GRAS() })));
  user(m4, { graisse: 0.15, frotte: 1 });
  m4.traverse((o) => { if (o.isMesh && o.material.name === 'acier-2912-glissiere') o.userData.usureProfil = { graisse: 0.45, neuve: true }; });   // rives de la bande : un fil blanc y clignotait
  api.part(5, patiner(poser('mat', m4), ROUGES), dir([0, 0.5, 0]));
  api.part(9, patiner(poser('mat', user(repeindre(ancrage(), { red: ROSE() }), { graisse: 0.1, frotte: 0.6 })), ROUGES), dir([0.5, 0.5, 0]));
  const sel = api.sub('P025'); sel.position.set(SELLE.x, SELLE.y, 0);
  api.part(16, poser('mat', mat(sel)), dir([0.2, 0.8, 0]));
  montage.machine = true;
  const st = api.sub('P021'); montage.machine = false;
  st.position.set(SERRE_X, AXE, 0); st.rotation.z = Math.PI / 2;
  api.part(10, poser('mat', toutEn(st, ENCRASSE())), dir([0.2, 1.0, 0]));
  const k = api.sub('P006'); k.scale.z = -1; k.position.x = -POSE.kit;
  // Plaque penchée de 7° de plus vers l'arrière autour de son axe de bascule.
  const kk = new THREE.Group(); { const c = [-3.72 - POSE.kit, 0.9], a = POSE.penche; k.position.set(k.position.x - c[0], -c[1], 0); kk.add(k); kk.position.set(c[0], c[1], 0); kk.rotation.z = a; }
  api.part(6, patiner(poser('mat', user(repeindre(kk, { red: ROSE() }), { frotte: 0.7 }), user(repeindre(gousset(), { red: R }), { frotte: 0.7 })), ROUGES), dir([-0.5, 0.5, 0]));
  api.add(patiner(poser('mat', repeindre(patteGalet(), { red: ROSE() })), ROUGES)).name = 'Patte à galet du câble (hors manuel, photos)';
  // Table et tête reculées ; mandrin noir devant le carter, moteur et transmission encrassés derrière.
  // La tête est à l'arrière de la table : oreilles, blocs d'appui et boulons à œil la suivent.
  const tb = mat(api.sub('P005')), y1 = TABLE.y1;
  for (const p of tb.children) {
    if (p.userData.partRef === '7') decaler(p, -POSE.tete);
    if (p.userData.partRef === '1') deplacer(p, (x, y, z) => y > y1 + 0.0005 && x < -0.56 && x > -0.9 && Math.abs(z) < 0.33, -POSE.tete);
  }
  api.part(3, patiner(poser('table', user(tb, { graisse: 0.2, frotte: 1 })), ROUGES), dir([0, 0.75, 0]));
  const h = api.sub('P012');
  for (const p of h.children) {
    if (p.userData.partRef === 'p18') { p.position.x = -0.556; p.rotation.set(0, 0, -Math.PI / 2); toutEn(p, ENCRASSE()); if (p.userData.basePos) p.userData.basePos.copy(p.position); if (p.userData.explode) p.userData.explode.x *= -1; }
    else if (['p11', 'p11b'].includes(p.userData.partRef) || p.userData.assemblyId === 'P011') repeindre(p, { black: USE(), charcoal: USE(), gunmetal: USE(), red: R });
    else repeindre(p, { red: R });
  }
  h.position.set(-POSE.tete, AXE, 0);
  // Mandrin et moteur : gras et encrassés, sans éclats (l'usure du site dessinait un pointillé clair sur leurs brides rondes).
  user(h, { graisse: 0.3, frotte: 0.6 });
  for (const p of h.children) if (['p18', 'p11', 'p11b'].includes(p.userData.partRef) || p.userData.assemblyId === 'P011') user(p, { graisse: 0.6, neuve: true });
  api.part(2, patiner(poser('table', h), ROUGES), dir([0, 1.1, 0]));
  const io = mat(blocIO()); io.position.x -= POSE.tete;
  api.part(1, patiner(poser('table', io), ROUGES), dir([0, 1.45, 0]));
  return { view: { dir: [-0.35, 0.3, -1] } };
}

function P001(api) { return place(api, { CARTER, GRIS }); }

export default { ...base, P001, P002, P003 };
export const refonte = {
  date: '2026-12-22',
  sources: 'Trois photos de l\'unité (pose, couleurs, câble, boyaux, disposition) ; manuel de pièces DR1500-U de DR Fabrication pour les sous-ensembles. Tracé des boyaux au sol en partie supposé.',
};
