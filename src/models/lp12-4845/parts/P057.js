// P057 — Console de commande 626-5180 (manuel 2011076, pages 32 et 33).
// Composant de la cabine. Repère propre : origine au pied de la console, au milieu de sa longueur, dans le plan de
// sa face basse (côté opérateur) ; x le long de la console (vers l'avant de la machine une fois posée), y vers le
// haut, z normal à la face de commande (vers l'opérateur). Posée par P055 sans rotation : face vers la droite de
// la machine (+z), contre la cloison avant de la cabine (coupes A-A et B-B de la page 30).
// Cotes relevées à l'échelle des vues de la page 32 (≈ 1,4 mm/px, longueur 0,68 m tirée de la coupe A-A de la
// page 30) : console 0,68 (x) × 0,93 (y) ; dos à z = -0,31 ; pupitre incliné à ≈ 25° du haut (z = -0,05,
// y = 0,93) au nez (z = +0,09, y = 0,63) ; face verticale du nez jusqu'à y = 0,41 ; face basse à z = 0 ; coup de
// pied 0,08 × 0,08. Vis HHCS 1/4-20 × 3/4, 5/16-18 × 3/4 et × 1, rondelles et rondelles Grower, bouchons
// nylon de trous 1-1/2 po (désignations). Manomètres 2-1/2 po. Hors tout ≈ 0,77 × 1,07 × 0,40 m (patte de
// levage et cale de fixation avant comprises).
import { inch } from '../dim.js';

// Pupitre : bas (nez) B et haut A dans le plan (z, y).
export const CONSOLE = { L: 0.68, H: 0.927, dos: -0.311, nez: 0.091, yNez: 0.63, yMarche: 0.406, zHaut: -0.049 };

