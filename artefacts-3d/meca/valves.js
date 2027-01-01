// Circuit d'huile complet, distributeur à tiroir, soupapes de décharge.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, bague, barre, boite, en, engrenage, engrene, flux, groupe, huileSuivie, maille, ouvert, part, phase, plaque, polaire, ressort, revol, stade, teinter, tuyau, verin, volume } from './outils.js';
import { coule, manometre, revolHex } from './commun.js';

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

/** Soupape de décharge pilotée à piston équilibré (cartouche RPGC de la STM-1500, page P079) : un petit clapet réglé commande un gros piston. */
function dechargePilotee({ P, T }, { dehors, place }) {
  const o = ouvert(-65, 105), x0 = place ? -0.72 : -1.05, y1 = place ? -0.26 : -0.55, conduit = dehors ? M.caoutchouc : M.verre;
  P('Corps', revol([[-0.62, 0.05], [-0.62, 0.17], [0.42, 0.17], [0.42, 0.04], [0.36, 0.04], [0.36, 0.11], [0.17, 0.11], [0.17, 0.016], [0.13, 0.016], [0.13, 0.11], [-0.2, 0.11], [-0.2, 0.05]], M.gris, o));
  P('Siège', bague(-0.2, -0.18, 0.05, 0.111, M.acier, o));
  // piston creux : la même pression des deux côtés tant que rien ne coule ; son nez est percé d'un trou calibré
  const pi = groupe(revol([[0, 0.011], [0, 0.045], [0.03, 0.075], [0.03, 0.105], [0.17, 0.105], [0.17, 0.082], [0.05, 0.082], [0.05, 0.011]], M.bronze, o), bague(0.005, 0.045, 0.0075, 0.02, M.rouge, o)), leger = ressort(0.066, 0.005, 6);
  P('Piston principal et son trou calibré', pi); P('Ressort léger', leger);
  const cl = groupe(revol([[0, 0], [0.045, 0.034], [0.07, 0.034], [0.07, 0]], M.cuivre), barre(0.06, 0.11, 0.014, M.cuivre)); P('Clapet pilote', cl);
  const rs = ressort(0.042, 0.008, 6); P('Ressort réglé', rs);
  P('Vis de réglage et contre-écrou', bague(0.33, 0.345, 0, 0.1, M.acier), barre(0.34, 0.64, 0.036, M.acier), revolHex(0.44, 0.49, 0.075, M.sombre), revolHex(0.6, 0.66, 0.05, M.acier));
  const E = [[x0, 0, 0], [-0.62, 0, 0], [-0.24, 0, 0]], S = [[-0.19, -0.045, 0.02], [-0.15, -0.1, 0.02], [-0.12, -0.2, 0], [-0.12, y1, 0]], Q = [[-0.24, 0, 0], [-0.12, 0, 0], [0.02, 0, 0], [0.15, 0, 0], [0.19, 0.045, 0.02], [0.27, 0.06, 0.02], [0.3, -0.08, 0.02], [0.28, -0.2, 0], [0.12, -0.235, 0], [-0.08, -0.235, 0]];
  const fe = flux(E, M.pression, { n: 16, r: 0.017, dispersion: 0.012 }), fs = flux(S, M.retour, { n: 13, r: 0.017 }), fp = flux(Q, M.huile, { n: 20, r: 0.0085 });
  P('Arrivée sous pression', tuyau([[x0, 0, 0], [-0.62, 0, 0]], 0.062, conduit), fe); P('Sortie vers le réservoir', tuyau([[-0.12, -0.15, 0], [-0.12, y1, 0]], 0.05, conduit), fs);
  P('Retour du pilote', tuyau([[0.28, -0.15, 0], [0.27, -0.225, 0], [0.12, -0.235, 0], [-0.075, -0.235, 0]], 0.017, conduit), fp);
  const hu = volume(0, 0.049, M.pression, o), ch = volume(0, 0.08, M.pression, o); hu.regler(-0.62, -0.19); P('Huile qui pousse', hu); P('Huile derrière le piston', ch);
  const g = manometre(-0.82, 0.32, 0, 0.16); P('Manomètre', g, tuyau([[-0.82, 0.05, 0], [-0.82, 0.2, 0]], 0.018, M.acier));
  const a = coule(fe), b = coule(fs), c = coule(fp);
  T((t) => {
    const p = phase(t, 14), pr = 0.25 + 0.5 * part(p, 0.03, 0.36) - 0.5 * part(p, 0.86, 0.97), pil = part(p, 0.32, 0.36) - part(p, 0.86, 0.89), ou = part(p, 0.52, 0.58) - part(p, 0.84, 0.88), d = ou * (0.07 + 0.002 * Math.sin(t * 30));
    pi.position.x = -0.21 + d; leger.position.x = -0.158 + d; leger.scale.x = 0.128 - leger.position.x; ch.regler(-0.158 + d, 0.129, pil > 0.3 ? M.huile : M.pression);
    cl.position.x = 0.148 + 0.02 * pil; rs.position.x = 0.22 + 0.02 * pil; rs.scale.x = 0.33 - rs.position.x; g.regler(pr + 0.004 * ou * Math.sin(t * 30));
    fs.visible = ou > 0.2; fp.visible = pil > 0.2; a(t, 0.06 * pil + 0.4 * ou); b(t, 0.6 * ou); c(t, 0.16 * pil);
  });
}

