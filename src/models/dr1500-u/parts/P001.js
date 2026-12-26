// P001 — Racine de la DR1500-U (regroupement du site, pas une liste du manuel) : place de travail de forage au
// diamant souterrain. La foreuse (P002), le groupe hydraulique (P007, avec ses panneaux P008), le waterpack (P009,
// avec sa pompe P010) et la console de commande (P026, hors manuel) sont posés au sol aux places ROOT de layout.js,
// et reliés par leurs boyaux et le câble de la console (parts/_boyaux.js) : groupe → bloc I/O (six boyaux), groupe ↔
// moteur de rotation de la tête (A, B, drain), waterpack → foreuse (eau), console → boîte électrique du groupe.
// Le manuel ne montre ni l'installation ni aucun boyau : disposition et tracés sont une hypothèse demandée par le
// client le 2026-12-11 (détails et affectations des raccords en tête de layout.js, section ROOT, et de _boyaux.js).
// Boyaux et câble : ajoutés hors liste (api.add), sans ligne nouvelle.
import { ROOT } from '../layout.js';
import { boyaux, cableConsole } from './_boyaux.js';
import { TYPE } from './_boyaux-tombes.js';
import { peindreRouge } from '../../unites/rouge.js';

const QUALITY = 0.35; // facettes allégées (vue d'ensemble ; chaque assemblage ouvert seul reste détaillé)

export default function P001(api) {
  const { at, group } = api.S;
  const pose = (id, { pos, yaw }, opts = {}) => at(api.sub(id, { quality: QUALITY, ...opts }), pos, yaw ? [0, yaw, 0] : null);
  const drill = pose('P002', ROOT.DRILL), pack = pose('P007', ROOT.PACK), water = pose('P009', ROOT.WATER), cons = pose('P026', ROOT.CONSOLE, { grosCable: cableConsole(ROOT.CONSOLE, ROOT.PACK, TYPE) });
  const liens = boyaux(api, { drill, pack, water, cons }, TYPE);
  peindreRouge([drill, pack, water, cons]);
  api.part('1', drill, [0, 0, 1.2]);
  api.part('2', pack, [0.6, 0, -1.2]);
  api.part('3', water, [-1.0, 0, -1.2]);
  // Console de commande (P026, hors manuel : photo du client), place ROOT.CONSOLE (choix de disposition).
  api.part('4', cons, [0, 0, 1.2]);
  api.add(group(liens));
  // Vue d'ensemble : trois quarts en plongée, du côté de l'opérateur (+Z), un peu de l'arrière.
  return { view: { dir: [-0.5, 1.2, 1.0] } };
}
