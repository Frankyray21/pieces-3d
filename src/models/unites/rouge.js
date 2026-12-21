// Rouge Machines Roger des modèles de type (STM-1500, DR1500-U) dans leur vue d'ensemble : même peinture que la matière
// commune « red », un peu plus claire et moins saturée, comme sur les photos des machines réelles (docs/unites/). La
// matière commune ne change pas ; le clone garde son nom (« red »), que lisent les simulateurs.
import { mat } from '../../viewer/materials.js';

let ROUGE = null;
const rougeReel = () => {
  if (!ROUGE) { ROUGE = mat('red').clone(); ROUGE.name = 'red'; ROUGE.color.setHex(0xc4333a); }
  return ROUGE;
};

/** Remplace la peinture « red » des maillages d'un ou de plusieurs objets par `rouge` (celui des photos par défaut). */
export function peindreRouge(objets, rouge = rougeReel()) {
  for (const obj of [].concat(objets)) obj.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material)) o.material = o.material.map((m) => (m.name === 'red' ? rouge : m));
    else if (o.material?.name === 'red') o.material = rouge;
  });
}
