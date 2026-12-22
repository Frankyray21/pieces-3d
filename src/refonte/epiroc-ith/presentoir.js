// P002, page d'accueil du catalogue ITH : un exemplaire de chaque famille d'outils souterrains, rangés comme sur un panneau.
// Chaque outil est le sous-assemblage de sa page (api.sub) ; un clic ouvre cette page. Un outil sans modèle est omis.
import { THREE } from '../_ith/outils.js';

const OUTILS = {
  P079: ['79', 'Overshot Arrow 3S'], P080: ['80', 'Overshot Excore II'], P074: ['74', 'Tête DiscovOre'], P077: ['77', 'Tête Excore'],
  P081: ['81', 'Tête OWL L‑Latch'], P105: ['105', 'Tête 48TT'], P097: ['97', 'Émerillon AWJ'], P098: ['98', 'Émerillon Pro 18+'],
  P099: ['99', 'Émerillon Pro 25+'], P100: ['100', 'Presse‑étoupe'], P102: ['102', 'Presse‑étoupe RPT'], P094: ['94', 'Outil de chargement B'],
  'P094-NH': ['94n', 'Outil de chargement NH'], 'P094-LI': ['94i', 'Extracteur de bague'], P096: ['96', 'Raccords de verrouillage'],
};
const PAYSAGE = [['P079', 'P080'], ['P074', 'P077'], ['P081', 'P105'], ['P097', 'P098', 'P099', 'P100', 'P102'], ['P094', 'P094-NH', 'P094-LI', 'P096']];
const PORTRAIT = [['P079'], ['P080'], ['P074'], ['P077'], ['P081', 'P105'], ['P097', 'P098', 'P099'], ['P100', 'P102'], ['P094', 'P094-NH'], ['P094-LI', 'P096']];

export function P002(api, { portrait = false } = {}) {
  const entre = 0.13, legende = portrait ? 0.15 : 0.1, centres = portrait ? 0.66 : 0.4; // jeu entre outils, place d'une légende, entraxe minimal
  const rangs = (portrait ? PORTRAIT : PAYSAGE).map((ids) => ids.map((id) => {
    let o;
    try { o = api.sub(id); } catch (e) { if (/introuvable/.test(e.message)) return null; throw e; }
    const b = new THREE.Box3().setFromObject(o);
    return b.isEmpty() ? null : { id, o, b, l: b.max.x - b.min.x, h: b.max.y - b.min.y };
  }).filter(Boolean)).filter((r) => r.length);
  let y = 0;
  for (const r of rangs) {
    const h = Math.max(...r.map((e) => e.h)), x = [0];
    for (let i = 1; i < r.length; i++) x.push(x[i - 1] + Math.max(centres, (r[i - 1].l + r[i].l) / 2 + entre));
    const m = (x[0] - r[0].l / 2 + x[r.length - 1] + r[r.length - 1].l / 2) / 2; // rangée centrée
    y -= h;
    r.forEach((e, i) => { // bas aligné, centré en profondeur
      const c = e.b.getCenter(new THREE.Vector3());
      e.o.position.add(new THREE.Vector3(x[i] - m - c.x, y - e.b.min.y, -c.z));
      api.part(OUTILS[e.id][0], e.o, null, { caption: OUTILS[e.id][1] });
    });
    y -= legende;
  }
  return { view: { dir: [0.05, 0.22, 1], home: true } };
}
P002.responsive = true;

export default { P002 };
