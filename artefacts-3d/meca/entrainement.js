// Mécanismes d'entraînement : moteurs, pompes, réducteurs, chenille, roue, couronne, surcompresseur, pompe à eau.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { TAU, RAD, M, groupe, maille, en, polaire, ouvert, revol, bague, barre, boite, plaque, cercle, stade, engrenage, couronne, engrene, planetaire,
  chaine, boucle, exemplaires, ressort, volume, teinter, tuyau, flux, roulement, phase, part, huileSuivie, alimenter, grainsDe, horsTaille } from './outils.js';

const O = ouvert(-25, 110);

// ------------------------------------------------------------------ pompe à pistons axiaux
/** Pompe à plateau incliné, de x à x + 0,42 ; tourner(angle), incliner(angle). */
export function pompeAxiale(x, { e = 1, tilt = 17 * RAD, m = M.gris, ferme = false } = {}) {
  const k = (v) => x + v * e, r = 0.062 * e, rp = 0.0165 * e, n = 9, X0 = 0.12, bar0 = 0.185, bar1 = 0.315, b0 = 45 * RAD;
  const carter = revol([[k(0), 0.032 * e], [k(0), 0.12 * e], [k(0.03), 0.12 * e], [k(0.045), 0.105 * e], [k(0.3), 0.105 * e], [k(0.32), 0.115 * e], [k(0.335), 0.115 * e], [k(0.335), 0.09 * e], [k(0.05), 0.09 * e], [k(0.05), 0.032 * e]], m, O);
  const contour = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, w = 17 * RAD;
    contour.push(polaire(0.072 * e, a - 0.5 * TAU / n));
    for (let j = 0; j <= 10; j++) { // logement du piston, ouvert vers l'extérieur
      const t = a + Math.PI - 0.62 * Math.PI + (j / 10) * 1.24 * Math.PI, [cy, cz] = polaire(r, a), [y, z] = polaire(rp * 1.06, 2 * (a + Math.PI) - t);
      contour.push([cy + y, cz + z]);
    }
    void w;
  }
  const rot = groupe(plaque(contour, k(bar0), k(bar1), M.sombre, [cercle(0.024 * e)]), barre(k(-0.08), k(0.3), 0.02 * e, M.acier));
  const plateau = groupe(revol([[-0.02 * e, 0.03 * e], [-0.02 * e, 0.075 * e], [-0.004 * e, 0.085 * e], [0, 0.085 * e], [0, 0.03 * e]], M.bronze));
  const pivot = en(groupe(plateau), k(X0)); // l'axe d'inclinaison est tourné vers l'ouverture
  pivot.rotation.x = b0;
  const pistons = [], huile = [];
  for (let i = 0; i < n; i++) {
    const [y, z] = polaire(r, (i / n) * TAU);
    const p = en(groupe(barre(0, 0.135 * e, rp, M.chrome), maille(new THREE.SphereGeometry(rp * 1.05, 14, 10), M.acier)), 0, y, z);
    const h = en(volume(0, rp * 0.98, M.pression), 0, y, z);
    pistons.push(p); huile.push(h); rot.add(p, h);
  }
  const glace = groupe(bague(k(bar1), k(bar1 + 0.012), 0.022 * e, 0.086 * e, M.bronze));
  const tete = revol([[k(0.335), 0], [k(0.335), 0.115 * e], [k(0.42), 0.105 * e], [k(0.42), 0]], m, O);
  const lumiere = (a0, mat) => bague(k(bar1 + 0.01), k(bar1 + 0.045), 0.046 * e, 0.078 * e, mat, { a0, da: 130 * RAD, coupe: mat });
  const hp = lumiere(b0 + 25 * RAD, M.pression), bp = lumiere(b0 + 205 * RAD, M.retour);
  const sortieHP = tuyau([[k(0.37), ...polaire(0.05 * e, b0 + Math.PI / 2)], [k(0.375), ...polaire(0.12 * e, b0 + Math.PI / 2)], [k(0.375), ...polaire(0.26 * e, b0 + Math.PI / 2)]], 0.017 * e, M.pression);
  const entreeBP = tuyau([[k(0.37), ...polaire(0.05 * e, b0 - Math.PI / 2)], [k(0.375), ...polaire(0.12 * e, b0 - Math.PI / 2)], [k(0.375), ...polaire(0.26 * e, b0 - Math.PI / 2)]], (ferme ? 0.017 : 0.025) * e, M.retour);
  // paliers, joint d'arbre et vis de la culasse
  const p1 = roulement(k(0.052), k(0.078), 0.0205 * e, 0.05 * e, O), p2 = roulement(k(0.338), k(0.36), 0.0205 * e, 0.045 * e, O), fixes = groupe(p1, p2, bague(k(0.004), k(0.018), 0.0202 * e, 0.032 * e, M.caoutchouc), ...Array.from({ length: 6 }, (_, i) => en(plaque(cercle(0.0085 * e, 6), k(0.418), k(0.428), M.acier), 0, ...polaire(0.09 * e, O.a0 + ((i + 0.5) / 6) * O.da))));
  // régulateur sur la culasse : son tiroir, tenu par un ressort, redresse le plateau quand la pression suffit
  const ar = -48 * RAD, reg = groupe(), sp = groupe(barre(-0.05 * e, 0.045 * e, 0.0055 * e, M.chrome), bague(-0.03 * e, -0.012 * e, 0, 0.0115 * e, M.chrome), bague(0.012 * e, 0.03 * e, 0, 0.0115 * e, M.chrome)), rr = ressort(0.0095 * e, 0.0018 * e, 6);
  reg.add(en(boite(0.13 * e, 0.036 * e, 0.045 * e, M.sombre), 0, 0, 0), bague(0.065 * e, 0.075 * e, 0, 0.012 * e, M.acier), sp, rr); en(reg, k(0.36), ...polaire(0.133 * e, ar)); reg.rotation.x = ar; horsTaille(reg);
  let inc = tilt, avant = null, coule = 0;
  // huile suivie : du boyau à la fente de la glace, en se partageant sur la fente, et l'inverse de l'autre côté
  const filets = huileSuivie() ? [[sortieHP, 1], [entreeBP, -1]].map(([tu, s]) => [-1, 1].map((d) => {
    const c = b0 + s * Math.PI / 2, xg = k(bar1 + 0.03), arc = [0, 12, 26, 40, 56].map((v) => [xg, ...polaire(r, c + d * v * RAD)]).reverse();
    const f = flux([...arc, [k(0.37), ...polaire(0.075 * e, c)], [k(0.375), ...polaire(0.12 * e, c)], [k(0.375), ...polaire(0.26 * e, c)]], M.pression, { n: 9, r: 0.0088 * e, dispersion: 0.003 * e }); tu.add(f); return f;
  })) : [];
  return { carter, tete, rot, fixes, reg, plateau: pivot, glace, hp, bp, sortieHP, entreeBP, k, ferme,
    incliner(v) { inc = v; },
    tourner(t) {
      rot.rotation.x = t; p1.tourner(t); p2.tourner(t); const lev = (0.5 - Math.min(1, Math.abs(inc) / (17 * RAD))) * 0.014 * e; sp.position.x = lev; rr.position.x = lev + 0.031 * e; rr.scale.x = 0.032 * e - lev;
      plateau.rotation.z = Math.abs(inc) < 1e-9 ? 0 : -inc;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + t - b0, dx = r * Math.cos(a) * Math.tan(inc), xp = k(X0) + dx;
        pistons[i].position.x = xp;
        huile[i].regler(xp + 0.136 * e, k(bar1), Math.sin(a) * inc < 0 ? M.pression : M.retour);
      }
      if (avant != null) coule += Math.max(-0.5, Math.min(0.5, t - avant)) * Math.tan(inc) * 0.42; avant = t;
      filets.forEach((l, i) => l.forEach((f, j) => f.avancer((i ? coule : -coule) + j / 18)));
      const [A, B] = inc >= 0 ? [M.retour, M.pression] : [M.pression, M.retour];
      teinter(hp, A); teinter(sortieHP, A); teinter(bp, B); teinter(entreeBP, B);
    } };
}

