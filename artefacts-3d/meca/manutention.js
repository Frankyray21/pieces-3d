// Carrousel de tiges, direction articulée, positionneur du mât.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, cercle, en, flux, groupe, horsTaille, maille, ouvert, part, phase, plaque, polaire, revol, teinter, tendre, tuyau, verin } from './outils.js';
import { moteurOrbital } from './moteurs.js';
import { POSITIONNEURS, VUES } from './positionneurs.js';

/** Carrousel : croix de Malte à n crans. tiges : quand il y en a plus que de crans, elles suivent une piste en spirale (DU311, P108 et P110) ; bras : le bras de tige de P116 et P118. */
export function carrousel({ P, T }, { n = 12, tiges = 17, bras = true }) {
  const C = 0.42, r = C * Math.sin(Math.PI / n), dem = Math.PI / 2 - Math.PI / n, R = C * Math.cos(Math.PI / n), fentes = [], w = 0.017, L = 1.5, cran = TAU / n;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = (d, s) => { const [y, z] = polaire(d, a); return [y - s * Math.sin(a), z + s * Math.cos(a)]; }; const pr = C - r - 0.02; fentes.push(q(R + 0.012, -0.075), q(R + 0.018, -w), q(pr, -w), q(pr - 0.012, 0), q(pr, w), q(R + 0.018, w), q(R + 0.012, 0.075)); }
  const a0 = 2.5 * cran, rs = (s) => 0.5 - (0.115 * s) / TAU, bout = rs((tiges - 1) * cran); // la spirale part de la sortie, du côté du bras, et rentre vers le centre
  // disques à fentes radiales : ils poussent les tiges, la piste fixe règle leur rayon
  const enc = (x) => { const c = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) * cran, u = (d, s) => { const [y, z] = polaire(d, a); return [y - s * Math.sin(a), z + s * Math.cos(a)]; }, e = 0.052; c.push(u(0.53, -e - 0.012), u(0.52, -e), u(bout - 0.005, -e)); for (let j = 1; j < 6; j++) { const g = Math.PI * (j / 6); c.push(u(bout - 0.005 - e * Math.sin(g), -e * Math.cos(g))); } c.push(u(bout - 0.005, e), u(0.52, e), u(0.53, e + 0.012)); } return plaque(c, x, x + 0.018, M.rouge, [cercle(0.06)]); };
  const tam = groupe(plaque(fentes, 0, 0.03, M.acier, [cercle(0.04)]), enc(-0.35), enc(-L + 0.15), barre(-L, 0.06, 0.045, M.gris)); P('Croix de Malte, tambour et flasques', tam);
  const piste = (x) => { const de = -0.42 * cran, a = (tiges - 0.6) * cran, N = 130, ext = [], int = []; for (let i = 0; i <= N; i++) { const s = de + ((a - de) * i) / N; ext.push(polaire(rs(s) + 0.0565, a0 + s)); int.push(polaire(rs(s) + 0.0495, a0 + s)); } return plaque([...ext, ...int.reverse()], x, x + 0.05, M.sombre); };
  P("Piste en spirale : plaques d'usure", piste(-0.3), piste(-L + 0.19));
  const ti = groupe(), Ti = Array.from({ length: tiges }, () => { const g = groupe(barre(-L, -0.1, 0.047, M.chrome), bague(-L, -L + 0.1, 0.04, 0.049, M.bronze), bague(-0.2, -0.1, 0.04, 0.049, M.bronze)); ti.add(g); return g; }); P('Tiges', ti);
  const me = groupe(bague(-0.05, -0.02, 0, r + 0.03, M.bronze), en(barre(-0.03, 0.045, 0.0155, M.chrome), 0, r, 0), barre(-0.05, 0.12, 0.016, M.acier), plaque(Array.from({ length: 40 }, (_, i) => { const a = dem + ((TAU - 2 * dem) * i) / 39; return polaire(r * 0.72, a); }), 0, 0.03, M.bronze)); const mw = en(groupe(me), 0, C, 0); mw.rotation.x = Math.PI; P('Meneur et doigt', mw);
  const mt = moteurOrbital(0, { e: 0.7, sortie: 0.04 }), mg = en(groupe(mt.corps, mt.fond, mt.anneau, mt.rotor, mt.cases, mt.arbre), 0.12, C, 0); P('Moteur orbital', mg);
  // l'arbre est placé pour que la pince finisse sur l'axe de forage du modèle ; sa vraie place est à mesurer
  // bras de tige : un arbre porte deux bras, chacun poussé par son vérin ; au bout, une pince à vérin
  const Pv = [0.268, 0.857], [ey, ez] = polaire(rs(0), a0), dy = ey - Pv[0], dz = ez - Pv[1], Lb = Math.hypot(dy, dz), b0 = Math.atan2(dz, dy), ouvre = -40 * RAD, X1 = -0.42, X2 = -1.26, Xm = -0.84, br = groupe(), J = [], serre = [], V = [];
  if (bras) {
    P('Bras : arbre vertical', horsTaille(en(groupe(barre(-L, -0.1, 0.03, M.chrome), ...[-L + 0.02, -0.16].map((x) => bague(x, x + 0.05, 0.03, 0.06, M.noir))), 0, ...Pv)));
    const pl = (x, e, y0, y1, l0, l1, m) => plaque([[y0, -l0], [y1, -l1], [y1, l1], [y0, l0]], x - e / 2, x + e / 2, m);
    br.add(...[X1, X2].flatMap((x) => [bague(x - 0.035, x + 0.035, 0.03, 0.055, M.jaune), pl(x, 0.03, 0.05, Lb - 0.12, 0.045, 0.04, M.jaune), pl(x, 0.022, -0.17, -0.04, 0.025, 0.045, M.jaune)]), en(boite(X1 - X2, 0.05, 0.05, M.jaune), Xm, Lb - 0.14, 0));
    for (const s of [-1, 1]) { const j = groupe(...[-0.09, 0.09].map((x) => plaque(Array.from({ length: 13 }, (_, i) => { const a = (s * (35 + (150 * i) / 12)) * RAD; return [0.115 + 0.075 * Math.cos(a + (s > 0 ? 0 : 0)) * 1, s * 0 + 0.075 * Math.sin(a) - s * 0.022]; }).concat(Array.from({ length: 13 }, (_, i) => { const a = (s * (185 - (150 * i) / 12)) * RAD; return [0.115 + 0.051 * Math.cos(a), 0.051 * Math.sin(a) - s * 0.022]; })), x - 0.014, x + 0.014, M.sombre)), en(barre(-0.12, 0.12, 0.012, M.acier), 0, 0.03, s * 0.022)); const w = en(groupe(j), Xm, Lb - 0.115, s * 0.022); br.add(w); J.push([w, s]); }
    const pv = verin({ L: 0.13, re: 0.026, rt: 0.011, m: M.noir, ports: false }); br.add(pv); serre.push(pv);
    P('Bras : bras pivotants et pince', horsTaille(en(br, 0, ...Pv)));
    for (const x of [X1, X2]) { const v = verin({ L: 0.27, re: 0.032, rt: 0.014, m: M.noir }); V.push([v, x]); } P('Bras : vérins de pivotement', ...V.map(([v]) => horsTaille(v)));
  }
  const D = 8, m = 2, cycle = 2 * m * D; // deux tiges sorties, puis rangées : le moteur tourne alors dans l'autre sens
  T((t) => {
    const q = phase(t, cycle) * 2 * m, k = Math.floor(q), f = q - k, sort = k < m, rang = sort ? k : 2 * m - 1 - k; // rang : tiges déjà parties
    // sortie : le bras prend la tige, puis le cran avance ; rangement : le cran recule, puis le bras rend la tige
    const g = sort ? f : 1 - f, u = part(g, 0.66, 0.97), x = -Math.PI + u * TAU, fx = (v) => Math.atan2(r * Math.sin(v), C - r * Math.cos(v)), b = Math.max(-dem, Math.min(dem, x)), av = rang + 0.5 + fx(b) / cran;
    me.rotation.x = x; mt.tourner((rang + u) * TAU, sort ? 1 : -1); tam.rotation.x = -av * cran;
    const pince = part(g, 0.1, 0.17) - part(g, 0.42, 0.48), va = bras ? part(g, 0.18, 0.38) - part(g, 0.5, 0.64) : 0, an = ouvre * va, [oy, oz] = polaire(Lb, b0 + an);
    Ti.forEach((o, i) => { const s = (i - av) * cran, parti = i < rang || (i === rang && g > 0.45), porte = i === rang && !parti; o.visible = !parti; if (porte) en(o, 0, Pv[0] + oy, Pv[1] + oz); else en(o, 0, ...polaire(rs(Math.max(s, 0)), a0 + s)); });
    if (!bras) return;
    br.rotation.x = b0 + an; for (const [w_, s] of J) w_.rotation.x = -s * (1 - pince) * 0.42; tendre(serre[0], [Xm - 0.0, Lb - 0.33, 0], [Xm, Lb - 0.155 + 0.012 * pince, 0], pince > 0.5 ? 1 : -1);
    for (const [v, xx] of V) { const [ty, tz] = polaire(-0.15, b0 + an); tendre(v, [xx, Pv[0] + 0.48, Pv[1] + 0.12], [xx, Pv[0] + ty, Pv[1] + tz], g < 0.45 ? 1 : -1); }
  });
}

