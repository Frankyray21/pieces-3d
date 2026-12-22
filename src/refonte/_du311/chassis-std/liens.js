// Boyaux du châssis et de la machine de la DU311 sur roues : { id, a, b, t (grosseur JIC), c (circuit), ou, rep, src, sur, raison }.
// Même format que chassis-tvk/liens.js. « sur » : 'lu' = les deux bouts sont lus sur un schéma du manuel ; 'déduit' = au moins un bout ou un
// passage est supposé, « raison » dit pourquoi. « rep » : numéro du boyau sur la liste de plomberie CX031235 (P506 à P510) ; « 82+33 » = deux
// boyaux mis bout à bout. Prises : « feuille.nom » ; « /1 », « /2 » : sorties d'un té de TES ou d'un nœud de NOEUDS. Lecture, zones et doutes : SCHEMA.md.
// Contrôle : node src/refonte/_du311/outils/verifier-liens-std.mjs
export const RB = { 4: 0.007, 6: 0.009, 8: 0.011, 12: 0.015, 16: 0.019, 20: 0.024, 24: 0.028, 32: 0.034, 40: 0.041 };
export const CIRCUITS = {
  asp: 'Hydraulique : aspiration', p100: 'Hydraulique : pression, pompe 100 cc', p74: 'Hydraulique : pression, pompe 74 cc (avance)', p60: 'Hydraulique : pression, pompe 60 cc (diesel)',
  ret: 'Hydraulique : retour au réservoir', dr: 'Hydraulique : drains', ls: 'Hydraulique : pilotage (LS)', trans: 'Translation', vent: 'Ventilateur du refroidisseur', dir: 'Direction', frein: 'Freins et accumulateurs',
  stab: 'Stabilisateurs de la machine', toit: 'Levage du toit', dev: 'Dévidoir de câble', rot: 'Rotation de la tête', av: 'Avance', mors: 'Mors, cales et centreurs', car: 'Carrousel', sting: 'Stabilisateurs du mât (stingers)',
  gli: 'Glissière : coulissement, pivot, bascule', ext: "Extension de l'avance", act: "Vanne d'air de forage (actionneur)", pe: 'Pompe à eau (moteur hydraulique)',
  air: 'Air haute pression', airp: 'Air de commande', eau: 'Eau', gr: 'Graisse', mes: 'Mesure (capteurs et manomètres)',
};
/** Tés tournants vissés sur un orifice : [prise, grosseur, directions (null : à choisir au montage), nue]. */
export const TES = [
  ['P292.soupape_1', 6, null], ['P292.soupape_2', 6, null], ['P246.distributeur_A2', 6, null], ['P246.distributeur_B2', 6, null], ['P292.colT_clapets', 6, null],
  ['P278.toit_ar_fond', 6, null, true], ['P278.toit_ar_tige', 6, null, true], // P508
  ['P200.V2', 6, null], ['P168.bascD_fond', 6, null], ['P168.bascD_tige', 6, null], // déduits
];
/** Tés flottants en ligne (P510), près du dos de P234 : place proposée dans le repère de la machine, à ajuster au montage. Sorties /1, /2, /3. */
export const NOEUDS = {
  n_charge: { t: 6, p: [-0.42, 0.98, 0.55], dirs: [[0, 1, 0], [-1, 0, 0], [1, 0, 0]] }, n_transmission: { t: 6, p: [-0.54, 0.98, 0.55], dirs: [[0, 1, 0], [1, 0, 0], [0, -1, 0]] },
  n_parc_ar: { t: 6, p: [-0.66, 0.98, 0.55], dirs: [[0, 1, 0], [-1, 0, 0], [0, -1, 0]] }, n_parc_av: { t: 6, p: [-0.78, 0.98, 0.55], dirs: [[0, 1, 0], [1, 0, 0], [0, -1, 0]] },
  n_service_ar: { t: 6, p: [-0.60, 0.90, 0.55], dirs: [[0, 1, 0], [-1, 0, 0], [0, -1, 0]] },
};
export const LIENS = [];
const L = (c, src, sur = 'lu', raison = '') => (a, b, t, rep = '', o = {}) => LIENS.push({ id: `${a}>${b}`, a, b, t, c, ou: 'c', src, sur, ...(raison && { raison }), ...(rep && { rep }), ...o });
const D = 'déduit', paire = (f, a, b, t, rep, o) => { f(a[0], b[0], t, rep, o); f(a[1], b[1], t, rep, o); };

