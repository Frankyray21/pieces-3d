// P165 — Pompe à graisse 1011156 (manuel 2011076, pages 140 et 141) : pompe de graissage centralisé 24 V, 8 L,
// réunion de la section A (P167 : contacteur de niveau, té, manomètre, union, filtre en ligne) et de la
// section B (P169 : pompe éclatée pièce par pièce).
// Repère : celui de la pompe (P169) — origine au centre de la face de fixation (dos de la bride du carter, z = 0),
// y = axe du réservoir vers le haut, z vers l'avant, x vers la sortie. Axe du réservoir à z = 0,147 m.
// Cotes hors tout : 0,40 × 0,57 × 0,30 m (x × y × z). Le parent pose la bride contre son support.
// La section A dessine la pompe entière comme sa pièce 1 : elle est retirée ici, la section B la donne en détail.
import { sousOu, sansRefs } from '../outils.js';
import { POMPE } from './P169.js';

export default function P165(api) {
  const { S } = api;
  const { Zc } = POMPE;
  const secours = () => S.group(
    S.box(0.22, 0.144, 0.235, 'blackCast', { r: 0.01, pos: [0, 0, 0.13] }),
    S.at(S.cyl(0.115, 0.24, 'lightGrey', { seg: 40 }), [0, 0.236, Zc]),
    S.at(S.cyl(0.104, 0.034, 'plastic', { seg: 40 }), [0, 0.373, Zc]),
  );
  // 1 — section A, sans sa pièce 1 (la pompe, donnée par la section B).
  api.part('1', sansRefs(sousOu(api, 'P167', () => S.group()), ['1']), [0.2, 0, 0.15]);
  // 2 — section B : la pompe.
  api.part('2', sousOu(api, 'P169', secours), [0, 0, 0]);
  return { view: { dir: [0.5, 0.3, 1] } };
}
