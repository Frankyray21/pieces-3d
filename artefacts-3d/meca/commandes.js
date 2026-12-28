// Passages hydrauliques des commandes : bancs de distributeurs à plusieurs tranches et bloc foré à cartouches.
// Principe du dessin : la fonte est en verre et les passages sont pleins de couleur, comme un moulage de l'intérieur du bloc.
// Repère d'un banc : les tranches se suivent sur X, chaque tiroir est couché sur Z (levier devant, ressort derrière), les orifices A et B sont dessus.
// Ce qui relie quoi suit le schéma de la STM-1500 (page 4.14) et les légendes de Danfoss (PVG 32) et de Rexroth (M4-12) ; les cotes et le
// tracé exact des passages coulés sont schématiques.
import * as THREE from 'three';
import { M, groupe, maille, en, bague, barre, boite, engrenage, ressort, teinter, tuyau, flux, courbe, verin, part, phase, borne, huileSuivie } from './outils.js';

const surZ = (...o) => { const g = groupe(...o); g.rotation.y = -Math.PI / 2; return g; }; // l'axe X des outils devient Z
const surY = (...o) => { const g = groupe(...o); g.rotation.z = Math.PI / 2; return g; };
/** Reste tel quel quand le reste du mécanisme devient transparent (vitrer). */
const dense = (o) => { o.traverse((q) => { q.userData.dense = true; }); return o; }; // les passages sont le sujet : ils restent bien visibles
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };
/** Filet d'huile à vitesse réelle : pousser(t, vitesse en unités par seconde). */
function filet(pts, m, r = 0.014, serre = 3.4) {
  const L = courbe(pts).getLength(), f = flux(pts, m, { n: Math.max(3, Math.round(L / (r * serre))), r });
  let q = 0, avant = null;
  f.pousser = (t, v) => { if (avant != null) q += Math.min(0.1, Math.max(0, t - avant)) * v / L; avant = t; f.avancer(q); };
  return f;
}
const PAS = 0.34, H0 = -0.38, H1 = 0.26, Z1 = 0.5, RT = 0.05, RC = 0.078;

/**
 * Banc de distributeurs. sorte : 'ouvert' (l'huile traverse le banc au neutre), 'ferme' (même banc, passage central bouché) ou
 * 'ls' (détection de charge : compensateur par tranche et sélecteurs). tranches : [{ quoi: 'verin' | 'moteur', libre }] ; libre : A et B
 * ouverts au réservoir au neutre. actif : tranche que le levier commande dans les étapes ; second : celle qu'on ajoute ('ls').
 */