/** Direction articulée de la BTI 4845 (P187, P197, schéma 628-2440) : deux vérins parallèles, un de chaque côté de l'axe, et la soupape proportionnelle qui les alimente. */
export function direction({ P, T }, {}) {
  const MAX = 0.6, zc = 0.17, Cadre = (s, m) => { const g = groupe(...[-1, 1].map((q) => en(boite(0.8, 0.09, 0.05, m), s * 0.66, 0, q * 0.25)), en(boite(0.05, 0.09, 0.45, m), s * 1.05, 0, 0), en(boite(0.05, 0.16, 0.55, m), s * 0.3, 0, 0), ...[-1, 1].map((q) => en(boite(0.3, 0.024, 0.15, m), s * 0.14, q * 0.075 + s * 0.013, 0)));
    for (const z of [-0.45, 0.45]) { const w = en(groupe(revol([[-0.09, 0.1], [-0.08, 0.2], [0.08, 0.2], [0.09, 0.1]], M.caoutchouc), bague(-0.06, 0.06, 0.02, 0.1, M.gris)), s * 0.7, 0, z); w.rotation.y = Math.PI / 2; g.add(w); } const es = en(groupe(barre(-0.42, 0.42, 0.03, M.sombre)), s * 0.7, 0, 0); es.rotation.y = Math.PI / 2; g.add(es, ...[-1, 1].map((q) => en(boite(0.06, 0.03, 0.05, m), s * 0.26, 0.095, q * zc))); return g; };
  const ar = Cadre(-1, M.jaune), av = Cadre(1, M.jaune); P('Châssis arrière', ar); P('Châssis avant', av); P("Axe d'articulation : deux pivots", ...[-1, 1].map((q) => en(groupe(maille(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 28), M.acier), en(maille(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 6), M.acier), 0, q * 0.055, 0)), 0, q * 0.075, 0)));
  // butées : elles arrêtent le pliage avant que les vérins arrivent au bout
  const bz = 0.24, bu = [-1, 1].map((q) => en(boite(0.07, 0.06, 0.05, M.rouge), -0.245, 0.0, q * bz)), bv = [-1, 1].map((q) => en(boite(0.05, 0.06, 0.05, M.rouge), 0.1 + 0.0, 0, q * bz)); P('Butées', ...bu); av.add(...bv.map((o) => { o.position.x = 0.252; return o; }));
  const V = [1, -1].map(() => verin({ L: 0.27, re: 0.036, rt: 0.016, m: M.noir, o: ouvert(-130, 40), ports: false })); P('Vérins de direction, un de chaque côté', ...V);
  const raccords = V.map((v) => { const tb = groupe(en(boite(0.03, 0.03, 0.03, M.sombre), 0.02, 0.045, 0), en(boite(0.03, 0.03, 0.03, M.sombre), 0.245, 0.045, 0), tuyau([[-0.02, 0.075, 0.0], [0.06, 0.075, 0], [0.2, 0.075, 0], [0.245, 0.05, 0]], 0.008, M.acier)); v.add(tb); return tb; }); void raccords;
  // soupape proportionnelle sur le châssis arrière : tiroir vu en coupe, huile de la pompe au centre
  const X = -0.72, Y = 0.36, o = ouvert(-80, 80), corps = en(groupe(revol([[-0.21, 0.02], [-0.21, 0.066], [0.21, 0.066], [0.21, 0.02], [0.2, 0.02], [0.2, 0.034], [-0.2, 0.034], [-0.2, 0.02]], M.gris, o), ...[-1, 1].map((q) => en(barre(-0.05, 0.05, 0.034, M.noir), q * 0.26, 0, 0))), X, Y, 0), tir = en(groupe(barre(-0.21, 0.21, 0.012, M.chrome), ...[-0.13, -0.045, 0.045, 0.13].map((q) => bague(q - 0.022, q + 0.022, 0, 0.0335, M.chrome))), X, Y, 0);
  P('Soupape de direction : corps', corps, en(boite(0.05, 0.27, 0.05, M.jaune), X, 0.17, 0)); P('Soupape de direction : tiroir', tir);
  const co = groupe(en(maille(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 14), M.noir), 0, 0.08, 0), en(maille(new THREE.SphereGeometry(0.024, 18, 14), M.noir), 0, 0.17, 0)); P('Commande du conducteur', en(boite(0.09, 0.03, 0.09, M.sombre), -1.0, 0.43, 0), en(boite(0.04, 0.38, 0.04, M.jaune), -1.0, 0.23, 0), en(co, -1.0, 0.445, 0), tuyau([[-1.0, 0.41, 0.04], [-0.99, 0.38, 0.09], [-0.9, 0.35, 0.05], [X - 0.3, Y, 0]], 0.006, M.noir));
  const cap = en(groupe(maille(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 24), M.bleu), en(boite(0.09, 0.01, 0.018, M.acier), 0.045, 0.02, 0)), 0, 0.165, 0); P("Capteur d'angle", cap, tuyau([[0, 0.18, 0], [-0.1, 0.26, 0.02], [-0.35, 0.3, 0.06], [X + 0.31, Y, 0]], 0.005, M.noir));
  // A alimente le fond du vérin gauche et le côté tige du vérin droit ; B fait l'inverse
  const fond = (z) => [-0.265, 0.17, z], tig = (z) => [-0.29, 0.175, z], boy = (xs, but, dz) => [[X + xs, Y - 0.05, dz * 0.4], [X + xs, Y - 0.12, dz], [-0.5, 0.2 + Math.abs(dz) * 0.2, (but[2] + dz) / 2], [but[0] - 0.05, but[1] + 0.02, but[2]], but];
  const lA = [boy(-0.085, fond(zc), 0.08), boy(-0.085, tig(-zc), -0.03)], lB = [boy(0.085, fond(-zc), -0.08), boy(0.085, tig(zc), 0.03)], ligne = (l, m) => { const f = flux(l, m, { n: 15, r: 0.0085 }); return [groupe(tuyau(l, 0.0125, M.verre), f), f]; }, cA = lA.map((l) => ligne(l, M.pression)), cB = lB.map((l) => ligne(l, M.retour));
  P('Boyaux A', ...cA.map(([g]) => g)); P('Boyaux B', ...cB.map(([g]) => g));
  const [gp, fp] = ligne([[X - 0.02, 0.1, 0.26], [X - 0.01, 0.2, 0.2], [X, Y - 0.06, 0.05], [X, Y - 0.02, 0]], M.pression), [gt, ft] = ligne([[X + 0.17, Y - 0.02, 0], [X + 0.19, Y - 0.08, 0.05], [X + 0.2, 0.2, 0.2], [X + 0.2, 0.1, 0.26]], M.retour); P('Arrivée de la pompe', gp); P('Retour au réservoir', gt);
  let q = 0, avant = null, qa = 0;
  T((t) => {
    const p = phase(t, 16), a = MAX * (part(p, 0.05, 0.2) - 2 * part(p, 0.32, 0.6) + part(p, 0.74, 0.9)), v = (part(p, 0.03, 0.07) - part(p, 0.18, 0.21)) - (part(p, 0.3, 0.34) - part(p, 0.58, 0.61)) + (part(p, 0.72, 0.76) - part(p, 0.88, 0.91)), dt = avant == null ? 0 : Math.min(0.1, Math.max(0, t - avant)); avant = t; q += dt * Math.abs(v); qa += dt * v;
    av.rotation.y = a; cap.rotation.y = a; tir.position.x = X + 0.04 * v; co.rotation.x = 0.4 * v;
    [1, -1].forEach((s, i) => { const z = s * zc, bx = 0.26, B = [bx * Math.cos(a) + z * Math.sin(a), 0.125, -bx * Math.sin(a) + z * Math.cos(a)]; tendre(V[i], [-0.26, 0.125, z], B, s * v); });
    const mA = v > 0.1 ? M.pression : v < -0.1 ? M.retour : M.huile, mB = v > 0.1 ? M.retour : v < -0.1 ? M.pression : M.huile; for (const [, f] of cA) { teinter(f, mA); f.avancer(qa * 0.35); } for (const [, f] of cB) { teinter(f, mB); f.avancer(-qa * 0.35); } fp.avancer(q * 0.5); ft.avancer(q * 0.5);
  });
}

