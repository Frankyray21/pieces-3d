// P01 : l'unité 2819 assemblée. Le châssis, la plaque, le réservoir et les chenilles viennent de la 6200 de type ; le mât Orion et
// tout ce que montrent les photos viennent de cette unité. Repère de travail : celui d'accroches.js, relevé pour poser le sol à y = 0.
import { THREE, G, T, fondre, bloc, vis } from '../cubex-mri-5200/outils.js';
import { chassis, cadreAvant, glissiere, stabilisateurs } from '../cubex-mri-6200/structure.js';
import { consoleArriere, gyrophare } from '../cubex-mri-6200/arriere.js';
import { berceau, bancs, phare } from '../cubex-mri-6200/organes.js';
import { chromer } from '../cubex-mri-6200/chrome.js';
import { POSES } from '../cubex-mri-6200/commun6200.js';
import { repeindre, retirer } from '../_machines/peinture.js';
import { C, piece, poser } from './matieres.js';
import { TYPE, SOL, PLATEAU, BANC_G, STAB, DZ_STAB } from './accroches.js';
import * as orion from './orion.js';
import * as ajouts from './ajouts.js';
import * as boyaux from './boyaux.js';

const CH = { k: 0.93, x: 1.979, y: 0.0214, z: 0.05 };               // chenilles : même pose que la 6200 de type
const terne = (o) => repeindre(o, { red: C.rouge, black: C.bati, zinc: C.boulon });
const sombre = (o) => repeindre(o, { red: C.bati, black: C.bati, zinc: C.boulon, 'mat-6200': C.bati });
/** Les plaques crème de l'unité (31) remplacent l'autocollant noir de la 6200 de type. */
const sansLogo = (o) => { const l = []; o.traverse((q) => { if (q.isMesh && /logo-6200/.test(q.material.name + q.name)) l.push(q); }); for (const q of l) q.removeFromParent(); return o; };
/** Une pièce posée par son dessous : centre (x, z), hauteur y. */
function posee(o, x, y, z) {
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
  return T(G(o), [x - c.x, y - b.min.y, z - c.z]);
}

/** Pièces de la 6200 de type montées sur l'unité, dans le repère d'accroches.js. */
function deType(api) {
  const m = (ref, o, e, opt) => piece(ref, T(G(o), TYPE), e, opt), pose = (o, { pos, rot }) => T(G(o), pos, rot), l = [];
  l.push(m('1', terne(chassis()), [0, 0, 0]));
  l.push(m('2', pose(terne(api.sub('P03', { quality: 0.7 })), POSES.P03), [0, 0.35, 0]));
  // Plaque 6 et réservoir de lubrification du dessin : remplacés sur l'unité par les leviers (27) et le bidon d'huile (21).
  // Colliers bleus du flanc gauche : absents des photos 2, 10 et 11, où la plaque du fabricant est dégagée.
  l.push(m('4', pose(terne(sansLogo(retirer(api.sub('P04'), '5', '6', '7', '8'))), POSES.P04), [-0.9, 0.35, 0]));
  l.push(m('5', sombre(cadreAvant()), [0.45, 0, 0]), m('6', consoleArriere(), [-1.3, 0.5, 0]), m('11', gyrophare(), [-0.6, 0.9, 0]));
  l.push(m('15', chromer(sombre(glissiere())), [0.8, 0.1, 0]), m('F14', sombre(fondre(berceau())), [1.3, 0, 0]));
  return l;
}
/** Pièces en plusieurs exemplaires : une entrée de la liste par exemplaire. */
function repetees(api) {
  const h = -SOL, h3 = [TYPE[0], TYPE[1] + h, TYPE[2]];
  const un = (ref, o, e, i) => api.part(ref, o, e, { noLabel: i > 0 });
  // Vérins arrière plus écartés que sur la 6200 de type : la conduite grise passe entre eux et le réservoir (photo 10). Console supposée.
  stabilisateurs().forEach((o, i) => {
    const s = i % 2 ? -1 : 1, g = G(T(G(repeindre(o, { black: C.vif, red: C.vif, zinc: C.boulon })), [h3[0], h3[1], i < 2 ? s * DZ_STAB : 0])), x = STAB[0], z0 = s * 0.49, z1 = s * (DZ_STAB + 0.52);
    if (i < 2) for (const y of [0.56, 0.7]) g.add(T(fondre(G(bloc(x - 0.09, x + 0.09, y, y + 0.02, Math.min(z0, z1), Math.max(z0, z1), C.rouge, 0.003), vis([[x - 0.06, y + 0.02, z0 + s * 0.05], [x + 0.06, y + 0.02, z0 + s * 0.05]], 0.016, { m: C.boulon }))), [0, h, 0]));
    un('10', g, [i < 2 ? -0.4 : 0.6, 0, s * 1.1], i);
  });
  [1, -1].forEach((s, i) => un('F05', T(G(T(G(terne(api.sub('F05', { cote: s, quality: 0.8 }))), [CH.x, CH.y, s * CH.z], null, CH.k)), h3), [0, -0.5, s * 0.9], i));
  [0.37, -0.52].forEach((z, i) => un('F11.15', T(G(phare([0.12, 1.532, z])), h3), [-0.5, 0.75, 0], i));
  // Électrovalves : leur vraie place n'est pas visible sur les photos ; posées sur le plateau, entre le moteur et le portique.
  const b = bancs(), yp = PLATEAU.y + h;
  [['13', 0], ['11', 0.11], ['12', 0.2]].forEach(([r, dx]) => b[r].forEach((o, i) => un(`F09.${r}`, posee(o, -0.36 + dx, yp, -0.2 - i * 0.13), [0, 0.7, -0.2], i)));
  b['18'].forEach((o, i) => un('F09.18', posee(o, BANC_G.x + (i ? 0.045 : -0.035), BANC_G.y + h, BANC_G.z + (i ? 0.068 : -0.068)), [0.15, 0.85, -0.25], i));
}
export const P01 = (api) => {
  poser(api, [
    ...deType(api),
    ...['matOrion', 'tige'].map((f) => orion[f](api)).map((l) => l.map((p) => ({ ...p, objet: chromer(p.objet) }))),
    ...ajouts.TOUS.map((f) => f(api)),
    ...boyaux.TOUS.map((f) => f(api)),
  ], -SOL);
  repetees({ ...api, sub: api.sub, part: (r, o, ...q) => api.part(r, chromer(o), ...q) });
  return { view: { dir: [0.95, 0.42, -1.1] } };
};
