// Bancs de commande : distributeurs à plusieurs tranches serrées par des tirants.
// Repère d'un banc : les tranches se suivent sur X, chaque tiroir est couché sur Z (levier vers +Z, capuchon vers -Z), les orifices A et B sont dessous.
// La première tranche (x le plus petit) est sciée dans l'axe de son tiroir ; le bas reste en place, comme une marche : on y voit sortir le passage central et les retours.
import * as THREE from 'three';
import { M, arrondir, bague, barre, boite, borne, cercle, courbe, doux, en, estFerme, exemplaires, groupe, horsTaille, maille, ouvert, plaque, revol, souder, teinter } from './outils.js';
import { filetage, plaquette, ressortVif } from './quincaillerie.js';
import { bloc, cuire, foret, pave, soustraire, unir } from './solide.js';

const surZ = (...o) => { const g = groupe(...o); g.rotation.y = -Math.PI / 2; return g; }; // l'axe X des outils devient Z
const surY = (...o) => { const g = groupe(...o); g.rotation.z = Math.PI / 2; return g; }; // l'axe X des outils devient Y
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; }; // pièce qui reste pleine en vue translucide
const dense = (o) => { o.traverse((q) => { q.userData.dense = true; }); return o; }; // l'huile des passages est le sujet : elle reste bien visible
const MI = ouvert(0, 180); // moitié enlevée du côté -X pour une pièce couchée sur Z
const DEMI = { a0: Math.PI / 2, da: Math.PI }; // la même moitié enlevée, pour une pièce debout (surY)

/* ---------- Filets d'huile ---------- */
const PASF = 0.1, AXE = new THREE.Vector3(1, 0, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _d = new THREE.Vector3();
let gelule = null;
/** Tronçons d'huile, tous au même écart : suivre(k) choisit le trajet, avancer(n) donne le nombre d'écarts parcourus. Deux filets bout à bout se suivent sans couture. */
export function filet(trajets, m, r = 0.02) {
  gelule ||= new THREE.CapsuleGeometry(1, 1, 2, 8).rotateZ(Math.PI / 2);
  const L = Object.fromEntries(Object.entries(trajets).map(([nom, pts]) => {
    const c = courbe(pts), l = c.getLength(), S = Math.ceil(l / 0.012), Q = Array.from({ length: S + 1 }, (_, i) => c.getPointAt(i / S));
    return [nom, { l, nb: Math.max(2, Math.round(l / PASF)), S, Q, D: Q.map((p, i) => Q[Math.min(S, i + 2)].clone().sub(Q[Math.max(0, i - 2)]).normalize()) }];
  }));
  const o = exemplaires(gelule, m, Math.max(...Object.values(L).map((q) => q.nb))), ech = new THREE.Vector3((PASF * 0.56 + r * 0.9) / 3, r, r); let c = Object.values(L)[0];
  o.castShadow = false; o.userData.flux = true; o.suivre = (k) => { c = L[k]; o.count = c.nb; };
  o.avancer = (n) => {
    const f = n - Math.floor(n), { nb, S, Q, D } = c;
    for (let i = 0; i < nb; i++) { const u = ((i + f) / nb) * S, a = Math.min(S - 1, Math.floor(u)); _v.lerpVectors(Q[a], Q[a + 1], u - a); _d.lerpVectors(D[a], D[a + 1], u - a).normalize(); o.setMatrixAt(i, _m.compose(_v, _q.setFromUnitVectors(AXE, _d), ech)); }
    o.instanceMatrix.needsUpdate = true;
  };
  o.suivre(Object.keys(L)[0]); o.avancer(0); return o;
}
/** Valeur qui passe en douceur d'une clé à l'autre : [[instant, valeur], ...]. */
const cles = (p, K) => { let i = 1; while (i < K.length - 1 && p > K[i][0]) i++; const [a, u] = K[i - 1], [b, v] = K[i]; return u + (v - u) * doux((p - a) / (b - a)); };

/* ---------- Banc à passage central (ouvert ou fermé) ---------- */
const PAS = 0.34, RT = 0.0685, RC = 0.104, YH = 0.36, YB = -0.38, YC = -0.19, ZB = 0.6, X0 = -PAS, CX = 0.045; // pas des tranches, rayons du tiroir et des chambres, dessus, dessous, marche de la coupe, demi-profondeur, axe de la tranche sciée, course
/** Chambres creusées autour du tiroir, d'arrière en avant : [début, fin] sur Z. U et D : passage central avant et après le tiroir. */
const CH = { T2: [-0.49, -0.41], B: [-0.35, -0.28], P2: [-0.225, -0.14], U: [-0.09, -0.02], D: [0.02, 0.09], P1: [0.14, 0.225], A: [0.28, 0.35], T1: [0.41, 0.49] };
const mi = (c) => (CH[c][0] + CH[c][1]) / 2;
/** Gorges du tiroir au neutre, encoches comprises. Type 1 : A et B fermés au neutre ; type 2 : A et B ouverts au réservoir au neutre. */
const gorges = (type) => { const d = type === 2 ? 0.342 : 0.36; return { bt: [-0.5, -d], pb: [-0.27, -0.147], c: [-0.05, 0.05], pa: [0.147, 0.27], at: [d, 0.5] }; };
/** Bords de gorge qui dosent l'huile : chacun porte quatre encoches rondes, longues de DOSE, qui s'ouvrent avant le bord lui-même. */
const DOSE = 0.012, BORDS = { bt: [0, 1], pb: [1, 0], c: [1, 1], pa: [0, 1], at: [1, 0] };
const taillee = (G, j) => [G[j][0] + BORDS[j][0] * DOSE, G[j][1] - BORDS[j][1] * DOSE]; // la gorge tournée, sans ses encoches
/** Ouverture entre deux chambres voisines (a en arrière de b) quand le tiroir est déplacé de s. */
const ouverture = (G, a, b, s) => Math.max(0, ...Object.values(G).map(([g0, g1]) => Math.min(CH[a][1] - g0 - s, g1 + s - CH[b][0])));

const profil = (av) => [...av, ...av.map(([y, z]) => [y, -z]).reverse()];
const CARRE = (b, h, z) => profil([[h, z - 0.012], [h - 0.012, z], [b + 0.012, z], [b, z - 0.012]]);
const PROFIL = profil([[YH, 0.4], [0.2, ZB], [-0.2, ZB], [-0.27, 0.54], [YB, 0.54]]);
const lots = (...o) => souder(groupe(...o));
/** Tranche de fonte : contour extrudé, arêtes cassées aux deux bouts. Entre deux tranches serrées, les chanfreins dessinent le joint. */
function tranche(contour, x0, x1, m = M.gris, c = 0.007) {
  const q = new THREE.ExtrudeGeometry(new THREE.Shape(contour.map(([y, z]) => new THREE.Vector2(-z, y))), { depth: x1 - x0 - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: 1 });
  q.rotateY(Math.PI / 2); q.translate(x0 + c, 0, 0); return maille(q, m);
}
const six = (x0, x1, r, m, r0 = 0) => { const q = revol([[x0, r0], [x0, r * 0.95], [x0 + (x1 - x0) * 0.1, r], [x1 - (x1 - x0) * 0.1, r], [x1, r * 0.95], [x1, r0]], m, { n: 6 }).geometry.toNonIndexed(); q.computeVertexNormals(); return maille(q, m); }; // six pans
/** Perçage de rayon r et de longueur l, dirigé vers l'axe d'un tiroir couché sur Z, à l'endroit z et à l'angle a ; son milieu est à la distance d de l'axe. */
function rayon(z, a, r, l, k, m = M.noir, d = 0.075) {
  const o = maille(new THREE.CylinderGeometry(r, r, l, k), m); o.rotation.x = a; o.position.set(0, Math.cos(a) * d, Math.sin(a) * d);
  const g = groupe(o); g.rotation.y = -Math.PI / 2; const q = groupe(g); q.position.z = z; return q;
}
/** Rejoue d'avance un cycle de D secondes : pas(p, d) rend les valeurs à l'instant p ; celles dont le rang est dans somme sont des vitesses, qui s'additionnent. Rend lire(t) : rien ne dépend de l'image d'avant. */
function rejouer(D, pas, somme, dt = 1 / 60) {
  const N = Math.round(D / dt), d = D / N, n = pas(0, 0).length, C = Array.from({ length: N + 1 }, () => new Float64Array(n)), out = new Float64Array(n);
  for (let i = 0; i <= N; i++) { const v = pas(Math.min(i, N) * d, d); for (let k = 0; k < n; k++) C[i][k] = somme.includes(k) ? (i ? C[i - 1][k] + v[k] * d : 0) : v[k]; }
  return (t) => { const tour = Math.floor(t / D), x = (t - tour * D) / d, i = Math.min(N - 1, Math.floor(x)); for (let k = 0; k < n; k++) out[k] = C[i][k] + (C[i + 1][k] - C[i][k]) * (x - i) + (somme.includes(k) ? tour * C[N][k] : 0); return out; };
}
/** Pression qui équilibre les débits : total(p) croît avec p. */
const equilibre = (total, q, p1 = 1.4) => { let a = 0, b = p1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (total(m) < q) a = m; else b = m; } return (a + b) / 2; };