// ================================================================ porteur : P506 (feuille 1)
let l = L('asp', 'P506'); l('P278.collecteur_pompe_60cc', 'P246.aspiration', 32, '32-47'); l('P278.collecteur_pompe_charge', 'P246.pompe90_S', 20, '114'); l('P278.collecteur_pompe_ventilateur', 'P246.pompeEng_S', 16, '112');
l = L('p60', 'P506'); l('P246.pompe60_P', 'P246.filtre2_E', 12, '116'); l('P246.filtre2_S', 'P292.colP_filtre', 12, '91'); l('P246.filtre2_a', 'P326.equerre_ar_pression_avance', 12, '101'); l('P292.colP_cloison', 'P326.equerre_ar_pression', 12, '95');
l = L('trans', 'P506'); l('P246.pompe90_Fe', 'P246.filtre1_E', 12, '90'); l('P246.filtre1_S', 'P246.pompe90_Fa', 12, '117');
l('P246.pompe90_MA', 'P234.bloc_pression_8', 6, '71'); l('P246.pompe90_MB', 'P234.bloc_pression_7', 6, '70'); l('P246.pompe90_piloteX1', 'P292.moteur_pilote', 6, '69'); l('P246.pompe90_piloteX2', 'P292.moteur_regulation', 6, '65');
l = L('vent', 'P506'); l('P246.pompeEng_P', 'P292.ventilateur_1', 12, '92'); l('P292.ventilateur_2', 'P292.colT_ventilateur', 12, '97'); l('P292.ventilateur_3', 'P246.ventilateur_S', 12, '94'); l('P292.ventilateur_4', 'P246.ventilateur_E', 12, '94'); l('P246.ventilateur_D', 'P292.colT_clapets/2', 6, '42');
l = L('dr', 'P506'); l('P246.pompe90_T2', 'P278.collecteur_drain_pompe', 16, '107'); l('P246.pompe60_drain', 'P278.collecteur_drain_pompe_60cc', 16, '105'); l('P292.moteur_drain', 'P278.collecteur_drain_moteur', 16, '106'); l('P278.collecteur_drain_accu_frein', 'P234.frein_accu', 12, '93');
l = L('ret', 'P506'); l('P292.colT_refroidisseur', 'P240.pivot_haut', 16, '104'); l('P240.radiateur_haut', 'P270.entree', 16, '111'); l('P240.pivot_bas', 'P246.retour_E', 16, '109'); l('P246.retour_S', 'P278.collecteur_retour_filtre', 16, '16-54/64'); l('P292.colT_cloison', 'P326.equerre_ar_retour', 16, '108'); l('P278.collecteur_reservoir', 'P326.equerre_ar_reservoirs', 16, '110'); l('P278.collecteur_desaeration', 'P326.equerre_ar_desaeration', 6, '51');
l = L('ret', 'P506', D, 'le tube 37 de P240 est lu, pas le numéro du bout qui le relie au refroidisseur'); l('P270.sortie', 'P240.tube_bas', 16);
// articulation : même nom des deux côtés (P326, tableau des seize noms)
for (const [c, n, t, rep] of [['ls', 'ev3_pompe100', 6, '25'], ['ls', 'lx_ls', 6, '25'], ['ls', 'ev2_ev1', 6, '25'], ['airp', 'air_mine', 6, '25'], ['ret', 'desaeration', 6, '25'], ['frein', 'frein_service', 6, '25'], ['frein', 'frein_stationnement', 6, '25'], ['frein', 'frein_transmission', 6, '25'],
  ['p74', 'pression_avance', 12, '100'], ['p100', 'pression', 12, '89'], ['eau', 'eau', 16, '113'], ['ret', 'retour', 16, '102'], ['ret', 'reservoirs', 16, '102']]) L(c, 'P506, P326')(`P326.equerre_av_${n}`, `P326.cloison_ar_${n}`, t, rep, { articulation: true, ...(/^(desaeration|reservoirs)$/.test(n) ? { deja: 'P326 (retraces.js)' } : {}) });

