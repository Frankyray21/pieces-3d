// Stabilisateurs et graissage centralisé (DU311 refaites à neuf). Voir RELEVE.md.
import { P332, P194, P316, P324, P318, P320, P322 } from './jambes.js';
import { P318 as P318T, P320 as P320T } from './graisse.js';
import { P196, P410 } from './lignes.js';
export const tvk = { P332, P318: P318T, P320: P320T };
export const std = { P194, P196, P316, P318, P320, P322, P324, P410 };