export default function P057(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, lathe } = S;
  const { L, H, dos, nez, yNez, yMarche, zHaut } = CONSOLE;
  const t = 0.005, I = inch;
  const dz = zHaut - nez, dy = H - yNez, Ls = Math.hypot(dz, dy);
  const th = Math.atan2(dz, dy); // rotation du pupitre autour de x (négative)
  const cs = dy / Ls, sn = -dz / Ls;
  /** Objet posé sur le pupitre : x, s le long de la pente depuis le nez, n hors de la tôle. */
  const pente = (o, x, s, n = 0) => at(o, [x, yNez + s * cs + n * sn, nez - s * sn + n * cs], [th, 0, 0]);
  const xg = -0.27, sG = [0.199, 0.11]; // manomètres
  const boite = [-0.19, 0.05, 0.03, 0.27]; // x0, x1, s0, s1 de la boîte à documents
  const pl3 = [0.087, 0.32, 0.07, 0.3]; // plaque de commande de transmission
  const plugs = [[-0.157, 0.6], [-0.066, 0.6], [-0.157, 0.5], [-0.066, 0.5]];

  // 1 — console soudée 626-5181 : flancs pliés au profil de la vue de côté, dos ouvert (trappe), dessus, pupitre
  //     percé (manomètres, boîte à documents, plaque de transmission), nez percé des quatre trous de 1-1/2 po,
  //     face basse à coup de pied, patte de levage, cale de fixation à la cloison, levier d'accélérateur.
  {
    const g = group();
    const prof = [[dos, 0], [-0.084, 0], [-0.084, 0.077], [0, 0.077], [0, yMarche], [nez, yMarche], [nez, yNez], [zHaut, H], [dos, H]];
    // (flanc avant percé de deux passe-câbles : sorties des gaines du faisceau P077 vers la cloison avant)
    const passe = [[-0.255, 0.36], [-0.045, 0.36], [-0.045, 0.47], [-0.255, 0.47]];
    const passeBas = [[-0.075, 0.085], [-0.005, 0.085], [-0.005, 0.125], [-0.075, 0.125]];
    for (const s of [-1, 1]) g.add(at(extrude(prof, t, 'red', s > 0 ? { holes: [passe, passeBas] } : {}), [s * (L / 2 - t / 2), 0, 0], [0, -Math.PI / 2, 0]));
    // Dos : tôle à grande ouverture (fermée par la trappe 4).
    g.add(at(extrude([[-L / 2, 0], [L / 2, 0], [L / 2, H], [-L / 2, H]], t, 'red', { holes: [[[-0.28, 0.5], [0.28, 0.5], [0.28, 0.85], [-0.28, 0.85]]] }), [0, 0, dos + t / 2]));
    g.add(box(L, t, zHaut - dos, 'red', { pos: [0, H - t / 2, (dos + zHaut) / 2] }));
    // Pupitre incliné.
    const trous = [
      ...sG.map((s) => [xg, s, I(1.25)]),
      [[boite[0], boite[2]], [boite[1], boite[2]], [boite[1], boite[3]], [boite[0], boite[3]]],
      [[pl3[0] + 0.03, pl3[2] + 0.03], [pl3[1] - 0.03, pl3[2] + 0.03], [pl3[1] - 0.03, pl3[3] - 0.03], [pl3[0] + 0.03, pl3[3] - 0.03]],
    ];
    g.add(pente(extrude([[-L / 2, 0], [L / 2, 0], [L / 2, Ls], [-L / 2, Ls]], t, 'red', { holes: trous }), 0, 0, -t / 2));
    // Boîte à documents encastrée sous le pupitre (fond, parois), levier d'accélérateur qui sort du fond.
    {
      const b = group();
      const [x0, x1, s0, s1] = boite, p = 0.12;
      b.add(box(x1 - x0, s1 - s0, t, 'red', { pos: [(x0 + x1) / 2, (s0 + s1) / 2, -p] }));
      for (const x of [x0, x1]) b.add(box(t, s1 - s0, p, 'red', { pos: [x, (s0 + s1) / 2, -p / 2] }));
      for (const s of [s0, s1]) b.add(box(x1 - x0, t, p, 'red', { pos: [(x0 + x1) / 2, s, -p / 2] }));
      const xl = (x0 + x1) / 2 - 0.03;
      b.add(at(cyl(0.005, 0.11, 'steel', { axis: 'z', seg: 12 }), [xl, (s0 + s1) / 2 - 0.02, -p + 0.055]));
      b.add(at(lathe([[0, 0], [0.01, 0], [0.014, 0.05], [0.012, 0.058], [0, 0.06]], 'black', { axis: 'z', seg: 16 }), [xl, (s0 + s1) / 2 - 0.02, -0.005]));
      g.add(pente(b, 0, 0, 0));
    }
    // Nez vertical percé (bouchons 12) et contremarche ; face basse.
    g.add(at(extrude([[-L / 2, yMarche], [L / 2, yMarche], [L / 2, yNez], [-L / 2, yNez]], t, 'red', { holes: plugs.map(([x, y]) => [x, y, I(0.75)]) }), [0, 0, nez - t / 2]));
    g.add(box(L, t, nez, 'red', { pos: [0, yMarche + t / 2, nez / 2] }));
    g.add(at(extrude([[-L / 2, 0.077], [L / 2, 0.077], [L / 2, yMarche], [-L / 2, yMarche]], t, 'red'), [0, 0, -t / 2]));
    g.add(box(L, t, 0.084, 'red', { pos: [0, 0.077, -0.042] }));
    g.add(at(extrude([[-L / 2, 0], [L / 2, 0], [L / 2, 0.077], [-L / 2, 0.077]], t, 'red'), [0, 0, -0.084 + t / 2]));
    // Patte de levage percée sur le dessus, côté arrière.
    g.add(at(extrude([[-0.018, 0], [0.018, 0], [0.018, 0.12], [0, 0.145], [-0.018, 0.12]], 0.01, 'red', { holes: [[0, 0.115, 0.011]] }), [-0.215, H, -0.084]));
    // Cale de fixation à la cloison avant de la cabine (bout +x), boulons à la cloison : profil en U ouvert vers le bas
    // (les gaines du faisceau P077 passent dessous, du passe-câbles du flanc à celui de la cloison).
    g.add(box(0.084, 0.008, 0.24, 'red', { pos: [L / 2 + 0.042, 0.596, -0.15] }));
    for (const z of [-0.266, -0.034]) g.add(box(0.084, 0.23, 0.008, 'red', { pos: [L / 2 + 0.042, 0.485, z] }));
    api.part('1', g, [0, -0.15, 0]);
  }

  // 2 — manomètres 2-1/2 po (pièce de référence, l'ensemble des deux) dans les trous du pupitre.
  api.part('2', group(...sG.map((s) => pente(S.gauge(I(1.25), { axis: 'z' }), xg, s, 0.004))), [0, 0, 0.25]);

  // 3 — plaque de commande de transmission 626-5360 : plaque à coins arrondis, deux leviers de sélection
  //     (marche avant / neutre / arrière et gamme 1-2) à pommeaux noirs, repères gravés.
  {
    const [x0, x1, s0, s1] = pl3;
    const g = group();
    const c = (x0 + x1) / 2, m = (s0 + s1) / 2;
    g.add(at(S.box(x1 - x0, s1 - s0, 0.004, 'blackCast', { r: 0.012 }), [c, m, 0.002]));
    g.add(at(S.box(x1 - x0 - 0.05, s1 - s0 - 0.05, 0.001, 'zinc'), [c, m, 0.0045]));
    for (const dx of [-0.04, 0.04]) {
      g.add(at(S.box(0.016, 0.09, 0.002, 'black'), [c + dx, m - 0.01, 0.0055]));
      g.add(S.rod([c + dx, m - 0.02, 0.005], [c + dx, m + 0.03, 0.11], 0.0045, 'steel'));
      g.add(at(lathe([[0, 0], [0.011, 0], [0.016, 0.04], [0.013, 0.05], [0, 0.052]], 'black', { axis: 'y', seg: 16 }), [c + dx, m + 0.03, 0.11], [1.13, 0, 0]));
    }
    api.part('3', pente(g, 0, 0, 0), [0, 0.15, 0.25]);
  }

  // 4 — trappe d'accès 626-6961 vissée au dos.
  const trappe = [[-0.25, 0.87], [0, 0.87], [0.25, 0.87], [-0.25, 0.59], [0, 0.59], [0.25, 0.59]];
  api.part('4', at(extrude([[-0.3, 0.47], [0.3, 0.47], [0.3, 0.9], [-0.3, 0.9]], t, 'red', { holes: trappe.map(([x, y]) => [x, y, I(0.17)]) }), [0, 0, dos - t / 2]), [0, 0, -0.3]);

  // 7 — vis HHCS-0.313NC × 0.750 (×8) : six à la trappe (10 — rondelles 5/16, ×6 ici), deux au sélecteur de la
  //     plaque 3 (11 — rondelles Grower 5/16, ×2 ici).
  const zt = dos - t, wt = I(0.065);
  for (const [x, y] of trappe) {
    api.part('10', at(S.washer(I(0.34), I(0.17), wt, 'zinc', { axis: 'z' }), [x, y, zt - wt / 2]), [0, 0, -0.4]);
    api.part('7', S.bolt(I(0.3125), I(0.75), 'zinc', { axis: '-z', pos: [x, y, zt - wt] }), [0, 0, -0.5]);
  }
  for (const dx of [-0.04, 0.04]) {
    const x = (pl3[0] + pl3[1]) / 2 + dx, s = pl3[2] + 0.02;
    api.part('11', pente(S.ring(I(0.29), I(0.16), I(0.078), 'zinc', { axis: 'z', seg: 16 }), x, s, 0.005), [0, 0.2, 0.3]);
    api.part('7', pente(S.bolt(I(0.3125), I(0.75), 'zinc', { axis: 'z' }), x, s, 0.009), [0, 0.25, 0.35]);
  }

  // 5 — vis HHCS-0.250NC × 0.750 (×2) de la plaque 3, 6 — rondelles plates 1/4 (×2), 8 — rondelles Grower 1/4 (×2).
  for (const x of [pl3[0] + 0.016, pl3[1] - 0.016]) {
    const s = (pl3[2] + pl3[3]) / 2;
    api.part('6', pente(S.washer(I(0.28), I(0.14), I(0.05), 'zinc', { axis: 'z' }), x, s, 0.0045), [0, 0.15, 0.3]);
    api.part('8', pente(S.ring(I(0.24), I(0.13), I(0.06), 'zinc', { axis: 'z', seg: 16 }), x, s, 0.0055), [0, 0.18, 0.34]);
    api.part('5', pente(S.bolt(I(0.25), I(0.75), 'zinc', { axis: 'z' }), x, s, 0.0085), [0, 0.22, 0.4]);
  }

  // 9 — vis HHCS-0.313NC × 1.000 (×4) du bloc de l'accélérateur, sur le nez, avec 10 (×4) et 11 (×4).
  for (const [x, y] of [[-0.185, 0.455], [-0.04, 0.455], [-0.185, 0.555], [-0.04, 0.555]]) {
    api.part('10', at(S.washer(I(0.34), I(0.17), wt, 'zinc', { axis: 'z' }), [x, y, nez + wt / 2]), [0, 0, 0.25]);
    api.part('11', at(S.ring(I(0.29), I(0.16), I(0.078), 'zinc', { axis: 'z', seg: 16 }), [x, y, nez + wt + I(0.039)]), [0, 0, 0.3]);
    api.part('9', S.bolt(I(0.3125), I(1), 'zinc', { axis: 'z', pos: [x, y, nez + wt + I(0.078)] }), [0, 0, 0.36]);
  }

  // 12 — bouchons nylon noirs de trous 1-1/2 po (×4) dans le nez.
  for (const [x, y] of plugs) {
    const b = lathe([[0, -0.012], [I(0.72), -0.012], [I(0.75), -0.004], [I(0.75), 0], [I(0.9), 0], [I(0.88), 0.004], [0, 0.005]], 'plastic', { axis: 'z', seg: 24 });
    api.part('12', at(b, [x, y, nez]), [0, 0, 0.2]);
  }

  // 13 — cadre motorisé LP12 (pièce de référence) : tôle larmée du plancher sous la console.
  {
    const g = group(box(L + 0.06, 0.008, 0.5, 'red', { pos: [0, -0.013, -0.14] }));
    const lar = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) {
      lar.push(at(box(0.03, 0.002, 0.008, 'red', { r: 0.001 }), [-0.33 + i * 0.05 + (j % 2) * 0.025, -0.008, -0.37 + j * 0.06], [0, j % 2 ? 0.6 : -0.6, 0]));
    }
    g.add(S.merged(lar, 'red'));
    api.part('13', g, [0, -0.3, 0]);
  }

  return { view: { dir: [0.4, 0.4, 1] } };
}
