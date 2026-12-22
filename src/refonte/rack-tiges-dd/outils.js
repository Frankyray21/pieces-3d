// Outils et quincaillerie de l'installation, d'après les photos de la procédure : boulon à œil (étape 3), tendeur à cliquet
// (étape 8), tournevis plat (étape 14) ; la foreuse à percussion n'y est que nommée (forme courante d'un perforateur sur
// batterie). Cotes de travail partagées : profondeur du trou, boulon, course du levier et des vis.
import * as THREE from 'three';
import { HOLE, BOLT, LEVER, TENDEUR } from '../../models/rack-tiges-dd/outils.js';
import { creaseNormals } from '../../viewer/shapes.js';
import { tire, conges, acier, jaune, noir, rougeOutil, forge, plaqueRouille } from './commun.js';

export { HOLE, BOLT, LEVER, TENDEUR };

/** Boulon à œil forgé : tige filetée au bout enfoncé, barre refendue en goutte. Collet du trou à l'origine, trou vers −Z. */
export function eyeBolt(S) {
  const z = BOLT.out, c = BOLT.eye;
  const goutte = [[0, 0, z - 0.012], [0, 0.011, z + 0.006], [0, 0.026, z + 0.024], [0, 0.0325, c + 0.002], [0, 0.0235, c + 0.0255], [0, 0, c + 0.0345], [0, -0.0235, c + 0.0255], [0, -0.0325, c + 0.002], [0, -0.026, z + 0.024], [0, -0.011, z + 0.006]];
  const l = BOLT.in + z - 0.006;
  return S.group(
    S.lathe([[0, -BOLT.in], [0.009, -BOLT.in], [0.011, -BOLT.in + 0.003], [0.011, z - 0.03], [0.0125, z - 0.012], [0.0115, z + 0.002], [0.004, z + 0.012], [0, z + 0.013]], forge(), { axis: 'z', seg: 24 }),
    S.tube(goutte, 0.0086, forge(), { closed: true, seg: 56, radial: 12 }),
    l > 0 ? S.spring(0.0109, 0.0009, 0.11, 34, forge(), { axis: 'z', pos: [0, 0, -BOLT.in + 0.06], perTurn: 12, radial: 5 }) : null,
  );
}
/** Bouche du trou : collet d'éclats sombres et fond d'ombre. */
export function hole(S) {
  const bord = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 2 * Math.PI, r = Math.max(0.0184, 0.0215 + 0.0035 * Math.sin(i * 2.7) + 0.002 * Math.sin(i * 5.1)); return [r * Math.cos(a), r * Math.sin(a)]; });
  return S.group(S.at(tire(bord, 0.003, 'blackOxide', { trous: [[0, 0, 0.0165]], b: 0.0008 }), [0, 0, 0.0015]), S.cyl(0.0165, 0.002, 'blackOxide', { axis: 'z', pos: [0, 0, -0.012], seg: 24 }));
}

/** Crochet de levage à chaîne (grab hook), œil à l'origine, gueule vers +X. */
function crochetChaine() {
  const pts = conges([[-0.013, 0.011, 0.006], [0.012, 0.013, 0.006], [0.03, 0.017, 0.012], [0.041, 0.004, 0.012], [0.036, -0.016, 0.014], [0.014, -0.023, 0.01], [0.002, -0.016, 0.005], [0.006, -0.0095, 0.003], [0.019, -0.0115, 0.005], [0.026, -0.004, 0.006], [0.021, 0.0035, 0.004], [0.008, 0.0005, 0.004], [-0.013, -0.009, 0.006]], 4);
  return tire(pts, 0.0115, plaqueRouille(), { b: 0.0025, n: 3 });
}
/**
 * Tendeur à cliquet le long de X, centré : fût taraudé, boîtier du cliquet à deux joues, roue dentée, levier forgé
 * (userData.lever), une vis à crochet à chaque bout (userData.crochet) ; userData.regler(x) sort chaque vis de x.
 */
