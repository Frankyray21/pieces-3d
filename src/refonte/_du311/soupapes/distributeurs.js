// Les distributeurs empilés, feuille par feuille : l'ordre des tranches est celui du dessin, du haut (entrée) vers le bas.
import { distributeur, POSE, rad } from './pvg.js';
/** P190 : avance de forage, une tranche de 26 GPM. Origine : centre de la face de fixation, à mi-hauteur de la pile (toute la famille). */
export const P190 = (api, o = {}) => distributeur(api, o, POSE.droite, { e: '5', f: '2', k: '1', lx: false, t: [{ c: '3', ls: true, h: '4', a: rad(45), m: '6' }] });
export const P192 = (api, o = {}) => distributeur(api, o, POSE.gauche, { e: '7', f: '2', k: '1', t: ['4', '4', '4', '4', '4', '5', '4', '3'].map((c) => ({ c, h: '6', a: o.sansLeviers ? null : rad(8), m: '8' })) });
export const P194 = (api, o = {}) => distributeur(api, o, POSE.droite, { e: '9', f: '2', k: '1', t: ['7', '5', '3', '3', '6', '4'].map((c, i) => ({ c, ls: c === '7' || c === '6', h: '8', a: rad(8), m: i < 2 ? '10' : '11' })) });
export const P196 = (api, o = {}) => distributeur(api, o, POSE.gauche, { e: '4', f: '1', k: '7', t: ['2', '6'].map((c) => ({ c, h: '3', a: rad(8), m: '5' })) });
export const P216 = (api, o = {}) => distributeur(api, o, POSE.translation, { e: '8', f: '2', k: '1', lx: false, t: ['6', '6', '6', '6', '3', '3', '5'].map((c, i) => ({ c, h: '7', a: rad(58), m: i < 6 ? '9' : '4', couv: i === 6 })) });
export const P262 = (api, o = {}) => distributeur(api, o, POSE.moteur, { e: '9', f: '2', k: '3', t: ['5', '7', '4', '6', '6'].map((c, i) => ({ c, h: i < 4 ? '1' : '8', a: i < 4 ? null : rad(5), m: i < 3 ? '10' : '11' })) });
export const P396 = (api, o = {}) => distributeur(api, o, POSE.coffreD, { e: '6', f: '2', k: '7', lx: false, gen: 2, t: [{ c: '4', ls: true, t: '3', h: '1', m: '5' }] });
export const P400 = (api, o = {}) => distributeur(api, o, POSE.coffreG, { e: '8', f: '2', k: '9', gen: 2, t: ['5', '5', '6', '6', '6', '6', '5', '5', '5', '5'].map((c, i) => ({ c, t: i === 3 ? '4' : '3', h: '1', m: '7' })) });
export const P404 = (api, o = {}) => distributeur(api, o, POSE.coffreD, { e: '13', f: '2', k: '14', gen: 2, t: [['8', '12'], ['7', '3'], ['6', '4'], ['6', '4'], ['8', '5'], ['6', '9']].map(([c, t], i) => ({ c, t, ls: c === '8', lsBouche: i === 4, h: '1', m: i < 2 ? '10' : '11' })) });
