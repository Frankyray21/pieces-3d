// Façade de la console telle que la couverture du manuel la montre : tôles inox brossé, fond noir percé derrière la rangée de manomètres,
// logo Usinage Marcotte, corps des distributeurs sombres, blocs bleu nuit. Posée sur la console de la machine de type (P002) seulement :
// les unités réelles et les pages P078 / P079 gardent les matières communes, que rien ici ne modifie (clones).
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { mat, withFinish } from '../../../viewer/materials.js';
import { repeindre } from '../../_machines/peinture.js';
import { ALU, TOLE, BLOC_BLEU, VALVE, arrondi, sigle, txt } from './outils.js';

const variante = (m, nom, couleur, autres, fin = null) => {
  const c = m.clone(); c.name = nom; c.color.setHex(couleur); Object.assign(c, autres);
  const f = fin || m.userData.fin; if (f) withFinish(c, ...[f].flat());
  return c;
};
let table = null;
const matieres = () => (table ??= {
  // Inox brossé : gris moyen, reflet étalé. La tôle claire et lisse d'avant renvoyait le ciel d'un bloc sur le pan à 45°.
  [TOLE.name]: variante(TOLE, 'stmFacadeInox', 0x9b9b99, { metalness: 0.5, roughness: 0.64 }, ['machined', { stretch: 15, fine: 0.03, tint: 0.09, env: 1.35 }]),
  [ALU.name]: variante(ALU, 'stmFacadeBati', 0xa6a9ae, { metalness: 0.55, roughness: 0.56 }, ['galva', { fleur: 0, tint: 0.06 }]),
  [BLOC_BLEU.name]: variante(BLOC_BLEU, 'stmFacadeBleu', 0x142c58, { metalness: 0.3, roughness: 0.5, clearcoat: 0.15 }, ['paint', { craie: 0.05, large: 0.05 }]),
  [VALVE.name]: variante(VALVE, 'stmFacadeValve', 0x2b2f36, { roughness: 0.6, clearcoat: 0.12 }, ['cast', { fine: 0.07 }]),
});

const PLAQUES = new Map();
/** Plaque gravée d'inox brossé : reprend le dessin de la plaque d'origine et le raye dans la longueur, d'un ton plus sourd que la tôle blanche. */
function plaqueBrossee(m) {
  if (PLAQUES.has(m)) return PLAQUES.get(m);
  const src = m.map.image, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const W = c.width, H = c.height;
  if (m.name === 'imprime-CA1') marque(x, W / 377, H / 236);
  let h = 7; const alea = () => (h = (h * 16807) % 2147483647) / 2147483647;
  // CA3 et CA4 sont sur le pan à 45°, face à la lumière : plus sourdes, pour que leur gravure reste lisible.
  x.globalCompositeOperation = 'multiply'; x.fillStyle = /CA[34]$/.test(m.name) ? '#a9a8a5' : '#dddcd8'; x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y++) { const v = 214 + Math.round(41 * alea()); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, y, W, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const n = m.clone(); n.map = t; n.metalness = 0.25; n.roughness = 0.6; PLAQUES.set(m, n);
  return n;
}
/** Logo de la couverture dans la bande du bas de la plaque UM-064-CA1 (377 × 236 mm), au-dessus de sa légende. */
function marque(x, a, b) {
  x.save(); x.scale(a, b); x.textAlign = 'center'; x.textBaseline = 'middle';
  const f = x.getImageData(Math.round(20 * a), Math.round(150 * b), 1, 1).data; x.fillStyle = `rgb(${f[0]},${f[1]},${f[2]})`;
  x.fillRect(24, 172, 262, 57); x.fillRect(210, 128, 72, 46);   // légendes et petit sigle d'origine
  const e = '#2a2c2f'; sigle(x, 45, 196, 38, e);
  txt(x, 'USINAGE', 90, 181, 12, { al: 'left', coul: e }); txt(x, 'MARCOTTE', 89, 204, 33, { al: 'left', coul: e, larg: 178 });
  txt(x, 'WATER PUMP / MUD MIXER CONTROL', 175, 227, 6.5, { coul: e });
  x.restore();
}

/** Plaque noire percée, au fond de la rangée de manomètres : trous de la page 4.1, noir de la couverture ; profondeur supposée. */
const fond = () => {
  const o = S.at(S.extrude(arrondi(-0.345, 0.965, 0.345, 1.205, 0.004), 0.003, mat('black'), { holes: [[-0.255, 1.179, 0.011], [-0.173, 1.179, 0.011]] }), [0, 0, -0.135]);
  o.userData.noEdges = true; return o;
};

/** Habille une console P078 posée. */
export function facade(console_) {
  repeindre(console_, matieres());
  if (typeof document !== 'undefined') console_.traverse((o) => { if (o.isMesh && o.material.map && /^imprime-CA\d/.test(o.material.name)) o.material = plaqueBrossee(o.material); });
  console_.add(fond());
  return console_;
}
