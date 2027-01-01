// Circuit d'huile complet, distributeur à tiroir, soupapes de décharge.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, arrondir, bague, barre, boite, courbe, debout, doux, en, engrenage, engrene, estFerme, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, ressort, revol, souder, stade, teinter, tuyau, verin, volume } from './outils.js';
import { boyau, cadran, contreHachure, tailler } from './appoints.js';
import { ecrou, plaquette, ressortVif, torique } from './quincaillerie.js';
import { bloc, devantPlan, foret, pave, soustraire, unir } from './solide.js';
import { coule } from './commun.js';

export function circuit({ P, T }, { noms = {} }) {
  const N = (k, d) => noms[k] || d, res = groupe(en(boite(0.7, 0.5, 0.4, M.verre), -1.1, -0.45, 0), en(boite(0.68, 0.32, 0.38, new THREE.MeshStandardMaterial({ color: 0xd99a24, transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.2 })), -1.1, -0.53, 0)); P(N('reservoir', 'Réservoir'), res);
  // pompe à engrenages dessinée de face : axe Z
  const Z = (o) => { const g = groupe(o); g.rotation.y = -Math.PI / 2; return g; }; // X local → Z
  const e1 = engrenage(12, 0.0115, -0.05, 0.05, 0.02), e2 = engrenage(12, 0.0115, -0.05, 0.05, 0.02), pc = groupe(plaque(stade(0.115, 0.115, [0.138, 0]), -0.075, 0.055, M.gris, [stade(0.08, 0.08, [0.138, 0])]), plaque(stade(0.1, 0.1, [0.138, 0]), -0.075, -0.06, M.gris));
  const pz = en(Z(groupe(pc)), -0.4, -0.4, 0), e1g = en(Z(e1), -0.4, -0.4, 0), e2g = en(Z(groupe(en(groupe(e2), 0, 0.138, 0))), -0.4, -0.4, 0); P(N('pompe', 'Pompe (schéma)'), pz, e1g, e2g);
  // distributeur à tiroir
  const o = ouvert(-70, 110), y = 0.32, c0 = groupe(); c0.position.set(0.15, y, 0);
  c0.add(revol([[-0.36, 0.05], [-0.36, 0.1], [0.36, 0.1], [0.36, 0.05]], M.gris, o)); for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) c0.add(bague(x - 0.022, x + 0.022, 0.05, 0.078, x === 0 ? M.pression : Math.abs(x) > 0.2 ? M.retour : M.huile, { ...o, a0: o.a0 + 0.01, da: o.da - 0.02 })); P(N('distributeur', 'Distributeur : corps'), c0);
  const tir = groupe(barre(-0.42, 0.42, 0.024, M.chrome)); for (const x of [-0.12, 0.12]) tir.add(bague(x - 0.034, x + 0.034, 0, 0.049, M.chrome)); for (const x of [-0.33, 0.33]) tir.add(bague(x - 0.03, x + 0.03, 0, 0.049, M.chrome)); P('Tiroir', en(groupe(tir), 0.15, y, 0));
  const lev = groupe(en(boite(0.02, 0.34, 0.02, M.noir), 0, 0.17, 0), en(maille(new THREE.SphereGeometry(0.035, 20, 14), M.rouge), 0, 0.35, 0)); P('Levier', en(groupe(lev), -0.3, y + 0.02, 0));
  const v = verin({ L: 0.62, re: 0.075, rt: 0.032, m: M.gris, ports: false }), vg = en(groupe(v), 0.02, 0.98, 0); P(N('verin', "Vérin (avance, bascule…)"), vg);
  const ref = groupe(en(boite(0.42, 0.34, 0.02, M.noir), 0.95, -0.02, -0.03)); for (let i = 0; i < 9; i++) ref.add(en(boite(0.4, 0.012, 0.09, M.acier), 0.95, -0.17 + i * 0.0375, 0)); const he = en(Z(groupe(...Array.from({ length: 6 }, (_, i) => { const b = boite(0.012, 0.13, 0.05, M.noir); const a = (i / 6) * TAU; b.position.set(0, ...polaire(0.075, a)); b.rotation.x = a; return b; }), bague(-0.02, 0.02, 0, 0.03, M.noir))), 0.95, -0.02, 0.09); P(N('refroidisseur', 'Refroidisseur'), ref, he);
  const fi = groupe(revol([[-0.17, 0], [-0.17, 0.085], [0.17, 0.085], [0.17, 0], [0.155, 0], [0.155, 0.072], [-0.155, 0.072], [-0.155, 0]], M.bleu, o)); const el = groupe(...Array.from({ length: 32 }, (_, i) => { const b = boite(0.26, 0.028, 0.003, M.jaune), a = (i / 32) * TAU; b.position.set(0, ...polaire(0.045, a)); b.rotation.x = a; return b; })); const fg = en(groupe(fi, el), 0.35, -0.5, 0); P(N('filtre', 'Filtre de retour'), fg);
  const so = groupe(revol([[-0.1, 0.02], [-0.1, 0.05], [0.12, 0.05], [0.12, 0.02]], M.gris, o)), cb = groupe(maille(new THREE.SphereGeometry(0.02, 16, 12), M.chrome)), rs = ressort(0.014, 0.0025, 6); rs.position.x = 0.02; rs.scale.x = 0.09; so.add(cb, rs); P('Soupape de décharge', en(groupe(so), -0.72, -0.02, 0)); cb.position.x = 0.0;
  const L = { asp: [[-0.95, -0.55, 0], [-0.7, -0.62, 0], [-0.55, -0.55, 0], [-0.5, -0.33, 0]], pr: [[-0.3, -0.33, 0], [-0.2, -0.3, 0], [-0.15, -0.1, 0], [0.12, 0.05, 0], [0.15, 0.22, 0]], dec: [[-0.15, -0.1, 0], [-0.35, -0.02, 0], [-0.6, -0.02, 0]], dec2: [[-0.82, -0.02, 0], [-1.0, -0.05, 0], [-1.05, -0.35, 0]], a: [[0.03, 0.42, 0], [0.0, 0.62, 0], [0.06, 0.8, 0], [0.08, 0.9, 0]], b: [[0.27, 0.42, 0], [0.4, 0.62, 0], [0.55, 0.8, 0], [0.56, 0.9, 0]], r: [[0.39, 0.25, 0], [0.6, 0.18, 0], [0.8, 0.12, 0.02]], r0: [[-0.09, 0.22, 0], [-0.05, 0.1, -0.12], [0.4, 0.06, -0.12], [0.76, 0.06, 0.0]], r2: [[1.1, -0.18, 0], [1.05, -0.45, 0], [0.55, -0.5, 0]], r3: [[0.16, -0.5, 0], [-0.1, -0.62, 0], [-0.7, -0.68, 0.05], [-0.95, -0.5, 0.05], [-0.98, -0.3, 0.05]] };
  const F = {}, bl = (k, mt, n) => { F[k] = flux(L[k], mt, { n, r: huileSuivie() ? 0.0165 : 0.013 }); return groupe(tuyau(L[k], 0.02, M.verre), F[k]); };
  P("Conduite d'aspiration", bl('asp', M.retour, 9)); P('Conduite de pression', bl('pr', M.pression, 13), bl('dec', M.pression, 7), bl('dec2', M.retour, 7)); P('Conduites A et B', bl('a', M.pression, 8), bl('b', M.retour, 8)); P('Conduites de retour', bl('r', M.retour, 6), bl('r0', M.retour, 12), bl('r2', M.retour, 10), bl('r3', M.retour, 16));
  // huile suivie : passages dans le distributeur, selon le côté où est le tiroir
  const pas = huileSuivie() ? [[[0.15, 0.22], [0.15, 0.28], [0.05, 0.36], [0.03, 0.42]], [[0.27, 0.42], [0.27, 0.36], [0.37, 0.3], [0.39, 0.25]], [[0.15, 0.22], [0.15, 0.28], [0.25, 0.36], [0.27, 0.42]], [[0.03, 0.42], [0.03, 0.36], [-0.07, 0.3], [-0.09, 0.22]]].map((l, i) => flux(l.map(([x, y_]) => [x, y_, 0.055]), i % 2 ? M.retour : M.pression, { n: 6, r: 0.013 })) : [];
  const tour = huileSuivie() ? [[-1, -0.4], [1, -0.262]].map(([s, yc]) => flux([-0.5 * Math.PI, -0.3 * Math.PI, 0, 0.3 * Math.PI, 0.5 * Math.PI].map((a) => [-0.4 + 0.088 * Math.sin(a), yc + s * 0.088 * Math.cos(a), 0.03]), M.huile, { n: 9, r: 0.0165 })) : [];
  if (pas.length) { P('Huile dans la pompe', ...tour); P('Passages ouverts par le tiroir', ...pas); }
  let q = 0, pr = 0, qa = 0, qd = 0;
  T((t) => { const Tc = 10, p = phase(t, Tc), s = part(p, 0.04, 0.09) - part(p, 0.44, 0.49) - part(p, 0.54, 0.59) + part(p, 0.94, 0.99), dt = Math.min(0.1, Math.max(0, t - pr)); pr = t; const ouv = Math.abs(s) > 0.5; q += dt; if (ouv) qa += dt * Math.sign(s); if (!ouv) qd += dt; tir.position.x = -0.055 * s; lev.rotation.z = 0.35 * s; const x = part(p, 0.09, 0.44) - part(p, 0.59, 0.94), D = v.min + (v.max - v.min) * (0.08 + 0.84 * x); v.regler(D, s >= 0 ? 1 : -1); e1.rotation.x = q * 2.4; e2.rotation.x = engrene(q * 2.4, 12, 12, 0); he.children[0].rotation.x = q * 5; F.asp.avancer(q * 0.5); F.pr.avancer(q * 0.4); const ma = s >= 0 ? M.pression : M.retour, mb = s >= 0 ? M.retour : M.pression; teinter(F.a, ma); teinter(F.b, mb); F.a.avancer(qa * 0.7); F.b.avancer(-qa * 0.7); F.r.visible = true; F.r.avancer(Math.max(0, qa) * 0.8); F.r0.avancer(-Math.min(0, qa) * 0.5 + 0); F.r2.avancer(q * 0.5); F.r3.avancer(q * 0.35); F.dec.avancer(qd * 0.6); F.dec2.avancer(qd * 0.6); pas.forEach((f, i) => { f.visible = ouv && (i < 2) === s > 0; f.avancer(Math.abs(qa) * 1.1 + q * 0.5); }); for (const f of tour) f.avancer(q * 0.9); cb.position.x = ouv ? -0.075 : -0.05 + 0.004 * Math.sin(t * 40); rs.position.x = cb.position.x + 0.02; rs.scale.x = 0.12 - rs.position.x; });
}

