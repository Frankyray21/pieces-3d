import * as heads from './heads.js';
import * as overshots from './overshots.js';
import * as swivels from './swivels.js';
import * as tools from './tools.js';
import * as barrels from './barrels.js';
import { P002 } from './showcase.js';
import { enAcier } from './matieres.js';

// Catalogue Epiroc « Core Drilling Tools — In-The-Hole » : builders 3D par
// page du catalogue (voir src/viewer/assembly.js). Les pages sans builder
// s'affichent avec leurs dessins.
const pages = (mod) => Object.fromEntries(Object.entries(mod).filter(([k]) => /^P\d{3}/.test(k)));

// Pages à suffixe (P094-NH, P094-LI : trois outils sur la même page) : objet extra.
const tout = { ...pages(heads), ...pages(overshots), ...pages(swivels), ...pages(tools), ...tools.extra, ...pages(barrels), P002 };
export default Object.fromEntries(Object.entries(tout).map(([k, f]) => [k, enAcier(f)]));
