// Pompe à eau à trois plongeurs et surcompresseur d'air.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, en, exemplaires, flux, grainsDe, groupe, huileSuivie, maille, ouvert, plaque, polaire, revol, teinter, tuyau, volume } from './outils.js';
import { boucle } from './chaine.js';
import { moteurOrbital, poserOrbital } from './moteurs.js';

/** cyl : [{ x, a (inclinaison), dec (déphasage) }] ; r : manivelle, l : bielle, al : rayon du piston. */
function embiellage(cyl, { r, l, al, m = M.gris, coupe = ouvert(-5, 185) }) {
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

triplex.vue = [-0.8, 0.55, 0.75];
surcompresseur.vue = [0.5, 0.3, 1];
