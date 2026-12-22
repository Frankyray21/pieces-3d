// Peintures et usure de l'unité 2877, relevées sur ses photos : rouge brique terni, noirs rouillés, jambes brun rouille.
import { peinture } from '../_machines/peinture.js';

const R = (nom, couleur, rust, rs) => peinture(`rouge-2877-${nom}`, 'rougeMine', couleur, { rust, rs, rz: 0.85, re: 0.6, rh: 0.8, rc: 0.5 });
export const matieres = () => {
  const mat = R('mat', 0xb03a3c, 0.12, 9), table = R('table', 0x9e3a36, 0.24, 8), tete = R('tete', 0xba3c3e, 0.05, 9), poulie = R('poulie', 0xc4444a, 0.03, 12), support = R('support', 0x8e4038, 0.34, 7);
  const noir = peinture('noir-2877', 'blackCast', 0x2c251e, { rust: 0.3, rs: 7, rz: 0.8, re: 0.7, rh: 0.7, rc: 0.4 }, { clearcoat: 0, roughness: 0.78 });
  const capot = peinture('noir-2877-treuil', 'blackCast', 0x33291f, { rust: 0.36, rs: 6, rz: 0.75, re: 0.7, rh: 0.9, rc: 0.65 }, { clearcoat: 0, roughness: 0.76 });
  const jambe = peinture('rouille-2877-jambes', 'blackCast', 0x57443b, { rust: 0.42, rs: 7, rz: 0.6, re: 0.5, rh: 0.5, rc: 0.45 }, { clearcoat: 0, roughness: 0.8 });
  const rail = peinture('glissiere-2877-claire', 'steel', 0xb4b7b9, null, { roughness: 0.31 }), gras = peinture('glissiere-2877-grasse', 'darkSteel', 0x45443f, null, { roughness: 0.55 });
  const tole = peinture('tole-2877', 'steel', 0x8a5a34, null, { metalness: 0.15, roughness: 0.85 });
  const tige = peinture('tige-2877', 'steel', 0x67573f, null, { metalness: 0.45, roughness: 0.62 }), tube = peinture('tube-2877', 'steel', 0xb4b3ab, null, { roughness: 0.42 });
  const rouge = (m) => ({ red: m, redDark: m, umBlue: m });
  const n = { black: noir, blackCast: noir, charcoal: noir };
  return {
    rail, gras, tole, tige, tube, jambe, noir,
    peintures: {
      1: { ...n, red: noir }, 4: { black: capot, blackCast: noir }, 14: { black: jambe, red: jambe, steel: jambe },
      2: rouge(mat), 10: rouge(poulie), 11: rouge(table), 3: rouge(support), 5: rouge(support), 9: rouge(tete), 12: { ...rouge(support), black: noir }, 15: rouge(support), 16: rouge(support), 17: { ...rouge(support), steel: gras, chrome: gras }, 18: { ...rouge(support), black: noir }, 19: rouge(mat),
    },
    usure: { 2: { graisse: 0.6 }, 11: { graisse: 0.75 }, 9: { graisse: 0.42 }, 17: { graisse: 0.7 }, 16: { graisse: 0.8 }, 15: { graisse: 0.8 }, 3: { graisse: 0.6 }, 1: { graisse: 0.85, haut: 0.4 }, 4: { graisse: 0.7, haut: 0.5 }, 14: { graisse: 0.4, haut: 0.6 } },
  };
};