export function binder(S) {
  const g = S.group(
    S.lathe([[0.008, -0.12], [0.0125, -0.12], [0.0145, -0.117], [0.0145, -0.1], [0.013, -0.097], [0.013, 0.097], [0.0145, 0.1], [0.0145, 0.117], [0.0125, 0.12], [0.008, 0.12]], plaqueRouille(), { axis: 'x', seg: 28 }),
    S.gear(0.0195, 0.0235, 14, 0.014, acier(), { axis: 'x', hole: 0.0128 }),
  );
  const joue = conges([[-0.027, 0.027, 0.02], [0.027, 0.027, 0.02], [0.027, -0.018, 0.014], [0.012, -0.03, 0.008], [-0.012, -0.03, 0.008], [-0.027, -0.018, 0.014]]);
  for (const s of [-1, 1]) { const j = tire(joue, 0.004, jaune(), { trous: [[0, 0, 0.0135]], b: 0.0008 }); j.rotation.y = Math.PI / 2; g.add(S.at(j, [s * 0.0115, 0, 0])); }
  g.add(S.bolt(0.006, 0.026, acier(), { axis: 'x', pos: [0.0136, 0.02, 0.006] }));
  // Levier du côté de la paroi : section en H forgée, poignée élargie percée au bout.
  const manche = tire(conges([[-0.011, -0.004, 0.004], [0.011, -0.004, 0.004], [0.0095, 0.17, 0.02], [0.0135, 0.21, 0.02], [0.0135, 0.292, 0.012], [-0.0135, 0.292, 0.012], [-0.0135, 0.21, 0.02], [-0.0095, 0.17, 0.02]]), 0.016, jaune(), { trous: [[0, 0.279, 0.0055]], b: 0.003, n: 3 });
  const lever = S.group(manche, S.at(tire(conges([[-0.0055, 0.03, 0.004], [0.0055, 0.03, 0.004], [0.0045, 0.17, 0.004], [-0.0045, 0.17, 0.004]]), 0.0005, plaqueRouille(), { b: 0 }), [0, 0, -0.0082]));
  S.at(lever, [0.02, 0, -0.03], [LEVER.rest, 0, -0.25]);
  g.add(lever);
  g.userData.lever = lever;
  const bouts = [-1, 1].map((s) => {
    const o = S.group(
      S.lathe([[0, -0.112], [0.0062, -0.112], ...Array.from({ length: 24 }, (_, i) => [i % 2 ? 0.0058 : 0.0072, -0.109 + i * 0.0037]), [0.0066, -0.02], [0.009, -0.016], [0.009, -0.009], [0, -0.008]], acier(), { axis: 'x', seg: 18 }),
      crochetChaine(), S.cyl(0.0042, 0.021, acier(), { axis: 'z', pos: [-0.006, 0.001, 0], seg: 14 }));
    if (s < 0) o.rotation.z = Math.PI;
    const b = S.group(o);
    b.userData.crochet = true;
    g.add(b);
    return b;
  });
  g.userData.regler = (x) => bouts.forEach((b, i) => { b.position.x = (i ? 1 : -1) * (TENDEUR.crochet + x); });
  g.userData.regler(0);
  return g;
}