// ------------------------------------------------------------------ moteur orbital (gerotor à rouleaux)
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
const poserOrbital = (P, mo, nom = 'Moteur orbital') => {
  P(`${nom} : corps`, mo.corps, mo.fond); P(`${nom} : stator et rouleaux`, mo.anneau); P(`${nom} : rotor`, mo.rotor); P(`${nom} : chambres d'huile`, mo.cases); P(`${nom} : arbre`, mo.arbre);
};

// ------------------------------------------------------------------ moteur à axe brisé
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

// ------------------------------------------------------------------ vilebrequin, bielles et pistons
/** cyl : [{ x, a (inclinaison), dec (déphasage) }] ; r : manivelle, l : bielle, al : rayon du piston. */
export function embiellage(cyl, { r, l, al, m = M.gris, coupe = ouvert(-5, 185) }) {
  const xs = [...new Set(cyl.map((c) => c.x))].sort((a, b) => a - b), vil = groupe(), bielles = groupe(), pistons = groupe(), chemises = groupe(), jeux = [];
  const w = Math.min(0.05, al * 0.7);
  for (const x of xs) {
    const c = cyl.filter((q) => q.x === x)[0], g = groupe();
    const joue = (s) => { const p = plaque(boucle(r * 0.62, r * 0.46, [r, 0]) && [...Array(33)].map((_, i) => boucle(r * 0.62, r * 0.46, [r, 0]).point((i / 33) * boucle(r * 0.62, r * 0.46, [r, 0]).L)), x + s * w * 0.62 - w * 0.12, x + s * w * 0.62 + w * 0.12, M.acier); return groupe(p, bague(x + s * w * 0.62 - w * 0.12, x + s * w * 0.62 + w * 0.12, 0, r * 1.05, M.acier, { a0: 100 * RAD, da: 160 * RAD, coupe: M.acier })); };
    g.add(joue(-1), joue(1), en(barre(x - w * 0.6, x + w * 0.6, r * 0.33, M.chrome), 0, r, 0));
    g.rotation.x = c.dec || 0; vil.add(g);
  }
  vil.add(barre(xs[0] - w * 3, xs.at(-1) + w * 3, r * 0.4, M.acier));
  for (const c of cyl) {
    const incl = groupe(), b = groupe(), p = groupe(), ch = groupe();
    const lon = boite(w * 0.42, l, r * 0.32, M.sombre); lon.position.y = l / 2;
    b.add(lon, bague(-w * 0.3, w * 0.3, r * 0.34, r * 0.6, M.sombre), en(bague(-w * 0.3, w * 0.3, al * 0.16, al * 0.32, M.sombre), 0, l, 0)); b.position.x = c.x;
    const pi = revol([[-al * 0.5, 0], [-al * 0.5, al * 0.97], [al * 0.75, al * 0.97], [al * 0.75, 0]], M.chrome); pi.rotation.z = Math.PI / 2;
    p.add(pi, ...[0.3, 0.5].map((q) => { const s = bague(q * al, q * al + al * 0.08, al * 0.9, al * 0.99, M.noir); s.rotation.z = Math.PI / 2; return s; }));
    p.position.x = c.x;
    const haut = l + r + al * 0.95, chem = revol([[l - r - al * 0.6, al], [l - r - al * 0.6, al * 1.14], [haut, al * 1.14], [haut, al]], m, coupe); // axe X tourné vers le haut
    chem.rotation.z = Math.PI / 2; chem.position.x = c.x; ch.add(chem);
    for (const q of [b, p, ch]) { const i = groupe(q); i.rotation.x = c.a || 0; (q === b ? bielles : q === p ? pistons : chemises).add(i); }
    void incl;
    jeux.push({ c, b, p, haut });
  }
  return { vil, bielles, pistons, chemises, jeux, haut: l + r + al * 0.95, tourner(t) {
    vil.rotation.x = t;
    for (const j of jeux) {
      const a = t + (j.c.dec || 0) - (j.c.a || 0), [y, z] = polaire(r, a), h = y + Math.sqrt(l * l - z * z);
      j.b.position.y = y; j.b.position.z = z; j.b.rotation.x = Math.atan2(-z, h - y); j.p.position.y = h; j.h = h; j.v = -Math.sin(a);
    }
  } };
}

