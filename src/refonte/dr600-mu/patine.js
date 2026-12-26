// Patine de la vue d'ensemble (P002) : celle des DU311, des BTI et des Cubex (../_patine/), réglée pour une machine neuve et un peu
// sale. Rouge dense à lustre égal, poussière de roche grise sur les dessus et dans les plis, bas voilé de boue sèche, entailles des
// bandages bourrées, boulonnerie ternie, glissières nues et grasses. Ni nuage au milieu d'une tôle, ni liseré le long des arêtes.
import { THREE } from './outils.js';
import { patiner } from '../_patine/index.js';

const MATIERES = {
  'rougeDR caisse': { poussiere: 0.95, charge: 1.45, rives: 0.45, voile: 0.07, bas: 0.95, coulures: 0.42 }, 'rougeDR capots': { poussiere: 0.95, charge: 1.42, rives: 0.35 }, 'rougeDR mât': { poussiere: 0.95, charge: 1.35 },
  zinc: { couleur: 0x85867f, rugosite: 0.5, metal: 0.8 }, steel: { couleur: 0x74767a, rugosite: 0.4 }, acierGuide: { couleur: 0xa4a6a8, rugosite: 0.24 },
  'grisDR caisse': { poussiere: 0.95, charge: 1.35, rives: 0.4, voile: 0.08, bas: 0.9, coulures: 0.35 }, 'grisDR mât': { poussiere: 0.95, charge: 1.3 }, 'grisDR tables': { poussiere: 0.95 }, 'cordonDR gris': { voile: 0.12, frottees: 0.4, aretes: 0 },
  inoxDR: { couleur: 0xc6c3ba, rugosite: 0.36, voile: 0 }, janteDR: { poussiere: 0.9, voile: 0.2, bas: 0.9 }, maillePorte: { voile: 0.12 },
  'rougeDR châssis': { poussiere: 0.95, bas: 0.9 }, 'rougeDR ailes': { poussiere: 0.95, bas: 0.95 }, 'rougeDR tables': { poussiere: 0.95 }, cordonDR: { voile: 0.12, frottees: 0.4, aretes: 0 },
  noirDR: { voile: 0.12 }, castIron: { couleur: 0x55575a, rugosite: 0.62, voile: 0.14 }, gommeDR: { poussiere: 0.8, voile: 0.16 }, teflon: { poussiere: 0.9, voile: 0.2 }, grilleNoire: { voile: 0.14 },
};
/** Glissières et plaquettes du mât (13, 15, 16) : film gras et noir. */
const GRAS = { P016: { 13: 0.6, 15: 0.7, 16: 0.7, 3: 0.35, 12: 0.2 } };
export function patinerDR600(api) {
  const t = api.add(new THREE.Group()), racine = t.parent; racine.remove(t);
  racine.traverse((o) => { const g = GRAS[o.userData.assemblyId]; if (g) for (const c of o.children) if (g[c.userData.partRef]) c.userData.patine = { gras: g[c.userData.partRef] }; });
  return patiner(racine, { cle: 'dr600-mu', etat: 'neuve', brillant: 0, nappes: 0, gicle: 0.3, poussiere: 0.82, voile: 0.05, charge: 1.22, coulures: 0.3, bas: 0.75, aretes: 0.3, frottements: 0.5, pneu: 0.9, huile: 0.15, guide: 0.35, frottees: 1.1, matieres: MATIERES });
}
