// P470 commandes d'air du compresseur, P472 manomètres arrière, P478 purge automatique, P480 pressostat différentiel (DU311 sur roues).
import { S, THREE, M, G, T, V, PI, rad, fondre, tz, tx, ty, bloc, vis, bague, cylE, conge, rr, arc, vers, plus, hexa, cylY, prise, nez, poser, imprime, robinet, RT, RJ, FM, Z, droit, coudeJic, teJic, maleJic, X1, X_, Y1, Y_, Z1, Z_, Q, fa, coudeNpt, mamelonHex, teNpt, coudeTournant, collierBloc, vide, mat, ETAT } from './base.js';
// ------------------------------------------------------------------------------------------------ P470
/** Origine : milieu du bloc de capteurs (rép. 6), dos contre la tôle ; vue de la gauche de la machine (face −Z), avant à gauche. */
export const P470 = (api, o = {}) => {
  const pr = {}, zf = -0.038; // face avant du bloc (−Z)
  // 6 : bloc foré, deux postes de lecture
  const st = [0.0917, -0.0027], b = G(bloc(-0.1115, 0.1115, -0.0185, 0.0185, zf, 0, 'castAlu', 0.0015));
  for (const x of [0.0445, -0.049]) b.add(vis([[x, 0, zf]], 0.0079, { axis: '-z', tete: 'socket', rondelle: false }));
  b.add(cylE('z', zf - 0.0004, zf + 0.001, 0.0066, -0.095, 0, 'black', 18)); for (const x of [...st, -0.095]) b.add(cylE('y', 0.0184, 0.0188, 0.0065, x, -0.019, 'black', 16));
  api.part('6', fondre(b), [0, 0, 0]);
  st.forEach((x, i) => {
    const e = vide(i), k = coudeJic([x, 0.001, zf], Z_, Y_, 6, 4, { a: 0.0165, b: 0.014 }); api.part('15', k.o, [0, 0, -0.06], e);
    const t = teJic(k.q.p.toArray(), Y_, Z_, 6); api.part('10', t.o, [0, -0.05, -0.06], e);
    pr[i ? 'air_arrivee' : 'huile_arrivee'] = t.q1; pr[i ? 'air_manometre' : 'huile_manometre'] = t.q2;
    api.part('5', poser(api, 'P384', [x, -0.0185 - 0.013, -0.019], null, o), [0, -0.12, 0], e);
  });
  // 4 : pilote de décharge, 14, 10, 9 dessous ; 16, sélecteur 1, 11 et 13 à droite
  const xu = -0.123, zu = -0.045, c = [xu, 0.158, zu];
  api.part('4', fondre(bloc(xu - 0.0225, xu + 0.0225, 0.136, 0.17, zu - 0.0225, zu + 0.0225, 'castAlu', 0.002), vers([xu, 0.17, zu], Y1, cylY(0.02, 0, 0.01, 'castAlu', 24), S.lathe([[0.012, 0.01], [0.0235, 0.01], [0.0235, 0.0155], [0.012, 0.0155]], Z, { seg: 6 }), hexa(0.031, 0.0155, 0.0235, Z), cylY(0.0098, 0.023, 0.034, Z, 18), hexa(0.0215, 0.034, 0.04, Z)), vers([xu, 0.136, zu], Y_, cylY(0.0145, 0, 0.004, 'castAlu', 22), cylY(0.0142, 0.004, 0.049, 'castAlu', 24), hexa(0.028, 0.004, 0.02, 'castAlu'))), [0, 0.06, 0]);
  const j14 = droit([xu, 0.087, zu], Y_, 6, 8); api.part('14', j14.o, [0, 0.02, 0]);
  const t10 = teJic(j14.q.p.toArray(), Y_, Z_, 6); api.part('10', t10.o, [0, -0.02, -0.02], { noLabel: true }); pr.signal_arrivee = t10.q2;
  const k9 = coudeTournant(t10.q1.p.toArray(), Y_, Z_, 6); api.part('9', k9.o, [0, -0.06, -0.02]); pr.vers_solenoide = k9.q;
  const k16 = coudeNpt([xu, c[1], zu - 0.0225], Z_, X_, 4, { male: true, a: 0.013, b: 0.031 }); api.part('16', k16.o, [-0.02, 0.04, -0.05]);
  const xs = k16.p[0] - 0.0125, ys = c[1], zs = k16.p[2]; // sélecteur (clapet navette) : corps carré
  api.part('1', fondre(bloc(xs - 0.0125, xs + 0.0125, ys - 0.027, ys + 0.0125, zs - 0.0125, zs + 0.0125, 'brass', 0.0012), cylE('x', xs - 0.0145, xs + 0.0145, 0.0095, ys, zs, 'brass', 20)), [-0.05, 0.05, -0.05]);
  const j13 = droit([xs, ys - 0.027, zs], Y_, 6, 4); api.part('13', j13.o, [-0.05, 0, -0.05]); pr.pilotage = j13.q;
  const k11 = coudeJic([xs - 0.0145, ys, zs], X_, Y_, 6, 4, { a: 0.018, b: 0.014 }); api.part('11', k11.o, [-0.09, 0.05, -0.05]); pr.selecteur = k11.q;
  // 2 : soupape de purge en marche, 17 et silencieux 3, 12, 18
  const v = [-0.228, 0.0555, -0.055], cb = M.fonteN;
  api.part('2', fondre(S.lathe([[0.012, -0.0345], [0.0165, -0.0345], [0.0165, -0.024], [0.0215, -0.017], [0.022, 0.017], [0.0165, 0.024], [0.0165, 0.0345], [0.012, 0.0345]], 'brass', { axis: 'x', seg: fa(30), pos: v }), vers(v, Y1, cylY(0.0165, 0, 0.021, 'brass', 28), hexa(0.034, 0.021, 0.037, 'brass'), cylY(0.0125, 0.037, 0.04, 'brass', 20)), vers(v, Y_, cylY(0.0155, 0, 0.022, 'brass', 24), S.lathe([[0.0005, 0.022], [0.0208, 0.022], [0.0215, 0.0227], [0.0215, 0.064], [0.0208, 0.065], [0, 0.065]], 'castAlu', { seg: fa(36) })), ...[-1, 1].map((s) => vers(plus(v, X1, s * 0.0345), [s, 0, 0], hexa(0.032, -0.009, 0, 'brass')))), [0, 0, 0]);
  const m17 = mamelonHex([v[0] - 0.0345, v[1], v[2]], X_, 12, 8); api.part('17', m17.o, [-0.05, 0, 0]);
  const p3 = m17.p; api.part('3', fondre(vers(p3, X_, cylY(0.0165, 0.004, 0.056, Z, 30), cylY(0.0115, 0.052, 0.062, Z, 18), S.lathe([[0, 0.06], [0.026, 0.06], [0.033, 0.066], [0.0355, 0.074], [0.0355, 0.196], [0.033, 0.204], [0.026, 0.208], [0, 0.208]], 'inox', { seg: fa(40) }), bague(0.0415, 0.035, 0.071, 0.082, Z, 'y', [0, 0, 0], fa(44)), bague(0.0415, 0.035, 0.192, 0.203, Z, 'y', [0, 0, 0], fa(44)), hexa(0.013, 0.208, 0.215, Z))), [-0.12, 0, 0]); pr.echappement = prise(plus(p3, X_, 0.215), X_);
  const k12 = coudeJic([v[0] + 0.0345, v[1], v[2]], X1, Y_, 6, 8, { a: 0.026, b: 0.021 }); api.part('12', k12.o, [0.06, 0, 0]); pr.purge_arrivee = k12.q;
  const t18 = teNpt([v[0], v[1] - 0.065, v[2]], Y_, X_, 4); api.part('18', t18.o, [0, -0.05, 0]);
  const j18 = droit(t18.p2, X_, 6, 4); api.part('13', j18.o, [-0.05, -0.05, 0], { noLabel: true }); pr.pilote_depart = j18.q;
  const k18 = coudeJic(t18.p1, Y_, X1, 6, 4, { a: 0.017, b: 0.014 }); api.part('11', k18.o, [0, -0.09, 0], { noLabel: true }); pr.pilote_arrivee = k18.q;
  // 7 : électrovanne à corps d'aluminium, 11 de part et d'autre, 8 à droite
  const e = [-0.338, 0.198, -0.03], el = G(bloc(e[0] - 0.0165, e[0] + 0.0165, e[1] - 0.035, e[1] + 0.028, e[2] - 0.02, e[2] + 0.02, 'castAlu', 0.002), bloc(e[0] - 0.007, e[0] + 0.004, e[1] + 0.028, e[1] + 0.039, e[2] - 0.012, e[2] + 0.012, 'castAlu', 0.002), cylE('x', e[0] - 0.027, e[0] - 0.0165, 0.0115, e[1] + 0.013, e[2], 'castAlu', 20), cylE('x', e[0] - 0.027, e[0] - 0.0165, 0.0115, e[1] - 0.02, e[2], 'castAlu', 20), cylE('x', e[0] + 0.0165, e[0] + 0.024, 0.0115, e[1] - 0.009, e[2], 'castAlu', 20));
  el.add(T(G(bloc(-0.016, 0.016, -0.02, 0.022, -0.052, -0.02, M.bobine, 0.004), cylE('z', -0.058, -0.052, 0.008, 0, 0, Z, 18), bloc(-0.012, 0.012, -0.034, -0.02, -0.046, -0.026, M.bobine, 0.002), cylE('y', -0.06, -0.034, 0.0055, 0, -0.036, 'black', 14)), [e[0] + 0.02, e[1] + 0.012, e[2]], [0, 0, rad(25)]));
  api.part('7', fondre(el), [0, 0.06, 0]);
  const ka = coudeJic([e[0] + 0.024, e[1] - 0.009, e[2]], X1, Y_, 6, 4, { a: 0.017, b: 0.014 }); api.part('11', ka.o, [0.05, 0.06, 0], { noLabel: true }); pr.solenoide_depart = ka.q;
  const kp = coudeJic([e[0] - 0.027, e[1] - 0.02, e[2]], X_, Y_, 6, 4, { a: 0.017, b: 0.014 }); api.part('11', kp.o, [-0.05, 0.06, 0], { noLabel: true });
  const kq = kp.q.p.toArray(), ct = plus(kq, Y_, RJ[6] * 3.1), r6 = RJ[6]; // té à branche tournante : deux mâles en ligne
  api.part('8', fondre(vers(kq, Y_, hexa(r6 * 2.6, r6 * 0.1, r6 * 1.7, Z)), S.rod(plus(kq, Y_, r6), ct, r6, Z, 14), S.rod(plus(ct, Z1, r6 * 1.9), plus(ct, Z_, r6 * 1.9), r6, Z, 14), T(S.box(r6 * 2.05, r6 * 2.05, r6 * 2.05, Z, { r: r6 * 0.3 }), ct), vers(plus(ct, Z1, r6 * 1.9), Z1, maleJic(r6, 0, Z)), vers(plus(ct, Z_, r6 * 1.9), Z_, maleJic(r6, 0, Z))), [-0.05, 0, 0]);
  pr.solenoide_arrivee = nez(prise(plus(ct, Z1, r6 * 1.9), Z1)); pr.pression_manometre = nez(prise(plus(ct, Z_, r6 * 1.9), Z_));
  pr.solenoide_echappement = prise([e[0] - 0.027, e[1] + 0.013, e[2]], X_);
  return { view: { prises: pr } };
};
// ------------------------------------------------------------------------------------------------ P472
const cadran = (r, max, unite, titre) => imprime(`cadran-air-std:${max}:${unite}`, r * 2, r * 2, (g, W) => {
  const c = W / 2, a0 = 225, n = 10; g.fillStyle = '#f4f4ee'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); g.strokeStyle = '#111'; g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= 50; i++) { const a = ((a0 - (270 * i) / 50) * PI) / 180, k = i % 5 ? 0.86 : 0.78; g.lineWidth = i % 5 ? W * 0.006 : W * 0.014; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.93, c - Math.sin(a) * c * 0.93); g.lineTo(c + Math.cos(a) * c * k, c - Math.sin(a) * c * k); g.stroke(); }
  g.font = `600 ${W * 0.085}px Arial`; const m0 = unite === '°F' ? 100 : 0; for (let i = 0; i <= n; i += 2) { const a = ((a0 - (270 * i) / n) * PI) / 180; g.fillText(String(m0 + ((max - m0) * i) / n), c + Math.cos(a) * c * 0.62, c - Math.sin(a) * c * 0.62); }
  g.font = `600 ${W * 0.1}px Arial`; g.fillText(unite, c, c + W * 0.2);
}, { fond: '#f4f4ee', px: 5200 });
const rond = (o, r) => { o.geometry = new THREE.CircleGeometry(r, fa(56)); return o; };
/** Manomètre à bride avant : axe Z, face vers +Z, bride en z = 0 (dos appuyé sur le panneau). */
function manometre(R, r, P0, max, unite, aig) {
  const g = G(T(tz(arc(0, 0, R, 0, 354, fa(60)), 0.0025, 'steel', { trous: [[0, 0, r * 0.98], ...[90, 210, 330].map((a) => [Math.cos(rad(a)) * R * 0.9, Math.sin(rad(a)) * R * 0.9, 0.0022])] }), [0, 0, 0.00125]),
    S.lathe([[r * 0.98, 0], [r * 1.06, 0.001], [r * 1.08, 0.008], [r * 1.03, 0.0125], [r * 0.93, 0.0125], [r * 0.93, 0.006]], 'steel', { axis: 'z', seg: fa(56) }), S.lathe([[0, -P0], [r * 0.9, -P0], [r * 0.96, -P0 + 0.004], [r * 0.96, 0]], 'black', { axis: 'z', seg: fa(44) }));
  const f = fondre(g, vis([90, 210, 330].map((a) => [Math.cos(rad(a)) * R * 0.9, Math.sin(rad(a)) * R * 0.9, 0.0025]), 0.0038, { axis: 'z', rondelle: false }));
  const a = rad(aig), d = [Math.cos(a), Math.sin(a), 0];
  return G(f, T(rond(cadran(r * 0.94, max, unite), r * 0.94), [0, 0, 0.0062]), fondre(T(tz([[-r * 0.2, -r * 0.035], [r * 0.72, -r * 0.008], [r * 0.72, r * 0.008], [-r * 0.2, r * 0.035]], 0.0008, 'black'), [0, 0, 0.0085], [0, 0, a]), cylE('z', 0.006, 0.0105, r * 0.07, 0, 0, 'black', 16)));
}
/** Origine : centre de la bride du grand cadran, dos sur la face arrière du panneau (P422) ; cadrans vers l'arrière (−X). */
export const P472 = (api) => {
  const pr = {}, pose = (g, y, z) => T(G(g), [0, y, z], [0, -PI / 2, 0]), ys = -0.0444, zs = 0.1015, yb = -0.1142, zb = 0.0508;
  api.part('4', G(pose(manometre(0.0635, 0.05, 0.036, 400, '°F', 222), 0, 0), fondre(cylE('x', 0.036, 0.052, 0.0045, 0, 0, 'brass', 16))), [-0.06, 0.03, 0]); pr.capillaire = prise([0.052, 0, 0], X1);
  for (const [ref, y, z, max, n, i] of [['2', ys, -zs, 160, 'filtre_entree', 0], ['1', yb, -zb, 100, 'huile', 0], ['3', yb, zb, 600, 'air_forage', 0], ['2', ys, zs, 160, 'filtre_sortie', 1]]) {
    api.part(ref, G(pose(manometre(0.0425, 0.0325, 0.026, max, 'psi', 216), y, z), fondre(cylE('x', 0.02, 0.03, 0.0085, y - 0.012, z, 'brass', 18), cylE('x', 0.03, 0.036, 0.0066, y - 0.012, z, 'brass', 16))), [-0.06, y * 0.5, z * 0.6], vide(i));
    const p = [0.031, y - 0.012, z], r = RJ[6];
    api.part('5', fondre(vers(p, X1, hexa(0.019, 0, 0.0195, Z), cylY(r * 0.9, 0.019, 0.022, Z, 16), maleJic(r, 0.0215, Z))), [0.05, y * 0.5, z * 0.6], { noLabel: n !== 'filtre_entree' });
    pr[n] = nez(prise(plus(p, X1, 0.0215), X1));
  }
  return { view: { prises: pr } };
};
// ------------------------------------------------------------------------------------------------ P478
/** Filtre d'air coalescent à tête carrée : centre de la tête à l'origine, passage selon X, cuve vers −Y. */
function filtreAir() {
  const m = 'grey', c = (w, k) => conge([[-w, -w, k], [w, -w, k], [w, w, k], [-w, w, k]], 0, 2), g = G();
  g.add(ty(conge([[-0.041, -0.024], [-0.024, -0.041], [0.024, -0.041], [0.041, -0.024], [0.041, 0.024], [0.024, 0.041], [-0.024, 0.041], [-0.041, 0.024]], 0.002, 2), 0.052, m, { y: 0.003, bevel: 0.0015 }), S.lathe([[0.028, 0.0285], [0.03, 0.034], [0, 0.036]], m, { seg: 8 }), bague(0.0425, 0.03, -0.042, -0.024, m, 'y', [0, 0, 0], fa(40)));
  for (const s of [-1, 1]) g.add(bloc(s * 0.038, s * 0.046, -0.017, 0.022, -0.02, 0.02, m, 0.002), cylE('x', s * 0.0455, s * 0.0465, 0.0085, 0, 0, 'black', 18));
  g.add(S.lathe([[0.0365, -0.042], [0.0365, -0.142], [0.034, -0.156], [0.026, -0.166], [0.012, -0.17], [0, -0.17]].reverse(), m, { seg: fa(36) }), bloc(-0.018, 0.018, -0.15, -0.05, 0.03, 0.041, m, 0.003), cylE('z', 0.04, 0.0416, 0.0115, 0, -0.112, 'glass', 24), bloc(-0.007, 0.007, -0.062, -0.04, 0.04, 0.0455, 'black', 0.0015), cylE('y', -0.182, -0.168, 0.0065, 0, 0, 'black', 16), bloc(-0.02, 0.02, -0.187, -0.18, -0.003, 0.003, 'black', 0.001), bloc(-0.003, 0.003, -0.187, -0.18, -0.02, 0.02, 'black', 0.001));
  return fondre(g);
}
/** Place du filtre par rapport à la vanne de purge, d'après le dessin d'implantation de P478. */
export const DF = [-0.105, -0.392, 0.012];
/** Origine : centre de la vanne à bille (passage vertical), devant le poteau avant des filtres ; poteaux à l'intérieur (−Z). */
export const P478 = (api) => {
  const pr = {}, r = RT[6], g = G();
  // 2 : vanne à bille, actionneur, distributeur à bobine
  g.add(S.lathe([[0.0105, -0.034], [0.0155, -0.034], [0.0165, -0.02], [0.0195, -0.012], [0.0195, 0.012], [0.0165, 0.02], [0.0155, 0.034], [0.0105, 0.034]], 'inox', { seg: fa(28) }), vers([0, 0.0345, 0], Y1, hexa(0.03, -0.012, 0, 'inox')), vers([0, -0.0345, 0], Y_, hexa(0.03, -0.012, 0, 'inox')), cylE('x', -0.032, -0.015, 0.0105, 0, 0, 'inox', 20));
  const xa = -0.032, A = [-0.03, 0.03];
  g.add(bloc(xa - 0.046, xa, -0.056, 0.056, ...A, 'castAlu', 0.002), cylE('x', xa - 0.05, xa - 0.046, 0.0095, 0, 0, 'castAlu', 20), bloc(xa - 0.066, xa - 0.05, -0.0045, 0.0045, -0.0045, 0.0045, 'steel', 0.0006), cylE('y', 0.056, 0.059, 0.0095, xa - 0.024, 0.005, 'steel', 20));
  for (const y of [-0.036, 0.036]) for (const z of [-0.02, 0.02]) g.add(cylE('x', xa - 0.0466, xa - 0.0455, 0.0024, y, z, 'black', 10));
  g.add(bloc(xa - 0.044, xa + 0.004, -0.062, 0.05, 0.0305, 0.054, 'castAlu', 0.002), bloc(xa - 0.044, xa - 0.012, 0.05, 0.084, 0.0305, 0.054, M.bobine, 0.002), bloc(xa - 0.011, xa + 0.018, 0.056, 0.088, 0.03, 0.055, M.bobine, 0.003), cylE('y', 0.084, 0.09, 0.0062, xa - 0.028, 0.042, Z, 16), cylE('z', 0.054, 0.0555, 0.0045, xa - 0.034, -0.046, 'brass', 14));
  api.part('2', fondre(g), [0, 0, 0]);
  [0.024, -0.004, -0.032].forEach((y, i) => { const j = droit([xa + 0.004, y, 0.0425], X1, 6, 4); api.part('7', j.o, [0.06, 0, 0.04], vide(i)); pr[['pilote_ea', 'pilote_p', 'pilote_eb'][i]] = j.q; });
  // tuyauterie verticale : mamelons 9, manchons 10 tenus par les colliers 1, raccords 8
  const col = (c, a, e, i) => api.part('1', collierBloc(c, a, a[1] ? Z1 : Y1, 0.0152, { L: 0.044, h: 0.052, w: 0.026, m: 'polymereNoir', boulon: 0.008 }), e, vide(i));
  [1, -1].forEach((s, i) => { const d = [0, s, 0], e = (k) => [0, s * k, 0];
    api.part('9', fondre(vers([0, s * 0.0345, 0], d, cylY(r, -0.008, 0.02, Z, 18), hexa(0.0215, 0.001, 0.008, Z))), e(0.05), vide(i));
    api.part('10', fondre(vers([0, s * 0.045, 0], d, cylY(0.0112, 0, 0.0365, Z, 24), bague(0.0122, 0.011, 0, 0.004, Z, 'y', [0, 0, 0], 20), bague(0.0122, 0.011, 0.0325, 0.0365, Z, 'y', [0, 0, 0], 20))), e(0.09), vide(i));
    col([0, s * 0.0635, 0], d, [0.0, s * 0.09, -0.06], i);
    const j = droit([0, s * 0.0815, 0], d, 6); api.part('8', j.o, e(0.14), vide(i)); pr[s > 0 ? 'purge_arrivee' : 'purge_depart'] = j.q; });
  // 3 : filtre d'air de commande ; entrée 6 et 4, sortie 9, 10, 8 et té 5
  const F = DF; api.part('3', T(G(filtreAir()), F), [0, -0.05, 0]);
  const k6 = coudeJic([F[0] - 0.0465, F[1], F[2]], X_, Y1, 6, 6, { a: 0.022, b: 0.018 }); api.part('6', k6.o, [-0.05, -0.05, 0]);
  { const q = k6.q.p.toArray(), r6 = RJ[6], c = plus(q, Y1, r6 * 3), d = [Q, Q, 0], e = plus(c, d, r6 * 2.4); api.part('4', fondre(vers(q, Y1, hexa(r6 * 2.6, r6 * 0.1, r6 * 1.7, Z)), S.rod(plus(q, Y1, r6), c, r6, Z, 16), T(new THREE.Mesh(new THREE.SphereGeometry(r6 * 1.02, 14, 10), mat(Z)), c), S.rod(c, e, r6, Z, 16), vers(e, d, hexa(r6 * 2.35, -r6 * 0.8, -r6 * 0.1, Z), maleJic(r6, 0, Z))), [-0.05, 0.0, 0]); pr.filtre_arrivee = nez(prise(e, d)); }
  const x0 = F[0] + 0.0465, Fp = (k) => [x0 + k, F[1], F[2]];
  api.part('9', fondre(vers(Fp(0), X1, cylY(r, -0.008, 0.02, Z, 18), hexa(0.0215, 0.001, 0.008, Z))), [0.04, -0.05, 0], vide(2)); api.part('10', fondre(vers(Fp(0.01), X1, cylY(0.0112, 0, 0.0365, Z, 24))), [0.07, -0.05, 0], vide(2)); col(Fp(0.0285), X1, [0.07, -0.05, -0.06], 2);
  const j8 = droit(Fp(0.0465), X1, 6); api.part('8', j8.o, [0.11, -0.05, 0], vide(2)); const t5 = teJic(j8.q.p.toArray(), X1, Y1, 6); api.part('5', t5.o, [0.15, -0.05, 0]); pr.filtre_depart_1 = t5.q1; pr.filtre_depart_2 = t5.q2;
  return { view: { prises: pr } };
};
// ------------------------------------------------------------------------------------------------ P480
/** Origine : bout de la branche mâle du té (vissée sur le piquage du tuyau, vers le bas) ; appareil selon Z. */
export const P480 = (api) => {
  const pr = {}, r = RT[4], y = 0.0165, a = 0.019, m = Z;
  api.part('2', fondre(cylE('y', -0.008, y, r, 0, 0, m, 18), bloc(-r * 1.25, r * 1.25, y - r * 1.4, y + r * 1.25, -a, a - 0.001, m, 0.002), cylE('z', a - 0.004, a, r * 1.45, 0, y, m, 22), cylE('z', a - 0.001, a + 0.0004, r, 0, y, 'black', 16), cylE('z', -a - 0.002, -a + 0.006, r * 1.35, 0, y, m, 20)), [0, 0, 0.05]);
  const k3 = coudeJic([0, y, a], Z1, X_, 6, 4, { a: 0.018, b: 0.016 }); api.part('3', k3.o, [0, 0, 0.12]); pr.aval_lecture = k3.q;
  const z1 = -a - 0.004, z2 = z1 - 0.053 - 0.02, zc = (z1 + z2) / 2, g = G(bloc(-0.018, 0.018, y - 0.018, y + 0.018, zc - 0.0265, zc + 0.0265, 'castAlu', 0.0015));
  for (const s of [-1, 1]) g.add(vers([0, y, zc + s * 0.0265], [0, 0, s], hexa(0.027, 0, 0.008, m), cylY(r, 0.007, 0.022, m, 18)));
  g.add(bloc(-0.0165, 0.0165, y + 0.018, y + 0.034, zc - 0.0155, zc + 0.0155, 'castAlu', 0.001), bloc(-0.0172, 0.0172, y + 0.033, y + 0.038, zc - 0.0163, zc + 0.0163, 'black', 0.001), bloc(-0.0155, 0.0155, y + 0.038, y + 0.066, zc - 0.0148, zc + 0.0148, M.bobine, 0.002), cylE('z', zc - 0.031, zc - 0.014, 0.0095, 0, y + 0.052, M.bobine, 20), cylE('z', zc - 0.041, zc - 0.03, 0.0115, 0, y + 0.052, M.bobine, 14));
  api.part('1', fondre(g), [0, 0.02, 0]); pr.cable = prise([0, y + 0.052, zc - 0.041], Z_);
  const p4 = [0, y, z2 - 0.013], c4 = plus(p4, Z_, 0.016), e4 = plus(c4, X1, 0.019), r6 = RJ[6];
  api.part('4', fondre(vers(p4, Z_, hexa(0.019, -0.004, 0.009, m)), S.rod(p4, c4, 0.0088, m, 16), S.rod(c4, e4, 0.0088, m, 16), T(new THREE.Mesh(new THREE.SphereGeometry(0.0092, 14, 10), mat(m)), c4), vers(e4, X1, hexa(r6 * 2.35, -r6 * 0.8, -r6 * 0.1, m), maleJic(r6, 0, m))), [0, 0, -0.07]); pr.amont = nez(prise(e4, X1));
  return { view: { prises: pr } };
};
