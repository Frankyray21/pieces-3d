// Mandrin, serre-tiges et porte-tige.
import { M, RAD, TAU, alimenter, bague, barre, boite, cercle, en, groupe, ouvert, part, phase, plaque, polaire, ressort, revol, volume } from './outils.js';

const O = ouvert(-25, 110);

/** Dix-huit ressorts serrent neuf mors par un cône de 12,5° ; l'huile comprime les ressorts et desserre. */
export function mandrin({ P, T }, { tourne = true, m = M.rouge, nRes = 18, nMors = 9 }) {
  const tg = Math.tan(12.5 * RAD), c = 0.05, rt = 0.045, ro = (x) => 0.075 + x * tg;
  const Q = (n, ...o) => { const g = groupe(...o); P(n, g); return g; };
  Q('Corps du mandrin', revol([[-0.27, rt + 0.008], [-0.27, 0.165], [0.2, 0.165], [0.2, rt + 0.012], [0.178, rt + 0.012], [0.178, 0.148], [-0.25, 0.148], [-0.25, rt + 0.008]], m, O));
  const bol = groupe(revol([[-0.112, ro(-0.112)], [-0.112, 0.146], [-0.09, 0.146], [-0.09, 0.118], [0.112, 0.118], [0.112, ro(0.112)]], M.gris, O)); Q('Bol conique', bol);
  const res = []; const gr = groupe(); for (let i = 0; i < nRes; i++) { const a = (i / nRes) * TAU, s = ressort(0.0115, 0.0026, 7); const w = en(groupe(s), -0.25, ...polaire(0.122, a)); gr.add(w); res.push(s); } Q(`${nRes} ressorts de serrage`, gr);
  const mors = groupe(), J = []; for (let i = 0; i < nMors; i++) {
    const a = 45 * RAD + (i * TAU) / nMors, d = 33 * RAD, o = { a0: a - d / 2, da: d, coupe: M.acier }, w = groupe(revol([[-0.105, rt + 0.0025], [0.105, rt + 0.0025], [0.105, ro(0.105) - 0.0006], [-0.105, ro(-0.105) - 0.0006]], M.acier, o));
    for (const x of [-0.07, 0, 0.07]) w.add(bague(x - 0.026, x + 0.026, rt, rt + 0.006, M.carbure, { a0: a - 0.4 * d, da: 0.8 * d, coupe: M.carbure }));
    mors.add(w); J.push([w, a]);
  } Q(`${nMors} mors à plaquettes de carbure`, mors);
  const pis = groupe(revol([[0, 0.1], [0, 0.1465], [0.016, 0.1465], [0.016, 0.1]], M.bronze, O)); Q('Piston annulaire', pis);
  const hu = volume(0.1, 0.1465, M.pression, O); Q("Chambre d'huile", hu, alimenter(hu, [[0.166, 0.34, 0.02], [0.166, 0.24, 0.01], [0.166, 0.125, 0]], 0.014, 9));
  const tige = groupe(revol([[-0.75, 0.034], [-0.75, rt - 0.0006], [0.75, rt - 0.0006], [0.75, 0.034]], M.chrome), bague(-0.31, -0.29, 0.036, rt, M.bronze), bague(0.4, 0.42, 0.036, rt, M.bronze)); for (const x of [-0.5, 0.55]) tige.add(en(boite(0.12, 0.002, 0.008, M.noir), x, rt, 0)); P('Tige de forage', tige);
  T((t) => {
    const Tc = 9, p = phase(t, Tc), k = Math.floor(t / Tc), u = part(p, 0.42, 0.5) - part(p, 0.86, 0.94), d = 0.052 * u; // u = 1 : ouvert
    bol.position.x = -d; pis.position.x = 0.112 - d; hu.regler(0.128 - d, 0.178, p > 0.4 && p < 0.86 ? M.pression : M.retour); hu.visible = u > 0.01 || true;
    for (const s of res) s.scale.x = 0.25 - 0.112 - d;
    for (const [w, a] of J) { const [y, z] = polaire(d * tg, a); w.position.y = y; w.position.z = z; }
    tige.position.x = -0.16 + 0.32 * part(p, 0.52, 0.84) * 1 - 0.32 * 0; if (p > 0.94 || p < 0.42) tige.position.x = p < 0.42 ? -0.16 : 0.16; if (p > 0.94) tige.position.x = 0.16 - 0.32 * part(p, 0.94, 1);
    if (tourne) { const a = 9 * (k + part(p, 0.02, 0.4)); mors.rotation.x = a; tige.rotation.x = a; } // le corps coupé reste ouvert vers l'œil
  });
}

