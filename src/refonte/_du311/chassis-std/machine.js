// P010 : machine complète. Repère de la machine : sol y = 0, x = 0 au milieu des essieux, X avant, Z droite.
import { G, PI, poser } from '../outils.js';
import { COUDE35, CHARIOT, EXT, MAT } from './montage.js';
import { reseau } from './reseau.js';
import { simplifier } from '../chassis-tvk/simplifier.js';
import { AUTOCOLLANTS, stabilisateurs, plaquesLeviers, arretsEtFeux } from './habillage.js';
import { patinerDU311 } from '../patine.js';
import { panneauArriere, coffretAvant, roueSecours, eris, cableCan, cablesP374, cableP218 } from './accessoires.js';

/** Lettrage et étiquettes (P020 vers P022) : places lues sur U046, U099, U105 ; [numéro, place, tour, repère]. */
const deux = (n, x, y, z, r) => [[n, [x, y, z], [0, 0, 0], r], [n, [x, y, -z], [0, PI, 0], r]];
const COLLES = [...deux('CX033296', -3.49, 1.79, 0.9015, '36'), ['CX034020', [-3.50, 1.635, 0.9015], [0, 0, 0], '37'], ['CX034020', [-3.655, 1.655, -0.9015], [0, PI, 0], '37'], ...AUTOCOLLANTS];
const SOUS_CAPOT = new Set(['P246', 'P286', 'P284', 'P276', 'P432', 'P462', 'P466', 'P482', 'P016', 'P224', 'P274']);
const MAT_FIN = new Set(['P108', 'P050', 'P140', 'P032', 'P062', 'P104', 'P178', 'P192', 'P356', 'P398', 'P402', 'P228', 'P488', 'P422', 'P240', 'P234', 'P334', 'P328']);
/** Mât équipé devant la plaque d'extension. */
export const monterMat = (api, o = {}) => poser(api, 'P028', MAT, null, { ensemble: true, ...o });

export function P010(api, opts = {}) {
  const e = { ensemble: true }, tout = [], brut = { ...e, sansBoyaux: opts.sansBoyaux }, part = (ref, x, ...r) => { tout.push(x); return api.part(ref, x, ...r); };
  part('11', poser(api, 'P208', [0, 0, 0], null, { ...brut, dessous: true }), [0, 0, 0]);
  part('9', poser(api, 'P416', [0, 0, 0], null, { ...e, porteur: COUDE35 }), [-1.2, 0, 0]);
  part('10', poser(api, 'P164', [0, 0, 0], null, brut), [1.2, 0, 0]);
  part('6', poser(api, 'P156', CHARIOT, null, { ...e, ext: EXT }), [1.9, 0, 0]);
  part('8', monterMat(api, { sansBoyaux: opts.sansBoyaux }), [2.8, 0, 0]);
  part('1', G(panneauArriere(), coffretAvant()), [-1.6, 0, 0]);
  part('3', roueSecours(), [0, 0, 0.6]); part('5', eris(), [0, 0, 0.6]); part('4', cableCan(), [0, 0, 0.6]);
  part('7', poser(api, 'P012', [0, 0, 0], null, e), [0, 0.8, 0]); part('12', poser(api, 'P020', [0, 0, 0], null, { ...e, poses: COLLES }), [0, 0, 0]);
  tout.push(api.add(G(cablesP374(), cableP218(), stabilisateurs(), plaquesLeviers(), arretsEtFeux())));
  if (!opts.sansBoyaux) tout.push(api.add(reseau('m')));
  if (!opts.brut) {
    const garde = (k) => k.userData.circuit || /hose|boyau|cordon/i.test(k.material.name || ''), faits = new WeakSet(), reste = (k) => garde(k) || faits.has(k.geometry);
    // sous les capots fermés, vus seulement à travers les grilles : détails plus grossiers ; chaque géométrie n'est allégée qu'une fois
    const fort = (o, pas) => { simplifier(o, pas, reste, 0.62); o.traverse((k) => { if (k.isMesh) faits.add(k.geometry); }); };
    for (const x of tout) { x.traverse((o) => { if (SOUS_CAPOT.has(o.userData.assemblyId)) fort(o, 0.0105); else if (MAT_FIN.has(o.userData.assemblyId)) fort(o, 0.008); }); simplifier(x, 0.0045, reste, 0.62); }
    patinerDU311(api, 'du311-std');
  }
  return { view: { dir: [0.75, 0.5, 0.75] } };
}