export function banc({ P, T }, { dehors = false, sorte = 'ouvert', tranches = [{ quoi: 'moteur', libre: true }, { quoi: 'moteur' }, { quoi: 'verin', libre: true }], actif = 2, second = 0 }) {
  const n = tranches.length, X = tranches.map((_, i) => (i - (n - 1) / 2) * PAS), ls = sorte === 'ls', g0 = X[0] - PAS / 2, g1 = X[n - 1] + PAS / 2, le = ls ? 0.42 : 0.3, ls1 = 0.2, xe = g0 - le / 2, xs = g1 + ls1 / 2;
  const zP = ls ? 0 : 0.15, zA = ls ? 0.15 : 0.27, zT = ls ? 0.3 : 0.39, fonte = dehors ? M.gris : M.verre, boyau = dehors ? M.caoutchouc : M.verre, yG = -0.31, yT = -0.16, xT = ls ? xe - 0.14 : xs, xL = xe + 0.13, dite = (nom, i) => (i === actif ? nom : `Autres tranches : ${nom.toLowerCase()}`); // les repères visent la tranche commandée
  // ---- fonte
  const bloc = (x, l) => net(en(boite(l - 0.006, H1 - H0, 2 * Z1, fonte), x, (H0 + H1) / 2, 0));
  P('Bloc : tranches', ...X.map((x) => bloc(x, PAS)));
  P("Bloc d'entrée", bloc(xe, le)); P('Bloc de fermeture', bloc(xs, ls1));
  P('Tirants', ...[[H0 + 0.05, 0.44], [H0 + 0.05, -0.44], [H1 - 0.05, 0.44], [H1 - 0.05, -0.44]].map(([y, z]) => en(groupe(barre(g0 - le - 0.05, g1 + ls1 + 0.05, 0.012, M.acier), bague(g0 - le - 0.035, g0 - le, 0, 0.028, M.acier), bague(g1 + ls1, g1 + ls1 + 0.035, 0, 0.028, M.acier)), 0, y, z)));
  // ---- tiroirs, ressorts, leviers
  const gorges = (libre) => (ls ? [[-0.07, 0.07], [0.215, 0.35], [-0.35, -0.215]] : [[-0.03, 0.03], [0.1, 0.2], [-0.2, -0.1], [libre ? 0.295 : 0.335, 0.44], [-0.44, libre ? -0.295 : -0.335]]).sort((a, b) => a[0] - b[0]);
  const tiroirs = tranches.map((q, i) => {
    const g = groupe(barre(-0.6, 0.66, 0.024, M.chrome)); let z = -0.5;
    for (const [a, b] of [...gorges(q.libre), [0.5, 0.5]]) { if (a - z > 0.004) g.add(bague(z, a, 0, RT, M.chrome)); z = b; }
    const r = surZ(g); r.position.x = X[i]; return r;
  });
  P('Tiroirs', ...tiroirs);
  const ress = X.map((x) => { const r = ressort(0.045, 0.007, 5); const g = surZ(r); g.position.x = x; g.userData.r = r; return g; });
  P('Ressorts de rappel', ...ress, ...X.map((x) => en(surZ(bague(-0.76, -0.5, 0.062, 0.075, dehors ? M.sombre : M.verre), bague(-0.775, -0.76, 0, 0.075, M.sombre)), x)));
  const leviers = X.map((x, i) => en(groupe(en(boite(0.026, 0.46, 0.026, M.noir), 0, 0.23, 0), en(maille(new THREE.SphereGeometry(0.045, 20, 14), i === actif || (ls && i === second) ? M.rouge : M.noir), 0, 0.48, 0), en(boite(0.03, 0.17, 0.02, M.acier), 0, -0.07, 0)), x, 0.13, 0.66));
  leviers.forEach(net); P('Leviers', ...leviers, ...X.map((x) => en(boite(0.09, 0.07, 0.16, M.sombre), x, 0.13, 0.575)));
  // ---- passages : noyaux pleins, teints selon l'état
  const noyau = (l, r, m = M.huile) => dense(tuyau(l, r, m)), anneau = (x, z, m = M.huile, w = 0.032) => dense(en(surZ(bague(z - w, z + w, RT * 0.98, RC, m)), x)), S = [];
  const galP = noyau([[xe, yG, 0], [X[n - 1] + 0.05, yG, 0]], 0.034, M.pression);
  const arrivee = noyau([[xe, H1, 0], [xe, 0, 0], [xe, yG, 0]], 0.036, M.pression);
  const galT = [1, -1].map((s) => noyau([[ls ? xT : X[0] - 0.05, yT, s * zT], [ls ? X[n - 1] + 0.05 : xs, yT, s * zT]], 0.036, M.retour));
  const collecteur = noyau([[xT, yT, zT], [xT, yT, 0], [xT, yT, -zT]], 0.036, M.retour), sortieT = noyau([[xT, yT, 0], [xT, H1, 0]], 0.036, M.retour);
  if (!dehors) { P('Galerie de pression P', galP, arrivee); P('Galeries de retour T', ...galT, collecteur, sortieT); }
  X.forEach((x, i) => {
    const o = { x }, cote = (s) => ({ port: noyau([[x, RT, s * zA], [x, H1, s * zA]], 0.034), an: anneau(x, s * zA) });
    o.A = cote(1); o.B = cote(-1); S.push(o);
    if (dehors) return;
    P(dite('Passages A', i), o.A.port, o.A.an); P(dite('Passages B', i), o.B.port, o.B.an);
    P('Galeries de retour T', ...[1, -1].flatMap((s) => [anneau(x, s * zT, M.retour), noyau([[x, -RT, s * zT], [x, yT, s * zT]], 0.032, M.retour)]));
    if (ls) {
      o.pont = [noyau([[x, -0.2, 0.03], [x, -0.05, 0.0]], 0.032, M.pression), anneau(x, 0, M.pression), noyau([[x, yG, -0.13], [x, -0.2, -0.13]], 0.026, M.pression), noyau([[x, yG, 0], [x, yG, -0.13]], 0.026, M.pression)];
      P(dite('Alimentation du tiroir', i), ...o.pont);
    } else {
      o.pont = [noyau([[x, -0.2, 0], [x, -0.17, 0]], 0.03, M.pression), noyau([[x, -0.05, 0.15], [x, -0.16, 0.15], [x, -0.17, 0.08], [x, -0.17, -0.08], [x, -0.16, -0.15], [x, -0.05, -0.15]], 0.028, M.pression), anneau(x, 0.15, M.pression), anneau(x, -0.15, M.pression)];
      P(dite('Pont vers le tiroir', i), ...o.pont); P('Galerie de pression P', noyau([[x, yG, 0], [x, -0.24, 0]], 0.028, M.pression));
      o.trav = [noyau([[x - PAS / 2 - 0.002, 0.16, 0], [x - 0.12, 0.16, 0], [x - 0.12, -0.1, 0], [x, -0.1, 0], [x, -0.05, 0]], 0.026), noyau([[x, 0.05, 0], [x, 0.16, 0], [x + PAS / 2 + 0.002, 0.16, 0]], 0.026), anneau(x, 0, M.huile, 0.02)];
      P('Passage central', ...o.trav);
    }
  });
  const bout = ls ? null : noyau(sorte === 'ouvert' ? [[g1, 0.16, 0], [xs, 0.16, 0]] : [[g1, 0.16, 0], [g1 + 0.05, 0.16, 0]], 0.026), tete = ls ? null : noyau([[xe, 0.16, 0], [g0, 0.16, 0]], 0.026);
  if (!dehors && !ls) P('Passage central', tete, bout);
  if (sorte === 'ferme') P('Bouchon du passage central', en(groupe(bague(g1 + 0.05, g1 + ls1 + 0.03, 0, 0.034, M.bronze), bague(g1 + ls1, g1 + ls1 + 0.03, 0, 0.055, M.bronze)), 0, 0.16, 0));
  // ---- clapet antiretour de chaque tranche, ou compensateur
  const billes = [], comp = [];
  if (!dehors && !ls) X.forEach((x) => { const b = en(maille(new THREE.SphereGeometry(0.027, 20, 14), M.chrome), x, -0.235, 0); b.userData.net = true; billes.push(b); P('Clapets antiretour', b, en(surY(bague(-0.262, -0.25, 0.018, 0.036, M.acier)), x)); });
  if (!dehors && ls) X.forEach((x, i) => {
    const c = surZ(groupe(barre(-0.2, 0.2, 0.013, M.bronze), bague(-0.075, -0.02, 0, 0.034, M.bronze), bague(0.09, 0.2, 0, 0.034, M.bronze), bague(-0.2, -0.18, 0, 0.034, M.bronze))), r = ressort(0.024, 0.005, 5), rs = surZ(r);
    c.position.set(x, -0.2, 0); rs.position.set(x, -0.2, 0); c.traverse((q) => { q.userData.net = true; }); comp.push([c, r]);
    P(dite('Compensateurs', i), c, rs, en(surZ(bague(-0.17, 0.09, 0.035, 0.039, M.pression)), x, -0.2, 0));
  });
  // ---- détection de charge : ligne fine et sélecteurs à bille
  const yL = 0.2, sel = [], lsN = [];
  if (!dehors && ls) {
    X.forEach((x, i) => { const pr = [1, -1].map((s) => noyau([[x + 0.07, 0.09, s * 0.15], [x + 0.07, yL, s * 0.13], [x + 0.07, yL, 0]], 0.009, M.azote)); lsN.push(pr); P('Prises de charge', ...pr); const b = en(maille(new THREE.SphereGeometry(0.02, 16, 12), M.rouge), x + 0.07, yL, 0); sel.push(b); P(dite('Sélecteurs à bille', i), b); });
    P('Ligne de détection LS', noyau([[xL, H1, 0.2], [xL, yL, 0.2], [xL, yL, 0], [X[n - 1] + 0.07, yL, 0]], 0.011, M.azote));
  }
  // ---- soupape de décharge, vissée dans le bloc d'entrée
  const cl = bague(-0.03, 0.0, 0, 0.026, M.bronze), so = ressort(0.02, 0.005, 6), yS = -0.24; en(so, 0, yS, 0);
  cl.traverse((q) => { q.userData.net = true; });
  P('Soupape de décharge', en(groupe(bague(g0 - le - 0.16, g0 - le, 0, 0.05, M.sombre), bague(g0 - le - 0.2, g0 - le - 0.16, 0, 0.02, M.acier)), 0, yS, 0), ...(dehors ? [] : [cl, so, noyau([[xe - 0.09, yS, 0], [xe - 0.09, yT, 0.12], [xe - 0.09, yT, zT], [ls ? xT : X[0], yT, zT]], 0.022, M.retour)]));
  // ---- récepteurs au-dessus, un par tranche
  const yR = 0.92, rec = tranches.map((q, i) => {
    const x = X[i];
    if (q.quoi === 'verin') { const v = verin({ L: 0.62, re: 0.075, rt: 0.032, m: M.gris, ports: false }), g = groupe(v); g.rotation.y = Math.PI / 2; g.position.set(x, yR, 0.5); P('Vérins commandés', g); return { v, a: 0.44, b: -0.06, y: yR - 0.065 }; }
    const r = engrenage(9, 0.032, -0.045, 0.045, 0.03, M.bronze), c = bague(-0.055, 0.055, 0.165, 0.19, M.gris); P('Moteurs commandés', en(groupe(r, c, barre(-0.055, 0.14, 0.03, M.chrome)), x, yR, 0)); return { r, a: 0.13, b: -0.13, y: yR - 0.1 };
  });
  const hA = X.map((x, i) => [[x, H1, zA], [x, H1 + 0.18, zA], [x, rec[i].y - 0.14, rec[i].a], [x, rec[i].y, rec[i].a]]), hB = X.map((x, i) => [[x, H1, -zA], [x, H1 + 0.18, -zA], [x, rec[i].y - 0.14, rec[i].b], [x, rec[i].y, rec[i].b]]);
  P('Boyaux A et B', ...[...hA, ...hB].map((l) => tuyau(l, 0.026, boyau)));
  const hP = [[xe, 0.62, 0], [xe, H1, 0]], hT = [[xT, H1, 0], [xT, 0.62, 0]];
  P('Arrivée de la pompe', tuyau(hP, 0.032, boyau)); P('Retour au réservoir', tuyau(hT, 0.032, boyau)); if (ls) P('Ligne LS vers la pompe', tuyau([[xL, H1, 0.2], [xL, 0.62, 0.2]], 0.014, boyau));
  // ---- huile : un filet par trajet complet, montré seulement quand le tiroir l'ouvre
  const finT = (s, x) => (ls ? [[x, yT, s * zT], [xT, yT, s * zT], [xT, yT, 0], [xT, 0.62, 0]] : [[x, yT, s * zT], [xs, yT, s * zT], [xs, yT, 0], [xs, 0.62, 0]]);
  const tours = X.map((x, i) => [1, -1].map((s) => {
    const h = s > 0 ? hA[i] : hB[i], k = s > 0 ? hB[i] : hA[i], e = RC * 0.82;
    const aller = ls ? [[xe, 0.62, 0], [xe, yG, 0], [x, yG, 0], [x, yG, -0.13], [x, -0.2, -0.13], [x, -0.2, 0.02], [x, -e, 0], [x, -e, s * zA], [x + e, 0, s * zA], [x, e, s * zA], ...h]
      : [[xe, 0.62, 0], [xe, yG, 0], [x, yG, 0], [x, -0.17, 0], [x, -0.17, s * 0.15], [x, -e, s * 0.15], [x, -e, s * zA], [x + e, 0, s * zA], [x, e, s * zA], ...h];
    const retour = [...[...k].reverse(), [x, e, -s * zA], [x + e, 0, -s * zA], [x, -e, -s * zA], [x, -e, -s * zT], ...finT(-s, x)];
    return { s, i, a: filet(aller, M.pression), r: filet(retour, M.retour) };
  })).flat();
  P("Huile qui va au récepteur", ...tours.map((q) => q.a)); P('Huile qui revient', ...tours.map((q) => q.r));
  const traverse = ls ? null : filet([[xe, 0.62, 0], [xe, 0.16, 0], ...X.flatMap((x) => [[x - 0.12, 0.16, 0], [x - 0.12, -0.1, 0], [x, -0.1, 0], [x + 0.0, -RC * 0.8, 0], [x + RC * 0.85, 0, 0], [x, RC * 0.8, 0], [x, 0.16, 0]]), ...(sorte === 'ouvert' ? [[xs, 0.16, 0], [xs, 0.62, 0]] : [[g1 + 0.04, 0.16, 0]])], M.huile);
  if (traverse) P('Huile du passage central', traverse);
  const pousse = filet([[xe, 0.62, 0], [xe, yS, 0], [xe - 0.04, yS, 0]], M.pression), trop = filet([[xe - 0.09, yS, 0], [xe - 0.09, yT, 0.1], [xe - 0.09, yT, zT], ...finT(1, ls ? xT : X[0]).slice(1)], M.retour); P('Huile qui passe par la soupape', trop, pousse);
  const signal = ls ? [actif, second].map((i) => filet([[X[i] + 0.07, 0.06, 0.15], [X[i] + 0.07, yL, 0.13], [X[i] + 0.07, yL, 0], [xL, yL, 0], [xL, yL, 0.2], [xL, 0.62, 0.2]], M.azote, 0.0095, 6)) : []; if (ls) P('Signal LS', ...signal);
  // ---- mouvement
  const D = ls ? 24 : 23, suivi = huileSuivie(), pos = tranches.map((q) => (q.quoi === 'verin' ? 0.08 : 0)), temps = { t: null };
  T((t) => {
    const p = phase(t, D) * D, k = (a, b) => part(p, a, a + 0.6) - part(p, b, b + 0.6), s = X.map(() => 0);
    let force = 0;
    if (ls) { s[actif] = k(4.8, 21); s[second] = k(11.4, 21); } else { s[actif] = k(4.8, 9.8) - k(11, 16) + k(17, 22); force = k(17.8, 21.8); }
    const dt = temps.t == null ? 0 : borne(t - temps.t, 0, 0.1); temps.t = t;
    const ouv = s.map((q) => (Math.abs(q) > 0.55 ? Math.sign(q) : 0)), marche = ouv.some(Boolean), premier = ouv.findIndex(Boolean), bute = force > 0.5;
    s.forEach((q, i) => {
      const z = q * 0.06; tiroirs[i].position.z = z; leviers[i].rotation.x = -Math.atan2(z, 0.13); ress[i].userData.r.position.x = -0.755; ress[i].userData.r.scale.x = 0.155 + z;
      const mA = ouv[i] > 0 ? M.pression : ouv[i] < 0 ? M.retour : M.huile, mB = ouv[i] > 0 ? M.retour : ouv[i] < 0 ? M.pression : M.huile;
      for (const c of [S[i].A.port, S[i].A.an]) teinter(c, mA); for (const c of [S[i].B.port, S[i].B.an]) teinter(c, mB);
      // course du récepteur
      const R = rec[i];
      if (R.v) {
        const c = ls ? (i === actif ? part(p, 5.2, 21) - part(p, 22, 23.8) : part(p, 11.8, 21) - part(p, 22, 23.8)) : bute || p > 17 ? part(p, 17.4, 18) * 0.92 + 0.0 : part(p, 5.2, 9.9) * 0.92 - part(p, 11.4, 16.1) * 0.92;
        R.v.regler(R.v.min + (R.v.max - R.v.min) * (0.04 + borne(p > 21.9 && !ls ? 0.92 * (1 - part(p, 21.9, 22.9)) : c)), ouv[i] < 0 ? -1 : 1);
      } else { pos[i] += dt * 2.2 * ouv[i] * (ls && i === second ? 0.8 : 1); R.r.rotation.x = pos[i]; }
    });
    if (!dehors) {
      const chaud = sorte === 'ferme' || marche; for (const c of [galP, arrivee]) teinter(c, chaud || ls ? M.pression : M.huile);
      S.forEach((o, i) => {
        for (const c of o.pont) teinter(c, ls ? (ouv[i] ? M.pression : M.huile) : chaud ? M.pression : M.huile);
        if (o.trav) { const av = chaud && (sorte === 'ferme' ? !marche || i <= premier : i <= premier); teinter(o.trav[0], av ? M.pression : M.huile); teinter(o.trav[2], av && i < premier ? M.pression : M.huile); teinter(o.trav[1], av && (i < premier || !marche) ? M.pression : M.huile); }
      });
      if (tete) { teinter(tete, chaud ? M.pression : M.huile); teinter(bout, sorte === 'ferme' && !marche ? M.pression : M.huile); }
      billes.forEach((b, i) => { b.position.y = -0.235 + (ouv[i] && !bute ? 0.03 : 0); });
      comp.forEach(([c, r], i) => { const z = ls ? (ouv[i] ? (i === second || !ouv[second] ? 0.0 : 0.035) : 0.05) : 0; c.position.z += (z - c.position.z) * 0.18; r.position.x = 0.2 + c.position.z; r.scale.x = 0.21 - c.position.z; });
      sel.forEach((b, i) => { const v = ouv[i] ? 1 : 0; b.position.z += (-0.03 * v - b.position.z) * 0.2; teinter(lsN[i][0], ouv[i] > 0 ? M.azote : M.huile); });
      cl.position.set(xe - 0.045 - (bute ? 0.035 : 0), yS, 0); so.position.x = g0 - le + 0.005; so.scale.x = Math.max(0.01, cl.position.x - 0.03 - so.position.x);
    }
    for (const q of tours) { const oui = ouv[q.i] === q.s; q.a.visible = q.r.visible = oui && !bute; const v = suivi ? 0.55 : 0; q.a.pousser(t, v); q.r.pousser(t, v); }
    if (traverse) { traverse.visible = !marche; teinter(traverse, sorte === 'ferme' ? M.pression : M.huile); traverse.pousser(t, sorte === 'ouvert' && !marche ? 0.6 : 0); }
    trop.visible = pousse.visible = bute; trop.pousser(t, 0.6); pousse.pousser(t, 0.6);
    signal.forEach((f, j) => { const i = j ? second : actif; f.visible = !!ouv[i] && (j ? true : !ouv[second]); f.pousser(t, 0.3); });
  });
}