// ================================================================ porteur : P508 (feuille 2)
l = L('dir', 'P508'); l('P246.distributeur_A1', 'P292.soupape_g_droit', 6, '67'); l('P246.distributeur_B1', 'P292.soupape_d_droit', 6, '66'); l('P292.soupape_g_cote', 'P292.soupape_d_cote', 6, '20');
l('P292.soupape_1/1', 'P292.direction_g_fond', 6, '21'); l('P292.soupape_1/2', 'P292.direction_d_tige', 6, '64'); l('P292.soupape_2/1', 'P292.direction_d_fond', 6, '21'); l('P292.soupape_2/2', 'P292.direction_g_tige', 6, '64');
l = L('p60', 'P508'); l('P292.colP_distributeur', 'P246.distributeur_P', 12, '98'); l = L('ret', 'P508'); l('P246.distributeur_T', 'P292.colT_distributeur', 12, '96');
l = L('stab', 'P508', D, 'sections et tés lus ; A = sortie de tige supposé'); l('P246.distributeur_A2/1', 'P292.stab_g_sortie', 6, '38'); l('P246.distributeur_A2/2', 'P292.stab_d_sortie', 6, '72'); l('P246.distributeur_B2/1', 'P292.stab_g_rentree', 6, '39'); l('P246.distributeur_B2/2', 'P292.stab_d_rentree', 6, '71');
l = L('toit', 'P508', D, 'boyaux et tés lus ; lequel des deux vérins porte les tés est supposé'); l('P246.distributeur_A5', 'P278.toit_ar_fond/1', 6, '54+88'); l('P278.toit_ar_fond/2', 'P278.toit_av_fond', 6, '18'); l('P246.distributeur_B5', 'P278.toit_ar_tige/1', 6, '53+88'); l('P278.toit_ar_tige/2', 'P278.toit_av_tige', 6, '18');
l = L('dev', 'P498', D, 'P508 montre la section 4 bouchonnée ; P498 la mène au moteur du dévidoir ; sens A/B supposé'); l('P246.distributeur_A4', 'P416.devidoir_A', 6); l('P246.distributeur_B4', 'P416.devidoir_B', 6);
l = L('frein', 'P508'); l('P326.cloison_av_frein_service', 'P292.essieu_av_service_a', 6, '46'); l('P292.essieu_av_service_b', 'P292.essieu_av_service_x', 6, '55'); l('P326.cloison_av_frein_stationnement', 'P292.essieu_av_stationnement_a', 6, '45'); l('P292.essieu_av_stationnement_b', 'P292.essieu_av_stationnement_x', 6, '56'); l('P326.cloison_av_frein_transmission', 'P292.frein_stationnement', 6, '28');
l('n_service_ar/2', 'P292.essieu_ar_service_a', 6, '29'); l('P292.essieu_ar_service_b', 'P292.essieu_ar_service_x', 6, '58'); l('n_parc_ar/2', 'P292.essieu_ar_stationnement_a', 6, '29'); l('P292.essieu_ar_stationnement_b', 'P292.essieu_ar_stationnement_x', 6, '57');

