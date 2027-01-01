// Valve d'équilibrage, bloc foré à cartouches, accumulateur, filtre.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, courbe, en, flux, groupe, horsTaille, maille, ouvert, part, phase, polaire, ressort, revol, teinter, tuyau, verin, volume } from './outils.js';
import { coule, manometre, revolHex } from './commun.js';

const surZ = (...o) => { const g = groupe(...o); g.rotation.y = -Math.PI / 2; return g; }; // l'axe X des outils devient Z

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

/** Vérin stabilisateur : la valve de retenue garde l'huile sous le piston ; sans pilotage, la patte ne rentre pas. */
export function stabilisateur({ P, T }, { nom = 'Vérin stabilisateur', valve = "Valve d'équilibrage", place = false }) {
  const vx = place ? 0.165 : 0.42, vy = place ? 0.42 : 0.35, monter = (o) => { const g = groupe(o); if (place) { g.rotation.z = Math.PI / 2; g.scale.setScalar(0.8); } return horsTaille(en(groupe(g), vx, vy, 0)); }; // sur la foreuse, la valve est boulonnée contre le fût
  const v = verin({ L: 0.75, re: 0.08, rt: 0.045, m: M.rouge, oeils: false, ports: false }), g = groupe(v); g.rotation.z = -Math.PI / 2; const w = en(groupe(g), 0, 0.75, 0); P(nom, w);
  const pied = groupe(maille(new THREE.SphereGeometry(0.05, 24, 16), M.acier), en(boite(0.32, 0.03, 0.32, M.sombre), 0, -0.05, 0)); P('Patin', pied); const ch = groupe(en(boite(1.0, 0.12, 0.2, M.gris), 0.1, 0.62, -0.12), en(boite(0.2, 0.1, 0.22, M.gris), 0, 0.62, -0.0)); void ch; P('Sol', en(boite(1.3, 0.04, 0.9, M.roche), 0.1, 0.75 - (v.min + (v.max - v.min) * 0.95 - v.userData.bas) - 0.085, 0));
  const o = ouvert(-70, 110), c = revol([[-0.2, 0.03], [-0.2, 0.075], [0.2, 0.075], [0.2, 0.0], [0.18, 0.0], [0.18, 0.045], [0, 0.045], [-0.02, 0.026], [-0.06, 0.026], [-0.08, 0.045], [-0.18, 0.045], [-0.18, 0.03]], M.gris, o), cone = groupe(revol([[-0.035, 0], [0.012, 0.036], [0.05, 0.036], [0.05, 0]], M.bronze)), rs = ressort(0.03, 0.004, 6), pil = groupe(bague(-0.15, -0.12, 0, 0.044, M.chrome), barre(-0.13, -0.045, 0.009, M.chrome)); P(`${valve} : corps`, monter(c)); P(`${valve} : clapet, ressort et pilote`, monter(groupe(cone, rs, pil)));
  const [A, B, C] = place ? [[[vx, 0.56, 0], [vx, 0.66, 0], [0.12, 0.7, 0], [0.05, 0.7, 0]], [[vx + 0.12, 0.3, 0], [vx + 0.05, 0.33, 0], [vx, 0.37, 0]], [[0.2, 0.05, 0], [0.13, 0.05, 0], [0.06, 0.06, 0]]] : [[[0.46, 0.43, 0], [0.4, 0.62, 0], [0.2, 0.72, 0], [0.06, 0.7, 0]], [[0.36, 0.1, 0.0], [0.38, 0.2, 0], [0.38, 0.28, 0]], [[0.75, 0.02, 0], [0.5, 0.0, 0], [0.2, 0.04, 0], [0.07, 0.06, 0]]], fa = flux(A, M.pression, { n: 12, r: 0.012 }), fb = flux(B, M.pression, { n: 6, r: 0.012 }), fc = flux(C, M.retour, { n: 14, r: 0.012 }); P('Conduites', horsTaille(groupe(tuyau(A, 0.018, M.verre), tuyau(B, 0.018, M.verre), tuyau(C, 0.018, M.verre), fa, fb, fc)));
  let q = 0, pr = 0;
  T((t) => { const p = phase(t, 12), d = part(p, 0.05, 0.35), r = part(p, 0.65, 0.95), x = d - r, dt = Math.min(0.1, Math.max(0, t - pr)); pr = t; const sort = p > 0.05 && p < 0.35, ren = p > 0.65 && p < 0.95; if (sort) q += dt; if (ren) q -= dt; const D = v.min + (v.max - v.min) * (0.05 + (place ? 0.45 : 0.9) * x); v.regler(D, ren ? -1 : 1); pied.position.y = 0.75 - (D - v.userData.bas) - 0.0; const ouv = sort || ren ? 0.03 : 0; cone.position.x = ouv; rs.position.x = 0.05 + ouv; rs.scale.x = 0.13 - ouv; pil.position.x = ren ? 0.05 : 0; teinter(fa, ren ? M.retour : M.pression); teinter(fb, ren ? M.retour : M.pression); teinter(fc, ren ? M.pression : M.retour); fa.avancer(q * 0.5); fb.avancer(q * 0.7); fc.avancer(-q * 0.5); });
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
// Accessoires de la vue isolée : sur la foreuse, les vrais boyaux et les vraies pièces les remplacent.

stabilisateur.vue = [0.2, 0.25, 1];
blocFore.vue = [0.35, 0.35, 1];
blocFore.hors = /^(Vérin tenu|Boyaux du)/;
accumulateur.vue = [0.12, 0.3, 1];
filtre.vue = [0.12, 0.3, 1];
filtre.hors = /^Indicateur/;
accumulateur.hors = /^Manomètre/;
