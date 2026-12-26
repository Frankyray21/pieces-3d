// Patine des deux DU311 (feuille P010 seulement) : celle des BTI et des Cubex (../_patine/), réglée d'après les photos du manuel
// d'utilisation (U011, U046, U099, U105) : rouge orangé dense, poussière de roche grise sur ce qui regarde vers le haut et dans
// les plis, bas voilé de boue sèche, gomme poudreuse, boulonnerie ternie, glissières nues et grasses.
// Lustre égal (brillant 0), poussière en voile continu (nappes 0) et bas en dégradé (gicle 0,3) : ni plaque plus ou moins
// vernie, ni nuage à bord découpé au milieu d'une tôle.
import * as THREE from 'three';
import { patiner } from '../_patine/index.js';

/** Matières de la machine : la boulonnerie passe du zinc neuf au zinc terni, l'acier s'assombrit, le noir se poudre. */
const MATIERES = {
  zinc: { couleur: 0x85867f, rugosite: 0.5, metal: 0.8 },
  steel: { couleur: 0x74767a, rugosite: 0.4 },
  acierGuide: { couleur: 0x8b8d90, rugosite: 0.3 },
  rougeAjoure: { voile: 0.03, coulures: 0, aretes: 0, frottees: 0, huile: 0 }, safety: { aretes: 0.55, frottements: 0.9 },
  cordonRougeDU: { voile: 0.12, frottees: 0.4 }, fonteRougeDU: { lustre: 0.75, frottees: 0.5 },
  hose: { poussiere: 0.62, voile: 0.1, charge: 1.1 }, hoseNeuf: { poussiere: 0.62, voile: 0.1, charge: 1.1 }, hoseSec: { poussiere: 0.62, voile: 0.1, charge: 1.1 },
  hoseTresseInox: { poussiere: 0.6, voile: 0.12 }, rubber: { poussiere: 0.8, voile: 0.16 }, black: { voile: 0.12 }, castIron: { voile: 0.14 }, blackCast: { voile: 0.12 },
};
/** Trains de chenilles : boue séchée sur les longerons ; glissière et avances : un film gras dans les plis. */
const SALIS = { P336: { gras: 0, boue: 0.3 }, P168: { gras: 0.12, boue: 0 }, P156: { gras: 0.12, boue: 0 } };
/** Patine l'objet qui porte toute la machine (celui où l'assemblage pose ses pièces). */
export function patinerDU311(api, cle, reglages = {}) {
  const t = api.add(new THREE.Group()), racine = t.parent; racine.remove(t);
  racine.traverse((o) => { const p = SALIS[o.userData.assemblyId]; if (p) o.userData.patine = p; });
  return patiner(racine, { cle, etat: 'neuve', brillant: 0, nappes: 0, gicle: 0.3, poussiere: 0.85, voile: 0.07, charge: 1.13, ton: 0.82, aretes: 0.28, coulures: 0.35, bas: 0.7, frottements: 0.5, pneu: 0.85, huile: 0.6, frottees: 1.1, ...reglages, matieres: { ...MATIERES, ...reglages.matieres } });
}