// ================================================================== les mécanismes
/** Moteur électrique et pompes en ligne. pompes : noms, du plus près au plus loin. */
export function groupeElectrique({ P, T }, { pompes = ['Pompe principale', 'Pompe de service'], m = M.gris }) {
  const R = 0.2, x1 = -0.12, x0 = -0.62;
  const fentes = []; for (let i = 0; i < 36; i++) for (const [f, r] of [[-0.3, 0.108], [-0.22, 0.14], [0.22, 0.14], [0.3, 0.108]]) fentes.push(polaire(r, ((i + f) * TAU) / 36));
  const oc = { a0: 110 * RAD, da: 225 * RAD };
  const arc = (r, n = 48) => Array.from({ length: n + 1 }, (_, i) => polaire(r, oc.a0 + (oc.da * i) / n));
  const tole = []; for (let i = 0; i < 26; i++) for (const [f, r] of [[0, 0.106], [0.3, 0.106], [0.3, 0.142], [0.8, 0.142], [0.8, 0.106]]) tole.push(polaire(r, oc.a0 + ((i + f) / 26) * oc.da)); tole.push(polaire(0.106, oc.a0 + oc.da));
  const stator = groupe(plaque([...arc(0.178), ...tole.reverse()], x0 + 0.1, x1 - 0.1, M.sombre));
  for (let i = 0; i < 26; i++) { const [y, z] = polaire(0.124, oc.a0 + ((i + 0.55) / 26) * oc.da); stator.add(en(barre(x0 + 0.055, x1 - 0.055, 0.0105, M.cuivre), 0, y, z)); }
  for (const x of [x0 + 0.06, x1 - 0.06]) stator.add(bague(x - 0.02, x + 0.02, 0.11, 0.146, M.cuivre, { ...oc, coupe: M.cuivre }));
  P('Stator et bobinage', stator);
  const rotor = groupe(bague(x0 + 0.1, x1 - 0.1, 0.03, 0.1, M.sombre), bague(x0 + 0.08, x0 + 0.1, 0.06, 0.098, M.acier), bague(x1 - 0.1, x1 - 0.08, 0.06, 0.098, M.acier));
  for (let i = 0; i < 28; i++) { const b = boite(x1 - x0 - 0.2, 0.004, 0.007, M.acier), a = (i / 28) * TAU; b.position.set((x0 + x1) / 2, ...polaire(0.1005, a)); b.rotation.x = a; rotor.add(b); }
  const arbre = groupe(rotor); P('Rotor', arbre);
  const carc = groupe(revol([[x0, 0.18], [x0, 0.196], [x1, 0.196], [x1, 0.18]], m, oc));
  for (let i = 0; i < 22; i++) { const a = oc.a0 + ((i + 0.5) / 22) * oc.da, f = boite(x1 - x0 - 0.06, 0.03, 0.005, m); f.position.set((x0 + x1) / 2, ...polaire(R + 0.008, a)); f.rotation.x = a; carc.add(f); }
  P('Carcasse à ailettes', carc);
  P('Flasques', revol([[x0 - 0.03, 0.045], [x0 - 0.02, 0.19], [x0, 0.196], [x0 + 0.012, 0.18], [x0, 0.045]], m, oc), revol([[x1 + 0.03, 0.045], [x1 + 0.02, 0.19], [x1, 0.196], [x1 - 0.012, 0.18], [x1, 0.045]], m, oc));
  const r1 = roulement(x0 - 0.028, x0 + 0.002, 0.022, 0.045), r2 = roulement(x1 - 0.002, x1 + 0.028, 0.022, 0.045); P('Roulements', r1, r2);
  const vent = groupe(bague(x0 - 0.09, x0 - 0.05, 0, 0.035, M.noir)); for (let i = 0; i < 7; i++) { const p = boite(0.035, 0.12, 0.006, M.noir), a = (i / 7) * TAU; p.position.set(x0 - 0.07, ...polaire(0.085, a)); p.rotation.x = a; vent.add(p); }
  P('Ventilateur', vent); P('Capot du ventilateur', revol([[x0 - 0.12, 0.16], [x0 - 0.12, 0.19], [x0 - 0.02, 0.2], [x0 - 0.02, 0.194], [x0 - 0.11, 0.184], [x0 - 0.11, 0.16]], M.noir, oc));
  P('Boîte à bornes', en(boite(0.17, 0.11, 0.15, m), (x0 + x1) / 2, 0.262, -0.05), en(boite(0.18, 0.012, 0.16, M.sombre), (x0 + x1) / 2, 0.323, -0.05), ...[-0.05, 0, 0.05].map((x) => en(groupe(en(maille(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 12), M.cuivre), 0, 0, 0)), (x0 + x1) / 2 + x, 0.345, -0.05)));
  P('Pattes de fixation', ...[x0 + 0.07, x1 - 0.07].flatMap((x) => [-1, 1].map((s) => groupe(en(boite(0.07, 0.016, 0.1, m), x, -0.232, s * 0.15), en(boite(0.012, 0.07, 0.07, m), x, -0.2, s * 0.135)))));
  const acc = groupe(barre(x0 - 0.1, 0.0, 0.022, M.acier), bague(-0.075, -0.045, 0.02, 0.06, M.sombre), bague(-0.045, -0.02, 0.02, 0.055, M.caoutchouc), bague(-0.02, 0.01, 0.02, 0.06, M.sombre)); P("Arbre et accouplement", acc);
  let x = 0.06; const ps = pompes.map((nom, i) => { const e = i ? 0.8 : 1, p = pompeAxiale(x, { e, m }); x += 0.42 * e + 0.05 * e; poserPompe(P, p, nom, pompes.length < 2); return p; });
  T((t) => { const a = t * 3.2; for (const o of [arbre, vent, acc]) o.rotation.x = a; r1.tourner(a); r2.tourner(a); ps.forEach((p, i) => { p.incliner((10 + 7 * Math.sin(t * 0.5 + i * 1.7)) * RAD); p.tourner(a); }); });
}
function poserPompe(P, p, nom, detail = true) {
  P(`${nom} : carter`, p.carter, p.tete);
  if (detail) { P(`${nom} : plateau incliné`, p.plateau); P(`${nom} : barillet et pistons`, p.rot); P(`${nom} : glace de distribution`, p.glace, p.hp, p.bp); } else P(`${nom} : plateau, barillet et pistons`, p.plateau, p.rot, p.glace, p.hp, p.bp);
  P(`${nom} : paliers, joint et vis`, p.fixes); P(`${nom} : ${p.ferme ? 'commande du plateau' : 'régulateur'}`, p.reg); P(`${nom} : orifices`, p.sortieHP, p.entreeBP);
}
/** Moteur diesel quatre cylindres et pompes en bout de vilebrequin. */
export function groupeDiesel({ P, T }, { n = 4, pompes = ['Pompe à cylindrée variable'], m = M.jaune }) {
  const s = 0.15, al = 0.058, r = 0.05, l = 0.17, dec = n === 4 ? [0, Math.PI, Math.PI, 0] : n === 6 ? [0, 240, 120, 120, 240, 0].map((v) => v * RAD) : Array.from({ length: n }, (_, i) => (i * TAU) / n);
  const X = Array.from({ length: n }, (_, i) => -0.2 - (n - 1 - i) * s), E = embiellage(X.map((x, i) => ({ x, dec: dec[i] })), { r, l, al, m });
  P('Vilebrequin', E.vil); P('Bielles', E.bielles); P('Pistons', E.pistons); P('Cylindres', E.chemises);
  const L = X.at(-1) - X[0] + 0.15, xm = (X[0] + X.at(-1)) / 2;
  const dos = en(boite(L, 0.3, 0.02, m), xm, 0.14, -0.085), cart = plaque([[0.0, -0.095], [-0.085, -0.095], [-0.12, -0.06], [-0.12, 0.06], [-0.085, 0.095], [-0.075, 0.09], [-0.108, 0.055], [-0.108, -0.055], [-0.078, -0.083], [0, -0.083]], xm - L / 2, xm + L / 2, M.noir);
  P("Bloc moteur et carter d'huile", dos, cart);
  const cul = groupe(en(boite(L, 0.05, 0.17, m), xm, E.haut + 0.07, -0.0)); P('Culasse', cul);
  const sou = groupe(), S = []; for (let i = 0; i < n; i++) for (const c of [-1, 1]) { const v = groupe(maille(new THREE.CylinderGeometry(0.0225, 0.015, 0.007, 20), M.acier), en(maille(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 10), M.acier), 0, 0.07)); v.position.set(X[i] + c * 0.027, E.haut + 0.03, 0.02); sou.add(v); S.push([v, i, c]); } P('Soupapes', sou);
  const gaz = groupe(), G = X.map((x) => { const g = volume(0, al * 0.96, M.air, { brut: true }); g.rotation.z = Math.PI / 2; g.position.x = x; const q = groupe(g); gaz.add(q); return g; }); P('Gaz dans les cylindres', gaz);
  const jets = [], inj = groupe(); for (const x of X) { const j = maille(new THREE.ConeGeometry(0.026, 0.045, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0x8a4a00, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); en(j, x, E.haut + 0.012, 0.0); jets.push(j); inj.add(en(maille(new THREE.CylinderGeometry(0.0085, 0.0085, 0.11, 16), M.bronze), x, E.haut + 0.095, 0), en(maille(new THREE.CylinderGeometry(0.0035, 0.0035, 0.05, 10), M.acier), x, E.haut + 0.05, 0), en(maille(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 6), M.acier), x, E.haut + 0.15, 0)); }
  P('Injecteurs', inj, tuyau([[X[0], E.haut + 0.16, 0], [(X[0] + X.at(-1)) / 2, E.haut + 0.185, 0], [X.at(-1), E.haut + 0.16, 0]], 0.004, M.acier)); P('Gazole pulvérisé', ...jets);
  const vol = groupe(engrenage(60, 0.0046, -0.09, -0.06, 0.03, M.sombre), barre(-0.12, 0.0, 0.022, M.acier), bague(-0.02, 0.01, 0.02, 0.06, M.sombre)); P("Volant et accouplement", vol);
  let x = 0.06; const ps = pompes.map((nom, i) => { const e = i ? 0.8 : 1, p = pompeAxiale(x, { e }); x += 0.47 * e; poserPompe(P, p, nom, pompes.length < 2); return p; });
  const ordre = n === 4 ? [0, 3, 1, 2] : n === 3 ? [0, 1, 2] : [0, 5, 1, 4, 2, 3]; // trois cylindres : une détente tous les 240°
  T((t) => {
    const a = t * 2.6; E.tourner(a); vol.rotation.x = a;
    for (let i = 0; i < n; i++) {
      const tours = ((a + dec[i]) / TAU + (ordre[i] % 2 ? 1 : 0)) / 2, p = ((tours % 1) + 1) % 1; // quatre temps : détente, échappement, admission, compression
      const h = E.jeux[i].h + al * 0.76, g = G[i], y0 = Math.min(h, E.haut + 0.02);
      g.scale.x = Math.max(1e-3, E.haut + 0.025 - y0); g.position.y = y0;
      jets[i].visible = p < 0.05 || p > 0.98;
      teinter(g, p < 0.25 ? M.airChaud : p < 0.5 ? M.retour === null ? M.air : M.gris : M.air);
    }
    for (const [v, i, c] of S) { const tours = ((a + dec[i]) / TAU + (ordre[i] % 2 ? 1 : 0)) / 2, p = ((tours % 1) + 1) % 1, d = c < 0 ? (p - 0.25) / 0.25 : (p - 0.5) / 0.25; v.position.y = E.haut + 0.035 - (d > 0 && d < 1 ? 0.016 * Math.sin(d * Math.PI) : 0); }
    ps.forEach((p, i) => { p.incliner((10 + 7 * Math.sin(t * 0.5 + i * 1.7)) * RAD); p.tourner(a); });
  });
}
/** Boucle fermée : pompe hydrostatique, moteur à axe brisé ; le plateau change de côté et le moteur change de sens.
 *  Au bout de l'arbre, la pompe de gavage remplit la boucle par un filtre et deux clapets ; deux soupapes la protègent ; une valve en laisse sortir l'huile chaude. */