/* ---------- Ce que tous les bancs portent ---------- */
/** Manche et son pivot, debout : le centre de la rotule est l'origine. genre : 'joystick' (poignée à gâchette), 'droit', 'moignon' ; plat : soufflet large et bas. Le bras descend jusqu'au tiroir. */
function manche(genre, h, bras, coupe, plat) {
  const o = coupe ? DEMI : {}, tige = genre === 'moignon' ? 0.3 : genre === 'joystick' ? h * 0.5 : h * 0.78; // la moitié enlevée regarde vers -X
  const g = groupe(surY(barre(0.02, tige, 0.032, M.zingue)), surY(revol(plat ? [[0.005, 0.1], [0.025, 0.124], [0.055, 0.124], [0.062, 0.108], [0.07, 0.12], [0.098, 0.108], [0.115, 0.06], [0.135, 0.046], [0.21, 0.042], [0.21, 0.031], [0.11, 0.04], [0.09, 0.09], [0.005, 0.09]] : [[0.005, 0.082], [0.04, 0.094], [0.058, 0.074], [0.075, 0.086], [0.095, 0.06], [0.11, 0.07], [0.135, 0.045], [0.2, 0.04], [0.2, 0.031], [0.11, 0.034], [0.06, 0.06], [0.005, 0.072]], M.noir, { n: 24, coupe: M.noir, ...o })));
  if (coupe) g.add(maille(new THREE.SphereGeometry(0.045, 18, 12), M.zingue), surY(barre(-bras, 0, 0.017, M.zingue)), en(maille(new THREE.SphereGeometry(0.021, 12, 8), M.zingue), 0, -bras, 0));
  if (genre === 'joystick') g.add(surY(revol(arrondir([[h * 0.42, 0], [h * 0.42, 0.13, 0.01], [h * 0.45, 0.13, 0.02], [h * 0.5, 0.062, 0.03], [h * 0.7, 0.078], ...[0, 1, 2, 3, 4, 5].flatMap((i) => [[h * (0.71 + i * 0.03), 0.088], [h * (0.73 + i * 0.03), 0.088], [h * (0.735 + i * 0.03), 0.08]]), [h * 0.95, 0.088, 0.01], [h, 0.07, 0.02], [h, 0]], 0, 2), M.noir, { n: 22 })), en(boite(0.04, 0.11, 0.05, M.noir), 0, h * 0.62, 0.075));
  if (genre === 'droit') g.add(surY(revol(arrondir([[h * 0.72, 0], [h * 0.72, 0.045], [h * 0.84, 0.064, 0.01], [h, 0.064, 0.012], [h, 0]], 0, 2), M.noir, { n: 22 })));
  if (genre === 'moignon') g.add(surY(revol([[0.2, 0], [0.2, 0.042], [0.33, 0.042], [0.33, 0]], M.noir, { n: 18 })));
  return souder(g);
}
/** Bout serti d'un boyau de démonstration, au point A et tourné vers B : écrou à six pans et douille à gorges. */
function embout(A, B, r) {
  const g = souder(groupe(six(-r * 0.95, r * 0.67, r * 1.72, M.zingue, r * 0.98), revol([[-r * 2.9, r * 0.98], [-r * 2.9, r * 1.4], [-r * 2.2, r * 1.4], [-r * 2.1, r * 1.26], [-r * 1.95, r * 1.4], [-r * 1.3, r * 1.4], [-r * 1.2, r * 1.26], [-r * 0.95, r * 1.26], [-r * 0.95, r * 0.98]], M.zingue, { n: 14 })));
  g.quaternion.setFromUnitVectors(AXE, new THREE.Vector3(...B).sub(new THREE.Vector3(...A)).normalize()); return en(net(g), ...A);
}
/** Boyau de démonstration et ses deux embouts. */
const durite = (pts, r, m) => groupe(maille(new THREE.TubeGeometry(courbe(pts), pts.length * 7, r, 10), m), embout(pts[0], pts[1], r), embout(pts.at(-1), pts.at(-2), r));
/** Manomètre léger, cadran vers +Z, queue au point d'origine : regler(0 à 1). rouge : réglage de la soupape marqué sur le cadran ; deux : une aiguille rouge (pompe) et une verte (ligne LS). */
export function cadran(r, rouge, deux) {
  const y = r * 2, A = (k) => ((225 - 270 * k) * Math.PI) / 180, trait = (k, a, b, l, m) => { const q = maille(new THREE.PlaneGeometry(l, (b - a) * r).translate(0, ((a + b) / 2) * r, r * 0.13), m); q.rotation.z = A(k) - Math.PI / 2; return q; };
  const fixe = souder(en(surZ(revol(arrondir([[-r * 0.3, 0], [-r * 0.3, r * 0.9, r * 0.1], [r * 0.1, r], [r * 0.1, r * 1.1], [r * 0.22, r * 1.1, r * 0.04], [r * 0.22, r * 0.94], [r * 0.12, r * 0.94], [r * 0.12, 0]], 0, 2), M.chrome, { n: 32 })), 0, y), surY(barre(0, r * 1.2, r * 0.2, M.chrome), six(r * 0.25, r * 0.6, r * 0.34, M.chrome)), en(maille(new THREE.CircleGeometry(r * 0.94, 32).translate(0, 0, r * 0.125), M.teflon), 0, y), ...Array.from({ length: 11 }, (_, i) => en(trait(i / 10, 0.66, 0.86, r * 0.035, M.noir), 0, y)), ...(rouge ? [en(trait(rouge, 0.56, 0.92, r * 0.07, M.rouge), 0, y)] : []));
  const aiguille = (m, l, z) => en(maille(new THREE.ShapeGeometry(new THREE.Shape([[-0.045, -0.2], [0.045, -0.2], [0.014, l], [-0.014, l]].map(([a, b]) => new THREE.Vector2(a * r, b * r)))).translate(0, 0, r * z), m), 0, y), A1 = aiguille(deux ? M.rouge : M.noir, 0.74, 0.16), A2 = deux ? aiguille(M.ressort, 0.62, 0.145) : null, g = groupe(fixe, A1, ...(deux ? [A2] : []));
  g.regler = (k, l) => { A1.rotation.z = A(borne(k, 0, 1.03)) - Math.PI / 2; if (deux) A2.rotation.z = A(borne(l, 0, 1.03)) - Math.PI / 2; }; return net(g);
}
/** Petit vérin de démonstration, couché sur X, scié dans son axe (la moitié +Y enlevée), un œil à chaque bout, orifices percés du côté +Z : regler(course de 0 à 1, huile du fond, huile côté tige). */
function verinSimple(L, re, rt, scie) {
  const ri = re * 0.8, e = re * 0.5, course = L - 3 * e - re * 0.5, xP = [e + re * 0.22, L - e - re * 0.22], g = groupe(), chambre = (r0) => dense(bague(0, 1, r0, ri * 0.985, M.huile, { a0: Math.PI / 2, da: Math.PI, n: 32, coupe: M.huile })), oeil = (x, m) => { const q = plaque(cercle(re * 0.5, 24), -re * 0.28, re * 0.28, m, [cercle(re * 0.26, 18)]); q.rotation.y = Math.PI / 2; return en(groupe(q), x); };
  const corps = lots(cuire(`vérin simple ${L} ${re} ${rt} ${scie}`, () => {
    const c = unir(foret('x', 0, L, re, 0, 0, M.gris, 36), ...xP.map((x) => pave(x - re * 0.34, x + re * 0.34, -re * 0.34, re * 0.34, re * 0.5, re * 1.3)));
    return scie ? soustraire(c, foret('x', e, L - e, ri, 0, 0, M.gris, 36), foret('x', L - 2 * e, L + 1, rt * 1.04, 0, 0, M.gris, 28), ...xP.map((x) => foret('z', 0, 5, re * 0.17, x, 0, M.gris, 16)), pave(-5, 5, 0, 5, -5, 5, M.coupe)) : c;
  }), oeil(-re * 0.42, M.gris));
  const mob = lots(revol(arrondir([[0, 0], [0, ri * 0.985, re * 0.05], [re * 0.17, ri * 0.985], [re * 0.17, ri * 0.9], [re * 0.33, ri * 0.9], [re * 0.33, ri * 0.985], [re * 0.5, ri * 0.985, re * 0.05], [re * 0.5, rt], [L + re * 0.4, rt], [L + re * 0.4, 0]], 0, 2), M.chrome, { n: 32 }), oeil(L + re * 0.75, M.chrome)), fond = chambre(0), tige = chambre(rt * 1.02);
  const taille = (v, a, b, m) => { v.visible = b - a > 1e-3; v.position.x = a; v.scale.x = Math.max(1e-3, b - a); teinter(v, m); };
  g.add(corps, mob, fond, tige); return Object.assign(g, { orifices: xP, regler(k, m0, m1) { const x = e * 1.15 + course * k; mob.position.x = x; taille(fond, e, x, m0); taille(tige, x + re * 0.5, L - e, m1); } });
}

