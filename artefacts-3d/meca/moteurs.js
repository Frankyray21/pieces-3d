// Moteurs hydrauliques : orbital, à axe brisé, à pistons radiaux.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, alimenter, bague, barre, boite, cercle, en, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, ouvert, plaque, polaire, revol, roulement, teinter, tuyau, volume } from './outils.js';
import { coule, revolHex } from './commun.js';

const O = ouvert(-25, 110);

/** Moteur orbital de x à x + 0,20 : arbre lent vers −X. tourner(angle de l'arbre). */
export function moteurOrbital(x, { e = 1, m = M.noir, z = 6, sortie = 0.09, sens = 1 } = {}) {
  const R = 0.062 * e, ec = 0.0062 * e, rr = 0.0125 * e, n = z + 1, k = (v) => x + v * e;
  const prof = [];
  for (let i = 0; i < 240; i++) {
    const f = (u) => { const c = Math.cos(u / z), s = Math.sin(u / z), y = R - ec * Math.cos(u), w = -ec * Math.sin(u); return [y * c - w * s, y * s + w * c]; };
    const u = (i / 240) * TAU * z, p = f(u), q = f(u + 1e-3), ty = q[0] - p[0], tz = q[1] - p[1], L = Math.hypot(ty, tz) || 1;
    let ny = tz / L, nz = -ty / L;
    if (ny * p[0] + nz * p[1] > 0) { ny = -ny; nz = -nz; }
    prof.push([p[0] + ny * rr, p[1] + nz * rr]);
  }
  const anneau = plaque(cercle(0.092 * e, 64), k(0.1), k(0.145), M.sombre, [cercle(R + rr * 0.35, 64)]);
  const rouleaux = groupe(...Array.from({ length: n }, (_, i) => en(bague(k(0.101), k(0.147), 0, rr, M.chrome), 0, ...polaire(R, (i / n) * TAU))));
  const rotor = groupe(plaque(prof, k(0.101), k(0.144), M.acier, [cercle(0.019 * e, 24)]));
  rotor.traverse((o) => { o.userData.net = true; }); rouleaux.traverse((o) => { o.userData.pale = true; });
  const cases = Array.from({ length: n }, (_, i) => bague(k(0.103), k(0.12), 0.03 * e, R + rr * 0.3, M.pression, { a0: ((i + 0.08) / n) * TAU, da: (0.84 / n) * TAU, coupe: M.pression }));
  const arbre = groupe(barre(k(-sortie), k(0.09), 0.017 * e, M.acier));
  const cardan = groupe(barre(k(0.085), k(0.125), 0.012 * e, M.bronze));
  const corps = revol([[k(0), 0.02 * e], [k(0), 0.06 * e], [k(0.012), 0.092 * e], [k(0.1), 0.092 * e], [k(0.1), 0.02 * e]], m, O);
  const fond = revol([[k(0.145), 0], [k(0.145), 0.092 * e], [k(0.2), 0.088 * e], [k(0.2), 0]], m, O);
  const visser = groupe(fond, ...Array.from({ length: 7 }, (_, i) => en(plaque(cercle(0.009 * e, 6), k(0.198), k(0.208), M.acier), 0, ...polaire(0.074 * e, O.a0 + ((i + 0.5) / 7) * O.da))), bague(k(-0.004), k(0.01), 0.0172 * e, 0.024 * e, M.caoutchouc));
  // huile suivie : chaque chambre se remplit et se vide par le distributeur, derrière le rotor
  const lc = 0.07 * e, pc = 0.0155 * e, filets = huileSuivie() ? cases.map(() => { const f = exemplaires(new THREE.SphereGeometry(0.0046 * e, 10, 8), M.pression, 5); f.castShadow = false; f.userData.flux = true; return f; }) : [];
  const couler = (i, a, u) => { const f = filets[i], q = 0.5 * (1 + Math.cos(a - u)) * lc; let j = 0; for (let s = q % pc; s < lc * 0.99 && j < 5; s += pc) { const w = s / lc, [y, z_] = polaire((0.044 + 0.014 * w) * e, a); f.placer(j++, k(0.055 + 0.082 * w), y, z_); } f.count = j; f.fini(); };
  // orifices A et B, puis galerie autour du distributeur ; le sens de rotation dit lequel est sous pression
  anneau.userData.pale = true;
  const cols = huileSuivie() ? [[-0.025, 0.041], [0.025, 0.068]].map(([z_, xx]) => {
    const f = [-1, 1].map((d) => flux([[0.2, z_], [0.136, z_], [0.073, z_ * 0.8], ...[25, 60, 100, 140, 175].map((v) => polaire(0.0455, d * v * RAD))].map(([y, w]) => [k(xx), y * e, w * e]), M.pression, { n: 17, r: 0.0048 * e }));
    return horsTaille(groupe(tuyau([[k(xx), 0.2 * e, z_ * e], [k(xx), 0.136 * e, z_ * e], [k(xx), 0.077 * e, z_ * e]], 0.01 * e, M.verre), ...f));
  }) : [];
  let avant = null, dir = 1, coule = 0;
  return { corps: cols.length ? groupe(corps, ...cols) : corps, fond: visser, anneau: groupe(anneau, rouleaux), rotor, cases: groupe(...cases, ...filets), arbre: groupe(arbre, cardan), k, tourner(t) {
    const u = -z * t, [y, zz] = polaire(ec, u);
    if (avant != null && Math.abs(t - avant) > 1e-7) { dir = Math.sign(t - avant); coule += Math.max(-1, Math.min(1, t - avant)); } avant = t;
    cols.forEach((c, i) => c.children.slice(1).forEach((f, j) => { f.avancer((i ? -1 : 1) * coule * 0.36 + j * 0.03); teinter(f, (i ? -1 : 1) * dir > 0 ? M.pression : M.retour); }));
    rotor.position.set(0, y, zz); rotor.rotation.x = t; arbre.rotation.x = t;
    cases.forEach((c, i) => { const a = ((i + 0.5) / n) * TAU; const q = Math.sin(a - u) * sens * dir > 0 ? M.retour : M.pression; teinter(c, q); if (filets[i]) { teinter(filets[i], q); couler(i, a, u); } });
  } };
}