// ================================================================ porteur : P510 (feuille 3), compartiment P234
l = L('frein', 'P510'); l('P234.ev3_2', 'P234.frein_3', 6, '49'); l('P234.ev2_2', 'P234.frein_4', 6, '49'); l('P234.ev1_2', 'P234.frein_2', 6, '49'); l('P234.frein_1', 'P246.translation_P3', 6, '48');
l('P234.ev3_1', 'P234.bloc_pression_6', 6, '59'); l('P234.ev2_1', 'P234.bloc_pression_5', 6, '60'); l('P234.ev1_1', 'P234.bloc_pression_4', 6, '61');
l('P234.ev3_1b', 'n_transmission/1', 6, '24'); l('n_transmission/2', 'P326.equerre_ar_frein_transmission', 6, '35'); l('P234.ev2_1b', 'n_parc_ar/1', 6, '24'); l('P234.ev1_1b', 'n_parc_av/1', 6, '24'); l('n_parc_av/2', 'P326.equerre_ar_frein_stationnement', 6, '35');
l('P234.ev3_3', 'P234.ev2_3', 6, '56'); l('P234.ev2_3b', 'P234.ev1_3', 6, '56'); l('P234.ev1_3b', 'P246.translation_P1', 6, '77+68');
l('P234.ev5_2', 'n_service_ar/1', 6, '50'); l('n_service_ar/3', 'P278.valve_BR1', 6, '24+79'); l('P278.valve_BR2', 'P326.equerre_ar_frein_service', 6, '78+31');
l('P278.valve_BS1', 'P234.bloc_pression_2', 6, '75+27+80'); l('P278.valve_BS2', 'P234.bloc_pression_1', 6, '76+27+85'); l('P292.colP_vanneFrein', 'P278.valve_P', 12, '99+90'); l('P278.valve_T', 'P292.colT_vanneFrein', 8, '115'); l('P278.valve_S3', 'P246.translation_P2', 6, '44');
l('P234.accu_2_cote', 'P234.navette3_a', 6, '60'); l('P234.accu_1_cote', 'P234.navette3_b', 6, '58'); l('P234.vanne_av', 'P292.colT_accumulateurs', 6, '63+75');
l = L('frein', 'P510', D, "boyaux lus ; quel accumulateur (avant ou arrière) est le plus près du dos n'est pas marqué"); l('P278.valve_S1', 'P234.accu_2_haut', 6, '82+33'); l('P278.valve_S2', 'P234.accu_1_haut', 6, '82+33');
l = L('trans', 'P510, P506'); l('P234.bloc_pression_3', 'n_charge/1', 6, '26'); l('n_charge/2', 'P246.pompe90_G', 6, '68'); l('P246.pompe90_PS', 'P234.ev4_1', 6, '65+84'); l('P246.pompe90_Z', 'P234.ev5_1', 6, '40+84');
l('P234.ev5_3', 'P234.clapet_p2', 6, '20'); l('P234.ev4_3', 'P234.clapet_p1', 6, '20'); l('P234.clapet_p2b', 'P234.ev6_3', 6, '61'); l('P234.ev6_3b', 'P292.colT_clapets/1', 6, '32'); l('P292.colP_pilote', 'P246.translation_PILOTE', 6, '47'); l('P246.translation_DRAIN', 'P292.colT_drainTranslation', 6, '43');
l = L('ls', 'P510'); l('P234.ev6_2', 'P246.pompe60_LS', 6, '79+52'); l('P234.navette1_a', 'P234.ev7_2', 6, '19'); l('P234.navette1_b', 'P326.equerre_ar_ev2_ev1', 6, '86+39'); l('P234.ev7_3', 'P326.equerre_ar_ev3_pompe100', 6, '81+37'); l('P234.navette2_a', 'P246.distributeur_LS', 6, '81+38'); l('P234.navette2_b', 'P278.valve_X', 6, '87+23+74');
L('ls', 'P506')('P246.distributeur_LX', 'P326.equerre_ar_lx_ls', 6, '41');
l = L('mes', 'P510'); l('P292.colP_mano', 'P278.mano_1', 4, '5+17'); l('n_charge/3', 'P278.mano_2', 4, '5+16', { reduit: 6 }); l('P278.valve_S2_mano', 'P278.mano_3', 4, '2+15'); l('P278.valve_S1_mano', 'P278.mano_4', 4, '1+14'); l('P278.valve_BR1_mano', 'P278.mano_5', 4, '3+13'); l('P278.valve_BR2_mano', 'P278.mano_6', 4, '4+12');
l('n_parc_ar/3', 'P278.mano_7', 4, '5+11', { reduit: 6 }); l('n_parc_av/3', 'P278.mano_8', 4, '8+10', { reduit: 6 }); l('n_transmission/3', 'P278.mano_9', 4, '8+9', { reduit: 6 });

