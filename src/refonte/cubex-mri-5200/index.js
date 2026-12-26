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
import { ZINCS } from './embouts.js';
import { avecPatine } from '../_patine/index.js';

/** Boyaux tressés dessinés dans les feuilles : étiquettes de l'outil « Circuits ». */
const TRESSES = {
  F08: { 7: ['air-2po', 'Air du compresseur, 2 po', 'Collecteur 8', 'Vanne arrière 5 et refroidisseur 13'] },
  F09: { 17: ['refoulement', 'Refoulement du compresseur', 'Culasses', 'Collecteur 8 du châssis'], 23: ['air-reservoir', 'Air comprimé', 'Vanne trois voies 4', 'Bride du réservoir'] },
};
/** Couleurs du dessin, par repère, posées sur les pièces d'une feuille ; la 6200 et la 2819 prennent les fonctions nues. */
const teint = (F, table, plus, cle) => (api, o = {}) => F({ ...api, part: (ref, obj, ...r) => { const t = typeof table === 'function' ? table(String(ref)) : table; if (t) obj.traverse?.((m) => { const q = m.isMesh && (t[m.material.name] || t[m.material.userData.comme]); if (q) m.material = q; });
  const c = TRESSES[cle]?.[ref]; if (c) obj.traverse((m) => { if (m.isMesh && m.material.name === M.tresse.name) Object.assign(m.userData, { circuit: c[0], circuitLabel: c[1], circuitFrom: c[2], circuitTo: c[3] }); });
  return api.part(ref, obj, ...r); } }, { ...plus, ...o });
const JAUNE = { acierChenille: M.jaune };                     // F03, F04 et F06 : patins, maillons, axes et bagues jaunes
const F08T = { 25: { black: M.noirBras }, 12: { black: M.noirLaque } };   // support d'actionneur ; réservoir d'air
const F09T = { 14: { red: M.noirSupport }, 19: { red: M.noirSupport }, 21: { fonteRouge: M.fonteNoire }, 24: { red: M.fonteNoire, fonteRouge: M.fonteNoire }, 25: { black: M.noirLaque }, 29: { black: M.noirCarter } };

export default {
  // Machine neuve et un peu sale : peinture intacte.
  F04: avecPatine(teint(F04, (r) => ({ 8: { black: M.noirLaque }, 2: { tolePercee: M.grisPanier } })[r]), { cle: '5200', etat: 'neuve', rives: 0.75,
    // Trois noirs qui se distinguent : tôle laquée froide et brillante, caoutchouc gris mat, fonte et carter bruns et ternes.
    matieres: { ...ZINCS, black: { couleur: 0x2a2c2f, rugosite: 0.4, lustre: 0.9, charge: 1.1, brillant: 0, frottements: 0, frottees: 0.3 }, noirLaque: { brillant: 0.15, frottees: 0, charge: 1.1 },
      red: { aretes: 0.4, brillant: 0.7 }, soudureRouge: { couleur: 0x7a1118, frottees: 0, coulures: 0.2 }, boulonZinc: { peints: 0.6, teinte: 0xa0141b, lustre: 0.72, poussiere: 0.8 }, tolePercee: { couleur: 0x8f9396, lustre: 0.85, poussiere: 0.7 }, lightGrey: { brillant: 0.3 },
      noirBras: { couleur: 0x282b30 }, noirSupport: { couleur: 0x222529, rugosite: 0.35 }, hose: { couleur: 0x343431, rugosite: 0.88 }, rubber: { couleur: 0x33322e, rugosite: 0.9 },
      blackCast: { couleur: 0x37322d, rugosite: 0.68, metal: 0.45 }, noirCarter: { couleur: 0x2b2723, rugosite: 0.9, brillant: 0.12, frottees: 0.4 } } }), F05: teint(F05, JAUNE), F06: teint(F06, JAUNE),
  F07: (api, o) => F07(api, { seul: true, ...o }),      // la page F07 dessine un seul moteur (liste : quantités des deux chenilles)
  F08: teint(F08, (r) => F08T[r], null, 'F08'), F09: teint(F09, (r) => F09T[r], { facade: true }, 'F09'), F10, F11, F12, F13, F14, F15, F16, F17, F18,
};

export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel P15125-MRI (pages F01 à F18), photos de la machine, fiche technique 5200, modèle SolidWorks CUBEX5200 REF (cotes)',
};