export const poserOrbital = (P, mo, nom = 'Moteur orbital') => {
  P(`${nom} : corps`, mo.corps, mo.fond); P(`${nom} : stator et rouleaux`, mo.anneau); P(`${nom} : rotor`, mo.rotor); P(`${nom} : chambres d'huile`, mo.cases); P(`${nom} : arbre`, mo.arbre);
};

export function orbital({ P, T }, { z = 6, dehors = false }) { const m = moteurOrbital(0, { e: 2.2, z }); if (!dehors) m.fond.traverse?.((o) => { if (o.isMesh) o.material = M.verre; }); poserOrbital(P, m);
  if (dehors) { // sept vis au dos, deux orifices côte à côte
    P('Vis du couvercle', ...Array.from({ length: 7 }, (_, i) => en(plaque(cercle(0.022, 6), 0.44, 0.462, M.acier), 0, ...polaire(0.15, (i / 7) * TAU))));
    P('Orifices', ...[-0.055, 0.055].flatMap((z_) => [[0.035, 0.03, 0.2, M.acier], [0.024, 0.16, 0.29, M.caoutchouc]].map(([r, h, y, q]) => en(maille(new THREE.CylinderGeometry(r, r, h, 24), q), 0.12, y, z_))));
  }
  /* couvercle en verre, pour voir le rotor */ T((t) => m.tourner(t * 0.45)); }

