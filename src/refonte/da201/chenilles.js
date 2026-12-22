// P03 : les deux chenilles PT50. Cotes relevées sur la photo de côté (échelle : 36 pas de chaîne et tiges de 5 pi).
import { THREE, S, M, at, fus, serie, conge, rect, tole, bte, cyl, barre, boulon, soud, LETTRES, cercle, croute, bruit, deco } from './outils.js';

export const VOIE = 0.56;                     // axe de chaque chenille
const XB = -0.757, XR = 0.763, YC = 0.31;     // barbotin, roue folle
const RP = 0.235, LARG = 0.3, N = 36;         // rayon primitif, largeur des patins, pas
const LIG = XR - XB, PER = 2 * LIG + 2 * Math.PI * RP, PAS = PER / N;

/** Point de la ligne des axes de la chaîne à l'abscisse s (du bas arrière vers l'avant, puis le tour). */
function chaine(s) {
  s = ((s % PER) + PER) % PER;
  if (s < LIG) return [XB + s, YC - RP];
  s -= LIG;
  if (s < Math.PI * RP) { const a = -Math.PI / 2 + s / RP; return [XR + Math.cos(a) * RP, YC + Math.sin(a) * RP]; }
  s -= Math.PI * RP;
  if (s < LIG) { const t = s / LIG; return [XR - s, YC + RP - 0.018 * Math.sin(Math.PI * t) ** 2]; }   // léger mou du brin du haut
  const a = Math.PI / 2 + (s - LIG) / RP;
  return [XB + Math.cos(a) * RP, YC + Math.sin(a) * RP];
}
/** Pose du maillon i : milieu et angle ; l'axe Y local pointe vers l'extérieur. */
function pose(i, z) {
  const a = chaine((i + 0.3) * PAS), b = chaine((i + 1.3) * PAS);
  return [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI]];
}