export function hydrostatique({ P, T }, { pompe = 'Pompe hydrostatique', moteur = 'Moteur' }) {
  const p = pompeAxiale(-0.5, { ferme: true }), m = moteurBrise(0.42, {}), b0 = 45 * RAD, h = polaire(0.26, b0 + Math.PI / 2), b = polaire(0.26, b0 - Math.PI / 2);
  poserPompe(P, p, pompe);
  P(`${moteur} : carter`, m.carter, m.arriere); P(`${moteur} : arbre et flasque`, m.flasque); P(`${moteur} : barillet`, m.fut); P(`${moteur} : pistons`, m.pistons);
  const x = p.k(0.375), A = [[x, ...h], [x + 0.06, h[0] * 1.15, h[1] * 1.1], [0.5, h[0] * 1.15, h[1] * 1.1], [0.62, 0.0, 0.17], [0.615, 0.06, 0.08]], B = [[x, ...b], [x + 0.06, b[0] * 1.15, b[1] * 1.1], [0.5, b[0] * 1.25, b[1] * 1.1], [0.62, 0.24, -0.1], [0.6, 0.16, -0.03]];
  const ta = tuyau(A, 0.012, M.verre), tb = tuyau(B, 0.012, M.verre), fa = flux(A, M.pression, { n: 30, r: 0.01 }), fb = flux(B, M.retour, { n: 30, r: 0.01 });
  P('Conduite A', ta, fa); P('Conduite B', tb, fb);
  // pompe de gavage : deux petits engrenages contre la culasse, sur le même arbre
  const z = 10, mo = 0.0072, rp = (z * mo) / 2, re = rp + mo, ga = -0.072, gb = -0.022, ext = stade(re + 0.016, re + 0.016, [2 * rp, 0]), g1 = groupe(engrenage(z, mo, ga, gb, 0.01, M.acier)), g2 = groupe(engrenage(z, mo, ga, gb, 0.01, M.bronze), barre(ga - 0.004, gb + 0.004, 0.0115, M.sombre));
  for (const g of [g1, g2]) g.traverse((q) => { q.userData.net = true; });
  P('Pompe de gavage : engrenages', g1, en(groupe(g2), 0, 2 * rp, 0)); P('Pompe de gavage : boîtier', plaque(ext, ga - 0.008, gb, M.gris, [stade(re + 0.002, re + 0.002, [2 * rp, 0])]));
  // l'huile neuve : réservoir, pompe de gavage, filtre, bloc des clapets
  const xb = 0.13, asp = [[-0.045, -0.26, 0.16], [-0.045, -0.12, 0.13], [-0.045, 0.0, 0.085], [-0.045, rp, 0.05]], ref = [[-0.045, rp, -0.045], [-0.045, 0.11, -0.085], [-0.045, 0.24, -0.06], [-0.035, 0.31, 0.03], [0.03, 0.31, 0.06]], apr = [[0.17, 0.31, 0.06], [0.215, 0.29, 0.05], [0.2, 0.15, 0.03], [xb, 0.03, 0.02], [xb, 0, 0]];
  const faible = (l, n, mat) => { const f = flux(l, mat, { n, r: 0.0065 }); return [tuyau(l, 0.0095, M.verre), f]; }, [t1, f1] = faible(asp, 9, M.retour), [t2, f2] = faible(ref, 13, M.huile), [t3, f3] = faible(apr, 12, M.huile);
  P('Aspiration du gavage', horsTaille(groupe(t1, f1))); P('Huile de gavage', horsTaille(groupe(t2, f2, t3, f3)));
  P('Filtre de gavage', horsTaille(en(groupe(revol([[0.02, 0], [0.02, 0.042], [0.18, 0.042], [0.18, 0], [0.172, 0], [0.172, 0.036], [0.028, 0.036], [0.028, 0]], M.bleu, O), ...Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU, q = boite(0.125, 0.014, 0.002, M.jaune); en(q, 0.1, ...polaire(0.022, a)); q.rotation.x = a; return q; })), 0, 0.31, 0.06)));
  // bloc entre A et B : un clapet de gavage et une soupape haute pression de chaque côté
  const diag = (o) => { const g = groupe(o); g.rotation.x = b0 + Math.PI / 2; return g; }, D = h[0] * 1.15 / Math.cos(b0 + Math.PI / 2), blo = groupe(), Yb = (l0, l1, r, mat, xx = 0) => en(maille(new THREE.CylinderGeometry(r, r, Math.abs(l1 - l0), 18), mat), xb + xx, (l0 + l1) / 2, 0);
  blo.add(Yb(-D, D, 0.0095, M.verre, -0.028), Yb(-D, D, 0.0095, M.verre, 0.028), en(boite(0.075, 0.02, 0.022, M.verre), xb, D, 0), en(boite(0.075, 0.02, 0.022, M.verre), xb, -D, 0), en(boite(0.075, 0.03, 0.03, M.verre), xb, 0, 0)); P('Bloc entre les conduites', diag(blo));
  const jeu = [1, -1].map((s) => { // s = 1 : côté A
    const ress = (r, f, mat) => { const q = groupe(ressort(r, f, 5, mat)); q.rotation.z = (s * Math.PI) / 2; return q; };
    const cg = groupe(maille(new THREE.SphereGeometry(0.0155, 18, 14), M.chrome)), rg = ress(0.011, 0.002, M.ressort), si = groupe(en(maille(new THREE.TorusGeometry(0.0125, 0.0045, 10, 24).rotateX(Math.PI / 2), M.acier), xb - 0.028, s * 0.075, 0), en(maille(new THREE.TorusGeometry(0.0125, 0.0045, 10, 24).rotateX(Math.PI / 2), M.acier), xb + 0.028, s * 0.185, 0));
    const cs = groupe(maille(new THREE.ConeGeometry(0.0165, 0.032, 18).rotateX(s > 0 ? 0 : Math.PI), M.cuivre)), rr = ress(0.013, 0.0034, M.rouge); en(cg, xb - 0.028, 0, 0); en(rg, xb - 0.028, 0, 0); en(cs, xb + 0.028, 0, 0); en(rr, xb + 0.028, s * 0.055, 0);
    return { s, cg, rg, si, cs, rr };
  });
  P('Clapets de gavage', ...jeu.map((j) => diag(groupe(j.cg, j.rg)))); P('Soupapes haute pression', ...jeu.map((j) => diag(groupe(j.cs, j.rr)))); P('Sièges', ...jeu.map((j) => diag(groupe(j.si))));
  const vers = (a0, a1, xx, mat) => { const f = flux([[xb + xx, a0, 0], [xb + xx, (a0 + a1) / 2, 0], [xb + xx, a1, 0]], mat, { n: 7, r: 0.0065 }); return f; }, gv = [1, -1].map((s) => vers(0, s * D, -0.028, M.huile)), hp = [1, -1].map((s) => vers(s * D, 0, 0.028, M.pression)); P('Huile dans le bloc', ...gv.map(diag), ...hp.map(diag));
  // valve de balayage : la pression pousse son tiroir et ouvre la sortie du côté basse pression
  const ox = 0.4, oy = 0.215, oz = 0.17, tir = groupe(barre(-0.075, 0.075, 0.006, M.chrome), ...[-0.055, 0, 0.055].map((q) => bague(q - 0.013, q + 0.013, 0, 0.0165, M.chrome))), vb = en(groupe(revol([[-0.11, 0], [-0.11, 0.03], [0.11, 0.03], [0.11, 0], [0.102, 0], [0.102, 0.0175], [-0.102, 0.0175], [-0.102, 0]], M.gris, O), tir), ox, oy, oz);
  P(`${moteur} : valve de balayage`, horsTaille(vb));
  const la = [[ox - 0.1, h[0] * 1.15, h[1] * 1.1], [ox - 0.115, -0.05, 0.25], [ox - 0.115, oy - 0.03, oz + 0.02], [ox - 0.09, oy, oz]], lb = [[ox + 0.12, b[0] * 1.2, b[1] * 1.1], [ox + 0.125, 0.3, -0.05], [ox + 0.115, oy + 0.04, oz - 0.03], [ox + 0.09, oy, oz]], so = [[ox, oy, oz], [ox, oy + 0.07, oz + 0.04], [ox + 0.06, oy + 0.15, oz + 0.05], [ox + 0.18, oy + 0.17, oz + 0.05]];
  const [ua, qa] = faible(la, 12, M.pression), [ub, qb] = faible(lb, 11, M.retour), [us, qs] = faible(so, 9, M.retour); P('Conduites du balayage', horsTaille(groupe(ua, qa, ub, qb, us, qs)));
  let q = 0, avant = null, bal = 0, dech = 0;
  T((t) => {
    const w = 0.45, i = Math.sin(t * w), th = -(1.6 / w) * Math.cos(t * w), dt = avant == null ? 0 : Math.min(0.1, Math.max(0, t - avant)); avant = t; q += dt;
    p.incliner(16 * RAD * i); p.tourner(t * 3); m.tourner(th, i); fa.avancer(-th * 0.12); fb.avancer(th * 0.12); teinter(fa, i > 0 ? M.retour : M.pression); teinter(fb, i > 0 ? M.pression : M.retour);
    g1.rotation.x = t * 3; g2.rotation.x = engrene(t * 3, z, z, 0); f1.avancer(q * 0.3); f2.avancer(q * 0.22); f3.avancer(q * 0.25);
    const haute = i > 0 ? -1 : 1, net = part(Math.abs(i), 0.08, 0.3), sur = part(Math.abs(i), 0.965, 0.99); // sur : la charge coince, la soupape du côté haute pression s'ouvre
    dech += dt * sur; bal += dt * net;
    jeu.forEach((j, k) => { const og = j.s === haute ? 0 : net, os = j.s === haute ? sur : 0, yc = j.s * (0.0875 + 0.018 * og), ys = j.s * (0.17 - 0.022 * os); j.cg.position.y = yc; j.rg.position.y = yc + j.s * 0.012; j.rg.scale.x = 0.15 - Math.abs(yc) + 0; j.cs.position.y = ys; j.rr.position.y = j.s * 0.05; j.rr.scale.x = Math.abs(ys) - 0.016 - 0.05;
      gv[k].visible = og > 0.4; gv[k].avancer(q * 0.5); hp[k].visible = os > 0.2; hp[k].avancer(dech * 0.9); });
    tir.position.x = -0.02 * haute * net * -1; const basse = haute > 0 ? qb : qa, forte = haute > 0 ? qa : qb; teinter(qa, haute > 0 ? M.pression : M.retour); teinter(qb, haute > 0 ? M.retour : M.pression); basse.avancer(bal * 0.3); forte.avancer(0); qs.visible = net > 0.3; qs.avancer(bal * 0.3);
  });
}
export function orbital({ P, T }, { z = 6, dehors = false }) { const m = moteurOrbital(0, { e: 2.2, z }); if (!dehors) m.fond.traverse?.((o) => { if (o.isMesh) o.material = M.verre; }); poserOrbital(P, m);
  if (dehors) { // sept vis au dos, deux orifices côte à côte
    P('Vis du couvercle', ...Array.from({ length: 7 }, (_, i) => en(plaque(cercle(0.022, 6), 0.44, 0.462, M.acier), 0, ...polaire(0.15, (i / 7) * TAU))));
    P('Orifices', ...[-0.055, 0.055].flatMap((z_) => [[0.035, 0.03, 0.2, M.acier], [0.024, 0.16, 0.29, M.caoutchouc]].map(([r, h, y, q]) => en(maille(new THREE.CylinderGeometry(r, r, h, 24), q), 0.12, y, z_))));
  }
  /* couvercle en verre, pour voir le rotor */ T((t) => m.tourner(t * 0.45)); }

