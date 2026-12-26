// Foreuse de la STM-1500 : les 31 assemblages de l'équipe « stm » (voir RELEVE.md).
import * as tr from './traineau.js';
import * as m from './mat.js';
import * as t from './tete.js';
import * as w from './treuil.js';
import { malaxeur, pompe } from './accessoires.js';
import { foreuse, ensemble } from './ensemble.js';

export default {
  P002: ensemble, P010: foreuse,
  P011: tr.traineau, P012: tr.support, P019: tr.verins, P020: tr.jambes, P027: tr.plateforme, P030: tr.roue,
  P013: m.avance, P014: m.baseClamp, P015: m.pivot, P016: m.guideTiges, P017: m.poulies, P018: m.table, P021: m.verinAvance, P022: m.bazooka, P023: m.garde, P024: m.boiteSecurite, P025: m.arretCable, P028: m.reglage,
  P029: t.emerillon, P032: t.serreTiges, P048: t.tete, P049: t.raccords, P052: t.mandrin,
  P034: malaxeur, P036: pompe,
  P039: w.etape1, P040: w.etape2, P041: w.etape3, P042: w.etape4,
};
