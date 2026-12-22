// Foreuse BTI LP12, unité MRI 4845, refaite à neuf d'après ses manuels et ses photos (RELEVE.md). Un dossier par groupe
// d'assemblages ; identifiant = première page du dessin dans public/equipment/lp12-4845/data.json.
import { declarer } from './commun.js';
import { habille } from './habillage.js';
import chassis from './chassis/index.js';
import moteur from './moteur/index.js';
import cabine from './cabine/index.js';
import electrique from './electrique/index.js';
import pompe from './pompe/index.js';
import roulage from './roulage/index.js';
import bras from './bras/index.js';
import mat from './mat/index.js';
import cassette from './cassette/index.js';
import porteur from './porteur/index.js';

const tous = { ...chassis, ...moteur, ...cabine, ...electrique, ...pompe, ...roulage, ...bras, ...mat, ...cassette, ...porteur };
const builders = Object.fromEntries(Object.entries(tous).map(([id, f]) => [id, habille(id, f)]));
declarer(builders);
export default builders;

export const refonte = {
  date: '2026-12-22',
  sources: 'Manuels BTI 2011076, DR Fab GA035 et DR-0119, X-Spec 96-200, dessin 628-2450, plans hydrauliques et électriques, photos de la machine',
};