export const P03 = (api) => {
  const usé = (o, h = 0.1) => { o.traverse((c) => { if (c.isMesh) { c.userData.usureProfil = { graisse: 0.15, frotte: 1 }; c.userData.hautUsure = h; } }); return o; };
  // --- patin à trois arêtes ; sa lèvre arrière passe sous le patin voisin et ferme le jour dans les courbes
  const p = PAS;
  const prof = [
    [-p / 2 - 0.036, 0.034], [-p / 2 - 0.004, 0.034], [-p / 2 + 0.006, 0.043], [p / 2 - 0.004, 0.043], [p / 2 - 0.004, 0.052], [p / 2 - 0.012, 0.067], [p / 2 - 0.021, 0.067], [p / 2 - 0.026, 0.053],
    [0.012, 0.053], [0.005, 0.066], [-0.005, 0.066], [-0.012, 0.053], [-p / 2 + 0.024, 0.053], [-p / 2 + 0.018, 0.067], [-p / 2 + 0.008, 0.067], [-p / 2 + 0.002, 0.053], [-p / 2 - 0.006, 0.0425], [-p / 2 - 0.036, 0.0425],
  ];
  const patin = usé(fus(S.extrude(prof, LARG, M('patin'))));
  const maitre = usé(fus(S.extrude(prof, LARG, M('patin')), bte(-0.03, 0.05, -0.1, 0.03, 0.062, 0.1, 'patin', 0.003)));
  const vis = usé(fus(...[-0.032, 0.032].flatMap((x) => [-0.075, -0.045, 0.045, 0.075].map((z) => S.cyl(0.0095, 0.009, M('darkSteel'), { seg: 6, pos: [x, 0.0575, z] })))));
  // --- maillons : deux flasques en S, bague et axe
  const flasque = conge([[-p / 2 - 0.022, -0.024], [-p / 2 + 0.03, -0.024], [0, -0.03], [p / 2 - 0.02, -0.03], [p / 2 + 0.02, -0.022], [p / 2 + 0.022, 0.02], [p / 2 - 0.012, 0.043], [-p / 2 + 0.01, 0.043], [-p / 2 - 0.022, 0.02]], 0.012, 2);
  const maillon = fus(
    ...[-1, 1].map((s) => at(S.extrude(flasque, 0.02, M('maillon'), { holes: [cercle(-0.024, 0.008, 0.012, 9), cercle(0.024, 0.008, 0.012, 9)] }), [0, 0, s * 0.052])),
    cyl(0.021, 0.084, 'maillon', 'z', [-p / 2, 0, 0], { seg: 14 }),
    cyl(0.0135, 0.15, 'maillon', 'z', [-p / 2, 0, 0], { seg: 12 }),
    ...[-1, 1].map((s) => cyl(0.019, 0.012, 'maillon', 'z', [-p / 2, 0, s * 0.066], { seg: 14 })),
  );

  for (const s of [1, -1]) {
    const z0 = s * VOIE, ext = (e) => (pos) => [0, 0, s * e];
    // chaîne
    const ch = fus(...Array.from({ length: N }, (_, i) => { const [q, r] = pose(i, z0); const g = maillon.clone(); return at(g, q, r); }));
    // boue tassée sur le bord des patins du bas, au pied des maillons
    const zb = (v) => z0 + s * (0.071 + 0.07 * v), sol = croute((u, v) => ({ p: [XB + 0.02 + u * (LIG - 0.04), YC - RP - 0.034, zb(v)], n: [0, 1, 0] }), 190, 9, (u, v) => { const k = bruit(u * 34 + s * 7, v * 3.1 + 2) + 0.2 * (1 - v) + 0.5 * bruit(u * 9 + s, 3.3) - 0.87; return k > 0 ? 0.0008 + Math.min(k * 0.09, 0.021) * (0.6 + 0.6 * bruit(u * 130, v * 9)) : 0; });
    api.part(16, usé(fus(ch, sol)), [0, 0.0, s * 0.35]);
    for (let i = 0; i < N; i++) {
      const [q, r] = pose(i, z0);
      const c = [(q[0] - 0) * 0.35, (q[1] - YC) * 1.1, s * 0.35];
      api.part(i === N - 1 ? 19 : 17, at(new THREE.Group().add((i === N - 1 ? maitre : patin).clone()), q, r), c);
      if (i < N - 1) api.part(18, at(new THREE.Group().add(vis.clone()), q, r), c.map((v, k) => (k < 2 ? v * 1.35 : v)), { noLabel: i > 0 });
    }
    // --- barbotin, réducteur et moteur
    const couronne = S.gear(0.212, 0.243, 23, 0.034, M('barbotin'), { axis: 'z', hole: 0.088 });
    api.part(13, at(fus(couronne, S.ring(0.2, 0.088, 0.044, M('barbotin'), { axis: 'z', seg: 48 }), S.ring(0.205, 0.192, 0.052, M('barbotin'), { axis: 'z', seg: 48 })), [XB, YC, z0]), [-0.55, 0, s * 0.5]);
    const zf = z0 + s * 0.026;
    const anneau = (n, R, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * 2 * Math.PI; return [XB + Math.cos(a) * R, YC + Math.sin(a) * R, zf]; });
    const rot = s > 0 ? [Math.PI / 2, 0, 0] : [-Math.PI / 2, 0, 0];
    const tete = fus(S.bolt(0.0127, 0.03, M('darkSteel')));
    serie(api, 14, tete, anneau(18, 0.152).map(([x, y, z]) => [[x, y, z + s * 0.002], rot]), ext(1.05));
    serie(api, 15, fus(S.washer(0.0145, 0.0068, 0.0025, M('zinc'))), anneau(18, 0.152).map((q) => [q, rot]), ext(0.95));
    const col = (r, a, b, m = 'barbotin', seg = 40) => cyl(r, Math.abs(b - a), m, 'z', [XB, YC, z0 + s * (a + b) / 2], { seg });
    const chapeau = S.gear(0.103, 0.114, 12, 0.03, M('moyeu'), { axis: 'z', pos: [XB, YC, z0 + s * 0.118] });
    api.part(10, fus(
      col(0.1, -0.02, 0.1, 'moyeu'), chapeau, col(0.1, 0.133, 0.139, 'moyeu'), col(0.05, 0.139, 0.146, 'moyeu'), col(0.026, 0.146, 0.156, 'darkSteel', 6),
      at(S.torus(0.09, 0.003, M('moyeu'), { axis: 'z' }), [XB, YC, z0 + s * 0.14]), at(S.torus(0.057, 0.0025, M('moyeu'), { axis: 'z' }), [XB, YC, z0 + s * 0.14]), at(fonteMoyeu(), [XB, YC, z0 + s * 0.1394], [0, s > 0 ? 0 : Math.PI, 0.6]),
      col(0.13, -0.16, -0.03), col(0.085, -0.25, -0.16, 'blackCast'), bte(XB - 0.07, YC - 0.07, z0 - s * 0.25, XB + 0.07, YC + 0.07, z0 - s * 0.3, 'blackCast', 0.008),
      ...[-0.035, 0.035].map((dx) => cyl(0.016, 0.05, 'zinc', 'y', [XB + dx, YC + 0.09, z0 - s * 0.275], { seg: 6 })),
    ), [-0.35, 0, s * 0.8]);
    serie(api, 11, fus(S.bolt(0.0095, 0.024, M('zinc'))), anneau(20, 0.119, 0.08).map(([x, y]) => [[x, y, z0 + s * 0.028], rot]), ext(1.25));
    serie(api, 12, fus(S.washer(0.0108, 0.005, 0.002, M('zinc'))), anneau(20, 0.119, 0.08).map(([x, y]) => [[x, y, z0 + s * 0.026], rot]), ext(1.15));

    // --- cadre : longeron, nez de protection, capot arrondi, montant arrière
    const zi = z0 - s * 0.1, ze = z0 + s * 0.1, zz = (d) => ze + s * d;
    const lon = conge([[-0.56, 0.146], [0.572, 0.146], [0.59, 0.062, 0.02], [0.813, 0.062, 0.02], [0.869, 0.137], [0.879, 0.262], [-0.486, 0.254]], 0.006);
    const capotProf = conge([[ze, 0.262], [ze, 0.325, 0.09], [ze - s * 0.075, 0.45, 0.07], [zi + s * 0.03, 0.455, 0.04], [zi, 0.4], [zi, 0.262]], 0, 8);
    const capot = tole('zy', capotProf, 0.13, 0.62, 'cadreChenille');
    const cran = [[0, 0]];
    for (let i = 0; i < 8; i++) cran.push([0.0 + i * 0.034, i ? 0.028 : 0.05], [0.017 + i * 0.034, i === 7 ? 0.05 : 0.046]);
    cran.push([0.272, 0.05], [0.272, 0]);
    const marche = S.extrude(cran, 0.012, M('cadreChenille'));
    const lettres = [];
    let lx = s > 0 ? 0.06 : 0.27;
    for (const c of 'MRI') {
      const L = LETTRES[c], h = 0.055, k = s > 0 ? 1 : -1;
      const o = S.extrude(L.c.map(([x, y]) => [x * h, y * h]), 0.007, M('cadreChenille'), { holes: L.t ? [L.t.map(([x, y]) => [x * h, y * h])] : [] });
      o.rotation.y = s > 0 ? 0 : Math.PI; o.position.set(lx, 0.172, zz(0.0035)); lettres.push(o);
      lx += k * (L.l * h + 0.012);
    }
    // boue séchée en épaisseur : dos du capot, dessus du longeron entre le montant et le capot, pied de la fourche
    const dos = []; { const P = capotProf, l = [0]; for (let i = 1; i < P.length; i++) l.push(l[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const a = 0.09, b = 0.31; dos.push(croute((u, v) => { const q = a + (b - a) * v; let i = 1; while (i < P.length - 1 && l[i] < q) i++; const f = (q - l[i - 1]) / (l[i] - l[i - 1] || 1), dz = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], L = Math.hypot(dz, dy) || 1; return { p: [-0.172 + u * 0.604, P[i - 1][1] + dy * f, P[i - 1][0] + dz * f], n: [0, Math.abs(dz) / L, (s * Math.abs(dy)) / L] }; }, 110, 36, (u, v) => { const k = bruit(u * 15 + s * 3, v * 5.2) * 0.75 + bruit(u * 44, v * 14 + s) * 0.25 + 0.2 * Math.min(1, v * 1.5) - 0.735; return k > 0 ? 0.0005 + Math.min(0.0115, k * 0.065) * (0.5 + bruit(u * 90, v * 27)) : 0; })); }
    const tas = (x0, x1, h, g) => croute((u, v) => ({ p: [x0 + (x1 - x0) * u, 0.2555, zi + s * 0.012 + s * 0.176 * v], n: [0, 1, 0] }), Math.round((x1 - x0) / 0.006), 26, (u, v) => { const x = x0 + (x1 - x0) * u, c = 0.55 + 0.45 * Math.max(1 - Math.min(u, 1 - u) * 5, Math.abs(v - 0.5)), k = bruit(x * 21 + g, v * 3.7 + g) * 0.6 + bruit(x * 62, v * 11 + g) * 0.4; return k * c > 0.2 ? h * c * (0.25 + 1.1 * (k - 0.2)) : 0; });
    dos.push(tas(-0.388, -0.182, 0.055, 1.3 + s), tas(-0.5, -0.434, 0.03, 4.1 + s), tas(0.446, 0.7, 0.028, 7.7 + s));
    const cadre = fus(
      ...dos,
      tole('xy', lon, z0 + s * 0.093, 0.014, 'cadreChenille'), tole('xy', lon, z0 - s * 0.093, 0.014, 'cadreChenille'),
      bte(-0.53, 0.215, zi + s * 0.01, 0.86, 0.258, ze - s * 0.01, 'cadreChenille'),
      bte(0.6, 0.07, ze - s * 0.03, 0.8, 0.14, ze + s * 0.004, 'cadreChenille', 0.01),
      capot, ...lettres, bte(0.055, 0.163, ze, 0.27, 0.168, zz(0.007), 'cadreChenille'),
      at(marche, [0.055, 0.318, zz(0.042)]), bte(0.055, 0.316, ze - s * 0.02, 0.327, 0.324, zz(0.042), 'cadreChenille'),
      bte(0.055, 0.318, ze - s * 0.02, 0.063, 0.366, zz(0.042), 'cadreChenille'), bte(0.319, 0.318, ze - s * 0.02, 0.327, 0.366, zz(0.042), 'cadreChenille'),
      bte(-0.43, 0.25, zi + s * 0.02, -0.392, 0.47, ze - s * 0.02, 'cadreChenille', 0.004),
      bte(-0.44, 0.465, zi, -0.382, 0.482, ze, 'cadreChenille', 0.004),
      soud([[-0.18, 0.262, zz(0.002)], [0.44, 0.262, zz(0.002)]], 0.008, 'cadreChenille'),
      // attaches au châssis
      ...[-0.36, 0.36].map((x) => bte(x - 0.06, 0.29, zi, x + 0.06, 0.42, z0 - s * 0.2, 'cadreChenille', 0.006)),
    );
    api.part(s > 0 ? 1 : 2, cadre, [0, 0, s * 0.62]);
    api.part(8, at(fus(S.plate(0.14, 0.09, 0.006, M('cadreChenille'), { r: 0.006 })), [0.25, 0.462, z0 - s * 0.01]), [0, 0.35, s * 0.62]);
    serie(api, 9, fus(boulon(0.0127, 0.03, 'y', [0, 0, 0], 'darkSteel')), [[0.215, 0.465, z0 - s * 0.01], [0.285, 0.465, z0 - s * 0.01]], [0, 0.45, s * 0.62]);

    // --- roue folle, fourche, tendeur
    api.part(20, fus(
      S.lathe([[0.04, -0.034], [0.196, -0.034], [0.206, -0.028], [0.206, -0.02], [0.216, -0.016], [0.216, 0.016], [0.206, 0.02], [0.206, 0.028], [0.196, 0.034], [0.186, 0.034], [0.172, 0.016], [0.08, 0.016], [0.066, 0.036], [0.04, 0.036]], M('barbotin'), { axis: 'z', seg: 56, pos: [XR, YC, z0] }),
      cyl(0.034, 0.2, 'darkSteel', 'z', [XR, YC, z0]),
      ...[-1, 1].map((k) => fus(
        bte(XR - 0.055, YC - 0.055, z0 + k * 0.05, XR + 0.055, YC + 0.045, z0 + k * 0.098, 'barbotin', 0.012),
        tole('xy', conge([[0.44, 0.335], [0.52, 0.3], [0.7, 0.29], [0.72, 0.33], [0.54, 0.345], [0.46, 0.385]], 0.01), z0 + k * 0.075, 0.028, 'barbotin'),
        boulons2([[XR - 0.035, YC + 0.045, z0 + k * 0.075], [XR + 0.035, YC + 0.045, z0 + k * 0.075]]),
        cyl(0.028, 0.012, 'darkSteel', 'z', [XR, YC - 0.005, z0 + k * 0.103]),
      )),
      bte(0.42, 0.28, z0 - 0.09, 0.46, 0.39, z0 + 0.09, 'barbotin', 0.008),
    ), [0.45, 0, s * 0.62]);
    api.part(21, fus(cyl(0.042, 0.2, 'cadreChenille', 'x', [-0.02, 0.34, z0]), cyl(0.024, 0.12, 'chrome', 'x', [0.13, 0.34, z0]), S.ring(0.055, 0.025, 0.02, M('cadreChenille'), { axis: 'x', pos: [0.085, 0.34, z0] }), bte(-0.14, 0.29, z0 - 0.055, -0.12, 0.39, z0 + 0.055, 'cadreChenille')), [0, 0.55, s * 0.62]);
    serie(api, 22, fus(boulon(0.0127, 0.035, 'x', [0, 0, 0], 'zinc')).rotateY(Math.PI), [[-0.143, 0.34, z0 - 0.04], [-0.143, 0.34, z0 + 0.04]], [-0.15, 0.55, s * 0.62]);
    serie(api, 23, fus(S.washer(0.0145, 0.0068, 0.0025, M('zinc'), { axis: 'x' })), [[-0.1415, 0.34, z0 - 0.04], [-0.1415, 0.34, z0 + 0.04]], [-0.1, 0.55, s * 0.62]);
    api.part(24, fus(S.spring(0.05, 0.011, 0.23, 7, M('darkSteel'), { axis: 'x', pos: [0.31, 0.34, z0] }), cyl(0.02, 0.3, 'darkSteel', 'x', [0.31, 0.34, z0]), cyl(0.058, 0.014, 'darkSteel', 'x', [0.19, 0.34, z0]), cyl(0.058, 0.014, 'darkSteel', 'x', [0.428, 0.34, z0])), [0.15, 0.55, s * 0.62]);

    // --- galets du bas
    const galet = fus(
      S.lathe([[0.018, -0.075], [0.04, -0.075], [0.062, -0.07], [0.062, -0.061], [0.05, -0.058], [0.05, -0.036], [0.062, -0.033], [0.062, -0.026], [0.042, -0.02], [0.042, 0.02], [0.062, 0.026], [0.062, 0.033], [0.05, 0.036], [0.05, 0.058], [0.062, 0.061], [0.062, 0.07], [0.04, 0.075], [0.018, 0.075]], M('galet'), { axis: 'z', seg: 28 }),
      cyl(0.02, 0.2, 'darkSteel', 'z', [0, 0, 0]), ...[-1, 1].flatMap((k) => [cyl(0.034, 0.012, 'galet', 'z', [0, 0, k * 0.082]), S.ring(0.046, 0.04, 0.004, M('galet'), { axis: 'z', pos: [0, 0, k * 0.077], seg: 28 }), bte(-0.05, 0.02, k * 0.08, 0.05, 0.05, k * 0.0855, 'maillon', 0.005)]),
    );
    const xs = [-0.45, -0.265, -0.08, 0.105, 0.29, 0.475];
    serie(api, 25, usé(galet), xs.map((x) => [x, 0.155, z0]), (q, i) => [0, -0.28, s * 0.62]);
    const tb = xs.flatMap((x) => [[-0.036, -0.093], [0.036, -0.093], [-0.036, 0.093], [0.036, 0.093]].map(([a, b]) => [x + a, 0.175, z0 + b]));
    serie(api, 26, fus(S.bolt(0.0127, 0.035, M('zinc'), { axis: '-y' })), tb, (q) => [0, -0.42, s * 0.62]);
    serie(api, 27, fus(S.washer(0.0145, 0.0068, 0.0025, M('zinc'))), tb.map(([x, y, z]) => [x, y + 0.001, z]), (q) => [0, -0.36, s * 0.62]);
    // --- guide de chaîne entre les galets
    api.part(3, fus(bte(-0.4, 0.118, z0 - 0.032, 0.42, 0.146, z0 - 0.018, 'darkSteel', 0.003), bte(-0.4, 0.118, z0 + 0.018, 0.42, 0.146, z0 + 0.032, 'darkSteel', 0.003), bte(-0.4, 0.146, z0 - 0.034, 0.42, 0.158, z0 + 0.034, 'darkSteel', 0.003)), [0, -0.55, s * 0.62]);
    const gx = [-0.357, -0.1725, 0.0125, 0.1975, 0.3825].map((x) => [x, 0.158, z0]);
    serie(api, 4, fus(S.bolt(0.0127, 0.05, M('zinc'))), gx.map(([x, y, z]) => [x, y + 0.0025, z]), [0, -0.38, s * 0.62]);
    serie(api, 5, fus(S.washer(0.0145, 0.0068, 0.0025, M('zinc'))), gx.map(([x, y, z]) => [x, y + 0.00125, z]), [0, -0.46, s * 0.62]);
  }
  api.part(6, fus(S.bolt(0.0127, 0.09, M('zinc'), { axis: 'z', pos: [0.02, 0.132, VOIE + 0.034] })), [0, -0.55, 0.85]);
  api.part(7, fus(S.nut(0.019, 0.011, M('zinc'), { axis: 'z', pos: [0.02, 0.132, VOIE - 0.04] })), [0, -0.55, 0.38]);
  return { view: { dir: [0.7, 0.5, 1.25] } };
};
/** Inscription moulée du chapeau de réducteur, telle que photographiée, en creux d'ombre sur la fonte. */
const fonteMoyeu = () => deco(0.18, 0.18, (g) => {
  g.translate(90, 90); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 17px Arial, sans-serif';
  const arc = (t, a0) => [...t].forEach((c, i) => { g.save(); g.rotate(a0 + (i - (t.length - 1) / 2) * 0.235); g.translate(0, -73); g.fillStyle = 'rgba(30,29,27,0.75)'; g.fillText(c, 0.7, 1); g.fillStyle = 'rgba(178,175,165,0.95)'; g.fillText(c, 0, 0); g.restore(); });
  arc('TORQUE', -0.95); arc('HUB', 0.75); arc('TORQUE', 2.35);
});
const boulons2 = (pts) => S.boltSet(pts, 0.014, 0.02, M('zinc'), { axis: 'y' });