/** Bloc foré à deux valves d'équilibrage croisées : tous les passages sont des trous droits, bouchés là où la mèche est entrée. */
export function blocFore({ P, T }, { dehors = false }) {
  const fonte = dehors ? M.gris : M.verre, boyau = dehors ? M.caoutchouc : M.verre, C = 0.3, zc = -0.12, zv = 0.08, zp = 0.22, noyau = (l, r = 0.034, m = M.huile) => dense(tuyau(l, r, m));
  P('Bloc foré', net(boite(1.2, 0.8, 0.7, fonte)));
  const cot = [-1, 1].map((s) => {
    const x = s * C, o = { x, s }, yP = s < 0 ? -0.29 : -0.2; // yP : hauteur du pilotage qui vient de l'autre côté
    o.charge = [noyau([[x, 0.4, zc], [x, 0, zc]]), en(surZ(bague(zc - 0.03, zc + 0.03, 0, 0.07, M.huile)), x)];
    o.vanne = [noyau([[x, -0.4, zv], [x, -0.05, zv]]), en(surZ(bague(zv - 0.03, zv + 0.03, 0.045, 0.075, M.huile)), x)];
    o.pilote = [noyau([[-s * 0.6, yP, zv], [x - s * 0.08, yP, zv]], 0.012), noyau([[x - s * 0.08, yP, zv], [x - s * 0.08, yP, 0.35]], 0.012), noyau([[x - s * 0.08, yP, zp], [x - s * 0.08, 0, zp]], 0.012), en(surZ(bague(zp - 0.02, zp + 0.02, 0.045, 0.082, M.huile)), x)];
    if (!dehors) { P('Passages côté vérin', ...o.charge); P('Passages côté distributeur', ...o.vanne); P('Trous de pilotage croisés', ...o.pilote); }
    P('Bouchons de perçage', en(bague(0, 0.022, 0, 0.03, M.bronze), -s * 0.6 - (s > 0 ? 0.022 : 0), yP, zv), en(surZ(bague(0.34, 0.362, 0, 0.03, M.bronze)), x - s * 0.08, yP, 0));
    // cartouche : clapet, ressort, vis de réglage dehors
    o.cl = surZ(groupe(barre(-0.06, 0.2, 0.016, M.bronze), bague(-0.09, -0.055, 0, 0.044, M.bronze))); o.cl.traverse((q) => { q.userData.net = true; }); o.r = ressort(0.03, 0.006, 5); const rs = surZ(o.r); rs.position.x = x; o.cl.position.x = x;
    P("Cartouches d'équilibrage", en(groupe(surZ(bague(-0.06, -0.045, 0.036, 0.07, M.acier), bague(0.35, 0.41, 0, 0.085, M.acier), bague(0.41, 0.56, 0, 0.05, M.sombre), bague(0.56, 0.64, 0, 0.018, M.acier))), x)); if (!dehors) { P('Clapets', o.cl); P('Ressorts des cartouches', rs); }
    return o;
  });
  const yR = 0.98, v = verin({ L: 0.85, re: 0.1, rt: 0.042, m: M.gris, ports: false }), vg = en(groupe(v), -0.5, yR, zc); P('Vérin tenu', vg);
  const haut = [[[-C, 0.4, zc], [-C, 0.62, zc], [-0.4, 0.74, zc], [-0.4, yR - 0.08, zc]], [[C, 0.4, zc], [C, 0.62, zc], [0.24, 0.74, zc], [0.24, yR - 0.08, zc]]], bas = [-C, C].map((x) => [[x, -0.72, zv], [x, -0.4, zv]]);
  P('Boyaux du vérin', ...haut.map((l) => tuyau(l, 0.028, boyau))); P('Boyaux du distributeur', ...bas.map((l) => tuyau(l, 0.028, boyau)));
  const chemin = (i) => { const x = i ? C : -C; return [[x, -0.72, zv], [x, -0.06, zv], [x + 0.055, 0, zv], [x + 0.045, 0, -0.03], [x + 0.02, 0, zc], [x, 0.06, zc], ...haut[i]]; };
  const F = [0, 1].map((i) => ({ monte: filet(chemin(i), M.pression, 0.015), sort: filet([...chemin(i)].reverse(), M.retour, 0.015), pil: filet([[-cot[i].x, cot[i].s < 0 ? -0.29 : -0.2, zv], [cot[i].x - cot[i].s * 0.08, cot[i].s < 0 ? -0.29 : -0.2, zv], [cot[i].x - cot[i].s * 0.08, cot[i].s < 0 ? -0.29 : -0.2, zp], [cot[i].x - cot[i].s * 0.08, 0, zp]], M.pression, 0.009, 4) }));
  P("Huile qui va au vérin", ...F.map((f) => f.monte)); P('Huile qui revient', ...F.map((f) => f.sort)); P('Huile de pilotage', ...F.map((f) => f.pil));
  T((t) => {
    const p = phase(t, 18) * 18, m = part(p, 0.2, 0.6) - part(p, 5, 5.4), d = part(p, 10, 10.4) - part(p, 15, 15.4), sens = m > 0.5 ? 1 : d > 0.5 ? -1 : 0;
    v.regler(v.min + (v.max - v.min) * (0.06 + 0.86 * (part(p, 0.4, 5.1) - part(p, 10.2, 15.1))), sens < 0 ? -1 : 1);
    cot.forEach((o, i) => {
      const entre = sens === (i ? -1 : 1), sort = sens === (i ? 1 : -1), z = -(entre ? 0.05 : sort ? 0.03 : 0);
      o.cl.position.z += (z - o.cl.position.z) * 0.2; o.r.position.x = 0.2 + o.cl.position.z; o.r.scale.x = 0.15 - o.cl.position.z;
      if (!dehors) { for (const c of o.charge) teinter(c, entre ? M.pression : sort ? M.retour : M.huile); for (const c of o.vanne) teinter(c, entre ? M.pression : M.retour); for (const c of o.pilote) teinter(c, sort ? M.pression : M.retour); }
      F[i].monte.visible = entre; F[i].sort.visible = sort; F[i].pil.visible = sort; F[i].monte.pousser(t, 0.5); F[i].sort.pousser(t, 0.5); F[i].pil.pousser(t, 0.05);
    });
  });
}
banc.vue = [0.62, 0.62, 1]; blocFore.vue = [0.35, 0.35, 1];
banc.hors = /^(Vérins commandés|Moteurs commandés|Boyaux A|Arrivée de la pompe|Retour au|Ligne LS vers)/; blocFore.hors = /^(Vérin tenu|Boyaux du)/; // posés sur la foreuse, ses vrais boyaux les remplacent
