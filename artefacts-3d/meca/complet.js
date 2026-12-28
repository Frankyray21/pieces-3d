// Tous les mécanismes d'une foreuse : ceux de liste.js, puis les composants hydrauliques des leçons qui ont une place sur elle.
// Chaque mécanisme reçoit le trajet de son fluide, sa vitesse (assez lente pour le suivre des yeux) et ce qui reste opaque.
import { MECANISMES } from './liste.js';
import { COMPOSANTS, PLACES } from './places.js';
import { LECONS, STATUTS } from '../lecons/lecons.js';

const NOMS = { pompe: 'Pompe à pistons', 'axe-brise': 'Moteur à axe brisé', 'banc-ouvert': 'Distributeur en banc, centre ouvert', 'banc-ferme': 'Distributeur en banc, centre fermé', 'banc-ls': 'Distributeur en banc, détection de charge', 'bloc-fore': 'Distributeur : bloc foré à cartouches' }; // noms que placer.js reconnaît pour l'échelle
const AIR = ["L'air arrive par le boyau, qui ne tourne pas.", "Il passe du corps fixe à la broche tournante ; la garniture l'empêche de fuir.", "Il descend au centre des tiges jusqu'au marteau."];
const leconDe = ([, f, o = {}]) => { const l = LECONS.filter((x) => x.f === f); return l.find((x) => ['type', 'entr', 'sortie', 'sorte'].every((k) => x.o[k] === o[k])) || l[0]; };

export function mecanismesDe(id, base) {
  const plus = Object.entries(COMPOSANTS[base]).map(([cle, pose]) => {
    const l = LECONS.find((x) => x.id === cle), [, quoi, statut, feuille, precision] = l.sur.find(([d]) => d === base), nom = NOMS[cle] || l.nom;
    for (const t of new Set([PLACES[base], PLACES[id]])) if (t) t[nom] = { ...pose, ...(t === PLACES[id] ? COMPOSANTS[id]?.[cle] : null), nom: quoi };
    return [nom, l.f, l.o, `${l.role} Repérage sur cette foreuse : ${STATUTS[statut][0].toLowerCase()}.${precision ? ` ${precision}` : ''}`, feuille];
  });
  return [...MECANISMES[base], ...plus].map((m) => {
    const l = leconDe(m), air = l?.id === 'emerillon' && m[2]?.fluide === 'air';
    return Object.assign([...m], l && { trajet: air ? AIR : l.trajet, fluide: air ? "l'air" : l.fluide, allure: l.allure, plein: l.plein });
  });
}
