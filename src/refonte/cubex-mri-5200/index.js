// Cubex/MRI 5200 refaite à neuf d'après le manuel P15125-MRI (pages F01 à F18), les photos de la vraie machine et la fiche 5200.
import { F05, F06, F07 } from './chenille.js';
import { F08 } from './chassis.js';
import { F09 } from './plancher.js';
import { F10 } from './moteur.js';
import { F11, F12 } from './reservoir.js';
import { F13 } from './toit.js';
import { F14, F15, F16, F17 } from './mat.js';
import { F18 } from './tete.js';
import { F04 } from './general.js';
import { M } from './outils.js';

/** Couleurs du dessin, par repère, posées sur les pièces d'une feuille ; la 6200 et la 2819 prennent les fonctions nues. */
const teint = (F, table, plus) => (api, o = {}) => F({ ...api, part: (ref, obj, ...r) => { const t = typeof table === 'function' ? table(String(ref)) : table; if (t) obj.traverse?.((m) => { if (m.isMesh && t[m.material.name]) m.material = t[m.material.name]; }); return api.part(ref, obj, ...r); } }, { ...plus, ...o });
const JAUNE = { acierChenille: M.jaune };                     // F03, F04 et F06 : patins, maillons, axes et bagues jaunes
const F08T = { 25: { black: M.noirBras }, 12: { black: M.noirLaque } };   // support d'actionneur ; réservoir d'air
const F09T = { 14: { red: M.noirSupport }, 19: { red: M.noirSupport }, 21: { fonteRouge: M.fonteNoire }, 25: { black: M.noirLaque }, 29: { black: M.noirCarter } };

export default {
  F04: teint(F04, (r) => (r === '8' ? { black: M.noirLaque } : null)), F05: teint(F05, JAUNE), F06: teint(F06, JAUNE), F07,
  F08: teint(F08, (r) => F08T[r]), F09: teint(F09, (r) => F09T[r], { facade: true }), F10, F11, F12, F13, F14, F15, F16, F17, F18,
};

export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel P15125-MRI (pages F01 à F18), photos de la machine, fiche technique 5200, modèle SolidWorks CUBEX5200 REF (cotes)',
  usure: { vue: 'F04', options: { neuve: true, poussiere: 0.5 } },
};