/* ---------- Banc à passage central, ouvert ou fermé ---------- */
function bancCentral({ P, T }, { dehors, place, sorte, tranches }) {
  const ferme = dehors || estFerme(), clos = sorte === 'ferme', cle = `banc ${sorte}${ferme ? ' clos' : ''}`, type = tranches[0].libre ? 2 : 1, G = gorges(type), vu = !ferme, moteur = tranches[0].quoi === 'moteur';
  const xs1 = X0 - PAS / 2, xs0 = xs1 - 0.42, xe0 = X0 + 2.5 * PAS, xe1 = xe0 + 0.52, xe = (xe0 + xe1) / 2, xc = xs1 - 0.2, X = [0, 1, 2].map((i) => X0 + i * PAS); // bloc de sortie, bloc d'entrée, cavité de retour
  const E = 0.0025, J = 0.002, yS = -0.02, yG = 0.268, H = M.huile, F = M.fonte, U_ = M.usine, zA = mi('A'), zT = mi('T1'), zU = mi('U'), zD = mi('D'), zP = mi('P1'); // retrait de l'huile, jeu aux joints, hauteur de la soupape, galerie P
  // ---- passages : les mêmes outils creusent la fonte (e = 0) et moulent l'huile (e > 0)
  const montees = (e, m) => ({ A: foret('y', -0.6, -0.05, 0.035 - e, X0, zA, m, 24), B: foret('y', -0.6, -0.05, 0.035 - e, X0, -zA, m, 24), T1: foret('y', YC, -0.05, 0.04 - e, X0, zT, m, 24), T2: foret('y', YC, -0.05, 0.04 - e, X0, -zT, m, 24), U: foret('y', YC, -0.05, 0.034 - e, X0, zU, m, 24), D: foret('y', YC, -0.05, 0.034 - e, X0, zD, m, 24) });
  const pont = (e, m) => { const c = arrondir([[-0.218 + e, 0.06], [-0.147 - e, 0.06], [-0.147 - e, 0.128 + e], [0.147 + e, 0.128 + e], [0.147 + e, 0.06], [0.218 - e, 0.06], [0.218 - e, 0.205 - e, 0.04], [-0.218 + e, 0.205 - e, 0.04]], 0.008, 4); return plaque(c.map(([z, y]) => [y, z]), X0 - 0.055 + e, X0 + 0.055 - e, m); };
  const galP = (e, m, a = xs1 + 0.02, b = 5) => foret('x', a, b, 0.046 - e, yG, 0, m), siege = (e, m) => foret('y', 0.19, 0.25, 0.026 - e, X0, 0, m, 24), galT = (s, e, m, b = 5) => foret('x', xc, b, 0.04 - e, YC, s * zT, m, 24);
  const arriveeU = (e, m, b = 5) => foret('x', X0, b, 0.034 - e, YC, zU, m, 24), departD = (e, m) => foret('x', clos ? xs1 - 0.04 : xc, X0, 0.034 - e, YC, zD, m, 24), cavite = (e, m) => foret('z', -zT - 0.04 + e, zT + 0.04 - e, 0.062 - e, xc, YC, m);
  const puitsP = (e, m) => foret('y', -5, 0.03 - e, 0.05 - e, xe, 0.14, m, 24), trouS = (e, m) => foret('z', 0.14, 0.27, 0.033 - e, xe, yS, m, 24), chambreS = (e, m, b = 5) => foret('z', 0.265 + e, b, 0.062 - e, xe, yS, m), descenteS = (e, m) => foret('y', YC, yS, 0.04 - e, xe, zT, m, 24);
  // ---- fonte
  P('Bloc : tranche sciée', cuire(`${cle} tranche`, () => {
    const c = tranche(PROFIL, xs1 + J, xs1 + PAS - J);
    return ferme ? c : soustraire(c, foret('z', -5, 5, RT + 0.0008, X0, 0, U_, 32), lots(...Object.values(CH).map(([a, b]) => foret('z', a, b, RC, X0, 0, F, 32))), lots(...Object.values(montees(0, F))), pont(0, F), siege(0, U_), galP(0, U_), lots(arriveeU(0, F), departD(0, F)), lots(galT(1, 0, F), galT(-1, 0, F)), pave(-5, X0, YC, 5, -5, 5, M.coupe));
  }));
  P('Bloc de sortie', cuire(`${cle} sortie`, () => {
    const c = tranche(PROFIL, xs0, xs1 - J);
    return ferme ? unir(c, ...[1, -1].map((s) => pave(xs0 - 0.001, xs1 - 0.1, 0.2, YH + 0.03, s > 0 ? 0.3 : -0.52, s > 0 ? 0.52 : -0.3))) : soustraire(c, lots(foret('x', xc, X0, 0.034, YC, zD, F, 24), galT(1, 0, F), galT(-1, 0, F)), cavite(0, F), foret('x', xc, xs1 - 0.04, 0.058, YC, zD, F), foret('x', -5, xc, 0.05, YC, zD, F), foret('y', -5, YC, 0.065, xc, -0.2, F), pave(-5, 5, YC, 5, -5, 5, M.coupe));
  }));
  P('Bloc : autres tranches', lots(...[1, 2].map((i) => tranche(PROFIL, xs1 + i * PAS + J, xs1 + (i + 1) * PAS - J))));
  P("Bloc d'entrée", cuire(`${cle} entrée`, () => {
    const c = unir(tranche(PROFIL, xe0 + J, xe1), ...[1, -1].map((s) => pave(xe0 + 0.1, xe1 + 0.001, 0.2, YH + 0.03, s > 0 ? 0.3 : -0.52, s > 0 ? 0.52 : -0.3)), foret('x', xe1 - 0.01, xe1 + 0.05, 0.14, 0.08, 0, M.gris, 36));
    return ferme ? c : soustraire(c, puitsP(0, F), trouS(0, F), chambreS(0, F), descenteS(0, F), foret('x', -5, xe, 0.04, YC, zT, F, 24), pave(xe0 + 0.05, 5, yS, 5, 0.06, 5, M.coupe));
  }));
  // ---- tiroir, ses gorges, sa queue à crans et ses deux collets
  const c0 = [[-0.872, 0], [-0.872, 0.03], ...[-1, 0, 1].flatMap((k) => { const z = -0.7 + k * CX; return [[z - 0.016, 0.034], [z - 0.003, 0.022], [z + 0.003, 0.022], [z + 0.016, 0.034]]; }), [-0.63, 0.034], [-0.63, RT, 0.006]];
  for (const j of Object.keys(G)) { const [a, b] = taillee(G, j); c0.push([a, RT], [a, 0.042], [b, 0.042], [b, RT]); } c0.push([0.63, RT, 0.006], [0.63, 0.024], [0.765, 0.024], [0.765, 0.05], [0.785, 0.05], [0.785, 0.02], [0.815, 0.02], [0.815, 0.05], [0.835, 0.05], [0.835, 0]);
  const formeT = () => cuire(`banc tiroir ${type}`, () => soustraire(surZ(revol(arrondir(c0, 0, 2), M.usine, { n: 32 })), lots(...Object.keys(G).flatMap((j) => taillee(G, j).flatMap((z, i) => (BORDS[j][i] ? [0.35, 1.57, 2.8, 4.7].map((a) => rayon(z, a, DOSE, 0.03, 12, M.noir, 0.0725)) : []))))));
  const tiroir = en(groupe(net(vu ? formeT() : surZ(revol(c0, M.usine, { n: 20 })))), X0), dans = {};
  if (vu) { const q = (nom, ...k) => { const o = surZ(...k.map((j) => taillee(G, j)).map(([a, b]) => bague(a + 0.002, b - 0.002, 0.0435, RT - 0.002, H, { ...MI, coupe: H, n: 32 }))); dans[nom] = dense(souder(o)); tiroir.add(dans[nom]); }; q('c', 'c'); q('p', 'pa', 'pb'); q('t', 'at', 'bt'); }
  P('Tiroir', tiroir); if (vu) P('Autres tiroirs', lots(...[1, 2].map((i) => en(surZ(revol(c0, M.usine, { n: 14 })), X[i]))));
  // ---- huile des passages : le même moule que la fonte, coupé dans l'axe du tiroir, à la marche, et à la hauteur de la soupape dans le bloc d'entrée
  const Z = {};
  if (vu) {
    const arbre = foret('z', -5, 5, RT + 0.002, X0, 0, H, 32), coupeH = pave(-5, X0 + 0.0015, YC - 0.0015, 5, -5, 5, H), coupeE = pave(-5, 5, yS - 0.0015, 5, -5, 5, H), m = montees(E, H), ann = (c) => foret('z', CH[c][0] + E, CH[c][1] - E, RC - E, X0, 0, H, 32), bout = xs1 + PAS;
    const mouler = (k, ...q) => cuire(`${cle} huile ${k}`, () => soustraire(q.length > 1 ? unir(...q) : q[0], arbre, coupeH)), entree = (k, ...q) => cuire(`${cle} huile ${k}`, () => soustraire(unir(...q), coupeE, ...(k === 'S' ? [foret('z', 0.2, 0.6, clos ? 0.031 : 0.037, xe, yS, H, 24)] : []))), zone = (k, nom, ...o) => P(nom, Z[k] = dense(o.length > 1 ? lots(...o) : o[0]));
    const dansS = (l) => (clos ? [] : l.map(([a, b, r, x = 0, r0 = 0]) => en(surZ(bague(a, b, r0, r, H, { n: 24, ...ouvert(-90, 90), coupe: H })), xe + x, yS + (x ? 0.001 : -0.001)))); // demi-volumes d'huile dans la cartouche, juste sous les faces sciées
    zone('U', 'Passage central, avant le tiroir', mouler('U', ann('U'), m.U, arriveeU(E, H, bout))); zone('D', 'Passage central, après le tiroir', mouler('D', ann('D'), m.D, departD(E, H)));
    zone('P', 'Galerie de pression P', mouler('P', galP(E, H, xs1 + 0.03, bout), siege(E, H)), entree('E', foret('y', YB, 0.03 - E, 0.05 - E, xe, 0.14, H, 24), trouS(E, H)), ...dansS([[0.25, 0.36, 0.0055], [0.333, 0.562, 0.0255], [0.55, 0.5995, 0.0455], [0.599, 0.628, 0.0105]]));
    zone('pont', 'Pont vers le tiroir', mouler('pont', ann('P1'), ann('P2'), pont(E, H))); zone('A', 'Passage A', mouler('A', ann('A'), m.A)); zone('B', 'Passage B', mouler('B', ann('B'), m.B));
    zone('T', 'Galeries de retour T', mouler('T', ann('T1'), ann('T2'), m.T1, m.T2, galT(1, E, H, bout), galT(-1, E, H, bout), cavite(E, H)), entree('S', chambreS(E, H, 0.468), descenteS(E, H)), ...dansS([[0.6405, 0.764, 0.0455], [0.6275, 0.642, 0.02], [0.466, 0.507, 0.0455, 0, 0.037], [0.469, 0.655, 0.0042, 0.0515]]));
  }
  // ---- clapet antiretour de la tranche sciée
  const clapet = groupe(), resC = ressortVif(0.019, 0.0034, 4);
  if (vu) { clapet.add(surY(revol([[-0.035, 0.024], [-0.035, 0.036], [-0.012, 0.036], [0.012, 0.016], [0.012, 0], [-0.019, 0], [-0.019, 0.024]], M.laiton, { n: 24 }))); clapet.position.set(X0, 0.205, 0); P('Clapet antiretour', clapet, en(surY(resC), X0)); }
  // ---- boîtiers et leviers
  const yP = 0.15, zL = 0.8, bras = yP - 0.036, mB = clos ? M.gris : M.alu;
  const facettes = (a, b, r0, r1, m) => maille(new THREE.CylinderGeometry(r1, r0, b - a, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2).translate(0, 0, (a + b) / 2), m); // boîtier à huit pans du SDS150
  const boitier = (x, scie) => en(cuire(`${cle} boîtier ${scie ? 'scié' : 'entier'}`, () => { const c = unir(...(clos ? [facettes(0.62, 0.9, 0.165, 0.165, mB), facettes(0.895, 0.985, 0.165, 0.115, mB)] : [bloc(-0.13, 0.13, -0.14, 0.15, 0.62, 0.985, 0.035, mB, 0.018), foret('z', 0.9, 1.005, 0.07, 0, -0.01, mB)]), pave(-0.15, 0.15, -0.16, 0.17, 0.6, 0.63, mB), foret('y', 0.1, 0.172, 0.1, 0, zL, mB)); return scie ? soustraire(c, pave(-0.09, 0.09, -0.09, 0.1, 0.5, 0.94, M.coupe), foret('y', 0.05, 0.3, 0.05, 0, zL, M.coupe), pave(-5, 0, -5, 5, -5, 5, M.coupe)) : c; }), x);
  P('Boîtiers des leviers', lots(boitier(X[0], vu), boitier(X[1], false), boitier(X[2], false)));
  const genres = clos ? ['droit', 'droit', 'droit'] : ['joystick', 'moignon', 'droit'], leviers = X.map((x, i) => en(groupe(manche(genres[i], clos || i ? 1.2 : 1.35, bras, vu && !i, clos)), x, yP, zL));
  P('Levier', leviers[0]); P('Autres leviers', lots(leviers[1], leviers[2]));
  // ---- capuchons ; cran à billes dans la tranche sciée
  const mC = clos ? M.teflon : M.alu, capuchon = (x, o) => en(surZ(revol(arrondir([[-0.935, 0], [-0.935, 0.1, 0.02], [-0.635, 0.1], [-0.635, 0.13, 0.006], [-0.602, 0.13], [-0.602, 0.08], [-0.918, 0.08], [-0.918, 0]], 0, 2), mC, { n: 32, ...o })), x);
  P('Capuchons du cran et des ressorts', lots(capuchon(X[0], vu ? MI : {}), capuchon(X[1], {}), capuchon(X[2], {}), ...(vu ? [en(surZ(revol([[-0.6, 0.036], [-0.6, 0.079], [-0.625, 0.079], [-0.625, 0.062], [-0.745, 0.062], [-0.745, 0.036]], M.coupe, { ...MI, n: 32 })), X0)] : [])));
  const rb = 0.022, zb = -0.7, billes = exemplaires(new THREE.SphereGeometry(rb, 16, 10), M.chrome, 2), cone = revol([[-0.03, 0.045], [-0.03, 0.078], [0.03, 0.078], [0.03, 0.0705], [-0.005, 0.045]], M.laiton, { ...MI, n: 32, coupe: M.laiton }), resB = ressortVif(0.06, 0.0075, 4);
  if (vu) P('Cran : billes et ressort', en(surZ(billes, cone, resB), X0));
  // ---- joints, tirants, bouchons, raccords
  const haut = [[0.205, 0.47], [0.205, -0.47]], bas = [[-0.31, 0.46], [-0.31, -0.46]], vise = (x, s, [y, z]) => { const g = groupe(bague(0, 0.008, 0.03, 0.062, M.zingue, { n: 20 }), six(0.008, 0.05, 0.058, M.zingue), barre(0.04, 0.085, 0.032, M.zingue)); if (s < 0) g.rotation.y = Math.PI; return en(g, x, y, z); };
  if (vu) P("Joints d'étanchéité", lots(en(surZ(bague(0.586, 0.5995, 0.0575, 0.0665, M.joint, { ...ouvert(-90, 90), coupe: M.joint, n: 28 })), xe, yS + 0.001), en(surZ(...[1, -1].map((s) => bague(s > 0 ? 0.545 : -0.578, s > 0 ? 0.578 : -0.545, RT, 0.09, M.joint, { ...MI, coupe: M.joint, n: 32 }))), X0 - 0.0012), ...[[zT, 0.04], [-zT, 0.04], [zD, 0.034]].flatMap(([z, r]) => [1, -1].map((s) => en(boite(0.018, 0.012, 0.016, M.joint), xs1, YC - 0.0045, z + s * (r + 0.02)))), ...haut.map(([y, z]) => en(bague(X0 - 0.0012, X0 + 0.01, 0.032, 0.037, M.joint), 0, y, z))));
  P('Tirants', lots(...(vu ? [haut[1], ...bas] : [...haut, ...bas]).map((p) => vise(xe1, 1, p)), ...(vu ? [en(bague(xe0 + 0.04, xe0 + 0.0516, 0, 0.032, M.zingue), 0, ...haut[0])] : []), ...(vu ? bas : [...haut, ...bas]).map((p) => vise(xs0, -1, p)), ...(vu ? haut.map(([y, z]) => en(bague(X0 - 0.0016, X0 + 0.01, 0, 0.032, M.zingue), 0, y, z)) : []), ...X.flatMap((x, i) => [0.09, -0.09].flatMap((y) => (vu && !i ? [0.085] : [0.085, -0.085]).map((u) => en(surZ(bague(-0.655, -0.635, 0, 0.022, M.zingue, { n: 12 })), x + u, y))))));
  const gros = (x, s, y, z, r) => { const g = groupe(bague(0, 0.012, r * 0.5, r * 1.12, M.laiton, { n: 28 }), six(0.012, 0.075, r, M.laiton), bague(-0.1, 0, 0, r * 0.52, M.laiton, { n: 20 })); if (s < 0) g.rotation.y = Math.PI; return en(g, x, y, z); }, raccordB = (x, z, r) => en(surY(bague(-0.03, 0, r * 0.6, r * 1.02, M.laiton, { n: 20 }), six(-0.1, -0.03, r, M.laiton, r * 0.6), bague(-0.19, -0.1, r * 0.6, r * 0.82, M.laiton, { n: 20 })), x, YB, z);
  P('Bouchons des blocs et raccords', lots(...(clos ? [] : [gros(xe1 + 0.05, 1, 0.08, 0, 0.105)]), vu ? en(lots(plaque([[0, 0.09], [0, -0.09], [-0.078, -0.045], [-0.078, 0.045]], xs0 - 0.075, xs0 - 0.012, M.laiton), bague(xs0 - 0.012, xs0 + 0.1, 0, 0.047, M.laiton, { ...ouvert(-90, 90), coupe: M.laiton, n: 20 })), 0, YC - 0.001, zD) : gros(xs0, -1, YC, zD, 0.09), ...X.flatMap((x) => [raccordB(x, zA, 0.085), raccordB(x, -zA, 0.085)]), raccordB(xe, 0.14, 0.1), raccordB(xc, -0.2, 0.1)));
  if (clos) P('Soupapes de port du câble', lots(...[1, -1].map((s) => en(surY(bague(-0.012, 0, 0, 0.066, M.zingue, { n: 20 }), six(-0.07, -0.012, 0.06, M.zingue), barre(-0.13, -0.07, 0.034, M.zingue)), X[2], YB, s * 0.13)))); // place supposée
  if (clos && vu) P('Bouchon du passage central', en(lots(filetage(xs1 - 0.15, xs1 - 0.055, 0.058, M.laiton, 28), revol([[xs1 - 0.055, 0], [xs1 - 0.055, 0.05], [xs1 - 0.041, 0.034], [xs1 - 0.041, 0]], M.laiton, { n: 28 }), plaque(cercle(0.05, 28), xs1 - 0.18, xs1 - 0.148, M.laiton, [cercle(0.028, 6)])), 0, YC, zD));
  if (ferme) P('Plaque signalétique', plaquette([xs0 - 0.002, 0.1, 0], [-1, 0, 0], 0.4, 0.19));
  // ---- soupape de décharge, vissée dans l'avant du bloc d'entrée, sa moitié du dessus enlevée : pilotée sur le banc ouvert (VMP25), directe sur le banc fermé (VMD10)
  const MS = vu ? ouvert(-90, 90) : {}, poussoir = groupe(), resS = ressortVif(0.04, 0.007, 7), pilote = groupe(), resL = ressortVif(0.019, 0.003, 9, { m: M.usine }), resR = ressortVif(0.03, 0.0065, 4);
  const filets = [0, 1, 2, 3].flatMap((i) => [[0.498 + i * 0.022, 0.0612], [0.509 + i * 0.022, 0.0535]]), ecrouS = cuire(`banc soupape${ferme ? ' close' : ''}`, () => { const c = six(0.6, 0.69, 0.1, M.noir); return ferme ? c : soustraire(c, foret('x', 0.5, 0.8, 0.046, 0, 0, M.noir, 28), pave(0.5, 0.8, 0, 1, -1, 1, M.coupe)); });
  P('Soupape de décharge', en(surZ(lots(ecrouS, revol([[0.47, 0.046], [0.47, 0.0585], [0.49, 0.0585], ...filets, [0.586, 0.0575], [0.6, 0.0575], [0.6, 0.046]], M.noir, { n: 28, ...MS }), revol(arrondir([[0.69, 0.046], [0.69, 0.072], [0.85, 0.072, 0.012], [0.85, 0.02], [0.81, 0.02], [0.81, 0.046]], 0, 2), M.noir, { n: 28, ...MS }), six(0.87, 0.905, 0.05, M.noir),
    ...(vu && !clos ? [revol([[0.6, 0.011], [0.6, 0.0462], [0.64, 0.0462], [0.64, 0.022], [0.627, 0.011]], M.noir, { n: 28, ...MS })] : []), revol([[0.765, 0], [0.765, 0.044], [0.785, 0.044], [0.785, 0.019], [0.98, 0.019], [0.98, 0]], M.noir, { n: 18 })), ...(!vu ? [] : clos ? [poussoir, resS] : [poussoir, resL, pilote, resR])), xe, yS));
  if (clos) poussoir.add(revol([[-0.015, 0], [-0.015, 0.02], [0.02, 0.05], [0.036, 0.05], [0.036, 0.03], [0.1, 0.03], [0.1, 0]], M.laiton, { n: 24 }));
  else {
    poussoir.add(revol([[-0.015, 0.006], [-0.015, 0.02], [0.02, 0.05], [0.036, 0.05], [0.036, 0.036], [0.212, 0.036], [0.212, 0.0448], [0.29, 0.0448], [0.29, 0.026], [0.066, 0.026], [0.066, 0.006]], M.acier, { n: 28, ...MS, coupe: M.acier }));
    net(poussoir); pilote.add(revol([[-0.014, 0], [-0.014, 0.005], [0.006, 0.022], [0.012, 0.035], [0.022, 0.035], [0.022, 0.02], [0.05, 0.02], [0.05, 0]], M.chrome, { n: 20 }));
  }
  const mano = cadran(0.15, 0.8); en(mano, xe, YH, -0.01); mano.rotation.y = -1.0; P("Manomètre d'essai", mano);
  // ---- récepteur de la tranche sciée et boyaux de démonstration
  const zR = -1.42, nomR = moteur ? 'Moteur commandé' : 'Vérin commandé', yV = -0.95, recu = moteur ? null : verinSimple(1.05, 0.16, 0.07, vu), axe = groupe();
  const bA = moteur ? [X0, -0.62, zR + 0.2] : [X0, yV + recu.orifices[0], zR + 0.21], bB = moteur ? [X0, -0.36, zR + 0.2] : [X0, yV + recu.orifices[1], zR + 0.21], boyau = { A: [[X0, YB - 0.19, zA], [X0, -0.78, zA - 0.07], [X0, -0.84, 0.05], [X0, -0.84, -0.85], [X0, bA[1] - 0.02, bA[2] + 0.16], bA], B: [[X0, YB - 0.19, -zA], [X0, -0.64, -zA - 0.05], [X0, -0.62, -0.75], [X0, bB[1] + 0.01, bB[2] + 0.14], bB], P: [[xe + 0.06, -0.86, 0.5], [xe, -0.78, 0.2], [xe, YB - 0.19, 0.14]], T: [[xc, YB - 0.19, -0.2], [xc - 0.02, -0.76, -0.2], [xc - 0.3, -0.84, -0.26]] };
  let pose = place;
  if (!place) {
    if (moteur) {
      axe.add(souder(groupe(barre(-0.42, -0.2, 0.05, M.usine), bague(-0.34, -0.3, 0, 0.2, M.usine), ...[0, 1, 2].map((i) => en(bague(-0.37, -0.34, 0, 0.035, M.usine, { n: 12 }), 0, 0.14 * Math.cos(i * 2.094), 0.14 * Math.sin(i * 2.094))), en(boite(0.006, 0.17, 0.035, M.rouge), -0.342, 0.1, 0))));
      P(nomR, en(groupe(axe, lots(revol(arrondir([[-0.2, 0], [-0.2, 0.17, 0.02], [-0.16, 0.17], [-0.16, 0.24], [-0.1, 0.24], [-0.1, 0.2, 0.02], [0.24, 0.2, 0.03], [0.24, 0]], 0, 2), M.gris, { n: 32 }), ...[-0.13, 0.13].map((y) => en(boite(0.13, 0.13, 0.1, M.gris), 0, y, 0.17)))), X0, -0.49, zR));
    } else { P(nomR, en(surY(recu), X0, yV, zR)); }
    pose = !P('Boyaux A et B, pompe et réservoir', horsTaille(lots(...Object.entries(boyau).map(([k, l]) => durite(l, k < 'C' ? 0.046 : 0.052, ferme ? M.caoutchouc : M.verre))))).parent; // sur la foreuse, la page écarte cette pièce : les filets s'arrêtent alors aux orifices
  }
  if (!vu) { leviers[0].rotation.x = 0; recu?.regler(0.15, H, H); mano.regler(0); T(() => {}); return; }
  // ---- filets d'huile : chaque trajet entier, dans les passages
  const dh = pose ? [] : null, hP = dh || boyau.P, hA = dh || boyau.A, hB = dh || boyau.B, hT = dh || boyau.T, rP = [[xe, YB, 0.14], [xe, YC, 0.14]], fond = (s) => [[X0, -0.056, s * (zA + 0.03)], [X0, -0.056, s * (zT - 0.02)], [X0, -0.095, s * zT], [X0, YC, s * zT], [xc, YC, s * zT], [xc, YC, -0.2], [xc, YB, -0.2], ...hT];
  const aller = (s, h) => [...hP, ...rP, [xe, -0.1, 0.07], [xe, 0.06, 0], [xe - 0.04, yG, 0], [X0 + 0.06, yG, 0], [X0, yG - 0.02, 0], [X0, 0.212, 0.008 * s], [X0 - 0.01, 0.176, 0.052 * s], [X0, 0.166, 0.11 * s], [X0, 0.158, 0.165 * s], [X0, 0.1, 0.19 * s], [X0, 0.056, 0.22 * s], [X0, 0.056, 0.268 * s], [X0 - 0.06, 0.06, 0.3 * s], [X0 - 0.086, 0, zA * s], [X0 - 0.06, -0.062, zA * s], [X0, -0.1, zA * s], [X0, YB, zA * s], ...h];
  const avant = (x) => [[x + 0.1, YC, zU], [x, YC, zU], [x, -0.09, zU], [x, -0.056, -0.03]], apres = (x) => [[x, -0.056, 0.005], [x, -0.056, 0.03], [x, -0.09, zD], [x, YC, zD]];
  const fA = filet({ A: aller(1, hA), B: aller(-1, hB), S: [...hP, ...rP, [xe, yS, 0.14], [xe, yS, 0.262]] }, M.pression), fR = filet({ N: [[xc, YC, zD], [xc, YC, -0.2], [xc, YB, -0.2], ...hT], B: [...[...hB].reverse(), [X0, YB, -zA], [X0, -0.1, -zA], ...fond(-1)], A: [...[...hA].reverse(), [X0, YB, zA], [X0, -0.1, zA], ...fond(1)], S: [[xe + 0.036, yS, 0.28], [xe + 0.05, yS, 0.31], [xe + 0.05, yS - 0.006, 0.37], [xe + 0.034, yS - 0.04, 0.42], [xe, yS - 0.07, zT], [xe, YC, zT], [xc, YC, zT], [xc, YC, -0.2], [xc, YB, -0.2], ...hT] }, M.retour);
  const fC = clos ? null : [filet({ C: [...hP, ...rP, ...avant(X[2]), ...apres(X[2]), ...avant(X[1]), ...apres(X[1]), ...avant(X0), apres(X0)[0]] }, H), filet({ C: [...apres(X0), [xc, YC, zD]] }, H)]; // avant et après la portée qui étrangle
  P("Huile qui va au récepteur", fA); P('Huile qui revient au réservoir', fR); if (fC) P('Huile du passage central', ...fC);
  // ---- mouvement : position du levier, puis débits et pression qui en découlent
  const D = 30, kc = 192, kw = 128, kr = 20, V0 = 5.2, po = 0.5;
  const LEV = clos ? [[0, 0], [5.4, 0], [6.6, 1], [11, 1], [12, 0], [13.4, 0], [14.6, -1], [19.4, -1], [20.4, 0], [24, 0], [D, 0]] : [[0, 0], [5.4, 0], [7.4, 1], [9.8, 1], [10.7, 0], [11.8, 0], [13.6, -1], [16, -1], [16.9, 0], [17.9, 0], [19.2, 0.575], [22.4, 0.575], [23.1, 0], [24, 0], [25, 1], [28.9, 1], [29.7, 0], [D, 0]];
  let pos = 0.08;
  const etat = (p, d) => {
    const s = cles(p, LEV) * CX, oc = ouverture(G, 'U', 'D', s), ow = s > 0 ? ouverture(G, 'P1', 'A', s) : ouverture(G, 'B', 'P2', s);
    if (!clos) {
      const pl = po + cles(p, [[0, 0], [26.2, 0], [26.9, 1.2], [29.7, 1.2], [D, 0]]), qc = (x) => kc * oc * Math.sqrt(x), qw = (x) => kw * ow * Math.sqrt(Math.max(0, x - pl)), qr = (x) => kr * Math.max(0, x - 1), pr = equilibre((x) => qc(x) + qw(x) + qr(x), 1, 1.2), w = qw(pr), sens = Math.sign(s);
      return [s, pr, V0 * qc(pr), V0 * w, V0 * qr(pr), 2.4 * w * sens, w, qr(pr), qc(pr)];
    }
    const panne = cles(p, [[0, 0], [22.6, 0], [23.6, 1], [28.4, 1], [29.4, 0], [D, 0]]), pr = 1 + 0.2 * panne, bute = s > 0 ? pos >= 0.92 : pos <= 0.08, w = bute ? 0 : Math.min(1, kw * ow * 0.16 * Math.sqrt(Math.max(0, pr - po))), qr = panne > 0.98 ? 0.8 : 0;
    pos = borne(pos + Math.sign(s) * w * 0.17 * d, 0.08, 0.92);
    return [s, pr, 0, V0 * w, V0 * qr, 0, w, qr, 0, pos];
  };
  const lire = rejouer(D, etat, [2, 3, 4, 5]);
  const huile = (k, m) => teinter(Z[k], m);
  T((t) => {
    const q = lire(t), s = q[0], p = q[1], chaud = clos || p > 0.13 ? M.pression : H, oc = ouverture(G, 'U', 'D', s), pa = ouverture(G, 'P1', 'A', s) > 0, pb = ouverture(G, 'B', 'P2', s) > 0, at = ouverture(G, 'A', 'T1', s) > 0, bt = ouverture(G, 'T2', 'B', s) > 0, coule = q[6] > 0.01, fuit = q[7] > 0.02;
    tiroir.position.z = s; leviers[0].rotation.x = -Math.asin(s / bras);
    const aval = clos ? (oc > 0 ? M.pression : H) : H;
    huile('U', chaud); huile('P', chaud); huile('pont', chaud); huile('D', aval); huile('A', pa ? chaud : at ? M.retour : H); huile('B', pb ? chaud : bt ? M.retour : H); huile('T', M.retour);
    teinter(dans.c, oc > 0 || s < 0 ? chaud : aval); teinter(dans.p, chaud); teinter(dans.t, M.retour);
    const leve = 0.017 * borne(q[6] * 2.2); clapet.position.y = 0.205 - leve; resC.regler(0.13, 0.186 - leve);
    // billes du cran : elles suivent le profil de la queue et repoussent la bague conique
    const de = Math.min(...[-1, 0, 1].map((k) => Math.abs(s + k * CX))), rc = 0.034 + rb - 0.011 * Math.max(0, 1 - de / 0.016), zc = zb - 0.0156 - (rc + 0.0156 - 0.045) + 0.005;
    billes.placer(0, zb, rc, 0); billes.placer(1, zb, -rc, 0); billes.fini(); cone.position.x = zc; resB.regler(-0.918, zc - 0.03);
    const ouvre = 0.03 * borne(q[7]); poussoir.position.x = 0.265 + ouvre;
    if (clos) resS.regler(0.301 + ouvre, 0.765); else { const cede = 0.013 * borne((p - 0.975) / 0.03); pilote.position.x = 0.634 + cede; resR.regler(0.656 + cede, 0.765); resL.regler(0.332 + ouvre, 0.5995); } // le petit cône cède le premier
    mano.regler(p * (clos ? 2500 / 3000 : 1) * 0.8);
    if (moteur) axe.rotation.x = q[5]; else recu.regler(q[9], pa ? chaud : at ? M.retour : H, pb ? chaud : bt ? M.retour : H);
    if (fC) { teinter(fC[0], chaud); for (const f of fC) { f.visible = oc > 0; f.avancer(q[2]); } }
    fA.visible = coule || fuit; if (fA.visible) { fA.suivre(fuit ? 'S' : s > 0 ? 'A' : 'B'); fA.avancer(fuit ? q[4] : q[3]); }
    fR.visible = coule || fuit || (!clos && oc > 0); if (fR.visible) { fR.suivre(coule ? (s > 0 ? 'B' : 'A') : fuit ? 'S' : 'N'); fR.avancer(coule ? q[3] : fuit ? q[4] : q[2]); }
  });
}

