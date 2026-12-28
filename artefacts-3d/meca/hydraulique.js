// Mécanismes d'hydraulique montrés un à un : pompe, moteur, distributeur, soupape, frein, engrenages, accumulateur, filtre.
// Mêmes conventions que les autres mécanismes : P pose une pièce nommée, T enregistre un mouvement (outils.js).
import * as THREE from 'three';
import { TAU, RAD, M, groupe, maille, en, polaire, ouvert, revol, bague, barre, boite, plaque, cercle, stade, engrenage, engrene,
  ressort, volume, teinter, tuyau, flux, verin, phase, part, borne, huileSuivie, horsTaille } from './outils.js';
import { pompeAxiale, moteurBrise } from './entrainement.js';

const V = [0.12, 0.3, 1];
/** Grains de fluide dont la vitesse change : avance de d à chaque image, sans saut. */
const coule = (f) => { let q = 0, avant = null; return (t, vitesse) => { if (avant != null) q += Math.min(0.1, Math.max(0, t - avant)) * vitesse; avant = t; f.avancer(q); }; };
/** Manomètre rond, face vers +Z ; regler(0 à 1). */
function manometre(x, y, z = 0, r = 0.11) {
  const Z = (o) => { const g = groupe(o); g.rotation.y = -Math.PI / 2; return g; }, blanc = new THREE.MeshStandardMaterial({ color: 0xf2f3f1, roughness: 0.6 });
  const g = en(groupe(Z(bague(-0.03, 0.02, 0, r, M.noir)), Z(bague(0.02, 0.026, 0, r * 0.88, blanc))), x, y, z), at = (k) => (225 - 270 * k) * RAD;
  for (let i = 0; i <= 10; i++) { const b = boite(r * 0.16, r * 0.035, 0.003, i > 7 ? M.rouge : M.noir); b.position.set(Math.cos(at(i / 10)) * r * 0.74, Math.sin(at(i / 10)) * r * 0.74, 0.028); b.rotation.z = at(i / 10); g.add(b); }
  const a = groupe(en(boite(r * 0.66, r * 0.05, 0.004, M.rouge), r * 0.27, 0, 0.032)); g.add(a, en(Z(barre(0.026, 0.037, r * 0.09, M.noir)), 0, 0, 0));
  g.regler = (k) => { a.rotation.z = at(borne(k)); };
  return g;
}
const boulons = (x0, x1, r, n, rb, m = M.acier, dec = 0) => Array.from({ length: n }, (_, i) => en(revolHex(x0, x1, rb, m), 0, ...polaire(r, ((i + 0.5) / n) * TAU + dec)));
const revolHex = (x0, x1, r, m) => plaque(cercle(r, 6), x0, x1, m);
/** Bride carrée à quatre vis et amorce de boyau, vers la direction d (angle autour de X). */
function orifice(x, r, d, long, rt, m = M.sombre) {
  const g = groupe(en(groupe(boite(0.09, 0.022, 0.075, m), en(maille(new THREE.CylinderGeometry(rt * 1.35, rt * 1.35, 0.04, 24), M.acier), 0, 0.03, 0), en(maille(new THREE.CylinderGeometry(rt, rt, long, 24), M.caoutchouc), 0, 0.03 + long / 2, 0),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => en(maille(new THREE.CylinderGeometry(0.0085, 0.0085, 0.014, 6), M.acier), a * 0.034, 0.016, b * 0.027))), 0, r, 0));
  g.rotation.x = d; g.position.x = x; return g;
}