/** Moteur à pistons à axe brisé, arbre vers −X à partir de x ; tourner(angle). */
export function moteurBrise(x, { e = 1, tilt = 25 * RAD, m = M.gris, ports = false } = {}) {
  const n = 7, r = 0.05 * e, L = 0.11 * e, k = (v) => x + v * e, fut = groupe(), flasque = groupe(barre(k(-0.12), k(0), 0.02 * e, M.acier), bague(k(0), k(0.022), 0, 0.066 * e, M.acier));
  const c = en(groupe(), k(0.022)); c.rotation.z = tilt;
  fut.add(plaque(Array.from({ length: 84 }, (_, i) => { const a = (i / 84) * TAU, q = Math.cos(n * a); return polaire((0.066 - 0.012 * Math.max(0, q) ** 0.5) * e, a); }), 0.075 * e, 0.16 * e, M.sombre));
  c.add(fut, bague(0.16 * e, 0.17 * e, 0, 0.07 * e, M.bronze));
  const pistons = groupe(), liste = [], huile = [];
  for (let i = 0; i < n; i++) { const p = groupe(barre(0, L, 0.0125 * e, M.chrome), maille(new THREE.SphereGeometry(0.0165 * e, 14, 10), M.bronze)); pistons.add(p); liste.push(p); const h = volume(0, 0.0135 * e, M.pression); fut.add(h); huile.push(h); }
  const carter = groupe(revol([[k(-0.09), 0.022 * e], [k(-0.09), 0.09 * e], [k(0.03), 0.09 * e], [k(0.03), 0.072 * e], [k(-0.07), 0.072 * e], [k(-0.07), 0.022 * e]], m, O));
  const arriere = en(groupe(revol([[0.172 * e, 0], [0.172 * e, 0.078 * e], [0.21 * e, 0.075 * e], [0.21 * e, 0]], m, O), revol([[0.0, 0.076 * e], [0, 0.09 * e], [0.21 * e, 0.09 * e], [0.21 * e, 0.076 * e]], m, ouvert(-60, 150))), k(0.022)); arriere.rotation.z = tilt;
  // deux roulements coniques portent l'arbre ; un joint à lèvre retient l'huile
  const p1 = roulement(k(-0.064), k(-0.04), 0.0205 * e, 0.06 * e, O), p2 = roulement(k(-0.032), k(-0.008), 0.0205 * e, 0.06 * e, O), nez = bague(k(-0.09), k(-0.074), 0.0203 * e, 0.032 * e, M.caoutchouc); carter.add(p1, p2, nez, ...[40, 90, 270, 320].map((a) => en(plaque(cercle(0.008 * e, 6), k(-0.1), k(-0.09), M.acier), 0, ...polaire(0.074 * e, a * RAD))));
  fut.children[0].userData.pale = true;
  const cols = ports && huileSuivie() ? [1, -1].map((s) => { const l = [[0.2, 0.06, 0.3], [0.2, 0.04, 0.2], [0.195, 0, 0.1], [0.178, 0, 0.05]].map(([a, h, w]) => [a * e, h * e, s * w * e]), f = flux(l, M.pression, { n: 10, r: 0.0085 * e }); arriere.add(horsTaille(groupe(tuyau(l.slice(0, 3), 0.014 * e, M.verre), f))); return f; }) : [];
  let avant = null, coule = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), ux = new THREE.Vector3(1, 0, 0);
  return { carter, arriere, flasque, fut: c, pistons, k, tourner(t, sens = 1) {
    flasque.rotation.x = t; fut.rotation.x = t; p1.tourner(t); p2.tourner(t);
    if (avant != null) coule += Math.min(1, Math.abs(t - avant)); avant = t;
    cols.forEach((f, i) => { const p = (i ? -1 : 1) * sens > 0; f.avancer((p ? 1 : -1) * coule * 0.3); teinter(f, p ? M.pression : M.retour); });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + t, [y, z] = polaire(r, a);
      A.set(k(0.022), y, z);
      const xb = A.x - k(0.022), xl = Math.cos(tilt) * xb + Math.sin(tilt) * y; // abscisse de la rotule le long du fût
      B.set(xl + L, y, z).applyAxisAngle(new THREE.Vector3(0, 0, 1), tilt); B.x += k(0.022);
      liste[i].position.copy(A); liste[i].quaternion.setFromUnitVectors(ux, B.sub(A).normalize());
      const [hy, hz] = polaire(r, (i / n) * TAU); huile[i].position.y = hy; huile[i].position.z = hz;
      huile[i].regler(Math.max(0.08 * e, xl + L * 0.98), 0.16 * e, Math.sin(a) * sens > 0 ? M.pression : M.retour);
    }
  } };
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