/** Distributeur 4/3 à centre fermé, coupé dans la longueur : les passages percés dans le bloc sont à ciel ouvert. */
export function distributeur({ P, T }, { dehors = false }) {
  const e = 0.13, h = 0.3, rb = 0.066, L = 0.75, haut = [[-L, -0.2], [-0.12, 0.12], [0.2, L]], bas = [[-L, -0.4], [-0.32, -0.04], [0.04, 0.32], [0.4, L]], corps = groupe();
  const bloc = ([a, b], y0, y1) => { const w = b - a - 0.0002; corps.add(en(boite(w, y1 - y0, e, M.gris), (a + b) / 2, (y0 + y1) / 2, -e / 2)); corps.add(en(boite(w - 0.004, y1 - y0 - 0.004, 0.003, M.coupe), (a + b) / 2, (y0 + y1) / 2, 0.0005)); };
  if (!dehors) { haut.forEach((s) => bloc(s, rb, h)); bas.forEach((s) => bloc(s, -h, -rb)); corps.add(en(boite(2 * L, 2 * h, 0.03, M.gris), 0, 0, -e - 0.012)); } else corps.add(boite(2 * L, 2 * h, 2 * e, M.gris), ...[-0.62, 0.62].flatMap((x) => [-0.2, 0.2].map((y) => { const q = maille(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 6).rotateX(Math.PI / 2), M.acier); return en(q, x, y, e + 0.012); })));
  P('Bloc et ses passages', corps);
  const ti = groupe(barre(-0.98, 0.86, 0.026, M.chrome)); for (const [x, w] of [[-0.16, 0.06], [0.16, 0.06], [-0.56, 0.06], [0.56, 0.06]]) ti.add(bague(x - w, x + w, 0, rb * 0.97, M.chrome), bague(x - w * 0.3, x - w * 0.18, 0.06, rb * 0.972, M.noir), bague(x + w * 0.18, x + w * 0.3, 0.06, rb * 0.972, M.noir));
  P('Tiroir', ti);
  const o = ouvert(-90, 90), ch = [volume(0.027, rb * 0.9, M.retour, o), volume(0.027, rb * 0.9, M.pression, o), volume(0.027, rb * 0.9, M.retour, o)]; if (!dehors) P("Huile autour du tiroir", ...ch);
  const canal = (x, y0, y1, mat) => en(boite(0.078, Math.abs(y1 - y0), e * 0.8, mat), x, (y0 + y1) / 2, -e * 0.5), cA = canal(-0.16, rb * 0.6, h, M.huile), cB = canal(0.16, rb * 0.6, h, M.huile), cP = canal(0, -h, -rb * 0.6, M.pression), cT = [-0.36, 0.36].map((x) => canal(x, -h, -rb * 0.6, M.retour));
  if (!dehors) { P('Passage A', cA); P('Passage B', cB); P('Passage P : pression', cP); P('Passages T : retour', ...cT); }
  // rappel au centre : un ressort dans le chapeau de droite
  const cap = revol([[L, 0.0], [L, 0.12], [L + 0.26, 0.12], [L + 0.26, 0], [L + 0.24, 0], [L + 0.24, 0.1], [L + 0.004, 0.1], [L + 0.004, 0.03]], M.sombre, ouvert(-60, 100)), rs = ressort(0.06, 0.008, 6), ron = bague(0, 0.014, 0.012, 0.09, M.acier); P('Ressort de rappel au centre', cap, rs, ron);
  // levier à pivot : la poignée part à l'opposé du tiroir
  const py = 0.2, lev = groupe(en(boite(0.035, 0.52, 0.035, M.noir), 0, 0.28, 0), en(maille(new THREE.SphereGeometry(0.055, 24, 16), M.rouge), 0, 0.56, 0), en(boite(0.045, py + 0.04, 0.025, M.acier), 0, -py / 2, 0.035), en(maille(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 20).rotateX(Math.PI / 2), M.chrome), 0, 0, 0));
  P('Levier', en(lev, -0.98, py, 0), en(boite(0.09, 0.12, 0.12, M.sombre), -0.79, 0, 0), en(boite(0.25, 0.04, 0.05, M.sombre), -0.86, py, -0.045));
  const y1 = 0.92, v = verin({ L: 0.8, re: 0.11, rt: 0.045, m: M.gris, ports: false }), vg = en(groupe(v), -0.45, y1, 0); P('Vérin commandé', vg);
  const rA = [[-0.16, h, -0.03], [-0.16, 0.48, -0.02], [-0.33, 0.6, 0], [-0.33, 0.83, 0]], rB = [[0.16, h, -0.03], [0.16, 0.5, -0.02], [0.27, 0.62, 0], [0.27, 0.83, 0]], rP = [[0, -0.62, -0.05], [0, -h, -0.05]], rT = [-0.36, 0.36].map((x) => [[x, -h, -0.05], [x, -0.62, -0.05]]);
  const tu = (l, r) => tuyau(l, r, dehors ? M.caoutchouc : M.verre), fA = flux(rA, M.pression, { n: 9, r: 0.018 }), fB = flux(rB, M.retour, { n: 9, r: 0.018 }), fP = flux(rP, M.pression, { n: 6, r: 0.018 }), fT = rT.map((l) => flux(l, M.retour, { n: 6, r: 0.018 }));
  P('Boyau A', tu(rA, 0.032), fA); P('Boyau B', tu(rB, 0.032), fB); P('Arrivée de la pompe', tu(rP, 0.032), fP); P('Retours au réservoir', ...rT.map((l) => tu(l, 0.032)), ...fT);
  const c = [fA, fB, fP, ...fT].map(coule);
  // huile suivie : passages dans le bloc, autour du tiroir, pour chaque position
  const pas = huileSuivie() ? [[0, -0.16, 1], [0.16, 0.36, 1], [0, 0.16, -1], [-0.16, -0.36, -1]].map(([a, b, cote], i) => { const s = i % 2 ? -1 : 1, d = (y) => [y, -0.05], [y0, z0] = d(-h * s), [y3, z3] = d(h * s); return [flux([[a, y0, z0], [a, -0.09 * s, z0], [a * 0.75 + b * 0.25, 0, -0.005], [a * 0.25 + b * 0.75, 0, -0.005], [b, 0.09 * s, z3], [b, y3, z3]], i % 2 ? M.retour : M.pression, { n: 11, r: 0.017 }), cote]; }) : [];
  if (pas.length) P('Passages ouverts par le tiroir', ...pas.map(([f]) => f)); const cp = pas.map(([f]) => coule(f));
  T((t) => {
    // s = 1 : tiroir à gauche, P vers A, la tige sort ; s = -1 : tiroir à droite, P vers B
    const p = phase(t, 16), s = part(p, 0.2, 0.25) - part(p, 0.48, 0.53) - part(p, 0.66, 0.71) + part(p, 0.94, 0.99), x = -0.1 * s, ouv = Math.abs(s) > 0.6 ? Math.sign(s) : 0;
    ti.position.x = x; lev.rotation.z = Math.atan2(x, py); en(ron, 0.86 + x, 0, 0); rs.position.x = 0.874 + x; rs.scale.x = L + 0.24 - 0.874 - x;
    ch[0].regler(-0.5 + x, -0.22 + x); ch[1].regler(-0.1 + x, 0.1 + x); ch[2].regler(0.22 + x, 0.5 + x);
    const mA = ouv > 0 ? M.pression : ouv < 0 ? M.retour : M.huile, mB = ouv > 0 ? M.retour : ouv < 0 ? M.pression : M.huile;
    for (const q of [cA, fA]) teinter(q, mA); for (const q of [cB, fB]) teinter(q, mB);
    const k = part(p, 0.24, 0.5) - part(p, 0.7, 0.96); v.regler(v.min + (v.max - v.min) * (0.06 + 0.86 * k), p < 0.6 ? 1 : -1);
    c[0](t, ouv * 0.55); c[1](t, -ouv * 0.55); c[2](t, ouv ? 0.55 : 0); c[3](t, ouv < 0 ? 0.55 : 0); c[4](t, ouv > 0 ? 0.55 : 0);
    pas.forEach(([f, cote], i) => { f.visible = ouv === cote; cp[i](t, 0.4); });
  });
}

