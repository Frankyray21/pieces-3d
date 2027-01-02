// Positionneur du mât : celui de la Diamec U6, et ceux propres à chaque foreuse, d'après leurs feuilles : STM-1500 (page 1.9 et vue 1.01), DR600-MU (système de tilt), BTI 4845 (bras GA035).
// Les places des axes viennent des dessins des manuels ; les épaisseurs de tôle et les courses exactes sont simplifiées.
import * as THREE from 'three';
import { RAD, M, groupe, maille, en, bague, barre, boite, plaque, tuyau, verin, tendre, phase, part } from './outils.js';

/** Axe traversant, suivant Z. */
const axeZ = (r, l, m = M.chrome) => maille(new THREE.CylinderGeometry(r, r, l, 28).rotateX(Math.PI / 2), m);
/** Tôle découpée dans le plan XY, d'épaisseur e, centrée en z. */
function tole(pts, e, z, m, trous = []) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); s.holes = trous.map(([x, y, r]) => new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true));
  return maille(new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, z - e / 2), m);
}
const tourne = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/** Bloc de deux valves d'équilibrage vissé sur le fût, avec le tube rigide qui rejoint l'autre bout. */
function bloc(v, re, L) {
  const g = groupe(en(boite(0.1, 0.06, 0.08, M.gris), L * 0.3, re + 0.035, 0), ...[-0.022, 0.022].map((z) => en(groupe(maille(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 6), M.acier), en(maille(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 12), M.sombre), 0, 0.05, 0)), L * 0.3, re + 0.09, z)),
    tuyau([[L * 0.3 + 0.05, re + 0.035, 0], [L * 0.55, re + 0.035, 0], [L * 0.9, re + 0.03, 0], [L * 0.93, re * 0.9, 0]], 0.011, M.noir));
  v.add(g); return v;
}

/** STM-1500 : deux vérins de bascule tournent le support ; un long vérin fait glisser la poutre dans ce support. */
function stm({ P, T }) {
  const m = M.rouge, px = -0.482, py = 0.597, zs = 0.465;
  P('Socle : traîneau', ...[-1, 1].map((s) => en(boite(2.5, 0.1, 0.07, M.noir), 0.05, 0.05, s * zs)), ...[-0.9, 0, 1].map((x) => en(boite(0.07, 0.07, 2 * zs, M.noir), x, 0.06, 0)),
    ...[-1, 1].flatMap((s) => [px, 0.482].map((x) => en(boite(0.07, 0.5, 0.05, M.noir), x, 0.34, s * (zs - 0.09)))), ...[-1, 1].map((s) => en(boite(1.03, 0.06, 0.05, M.noir), 0, 0.5, s * (zs - 0.09))), ...[-1, 1].map((s) => en(boite(0.12, 0.13, 0.03, M.noir), 0, 0.14, s * (zs + 0.035))));
  P('Pivot avant', en(axeZ(0.028, 0.86), px, py, 0));
  const sup = groupe(...[-1, 1].flatMap((s) => [en(boite(1.12, 0.09, 0.05, m), 0.48, 0.03, s * 0.3), tole([[-0.07, -0.05], [0.2, -0.08], [0.2, 0.06], [-0.07, 0.06]], 0.03, s * zs * 0.94, m, [[0, 0, 0.028]])]), ...[0, 0.95].map((x) => en(boite(0.08, 0.06, 0.88, m), x, 0.06, 0)), en(boite(0.05, 0.12, 0.1, m), 0.05, 0.09, 0));
  P('Support de la poutre', en(sup, px, py, 0));
  const pou = groupe(...[-1, 1].map((s) => en(boite(3.4, 0.13, 0.03, m), 0.2, 0.19, s * 0.2)), en(boite(3.4, 0.02, 0.4, m), 0.2, 0.25, 0), en(boite(0.05, 0.2, 0.14, m), 1.95, 0.14, 0), en(boite(0.03, 0.5, 0.55, m), -1.5, 0.3, 0)), tet = groupe(en(boite(0.45, 0.4, 0.34, M.gris), 0.7, 0.58, 0), en(barre(-1.75, 1.6, 0.036, M.chrome), 0, 0.638, 0));
  P('Poutre', pou); P('Tête et tiges', tet);
  const L1 = 0.45, V = [1, -1].map(() => bloc(verin({ L: L1, re: 0.05, rt: 0.024, m: M.noir }), 0.05, L1)), W = bloc(verin({ L: 1.13, re: 0.042, rt: 0.02, m: M.noir }), 0.042, 1.13);
  P('Vérins de bascule', ...V); P('Vérin de la poutre', W);
  T((t) => {
    const p = phase(t, 16), a = 45 * RAD * (part(p, 0.04, 0.34) - part(p, 0.72, 0.97)), g = 0.7 * (part(p, 0.37, 0.52) - part(p, 0.56, 0.7)), s1 = p < 0.5 ? 1 : -1, s2 = p < 0.54 ? -1 : 1;
    sup.rotation.z = a; const at = (x, y) => { const [u, v] = tourne([x, y], a); return [px + u, py + v]; };
    for (const o of [pou, tet]) { const [x, y] = at(-g, 0); o.position.set(x, y, 0); o.rotation.z = a; }
    V.forEach((v, i) => { const z = (i ? -1 : 1) * zs, [x, y] = at(0.154, -0.022); tendre(v, [0, 0.168, z], [x, y, z], s1); });
    const A = at(0.05, 0.086), B = at(1.962 - g, 0.085); tendre(W, [...A, 0], [...B, 0], s2);
  });
}

