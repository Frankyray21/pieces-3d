import { mat, withFinish } from '../../viewer/materials.js';
const bleu = (nom, fin, patine, rug) => {
  const m = withFinish(mat('bleuRoi').clone(), 'paint', fin);
  m.name = nom; m.color.set(0x1255b8); m.clearcoat = 1; m.clearcoatRoughness = rug; m.userData.patine = { vernis: rug, ...patine };
  return m;
};
// Fonte peinte au trempé : laque brillante qui laisse voir le grain du sable (photo, page 7 du manuel).
export const BLEU = bleu('bean-bleu-fonte', { fine: 0.05, wave: 0.004, fs: 60, cs: 1.4, env: 1.7, craie: 0, tint: 0.06 }, { usure: 0.5, grain: 0.18 }, 0.14);
// Tôle et visserie peintes du même bleu, plus lisses ; la clé passe sur les têtes et les écrous.
export const BLEU_L = bleu('bean-bleu-lisse', { fine: 0.018, env: 1.7, craie: 0, tint: 0.06 }, { usure: 1, grain: 0.05 }, 0.14);
export const CERAMIQUE = mat('white').clone(); CERAMIQUE.name = 'bean-ceramique'; CERAMIQUE.color.set(0xe9e4d6);
// Papier à joint huilé : son chant se voit à peine entre les pièces peintes.
export const PAPIER = withFinish(mat('cream').clone(), 'rubber', {}); PAPIER.name = 'bean-papier-joint'; PAPIER.color.set(0x6f6650);