/* ---------- Banc à détection de charge (PVG 32 de Danfoss, 1 unité pour 141 mm) ---------- */
const LT = 0.071, LC = 0.105, LH = 0.34, LB = -0.44, LZ = 0.39, LK = -0.285, LL = 0.25, LX = 0.05; // rayons du tiroir et des chambres, dessus, dessous, demi-profondeur, axe du compensateur, hauteur de la ligne LS, course
/** Chambres du tiroir et prises LS (La, Lb) percées de part et d'autre de la pression. */
const CL = { Ta: [-0.285, -0.215], A: [-0.15, -0.09], La: [-0.058, -0.046], P: [-0.035, 0.035], Lb: [0.046, 0.058], B: [0.09, 0.15], Tb: [0.215, 0.285] };
const GL = [0.0615, 0.2035], ENC = 0.012; // gorge devant la portée centrale (et sa jumelle derrière), longueur des encoches
/** Ouvertures du tiroir poussé de s > 0 : pression vers A, B vers le réservoir, A vers la ligne LS (s < 0 : les mêmes de l'autre côté). */
const voies = (s) => { const a = Math.abs(s); return { p: Math.max(0, a + CL.P[1] - GL[0] + ENC), t: Math.max(0, a + GL[1] - CL.Tb[0]), ls: Math.max(0, a + CL.Lb[1] - GL[0]) }; };

