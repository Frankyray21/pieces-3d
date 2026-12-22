// Têtes OWL L-Latch (cliquets à biellettes) : surface P013, P025, P042, P053 ; souterrain P072, P081, P090 (joints à lèvre rouges).
import { PO } from '../_ith/outils.js';
import { SERIES, teteOwl } from './tetes-owl-commun.js';

const { B, N, H, P, mince } = SERIES, po = (d, l) => [d * PO, l * PO];
const NOMS = {
  surface: ['lance', 'rLance', 'plongeur', 'gLance', 'base', 'boitier', 'gBoitier', 'vis', 'rondCliq', 'rCliquet', 'biellette', 'cliquet', 'haut', 'gPivot', 'epaulement', 'bague', 'bille', 'corpsBas', 'ecrou', 'axe', 'clapet', 'rondelle', 'butee', 'palier'],
  fin: ['chapeau', 'graisseur', 'bille2', 'soupape'],
  sout: ['lance', 'rLance', 'plongeur', 'gLance', 'base', 'gBoitier', 'boitier'],
  sout2: ['rondCliq', 'rCliquet', 'gPivot', 'biellette', 'cliquet', 'haut', 'piston', 'bague', 'adaptateur', 'joint', 'siege', 'epaulement', 'corpsBas', 'ecrou', 'axe', 'clapet', 'rondelle', 'butee', 'palier'],
};
/** Repères numérotés à partir de 1 dans l'ordre de la liste de la planche. */
const reps = (...l) => Object.fromEntries(l.flat().map((n, i) => [n, String(i + 1)]));

const P013 = { ...B, serie: 'B', lien: true, refs: reps(NOMS.surface, 'ressort', 'frein', NOMS.fin), buteesUnies: true, spirale: true, baseFendue: true, soupFendue: true, spires: [8, 4], teintes: { res: 'vertRessort', axe: 'acierFonce', palier: 'acierFonce', gb: 'usine', gp: 'acier', grais: 'laiton' } };
const P025 = { ...N, serie: 'N', lien: true, refs: reps(NOMS.surface, 'suspension', 'ressort', 'frein', NOMS.fin), spires: [12, 5], teintes: {} };
const P042 = {
  ...H, h: mince.H, serie: 'H', lien: true, encoche: 'carre', butees: [2, 1], spirale: true, spires: [5, 5], teintes: {},
  refs: { ...reps(NOMS.surface, 'suspension', 'ressort', 'frein', NOMS.fin), gLance: '2', rLance: '3', plongeur: '4', gPivot: '13', haut: '14' },
};
const P053 = {
  ...P, h: mince.H, serie: 'P', lien: true, encoche: 'carre', g9: po(0.25, 2.75), spirale: true, spires: [4, 3],
  refs: reps(NOMS.sout, 'gBas', 'vis', 'rondCliq', 'rCliquet', 'biellette', 'cliquet', 'gPivot', 'haut', 'piston', 'epaulement', 'bague', 'rInd', 'corpsBas', 'nord', 'ecrou', 'axe', 'rondelle', 'clapet', 'conique', 'butee', 'palier', 'graisseur', 'ressort', 'rondFine', 'frein', 'douille', 'bille2', 'soupape', 'gSoupape', 'chapeau'),
  teintes: { axe: 'acierFonce', cliq: 'acierFonce', biel: 'acierFonce', gp: 'acierFonce' },
};
const argent = { haut: 'usine', axe: 'usine' };
// etage : collet du siège, longueur d'un joint, longueur du raccord, rayon du fût du siège (mm)
const P072 = { ...B, h: mince.B, serie: 'B', lien: true, sout: true, etage: [11, 22, 74, 12.4], g9: po(0.25, 1.625), gp: po(0.25, 1.38), spirale: true, trou2: true, soupFendue: true, spires: [8, 4.5], teintes: { ...argent, res: 'rougeJoint' }, refs: reps(NOMS.sout, 'vis', 'gBas', NOMS.sout2, 'ressort', 'frein', NOMS.fin) };
const P081 = { ...N, h: { ...mince.N, fin: 276 }, serie: 'N', lien: true, sout: true, etage: [13, 29, 88, 17], g9: po(0.5, 1.5), trou2: true, spires: [11, 5], teintes: argent, refs: reps(NOMS.sout, 'vis', 'gBas', NOMS.sout2, 'ressort', 'frein', NOMS.fin) };
const P090 = { ...H, h: mince.H, serie: 'H', lien: true, sout: true, etage: [15, 30, 82, 20], g9: po(0.25, 2.75), butees: [2, 1], spirale: true, spires: [4, 5], encoche: 'carre', trou2: false, teintes: argent, refs: reps(NOMS.sout, 'vis', 'gBas', NOMS.sout2, 'suspension', 'ressort', 'frein', NOMS.fin) };

export default Object.fromEntries(Object.entries({ P013, P025, P042, P053, P072, P081, P090 }).map(([id, c]) => [id, (api) => teteOwl(api, c)]));