/** DR600-MU : deux vérins relèvent la plaque de tilt ; la double vis sans fin tourne ensuite le mât sur cette plaque. */
function dr600({ P, T }) {
  const m = M.rouge, ze = 0.44, bx = -0.75, by = -0.05;
  P('Socle : table de la foreuse', en(boite(1.35, 0.07, 1.05, M.gris), -0.45, -0.34, 0), ...[-1, 1].flatMap((s) => [tole([[-0.16, -0.32], [0.16, -0.32], [0.07, 0.05], [-0.07, 0.05]], 0.04, s * (ze - 0.07), M.gris, [[0, 0, 0.03]]), tole([[bx - 0.1, -0.32], [bx + 0.1, -0.32], [bx + 0.05, by + 0.05], [bx - 0.05, by + 0.05]], 0.03, s * (ze + 0.05), M.gris)]));
  P('Axes de la plaque GA009', ...[-1, 1].map((s) => en(axeZ(0.03, 0.17), 0, 0, s * (ze - 0.03))));
  const pla = groupe(en(boite(1.0, 0.05, 0.86, m), -0.5, 0.14, 0), ...[-1, 1].map((s) => tole([[-0.27, 0.12], [-0.25, -0.1], [-0.12, -0.12], [0.06, -0.06], [0.07, 0.05], [0.02, 0.12]], 0.04, s * ze, m, [[0, 0, 0.03]]))); P('Plaque de tilt GA010', pla);
  const cen = en(groupe(), -0.5, 0.165, 0); // centre de la couronne, normale à la plaque
  const Y = (o) => { const g = groupe(o); g.rotation.z = Math.PI / 2; return g; }; // X des outils vers la normale
  const fix = groupe(...[-1, 1].flatMap((s) => [en(boite(0.6, 0.12, 0.13, M.sombre), 0, 0.07, s * 0.27), en(barre(0.3, 0.52, 0.045, M.noir), 0, 0.07, s * 0.27)]), Y(bague(0, 0.05, 0.15, 0.24, M.sombre))); P('Double vis sans fin HJ-031 et ses deux moteurs', groupe(cen)); cen.add(fix);
  const tou = groupe(Y(bague(0.055, 0.14, 0.13, 0.225, M.acier)), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return en(maille(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), M.sombre), 0.18 * Math.cos(a), 0.15, 0.18 * Math.sin(a)); })), mat = groupe(en(boite(2.0, 0.12, 0.26, m), -0.05, 0.21, 0), en(boite(0.4, 0.26, 0.3, M.gris), 0.35, 0.4, 0), en(barre(-1.2, 1.1, 0.034, M.chrome), 0, 0.42, 0)), tm = groupe(), cm = groupe(tm); tm.add(tou); cen.add(cm);
  // le mât est posé à part pour être nommé ; il suit la même rotation
  const m2 = groupe(mat), c2 = groupe(m2); P('Mât', c2);
  const V = [1, -1].map(() => verin({ L: 0.47, re: 0.05, rt: 0.024, m: M.noir })); P('Vérins de tilt HJ-078 et HJ-079', ...V);
  T((t) => {
    const p = phase(t, 16), a = -90 * RAD * (part(p, 0.03, 0.36) - part(p, 0.72, 0.98)), d = 60 * RAD * (part(p, 0.4, 0.54) - part(p, 0.57, 0.7)), s = p < 0.55 ? 1 : -1;
    pla.rotation.z = a; for (const c of [cen, c2]) { const [x, y] = tourne([-0.5, 0.165], a); c.position.set(x, y, 0); c.rotation.z = a; } tm.rotation.y = d; m2.rotation.y = d;
    const [ex, ey] = tourne([-0.188, -0.068], a); V.forEach((v, i) => { const z = (i ? -1 : 1) * (ze + 0.0) ; tendre(v, [bx, by, z], [ex, ey, z], s); });
  });
}