function bancLS({ P, T }, { dehors, place, tranches }) {
  const ferme = dehors || estFerme(), vu = !ferme, cle = `banc ls${ferme ? ' clos' : ''}`, H = M.huile, F = M.fonte, U_ = M.usine, E = 0.002, J = 0.002, n = tranches.length;
  const X = tranches.map((_, i) => X0 + i * PAS), x0 = X0 - PAS / 2, xe0 = X[n - 1] + PAS / 2, xe1 = xe0 + 0.36, xe = xe0 + 0.18, joints = X.slice(0, -1).map((x) => x + PAS / 2), zA = -0.12, zo = 0.15, zT = 0.25, yT = -0.11, zP = -0.125, yP = LK - 0.05, zs = 0.036, zE = 0.17;
  const oblique = (e, m) => { const o = maille(new THREE.CylinderGeometry(0.008 - e, 0.008 - e, 0.2, 14), m), a = new THREE.Vector3(0, -0.07, 0.052), b = new THREE.Vector3(0, -0.245, 0.135); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.position.copy(a.add(b).multiplyScalar(0.5)).add(new THREE.Vector3(X0, 0, 0)); return groupe(o); };
  const fx = (a, b, r, y, z, m, k = 20) => foret('x', a, b, r, y, z, m, k), fz = (a, b, r, x, y, m, k = 20) => foret('z', a, b, r, x, y, m, k), fy = (a, b, r, x, z, m, k = 20) => foret('y', a, b, r, x, z, m, k);
  // ligne LS au fond de la tranchée : prise de chaque tranche, loge de la bille à chaque joint, sortie vers la tranche suivante
  const BP = 0.036, rb = 0.0245, db = BP - 0.006 - Math.sqrt(rb * rb - 0.018 ** 2); // pastilles de part et d'autre de la bille, rayon de la bille, chemin qu'elle fait jusqu'à son siège
  const loge = (x, e, m) => fx(x - (e ? BP - 0.0065 : BP + 0.006), x + (e ? BP - 0.0065 : BP + 0.006), 0.03 - e, LL, 0, m), prise = (i, e, m) => fx(i ? joints[i - 1] + BP : X[0], i ? X[i] + 0.01 : joints[0] - BP, 0.012 - e, LL, 0, m);
  const sorties = (e, m) => joints.flatMap((x, i) => { const r = 0.012 - e, fin = joints[i + 1]; return [fz(0, zs + 0.012, r, x, LL, m), fx(x - r, fin ? X[i + 1] + 0.09 : xe + 0.012, r, LL, zs, m), ...(fin ? [fz(-0.012, zs + 0.012, r, X[i + 1] + 0.078, LL, m), fx(X[i + 1] + 0.078, fin - BP, r, LL, 0, m)] : [fz(zs, 5, r, xe, LL, m)])]; });
  const tranchee = (a) => pave(a, xe0 + 0.28, LL, 5, -0.062, 0.062, M.coupe);
  const corps = (x) => [tranche(CARRE(LB, LH, LZ), x - PAS / 2 + J, x + PAS / 2 - J), ...[-zo, zo].map((z) => fy(LH - 0.002, LH + 0.03, 0.105, x, z, M.gris, 28))];
  P('Bloc : tranche sciée', cuire(`${cle} tranche`, () => {
    const c = unir(...corps(X0)); if (ferme) return c;
    return soustraire(c, lots(fz(-5, 5, LT + 0.0008, X0, 0, U_, 32), fz(-0.3, 5, 0.052, X0, LK, U_, 28)), lots(...Object.entries(CL).map(([k, [a, b]]) => fz(a, b, k[0] === 'L' ? 0.083 : LC, X0, 0, F, 32)), fz(-0.16, -0.09, 0.078, X0, LK, F, 28), fz(-0.035, 0.035, 0.078, X0, LK, F, 28)),
      lots(fy(0.05, 0.25, 0.035, X0, zA, F), fy(0.05, 0.25, 0.035, X0, -zA, F), fy(LK, -0.06, 0.034, X0, 0, F), fy(0.06, 0.183, 0.008, X0, 0.052, U_, 14), fy(0.06, 0.183, 0.008, X0, -0.052, U_, 14)),
      lots(fy(0.2, 5, 0.072, X0, zo, U_, 24), fy(0.2, 5, 0.072, X0, -zo, U_, 24), fz(-0.06, 0.06, 0.008, X0, 0.175, U_, 14), fx(x0 + 0.03, 5, 0.05, yP, zP, F), fx(x0 + 0.03, 5, 0.05, yT, zT, F), fx(x0 + 0.03, 5, 0.05, yT, -zT, F)), fy(0.175, 5, 0.008, X0, 0, U_, 14), oblique(0, U_), tranchee(-5), prise(0, 0, U_), loge(joints[0], 0, U_), pave(-5, X0, -5, 5, -5, 5, M.coupe));
  }));
  P('Bloc : autres tranches', cuire(`${cle} autres ${n}`, () => { const c = X.slice(1).map((x) => unir(...corps(x))); return ferme ? c.reduce((a, b) => unir(a, b)) : soustraire(c.reduce((a, b) => unir(a, b)), tranchee(-5), ...X.slice(1).map((_, i) => prise(i + 1, 0, U_)), ...joints.map((x) => loge(x, 0, U_)), ...sorties(0, U_)); }));
  P("Bloc d'entrée", cuire(`${cle} entrée`, () => { const c = unir(tranche(CARRE(LB, LH, LZ), xe0 + J, xe1), ...[-zE, zE].map((z) => fy(LH - 0.002, LH + 0.03, 0.12, xe, z, M.gris, 28)), fz(LZ - 0.002, LZ + 0.02, 0.06, xe, LL, M.gris, 24)); return ferme ? c : soustraire(c, tranchee(-5), ...sorties(0, M.coupe).slice(-2)); }));
  if (ferme) { P('Plaque de fermeture', tranche(CARRE(LB, LH, LZ), x0 - 0.1, x0 - J)); P('Plaque signalétique', plaquette([x0 - 0.102, 0, 0], [-1, 0, 0], 0.4, 0.19)); }
  // ---- tiroir : deux gorges, encoches de dosage, petits trous qui vident la ligne LS au neutre, tige de rappel
  const c0 = arrondir([[-0.632, 0], [-0.632, 0.036, 0.004], [-0.6, 0.036], [-0.6, 0.02], [-0.425, 0.02], [-0.425, LT, 0.005], [-GL[1], LT], [-GL[1], 0.044], [-GL[0], 0.044], [-GL[0], LT], [GL[0], LT], [GL[0], 0.044], [GL[1], 0.044], [GL[1], LT], [0.425, LT, 0.005], [0.425, 0.024], [0.495, 0.024], [0.495, 0.05], [0.515, 0.05], [0.515, 0.02], [0.545, 0.02], [0.545, 0.05], [0.565, 0.05], [0.565, 0]], 0, 2);
  const formeT = () => cuire('banc ls tiroir', () => soustraire(surZ(revol(c0, M.usine, { n: 36 })), lots(...[-1, 1].flatMap((k) => [...[0.35, 1.57, 2.8, 4.7].map((a) => rayon(k * GL[0], a, ENC, 0.03, 12)), rayon(k * 0.048, 1.2, 0.0055, 0.06, 10), rayon(k * 0.222, 1.2, 0.0055, 0.06, 10)]))));
  const tiroir = en(groupe(net(vu ? formeT() : surZ(revol(c0, M.usine, { n: 20 })))), X0), gor = [1, -1].map((k) => dense(surZ(bague(k > 0 ? GL[0] + 0.002 : -GL[1] + 0.002, k > 0 ? GL[1] - 0.002 : -GL[0] - 0.002, 0.0455, LT - 0.002, H, { ...MI, coupe: H, n: 28 }))));
  if (vu) tiroir.add(...gor); P('Tiroir', tiroir);
  // ---- compensateur : tiroir creux à bord crénelé, percé jusqu'à son bout fermé, deux ressorts l'un dans l'autre, bouchon
  const comp = en(groupe(), X0, LK), gorK = dense(surZ(bague(-0.123, 0.043, 0.0315, 0.05, H, { ...MI, coupe: H, n: 28 }))), rK = [ressortVif(0.034, 0.006, 5, { m: M.usine }), ressortVif(0.019, 0.0045, 7, { m: M.usine })];
  const vissK = (o) => revol(arrondir([[0.335, 0], [0.335, 0.0505], [0.386, 0.0505], [0.392, 0.072], [0.428, 0.072, 0.006], [0.428, 0.034], [0.405, 0.034], [0.405, 0]], 0, 2), M.zingue, { n: 24, coupe: M.zingue, ...o });
  if (vu) {
    comp.add(net(cuire('banc ls compensateur', () => soustraire(surZ(revol(arrondir([[-0.205, 0], [-0.205, 0.0512, 0.004], [-0.125, 0.0512], [-0.125, 0.03], [0.045, 0.03], [0.045, 0.0512], [0.105, 0.0512, 0.003], [0.105, 0.041], [0.07, 0.041], [0.07, 0]], 0, 2), M.chrome, { n: 32 })), lots(...[0.3, 1.1, 1.9, 2.7, 3.9, 5.2].map((a) => { const o = pave(-0.011, 0.011, 0.034, 0.07, -0.139, -0.12, M.noir), g = groupe(o); g.rotation.z = a; return g; })), lots(rayon(-0.1, 1.45, 0.0085, 0.05, 12, M.noir, 0.03))))), gorK);
    P('Compensateur', comp); P('Ressorts et bouchon du compensateur', ...rK.map((r) => en(surZ(r), X0, LK)), en(surZ(vissK(MI)), X0, LK));
  }
  // ---- huile des passages
  const Z = {};
  if (vu) {
    const arbres = lots(fz(-5, 5, LT + 0.0015, X0, 0, H, 32), fz(-0.207, 0.107, 0.0525, X0, LK, H, 28)), plan = pave(-5, X0 + 0.0015, -5, 5, -5, 5, H), fond = pave(-5, 5, LL - 0.0015, 5, -5, 5, H), ann = (k) => fz(CL[k][0] + E, CL[k][1] - E, (k[0] === 'L' ? 0.083 : LC) - E, X0, 0, H, 32), b = X0 + PAS / 2 - J;
    const zone = (k, nom, ...q) => P(nom, Z[k] = dense(cuire(`${cle} huile ${k}`, () => soustraire(unir(...q), arbres, plan)))), orifice = (z) => [fy(0.05, 0.24, 0.035 - E, X0, Math.sign(z) * -zA, H), fy(0.2 + E, 0.27, 0.07, X0, z, H, 24), fy(0.26, 0.55, 0.0385, X0, z, H)];
    zone('P', 'Galerie de pression P', fx(x0 + 0.03, b, 0.05 - E, yP, zP, H), fz(-0.16 + E, -0.09 - E, 0.078 - E, X0, LK, H, 28));
    zone('C', 'Huile réglée par le compensateur', fz(-0.035 + E, 0.035 - E, 0.078 - E, X0, LK, H, 28), fy(LK, -0.06, 0.034 - E, X0, 0, H), ann('P'), fz(-0.3 + E, -0.16, 0.0515, X0, LK, H, 28));
    zone('A', 'Passage A', ann('A'), ...orifice(-zo)); zone('B', 'Passage B', ann('B'), ...orifice(zo));
    zone('T', 'Galeries de retour T', ann('Ta'), ann('Tb'), fx(x0 + 0.03, b, 0.05 - E, yT, zT, H), fx(x0 + 0.03, b, 0.05 - E, yT, -zT, H));
    P('Prise LS de la tranche sciée', Z.L0 = dense(cuire(`${cle} huile L0`, () => soustraire(unir(ann('La'), ann('Lb'), fy(0.06, 0.181, 0.0072, X0, 0.052, H, 14), fy(0.06, 0.181, 0.0072, X0, -0.052, H, 14), fz(-0.058, 0.058, 0.0072, X0, 0.175, H, 14), fy(0.17, LL, 0.0072, X0, 0, H, 14), oblique(0.0008, H), fz(0.1, 0.334, 0.0515, X0, LK, H, 28), prise(0, E, H)), arbres, plan, pave(X0 - 1, 5, LL - 0.0015, 5, -5, 5, H)))));
    P("Prise LS de l'autre tranche", Z.L1 = dense(cuire(`${cle} huile L1`, () => soustraire(prise(1, E, H), fond))));
    P('Ligne de détection LS', Z.L = dense(cuire(`${cle} huile L`, () => soustraire(unir(...joints.map((x) => loge(x, E, H)), ...sorties(E, H).slice(0, -1), fz(zs, LZ, 0.01, xe, LL, H)), fond))));
  }
  // ---- billes des sélecteurs, chacune entre deux sièges percés
  const billes = exemplaires(new THREE.SphereGeometry(rb, 18, 12), M.chrome, joints.length);
  if (vu) { P('Billes des sélecteurs', billes); P('Pastilles percées des sélecteurs', lots(...joints.flatMap((x) => [-1, 1].map((k) => en(revol([[-0.006, 0.0125], [-0.006, 0.0285], [0.006, 0.0285], [0.006, 0.018]].map(([a, r]) => [-k * a, r]), M.laiton, { n: 22, ...ouvert(-90, 90), coupe: M.laiton }), x + k * BP, LL - 0.0008))))); }
  // ---- boîtiers des leviers, couvercles, ressort de rappel entre deux coupelles
  const zL = 0.53, bras = 0.114, yR = 0.15, coneB = [[0.392, 0.055], [0.392, 0.165, 0.008], [0.43, 0.165, 0.01], [0.46, 0.14], [0.64, 0.105, 0.02], [0.66, 0.05, 0.01], [0.66, 0], [0.63, 0], [0.63, 0.07], [0.41, 0.09], [0.41, 0.055]], couv = [[-0.392, 0.074], [-0.392, 0.15, 0.006], [-0.43, 0.15, 0.01], [-0.44, 0.115], [-0.71, 0.115, 0.02], [-0.71, 0], [-0.69, 0], [-0.69, 0.06], [-0.6, 0.06], [-0.6, 0.095], [-0.425, 0.095], [-0.425, 0.074]];
  const col = (o) => surY(revol(arrondir([[0.06, 0.055], [0.06, 0.09], [0.16, 0.085, 0.01], [0.16, 0.055]], 0, 2), M.alu, { n: 24, ...o })), habit = (x, o, c) => en(groupe(surZ(revol(arrondir(coneB, 0, 2), M.alu, { n: 30, ...o }), revol(arrondir(couv, 0, 2), M.alu, { n: 30, ...o })), en(col(c), 0, 0, zL)), x);
  P('Boîtiers et couvercles', lots(habit(X0, vu ? MI : {}, vu ? DEMI : {}), ...X.slice(1).map((x) => habit(x, {}, {}))));
  const leviers = X.map((x, i) => en(groupe(manche('droit', 1.0, bras, vu && !i)), x, yR, zL)); P('Levier de la charge légère', leviers[0]); P('Levier de la charge lourde', leviers[1]); if (n > 2) P('Autre levier', lots(...leviers.slice(2)));
  const rR = ressortVif(0.068, 0.009, 5), coupelle = (k) => [[0, 0.0205], [0, 0.088], [k * 0.006, 0.088], [k * 0.006, 0.055], [k * 0.03, 0.055], [k * 0.03, 0.0205]], cA = revol(coupelle(1), M.zingue, { n: 24 }), cB = revol(coupelle(-1), M.zingue, { n: 24 });
  if (vu) P('Ressort de rappel et ses coupelles', en(surZ(rR, cA, cB), X0));
  // ---- les deux charges, chacune sur son vérin debout, et leurs boyaux
  const YV = 0.3, CV = 0.46, V = [[X0, -0.98, 1], [X[1], -1.42, 2]], mobiles = V.map(([x, , k]) => lots(surY(barre(-0.1, YV + 0.07, 0.045, M.acier), bague(YV + 0.06, YV + 0.1, 0, 0.1, M.acier, { n: 24 }), ...Array.from({ length: k }, (_, i) => revol(arrondir([[YV + 0.1 + i * 0.115, 0], [YV + 0.1 + i * 0.115, 0.2, 0.012], [YV + 0.205 + i * 0.115, 0.2, 0.012], [YV + 0.205 + i * 0.115, 0]], 0, 2), M.acier, { n: 36 })))));
  const bA = V.map(([x, z]) => [x, 0.06, z + 0.19]), bB = V.map(([x, z]) => [x, 0.24, z + 0.19]), boyau = {
    A: [[X0, 0.56, -zo], [X0, 0.67, -0.2], [X0, 0.64, -0.42], [X0, 0.34, -0.62], [X0, 0.1, -0.7], bA[0]], B: [[X0, 0.56, zo], [X0, 0.74, 0.1], [X0, 0.84, -0.14], [X0, 0.72, -0.48], [X0, 0.36, -0.68], bB[0]],
    P: [[xe, 0.6, -zE - 0.1], [xe, 0.58, -0.6], [xe + 0.05, 0.34, -0.95], [xe + 0.1, -0.1, -1.15]], T: [[xe, 0.56, zE], [xe + 0.06, 0.74, 0.1], [xe + 0.15, 0.74, -0.2], [xe + 0.16, 0.6, -0.7], [xe + 0.2, 0.3, -1.05]] };
  const noirs = [[[X[1], 0.56, -zo], [X[1], 0.67, -0.2], [X[1], 0.66, -0.5], [X[1], 0.36, -0.95], [X[1], 0.1, -1.12], bA[1]], [[X[1], 0.56, zo], [X[1], 0.76, 0.1], [X[1], 0.86, -0.14], [X[1], 0.8, -0.6], [X[1], 0.4, -1.06], bB[1]]];
  const signal = dense(horsTaille(maille(new THREE.TubeGeometry(courbe([[xe, LL, LZ + 0.08], [xe, LL - 0.02, LZ + 0.2], [xe + 0.05, 0.04, LZ + 0.38], [xe + 0.15, -0.25, LZ + 0.52]]), 20, 0.022, 8), ferme ? M.caoutchouc : H)));
  let pose = place;
  if (!place) {
    P('Vérins commandés', lots(...V.flatMap(([x, z]) => [en(surY(revol(arrondir([[LB, 0], [LB, 0.15], [LB + 0.03, 0.15], [LB + 0.03, 0.105], [YV - 0.07, 0.105], [YV - 0.07, 0.118], [YV, 0.118, 0.008], [YV, 0.05], [YV - 0.05, 0.05], [YV - 0.05, 0]], 0, 2), M.gris, { n: 32 })), x, 0, z), en(boite(0.08, 0.08, 0.1, M.gris), x, 0.24, z + 0.13), en(boite(0.08, 0.08, 0.1, M.gris), x, 0.06, z + 0.13), en(surY(barre(LB + 0.06, 0.04, 0.022, M.gris)), x, 0, z + 0.145), en(boite(0.06, 0.06, 0.08, M.gris), x, LB + 0.07, z + 0.12)])));
    mobiles.forEach((o, i) => { const [x, z] = V[i]; P(i ? 'Vérin commandé : charge lourde' : 'Vérin commandé : charge légère', en(o, x, 0, z)); });
    pose = !P('Boyaux A et B, pompe et réservoir', horsTaille(lots(...Object.values(boyau).map((l) => durite(l, 0.036, ferme ? M.caoutchouc : M.verre)), ...noirs.map((l) => durite(l, 0.034, M.caoutchouc))))).parent;
    P('Ligne LS vers la pompe', signal);
  }
  // ---- joints, tirants, raccords, bouchons
  const TI = [[0.285, 0.33], [0.285, -0.33], [-0.37, -0.33]], tete = (x, s, [y, z]) => { const g = groupe(bague(0, 0.008, 0.02, 0.05, M.zingue, { n: 18 }), six(0.008, 0.045, 0.045, M.zingue), barre(0.03, 0.08, 0.028, M.zingue)); if (s < 0) g.rotation.y = Math.PI; return en(g, x, y, z); };
  P('Tirants', lots(...TI.map((p) => tete(xe1, 1, p)), ...TI.map((p) => (vu ? en(bague(X0 - 0.0016, X0 + 0.01, 0, 0.025, M.zingue, { n: 20 }), 0, ...p) : tete(x0 - 0.1, -1, p)))));
  if (vu) P("Joints d'étanchéité", lots(en(surZ(...[1, -1].map((s) => bague(s > 0 ? 0.35 : -0.374, s > 0 ? 0.374 : -0.35, LT, 0.088, M.joint, { ...MI, coupe: M.joint, n: 30 }))), X0 - 0.0012), en(surZ(bague(0.354, 0.372, 0.041, 0.0525, M.joint, { ...MI, coupe: M.joint, n: 24 })), X0 - 0.0012, LK), ...TI.map(([y, z]) => en(bague(X0 - 0.0012, X0 + 0.01, 0.025, 0.03, M.joint, { n: 20 }), 0, y, z))));
  const dents = [0, 1, 2, 3].flatMap((i) => [[0.274 + i * 0.022, 0.0712], [0.285 + i * 0.022, 0.062]]), union = (x, z, o, r = 0.088, h = LH + 0.032) => en(surY(revol([...(o ? [[0.268, 0.04], [0.268, 0.066], ...dents, [h, 0.0712]] : [[h, 0.04]]), [h, r * 0.95], [h + 0.008, r], [h + 0.062, r], [h + 0.07, r * 0.95], [h + 0.07, 0.056], [0.55, 0.056], [0.55, 0.04]], M.zingue, { n: o ? 24 : 6, coupe: M.zingue, ...o })), x, 0, z), cache = (x, y, z, r, axe) => en(axe(bague(0, 0.01, 0, r * 1.05, M.zingue, { n: 20 }), six(0.01, 0.05, r, M.zingue)), x, y, z), yB = LH + 0.032;
  P('Raccords et bouchons', lots(...[-zo, zo].flatMap((z) => [union(X0, z, vu ? DEMI : null), union(X[1], z), ...X.slice(2).map((x) => cache(x, yB, z, 0.085, surY))]), ...X.slice(vu ? 1 : 0).map((x) => en(surZ(vissK({ n: 18 })), x, LK)), union(xe, -zE, null, 0.1), union(xe, zE, null, 0.1), cache(xe, LL, LZ + 0.02, 0.05, surZ), cache(xe, -0.2, LZ, 0.075, surZ), ...(pose ? [] : [en(boite(0.11, 0.11, 0.11, M.zingue), xe, 0.6, -zE)])));
  const mano = cadran(0.15, null, true); en(mano, xe, 0.655, -zE); mano.rotation.y = -1.0; P("Manomètre d'essai à deux aiguilles", mano);
  if (!vu) { mano.regler(0, 0); T(() => {}); return; }
  // ---- filets d'huile de la tranche sciée
  const dh = pose ? [] : null, hA = dh || boyau.A, hB = dh || boyau.B, hP = dh || [...boyau.P].reverse(), hT = dh || boyau.T, sol = [...hP, [xe, 0.5, -zE], [xe, 0, -zE], [xe, yP, zP], [X0 + 0.06, yP, zP], [X0, yP - 0.012, -0.115], [X0, LK - 0.044, -0.085], [X0, LK - 0.042, -0.045], [X0 - 0.045, LK - 0.012, -0.012], [X0 - 0.035, LK + 0.04, 0], [X0, LK + 0.085, 0], [X0, -0.12, 0]];
  const sort = (s, h) => [[X0, -0.088, 0.008 * s], [X0, -0.062, 0.035 * s], [X0, -0.0575, 0.07 * s], [X0 - 0.03, -0.05, 0.1 * s], [X0 - 0.07, 0, 0.118 * s], [X0 - 0.04, 0.066, 0.12 * s], [X0, 0.1, 0.12 * s], [X0, 0.2, 0.125 * s], [X0, 0.27, zo * s], ...h], rentre = (s, h) => [...[...h].reverse(), [X0, 0.27, zo * s], [X0, 0.2, 0.125 * s], [X0, 0.1, 0.12 * s], [X0, 0.06, 0.135 * s], [X0, 0.0575, 0.185 * s], [X0, 0.082, 0.225 * s], [X0 - 0.05, 0.07, 0.245 * s], [X0 - 0.09, 0, zT * s], [X0 - 0.05, -0.075, zT * s], [X0, yT, zT * s], [X0 + 0.07, yT, zT * s], [xe, yT, zT * s], [xe, 0.1, zE], [xe, 0.5, zE], ...hT];
  const fA = filet({ A: [...sol, ...sort(-1, hA)], B: [...sol, ...sort(1, hB)] }, M.pression, 0.017), fR = filet({ A: rentre(-1, hA), B: rentre(1, hB) }, M.retour, 0.017);
  P('Huile qui va au récepteur', fA); P('Huile qui revient au réservoir', fR);
  // ---- mouvement : les leviers commandent ; pressions, compensateur, bille et débits en découlent (pressions en centaines de bars, exemples)
  const D = 40, CH_ = [0.8, 1.5], MARGE = 0.2, KR = 0.07, q1 = voies(0.036).p, kc = (q1 / 0.03) / Math.sqrt(MARGE - KR), V0 = 5.2, hausse = 0.72, pos = [0.04, 0.04]; let bille = -db;
  const LEV = [[[0, 0], [5.2, 0], [6.2, hausse], [10.2, hausse], [11, 0], [11.6, 0], [12.1, -1], [14.4, -1], [14.8, 0], [15.4, 0], [16.2, hausse], [21.6, hausse], [22.4, 0], [22.9, 0], [23.4, -1], [26.3, -1], [26.7, 0], [27.2, 0], [28, hausse], [33.8, hausse], [34.6, 0], [35.1, 0], [35.6, -1], [38.7, -1], [39.1, 0], [D, 0]], [[0, 0], [18, 0], [18.8, hausse], [21.6, hausse], [22.4, 0], [22.9, 0], [23.4, -1], [26.3, -1], [26.7, 0], [30.6, 0], [31.4, hausse], [33.8, hausse], [34.6, 0], [35.1, 0], [35.6, -1], [38.7, -1], [39.1, 0], [D, 0]]];
  const etat = (p, d) => {
    const s = LEV.map((L) => cles(p, L) * LX), v = s.map(voies), dit = s.map((x, i) => borne(v[i].ls / 0.008) * (x > 0 ? CH_[i] : 0.3 + 0.05 * i)), ls = Math.max(...dit), pr = ls + MARGE;
    const q = s.map((x, i) => (x > 0 ? (pos[i] < 0.96 ? v[i].p : 0) : pos[i] > 0.04 ? v[i].p : 0)); // débit : l'écart de pression au tiroir ne change pas, seule l'ouverture compte
    s.forEach((x, i) => { pos[i] = borne(pos[i] + Math.sign(x) * q[i] * (x > 0 ? 5.6 : 7.3) * d, 0.04, 0.96); });
    const k = q[0] > 1e-5 ? Math.max(0.002, 0.035 - q[0] / (kc * Math.sqrt(Math.max(0.05, pr - dit[0] - KR)))) : 0.0365;
    if (Math.abs(dit[0] - dit[1]) > 0.02) bille = borne(bille + Math.sign(dit[0] - dit[1]) * 0.12 * d, -db, db);
    return [s[0], s[1], pr, ls, dit[0], dit[1], k, bille, q[0], pos[0], pos[1], (V0 * q[0]) / q1];
  };
  const lire = rejouer(D, etat, [11]);
  T((t) => {
    const q = lire(t), s = q[0], v = voies(s), a = s > 0 ? [1, -1] : [-1, 1], coule = q[8] > 1e-4, r1 = Math.max(0, q[6]), dit = [q[4] > 0.02, q[5] > 0.02], poids = (i) => (i * a[0] < 0 ? (v.p > 0 ? M.pression : H) : v.t > 0 ? M.retour : H); // i = -1 : côté A (derrière), 1 : côté B
    tiroir.position.z = s; leviers[0].rotation.x = -Math.asin(s / bras); leviers[1].rotation.x = -Math.asin(q[1] / bras);
    cA.position.x = -0.6 + Math.max(0, s); cB.position.x = -0.425 + Math.min(0, s); rR.regler(cA.position.x + 0.006, cB.position.x - 0.006);
    comp.position.z = r1; for (const r of rK) r.regler(0.07 + r1, 0.335);
    billes.placer(0, joints[0] + q[7], LL, 0); for (let i = 1; i < joints.length; i++) billes.placer(i, joints[i] + db, LL, 0); billes.fini();
    const C = v.p > 0 ? M.pression : H; teinter(Z.P, M.pression); teinter(Z.C, C); teinter(gorK, C); teinter(Z.T, M.retour);
    teinter(Z.A, poids(-1)); teinter(gor[1], poids(-1)); teinter(Z.B, poids(1)); teinter(gor[0], poids(1));
    teinter(Z.L0, dit[0] ? M.azote : M.retour); teinter(Z.L1, dit[1] ? M.azote : M.retour); teinter(Z.L, q[3] > 0.02 ? M.azote : M.retour); teinter(signal, q[3] > 0.02 ? M.azote : M.retour);
    mano.regler(q[2] / 2.5, q[3] / 2.5); mobiles.forEach((o, i) => { o.position.y = CV * q[9 + i]; });
    fA.visible = fR.visible = coule; if (coule) { fA.suivre(s > 0 ? 'A' : 'B'); fR.suivre(s > 0 ? 'B' : 'A'); fA.avancer(q[11]); fR.avancer(q[11]); }
  });
}

/**
 * Banc de distributeurs. sorte : 'ouvert' (l'huile traverse le banc au neutre), 'ferme' (même banc, passage central bouché) ou
 * 'ls' (détection de charge : compensateur par tranche et sélecteurs à bille). tranches, de gauche à droite face aux leviers :
 * [{ quoi: 'moteur' | 'verin', libre, cran }] ; libre : A et B ouverts au réservoir au neutre ; cran : le levier reste où on le met.
 */
export function banc(api, { dehors = false, sorte = 'ouvert', tranches = [{ quoi: 'moteur', libre: true, cran: true }, { quoi: 'moteur' }, { quoi: 'verin', libre: true }], ...o } = {}) {
  (sorte === 'ls' ? bancLS : bancCentral)(api, { dehors, sorte, tranches, ...o });
}
banc.ecorche = true;
banc.vue = [-1, 0.52, 0.42];
banc.hors = /^(Vérins? commandé|Moteur commandé|Boyaux A|Ligne LS vers|Manomètre)/;
export { blocFore } from './cartouches.js';
