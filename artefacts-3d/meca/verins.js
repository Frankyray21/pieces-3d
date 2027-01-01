// Vérins d'avance et actionneurs rotatifs.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, alimenter, bague, barre, boite, en, engrenage, groupe, huileSuivie, maille, ouvert, part, phase, polaire, revol, tuyau, verin, volume } from './outils.js';

/** type : 'corps' (le fût tire la table), 'double' (tige traversante fixe), 'tele' (deux étages). */
export function avance({ P, T }, { type = 'corps', tete: nomTete = 'Table et tête', m = M.rouge, fluide = null }) {
  const L = 2.6, y0 = 0.2, o = ouvert(-60, 100);
  const po = groupe(en(boite(L, 0.02, 0.36, m), 0, -0.16, 0)); for (const z of [-0.16, 0.16]) po.add(en(boite(L, 0.12, 0.018, m), 0, -0.1, z), en(boite(L, 0.022, 0.05, M.acier), 0, -0.03, z)); for (const x of [-L / 2, L / 2]) po.add(en(boite(0.03, 0.26, 0.36, m), x, -0.05, 0)); P('Glissière', po);
  const ch = groupe(en(boite(0.5, 0.025, 0.42, M.gris), 0, 0.09, 0)); for (const x of [-0.2, 0.2]) for (const s of [-1, 1]) { ch.add(en(boite(0.08, 0.13, 0.02, M.gris), x, 0.03, s * 0.2), en(boite(0.08, 0.02, 0.05, M.bronze), x, -0.008, s * 0.165), en(boite(0.08, 0.02, 0.05, M.bronze), x, -0.052, s * 0.165)); }
  ch.add(en(boite(0.3, 0.2, 0.26, m), 0, 0.2, 0), en(barre(-0.28, -0.12, 0.05, M.sombre), 0, y0 + 0.18, 0)); P(nomTete, ch);
  const ti = groupe(barre(-1.6, 1.6, 0.034, M.chrome)); for (const x of [-1.2, -0.3, 0.55]) ti.add(bague(x, x + 0.05, 0.03, 0.0365, M.bronze)); ti.add(en(boite(3, 0.002, 0.006, M.noir), 0, 0.034, 0)); const tg = en(groupe(ti), 0, y0, 0); P('Train de tiges', tg); void fluide;
  const yv = -0.09; let regler, C;
  if (type === 'corps') {
    const v = verin({ L: 1.15, re: 0.055, rt: 0.026, m: M.noir, Lt: 1.17, oeils: false }), g = groupe(v); g.rotation.y = Math.PI; const w = en(groupe(g), 0, yv, 0); C = 1.0;
    P("Vérin d'avance", w); P('Ancrage de la tige', en(boite(0.04, 0.1, 0.1, M.sombre), -1.27, yv, 0)); P('Attache du fût à la table', C && en(groupe(boite(0.05, 0.16, 0.08, M.gris)), 0, 0, 0));
    regler = (x, s) => { const D = x + 0.5 + 1.23; w.position.x = -1.25 + D - 0.03; v.regler(D, s); }; // la tige tient au mât, le fût avance avec la table
    ch.add(en(boite(0.04, 0.14, 0.06, M.sombre), 0.2, 0.0, 0));
  } else if (type === 'double') {
    const re = 0.06, ri = 0.05, rt = 0.024, f = groupe(revol([[-0.62, rt], [-0.62, re * 1.1], [-0.57, re * 1.1], [-0.57, re], [0.57, re], [0.57, re * 1.1], [0.62, re * 1.1], [0.62, rt], [0.55, rt], [0.55, ri], [-0.55, ri], [-0.55, rt]], M.noir, o)); C = 1.0;
    const fx = groupe(barre(-1.29, 1.29, rt, M.chrome), bague(-0.03, 0.03, 0, ri * 0.985, M.bronze), bague(-0.02, 0.02, ri * 0.9, ri * 0.998, M.noir)), a = volume(rt * 1.01, ri * 0.985, M.pression, o), b = volume(rt * 1.01, ri * 0.985, M.retour, o);
    f.add(alimenter(a, [[-0.53, -0.18, 0.08], [-0.53, -0.1, 0.05], [-0.53, -0.036, 0]], 0.014, 1.6), alimenter(b, [[0.53, -0.18, 0.08], [0.53, -0.1, 0.05], [0.53, -0.036, 0]], 0.014, 1.6)); P('Fût mobile', en(groupe(f), 0, yv, 0)); P('Tige traversante et piston fixes', en(fx, 0, yv, 0)); P('Huile', en(groupe(a, b), 0, yv, 0)); ch.add(en(boite(0.05, 0.16, 0.08, M.sombre), 0, 0.0, 0));
    regler = (x, s) => { const q = x * 0.5; f.position.x = q; a.regler(q - 0.55, -0.03, s > 0 ? M.retour : M.pression); b.regler(0.03, q + 0.55, s > 0 ? M.pression : M.retour); return q; }; C = 1.0;
  } else {
    const r = [[0.026, 0.0], [0.047, 0.04], [0.07, 0.062]], fx = groupe(barre(-1.29, 0.0, r[0][0], M.chrome), bague(-0.03, 0.03, 0, 0.0392, M.bronze)), mi = groupe(revol([[-0.62, 0.0265], [-0.62, 0.047], [0.62, 0.047], [0.62, 0], [0.58, 0], [0.58, 0.04], [-0.58, 0.04], [-0.58, 0.0265]], M.gris, o), bague(-0.62, -0.57, 0.047, 0.0612, M.bronze, o)), ex = groupe(revol([[-0.62, 0.0475], [-0.62, 0.07], [0.62, 0.07], [0.62, 0], [0.585, 0], [0.585, 0.062], [-0.585, 0.062], [-0.585, 0.0475]], M.noir, o));
    const a = volume(0.0265, 0.0395, M.pression, o), b = volume(0, 0.0395, M.retour, o), c = volume(0.0475, 0.0615, M.pression, o);
    fx.add(alimenter(b, [[-1.29, 0, 0], [-0.7, 0, 0], [0.04, 0, 0]], 0.012, 0.9)); P('Tige fixe et piston', en(fx, 0, yv, 0)); P('Étage intermédiaire', en(groupe(mi), 0, yv, 0)); P('Fût extérieur', en(groupe(ex), 0, yv, 0)); P('Huile', en(groupe(a, b, c), 0, yv, 0)); ch.add(en(boite(0.05, 0.16, 0.08, M.sombre), 0, 0.0, 0));
    fx.position.x = -0.35; regler = (x, s) => { const q1 = -0.35 + part(x, -0.75, 0.05) * 0.52 , q2 = part(x, 0.05, 0.75) * 0.0; void q2; mi.position.x = q1 + 0.0; const qe = q1 + 0.0 + part(x, 0.0, 0.75) * 0.5 ; ex.position.x = qe; b.regler(-0.32, q1 + 0.58, s > 0 ? M.pression : M.retour); a.regler(q1 - 0.58, -0.38, s > 0 ? M.retour : M.pression); c.regler(qe - 0.585, q1 - 0.62, s > 0 ? M.retour : M.pression); return qe; };
  }
  let av = 0;
  T((t) => { const p = phase(t, 12), x = (-0.75 + 1.5 * (part(p, 0.03, 0.55) - part(p, 0.62, 0.95))) * (type === 'corps' ? 0.6 : 1), s = p < 0.58 ? 1 : -1, q = regler(x, s) ?? x; ch.position.x = q; tg.position.x = q; av = 6 * (Math.floor(t / 12) + part(p, 0, 0.6)) * TAU; ti.rotation.x = av; });
}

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

avance.vue = [0.15, 0.45, 1];