/** Moteur de roue à pistons radiaux : n pistons poussent des galets contre une came à lobes. */
export function radial({ P, T }, { n = 10, lobes = 9 }) {
  const R0 = 0.26, h = 0.018, rg = 0.026, f = (a) => R0 + h * Math.cos(lobes * a), e = 0.09;
  const came = groupe(plaque(cercle(0.35, 96), 0, e, M.sombre, [Array.from({ length: 270 }, (_, i) => polaire(f((i / 270) * TAU) + rg * 0.96, (i / 270) * TAU))]));
  for (let i = 0; i < 12; i++) came.add(en(barre(-0.012, e + 0.015, 0.011, M.acier), 0, ...polaire(0.326, ((i + 0.5) / 12) * TAU)));
  P('Came à neuf lobes et moyeu', came);
  const contour = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, d = 0.031; const c = (r, s) => { const [y, z] = polaire(r, a); return [y - s * Math.sin(a), z + s * Math.cos(a)]; }; contour.push(c(0.19, -d - 0.022), c(0.19, -d), c(0.105, -d), c(0.105, d), c(0.19, d), c(0.19, d + 0.022)); }
  P('Bloc-cylindres', plaque(contour, 0.004, e - 0.004, M.gris, [cercle(0.045)]), bague(-0.02, 0.006, 0.045, 0.215, M.gris));
  const pis = groupe(), gal = groupe(), hu = groupe(), L = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = (o) => { const g = groupe(o); g.rotation.x = a; return g; }; const p = maille(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 28), M.chrome), g = groupe(bague(0.01, e - 0.01, 0.007, rg, M.acier), barre(-0.004, e + 0.004, 0.007, M.bronze), boite(0.004, 0.012, 0.03, M.noir)), v = volume(0, 0.0295, M.pression), vt = groupe(v, alimenter(v, [[0.035, 0, 0], [0.07, 0, 0], [0.115, 0, 0]], 0.014, 9)); vt.rotation.z = Math.PI / 2; p.position.x = e / 2; const w = groupe(vt); w.position.x = e / 2; pis.add(q(p)); gal.add(q(g)); hu.add(q(w)); L.push([p, g, v, a]); }
  P('Pistons', pis); P('Galets', gal); P("Huile dans les cylindres", hu);
  const dist = groupe(bague(-0.03, 0.05, 0, 0.044, M.bronze)); P('Distributeur', dist);
  const axe = huileSuivie() ? [M.pression, M.retour].map((mt, i) => { const s = i ? -0.02 : 0.02, l = [[-0.34, s, 0], [-0.1, s, 0], [0.045, s, 0]], q = flux(l, mt, { n: 12, r: 0.009 }); P(i ? 'Retour au centre' : 'Pression au centre', tuyau(l, 0.015, M.verre), q); return q; }) : [];
  T((t) => { const th = t * 0.35; came.rotation.x = th; dist.rotation.x = th; for (const [p, g, v, a] of L) { const r = f(a - th), y = r - 0.012 - 0.035; p.position.y = y - 0.012; g.position.y = r; g.children[2].position.x = -0.002; g.rotation.x = -th * 9; v.regler(0.105, Math.max(0.106, y - 0.047), Math.sin(lobes * (a - th)) > 0 ? M.pression : M.retour); } axe.forEach((q, i) => q.avancer((i ? -1 : 1) * t * 0.3)); });
}

orbital.vue = [0.85, 0.35, 0.8];
brise.vue = [0.1, 0.55, 1];
radial.vue = [1, 0.25, 0.55];
