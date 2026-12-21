// P019 — Mandrin Boyles 12HH 55-1000-XHS (page 19 : éclaté et liste de 31 repères), P018 rep. 44.
//
// MÊME MANDRIN que celui de la DR1500-U (dessin X-Spec B0489, mêmes numéros 55-0001 à 55-0027 et même visserie,
// repères 1 à 31 identiques) : la géométrie est celle de src/models/dr1500-u/parts/P018.js (coupe cotée du dessin
// X-Spec), reprise par l'adaptateur de _tete600.js. Seule différence de liste : ici le piston et cylindre (55-0200,
// sous-ensemble de la DR1500-U) est à plat : cylindre 13, piston 16, manchon d'actionnement 8, bague d'appui 15,
// anneau de retenue 20, joints 23 à 27, butée 29, goupilles 31.
//
// REPÈRE LOCAL : origine sur l'axe de la broche, sur la face d'appui du mandrin contre la tête (dessous de
// l'adaptateur de mandrin 55-0008) ; +X = sens du forage (le mandrin s'étend vers +X sur 0,336 m, bague de mandrin
// au bout) ; Y vers le haut. Posé par P018 (rep. 44) sur l'adaptateur de la tête.
// Hors liste, comme sur le dessin : jeu de mâchoires et bague de mandrin (numéros selon le calibre), raccord coudé
// d'huile du cylindre. Carter et porte-chapeau peints en jaune.
import { CHUCK, HEAD } from '../../dr1500-u/layout.js';
import P018src from '../../dr1500-u/parts/P018.js';
import P020src from '../../dr1500-u/parts/P020.js';
import { adapte, poseMat } from './_tete600.js';
import { enJaune } from '../peinture.js';

export const MANDRIN = { len: 0.336, r: 0.186 }; // longueur depuis la face d'appui, rayon de la bride

const MAP = Object.fromEntries(Array.from({ length: 31 }, (_, k) => [String(k + 1), String(k + 1)]));
Object.assign(MAP, {
  'P020:1': '27', 'P020:2': '13', 'P020:3': '16', 'P020:4': '25', 'P020:5': '24', 'P020:6': '23', 'P020:7': '26',
  'P020:8': null, // raccord coudé M-JIC : sans ligne dans la liste de la DR600
  'P020:9': false, // graisseur du cylindre : la liste n'en compte qu'un (rep. 30, sur le carter)
  'P020:10': '31', 'P020:11': '15', 'P020:12': '20', 'P020:13': '8', 'P020:14': '29',
});

export default enJaune(P019);
function P019(api) {
  // Origine DR1500-U : axe à y = HEAD.spindleY, face d'appui à x = CHUCK.x0, mandrin vers −X → demi-tour autour de Y.
  const pose = poseMat([0, 0, 0], [0, Math.PI, 0]).multiply(poseMat([-CHUCK.x0, -HEAD.spindleY, 0]));
  adapte(api, P018src, { map: MAP, subs: { P020: P020src }, pose, qualite: 0.5 });
  return { view: { dir: [1, 0.6, 0.95] } };
}