// ================================================================ avant : pompes, filtres, collecteurs (P498 ; P500 est blanche)
l = L('asp', 'P498'); l('P350.aspiration_haut', 'P380.aspiration_74', 32); l('P350.aspiration_bas', 'P380.aspiration_100', 40);
l = L('p100', 'P498'); l('P376.sortie100', 'P368.entree_ar', 16); l('P368.sortie_ar', 'P364.P_arrivee', 16); l('P368.sortie_ar_12', 'P326.cloison_av_pression', 12);
l = L('p100', 'P364, P398, P402, P140', D, 'suite sur P500, blanche ; grosseur et côté des orifices'); l('P364.P_12', 'P402.P', 12); l('P364.P_haut', 'P398.P', 12);
l = L('p74', 'P498'); l('P376.sortie74', 'P368.entree_av', 16); l('P368.sortie_av2', 'P326.cloison_av_pression_avance', 12);
l = L('p74', 'P498', D, "P498 mène ce #12 au bloc d'avance de la feuille 2, blanche"); l('P368.sortie_av', 'P394.P', 12);
l = L('ls', 'P498'); l('P380.ls_100', 'P326.cloison_av_ev3_pompe100', 6); l('P380.ls_74', 'P362.3', 6); l('P362.1', 'P326.cloison_av_ev2_ev1', 6);
l = L('ls', 'P396 à P408', D, 'P500 blanche : seul appariement qui sert tous les orifices LS une fois'); l('P408.2', 'P362.2', 6); l('P394.LS', 'P408.1', 6); l('P402.LS2', 'P408.3', 6); l('P402.LS1', 'P326.cloison_av_lx_ls', 6); l('P398.LS', 'P402.LX', 6);
l = L('ret', 'P366, P398, P402, P394', D, 'suite sur P500, blanche ; grosseur et côté des orifices'); l('P398.T', 'P366.T_haut', 12); l('P402.T', 'P366.T_12a', 12); l('P394.T', 'P366.T_12b', 12);
l = L('ret', 'P498'); l('P366.T_depart', 'P392.huile_av', 16); l('P392.huile_ar', 'P326.cloison_av_retour', 16);
l = L('dr', 'P498, P326', D, "départs lus ; l'orifice du réservoir est choisi par grosseur"); l('P380.drain_100', 'P326.retour_16_m', 16); l('P380.drain_74', 'P326.retour_12_d', 12);
l = L('dr', 'P366, P326', D, 'aucun schéma lisible ; orifice n° 6 libre le plus proche'); l('P202.CD', 'P366.T_6', 6); l('P338.drain', 'P326.prelevement_d', 6);

