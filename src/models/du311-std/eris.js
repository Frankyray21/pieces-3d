// Télécommande ERIS « A8 ECO » sur son pied (CX032000, page 560 du manuel de pièces ; vue en couleur au manuel de
// l'utilisateur, prise en main). Repère local : sol à y = 0, centre du plateau en x = z = 0, foreur du côté +Z.
// Pied (repère 1) : plateau à rebords, arceaux de protection et joues percées, deux pieds à l'avant reliés par une
// traverse, un pied arrière et son jambage repliable, semelles de caoutchouc. Console (repère 2) : coffret orange à
// écran incliné, quatre coins de protection noirs, deux blocs de manette (soufflet, poignée, cinq boutons), poignée
// de transport entre les deux, arrêt d'urgence et étiquette jaune.
// Cotes : aucune au manuel ; proportions de la vue, plateau à hauteur de taille (0,8 m).

const Y0 = 0.8; // dessus du plateau

export function eris(S) {
  const { box, cyl, tube, extrude, lathe, ring, ball, merged, at, group } = S;
  // Tôle du plan YZ (profil [z, y]) d'épaisseur e centrée en x.
  const flanc = (pts, e, mat, x, holes = []) => {
    const g = extrude(pts.map(([z, y]) => [-z, y]), e, mat, { holes: holes.map(([z, y, r]) => [-z, y, r]), bevel: 0 });
    g.rotation.y = Math.PI / 2;
    g.position.x = x;
    return g;
  };
  const plis = (pts, r, mat) => tube(pts, r, mat, { seg: 40, radial: 10, tension: 0.35, ends: 'none' });

  // ------------------------------------------------------------ 1 — pied
  const pied = [
    box(0.5, 0.004, 0.38, 'lightGrey', { pos: [0, Y0 - 0.002, 0] }),
    ...[1, -1].map((s) => box(0.5, 0.035, 0.004, 'lightGrey', { pos: [0, Y0 - 0.0195, s * 0.188] })),
    ...[1, -1].map((s) => box(0.004, 0.035, 0.38, 'lightGrey', { pos: [s * 0.248, Y0 - 0.0195, 0] })),
  ];
  const av = (s) => [[s * 0.2, Y0 - 0.02, 0.15], [s * 0.29, 0.02, 0.27]];
  const arr = [[0, Y0 - 0.02, -0.15], [0, 0.02, -0.4]];
  const milieu = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const pt = [av(1), av(-1)].map(([a, b]) => milieu(a, b, 0.52));
  const barre = (a, b, r = 0.0125) => tube([a, b], r, 'lightGrey', { sharp: true, seg: 1, radial: 12, ends: 'none' });
  pied.push(...[1, -1].map((s) => barre(...av(s))), barre(...arr), barre(pt[0], pt[1], 0.011), barre([0, pt[0][1] + 0.012, pt[0][2]], milieu(...arr, 0.1), 0.01));
  for (const s of [1, -1]) {
    // arceau : monte devant le coin du plateau, part en pente vers l'arrière et redescend derrière l'écran
    pied.push(plis([[s * 0.262, Y0 - 0.03, 0.17], [s * 0.262, Y0 + 0.08, 0.17], [s * 0.262, Y0 + 0.12, 0.13], [s * 0.262, Y0 + 0.24, -0.05], [s * 0.262, Y0 + 0.27, -0.1], [s * 0.262, Y0 + 0.25, -0.17], [s * 0.262, Y0 - 0.02, -0.18]], 0.009, 'lightGrey'));
    pied.push(flanc([[0.1, Y0 - 0.03], [0.1, Y0 + 0.12], [-0.06, Y0 + 0.235], [-0.165, Y0 + 0.23], [-0.172, Y0 - 0.03]], 0.003, 'lightGrey', s * 0.252, [[-0.09, Y0 + 0.13, 0.045], [-0.06, Y0 + 0.06, 0.03]]));
  }
  pied.push(barre([-0.262, Y0 + 0.265, -0.13], [0.262, Y0 + 0.265, -0.13], 0.009));
  const semelles = [av(1)[1], av(-1)[1], arr[1]].map((p) => cyl(0.02, 0.026, 'rubber', { r2: 0.0165, seg: 16, pos: [p[0], 0.013, p[2]] }));

  // ------------------------------------------------------------ 2 — console
  // coffret : base basse vers le foreur, façade d'écran inclinée, dos parallèle
  const b0 = Y0 + 0.004, o = 'rougeMRI';
  const coque = [
    flanc([[0.09, b0], [0.09, b0 + 0.095], [0.082, b0 + 0.103], [0.0, b0 + 0.108], [-0.118, b0 + 0.345], [-0.13, b0 + 0.352], [-0.196, b0 + 0.32], [-0.2, b0 + 0.31], [-0.06, b0]], 0.4, o, 0),
    ...[1, -1].map((s) => box(0.115, 0.108, 0.13, o, { r: 0.018, pos: [s * 0.15, b0 + 0.054, 0.115] })),
    cyl(0.012, 0.2, o, { axis: 'x', seg: 16, pos: [0, b0 + 0.07, 0.15] }),
  ];
  // repère de la façade d'écran : milieu, pente, normale vers le foreur
  const P0 = [0.0, b0 + 0.108], P1 = [-0.118, b0 + 0.345];
  const L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), inc = -Math.atan2(P0[0] - P1[0], P1[1] - P0[1]);
  // (u le long de X, v le long de la pente depuis le bas, h hors de la façade)
  const facade = (obj, u, v, h) => at(obj, [u, P0[1] + v * Math.cos(inc) - h * Math.sin(inc), P0[0] + v * Math.sin(inc) + h * Math.cos(inc)], [inc, 0, 0]);
  const noir = [], plast = [];
  plast.push(facade(box(0.285, 0.18, 0.004, 'plastic', { r: 0.0015 }), 0, L * 0.57, 0.001));
  const ecran = facade(box(0.265, 0.16, 0.002, 'black'), 0, L * 0.57, 0.0035);
  const etiq = [facade(box(0.12, 0.024, 0.001, 'safety'), 0, 0.022, 0.0006)];
  // coins de protection : haut de l'écran, devant des blocs de manette (vis de fixation apparentes)
  const vis = [];
  for (const s of [1, -1]) {
    plast.push(facade(box(0.075, 0.06, 0.012, 'plastic', { r: 0.005 }), s * 0.166, L - 0.026, 0.002));
    plast.push(flanc([[-0.085, b0 + 0.3], [-0.115, b0 + 0.36], [-0.135, b0 + 0.366], [-0.2, b0 + 0.332], [-0.19, b0 + 0.27]], 0.01, 'plastic', s * 0.202));
    plast.push(at(box(0.075, 0.01, 0.075, 'plastic', { r: 0.004 }), [s * 0.166, b0 + 0.34, -0.163], [0.44, 0, 0]));
    plast.push(box(0.05, 0.1, 0.05, 'plastic', { r: 0.014, pos: [s * 0.186, b0 + 0.052, 0.16] }));
    for (const y of [0.03, 0.07]) vis.push(cyl(0.005, 0.003, 'zinc', { axis: 'x', seg: 10, pos: [s * 0.2115, b0 + y, 0.16] }), cyl(0.005, 0.003, 'zinc', { axis: 'z', seg: 10, pos: [s * 0.186, b0 + y, 0.1858] }));
  }
  // manettes : platine vissée, soufflet, poignée inclinée vers l'avant et tête à cinq boutons
  const boutons = { red: [], safety: [], white: [] };
  for (const s of [1, -1]) {
    const x = s * 0.15, z = 0.11, y = b0 + 0.108;
    vis.push(box(0.072, 0.005, 0.072, 'castAlu', { r: 0.002, pos: [x, y + 0.0025, z] }));
    noir.push(lathe([[0, 0], [0.032, 0], [0.034, 0.005], [0.028, 0.01], [0.032, 0.015], [0.026, 0.02], [0.029, 0.025], [0.022, 0.031], [0.024, 0.036], [0.015, 0.042], [0, 0.042]], 'plastic', { seg: 24, pos: [x, y + 0.005, z] }));
    noir.push(tube([[x, y + 0.04, z], [x, y + 0.075, z - 0.002], [x, y + 0.105, z - 0.012], [x, y + 0.13, z - 0.03]], 0.0135, 'plastic', { seg: 12, radial: 12, ends: 'none' }));
    const tete = at(box(0.045, 0.062, 0.028, 'plastic', { r: 0.008 }), [x, y + 0.142, z - 0.028], [-0.6, 0, 0]);
    noir.push(tete, ball(0.0136, 'plastic', { pos: [x, y + 0.13, z - 0.03] }));
    [['safety', -0.011, 0.016], ['safety', -0.011, 0.001], ['red', 0.011, 0.016], ['red', 0.011, 0.001], ['white', 0, -0.015]].forEach(([m, u, v]) => {
      const c = Math.cos(-0.6), d = Math.sin(-0.6), h = 0.0155;
      boutons[m].push(at(cyl(0.0052, 0.004, m, { axis: 'z', seg: 12 }), [x + u, y + 0.142 + v * c - h * d, z - 0.028 + v * d + h * c], [-0.6 + Math.PI / 2, 0, 0]));
    });
  }
  // arrêt d'urgence sur le dessus de la base
  noir.push(ring(0.016, 0.009, 0.01, 'plastic', { seg: 20, pos: [-0.02, b0 + 0.111, 0.035] }));
  boutons.red.push(lathe([[0, 0], [0.009, 0], [0.009, 0.008], [0.018, 0.011], [0.018, 0.018], [0.013, 0.022], [0, 0.023]], 'red', { seg: 24, pos: [-0.02, b0 + 0.113, 0.035] }));
  boutons.red.push(box(0.012, 0.02, 0.016, 'red', { r: 0.002, pos: [0.045, b0 + 0.116, 0.03] }));
  const consoleERIS = group(
    merged(coque, o), merged([...plast, ...noir], 'plastic'), ecran, merged(etiq, 'safety'), merged(vis, 'castAlu'),
    ...Object.entries(boutons).map(([m, l]) => merged(l, m)),
  );
  return group(group(merged(pied, 'lightGrey'), merged(semelles, 'rubber')), consoleERIS);
}