/** Soupape de décharge : le ressort tient le clapet jusqu'à la pression réglée. pilotee : cartouche à clapet pilote et piston équilibré. */
export function decharge({ P, T }, { dehors = false, place = false, pilotee = false }) {
  if (pilotee) { dechargePilotee({ P, T }, { dehors, place }); return; }
  const o = ouvert(-65, 105), x0 = place ? -0.72 : -1.05, y1 = place ? -0.26 : -0.55; // sur la foreuse, les vrais boyaux prennent la suite
  P('Corps', revol([[-0.62, 0.05], [-0.62, 0.17], [0.42, 0.17], [0.42, 0.04], [0.36, 0.04], [0.36, 0.11], [-0.2, 0.11], [-0.2, 0.05]], M.gris, o)); P('Siège', bague(-0.2, -0.16, 0.05, 0.111, M.acier, o));
  const cl = groupe(revol([[-0.1, 0], [-0.0, 0.085], [0.05, 0.085], [0.05, 0]], M.bronze), barre(0.05, 0.16, 0.022, M.bronze)); P('Clapet conique', cl);
  const rs = ressort(0.062, 0.01, 7); P('Ressort réglé', rs);
  P('Vis de réglage et contre-écrou', bague(0.3, 0.325, 0, 0.1, M.acier), barre(0.32, 0.64, 0.036, M.acier), revolHex(0.44, 0.49, 0.075, M.sombre), revolHex(0.6, 0.66, 0.05, M.acier));
  const E = [[x0, 0, 0], [-0.62, 0, 0], [-0.24, 0, 0]], S = [[-0.12, -0.02, 0], [-0.05, -0.1, 0], [-0.02, -0.2, 0], [-0.02, y1, 0]], fe = flux(E, M.pression, { n: 16, r: 0.017, dispersion: 0.012 }), fs = flux(S, M.retour, { n: 13, r: 0.017 });
  P('Arrivée sous pression', tuyau([[x0, 0, 0], [-0.62, 0, 0]], 0.062, dehors ? M.caoutchouc : M.verre), fe); P('Sortie vers le réservoir', tuyau([[-0.02, -0.15, 0], [-0.02, y1, 0]], 0.05, dehors ? M.caoutchouc : M.verre), fs);
  const hu = volume(0, 0.049, M.pression, o); hu.regler(-0.62, -0.17); P('Huile qui pousse', hu);
  const g = manometre(-0.82, 0.32, 0, 0.16); P('Manomètre', g, tuyau([[-0.82, 0.05, 0], [-0.82, 0.2, 0]], 0.018, M.acier));
  const a = coule(fe), b = coule(fs);
  T((t) => { const p = phase(t, 12), pr = 0.25 + 0.5 * part(p, 0.05, 0.42) - 0.5 * part(p, 0.85, 0.97), ou = part(p, 0.4, 0.46) - part(p, 0.84, 0.88), d = ou * (0.05 + 0.004 * Math.sin(t * 38)); cl.position.x = -0.075 + d; rs.position.x = -0.025 + d; rs.scale.x = 0.3 - rs.position.x; g.regler(pr + 0.006 * ou * Math.sin(t * 38)); fs.visible = ou > 0.2; a(t, 0.45 * ou); b(t, 0.6 * ou); });
}

circuit.vue = [0.12, 0.22, 1];
distributeur.vue = [0.06, 0.12, 1];
distributeur.hors = /^(Vérin commandé|Boyau|Arrivée de la pompe|Retours au)/;
decharge.vue = [0.12, 0.3, 1];
decharge.hors = /^Manomètre/;
