// Têtes OWL standard (cliquets à ressort de torsion) : P015, P027, P029, P044, P046.
import { SERIES, teteOwl } from './tetes-owl-commun.js';

const { B, N, NTW, H, HTW } = SERIES;
const reps = (...l) => Object.fromEntries(l.flat().map((n, i) => [n, String(i + 1)]));
const HAUT = ['lance', 'rLance', 'plongeur', 'gLance', 'base', 'gBoitier', 'boitier', 'rCliquet', 'cliquet', 'gPivot', 'haut', 'epaulement', 'bague', 'bille', 'corpsBas', 'ecrou', 'axe', 'clapet', 'rondelle', 'butee', 'palier'];
const FIN = ['ressort', 'frein', 'chapeau', 'graisseur', 'bille2', 'soupape'], refs = reps(HAUT, 'suspension', FIN);

const P015 = { ...B, serie: 'B', refs: reps(HAUT, FIN), soupFendue: true, spires: [0, 4], teintes: { res: 'rougeJoint' } };
const P027 = { ...N, serie: 'N', refs, spires: [0, 5], teintes: { res: 'vertRessort' } };
const P029 = { ...NTW, serie: 'NTW', refs: { ...refs, base: '4', gLance: '5', boitier: '6', gBoitier: '7' }, spires: [0, 5], teintes: { res: 'vertRessort' } };
const P044 = { ...H, serie: 'H', refs, butees: [2, 1], spires: [0, 5], teintes: { res: 'bronze' } };
const P046 = { ...HTW, serie: 'HTW', refs, butees: [2, 1], spires: [0, 5], teintes: { res: 'bronze' } };

export default Object.fromEntries(Object.entries({ P015, P027, P029, P044, P046 }).map(([id, c]) => [id, (api) => teteOwl(api, c)]));