/** Porte-tige : l'azote pousse le coin et serre, l'huile le recule et ouvre. */
export function porteTige({ P, T }, {}) {
  const rt = 0.06; // la tige suit X, les mors serrent en Y
  P('Corps', plaque([[-0.3, -0.13], [0.3, -0.13], [0.3, 0.13], [-0.3, 0.13]], -0.12, -0.1, M.jaune, [cercle(0.085)]), en(boite(0.22, 0.6, 0.02, M.jaune), 0, 0, -0.14), en(boite(0.22, 0.02, 0.27, M.jaune), 0, 0.3, 0), en(boite(0.22, 0.02, 0.27, M.jaune), 0, -0.3, 0));
  const pr = (s, y0, y1, w0, w1) => plaque([[s * y0, -w0], [s * y0, w0], [s * y1, w1], [s * y1, -w1]], -0.08, 0.08, M.acier);
  const J = [1, -1].map((s) => { const g = groupe(pr(s, rt + 0.006, 0.17, 0.05, 0.075)); for (const x of [-0.05, 0, 0.05]) g.add(en(boite(0.03, 0.012, 0.07, M.carbure), x, s * (rt + 0.004), 0)); return g; }); P('Mors', ...J);
  // coins : glissent en Z derrière le mors ; leur pente pousse le mors
  const coin = [1, -1].map((s) => plaque([[s * 0.172, -0.1], [s * 0.288, -0.1], [s * 0.288, 0.1], [s * 0.212, 0.1]], -0.07, 0.07, M.bronze));
  J.forEach((g, i) => { const s = i ? -1 : 1; g.add(plaque([[s * 0.16, -0.08], [s * 0.172, -0.1], [s * 0.212, 0.1], [s * 0.16, 0.1]], -0.07, 0.07, M.sombre)); });
  const cg = groupe(...coin); P('Coins', cg);
  const cy = [1, -1].map((s) => { const g = groupe(), o = ouvert(-60, 100); const c = groupe(bague(0, 0.36, 0.045, 0.054, M.gris, o), bague(0.35, 0.365, 0, 0.054, M.gris, o), bague(-0.01, 0.01, 0.016, 0.054, M.gris, o)); const p = groupe(bague(0, 0.022, 0, 0.044, M.bronze), barre(-0.26, 0.0, 0.015, M.chrome)); const az = volume(0, 0.044, M.azote, o), hu = volume(0.0155, 0.044, M.pression, o); g.add(c, p, az, hu, alimenter(hu, [[0.022, s * 0.2, 0], [0.022, s * 0.12, 0], [0.022, s * 0.03, 0]], 0.012, 6)); g.rotation.y = -Math.PI / 2; g.position.set(0, s * 0.235, 0.24); return { g, p, az, hu }; });
  P("Vérins : gaz d'un côté, huile de l'autre", ...cy.map((c) => c.g));
  const tige = groupe(barre(-0.7, 0.7, rt, M.chrome), bague(-0.2, -0.19, rt * 0.98, rt * 1.01, M.noir), bague(0.3, 0.31, rt * 0.98, rt * 1.01, M.noir)); P('Tige de forage', tige);
  T((t) => { const p = phase(t, 7), u = part(p, 0.35, 0.45) - part(p, 0.85, 0.95), dz = 0.07 * u, dy = dz * 0.2; cg.position.z = dz; J[0].position.y = dy; J[1].position.y = -dy; tige.position.x = -0.2 + 0.4 * part(p, 0.47, 0.83) - 0.4 * part(p, 0.95, 1) * 1; for (const c of cy) { const x = 0.12 + dz; c.p.position.x = x; c.az.regler(x + 0.022, 0.35); c.hu.regler(0.01, x, u > 0.02 ? M.pression : M.retour); } });
}

mandrin.vue = [0.3, 0.45, 1];