/** Réducteur : moteur orbital, frein à disques, étages planétaires, sortie barbotin, roue ou bride. */
export function reducteur({ P, T }, { etages = 2, sortie = 'barbotin', frein = true, satellites = [3, 3, 3], m = M.rouge }) {
  const mo = moteurOrbital(-0.5, { e: 1, sortie: 0 }); // arbre retourné vers +X
  const g = groupe(mo.corps, mo.fond), o = [mo.anneau, mo.rotor, mo.cases, mo.arbre], ret = (q) => { const w = groupe(q); w.position.x = -0.62; w.rotation.y = Math.PI; w.children[0].position.x += 0; return w; };
  P('Moteur orbital : corps', ret(g)); P('Moteur orbital : stator, rotor et huile', ...o.map(ret));
  // x du moteur retourné : de −0,32 à −0,12 ; l'arbre sort vers +X
  let x = -0.1; const arbre = groupe(barre(-0.14, x + 0.11, 0.017, M.acier)); P("Arbre d'entrée", arbre);
  if (frein) {
    const fixes = groupe(), tour = groupe(); for (let i = 0; i < 4; i++) { fixes.add(bague(x + i * 0.014, x + i * 0.014 + 0.006, 0.045, 0.095, M.sombre, O)); tour.add(bague(x + 0.007 + i * 0.014, x + 0.013 + i * 0.014, 0.02, 0.08, M.bronze)); }
    arbre.add(tour); P('Frein à disques', fixes); x += 0.09;
  }
  const et = []; for (let i = 0; i < etages; i++) { const e = planetaire({ zs: i ? 18 : 15, zp: i ? 18 : 21, mo: 0.0047 + 0.0004 * i, x, e: 0.04 + 0.012 * i, re: 0.165, n: satellites[i] }); P(`Étage ${i + 1} : solaire`, e.solaire); P(`Étage ${i + 1} : satellites et porte-satellites`, e.porte); P(`Étage ${i + 1} : couronne`, e.couronne); et.push(e); x += 0.085 + 0.018 * i; }
  const rs1 = roulement(x - 0.012, x + 0.004, 0.036, 0.09, O); P('Palier et joint de sortie', rs1, bague(x + 0.006, x + 0.018, 0.0355, 0.16, M.caoutchouc, O));
  P('Carter du réducteur', revol([[-0.12, 0.1], [-0.12, 0.178], [x + 0.005, 0.178], [x + 0.005, 0.166], [-0.105, 0.166], [-0.105, 0.1]], m, O));
  const s = groupe(barre(x - 0.03, x + 0.12, 0.035, M.acier), bague(x + 0.02, x + 0.04, 0.03, 0.12, M.acier)); let suite = () => {};
  if (sortie === 'barbotin') {
    const pas = 0.092, ch = chaine({ z1: 13, z2: 11, pas, entraxe: 0.95, b: -Math.PI / 2, x: x + 0.09, large: 0.08 });
    s.add(ch.roue1(0.05, M.sombre)); const f = en(groupe(), 0, ...ch.c); const f2 = groupe(ch.roue2(0.05, M.sombre)); f.add(f2);
    const B = boucle(ch.r1 + 0.05, ch.r2 + 0.05, ch.c), n = Math.round(B.L / pas), tu = exemplaires(new THREE.BoxGeometry(0.3, 0.03, pas * 0.9).translate(0, 0, 0), M.noir, n);
    P('Barbotin et arbre de sortie', s); P('Roue folle', f); P('Chaîne de chenille', ch.groupe); P('Tuiles', tu);
    suite = (a) => { const s0 = a * ch.r1, [t1, t2] = ch.tourner(s0); s.rotation.x = t1; f2.rotation.x = t2; for (let i = 0; i < n; i++) { const u = (s0 / ch.r1) * (ch.r1 + 0.05) * (B.L / (n * pas)) + (i * B.L) / n, p = B.point(u), q = B.point(u + 0.01); tu.placer(i, x + 0.09, p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) + 0 - Math.PI / 2 + Math.PI / 2); } tu.fini(); };
  } else if (sortie === 'roue') {
    const pn = revol([[x + 0.03, 0.2], [x + 0.0, 0.25], [x + 0.01, 0.4], [x + 0.05, 0.43], [x + 0.21, 0.43], [x + 0.25, 0.4], [x + 0.26, 0.25], [x + 0.23, 0.2]], M.caoutchouc, O); s.add(pn, bague(x + 0.04, x + 0.22, 0.17, 0.2, M.gris, O), bague(x + 0.04, x + 0.055, 0.05, 0.18, M.gris));
    for (let i = 0; i < 30; i++) { const a = O.a0 + ((i + 0.5) / 30) * O.da, c = boite(0.17, 0.02, 0.035, M.caoutchouc); c.position.set(x + 0.13, ...polaire(0.435, a)); c.rotation.x = a; s.add(c); }
    P('Roue', s); suite = (a) => { s.rotation.x = a; };
  } else { P('Arbre de sortie', s); suite = (a) => { s.rotation.x = a; }; }
  T((t) => { let a = t * 4; mo.tourner(-a); arbre.rotation.x = a; for (const e of et) a = e.tourner(a); rs1.tourner(a); suite(a); });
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
/** Couronne d'orientation à vis sans fin (une ou deux vis). */
export function visCouronne({ P, T }, { vis = 1, m = M.rouge }) {
  const mo = 0.01, z = 62, rp = (z * mo) / 2, rv = 0.045, k = 2; // vis à deux filets, dans le plan de la couronne
  const c = groupe(engrenage(z, mo, 0, 0.055, 0.22, M.acier)); for (let i = 0; i < 16; i++) c.add(en(barre(-0.012, 0.062, 0.009, M.sombre), 0, ...polaire(0.245, (i / 16) * TAU)));
  P('Couronne dentée', c); P('Billes', groupe(...Array.from({ length: 40 }, (_, i) => en(maille(new THREE.SphereGeometry(0.013, 12, 8), M.chrome), 0.0275, ...polaire(0.205, (i / 40) * TAU))))); P('Bague fixe', bague(-0.02, 0.055, 0.15, 0.19, M.gris));
  const V = []; for (let q = 0; q < vis; q++) {
    const g = groupe(barre(-0.24, 0.24, 0.03, M.bronze)); for (let j = 0; j < k; j++) { const pts = []; for (let i = 0; i <= 90; i++) { const x = -0.15 + (0.3 * i) / 90; pts.push([x, ...polaire(rv - 0.007, (x / (k * mo * Math.PI)) * TAU + (j / k) * TAU)]); } g.add(tuyau(pts, 0.0095, M.bronze)); }
    const w = groupe(g); w.rotation.y = Math.PI / 2; w.position.set(0.0275, (q ? -1 : 1) * (rp + rv - 0.012), 0); const mt = moteurOrbital(0, { e: 0.8, sortie: 0.04 }); const mm = groupe(mt.corps, mt.fond, mt.anneau, mt.rotor, mt.cases, mt.arbre); mm.position.x = 0.27; w.add(mm);
    P(vis > 1 ? `Vis sans fin ${q + 1} et moteur` : 'Vis sans fin et moteur', w); V.push([g, mt, q ? 1 : -1]);
  }
  P('Carter', plaque(cercle(0.42, 72), -0.035, -0.022, m, [cercle(0.14)]));
  T((t) => { const a = 0.9 * Math.sin(t * 0.25); c.rotation.x = a; for (const [g, mt, s] of V) { const v = (a * z / k) * s; g.rotation.x = v; mt.tourner(v); } });
}