/** BTI 4845 : bras coudé, vérin de levage dessous, long vérin dessus qui règle l'aplomb, puis deux couronnes à vis (IMO). */
function lp12({ P, T }) {
  const m = M.gris, U = [-0.12, 0.19], D = [-0.08, -0.39], arm = [-0.41, -0.25], E0 = [-1.04, -0.5], C0 = [-0.29, 0.25];
  P('Socle : base du pivot GA036', ...[-1, 1].map((s) => tole([[-0.25, -0.5], [0.22, -0.5], [0.22, -0.1], [0.08, 0.12], [-0.06, 0.28], [-0.18, 0.28], [-0.18, 0.12], [-0.1, -0.1]], 0.03, s * 0.17, m)), en(boite(0.05, 0.55, 0.34, m), 0.2, -0.25, 0), en(axeZ(0.035, 0.4), 0, 0, 0), en(axeZ(0.025, 0.4), ...U, 0), en(axeZ(0.025, 0.4), ...D, 0));
  const bras = groupe(...[-1, 1].map((s) => tole([[0.06, 0.05], [-0.08, 0.08], [-0.5, -0.24], [-1.02, -0.41], [-1.12, -0.5], [-1.06, -0.58], [-0.46, -0.4], [0.02, -0.06]], 0.03, s * 0.1, m, [[-0.2, -0.09, 0.05], [-0.36, -0.22, 0.05], [-0.56, -0.34, 0.045], [-0.76, -0.4, 0.045]])), ...[[-0.3, -0.16], [-0.66, -0.37], [-0.92, -0.45]].map(([x, y]) => en(boite(0.05, 0.08, 0.18, m), x, y, 0)), en(axeZ(0.03, 0.34), ...E0, 0), en(axeZ(0.02, 0.24), ...arm, 0)); P('Bras coudé GA038', bras);
  // support au bout du bras : l'axe vertical de la première couronne
  const Y = (o) => { const g = groupe(o); g.rotation.z = Math.PI / 2; return g; };
  const sup = groupe(...[-1, 1].map((s) => tole([[0.06, -0.06], [0.06, 0.06], [-0.2, 0.31], [-0.36, 0.31], [-0.42, 0.02], [-0.42, -0.06]], 0.025, s * 0.14, m)), en(boite(0.42, 0.03, 0.36, m), -0.24, -0.05, 0), en(Y(bague(-0.06, 0, 0.1, 0.2, M.acier)), -0.26, -0.07, 0), en(axeZ(0.025, 0.34), ...C0, 0)); P('Support et couronne du dessous GA051', sup);
  const el = groupe(en(Y(bague(-0.05, 0, 0.1, 0.21, M.sombre)), 0, -0.135, 0), en(boite(0.5, 0.04, 0.42, m), -0.03, -0.205, 0), en(boite(0.05, 0.46, 0.42, m), -0.28, 0.0, 0), en(barre(-0.2, 0.2, 0.05, M.noir), 0.02, -0.15, 0.25), en(barre(0.2, 0.32, 0.04, M.sombre), 0.02, -0.15, 0.25), en(bague(-0.05, 0, 0.12, 0.2, M.acier), -0.31, 0, 0)), ce = groupe(el); P('Structure en L et ses moteurs', ce);
  const gl = groupe(bague(-0.04, 0, 0.12, 0.2, M.sombre), en(boite(0.05, 1.15, 0.36, m), -0.07, 0.05, 0), ...[-1, 1].map((s) => en(boite(0.06, 1.15, 0.05, M.sombre), -0.11, 0.05, s * 0.16)), en(boite(0.06, 0.9, 0.18, M.rouge), -0.16, 0.15, 0)), cg = groupe(gl); P('Glissière GA046', cg);
  const H = verin({ L: 0.72, re: 0.045, rt: 0.022, m: M.noir }), B = verin({ L: 0.25, re: 0.045, rt: 0.022, m: M.noir }); P("Vérin d'aplomb DR-HBU4030", H, ); P('Vérin de levage DR-HBU5010', B);
  T((t) => {
    const p = phase(t, 20), a = -20 * RAD * (part(p, 0.02, 0.2) - part(p, 0.8, 0.98)), b = -22 * RAD * (part(p, 0.24, 0.36) - part(p, 0.4, 0.5)), y = 35 * RAD * (part(p, 0.52, 0.6) - part(p, 0.72, 0.79)), r = 70 * RAD * (part(p, 0.58, 0.67) - part(p, 0.68, 0.78)), sl = p < 0.5 ? 1 : -1;
    bras.rotation.z = a; const [ex, ey] = tourne(E0, a); sup.position.set(ex, ey, 0); sup.rotation.z = b;
    const pose = (c, q) => { const [x, yy] = tourne(q, b); c.position.set(ex + x, ey + yy, 0); c.rotation.z = b; };
    pose(ce, [-0.26, -0.07]); el.rotation.y = y; pose(cg, [-0.26, -0.07]); gl.rotation.set(0, y, 0); const f = new THREE.Vector3(-0.36, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), y); gl.position.copy(f); gl.quaternion.setFromEuler(new THREE.Euler(0, y, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), r));
    const [cx, cy] = tourne(C0, b), [ax, ay] = tourne(arm, a);
    tendre(H, [...U, 0], [ex + cx, ey + cy, 0], (p < 0.2 || (p > 0.24 && p < 0.38)) ? 1 : -1); tendre(B, [...D, 0], [ax, ay, 0], sl);
  });
}
const POSITIONNEURS = { stm, dr600, lp12 };
const VUES = { stm: [0.35, 0.3, 1], dr600: [0.9, 0.35, 0.9], lp12: [-0.45, 0.25, 1] };