// ================================================================ avant : bancs vers la machine, la glissière et le mât (P168 : passe-cloisons pcG, pcD)
/** Du châssis au mât par un passe-cloison de P168 : côté arrière puis côté avant. t2 : grosseur côté mât si le 8 est réduit à 6. */
const pc = (c, src, raison) => (a, n, b, t, t2 = t) => { L(c, src, D, raison)(a, `P168.pc${n}ar`, t); L(c, src, D, raison)(`P168.pc${n}av`, b, t2, '', { ou: 'm' }); };
const RP = 'section et rôle lus ; passe-cloison choisi par grosseur, le manuel ne le dit pas';
l = L('rot', 'P406, P204'); l('P402.A1', 'P202.A', 12); l('P402.B1', 'P202.B', 12);
let m = pc('rot', 'P204', RP); m('P202.MA', 'D3', 'P028.rotation_A', 12); m('P202.MB', 'D4', 'P028.rotation_B', 12);
L('ls', 'P406, P204', D, 'P204 décharge la ligne A : LSA1 ; le té vers LSB1 ne figure dans aucune liste')('P402.LSA1', 'P202.LSAB2', 6);
l = L('av', 'P396, P204'); l('P394.A1', 'P202.AC1', 12); l('P394.B1', 'P202.BC2', 12); l = L('ls', 'P396, P204, P202'); l('P394.LSA1', 'P202.LSAB1', 6); l('P394.LSB1', 'P202.LSAB1b', 6);
m = pc('av', 'P204', "retenue sur C2, donc C2 = montée et C1 = poussée ; passe-cloison choisi par grosseur"); m('P202.C2', 'G3', 'P028.avance_A', 12); m('P202.C1', 'G4', 'P028.avance_B', 12);
l = L('pe', 'P406', D, 'section 2 « water pump » lue ; sens A/B supposé'); paire(l, ['P402.A2', 'P402.B2'], ['P338.moteurA', 'P338.moteurB'], 8);
l = L('mors', 'P406, P390', D, 'section 3 « breakout » lue ; raccords rapides en attente, vérin en option'); paire(l, ['P402.A3', 'P402.B3'], ['P390.male1', 'P390.femelle2'], 8);
m = pc('mors', 'P406', RP); m('P402.A4', 'D5', 'P028.cales_1', 8, 6); m('P402.B4', 'D6', 'P028.cales_2', 8, 6); m('P402.A5', 'D7', 'P028.centreur_PA', 8, 6); m('P402.B5', 'G5', 'P028.centreur_PB', 8, 6);
m = pc('act', 'P406', 'section 6 « air on/off » lue ; A = ouvrir supposé ; six 8 à réducteur 6 sur P168'); m('P402.A6', 'G6', 'P188.ouvrir', 8, 6); m('P402.B6', 'G7', 'P188.fermer', 8, 6);
l = L('stab', 'P400', D, 'sections 1 et 2 lues ; A = sortie de tige supposé'); paire(l, ['P398.A1', 'P398.B1'], ['P194.E gauche', 'P194.R gauche'], 6); paire(l, ['P398.A2', 'P398.B2'], ['P194.E droit', 'P194.R droit'], 6);
l = L('ext', 'P400, P200', D, 'section 3 lue ; clapet P200 à une seule sortie C : la ligne B le pilote et continue vers la tige par un té supposé'); l('P398.A3', 'P200.V1', 6); l('P398.B3', 'P200.V2/1', 6); m = pc('ext', 'P400, P200', 'voir la section 3 ; passe-cloison choisi par grosseur'); m('P200.C', 'D2', 'P156.fond', 6); m('P200.V2/2', 'D8', 'P156.tige', 6);
m = pc('gli', 'P400', 'sections 4 et 5 lues ; orifices du bas comme sur la version à chenilles ; sens A/B supposé'); m('P398.A4', 'G14', 'P168.act_basG1', 6); m('P398.B4', 'G15', 'P168.act_basD1', 6); m('P398.A5', 'G16', 'P168.coul_bas_sortie', 6); m('P398.B5', 'D1', 'P168.coul_bas_rentree', 6);
l = L('gli', 'P178', D, 'deux vérins de coulissement en parallèle, comme sur la version à chenilles'); paire(l, ['P178B.sortie1', 'P178B.rentree1'], ['P178H.sortie1', 'P178H.rentree1'], 6);
l = L('gli', 'P400', D, 'section 6 « dump » lue ; A = fond et tés entre les deux vérins supposés'); paire(l, ['P398.A6', 'P398.B6'], ['P168.bascD_fond/1', 'P168.bascD_tige/1'], 6); paire(l, ['P168.bascD_fond/2', 'P168.bascD_tige/2'], ['P168.bascG_fond', 'P168.bascG_tige'], 6);
m = pc('sting', 'P400', 'sections 7 à 10 lues (gauche haut, gauche bas, droit haut, droit bas) ; A = sortie et 1 = haut supposés');
[['A7', 'G1', 'stingerG_E1'], ['B7', 'G2', 'stingerG_R1'], ['A8', 'G8', 'stingerG_E2'], ['B8', 'G9', 'stingerG_R2'], ['A9', 'G10', 'stingerD_E1'], ['B9', 'G11', 'stingerD_R1'], ['A10', 'G12', 'stingerD_E2'], ['B10', 'G13', 'stingerD_R2']].forEach(([a, n, b]) => m(`P398.${a}`, n, `P028.${b}`, 6));
l = L('car', 'P364, P366, P140', D, 'seuls orifices n° 8 des collecteurs, seuls orifices n° 8 du banc du carrousel ; boyaux directs'); l('P364.P_8', 'P028.carrousel_P', 8, '', { ou: 'm' }); l('P028.carrousel_T', 'P366.T_8', 8, '', { ou: 'm' });
m = pc('ls', 'P140, P398', 'le LS du carrousel entre par LX du banc de mise en place, comme sur la version à chenilles ; passe-cloison supposé'); m('P398.LX', 'D11', 'P028.carrousel_LS', 6);
m = pc('dr', 'P144, P326', 'T du bloc de séquence lu ; arrivée au réservoir et passe-cloison supposés'); m('P326.prelevement_g', 'D12', 'P028.carrousel_drain', 6);

