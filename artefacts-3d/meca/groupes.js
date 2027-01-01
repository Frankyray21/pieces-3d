// Groupes moteurs : moteur électrique et ses pompes, moteur diesel et ses pompes.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, en, engrenage, groupe, maille, ouvert, plaque, polaire, revol, roulement, teinter, tuyau, volume } from './outils.js';
import { boucle } from './chaine.js';
import { pompeAxiale, poserPompe } from './pompes.js';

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

groupeElectrique.hors = /^(Boîte à bornes|Pattes de)/;
groupeDiesel.vue = [0.3, 0.3, 1];
