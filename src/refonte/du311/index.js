// Sandvik DU311-TVK sur chenilles refaite à neuf d'après son manuel. Un dossier par famille d'assemblages dans ../_du311/ (CONTRAT.md).
import { tvk as f_tete } from '../_du311/tete/index.js';
import { tvk as f_mat_tvk } from '../_du311/mat-tvk/index.js';
import { tvk as f_centreur } from '../_du311/centreur/index.js';
import { tvk as f_bras_tvk } from '../_du311/bras-tvk/index.js';
import { tvk as f_glissiere } from '../_du311/glissiere/index.js';
import { tvk as f_stabil } from '../_du311/stabil/index.js';
import { tvk as f_eau_air } from '../_du311/eau-air/index.js';
import { tvk as f_soupapes } from '../_du311/soupapes/index.js';
import { tvk as f_moteur_tvk } from '../_du311/moteur-tvk/index.js';
import { tvk as f_leroi } from '../_du311/leroi/index.js';
import { tvk as f_air_tvk } from '../_du311/air-tvk/index.js';
import { tvk as f_porteur_tvk } from '../_du311/porteur-tvk/index.js';
import { tvk as f_annexes_tvk } from '../_du311/annexes-tvk/index.js';
import { tvk as f_options } from '../_du311/options/index.js';
import { tvk as f_avance_tvk } from '../_du311/avance-tvk/index.js';
import { tvk as f_chassis_tvk } from '../_du311/chassis-tvk/index.js';

export default { ...f_tete, ...f_mat_tvk, ...f_centreur, ...f_bras_tvk, ...f_glissiere, ...f_stabil, ...f_eau_air, ...f_soupapes, ...f_moteur_tvk, ...f_leroi, ...f_air_tvk, ...f_porteur_tvk, ...f_annexes_tvk, ...f_options, ...f_avance_tvk, ...f_chassis_tvk };
export const refonte = {
  date: '2026-12-22',
  sources: "Manuel de pièces DU311-TVK 10680 (feuilles P010 à P414) ; photos du manuel d'utilisation DU311",
  usure: { vue: 'P010', options: { neuve: true, poussiere: 0.5 } },
};