/* ---------- Coupe commune : tout s'ouvre dans le plan z = 0, comme sur une planche du manuel ---------- */
const DEMI = ouvert(0, 180), FIN = -0.0004; // l'huile se tient juste derrière la tranche
/** Solide plein scié dans le plan z = 0 ; entier quand le mécanisme est fermé. Le nom dit tout ce qui change la forme. */
const scier = (nom, f) => tailler(['valves', nom, estFerme() ? 'entier' : 'scié'], () => (estFerme() ? f() : soustraire(f(), devantPlan(0))));
/** Valeur qui passe en douceur d'une clé à l'autre : [[instant, valeur], ...]. */
const cles = (p, C) => { let i = 1; while (i < C.length - 1 && p > C[i][0]) i++; const [a, u] = C[i - 1], [b, v] = C[i]; return u + (v - u) * doux((p - a) / (b - a)); };
/** Additionne d'avance une vitesse sur un cycle de D secondes : rend le chemin parcouru à l'instant t, sans dépendre de l'image d'avant. */
function cumul(D, v, n = 900) { const C = new Float64Array(n + 1); for (let i = 1; i <= n; i++) C[i] = C[i - 1] + (v(((i - 0.5) / n) * D) * D) / n; return (t) => { const k = Math.floor(t / D), x = (t / D - k) * n, i = Math.min(n - 1, Math.floor(x)); return k * C[n] + C[i] + (C[i + 1] - C[i]) * (x - i); }; }
const GRAIN = new THREE.CapsuleGeometry(1, 1, 2, 7).rotateZ(Math.PI / 2);
/** Tronçons d'huile le long d'une ligne de points : r, rayon ; pas : distance entre deux tronçons. L : longueur du trajet. */
function filet(pts, r, pas, m) { const L = courbe(pts).getLength(), f = flux(pts, m, { n: Math.max(5, Math.round((L / pas) * 2.4)), r }); f.geometry = GRAIN; f.L = L; return f; }