/** Surcompresseur à trois cylindres en éventail sur un même maneton. */
export function surcompresseur({ P, T }, { courroie = true }) {
  const r = 0.045, l = 0.19, al = 0.062, cyl = [0, 1, 2].map((i) => ({ x: (i - 1) * 0.075, a: (i - 1) * -60 * RAD, dec: 0 })), E = embiellage(cyl, { r, l, al, m: M.gris });
  P('Vilebrequin', E.vil); P('Bielles', E.bielles); P('Pistons', E.pistons); P('Cylindres', E.chemises);
  const cul = groupe(), cl = groupe(), gz = groupe(), fx = groupe(), J = cyl.map((c) => {
    const w = groupe(), q = groupe(), g = volume(0, al * 0.96, M.air, { brut: true }), gr = huileSuivie() ? grainsDe(0, al * 0.9, M.air) : null; g.rotation.z = Math.PI / 2; g.position.x = c.x; if (gr) { gr.rotation.z = Math.PI / 2; gr.position.x = c.x; q.add(gr); } w.rotation.x = q.rotation.x = c.a;
    const pl = revol([[E.haut + 0.02, 0], [E.haut + 0.02, al * 1.2], [E.haut + 0.07, al * 1.2], [E.haut + 0.07, 0]], M.rouge, ouvert(-5, 185)); pl.rotation.z = Math.PI / 2; pl.position.x = c.x; const pw = groupe(pl); pw.rotation.x = c.a; cul.add(pw);
    const v = [-1, 1].map((s) => en(maille(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 24), s < 0 ? M.bleu : M.airChaud), c.x + s * 0.028, E.haut + 0.012, 0.012)); w.add(...v); cl.add(w);
    q.add(g); gz.add(q);
    const vers = (pts) => pts.map(([x, y, z]) => { const [cy, s] = [Math.cos(c.a), Math.sin(c.a)]; return [c.x + x, y * cy - z * s, y * s + z * cy]; });
    const H = E.haut, a = flux(vers([[-0.028, H + 0.2, 0], [-0.028, H + 0.1, 0], [-0.028, H + 0.02, 0]]), M.air, { n: 7, r: 0.008 }), b = flux(vers([[0.028, H + 0.02, 0], [0.028, H + 0.1, 0], [0.028, H + 0.2, 0]]), M.airChaud, { n: 9, r: 0.008 }); fx.add(a, b);
    return { v, g, gr, a, b, da: 0, db: 0 };
  });
  P('Culasses', cul); P("Clapets d'aspiration et de refoulement", cl); P('Air dans les cylindres', gz); P("Passage de l'air", fx);
  P('Carter', bague(-0.15, -0.13, 0.03, 0.13, M.rouge), bague(0.13, 0.15, 0.03, 0.13, M.rouge), revol([[-0.13, 0.118], [-0.13, 0.13], [0.13, 0.13], [0.13, 0.118]], M.rouge, { a0: 100 * RAD, da: 165 * RAD }));
  const vol = groupe(bague(0.2, 0.26, 0.17, 0.21, M.noir), bague(0.21, 0.25, 0.018, 0.05, M.noir), barre(0.1, 0.27, 0.018, M.acier)); for (let i = 0; i < 5; i++) { const b = boite(0.025, 0.14, 0.03, M.noir), a = (i / 5) * TAU; b.position.set(0.23, ...polaire(0.11, a)); b.rotation.x = a; vol.add(b); } P('Volant', vol);
  let pp = null; if (courroie) { const c = [-0.12, -0.52], B = boucle(0.212, 0.07, c), pts = Array.from({ length: 70 }, (_, i) => [0.23, ...B.point((i / 70) * B.L)]); const cu = maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true), 160, 0.009, 8, true), M.caoutchouc); const tr = exemplaires(new THREE.BoxGeometry(0.02, 0.006, 0.012), M.jaune, 6); pp = en(groupe(bague(0.2, 0.26, 0.018, 0.068, M.sombre), barre(0.1, 0.27, 0.018, M.acier)), 0, ...c); pp.children[0].add(boite(0.002, 0.1, 0.012, M.jaune)); pp.children[0].children.at(-1).position.set(0.262, 0, 0); P('Courroie', cu, tr); P('Poulie motrice', pp); pp.userData.f = (a) => { pp.rotation.x = (a * 0.212) / 0.07; for (let i = 0; i < 6; i++) { const p = B.point(a * 0.212 + (i * B.L) / 6); tr.placer(i, 0.23, ...p, 0); } tr.fini(); }; }
  let pr = 0;
  T((t) => { const a = t * 2.2, dt = Math.min(0.1, Math.max(0, t - pr)); pr = t; E.tourner(a); vol.rotation.x = a; pp?.userData.f(a);
    J.forEach((j, i) => { const e = E.jeux[i], h = e.h + al * 0.76, up = Math.sin(t * 2.2 - cyl[i].a) < 0, taux = (h - (l - r)) / (2 * r); j.g.position.y = h; j.g.scale.x = Math.max(1e-3, E.haut + 0.01 - h); const ref = up && taux > 0.75, asp = !up; teinter(j.g, up ? M.airChaud : M.air); if (j.gr) { j.gr.remplir(h, E.haut + 0.01); teinter(j.gr, up ? M.airChaud : M.air); } j.v[0].position.y = E.haut + 0.012 - (asp ? 0.01 : 0); j.v[1].position.y = E.haut + 0.012 + (ref ? 0.01 : 0); if (asp) j.da += dt * 0.9; if (ref) j.db += dt * 1.6; j.a.avancer(j.da); j.b.avancer(j.db); }); });
}
/** Pompe à eau à trois plongeurs, entraînée par un moteur hydraulique. */
export function triplex({ P, T }, { moteur = 'orbital' }) {
  const r = 0.03, l = 0.13, X = [-0.09, 0, 0.09], G = groupe(), incl = -90 * RAD; void G;
  const E = embiellage(X.map((x, i) => ({ x, a: 90 * RAD, dec: (i * TAU) / 3 })), { r, l, al: 0.024, m: M.gris, coupe: ouvert(175, 365) });
  P('Vilebrequin', E.vil); P('Bielles', E.bielles); P('Plongeurs', E.pistons); void incl;
  P('Carter', plaque([[-0.075, -0.075], [0.075, -0.075], [0.075, -0.066], [-0.066, -0.066], [-0.066, 0.12], [-0.075, 0.12]], -0.15, 0.15, M.bleu));
  const z0 = E.haut - 0.03, bloc = groupe(), ea = groupe(), bi = groupe(), H = [];
  for (const x of X) { bloc.add(en(boite(0.05, 0.012, 0.09, M.bronze), x, -0.032, z0 + 0.045), en(boite(0.05, 0.2, 0.01, M.verre), x, 0, z0 + 0.105)); const c = en(maille(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 24), M.verre), x, 0, z0 + 0.07); bloc.add(c); const lig = en(maille(new THREE.CylinderGeometry(0.0165, 0.0165, 1, 20), M.eau), x, 0, z0 + 0.07); ea.add(lig); const b = [-1, 1].map((s) => en(maille(new THREE.SphereGeometry(0.012, 16, 12), M.chrome), x, s * 0.055, z0 + 0.07)); bi.add(...b); H.push([lig, b]); }
  P('Bloc et sièges de clapets', bloc); P('Eau dans les chambres', ea); P('Clapets à bille', bi);
  const bas = tuyau([[-0.28, -0.12, z0 + 0.07], [0, -0.12, z0 + 0.07], [0.13, -0.12, z0 + 0.07]], 0.022, M.verre), haut = tuyau([[-0.13, 0.12, z0 + 0.07], [0, 0.12, z0 + 0.07], [0.3, 0.12, z0 + 0.07]], 0.018, M.verre), f1 = flux([[-0.28, -0.12, z0 + 0.07], [0, -0.12, z0 + 0.07], [0.1, -0.12, z0 + 0.07]], M.eau, { n: 20, r: 0.009, dispersion: 0.008 }), f2 = flux([[-0.1, 0.12, z0 + 0.07], [0, 0.12, z0 + 0.07], [0.3, 0.12, z0 + 0.07]], M.eau, { n: 20, r: 0.01, dispersion: 0.006 });
  P("Arrivée d'eau", bas, f1); P('Eau sous pression', haut, f2);
  // huile suivie : l'eau entre par le clapet du bas quand le plongeur recule, sort par celui du haut quand il avance
  const eau = huileSuivie() ? X.map((x) => [[-0.12, -0.06, 0], [0, 0.06, 0.12]].map((l) => flux(l.map((y) => [x + 0.016, y, z0 + 0.085]), M.eau, { n: 7, r: 0.0085, dispersion: 0.002 }))) : [], qe = X.map(() => [0, 0]); let pr = 0;
  if (eau.length) P('Eau qui traverse les clapets', ...eau.flat());
  let mt = null; if (moteur === 'orbital') { mt = moteurOrbital(0.2, { sortie: 0.07, e: 0.7 }); poserOrbital(P, mt, 'Moteur hydraulique'); }
  T((t) => { const a = t * 1.8; E.tourner(a); mt?.tourner(a); f1.avancer(t * 0.22); f2.avancer(t * 0.3); const dt = Math.min(0.1, Math.max(0, t - pr)); pr = t; H.forEach(([lig, b], i) => { const e = E.jeux[i], up = Math.sin(a + (i * TAU) / 3 - 90 * RAD) < 0; lig.scale.y = 0.13; lig.position.z = z0 + 0.07; const g = 1 - 0.0 * e.h; lig.scale.x = lig.scale.z = g; if (eau[i]) { const s = up ? 1 : 0; qe[i][s] += dt * 0.8; eau[i][s].avancer(qe[i][s]); } b[0].position.y = -0.055 + (up ? 0 : 0.014); b[1].position.y = 0.055 + (up ? 0.014 : 0); }); });
}
radial.vue = [1, 0.25, 0.55]; visCouronne.vue = [1, 0.35, 0.6]; orbital.vue = [0.85, 0.35, 0.8]; triplex.vue = [-0.8, 0.55, 0.75]; reducteur.vue = (o) => (o.sortie === 'roue' ? [-0.9, 0.35, 0.8] : null); groupeDiesel.vue = [0.3, 0.3, 1]; surcompresseur.vue = [0.5, 0.3, 1];
groupeElectrique.hors = /^(Boîte à bornes|Pattes de)/; // le vrai moteur a les siennes, à leur place
hydrostatique.hors = /^Conduite/; // les vrais boyaux de la boucle
export { poserOrbital, planetaire, chaine, engrene, ressort, couronne, phase, part, poserPompe };
