import { mat, withFinish } from '../../viewer/materials.js';
// Fonte peinte au trempé : laque brillante qui laisse voir le grain du sable (photo, page 7 du manuel).
export const BLEU = withFinish(mat('bleuRoi').clone(), 'paint', { fine: 0.06, wave: 0.004, fs: 46, cs: 1.4, craie: 0.05 });
BLEU.name = 'bean-bleu-fonte'; BLEU.color.set(0x144ba6); BLEU.clearcoat = 0.8; BLEU.clearcoatRoughness = 0.16;
// Tôle et visserie peintes du même bleu, plus lisses.
export const BLEU_L = withFinish(mat('bleuRoi').clone(), 'paint', { fine: 0.018, craie: 0.05 });
BLEU_L.name = 'bean-bleu-lisse'; BLEU_L.color.set(0x144ba6); BLEU_L.clearcoat = 0.8; BLEU_L.clearcoatRoughness = 0.14;
export const CERAMIQUE = mat('white').clone(); CERAMIQUE.name = 'bean-ceramique'; CERAMIQUE.color.set(0xe9e4d6);