/* ---------- Soupape de décharge ---------- */
// Une cartouche vissée dans un bloc d'aluminium, sciée dans le plan z = 0. Cotes en millimètres, appui de l'hexagone sur le bloc en 0, nez vers -X ; K : un millimètre.
// Directe : d'après la notice de la soupape DBD de Bosch Rexroth (douille, ressort, cône à piston amortisseur, réglage). Pilotée : d'après la notice de la RPGC de Sun (piston équilibré, petit trou gardé
// par un tamis de 150 microns, hexagone de 28,6 mm, cinq tours de réglage) et la feuille P079 de la STM-1500 (bouton noir). Les proportions du dedans, la place du retour du pilote et la levée, agrandie, sont supposées.
const K = 0.004, mm = (l) => l.map(([x, r, k]) => (k == null ? [x * K, r * K] : [x * K, r * K, k * K]));
const dents = (x0, x1, r0, r1, p) => { const l = []; for (let x = x0; x < x1 - p * 0.5; x += p) l.push([x, r0], [x + p * 0.5, r1]); l.push([x1, r0]); return l; };
const XS = -50; // axe de la sortie
/** Bloc foré : arrivée taraudée à gauche, logement étagé de la cartouche, sortie dessous, prise de manomètre dessus. */
const blocSoupape = () => scier('soupape bloc usiné', () => soustraire(bloc(-104 * K, 0, -38 * K, 38 * K, -34 * K, 34 * K, 0.014, M.usine, 0.006),
  revol(mm([[-112, 0], [-112, 13], [-104, 13], [-102, 11], [-87, 11], [-85, 9], [-73, 9], [-73, 15], [-58, 15], [-58, 20], [-36, 20], [-36, 16.4], [-22, 16.4], [-22, 17.5], [-3, 17.5], [0, 20.5], [6, 20.5], [6, 0]]), M.usine, { n: 42, a0: 0.05 }),
  foret('y', -60 * K, -15 * K, 8 * K, XS * K, 0, M.usine, 30), foret('y', -60 * K, -25 * K, 11 * K, XS * K, 0, M.usine, 30), foret('y', 0, 60 * K, 3 * K, -79 * K, 0, M.usine, 30), foret('y', 27 * K, 60 * K, 6 * K, -79 * K, 0, M.usine, 30),
  ...[1, -1].map((s) => foret('z', -1, 1, 4 * K, -13 * K, s * 29 * K, M.usine, 22))));
