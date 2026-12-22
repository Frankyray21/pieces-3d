// P430 installation du surpresseur, P420 pont arrière, P416 pont arrière complet : bâtis dans le repère de la machine (sol y = 0,
// x = 0 au milieu des essieux, z = 0 dans l'axe), posés à [0, 0, 0]. Places : RELEVE.md.
import { S, THREE, M, G, T, V, PI, rad, fondre, tz, tx, ty, bloc, vis, soud, bague, cylE, conge, rr, arc, trousC, cercle, vers, plus, hexa, cylY, mat, prise, nez, poser, prisesDe, bouchonJic, coudeJic, coudeTournant, collierBloc, tuyau, RT, RJ, RB, FM, Z, X1, X_, Y1, Y_, Z1, Z_, Q, fa, vide, ETAT, texte } from './base.js';
import { gaine } from '../../_commun/raccords.js';
import { lien } from './boyaux.js';
import { P390 } from '../air-tvk/entrainement.js';
import { chassis } from './chassis.js';
const R90 = [0, -PI / 2, 0];
/** Places des sous-ensembles dans la machine. */
export const PL = {
  P432: { p: [-3.269, 1.271, -0.445], r: R90 }, P482: { p: [-3.349, 1.637, 0.759], r: R90 }, P466: { p: [-2.83, 1.44, 0.115] },
  P476: { p: [-3.369, 1.49, 0.33] }, P470: { p: [-3.406, 0.618, -0.6615] }, P472: { p: [-3.915, 1.556, -0.617] }, P474: { p: [-3.823, 1.063, 0.77] },
  P478: { p: [-3.42, 1.205, 0.826] }, P480: { p: [-2.803, 1.7, 0.559] }, P462: { p: [-3.70, 0.70, 0.79] }, moteur: [-3.027, 0.668, -0.736],
};
const DEAU = [0.49, 0.37, -0.09]; // groupe d'eau de P462 (soupape de sortie du refroidisseur), tenu à part par l'équerre 13
export const P430 = (api, o = {}) => {
  const l = !!o.ensemble, Q0 = {}, e0 = { ensemble: l };
  const GE = ['6', '10', '16', '17', '15', '4', '12'], ROUGE = ['3', '4', '6', '7', '8', '9', '13', '10', '14', '26', '27', '28', '29', '31'];
  const sous = (ref, id, e) => {
    const s = poser(api, id, PL[id].p, PL[id].r || null, e0);
    if (id === 'P462') for (const c of [...s.children]) {
      if (c.name === 'support de référence') { s.remove(c); continue; } // remplacé par le vrai support (rép. 13)
      if (GE.includes(c.userData.partRef)) { c.position.add(V(DEAU)); c.userData.basePos?.add(V(DEAU)); }
    }
    // photos du module d'air : filtres, tuyaux et raccords de 3 po peints du rouge de la machine
    if (id === 'P482') for (const c of s.children) if (ROUGE.includes(c.userData.partRef)) c.traverse((x) => { if (x.isMesh && ['black', 'gunmetal', 'lightGrey', 'castAlu'].includes(x.material.name)) x.material = x.material.name === 'gunmetal' ? M.fonteR : mat('rougeMRI'); });
    api.part(ref, s, e); Q0[id] = prisesDe(s); return s;
  };
  sous('10', 'P432', [0, 0.1, -0.55]); sous('21', 'P482', [0, 0.25, 0.55]); sous('14', 'P466', [0.55, 0.1, 0]); sous('18', 'P476', [0, 0.45, 0.1]); sous('15', 'P470', [0, -0.35, -0.45]);
  sous('16', 'P472', [-0.45, 0.1, -0.1]); sous('17', 'P474', [-0.45, -0.15, 0.25]); sous('19', 'P478', [0.05, -0.1, 0.6]); sous('20', 'P480', [0.1, 0.5, 0.45]); sous('11', 'P462', [0, -0.45, 0.45]);
  const A = Q0.P482, B = Q0.P432, C = Q0.P466, D = Q0.P476, E = Q0.P470, F = Q0.P472, H = Q0.P478, I = Q0.P480, J = Q0.P462, W = Q0.P474;
  for (const n of ['entree_eau', 'sortie_eau']) J[n].p.add(V(DEAU));
  // 6 : support des boyaux d'aspiration, trois colliers à demi-coquilles
  const zb = -0.197, yb = 1.768, sup = G(bloc(-3.603, -2.774, yb - 0.004, yb + 0.004, zb - 0.032, zb + 0.032, 'rougeMRI', 0.001));
  for (const x of [-3.603, -2.774]) sup.add(tx(conge([[zb - 0.032, yb - 0.004], [zb + 0.032, yb - 0.004], [zb + 0.032, yb + 0.078, 0.01], [zb - 0.032, yb + 0.078, 0.01]], 0), 0.008, 'rougeMRI', { x: x + (x < -3 ? 0.004 : -0.004), trous: [[zb - 0.018, yb + 0.055, 0.0055], [zb + 0.018, yb + 0.055, 0.0055]] }));
  const cl = [[-3.0, 0], [-3.17, 0], [-3.42, 0]].map(([x]) => [x, yb + 0.004 + 0.041, zb]);
  cl.forEach((c) => sup.add(collierBloc(c, Z1, Y1, RB[24] + 0.0004, { L: 0.105, h: 0.08, w: 0.034 })));
  api.part('6', fondre(sup), [0, 0.3, -0.1]);
  // 23 : aspiration, de la croix aux trois culasses ; 22 : refoulement, des culasses au collecteur (tresse inox)
  const circ = (id, nom, a, b) => ({ circuit: [id, nom, a, b] });
  const mine = circ('air-mine', "Air de mine vers l'aspiration", 'Croix de sortie du filtre', 'Culasse du surpresseur'), hp = circ('air-hp', 'Air comprimé', 'Culasse du surpresseur', 'Collecteur de refoulement');
  [['vers_compresseur', 'aspiration_gauche', 0], ['vers_compresseur_haut', 'aspiration_centre', 1], ['vers_compresseur_bas', 'aspiration_droite', 2]].forEach(([a, b, i]) => {
    const c = cl[i]; let q = B[b];
    if (i === 1) { const k = coudeTournant(q.p.toArray(), Y1, Z1, 24); api.add(k.o); q = k.q; } // culasse du milieu : embout coudé, le capot passe juste au-dessus
    api.part('23', lien(A[a], q, RB[24], { mat: M.tresse, ...mine, tenus: [c], via: i === 1 ? [c] : [c, ...(i ? [[q.p.x + (c[0] - q.p.x) * 0.25, 1.862, q.p.z + 0.23]] : [[-3.0, 1.866, -0.35], [-3.012, 1.80, -0.49]])] }), [0, 0.4, 0], vide(i));
  });
  [['refoulement_gauche', 'refoulement_1'], ['refoulement_centre', 'refoulement_2'], ['refoulement_droite', 'refoulement_3']].forEach(([a, b], i) => api.part('22', lien(B[a], D[b], RB[24], { mat: M.tresse, ...hp, tire: 0.7, via: i ? [] : [[-3.166, 1.339, -0.205], [-3.183, 1.363, -0.12]] }), [0, 0.22, 0], vide(i)));
  // 1 : boyau droit 2 po x 10 po à brides C61, du collecteur au refroidisseur
  { const a = D.air_sortie.p, b = C.air_entree.p, L = a.distanceTo(b), g = G();
    const fl = (s) => vers([0, s > 0 ? 0 : L, 0], [0, s, 0], S.lathe([[0.0245, 0], [0.0355, 0], [0.0355, 0.0095], [0.031, 0.012], [0.031, 0.026], [0.0375, 0.028], [0.0375, 0.052], [0.0345, 0.054], [0.0375, 0.057], [0.036, 0.06]], Z, { seg: fa(36) }), T(tz(conge([[-0.0505, -0.0445], [0.0505, -0.0445], [0.0505, 0.0445], [-0.0505, 0.0445]], 0.014), 0.016, 'steel', { trous: [[0, 0, 0.0325]] }), [0, 0.0185, 0], [PI / 2, 0, 0]), ...[-1, 1].flatMap((u) => [-1, 1].map((w) => vers([u * 0.0389, 0.0265, w * 0.0214], Y1, hexa(0.019, 0, 0.0085, Z), cylY(0.0063, -0.03, 0, Z, 10)))));
    g.add(S.lathe([[0.036, 0.05], [0.036, L - 0.05]], M.tresse, { seg: fa(36) }), fl(1), fl(-1));
    const h = vers(a.toArray(), b.clone().sub(a).normalize().toArray(), fondre(g)); h.traverse((c) => { if (c.isMesh) Object.assign(c.userData, { circuit: 'air-hp', circuitLabel: 'Air comprimé', circuitFrom: 'Collecteur de refoulement', circuitTo: 'Refroidisseur final' }); }); api.part('1', h, [0.2, 0.35, 0.1]); }
  // 3 : départ d'air comprimé, 2 po x 28 po, du clapet au tuyau du châssis porteur (P292)
  const dep = o.porteur || prise([-2.765, 1.147, -0.096], Y1), jd = o.porteur ? { o: G(), q: { p: V(dep.p), d: V(dep.d).normalize() } } : coudeJic(dep.p.toArray(), Y1, Z_, 32, 32, { a: 0.058, b: 0.06 });
  api.part('3', lien(C.air_sortie, jd.q, 0.0335, { ...(o.porteur ? { via: [[-2.975, 1.412, -0.406], [-2.604, 1.382, -0.364]], lisse: 403, tire: 0.83 } : { via: [[-2.825, 1.31, -0.452]] }), ...circ('air-hp', 'Air comprimé vers le réservoir avant', 'Refroidisseur final', 'Tuyau 2 po du châssis') }), [0.35, -0.1, -0.2]);
  api.add(jd.o); if (!l && !o.porteur) api.add(fondre(vers(dep.p.toArray(), Y_, hexa(0.075, 0.0, 0.022, Z), cylY(0.03, 0.02, 0.05, FM, 24)))); // coude et bout du tuyau du porteur (P292)
  // 7 et 8 : tôle pliée à lumières et collier du tuyau de 3 1/2 po de la sortie du filtre
  const pz = 0.47, xp = -2.803, yp = 1.637;
  api.part('7', fondre(tz(conge([[xp - 0.075, yp - 0.075, 0.012], [xp + 0.035, yp - 0.075], [xp + 0.095, yp - 0.03], [xp + 0.095, yp + 0.075, 0.012], [xp - 0.075, yp + 0.075, 0.012]], 0), 0.01, 'rougeMRI', { z: pz, trous: [[xp, yp, 0.0452], [xp - 0.055, yp + 0.055, 0.0055], [xp - 0.055, yp - 0.055, 0.0055]] })), [0.1, 0.2, 0.1]);
  const P8 = G(tx(conge([[0.30, 1.40, 0.03], [0.37, 1.40], [0.44, 1.56], [0.58, 1.56], [0.65, 1.40], [0.73, 1.40, 0.03], [0.73, 1.60, 0.02], [0.70, 1.66, 0.02], [0.33, 1.66, 0.02], [0.30, 1.60, 0.02]], 0), 0.008, 'rougeMRI', { x: -2.704, trous: [0.335, 0.695].flatMap((z) => [1.45, 1.58].map((y) => rr(0.012, 0.035, 0.0059, 4, z, y).reverse())) }), bloc(-2.80, -2.70, 1.552, 1.56, 0.44, 0.58), vis([0.335, 0.695].flatMap((z) => [1.45, 1.58].map((y) => [-2.708, y, z])), 0.0095, { axis: '-x' }));
  api.part('8', fondre(P8), [0.35, 0.15, 0.1]);
  // 5 : collier en deux blocs du tuyau d'arrivée d'air de mine, posé sur le potelet
  api.part('5', fondre(collierBloc([-3.851, 1.382, 0.759], Y1, Z1, 0.0448, { L: 0.17, h: 0.17, w: 0.055, m: 'rougeMRI', boulon: 0.0127 })), [-0.25, 0.1, 0.1]);
  // 12, 2, 4 : équerre, demi-coquilles et plaque du tuyau de dérivation ; 9 : deux équerres ; 13 : support du manchon 1 po
  const xc = -3.60, yc = 0.70, zc = PL.P462.p[2];
  const eq = (w, h, a, b, t1, tr) => G(tx(conge([[0, 0], [a, 0, 0.004], [a, h, 0.004], [0, h]], 0), t1, 'rougeMRI', { trous: tr }), bloc(0, b, 0, h, 0, t1, 'rougeMRI', 0.001));
  api.part('12', fondre(tx(conge([[zc - 0.075, yc - 0.075], [zc + 0.055, yc - 0.075, 0.006], [zc + 0.055, yc + 0.075, 0.006], [zc - 0.075, yc + 0.075]], 0), 0.008, 'rougeMRI', { x: xc + 0.024, trous: [[zc, yc, 0.026]] }), tz(conge([[xc + 0.02, yc - 0.075], [xc + 0.085, yc - 0.075, 0.006], [xc + 0.085, yc + 0.075, 0.006], [xc + 0.02, yc + 0.075]], 0), 0.008, 'rougeMRI', { z: zc - 0.075, trous: [-0.045, 0.045].map((y) => rr(0.011, 0.03, 0.0054, 4, xc + 0.06, yc + y).reverse()) }), bloc(xc + 0.075, -3.508, yc - 0.03, yc + 0.03, zc - 0.079, zc - 0.071)), [0, -0.35, 0.3]);
  api.part('2', fondre(...[-1, 1].map((s) => { const p = [[-0.055, s * 0.0008]]; for (let i = 0; i <= 14; i++) { const u = PI - (i * PI) / 14; p.push([Math.cos(u) * 0.0213, s * (Math.sin(u) * 0.0213 + 0.0008)]); } p.push([0.055, s * 0.0008], [0.055, s * 0.036], [-0.055, s * 0.036]); return T(G(tz(s > 0 ? p.reverse() : p, 0.032, M.polymere, { bevel: 0.0006 })), [xc, yc, zc], [0, PI / 2, 0]); })), [-0.12, -0.45, 0.45]);
  api.part('4', fondre(bloc(xc - 0.016, xc + 0.018, yc + 0.0365, yc + 0.0425, zc - 0.055, zc + 0.055, Z, 0.001), vis([[xc, yc + 0.0425, zc - 0.042], [xc, yc + 0.0425, zc + 0.042]], 0.0095)), [-0.12, -0.36, 0.45]);
  const F9 = [[-3.155, 0.63], [-3.435, 0.795]];
  F9.forEach(([x, y], i) => api.part('9', fondre(tz(conge([[x - 0.027, y - 0.07], [x + 0.03, y - 0.07, 0.004], [x + 0.03, y + 0.07, 0.004], [x - 0.027, y + 0.07]], 0), 0.006, 'rougeMRI', { z: 0.793, trous: [[x + 0.015, y - 0.045, 0.0055], [x + 0.015, y + 0.045, 0.0055]] }), tx(conge([[0.735, y - 0.07], [0.796, y - 0.07], [0.796, y + 0.07], [0.735, y + 0.07]], 0), 0.006, 'rougeMRI', { x: x - 0.025 }), vis([[x + 0.015, y - 0.045, 0.796], [x + 0.015, y + 0.045, 0.796]], 0.0095, { axis: 'z' })), [0.1, -0.3, 0.25], vide(i)));
  const mc = V(PL.P462.p).add(V(DEAU)).add(V([0.13, -0.377, 0.08])); // manchon 1 po du groupe d'eau
  api.part('13', fondre(bague(0.0225, 0.0168, mc.y - 0.022, mc.y + 0.022, 'rougeMRI', 'y', [mc.x, 0, mc.z], fa(28)), bloc(mc.x - 0.06, mc.x - 0.02, mc.y - 0.02, mc.y + 0.02, mc.z - 0.005, mc.z + 0.005), tz(rr(0.10, 0.045, 0.003, 2, mc.x - 0.075, mc.y), 0.008, 'rougeMRI', { z: mc.z - 0.006 }), vis([[mc.x - 0.105, mc.y, mc.z - 0.002], [mc.x - 0.075, mc.y, mc.z - 0.002]], 0.0095, { axis: 'z' })), [0.15, -0.4, 0.35]);
  liaisons(api, l, { A, B, C, D, E, F, H, I, J, W });
  const pris = { air_comprime: dep, air_mine: A.air_mine, eau_mine: W.eauMine, eau_mine_2: W.eauMine2, eau_vers_avant: W.depart1, eau_lavage: W.lavage, eau_depart_2: W.depart2, purge_filtre: A.purge_filtre, purge_separateur: A.purge_separateur, purge_auto: H.purge_depart, eau_evacuation: J.sortie_eau, commande_receveur: E.purge_arrivee, sonde_eau: C.sonde };
  return { view: { prises: pris } };
};
/** Boyaux de liaison du schéma d'air P492, absents de la liste de P430 (« Air hose assemblies are not shown ») : hors liste. */
function liaisons(api, l, { A, B, C, D, E, F, H, I, J, W }) {
  const k = (id, nom, a, b) => [id, nom, a, b], L = [];
  const b = (p, q2, n, via, circuit, o = {}) => L.push(lien(p, q2, RB[n], { via, circuit, ...o }));
  const der = k('air-derivation', "Dérivation vers l'arrivée d'air de mine", 'Refroidisseur final', "Arrivée d'air de mine"), eau = k('eau', 'Eau du refroidisseur final', "Arrivée d'eau", 'Refroidisseur final'), pil = k('pilotage-air', "Pilotage d'air du surpresseur", 'Collecteur', 'Commandes'), mes = k('mesure-air', 'Lectures de pression', 'Prise', 'Manomètre');
  b(C.air_derivation, J.entree_air, 20, [[-2.96, 1.02, 0.06], [-2.875, 0.60, 0.23], [-2.863, 0.52, 0.36], [-2.92, 0.53, 0.58], [-3.04, 0.58, 0.82], [-3.165, 0.665, 0.915]], der);
  b(J.sortie_air, A.air_auxiliaire, 20, [], der);
  b(W.versPompe, C.eau_entree, 16, [[-3.72, 0.70, 0.50], [-3.52, 0.66, 0.34], [-3.20, 0.80, 0.20], [-2.98, 1.03, 0.165], [-2.925, 1.17, -0.02]], eau);
  b(C.eau_sortie, J.entree_eau, 16, [[-2.90, 1.00, 0.36], [-2.79, 0.86, 0.66], [-2.88, 0.83, 0.88]], eau);
  // commande : filtre d'air, actionneur de la vanne papillon et purge automatique
  const kb = coudeTournant(A.amont_bas.p.toArray(), Y_, Z1, 6); L.push(kb.o);
  b(kb.q, H.filtre_arrivee, 6, [[-3.463, 1.488, 0.84], [-3.53, 1.18, 0.835], [-3.533, 1.0, 0.818], [-3.525, 0.93, 0.822]], pil); b(H.filtre_depart_2, A.actionneur_orifice_1, 6, [[-3.392, 0.925, 0.82]], pil);
  b(H.filtre_depart_1, H.pilote_p, 6, [[-3.27, 0.86, 0.82], [-3.255, 1.0, 0.818], [-3.29, 1.13, 0.800], [-3.335, 1.165, 0.822]], pil); b(A.separateur_cote, H.purge_arrivee, 6, [[-3.62, 1.24, 0.845], [-3.52, 1.42, 0.848]], pil);
  b(J.decharge, J.lecture, 6, [[-3.55, 0.80, 0.712], [-3.75, 0.77, 0.704], [-3.835, 0.715, 0.703]], der);
  // surpresseur : signal du collecteur, électrovanne, sélecteur, pilotes
  b(D.signal, E.signal_arrivee, 6, [[-3.655, 1.46, 0.338], [-3.665, 1.36, 0.30], [-3.65, 1.24, 0.18], [-3.63, 0.94, -0.05], [-3.62, 0.86, -0.42], [-3.60, 0.90, -0.72], [-3.54, 0.80, -0.85]], pil); b(E.vers_solenoide, E.pression_manometre, 6, [[-3.65, 0.68, -0.86]], pil);
  b(E.solenoide_depart, E.selecteur, 6, [[-3.69, 0.66, -0.775], [-3.61, 0.65, -0.775]], pil); b(E.pilotage, E.pilote_arrivee, 6, [[-3.534, 0.606, -0.733]], pil);
  b(E.pilote_depart, J.pilote, 6, [[-3.741, 0.587, -0.672], [-3.71, 0.55, -0.55], [-3.62, 0.54, -0.20], [-3.62, 0.54, 0.30], [-3.60, 0.70, 0.62], [-3.63, 0.94, 0.72]], pil);
  // lectures : manomètres, pressostat, bloc de capteurs
  b(A.aval_haut, I.amont, 6, [[-3.307, 1.760, 0.827], [-3.24, 1.835, 0.79], [-3.05, 1.85, 0.66], [-2.76, 1.825, 0.48], [-2.70, 1.766, 0.438]], mes); b(I.aval_lecture, E.air_arrivee, 6, [[-2.89, 1.50, 0.52], [-2.78, 1.00, 0.42], [-2.74, 0.90, 0.33], [-2.735, 0.62, 0.12], [-2.78, 0.50, -0.30], [-2.837, 0.497, -0.655], [-3.00, 0.46, -0.80], [-3.30, 0.455, -0.76]], mes);
  b(E.air_manometre, F.filtre_sortie, 6, [[-3.50, 0.60, -0.82], [-3.655, 0.80, -0.808], [-3.665, 0.96, -0.805], [-3.72, 1.20, -0.74], [-3.75, 1.45, -0.54]], mes); b(E.huile_manometre, F.huile, 6, [[-3.42, 0.56, -0.84], [-3.64, 0.78, -0.84], [-3.665, 0.96, -0.838], [-3.74, 1.16, -0.80], [-3.75, 1.38, -0.68]], mes);
  b(E.solenoide_arrivee, F.air_forage, 6, [[-3.79, 0.80, -0.56], [-3.825, 0.92, -0.45], [-3.81, 1.06, -0.42], [-3.755, 1.30, -0.43], [-3.735, 1.41, -0.50]], mes); b(A.amont_haut, F.filtre_entree, 6, [[-3.50, 1.83, 0.66], [-3.64, 1.80, 0.12], [-3.65, 1.79, -0.20], [-3.59, 1.76, -0.42], [-3.575, 1.72, -0.62], [-3.585, 1.66, -0.79]], mes);
  b(B.huile_3, E.huile_arrivee, 6, [[-3.46, 1.06, -0.12], [-3.495, 0.93, -0.16], [-3.47, 0.80, -0.20], [-3.425, 0.56, -0.43], [-3.32, 0.485, -0.57], [-3.227, 0.497, -0.655], [-3.262, 0.482, -0.714]], k('huile-surpresseur', "Pression d'huile du surpresseur", 'Pompe à huile', 'Capteur et manomètre'));
  L.push(G(bouchonJic(B.huile_1, 6), bouchonJic(B.huile_2, 6)));
  // capillaire du thermomètre : du collecteur au grand cadran
  const p = D.sonde_manometre.p, q3 = F.capillaire.p;
  L.push(G(fondre(vers(p.toArray(), Y1, hexa(0.019, 0, 0.013, 'brass'), cylY(0.0055, 0.012, 0.03, 'brass', 12))), gaine([[p.x, p.y + 0.025, p.z], [p.x, p.y + 0.10, p.z - 0.02], [-3.62, 1.72, 0.12], [-3.67, 1.72, -0.30], [-3.74, 1.62, -0.55], [q3.x + 0.03, q3.y, q3.z], [q3.x - 0.002, q3.y, q3.z]], 0.0028, 'steel', { radial: 6, pas: 8 })));
  if (l) { const g = fondre(...L); g.name = 'boyaux de liaison'; api.add(g); } else for (const g of L) api.add(g);
}
/** Sous-assemblage d'une autre famille, ou boîte grise à sa place tant qu'elle manque. */
const ouBoite = (api, id, o, b) => { try { return poser(api, id, [0, 0, 0], null, { ensemble: !!o.ensemble }); } catch { const [x0, x1, y0, y1, z0, z1] = b, k = 0.03, h = y1 - y0 < z1 - z0; // cadre au contour, en attendant la famille des capots
  return h ? fondre(bloc(x0, x1, y0, y1, z0, z0 + k, 'grey'), bloc(x0, x1, y0, y1, z1 - k, z1, 'grey'), bloc(x0, x0 + k, y0, y1, z0, z1, 'grey'), bloc(x1 - k, x1, y0, y1, z0, z1, 'grey')) : fondre(bloc(x0, x1, y0, y0 + k, z0, z1, 'grey'), bloc(x0, x1, y1 - k, y1, z0, z1, 'grey'), bloc(x0, x0 + k, y0, y1, z0, z1, 'grey'), bloc(x1 - k, x1, y0, y1, z0, z1, 'grey')); } };