/** Pompe à pistons axiaux seule. Le plateau se redresse quand le circuit n'a plus besoin d'huile. */
export function pompe({ P, T }, { dehors = false }) {
  const p = pompeAxiale(0, { e: 1.6 });
  P('Carter', p.carter, p.tete); P('Paliers, joint et vis', p.fixes); if (!dehors) P('Régulateur', p.reg); P('Plateau incliné', p.plateau); P('Barillet et pistons', p.rot); P('Glace de distribution', p.glace, p.hp, p.bp);
  if (!dehors) P('Aspiration et refoulement', p.sortieHP, p.entreeBP);
  else {
    P('Bride de montage', plaque(stade(0.17, 0.17, [0, 0.0001]), -0.005, 0.035, M.gris), ...[-1, 1].map((s) => plaque(stade(0.05, 0.05, [0, s * 0.1]).map(([y, z]) => [y, z + s * 0.16]), 0, 0.034, M.gris)), ...[-1, 1].map((s) => en(revolHex(0.034, 0.05, 0.022, M.acier), 0, 0, s * 0.235)));
    P("Gros orifice d'aspiration", orifice(0.6, 0.17, Math.PI / 2, 0.24, 0.05)); P('Petit orifice de refoulement', orifice(0.6, 0.17, -Math.PI / 2, 0.24, 0.03));
    P('Régulateur', en(boite(0.2, 0.08, 0.1, M.sombre), 0.5, 0.2, 0), en(barre(-0.05, 0.02, 0.022, M.acier), 0.38, 0.215, 0.022), en(barre(-0.05, 0.02, 0.022, M.acier), 0.38, 0.215, -0.024), ...[[-0.07, 0.03], [0.07, 0.03], [-0.07, -0.03], [0.07, -0.03]].map(([a, b]) => en(maille(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 6), M.acier), 0.5 + a, 0.245, b)));
    P('Raccord de drain', en(maille(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6), M.acier), 0.22, 0.18, 0));
    P('Vis du couvercle', ...boulons(0.67, 0.685, 0.125, 6, 0.016));
  }
  T((t) => { const q = phase(t, 14), k = part(q, 0.5, 0.62) - part(q, 0.88, 0.98); p.incliner((17 - 16.2 * k) * RAD); p.tourner(t * 1.5); });
}
/** Moteur à pistons à axe brisé seul. */
export function brise({ P, T }, { dehors = false, place = false }) {
  const m = moteurBrise(0, { e: 1.8 }), c = Math.cos(25 * RAD), s = Math.sin(25 * RAD), at = (d, h) => [0.0396 + d * c - h * s, d * s + h * c];
  P('Carter coudé', m.carter, m.arriere); P('Arbre et flasque', m.flasque); P('Barillet', m.fut); P('Pistons', m.pistons);
  if (dehors) P('Bride et vis', plaque([[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]].map(([y, z]) => [y * 0.95, z * 0.95]), -0.165, -0.13, M.gris), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => en(revolHex(-0.18, -0.165, 0.02, M.acier), 0, a * 0.155, b * 0.155)));
  const [ax, ay] = at(0.35, 0), A = [[ax, ay, 0.09], [ax + 0.03, ay + 0.02, 0.24], [ax + 0.2, ay + 0.1, 0.32]], B = [[ax, ay, -0.09], [ax + 0.03, ay + 0.02, -0.24], [ax + 0.2, ay + 0.1, -0.32]];
  if (place) for (const l of [A, B]) l.pop();
  const f = [A, B].map((l, i) => flux(l, i ? M.retour : M.pression, { n: place ? 5 : 9, r: 0.014 })), av = f.map(coule);
  P('Orifice A : pression', horsTaille(groupe(tuyau(A, 0.024, dehors ? M.caoutchouc : M.verre), f[0]))); P('Orifice B : retour', horsTaille(groupe(tuyau(B, 0.024, dehors ? M.caoutchouc : M.verre), f[1])));
  T((t) => { m.tourner(t * 1.4, 1); av[0](t, -0.5); av[1](t, 0.5); });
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
/** Frein à disques noyés : douze ressorts serrent sept disques fixes et six disques tournants ; l'huile desserre. */
export function frein({ P, T }, { nRes = 12, nFixes = 7, dehors = false }) {
  const o = ouvert(-35, 105), e = 0.02, X = 0.02, n = 2 * nFixes - 1, Lp = n * e;
  P('Carter', revol([[-0.36, 0.05], [-0.36, 0.3], [X + Lp + 0.06, 0.3], [X + Lp + 0.06, 0.09], [X + Lp + 0.002, 0.09], [X + Lp + 0.002, 0.262], [-0.02, 0.262], [-0.02, 0.28], [-0.33, 0.28], [-0.33, 0.05]], M.rouge, o));
  const res = [], gr = groupe(); for (let i = 0; i < nRes; i++) { const s = ressort(0.021, 0.0052, 6); gr.add(en(groupe(s), -0.33, ...polaire(0.2, (i / nRes) * TAU))); res.push(s); } P(`${nRes} ressorts`, gr);
  const pi = groupe(revol([[-0.16, 0.1], [-0.16, 0.279], [-0.1, 0.279], [-0.1, 0.225], [X, 0.225], [X, 0.1]], M.bronze, o), bague(-0.14, -0.12, 0.27, 0.2795, M.noir, o)); P('Piston', pi);
  const hu = volume(0.226, 0.279, M.pression, o); P('Huile de desserrage', hu);
  const fi = [], to = [], gf = groupe(), gt = groupe(); for (let i = 0; i < n; i++) { const q = i % 2 ? bague(0, e * 0.8, 0.095, 0.215, M.cuivre) : bague(0, e * 0.8, 0.12, 0.255, M.acier, o); (i % 2 ? to : fi).push([q, i]); (i % 2 ? gt : gf).add(q); }
  for (const [q] of to) for (let k = 0; k < 4; k++) q.add(en(boite(e * 0.82, 0.05, 0.01, M.noir), e * 0.4, ...polaire(0.17, (k * TAU) / 4)));
  P(`${nFixes} disques fixes en acier`, gf); P(`${nFixes - 1} disques tournants en bronze`, gt);
  const ar = groupe(barre(-0.55, X + Lp + 0.4, 0.05, M.acier), bague(X - 0.01, X + Lp, 0.05, 0.094, M.sombre), en(boite(0.05, 0.02, 0.03, M.jaune), X + Lp + 0.25, 0.05, 0)); P('Arbre', ar);
  const B = [[-0.06, 0.52, 0.0], [-0.06, 0.4, 0], [-0.06, 0.28, 0]], fb = flux(B, M.pression, { n: 5, r: 0.014 }); P('Boyau de desserrage', horsTaille(groupe(tuyau(B, 0.024, dehors ? M.caoutchouc : M.verre), fb)));
  if (dehors) P('Vis du couvercle', bague(X + Lp + 0.06, X + Lp + 0.085, 0.09, 0.27, M.sombre), ...boulons(X + Lp + 0.085, X + Lp + 0.105, 0.235, 12, 0.018), en(revolHex(-0.02, 0.05, 0.03, M.acier), -0.075, 0, 0.3));
  const a = coule(fb); let ang = 0, av = null;
  T((t) => { const p = phase(t, 12), u = part(p, 0.22, 0.34) - part(p, 0.7, 0.8), dt = av == null ? 0 : Math.min(0.1, Math.max(0, t - av)); av = t; const jeu = 0.0042 * u, rec = n * jeu + 0.0; pi.position.x = -rec; for (const s of res) s.scale.x = 0.17 - rec;
    hu.regler(-0.1 - rec, -0.02); teinter(hu, u > 0.05 ? M.pression : M.retour); teinter(fb, p > 0.2 && p < 0.7 ? M.pression : M.retour);
    for (const [q, i] of [...fi, ...to]) q.position.x = X + Lp - (n - i) * e - (n - 1 - i) * jeu; ang += dt * 3 * part(u, 0.6, 1); ar.rotation.x = ang; for (const [q] of to) q.rotation.x = ang; a(t, (p > 0.2 && p < 0.34 ? 0.6 : 0) - (p > 0.7 && p < 0.8 ? 0.6 : 0)); });
}
/** Pompe à engrenages : l'huile voyage dans les creux de dents, contre le carter. */
export function engrenages({ P, T }, { dehors = false }) {
  const z = 12, mo = 0.024, rp = (z * mo) / 2, re = rp + mo, C = 2 * rp, x0 = -0.08, x1 = 0.08, c0 = [-rp, 0], Q = (l) => l.map(([y, zz]) => [y + c0[0], zz + c0[1]]);
  const ext = Q(stade(re + 0.05, re + 0.05, [C, 0])), int = Q(stade(re + 0.004, re + 0.004, [C, 0]));
  P('Carter', plaque(ext, x0 - 0.05, x0 - 0.002, M.gris), plaque(ext, x0, x1, M.gris, [int]), ...(dehors ? [plaque(ext, x1 + 0.002, x1 + 0.07, M.gris), ...[[C - rp + re + 0.018, 0], [-rp - re - 0.018, 0], [rp, re + 0.018], [rp, -re - 0.018], [-rp, re + 0.018], [-rp, -re - 0.018]].map(([y, zz]) => en(revolHex(x1 + 0.07, x1 + 0.085, 0.02, M.acier), 0, y, zz))] : []));
  const g1 = groupe(engrenage(z, mo, x0, x1, 0.045, M.acier), barre(x0 - 0.3, x1 + (dehors ? 0.02 : 0.05), 0.044, M.sombre)), g2 = groupe(engrenage(z, mo, x0, x1, 0.045, M.bronze), barre(x0, x1 + (dehors ? 0.02 : 0.05), 0.044, M.sombre));
  for (const g of [g1, g2]) g.traverse((q) => { q.userData.net = true; }); // opaques même quand l'huile se suit
  P('Engrenage menant', en(groupe(g1), 0, -rp, 0)); P('Engrenage mené', en(groupe(g2), 0, rp, 0));
  // aspiration à gauche de l'image, refoulement à droite (l'axe Z de l'outil regarde vers la gauche)
  const zo = re + 0.05, tb = (s, m, n) => { const l = [[0, 0, s * (zo + 0.34)], [0, 0, s * (rp * 0.55)]]; const f = flux(s > 0 ? l : [...l].reverse(), m, { n: 9, r: 0.016, dispersion: 0.03 }); P(n, tuyau([[0, 0, s * (zo + 0.34)], [0, 0, s * (zo - 0.05)]], s > 0 ? 0.075 : 0.055, dehors ? M.caoutchouc : M.verre), f); return f; };
  const fa = tb(1, M.retour, 'Aspiration'), fr = tb(-1, M.pression, 'Refoulement');
  const poches = [-1, 1].map((s) => { const g = groupe(); for (let i = 0; i < z; i++) g.add(en(maille(new THREE.SphereGeometry(mo * 0.62, 12, 8), M.huile), 0, ...polaire(rp + mo * 0.05, ((i + 0.5) / z) * TAU))); g.children.forEach((q) => { q.scale.x = 2.6; q.userData.flux = true; }); return g; });
  if (!dehors) P('Huile entre les dents', en(poches[0], 0, -rp, 0), en(poches[1], 0, rp, 0));
  const a = coule(fa), b = coule(fr);
  T((t) => { const u = t * 0.8; g1.rotation.x = u; g2.rotation.x = engrene(u, z, z, 0);
    poches.forEach((g, k) => { const r = k ? g2.rotation.x : g1.rotation.x; g.rotation.x = r; g.children.forEach((q, i) => { const w = ((i + 0.5) / z) * TAU + r, zz = Math.sin(w), y = Math.cos(w) * (k ? -1 : 1); q.visible = y < 0.62; teinter(q, zz > 0.75 ? M.retour : zz < -0.55 ? M.pression : M.huile); }); });
    a(t, 0.35); b(t, 0.35); });
}
/** Accumulateur à vessie : l'azote emmagasine la pression et la rend quand la pompe ne suffit plus. */
export function accumulateur({ P, T }, { dehors = false, place = false }) {
  const o = ouvert(15, 165), W = (x) => { const g = groupe(x); g.rotation.z = Math.PI / 2; return g; }; // X devient vertical
  const prof = (r) => { const l = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; l.push([-0.42 - Math.cos(a) * r * 0.9, Math.max(0.045, Math.sin(a) * r)]); } for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 - (i / 14) * Math.PI / 2; l.push([0.42 + Math.cos(a) * r * 0.9, Math.max(0.03, Math.sin(a) * r)]); } return l; };
  P('Corps en acier', W(revol([...prof(0.24), ...prof(0.212).reverse()], M.noir, o)));
  P('Valve de gonflage à azote', W(groupe(barre(0.6, 0.72, 0.034, M.bronze), revolHex(0.63, 0.66, 0.055, M.acier))));
  const ves = maille(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color: 0x8fcf5a, roughness: 0.45, transparent: true, opacity: 0.82 })); if (!dehors) P("Vessie pleine d'azote", ves);
  const niv = W(volume(0.0, 0.205, M.pression, o)), vo = niv.children[0]; if (!dehors) P('Huile en réserve', niv);
  const xr = place ? 0.26 : 0.95, R = [[-xr, -0.82, 0], [0, -0.82, 0], [xr, -0.82, 0]], U = [[0, -0.82, 0], [0, -0.6, 0]], fr = flux(R, M.pression, { n: place ? 7 : 22, r: 0.02 }), fu = flux(U, M.pression, { n: 5, r: 0.02 }); P('Ligne de pression', tuyau(R, 0.04, dehors ? M.caoutchouc : M.verre), tuyau(U, 0.04, dehors ? M.acier : M.verre), fr, fu);
  const g = manometre(-0.6, -0.5, 0, 0.13); P('Manomètre', g, tuyau([[-0.6, -0.79, 0], [-0.6, -0.6, 0]], 0.016, M.acier));
  const a = coule(fr), b = coule(fu);
  T((t) => { const p = phase(t, 12), k = part(p, 0.05, 0.42) - part(p, 0.55, 0.92), bas = -0.52 + 0.55 * k, ha = 0.56, m = (bas + ha) / 2, l = (ha - bas) / 2; ves.position.y = m; ves.scale.set(0.206 - 0.012 * k, l, 0.206 - 0.012 * k); vo.regler(-0.56, bas + 0.06 + 0.06 * k); g.regler(0.35 + 0.4 * k);
    const c = p > 0.05 && p < 0.42 ? 1 : p > 0.55 && p < 0.92 ? -1 : 0; a(t, 0.3); b(t, c * 0.6); });
}
/** Filtre à cartouche : l'huile traverse le papier de dehors en dedans ; colmaté, le clapet de dérivation s'ouvre. */
export function filtre({ P, T }, { dehors = false, place = false }) {
  const xt = place ? 0.32 : 0.75;
  const o = ouvert(15, 165), W = (...x) => { const g = groupe(...x); g.rotation.z = Math.PI / 2; return g; };
  P('Tête du filtre', W(revol([[0.42, 0], [0.42, 0.03], [0.5, 0.03], [0.5, 0.1], [0.42, 0.1], [0.42, 0.26], [0.7, 0.26], [0.7, 0]], M.gris, o))); P('Bol', W(revol([[-0.5, 0], [-0.5, 0.2], [-0.46, 0.24], [0.42, 0.24], [0.42, 0.222], [-0.44, 0.222], [-0.475, 0.19], [-0.475, 0]], M.sombre, o)));
  const pap = new THREE.MeshStandardMaterial({ color: 0xe8d9a8, roughness: 0.9, side: THREE.DoubleSide }), el = groupe(), nb = 44; for (let i = 0; i < nb; i++) { const a = 168 * RAD + (i / nb) * (TAU - 156 * RAD), b = boite(0.76, 0.052, 0.004, pap); b.position.set(-0.03, ...polaire(0.146, a)); b.rotation.x = a + (i % 2 ? 0.25 : -0.25); el.add(b); }
  if (!dehors) P('Cartouche plissée', W(el, bague(-0.42, -0.4, 0.0, 0.18, M.acier, o), bague(0.35, 0.37, 0.05, 0.18, M.acier, o), revol([[-0.4, 0.105], [-0.4, 0.112], [0.35, 0.112], [0.35, 0.105]], M.acier, o)));
  const cl = groupe(maille(new THREE.SphereGeometry(0.045, 24, 16), M.bronze)), rs = ressort(0.034, 0.006, 5); rs.rotation.z = Math.PI / 2; if (!dehors) P('Clapet de dérivation', cl, rs);
  const E = [[-xt, 0.58, 0], [-0.3, 0.58, 0], [-0.205, 0.45, 0.02], [-0.205, 0.1, 0.03]], tra = [0.28, 0.12, -0.04, -0.2, -0.34].map((y) => [[-0.205, y + 0.06, 0.04], [-0.13, y, 0.05], [-0.04, y + 0.02, 0.03], [0, y + 0.16, 0]]), S = [[0, -0.2, 0], [0, 0.4, 0], [0.12, 0.58, 0], [xt, 0.58, 0]], D = [[-0.3, 0.6, 0.02], [-0.1, 0.64, 0.02], [0.05, 0.6, 0.02], [0.3, 0.58, 0]];
  const fE = flux(E, M.retour, { n: 18, r: 0.015, dispersion: 0.01 }), fT = tra.map((l) => flux(l, M.retour, { n: 5, r: 0.012 })), fS = flux(S, M.retour, { n: 18, r: 0.015, dispersion: 0.01 }), fD = flux(D, M.huile, { n: 10, r: 0.015 });
  P("Arrivée d'huile sale", tuyau([[-xt, 0.58, 0], [-0.26, 0.58, 0]], 0.05, dehors ? M.caoutchouc : M.verre), fE); P('Huile propre', tuyau([[0.26, 0.58, 0], [xt, 0.58, 0]], 0.05, dehors ? M.caoutchouc : M.verre), fS); if (!dehors) { P("Huile à travers le papier", ...fT); P('Dérivation', fD); }
  const sal = groupe(...Array.from({ length: 60 }, (_, i) => en(maille(new THREE.SphereGeometry(0.0075, 8, 6), M.noir), -0.177 - 0.006 * Math.sin(i * 3.1), -0.38 + 0.72 * ((i * 0.618) % 1), 0.09 * Math.sin(i * 7.7)))); if (!dehors) P('Saletés arrêtées', sal);
  const g = manometre(-0.55, 0.88, 0, 0.12); P('Indicateur de colmatage', g, tuyau([[-0.55, 0.63, 0], [-0.55, 0.78, 0]], 0.016, M.acier));
  const c = [fE, ...fT, fS, fD].map(coule), propre = new THREE.Color(0xe8d9a8), sale = new THREE.Color(0x5a4a30);
  T((t) => { const p = phase(t, 16), k = part(p, 0.05, 0.65), der = part(p, 0.68, 0.74) - part(p, 0.97, 1); pap.color.copy(propre).lerp(sale, k); sal.children.forEach((q, i) => { q.visible = i / 60 < k; }); g.regler(0.12 + 0.62 * k); cl.position.set(0, 0.53 + 0.055 * der, 0); rs.position.set(0, 0.56 + 0.055 * der, 0); rs.scale.x = 0.11 - 0.055 * der; const q = 1 - 0.85 * k; c[0](t, 0.35); for (let i = 1; i <= 5; i++) c[i](t, 0.45 * q); fD.visible = der > 0.3; c[6](t, 0.35); c[7](t, 0.6 * der); });
}
pompe.vue = [0.15, 0.45, 1]; brise.vue = [0.1, 0.55, 1]; distributeur.vue = [0.06, 0.12, 1]; decharge.vue = V; frein.vue = [0.35, 0.4, 1]; engrenages.vue = [1, 0.18, 0.22]; accumulateur.vue = V; filtre.vue = V;
// Accessoires de la vue isolée : sur la foreuse, les vrais boyaux et les vraies pièces les remplacent.
distributeur.hors = /^(Vérin commandé|Boyau|Arrivée de la pompe|Retours au)/; decharge.hors = accumulateur.hors = /^Manomètre/; filtre.hors = /^Indicateur/;