const FOND = [[-72.5, 0], [-72.5, 13.4], [-71, 14.8], [-68, 14.8], [-68, 12.4], [-62.4, 12.4], [-62.4, 14.8], [-58.6, 14.8], [-58, 14], [-37.4, 14], [-36, 16.2], [-32, 16.2], [-32, 14.8], [-28.4, 14.8], [-28.4, 16.2], [-23.5, 16.2], ...dents(-22, -4, 15.9, 17.2, 2.25), [-3, 15.4], [0.5, 15.4], [0.5, 19], [15, 19], [15, 14.5], [27, 14.5], [28, 13.5], [28, 0]];
/** Corps de la cartouche : dehors commun aux deux soupapes, dedans propre à chacune. */
const douille = (pilotee) => scier(`soupape cartouche ${pilotee ? 'pilotée' : 'directe'}`, () => {
  const c = unir(revol(mm(FOND), M.zingue, { n: 42, a0: 0.05 }), ecrou(0, 16 * K, 15 * K, M.zingue, 20.8 * K)); if (estFerme()) return c;
  const creux = pilotee ? [[-75, 0], [-75, 10.2], [-60, 10.2], [-60, 11.5], [-15, 11.5], [-15, 9.5], [22, 9.5], [22, 7], [30, 7], [30, 0]] : [[-75, 0], [-75, 12], [-57, 12], [-57, 11], [8, 11], [8, 8], [30, 8], [30, 0]];
  const xf = pilotee ? -52 : -52.5; // fenêtres de sortie, percées en croix
  return soustraire(c, revol(mm(creux), M.usine, { n: 42, a0: 0.05 }), foret('y', -0.08, 0.08, 4.5 * K, xf * K, 0, M.usine, 26), foret('z', -0.08, 0.08, 4.5 * K, xf * K, 0, M.usine, 26),
    ...(pilotee ? [foret('y', -13.5 * K, -5 * K, 1.25 * K, -12.7 * K, 0, M.usine, 14), foret('x', -39 * K, -11.6 * K, 1.25 * K, -13.4 * K, 0, M.usine, 14)] : []));
});
/** Huile d'un passage droit du plan de coupe, entre deux points en millimètres : un demi-cylindre derrière la tranche. */
const veine = (a, b, r, m) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * K, v = revol([[0, 0], [0, r * K], [l, r * K], [l, 0]], m, { ...DEMI, n: 24, coupe: m }); v.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return en(groupe(v), a[0] * K, a[1] * K, FIN); };
const nappe = (l, m, n = 40) => en(groupe(revol(mm(l), m, { ...DEMI, n, coupe: m })), 0, 0, FIN); // huile de révolution
/** Raccord droit vissé dans un orifice : bout fileté, six pans, nez du boyau. Axe X, appui en 0, boyau vers -X. */
const raccordDroit = () => groupe(revol(mm([[16, 6.5], ...dents(0, 15, 10, 10.9, 2.5).reverse(), [-1, 9.6], [-1, 13], [-9, 13], [-9, 8.6], [-17, 8.6], [-17, 6.5]]), M.zingue, { ...DEMI, n: 30 }), ecrou(-8.6 * K, -1.2 * K, 12.6 * K, M.zingue, 15.5 * K));
const DURITE = 7.2 * K;

/** Soupape de décharge dans son bloc. Directe : un cône tenu par un gros ressort. pilotee : un petit cône commande un gros piston (RPGC de la STM-1500).
 *  Cycle : la pression monte, la soupape s'ouvre et tient sa limite, se referme ; on serre le réglage, la pression remonte et s'arrête plus haut ; on remet le réglage de départ. */