// ================================================================ air, eau, graisse (P492)
l = L('air', 'P492'); l('P416.air_comprime', 'P292.tuyau_ar_arriere', 32, '', { deja: 'P430 rep. 3' }); l('P292.tuyau_ar_avant', 'P292.tuyau_av_arriere', 32, 'P208-37', { articulation: true }); l('P292.tuyau_av_avant', 'P188.entreeAir', 32, 'P188-15', { deja: 'P188 rep. 15' }); l('P188.sortieForage', 'P028.air', 24, 'P020-3', { ou: 'm' });
l = L('airp', 'P492'); l('P326.cloison_av_air_mine', 'P356.air_arrivee', 6); l('P356.air_regle', 'P356.ev_te', 6); l('P356.ev_te2', 'P352.P', 6);
l = L('airp', 'P492', D, "vérin de la pompe lu ; quel côté reçoit A n'est pas marqué"); paire(l, ['P356.ev_a', 'P356.ev_b'], ['P356.pompe_air', 'P356.pompe_air2'], 6);
m = pc('airp', 'P492', 'départ et arrivée lus (piston cannelé) ; passe-cloison supposé'); m('P352.A', 'D9', 'P028.piston_air', 6);
l = L('gr', 'P492'); l('P356.graisse', 'P356.injecteur_graisse', 6); m = pc('gr', 'P492', 'injecteur vers clapet 50 du mât lu ; sortie = coude du haut, passe-cloison supposé'); m('P356.injecteur_air', 'D10', 'P028.graisse', 6);
l = L('eau', 'P492'); l('P416.eau_vers_avant', 'P326.equerre_ar_eau', 16); l('P326.cloison_av_eau', 'P392.eau_arriere', 16); l('P392.eau_sortie', 'P338.entreeEau', 16); l('P338.retourMine', 'P392.eau_8', 8); l('P338.refoulement', 'P028.eau', 8, '', { ou: 'm' });

// ================================================================ mesures : blocs de capteurs P382 et panneau P348
l = L('mes', 'P492'); l('P338.mano', 'P348.eau', 6); l('P392.eau_6', 'P382.eauMine', 6); l('P188.pressionForage', 'P382.airForage', 6);
l = L('mes', 'P204, P382, P348', D, 'orifice du bloc P204 lu (P1, P3 : A de rotation ; P5 : C2 ; P6 : C1) ; correspondance avec P382 par le nom'); l('P202.P1', 'P382.rotation1', 6); l('P202.P3', 'P382.rotation2', 6); l('P202.P5', 'P382.retenue', 6); l('P202.P6', 'P382.avance', 6);
l = L('mes', 'P382, P348', D, 'noms des cadrans lus ; départ choisi par le nom'); l('P382.retenue2', 'P348.retenue', 6); l('P382.avance2', 'P348.abaissement', 6); l('P382.rotationMano', 'P348.rotation', 6); l('P402.jauge', 'P348.pression', 6); l('P394.jauge', 'P348.avance', 6);