/** Positionneur : deux vérins lèvent le bras, un vérin bascule la glissière (Diamec U6) ; type : 'stm', 'dr600' ou 'lp12' pour la construction des autres. */
export function positionneur({ P, T }, { type = null }) {
  if (POSITIONNEURS[type]) { POSITIONNEURS[type]({ P, T }); return; }
  P('Socle', en(boite(0.9, 0.06, 0.5, M.jaune), 0.05, -0.05, 0), en(boite(0.06, 0.24, 0.05, M.jaune), 0, 0.1, 0.17), en(boite(0.06, 0.24, 0.05, M.jaune), 0, 0.1, -0.17), en(boite(0.1, 0.1, 0.3, M.jaune), 0.35, 0.03, 0));
  const Lb = 1.1, bras = groupe(en(boite(Lb, 0.12, 0.05, M.jaune), Lb / 2, 0, 0.1), en(boite(Lb, 0.12, 0.05, M.jaune), Lb / 2, 0, -0.1), en(boite(0.05, 0.12, 0.2, M.jaune), 0.7, 0, 0)); P('Bras', en(bras, 0, 0.18, 0));
  const gl = groupe(en(boite(2.2, 0.07, 0.16, M.gris), 0.1, 0.09, 0), en(boite(0.3, 0.12, 0.2, M.jaune), 0.45, 0.19, 0), en(barre(-1.1, 1.3, 0.025, M.chrome), 0, 0.27, 0), en(boite(0.12, 0.14, 0.12, M.jaune), 0, 0.02, 0), en(boite(0.12, 0.14, 0.08, M.sombre), -0.42, 0.0, 0)); P('Glissière', gl);
  const V = [0.19, -0.19].map(() => verin({ L: 0.34, re: 0.04, rt: 0.018, m: M.noir })), B = verin({ L: 0.21, re: 0.036, rt: 0.016, m: M.noir }); P('Vérins de levage', ...V); P('Vérin de bascule', B);
  T((t) => { const p = phase(t, 14), a = (28 + 26 * (part(p, 0.02, 0.35) - part(p, 0.6, 0.95))) * RAD, s = p < 0.45 ? 1 : -1, i = (62 * (part(p, 0.15, 0.5) - part(p, 0.55, 0.9))) * RAD, si = p < 0.52 ? 1 : -1; bras.rotation.z = a; const at = (d, h) => [d * Math.cos(a) - h * Math.sin(a), 0.18 + d * Math.sin(a) + h * Math.cos(a)]; const [x, y] = at(Lb, 0); gl.position.set(x, y, 0); gl.rotation.z = i; [0.17, -0.17].forEach((z, k) => { const [bx, by] = at(0.62, -0.02); tendre(V[k], [0.38, 0.05, z], [bx, by, z], s); }); const [cx, cy] = at(0.42, 0.06), ex = -0.42, ey = 0.0, E = [x + ex * Math.cos(i) - ey * Math.sin(i), y + ex * Math.sin(i) + ey * Math.cos(i), 0]; tendre(B, [cx, cy, 0], E, si); });
}

carrousel.vue = [0.9, 0.35, 0.8];
direction.vue = [-0.25, 1, 0.8];
positionneur.vue = (o) => VUES[o?.type] || [0.3, 0.3, 1];