export function decharge({ P, T }, { place = false, pilotee = false }) {
  const clos = estFerme(), c0 = contreHachure(souder(groupe(douille(pilotee), en(groupe(torique(-65.2 * K, 13.7 * K, 2.8 * K, DEMI), torique(-30.2 * K, 15.6 * K, 2.3 * K, DEMI), torique(-1.3 * K, 17.1 * K, 2.8 * K, DEMI)), 0, 0, 0.0006), ...(clos ? [] : [bague(-68 * K, -66.7 * K, 12.5 * K, 14.9 * K, M.teflon, { ...DEMI, coupe: M.teflon })]))));
  P('Corps : bloc percé', souder(groupe(blocSoupape(), ...(clos ? [plaquette([-70 * K, -20 * K, 34.3 * K], [0, 0, 1], 34 * K, 15 * K)] : [])))); P('Corps de la cartouche', c0);
  // ---- réglage : poussoir, vis, contre-écrou (et bouton) ; le contre-écrou ne suit pas la vis, on le tient d'une clé
  const reglage = groupe(), frein = groupe(), xe = 28.3, bout = pilotee ? 64 : 50, rv = pilotee ? 6.9 : 7.9;
  reglage.add(revol(arrondir(mm(pilotee ? [[14, 0], [14, 5], [15.5, 9.3], [21, 9.3], [21, 6.8], [63, 6.8], [63, 0]] : [[-2, 0], [-2, 6], [0, 6], [0, 10.8], [6, 10.8], [6, 7.8], [8, 7.8], ...dents(9, 48, 7.1, 7.9, 2), [49, 6.6], [49, 3.6], [44, 3.6], [44, 0]]), 0, 2), M.acier, { n: 30 }), torique((pilotee ? 18.2 : 3) * K, (pilotee ? 8.7 : 10.1) * K, 2 * K, { n: 30 }));
  if (pilotee) { // bouton noir cannelé de la console, son trait blanc
    const cote = Array.from({ length: 96 }, (_, i) => polaire((18.6 + 1.1 * Math.cos((i / 96) * TAU * 24)) * K, (i / 96) * TAU));
    reglage.add(plaque(cote, 44 * K, 61 * K, M.joint), revol(arrondir(mm([[41, 0], [41, 11], [44, 15], [44, 0]]), 0, 2), M.joint, { n: 30 }), revol(arrondir(mm([[61, 0], [61, 17.5, 1], [64, 16, 1.5], [64, 0]]), 0, 2), M.joint, { n: 30 }), en(boite(17 * K, 1.2 * K, 2.2 * K, M.teflon), 52.5 * K, 19.3 * K, 0), en(boite(0.6 * K, 12 * K, 2.2 * K, M.teflon), 64 * K, 9 * K, 0));
  } else reglage.add(maille(new THREE.CylinderGeometry(3.5 * K, 3.5 * K, 0.4 * K, 6).rotateZ(Math.PI / 2).translate(44.3 * K, 0, 0), M.joint), en(boite(0.6 * K, 4.4 * K, 1.6 * K, M.teflon), 49 * K, 4.9 * K, 0));
  frein.add(ecrou(0, 8 * K, rv * K, M.zingue, 13 * K), en(boite(5 * K, 0.8 * K, 2.4 * K, M.teflon), 4 * K, 11.2 * K, 0)); frein.position.x = xe * K;
  P(pilotee ? 'Bouton de réglage et contre-écrou' : 'Vis de réglage et contre-écrou', souder(reglage), souder(frein));
  // ---- raccords et boyaux de démonstration
  const rP = en(raccordDroit(), -104 * K), rT = raccordDroit(); rT.rotation.z = Math.PI / 2; rT.position.set(XS * K, -38 * K, 0);
  const hP = [[-121 * K, 0, 0], [-148 * K, 0, 0], [-176 * K, -5 * K, 0], [-200 * K, -17 * K, 0]], hT = [[XS * K, -55 * K, 0], [XS * K, -80 * K, 0], [(XS - 7) * K, -102 * K, 0], [(XS - 22) * K, -122 * K, 0]];
  P('Arrivée sous pression', souder(rP), ...(place ? [] : [horsTaille(boyau(hP, DURITE, 10))])); P('Sortie vers le réservoir', souder(rT), ...(place ? [] : [horsTaille(boyau(hT, DURITE, 10))]));
  const mano = cadran(22 * K, 0.45); en(mano, -79 * K, 34 * K, 0); P('Manomètre', mano);
  // ---- cycle
  const D = pilotee ? 36 : 32, R0 = 0.45, R1 = 0.72, VIS = pilotee ? [[0, 0], [17, 0], [21, 1], [32.4, 1], [34.6, 0], [D, 0]] : [[0, 0], [14, 0], [18, 1], [28.8, 1], [31, 0], [D, 0]], FREIN = pilotee ? [[0, 0], [16, 0], [16.8, 1], [21.2, 1], [22, 0], [31.6, 0], [32.3, 1], [34.7, 1], [35.4, 0], [D, 0]] : [[0, 0], [13, 0], [13.8, 1], [18.2, 1], [19, 0], [28, 0], [28.7, 1], [31.1, 1], [31.7, 0], [D, 0]];
  const DEM = pilotee ? [[0, 0.1], [4.6, 0.41], [5.2, 0.42], [5.8, 0.47], [8.4, 0.475], [9.4, 0.51], [14, 0.51], [15.2, 0.14], [22.2, 0.14], [25.6, 0.7], [26.4, 0.79], [30.4, 0.79], [31.5, 0.1], [D, 0.1]] : [[0, 0.1], [4.6, 0.41], [5.4, 0.45], [6.3, 0.51], [11, 0.51], [12.2, 0.14], [19.2, 0.14], [22.6, 0.7], [23.4, 0.78], [26.8, 0.78], [27.9, 0.1], [D, 0.1]];
  const regle = (p) => R0 + (R1 - R0) * cles(p, VIS), pousse = (p) => cles(p, DEM) - regle(p); // ce que la pompe demande au-delà du réglage : c'est ce qui ouvre
  const ouvre = pilotee ? (p) => doux((pousse(p) - 0.028) / 0.03) : (p) => doux(pousse(p) / 0.055), cede = (p) => doux(pousse(p) / 0.014);
  const qp = cumul(D, ouvre), qc = pilotee ? cumul(D, cede) : null;
  const pression = (p) => Math.min(cles(p, DEM), regle(p) + 0.006), DEP = 8; // DEP : avance de la vis, en millimètres
  const poser = (t) => { const p = ((t % D) + D) % D, v = cles(p, VIS), l = cles(p, FREIN), o = ouvre(p), c = pilotee ? cede(p) : 0, tr = o * Math.sin(t * 44); reglage.position.x = -DEP * K * v; reglage.rotation.x = -4 * TAU * v; frein.position.x = (xe + l) * K; frein.rotation.x = l * Math.PI * 0.75; mano.regler(pression(p) + 0.0035 * tr); return [v, o, c, tr, p]; };
  if (clos) { T((t) => { poser(t); }); return; }
  // ---- huile immobile des passages
  const Hp = M.pression, Ht = M.retour, moule = (nom, garder, oter, m) => tailler(['valves', 'soupape huile', nom], () => soustraire(unir(...garder), ...oter, pave(-5, 5, -5, 5, FIN, 5, m))), tr2 = (l, m) => revol(mm(l), m, { n: 42, a0: 0.05 });
  const amont = moule('amont', [tr2([[-121, 0], [-121, 6.4], [-87.6, 6.4], [-87.6, 8.9], [-72.9, 8.9], [-72.9, 0]], Hp), foret('y', 0, 27.5 * K, 2.9 * K, -79 * K, 0, Hp, 18), foret('y', 27 * K, 36 * K, 5.9 * K, -79 * K, 0, Hp, 18)], [], Hp);
  const aval = moule('aval', [tr2([[-57.9, 0], [-57.9, 19.9], [-36.1, 19.9], [-36.1, 16.3], [-37.4, 14.1], [-37.4, 0]], Ht), foret('y', -25 * K, -15 * K, 7.9 * K, XS * K, 0, Ht, 30), foret('y', -55 * K, -24 * K, 6.4 * K, XS * K, 0, Ht, 30)], [foret('x', -0.5, 0.5, 14.05 * K, 0, 0, Ht, 42)], Ht);
  const serre = (o) => { o.traverse((q) => { q.userData.dense = true; }); return souder(o); };
  const bP = place ? [] : [...hP].reverse(), bT = place ? [] : hT, vers = (l) => l.map(([x, y, z = 0]) => [x * K, y * K, z * K]), G = 1.55 * K, PAS = 13 * K;
  if (!pilotee) {
    P('Siège', revol(mm([[-72.5, 9.6], [-72.5, 11.9], [-57.05, 11.9], [-57.05, 8], [-70.9, 8]]), M.rectifie, { ...DEMI, n: 42, coupe: M.acier }));
    // clapet : cône de laiton, tige et collerette à trois rainures qui le guident dans le siège, plateau du ressort
    const plats = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * TAU, k = Math.abs(((a + TAU / 12) % (TAU / 3)) - TAU / 6) * 7; return polaire((k < 3 ? 4.9 : k < 3.6 ? 6.2 : 7.85) * K, a + TAU / 4 - TAU / 12); });
    const clapet = souder(groupe(revol(arrondir(mm([[-64.2, 0], [-64.2, 3.3], [-61.7, 3.3], [-61.3, 3.7], [-54.6, 10.4], [-51.6, 10.4, 0.5], [-51.6, 5.6], [-46, 5.6, 0.6], [-46, 0]]), 0, 2), M.laiton, { n: 42 }), plaque(plats, -70 * K, -64 * K, M.laiton))), res = ressortVif(8.2 * K, 1.45 * K, 7);
    P('Clapet conique', clapet); P('Ressort réglé', res);
    const nez = nappe([[-73, 0], [-73, 9.5], [-72.4, 9.5], [-70.9, 7.9], [-57.1, 7.9], [-61.3, 3.7], [-64.2, 3.4], [-64.2, 0]], Hp), chRes = volume(0, 10.9 * K, Ht, { ...DEMI, brut: true, n: 40 }); chRes.position.z = FIN;
    P('Huile qui pousse', serre(groupe(amont, nez))); P('Huile côté réservoir', serre(groupe(aval, veine([-52.5, 14], [-52.5, 11], 4.4, Ht), veine([-52.5, -11], [-52.5, -14], 4.4, Ht))), chRes);
    const fe = filet([...bP, ...vers([[-121, 0], [-100, 0], [-84, 0, 0.5], [-75, -0.5, 4.4], [-69, -0.8, 6.4], [-63.5, -2, 6.4], [-60.4, -5.6, 4], [-57.8, -8]])], G, PAS, Hp), fs = filet([...vers([[-57.4, -8.4], [-54.9, -10.9], [-53, -13.6], [-51.5, -18], [XS, -25], [XS, -40], [XS, -55]]), ...bT], G, PAS, Ht), fh = filet(vers([[-57.4, 8.4], [-54.9, 10.9], [-52.8, 13.8], [-49, 17, -1], [-46, 12, -12.5], [-45, 0, -17.4]]), G, PAS, Ht);
    P('Huile qui entre', fe); P("Huile qui s'échappe", fs, fh);
    T((t) => { const [v, o, , tr] = poser(t), leve = (3 * o + 0.1 * tr) * K, q = qp(t) * 0.16; clapet.position.x = leve; res.regler(-51.6 * K + leve, -DEP * K * v); chRes.regler(-55 * K + leve, -DEP * K * v); fs.visible = fh.visible = o > 0.05; fe.avancer(q / fe.L); fs.avancer(q / fs.L); fh.avancer(q / fh.L); });
    return;
  }
  // ---- pilotée : piston équilibré, siège et clapet du pilote
  P('Siège du petit clapet', souder(groupe(revol(mm([[-24, 4], [-24, 11.4], [-21.2, 11.4], [-21.2, 9.9], [-18.2, 9.9], [-18.2, 11.4], [-15.05, 11.4], [-15.05, 2.2], [-22.2, 2.2]]), M.rectifie, { ...DEMI, n: 42, coupe: M.acier }), torique(-19.7 * K, 10.7 * K, 1.7 * K, DEMI))));
  const piston = souder(groupe(revol(mm([[0, 1.15], [0, 3.9], [1, 3.9], [1, 4.6], [0, 4.6], [0, 9.9], [1.2, 11.4], [7.5, 11.4], [7.5, 10.8], [8.5, 10.8], [8.5, 11.4], [12, 11.4], [12, 10.8], [13, 10.8], [13, 11.4], [16.5, 11.4], [16.5, 10.8], [17.5, 10.8], [17.5, 11.4], [24.5, 11.4], [24.5, 9], [5, 9], [5, 1.15]]), M.rectifie, { ...DEMI, n: 42 }), bague(0.15 * K, 0.85 * K, 0, 3.9 * K, M.cuivre, { ...DEMI, n: 24, coupe: M.cuivre })));
  const leger = ressortVif(7.2 * K, 0.7 * K, 5, { m: M.acier, seg: 18 }), petit = souder(groupe(revol(arrondir(mm([[-16.9, 0], [-16.9, 0.3], [-15, 2.2], [-11.6, 5.6], [-11.6, 8.3], [-9.4, 8.3, 0.4], [-9.4, 4.4], [-5.5, 4.4, 0.5], [-5.5, 0]]), 0, 2), M.laiton, { n: 30 }))), res = ressortVif(6.4 * K, 1.25 * K, 5.5);
  P('Piston principal et son petit trou', piston); P('Ressort léger', leger); P('Petit clapet pilote', petit); P('Ressort réglé', res);
  const v0 = (r0, r1, m) => { const v = volume(r0 * K, r1 * K, m, { ...DEMI, brut: true, n: 40 }); v.position.z = FIN; v.userData.dense = true; return v; };
  const nez = v0(0, 11.4, Hp), trou = v0(0, 1.1, Hp), coupeP = v0(0, 8.9, Hp), tour2 = v0(8.9, 11.4, Hp), siege = groupe(nappe([[-24, 0], [-24, 3.9], [-22.2, 2.1], [-15.2, 2.1], [-16.9, 0.3], [-16.9, 0]], Hp)), chPil = v0(0, 9.4, Ht);
  P('Huile qui pousse', serre(groupe(amont, nappe([[-73, 0], [-73, 10.1], [-60, 10.1], [-60, 0]], Hp))), nez); P('Huile derrière le piston', trou, coupeP, tour2, serre(siege));
  P('Huile côté réservoir', serre(groupe(aval, veine([-52, 14], [-52, 11.5], 4.4, Ht), veine([-52, -11.5], [-52, -14], 4.4, Ht)))); P('Retour du petit clapet', serre(groupe(veine([-12.7, -9], [-12.7, -14.4], 1.2, Ht), veine([-11.6, -13.4], [-37.4, -13.4], 1.2, Ht))), chPil);
  const g2 = 0.62 * K, fe = filet([...bP, ...vers([[-121, 0], [-100, 0], [-80, 0], [-66, -1], [-60, -5.5], [-56.6, -10.4]])], G, PAS, Hp), fs = filet([...vers([[-56.2, -11], [-54.6, -13.5], [-52.6, -18], [XS, -25], [XS, -40], [XS, -55]]), ...bT], G, PAS, Ht), fh = filet(vers([[-56.4, 10.6], [-54.4, 13.5], [-51, 17.2, -1], [-47, 12, -12.5], [-45, 0, -17.4]]), G, PAS, Ht);
  const fo = filet(vers([[-62.5, 0], [-54, 0], [-40, 0], [-26, 0], [-17.6, 0]]), g2, 5.2 * K, M.huile), fr = filet(vers([[-15, -2.8], [-13.2, -5.6], [-12.7, -9], [-12.7, -12.8], [-14.5, -13.4], [-26, -13.4], [-38.2, -13.4], [-42, -16], [-46, -19.5], [XS - 1.5, -28]]), g2, 5.2 * K, Ht);
  P('Huile qui entre', fe); P("Huile qui s'échappe", fs, fh); P('Filet du petit clapet', fo, fr);
  T((t) => {
    const [v, o, c, tr] = poser(t), rec = (7.5 * o + 0.12 * tr) * K, x = -60 * K + rec, xr = (15 - DEP * v) * K, m = c > 0.3 ? M.huile : Hp, q = qp(t) * 0.16, w = qc(t) * 0.05;
    piston.position.x = x; leger.regler(x + 5 * K, -24 * K); petit.position.x = (2.2 * c + 0.04 * tr) * K; res.regler((-9.4 + 2.2 * c) * K, xr - 0.5 * K);
    nez.regler(-60 * K, x); trou.regler(x + K, x + 5 * K, m); coupeP.regler(x + 5 * K, -24 * K, m); tour2.regler(x + 24.5 * K, -24 * K, m); teinter(siege, m); chPil.regler(-15 * K, xr);
    fs.visible = fh.visible = o > 0.05; fo.visible = fr.visible = c > 0.1; fe.avancer((q + w * 0.05) / fe.L); fs.avancer(q / fs.L); fh.avancer(q / fh.L); fo.avancer(w / fo.L); fr.avancer(w / fr.L);
  });
}

circuit.vue = [0.12, 0.22, 1];
distributeur.vue = [0.06, 0.12, 1];
distributeur.hors = /^(Vérin commandé|Boyau|Arrivée de la pompe|Retours au)/;
decharge.vue = [0.12, 0.3, 1];
decharge.ecorche = true;
decharge.hors = /^Manomètre/;
