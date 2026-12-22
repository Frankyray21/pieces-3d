// Sandvik DU311 sur roues refaite à neuf d'après son manuel. Un dossier par famille d'assemblages dans ../_du311/ (CONTRAT.md).
import { std as f_tete } from '../_du311/tete/index.js';
import { std as f_mat_tvk } from '../_du311/mat-tvk/index.js';
import { std as f_centreur } from '../_du311/centreur/index.js';
import { std as f_bras_tvk } from '../_du311/bras-tvk/index.js';
import { std as f_mat_std } from '../_du311/mat-std/index.js';
import { std as f_carrousel } from '../_du311/carrousel/index.js';
import { std as f_glissiere } from '../_du311/glissiere/index.js';
import { std as f_stabil } from '../_du311/stabil/index.js';
import { std as f_eau_air } from '../_du311/eau-air/index.js';
import { std as f_soupapes } from '../_du311/soupapes/index.js';
import { std as f_leroi } from '../_du311/leroi/index.js';
import { std as f_air_tvk } from '../_du311/air-tvk/index.js';
import { std as f_porteur_tvk } from '../_du311/porteur-tvk/index.js';
import { std as f_annexes_tvk } from '../_du311/annexes-tvk/index.js';
import { std as f_options } from '../_du311/options/index.js';
import { std as f_porteur_std } from '../_du311/porteur-std/index.js';
import { std as f_moteur_std } from '../_du311/moteur-std/index.js';
import { std as f_capots_std } from '../_du311/capots-std/index.js';
import { std as f_cabine_std } from '../_du311/cabine-std/index.js';
import { std as f_avant_std } from '../_du311/avant-std/index.js';
import { std as f_air_std } from '../_du311/air-std/index.js';
import { std as f_avance_std } from '../_du311/avance-std/index.js';
import { std as f_chassis_std } from '../_du311/chassis-std/index.js';

export default { ...f_tete, ...f_mat_tvk, ...f_centreur, ...f_bras_tvk, ...f_mat_std, ...f_carrousel, ...f_glissiere, ...f_stabil, ...f_eau_air, ...f_soupapes, ...f_leroi, ...f_air_tvk, ...f_porteur_tvk, ...f_annexes_tvk, ...f_options, ...f_porteur_std, ...f_moteur_std, ...f_capots_std, ...f_cabine_std, ...f_avant_std, ...f_air_std, ...f_avance_std, ...f_chassis_std };
export const refonte = {
  date: '2026-12-22',
  sources: "Manuel de pièces DU311 10703 (feuilles P010 à P488) ; photos et dessins du manuel d'utilisation DU311",
  usure: { vue: 'P010', options: { neuve: true, poussiere: 0.5 } },
};
