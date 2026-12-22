// Tête de rotation RH6230-A, émerillon d'air, plaque de tête (DU311 refaites à neuf). Relevé, origines et prises : RELEVE.md.
import { rh6230 } from './rh6230.js';
import { emerillon } from './emerillon.js';
import { teteComplete } from './montage.js';
import { plaque } from './plaque.js';
import { outillage } from './outillage.js';

export const tvk = {
  P134: plaque('tvk'),
  P138: teteComplete({ tete: 'P142', emerillon: 'P140', r: { piston: '1', ressort: '2', usure: '3', emerillon: '4', insert: '5', moteur: '6', bouchon: '7', torPiston: '8', torArbre: '9', tete: '10', vis14: '11', vis34: '12', vis: '13', rond14: '14', rondelle: '15', rond34: '16' } }, 28, 'ME18'),
  P140: emerillon, P142: rh6230, P408: outillage,
};
export const std = {
  P062: plaque('std'),
  P050: teteComplete({ tete: 'P054', emerillon: 'P052', r: { piston: '1', ressort: '2', usure: '3', emerillon: '4', insert: '5', moteur: '6', torPiston: '7', torArbre: '8', tete: '9', vis14: '10', vis34: '11', vis: '12', rond14: '13', rondelle: '14', rond34: '15' } }, 24, 'ME12'),
  P052: emerillon, P054: rh6230,
};
