// Actionneurs rotatifs : à hélices et à crémaillères.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, alimenter, bague, barre, boite, en, engrenage, groupe, huileSuivie, maille, ouvert, polaire, revol, tuyau, volume } from './outils.js';

/** Actionneur rotatif : piston hélicoïdal ou deux crémaillères. */
export function actionneur({ P, T }, { type = 'helice', charge = 'Bras' }) {
  if (type === 'helice') {
    const hel = (r, f, n, pas, x0, x1, m, s = 1) => groupe(...Array.from({ length: n }, (_, j) => { const pts = []; for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40; pts.push([x, ...polaire(r, s * (x / pas) * TAU + (j / n) * TAU)]); } return tuyau(pts, f, m); }));
    const pas = 0.6, o = ouvert(-40, 110); P('Corps', revol([[-0.4, 0.05], [-0.4, 0.17], [0.4, 0.17], [0.4, 0.05], [0.375, 0.05], [0.375, 0.145], [-0.375, 0.145], [-0.375, 0.05]], M.rouge, o)); P('Couronne hélicoïdale fixe', bague(0.0, 0.12, 0.128, 0.146, M.sombre, o));
    const ar = groupe(barre(-0.56, 0.5, 0.047, M.acier), hel(0.049, 0.009, 7, pas, -0.3, 0.3, M.acier, -1)); const br = groupe(en(boite(0.05, 0.62, 0.12, M.jaune), -0.52, 0.26, 0), en(barre(-0.75, -0.3, 0.05, M.chrome), 0, 0.56, 0)); ar.add(br); P(`Arbre et ${charge.toLowerCase()}`, ar);
    const pi = groupe(revol([[-0.14, 0.062], [-0.14, 0.144], [-0.09, 0.144], [-0.09, 0.115], [0.2, 0.115], [0.2, 0.062]], M.bronze, ouvert(-40, 60)), hel(0.117, 0.009, 12, pas, -0.08, 0.2, M.bronze, 1), bague(-0.125, -0.105, 0.13, 0.1448, M.noir)); P('Piston hélicoïdal', pi);
    const a = volume(0.06, 0.143, M.pression, o), b = volume(0.06, 0.143, M.retour, { ...o }); P('Huile', a, b, ...(huileSuivie() ? [[a, -0.35], [b, 0.35]].map(([v, x]) => alimenter(v, [[x, 0.42, 0], [x, 0.28, 0], [x, 0.11, 0]], 0.02, 5)) : []));
    T((t) => { const w = 0.6, x = 0.13 * Math.sin(t * w), s = Math.cos(t * w) > 0; pi.position.x = x; pi.rotation.x = (-x / pas) * TAU; ar.rotation.x = (-2 * x / pas) * TAU; a.regler(-0.375, -0.14 + x, s ? M.pression : M.retour); b.regler(0.2 + x, 0.375, s ? M.retour : M.pression); });
    return;
  }
  const z = 24, mo = 0.0125, rp = (z * mo) / 2, Z = (o) => { const g = groupe(o); g.rotation.y = -Math.PI / 2; return g; }, o = ouvert(-70, 110);
  const pg = engrenage(z, mo, -0.05, 0.05, 0.04), ax = groupe(pg, barre(-0.12, 0.16, 0.042, M.chrome), en(boite(0.02, 0.5, 0.09, M.jaune), 0.14, 0.2, 0)); P('Pignon, arbre et support du mât', Z(ax));
  const J = [1, -1].map((s) => { const y = s * (rp + 0.045), pas = Math.PI * mo, g = groupe(); const pts = [[-0.36, 0.04], [0.36, 0.04], [0.36, 0.0]]; const nb = 19, x0 = -(nb * pas) / 2; for (let i = nb; i >= 0; i--) { const c = x0 + i * pas; for (const [f, h] of [[0.29, 0.0], [0.13, -0.024], [-0.13, -0.024], [-0.29, 0.0]]) pts.push([c + f * pas, h]); } pts.push([-0.36, 0]); const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, s * (b - 0.0)))), ge = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035); const cr = maille(ge, M.acier); cr.position.y = -s * 0.033 + s * 0.015; g.add(cr, bague(0.36, 0.4, 0, 0.049, M.bronze), bague(-0.4, -0.36, 0, 0.049, M.bronze)); const w = en(groupe(g), 0, y, 0), a = volume(0, 0.049, M.pression, o), b = volume(0, 0.049, M.retour, o); const cy = groupe(...[-1, 1].map((q) => revol([[q * 0.3, 0.05], [q * 0.3, 0.062], [q * 0.72, 0.062], [q * 0.72, 0], [q * 0.7, 0], [q * 0.7, 0.05]], M.gris, o))); return { s, g, w, a, b, cy: en(cy, 0, y, 0), hu: en(groupe(a, b, alimenter(a, [[-0.67, s * 0.24, 0], [-0.67, s * 0.13, 0], [-0.67, s * 0.02, 0]], 0.015, 3), alimenter(b, [[0.67, s * 0.24, 0], [0.67, s * 0.13, 0], [0.67, s * 0.02, 0]], 0.015, 3)), 0, y, 0) }; });
  P('Crémaillères', ...J.map((j) => j.w)); P('Cylindres', ...J.map((j) => j.cy)); P('Huile', ...J.map((j) => j.hu));
  T((t) => { const w = 0.5, x = 0.24 * Math.sin(t * w), av = Math.cos(t * w) > 0; for (const j of J) { const q = -j.s * x; j.g.position.x = q; const d = -j.s * (av ? 1 : -1) > 0; j.a.regler(-0.7, -0.4 + q, d ? M.pression : M.retour); j.b.regler(0.4 + q, 0.7, d ? M.retour : M.pression); } ax.rotation.x = -x / rp + 0; });
}