export const P420 = (api, o = {}) => {
  api.part('1', chassis(), [0, -0.9, 0]);
  const s = poser(api, 'P430', [0, 0, 0], null, { ensemble: !!o.ensemble, porteur: o.porteur }); api.part('3', s, [0, 0, 0]);
  api.part('2', ouBoite(api, 'P422', o, [-3.98, -2.70, 1.905, 1.925, -0.90, 0.90]), [0, 0.9, 0]);
  api.part('4', ouBoite(api, 'P488', o, [-3.38, -2.70, 0.42, 0.90, -0.925, -0.905]), [0, -0.45, 0]);
  return { view: { prises: prisesDe(s) } };
};
// ------------------------------------------------------------------------------------------------ P416
/** Dévidoir de câble : axe selon Z, centre de l'axe à l'origine, flasques à z = ±0,13 ; coffret du collecteur vers −Z. */
function devidoir() {
  const l = ETAT.leger, g = G(), R = 0.5825, n = 10, m = 'rougeMRI';
  for (const s of [-1, 1]) {
    const z = s * 0.13; g.add(new THREE.Mesh(new THREE.TorusGeometry(R - 0.0135, 0.0135, l ? 8 : 14, l ? 48 : 110), mat(m)).translateZ(z));
    g.add(bague(0.215, 0.175, z - 0.006, z + 0.006, m, 'z', [0, 0, 0], fa(60)));
    for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n + (s > 0 ? 0 : 0.0); g.add(T(tx([[z - 0.019, -0.0], [z + 0.019, 0], [z + 0.019, 0.02], [z + 0.013, 0.02], [z + 0.013, 0.006], [z - 0.013, 0.006], [z - 0.013, 0.02], [z - 0.019, 0.02]].map(([a1, b1]) => [a1, b1]), R - 0.20, m, { x: 0.19 + (R - 0.20) / 2 }), null, [0, 0, a])); }
  }
  g.add(S.lathe([[0.19, -0.128], [0.19, 0.128]], m, { axis: 'z', seg: fa(64) }), S.lathe([[0.186, 0.128], [0.186, -0.128]], m, { axis: 'z', seg: fa(48) }), cylE('z', -0.19, 0.155, 0.045, 0, 0, 'black', fa(32)), bague(0.18, 0.04, 0.02, 0.03, m, 'z', [0, 0, 0], fa(48)));
  g.add(cylE('z', 0.15, 0.17, 0.075, 0, 0, 'black', fa(32)), vis(trousC(6, 0.058, 1).map(([x, y]) => [x, y, 0.17]), 0.0095, { axis: 'z' }));
  // coffret inox à toit en pente, socle et moteur hydraulique
  const f = tz(conge([[-0.19, -0.20, 0.008], [0.19, -0.20, 0.008], [0.19, 0.10, 0.02], [0.12, 0.17, 0.02], [-0.19, 0.17, 0.008]], 0), 0.27, 'inox', { z: -0.335, bevel: l ? 0 : 0.002 });
  g.add(f, bloc(-0.17, 0.17, -0.225, -0.20, -0.45, -0.21, m), vis([[-0.15, 0.09, -0.47], [0.15, 0.06, -0.47], [-0.15, -0.17, -0.47], [0.15, -0.17, -0.47]], 0.008, { axis: '-z' }), cylE('z', -0.215, -0.15, 0.09, 0, 0, 'black', fa(36)));
  g.add(cylE('y', -0.10, 0.06, 0.05, 0.27, -0.28, 'black', fa(28)), bloc(0.19, 0.30, -0.10, -0.085, -0.34, -0.22, m), bloc(0.225, 0.315, 0.06, 0.09, -0.32, -0.24, 'castIron', 0.004));
  for (const s of [-1, 1]) g.add(cylE('x', 0.31, 0.335, 0.012, -0.02, -0.28 + s * 0.022, 'zinc', 18));
  return fondre(g);
}
export const REEL = [-3.37, 1.205, 0.535];
export const P416 = (api, o = {}) => {
  const l = !!o.ensemble, pr = {};
  const p7 = poser(api, 'P420', [0, 0, 0], null, { ensemble: l, porteur: o.porteur }); api.part('7', p7, [0, 0, 0]); Object.assign(pr, prisesDe(p7));
  // 3 : moteur 75 HP (même moteur que P390), arbre vers la poulie du côté gauche
  let mo = null; const faux = { part: (r, x) => { if (r === '5') mo = x; return x; }, add: (x) => x, sub: (id, q) => api.sub(id, q) }, v = P390(faux, o);
  const gm = T(G(mo), PL.moteur, R90); api.part('3', gm, [0, -0.7, 0.3]); gm.updateMatrixWorld(true); { const e = v.view.prises.elec; pr.moteur_elec = prise(V(e.p).applyMatrix4(gm.matrixWorld), V(e.d).transformDirection(gm.matrixWorld)); }
  // 6 : poulie et courroies, plan des gorges à la hauteur du volant
  const cr = poser(api, 'P418', PL.moteur, null, { ensemble: l }), u = V([PL.P432.p[0] - PL.moteur[0], PL.P432.p[1] - PL.moteur[1], 0]).normalize(), x = V([0, 0, 1]);
  cr.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(u, x), u)); api.part('6', cr, [0, -0.25, -0.7]);
  api.part('2', T(G(devidoir()), REEL), [0, 0.35, 0.9]); pr.devidoir_A = prise([REEL[0] + 0.335, REEL[1] - 0.02, REEL[2] - 0.302], X1); pr.devidoir_B = prise([REEL[0] + 0.335, REEL[1] - 0.02, REEL[2] - 0.258], X1);
  // 1 et 4 : filtre coalescent du reniflard sur son support
  const f = [-2.889, 1.715, -0.413], cf = G(S.lathe([[0, 0], [0.074, 0], [0.081, 0.006], [0.081, 0.112], [0.086, 0.113], [0.086, 0.121], [0.081, 0.122], [0.081, 0.124], [0.086, 0.125], [0.086, 0.132], [0.08, 0.135], [0.036, 0.137], [0.03, 0.146], [0, 0.147]], 'white', { seg: fa(60) }), cylE('y', 0.1465, 0.1475, 0.019, 0, 0, 'black', 24), bague(0.021, 0.0165, -0.055, 0.004, 'white', 'y', [0, 0, 0], fa(28)));
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, c = Math.cos(a), s = Math.sin(a); cf.add(cylE('y', 0.092, 0.15, 0.0032, c * 0.0895, s * 0.0895, Z, 10), T(S.box(0.024, 0.009, 0.004, Z, { r: 0.0015 }), [c * 0.0895, 0.147, s * 0.0895], [0, -a + PI / 2, 0]), T(S.box(0.016, 0.012, 0.012, 'white', { r: 0.002 }), [c * 0.084, 0.098, s * 0.084], [0, -a, 0])); }
  api.part('1', T(fondre(cf), f), [0, 0.45, -0.1]);
  api.part('4', fondre(bague(0.0855, 0.0812, 1.735, 1.775, 'rougeMRI', 'y', [f[0], 0, f[2]], fa(48)), bloc(f[0] + 0.08, -2.735, 1.735, 1.775, f[2] - 0.003, f[2] + 0.003), tx(rr(0.08, 0.10, 0.008, 3, f[2], 1.79), 0.006, 'rougeMRI', { x: -2.735, trous: [[f[2] - 0.022, 1.822, 0.0055], [f[2] + 0.022, 1.822, 0.0055]] })), [0.12, 0.45, -0.1]);
  // reniflard : boyau du filtre à la tubulure de remplissage du surpresseur (schéma P492)
  const rm = V([-0.105, 0.36, -0.543]).applyEuler(new THREE.Euler(...R90)).add(V(PL.P432.p)), y0 = f[1] - 0.05;
  api.add(fondre(tuyau([[f[0], y0 + 0.012, f[2]], [f[0], y0 - 0.055, f[2]], [rm.x, rm.y, rm.z]], 0.0205, 'hose', { rc: 0.05, radial: l ? 8 : 16 }), bague(0.0235, 0.02, y0 - 0.002, y0 + 0.01, Z, 'y', [f[0], 0, f[2]], 20), vers(rm.toArray(), [f[0] - rm.x, 0, f[2] - rm.z], cylY(0.0235, 0.018, 0.032, Z, 18))));
  // 5 : support du transformateur, tôle pliée boulonnée derrière la plaque avant
  api.part('5', fondre(tx(conge([[0.58, 0.50], [0.86, 0.50], [0.86, 0.52], [0.85, 0.53], [0.85, 0.79], [0.86, 0.80], [0.86, 0.82, 0.006], [0.58, 0.82, 0.006], [0.58, 0.80], [0.59, 0.79], [0.59, 0.53], [0.58, 0.52]], 0), 0.006, 'rougeMRI', { x: -2.70, trous: [[0.595, 0.81, 0.005], [0.845, 0.81, 0.005], [0.595, 0.51, 0.005], [0.845, 0.51, 0.005]] }), bloc(-2.86, -2.70, 0.553, 0.559, 0.60, 0.84), ...[0.603, 0.837].map((z) => tz([[-2.703, 0.555], [-2.703, 0.635], [-2.85, 0.555]], 0.006, 'rougeMRI', { z })), vis([[-2.703, 0.81, 0.595], [-2.703, 0.81, 0.845], [-2.703, 0.51, 0.595], [-2.703, 0.51, 0.845]], 0.0095, { axis: '-x' })), [-0.3, -0.35, 0.8]);
  return { view: { prises: pr } };
};