/** Positionneur : deux vérins lèvent le bras, un vérin bascule la glissière (Diamec U6) ; type : 'stm', 'dr600' ou 'lp12' pour la construction des autres. */
export function positionneur({ P, T }, { type = null }) {
  if (POSITIONNEURS[type]) { POSITIONNEURS[type]({ P, T }); return; }
  P('Socle', en(boite(0.9, 0.06, 0.5, M.jaune), 0.05, -0.05, 0), en(boite(0.06, 0.24, 0.05, M.jaune), 0, 0.1, 0.17), en(boite(0.06, 0.24, 0.05, M.jaune), 0, 0.1, -0.17), en(boite(0.1, 0.1, 0.3, M.jaune), 0.35, 0.03, 0));
  const Lb = 1.1, bras = groupe(en(boite(Lb, 0.12, 0.05, M.jaune), Lb / 2, 0, 0.1), en(boite(Lb, 0.12, 0.05, M.jaune), Lb / 2, 0, -0.1), en(boite(0.05, 0.12, 0.2, M.jaune), 0.7, 0, 0)); P('Bras', en(bras, 0, 0.18, 0));
  const gl = groupe(en(boite(2.2, 0.07, 0.16, M.gris), 0.1, 0.09, 0), en(boite(0.3, 0.12, 0.2, M.jaune), 0.45, 0.19, 0), en(barre(-1.1, 1.3, 0.025, M.chrome), 0, 0.27, 0), en(boite(0.12, 0.14, 0.12, M.jaune), 0, 0.02, 0), en(boite(0.12, 0.14, 0.08, M.sombre), -0.42, 0.0, 0)); P('Glissière', gl);
  const V = [0.19, -0.19].map(() => verin({ L: 0.34, re: 0.04, rt: 0.018, m: M.noir })), B = verin({ L: 0.21, re: 0.036, rt: 0.016, m: M.noir }); P('Vérins de levage', ...V); P('Vérin de bascule', B);
  T((t) => { const p = phase(t, 14), a = (28 + 26 * (part(p, 0.02, 0.35) - part(p, 0.6, 0.95))) * RAD, s = p < 0.45 ? 1 : -1, i = (62 * (part(p, 0.15, 0.5) - part(p, 0.55, 0.9))) * RAD, si = p < 0.52 ? 1 : -1; bras.rotation.z = a; const at = (d, h) => [d * Math.cos(a) - h * Math.sin(a), 0.18 + d * Math.sin(a) + h * Math.cos(a)]; const [x, y] = at(Lb, 0); gl.position.set(x, y, 0); gl.rotation.z = i; [0.17, -0.17].forEach((z, k) => { const [bx, by] = at(0.62, -0.02); tendre(V[k], [0.38, 0.05, z], [bx, by, z], s); }); const [cx, cy] = at(0.42, 0.06), ex = -0.42, ey = 0.0, E = [x + ex * Math.cos(i) - ey * Math.sin(i), y + ex * Math.sin(i) + ey * Math.cos(i), 0]; tendre(B, [cx, cy, 0], E, si); });
}

positionneur.vue = (o) => VUES[o?.type] || [0.3, 0.3, 1];