/** Mèche à deux goujures en hélice, pastille au bout ; pointe à l'origine, vers +Z. */
function meche(r, l) {
  const nz = 96, nt = 16, pos = [], idx = [];
  for (let i = 0; i <= nz; i++) {
    const z = (i / nz) * l, tige = z > l - 0.07;
    for (let j = 0; j <= nt; j++) {
      const a = (j / nt) * 2 * Math.PI, h = tige ? 0 : Math.max(0, Math.cos(2 * a)) ** 0.7, q = Math.min(1, z / 0.008 + 0.12) * r * (tige ? 0.62 : 1 - 0.4 * h), b = a + z * 95;
      pos.push(q * Math.cos(b), q * Math.sin(b), z);
    }
  }
  for (let i = 0; i < nz; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, w = nt + 1; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx);
  return new THREE.Mesh(creaseNormals(g, 0.7), acier());
}
/** Perforateur sur batterie : mèche le long de −Z, pointe à l'origine ; userData.prises : les deux mains. */
export function hammerDrill(S, l = 0.5) {
  const z = l, d = (p) => p.map(([a, b, r]) => [a + z, b, r]), R = rougeOutil(), N = noir();
  const g = S.group(
    meche(0.015, l),
    S.lathe([[0, z - 0.012], [0.012, z - 0.012], [0.02, z - 0.01], [0.0235, z], [0.0255, z + 0.02], [0.0255, z + 0.032], [0.031, z + 0.036], [0.033, z + 0.06], [0.033, z + 0.088], [0.037, z + 0.094], [0.0395, z + 0.13], [0.0395, z + 0.16], [0, z + 0.16]], N, { axis: 'z', seg: 40 }),
    S.ring(0.034, 0.03, 0.005, 'steel', { axis: 'z', pos: [0, 0, z + 0.048] }),
    // Poignée latérale à gauche, sur son collier ; butée réglée à 18 po de la pointe.
    S.ring(0.0445, 0.037, 0.024, N, { axis: 'z', pos: [0, 0, z + 0.115] }),
    S.lathe([[0, 0.034], [0.017, 0.036], [0.017, 0.044], [0.03, 0.05], [0.03, 0.056], [0.0185, 0.064], ...Array.from({ length: 9 }, (_, i) => [i % 2 ? 0.0188 : 0.0205, 0.072 + i * 0.011]), [0.024, 0.17], [0.022, 0.178], [0, 0.18]], N, { axis: '-x', seg: 28, pos: [0, 0, z + 0.115] }),
    S.cyl(0.004, z + 0.13 - HOLE, 'steel', { axis: 'z', pos: [0.012, 0.052, (HOLE + z + 0.13) / 2], seg: 12 }),
    S.box(0.016, 0.016, 0.02, N, { r: 0.003, pos: [0.012, 0.05, z + 0.115] }),
    // Carter rouge : mécanisme en haut, moteur debout.
    tire(conges(d([[0.128, 0.044, 0.014], [0.36, 0.049, 0.018], [0.385, 0.03, 0.0125], [0.372, -0.018, 0.0125], [0.328, -0.034, 0.02], [0.322, -0.186, 0.012], [0.212, -0.186, 0.02], [0.196, -0.06, 0.03], [0.13, -0.044, 0.014]])), 0.078, R, { plan: 'zy', b: 0.012, n: 4 }),
    tire(conges(d([[0.20, -0.095, 0.01], [0.326, -0.095, 0.01], [0.326, -0.176, 0.01], [0.212, -0.176, 0.012]])), 0.083, N, { plan: 'zy', b: 0.005, n: 2 }),
    // Poignée fermée, gâchette. Le montant de devant, large de 11 mm, est tiré à part : les arrondis de 9 mm de la poignée s'y croiseraient.
    tire(conges(d([[0.345, 0.04, 0.012], [0.425, 0.036, 0.024], [0.452, 0.004, 0.022], [0.448, -0.165, 0.022], [0.42, -0.2, 0.02], [0.3, -0.204, 0.01], [0.3, -0.166, 0.01], [0.356, -0.15, 0.012], [0.41, -0.15, 0.014], [0.405, -0.008, 0.014], [0.345, -0.012, 0.012]])), 0.044, N, { plan: 'zy', b: 0.009, n: 3 }),
    tire(d([[0.345, 0.02], [0.356, 0.02], [0.356, -0.18], [0.34, -0.18], [0.34, -0.16]]), 0.0436, N, { plan: 'zy', b: 0.005, n: 3 }),
    S.at(tire(conges(d([[0.392, -0.018, 0.004], [0.41, -0.014, 0.004], [0.41, -0.066, 0.004], [0.397, -0.06, 0.006]])), 0.018, R, { plan: 'zy', b: 0.002 }), [0, 0, 0]),
    // Batterie glissée dessous.
    tire(conges(d([[0.19, -0.2, 0.006], [0.4, -0.2, 0.006], [0.4, -0.222, 0.006], [0.19, -0.222, 0.006]])), 0.08, N, { plan: 'zy', b: 0.004 }),
    tire(conges(d([[0.205, -0.223, 0.0095], [0.385, -0.223, 0.0095], [0.38, -0.292, 0.014], [0.215, -0.292, 0.014]])), 0.092, N, { plan: 'zy', b: 0.009, n: 3 }),
    S.box(0.094, 0.02, 0.07, R, { r: 0.004, pos: [0, -0.245, z + 0.295] }),
    // Sélecteur, ouïes du moteur.
    S.lathe([[0, 0.036], [0.024, 0.037], [0.026, 0.045], [0.022, 0.049], [0, 0.049]], N, { axis: 'x', seg: 28, pos: [0, 0.0, z + 0.25] }),
    S.box(0.007, 0.011, 0.04, R, { r: 0.002, pos: [0.05, 0, z + 0.25] }),
    ...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => S.box(0.002, 0.0035, 0.06, 'blackOxide', { pos: [s * 0.0416, -0.118 - i * 0.011, z + 0.27] }))),
  );
  g.userData.prises = { arriere: [0, -0.07, z + 0.42], cote: [-0.125, 0, z + 0.115] };
  return g;
}

/** Tournevis plat, lame le long de −Z, pointe à l'origine ; manche cannelé. */
export function tournevis(S) {
  const n = 6, tour = (r, c) => Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * Math.PI, q = r - c * Math.max(0, Math.cos(a * n)) ** 3; return [q * Math.cos(a), q * Math.sin(a)]; });
  const lame = tire([[-0.0036, 0], [0.0036, 0], [0.0046, 0.016], [0.0034, 0.03], [-0.0034, 0.03], [-0.0046, 0.016]], 0.0014, acier(), { b: 0.0002 });
  lame.rotation.x = Math.PI / 2;
  return S.group(lame, S.cyl(0.0034, 0.135, acier(), { axis: 'z', pos: [0, 0, 0.0905], seg: 18 }), S.cyl(0.0065, 0.008, acier(), { axis: 'z', pos: [0, 0, 0.152], seg: 6 }),
    S.at(tire(tour(0.0155, 0.0035), 0.078, jaune(), { b: 0.003, n: 3 }), [0, 0, 0.199]), S.lathe([[0, 0.153], [0.008, 0.153], [0.0125, 0.158], [0.0105, 0.166], [0, 0.166]], noir(), { axis: 'z', seg: 28 }), S.lathe([[0, 0.236], [0.0135, 0.236], [0.0145, 0.241], [0.011, 0.249], [0, 0.251]], noir(), { axis: 'z', seg: 28 }));
}