/** Boyaux dont un bout est bouchonné ou dont l'arrivée n'existe pas en 3D : [prise, grosseur, rep, longueur, source, note]. */
export const BOUTS_LIBRES = [
  ['P278.bascule_fond', 6, '22', '23 po', 'P508', 'bout libre bouchonné, lu sur la feuille'], ['P278.bascule_tige', 6, '22', '23 po', 'P508', 'bout libre bouchonné, lu sur la feuille'],
  ['P326.equerre_ar_air_mine', 6, 'HA6-127.75', '127,75 po', 'P510, P492', "vient de l'air de mine en amont de la vanne 66 ; aucun orifice libre sur P430"],
];
/** Orifices qui restent sans boyau : [prise ou famille, état ('bouchonné', 'non montré', 'inconnu', 'dans la feuille'), raison]. */
export const SANS_BOYAU = [
  ['P378.P', 'inconnu', 'P364 a déjà ses trois sorties prises'], ['P378.T', 'inconnu', 'P366 a déjà ses retours pris'], ['P378.LS', 'inconnu', 'suite sur P500, blanche ; faces avant bouchonnées'],
  ['P402.LSB1', 'inconnu', 'devrait rejoindre LSAB2 par un té absent des listes'], ['P382.reservoir', 'non montré', 'P492 : prise sur le tuyau de 2 po avant, non dessinée'], ['P382.rotation1b', 'inconnu', 'seconde sortie du té, non expliquée'],
  ['P398.jauge', 'bouchonné', 'orifice nu dans la liste de P398 : aucun raccord'], ['P356.ev_p', 'inconnu', "échappement de l'électrovanne sur P492 ; un raccord y figure pourtant"], ['P352.E', 'bouchonné', "échappement à l'air libre, lu sur P492"],
  ['P390.femelle1', 'non montré', 'vérin de déblocage en option'], ['P390.male2', 'non montré', 'vérin de déblocage en option'],
  ['P326.retour_12_g', 'inconnu', 'suite sur P500, blanche'], ['P326.retour_16_g', 'inconnu', 'suite sur P500, blanche'], ['P326.drain_d', 'non montré', 'vidange du réservoir'], ['P326.drain_g', 'non montré', 'vidange du réservoir'],
  ['P326.*_feu_*', 'non montré', "extinction d'incendie, hors des schémas hydrauliques (P016)"], ['P326.cloison_av_desaeration', 'dans la feuille', 'boyau 62 déjà modélisé dans P326'], ['P326.cloison_av_reservoirs', 'dans la feuille', 'boyau 103 déjà modélisé dans P326'], ['P326.desaeration', 'dans la feuille', 'boyau 62'], ['P326.reservoirs', 'dans la feuille', 'boyau 103'],
  ['P168.act_haut*, act_basG2, act_basD2', 'non montré', 'huit coudes sur l’actionneur, deux lignes au schéma ; liaisons rigides supposées'], ['P168.coul_haut*', 'dans la feuille', 'repris par P178H'], ['P168.pcD13 à pcD17', 'inconnu', 'passe-cloisons en trop'],
  ['P188.airAuxiliaire', 'bouchonné', 'entrée de surpresseur auxiliaire, X sur P492'], ['P188.sortieRC', 'inconnu', 'hors schéma'], ['P188.ouvrir2, fermer2', 'inconnu', "second orifice de l'actionneur"], ['P188.purge*, echappement, decharge', 'dans la feuille', 'purge et soupape locales à P188'],
  ['P246.pompe_M1, pompe_M5', 'inconnu', 'deux des cinq raccords 62 : aucun boyau sur P506'], ['P246.vidangeHuile, remplissage, event', 'dans la feuille', 'moteur diesel'], ['P246.pompe_A à pompe_D, filtre_C, filtre_D', 'dans la feuille', 'boyaux 8 à 11 de P220'],
  ['P234.ev4_2', 'bouchonné', 'bouchon 30 (P236, P510)'], ['P234.ev6_1, ev7_1, vanne_ar', 'dans la feuille', 'navettes 10 vissées dessus'], ['P234.mesure_*, pressostat_*', 'dans la feuille', 'prises de mesure et contacts électriques'],
  ['P292.moteur_commande', 'inconnu', 'raccord 19 sans boyau sur P506 à P510'], ['P292.moteur_A, moteur_B', 'dans la feuille', 'boyaux 8 et 9 de P220'], ['P278.collecteur_sonde', 'non montré', 'sonde électrique'],
  ['P416.eau_mine, eau_mine_2, eau_lavage, air_mine', 'non montré', 'arrivées et boyau de lavage de la mine'], ['P416.eau_depart_2, commande_receveur', 'dans la feuille', 'raccordés dans P430'], ['P196.L1 à L10, P410.L1 à L8', 'dans la feuille', 'lignes de graisse avec leurs boyaux'],
];
