// P001 — Foreuse BTI LP12 MRI 4845 complète, en position de transport (regroupement du site).
// Porteur 2011076 (P028) à l'origine ; glissière DR-0119 (P014) couchée sur la machine, serre-tiges vers
// l'avant ; bras GA035 (P004) sous le mât, base sur la cassette. Lignes 4 à 11 : treuil de câble (liste GA035
// p. 9 et 10) et équipement de la cassette, relevés sur les photos de la MRI 4845 : côté droit (« MRI4845 »)
// moteur électrique bleu et pompes en tandem, distributeurs, treuil, pompe triplex inox ; au centre le
// refroidisseur (grille à droite, ventilateurs à gauche) ; côté gauche le panneau inox UNI-DRILL et le réservoir
// hydraulique rouge à deux filtres avec la boîte grise du chargeur.
import { inch, RAIL, ROUE, ESSIEU_AV, PIONS, CASSETTE, MAT } from '../dim.js';
import { ventilateur, faisceau, perforee, rrect } from '../outils.js';

const QUALITY = 0.5;

export default function P001(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, extrude, merged, rod } = S;
  const I = inch;
  const sub = (id) => api.sub(id, { quality: QUALITY });
  const YD = CASSETTE.y; // plancher de la cassette

  api.part('1', sub('P028'), [0, -0.6, 0]);
  api.part('3', at(sub('P014'), [MAT.xAv, MAT.y, MAT.z]), [0, 1.0, 0]);
  api.part('2', at(sub('P004'), [MAT.xGlis, MAT.y, MAT.z]), [0, 0.5, -0.9]);

  // 5 — cassette de forage : longerons posés sur les pions du cadre, traverses, plancher, garde-boue avant gris.
  {
    const g = group();
    const { x0, x1, z } = CASSETTE;
    for (const s of [-1, 1]) {
      g.add(box(x1 - x0, 0.1, 0.1, 'grey', { pos: [(x0 + x1) / 2, RAIL + 0.05, s * PIONS.z] }));
      for (const x of PIONS.x) g.add(at(ring(0.05, 0.034, 0.1, 'grey', { axis: 'y' }), [x, RAIL + 0.05, s * PIONS.z]));
    }
    for (let k = 0; k <= 6; k++) g.add(box(0.08, 0.08, 2 * PIONS.z + 0.1, 'grey', { pos: [x0 + 0.05 + (k * (x1 - x0 - 0.1)) / 6, RAIL + 0.06, 0] }));
    // plancher à pastilles : avant et arrière des roues sur toute la largeur, entre les roues au milieu
    const xw0 = ESSIEU_AV - 0.62, xw1 = ESSIEU_AV + 0.62;
    g.add(box(xw0 - x0, 0.008, 2 * z, 'grey', { pos: [(x0 + xw0) / 2, YD - 0.004, 0] }));
    g.add(box(x1 - xw1, 0.008, 2 * z, 'grey', { pos: [(xw1 + x1) / 2, YD - 0.004, 0] }));
    g.add(box(xw1 - xw0, 0.008, 1.2, 'grey', { pos: [ESSIEU_AV, YD - 0.004, 0] }));
    // garde-boue des roues avant : tôle cintrée et bande réfléchissante
    for (const s of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 16; k++) { const q = Math.PI * 0.12 + (k / 16) * Math.PI * 0.76; pts.push([ESSIEU_AV + Math.cos(q) * (ROUE.r + 0.09), ROUE.r + Math.sin(q) * (ROUE.r + 0.09)]); }
      const arc = S.tube(pts.map(([x, y]) => [x, y, 0]), 0.004, 'grey', { seg: 40 });
      const tole = [];
      for (let k = 0; k < pts.length - 1; k++) {
        const [a, b] = [pts[k], pts[k + 1]];
        tole.push(at(box(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.004, 0.006, 0.38, 'grey'), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]));
      }
      const gb = group(merged(tole, 'grey'), arc);
      gb.add(at(box(0.9, 0.04, 0.002, 'bandeReflet'), [ESSIEU_AV, ROUE.r + 0.5, 0.192]));
      g.add(at(gb, [0, 0, s * ROUE.voie]));
      g.add(box(1.24, 0.4, 0.006, 'grey', { pos: [ESSIEU_AV, YD + 0.0, s * 0.6] }));
    }
    // poteau avant gris (appui du mât en transport) et boîte rouge « Machines Roger » sous le plancher, à droite
    g.add(box(0.1, MAT.y - 0.12 - YD, 0.1, 'grey', { pos: [x1 - 0.12, (YD + MAT.y - 0.12) / 2, 0] }));
    g.add(box(0.24, 0.04, 0.24, 'grey', { pos: [x1 - 0.12, MAT.y - 0.1, 0] }));
    g.add(box(0.5, 0.3, 0.26, 'red', { r: 0.01, pos: [1.6, RAIL - 0.12, 0.62] }));
    api.part('5', g, [0, -0.2, 0]);
  }

  // 6 — moteur électrique bleu en long, cloche d'accouplement, deux pompes noires en tandem (côté droit).
  {
    const g = group();
    const y = YD + 0.27, z = 0.5, xm = 1.55;
    g.add(at(cyl(0.21, 0.58, 'blue', { axis: 'x' }), [xm, y, z]));
    for (let k = 0; k < 14; k++) g.add(at(box(0.5, 0.012, 0.02, 'blue'), [xm, y + Math.sin((k / 14) * Math.PI * 2) * 0.215, z + Math.cos((k / 14) * Math.PI * 2) * 0.215], [(k / 14) * Math.PI * 2, 0, 0]));
    g.add(at(cyl(0.16, 0.12, 'blue', { axis: 'x', r2: 0.2 }), [xm - 0.33, y, z]));
    g.add(box(0.28, 0.22, 0.2, 'blue', { pos: [xm + 0.05, y + 0.26, z] }));
    for (const s of [-1, 1]) g.add(box(0.5, 0.03, 0.08, 'blue', { pos: [xm, YD + 0.05, z + s * 0.15] }));
    g.add(at(cyl(0.17, 0.18, 'darkSteel', { axis: 'x', r2: 0.13 }), [xm + 0.38, y, z]));
    g.add(box(0.2, 0.2, 0.22, 'black', { r: 0.01, pos: [xm + 0.57, y, z] }));
    g.add(box(0.16, 0.17, 0.2, 'black', { r: 0.01, pos: [xm + 0.76, y, z] }));
    g.add(at(cyl(0.05, 0.06, 'black', { axis: 'x' }), [xm + 0.87, y, z]));
    for (const [x, d] of [[xm + 0.57, 0.04], [xm + 0.76, 0.035]]) {
      g.add(S.hose([[x, y + 0.11, z], [x + 0.05, y + 0.35, z - 0.15], [2.55, YD + 0.5, 0.75]], d / 2));
    }
    g.add(at(S.nameplate(0.12, 0.08), [xm, y, z + 0.215]));
    api.part('6', g, [0, 0.3, 0.6]);
  }

  // 11 — blocs de distributeurs de la foreuse à leviers (côté droit, au-dessus du garde-boue).
  {
    const g = group();
    const vb = S.valveBank(6, { sw: 0.05, h: 0.14, d: 0.12 });
    g.add(at(vb, [2.6, YD + 0.48, 0.78], [0, Math.PI / 2, 0]));
    g.add(box(0.45, 0.03, 0.2, 'grey', { pos: [2.6, YD + 0.395, 0.78] }));
    for (const x of [2.4, 2.8]) g.add(box(0.04, 0.4, 0.04, 'grey', { pos: [x, YD + 0.2, 0.7] }));
    api.part('11', g, [0, 0.2, 0.5]);
  }

  // 4 — treuil de câble (wireline hoist XW-900/1300) : tambour zingué jaune, flasques, garde perforé, moteur.
  {
    const g = group();
    const x = 2.85, y = YD + 0.32, z = 0.42;
    g.add(box(0.62, 0.04, 0.5, 'grey', { pos: [x, YD + 0.02, z] }));
    for (const s of [-1, 1]) g.add(box(0.03, 0.56, 0.48, 'grey', { pos: [x + s * 0.27, YD + 0.3, z] }));
    g.add(at(cyl(0.12, 0.5, 'zinc', { axis: 'x' }), [x, y, z]));
    for (const s of [-1, 1]) g.add(at(cyl(0.2, 0.02, 'yellow', { axis: 'x' }), [x + s * 0.24, y, z]));
    g.add(at(cyl(0.135, 0.44, 'charcoal', { axis: 'x' }), [x, y, z]));
    g.add(at(perforee(api, rrect(0, 0, 0.52, 0.3, 0.02), [0.02, 0.02, 0.5, 0.28], 0.025, 0.012, 0.003, 'grey'), [x - 0.26, y + 0.08, z + 0.235]));
    g.add(at(cyl(0.06, 0.12, 'black', { axis: 'x' }), [x - 0.35, y + 0.12, z - 0.05]));
    g.add(at(cyl(0.012, 0.42, 'steel', { axis: 'x' }), [x, y + 0.2, z + 0.15]));
    api.part('4', g, [0, 0.5, 0.4]);
  }

  // 7 — pompe à eau triplex inox sur son support gris (côté droit, à l'avant).
  {
    const g = group();
    const x = 3.52, z = 0.55;
    g.add(box(0.5, 0.2, 0.4, 'grey', { pos: [x, YD + 0.1, z] }));
    g.add(box(0.34, 0.2, 0.3, 'steel', { r: 0.02, pos: [x, YD + 0.3, z] }));
    for (const dz of [-0.09, 0, 0.09]) g.add(at(cyl(0.035, 0.16, 'chrome', { axis: 'x' }), [x + 0.24, YD + 0.32, z + dz]));
    g.add(box(0.06, 0.12, 0.32, 'steel', { pos: [x + 0.34, YD + 0.32, z] }));
    g.add(at(cyl(0.06, 0.12, 'black', { axis: 'x' }), [x - 0.23, YD + 0.3, z]));
    g.add(at(S.gauge(0.035, { axis: 'y' }), [x + 0.34, YD + 0.42, z + 0.1]));
    api.part('7', g, [0.4, 0.3, 0.3]);
  }

  // 8 — refroidisseur d'huile : cadre tubulaire gris, faisceau, deux ventilateurs côté gauche, grille côté droit.
  {
    const g = group();
    const x = 1.6, y = YD + 0.42, w = 0.62, h = 0.62;
    g.add(at(faisceau(api, w, h, 0.08), [x, y, 0.02], [0, Math.PI / 2, 0]));
    g.add(at(perforee(api, rrect(0, 0, w, h, 0.01), [0.01, 0.01, w - 0.01, h - 0.01], 0.022, 0.016, 0.003, 'grey'), [x + w / 2, y - h / 2, 0.075], [0, Math.PI, 0]));
    for (const dx of [-0.155, 0.155]) g.add(at(ventilateur(api, 0.28), [x + dx, y, -0.06], [0, Math.PI, 0]));
    for (const [a, b] of [[[x - 0.36, YD, -0.1], [x - 0.36, y + 0.34, -0.1]], [[x + 0.36, YD, -0.1], [x + 0.36, y + 0.34, -0.1]], [[x - 0.36, YD, 0.1], [x - 0.36, y + 0.34, 0.1]], [[x + 0.36, YD, 0.1], [x + 0.36, y + 0.34, 0.1]],
      [[x - 0.36, y + 0.34, -0.1], [x + 0.36, y + 0.34, -0.1]], [[x - 0.36, y + 0.34, 0.1], [x + 0.36, y + 0.34, 0.1]]]) g.add(rod(a, b, 0.02, 'grey'));
    api.part('8', g, [0, 0.4, 0]);
  }

  // 9 — panneau électrique inox UNI-DRILL (côté gauche) : arrêt d'urgence, boutons, clavier du variateur,
  // sectionneur, prise, toit.
  {
    const g = group();
    const x = 1.62, z = -0.78, y0 = YD + 0.05, H = 1.0, W = 0.6, D = 0.34;
    const coffret = S.enclosure(W, H, D, 'steel');
    g.add(at(coffret, [x, y0 + H / 2, z], [0, Math.PI, 0]));
    g.add(box(W + 0.08, 0.012, D + 0.1, 'steel', { pos: [x, y0 + H + 0.03, z - 0.02] }));
    const f = z - D / 2 - 0.012;
    g.add(at(cyl(0.035, 0.03, 'red', { axis: 'z' }), [x - 0.15, y0 + 0.82, f - 0.01]));
    g.add(at(cyl(0.045, 0.01, 'yellow', { axis: 'z' }), [x - 0.15, y0 + 0.82, f + 0.004]));
    for (let k = 0; k < 4; k++) g.add(at(cyl(0.016, 0.02, ['green', 'red', 'black', 'black'][k], { axis: 'z' }), [x - 0.05 + k * 0.06, y0 + 0.82, f - 0.005]));
    g.add(box(0.12, 0.16, 0.02, 'black', { pos: [x + 0.12, y0 + 0.6, f - 0.005] }));
    g.add(box(0.1, 0.05, 0.004, 'glass', { pos: [x + 0.12, y0 + 0.65, f - 0.016] }));
    g.add(box(0.06, 0.12, 0.04, 'charcoal', { pos: [x + 0.22, y0 + 0.4, z + D / 2 + 0.0] }));
    g.add(box(0.1, 0.1, 0.05, 'yellow', { pos: [x - 0.31, y0 + 0.55, z] }));
    g.add(at(cyl(0.025, 0.06, 'red', { axis: 'x' }), [x - 0.36, y0 + 0.55, z]));
    g.add(at(cyl(0.045, 0.1, 'black', { axis: 'y' }), [x + 0.15, y0 - 0.0, z]));
    g.add(at(S.nameplate(0.2, 0.05, { material: 'white' }), [x, y0 + 0.93, f - 0.002], [0, Math.PI, 0]));
    api.part('9', g, [0, 0.3, -0.6]);
  }

  // 10 — réservoir hydraulique de forage (rouge), deux boîtiers de filtre sur le dessus, boîte grise du chargeur.
  {
    const g = group();
    const x = 2.08, z = -0.58, y0 = YD, H = 0.56;
    g.add(box(0.52, H, 0.56, 'red', { r: 0.015, pos: [x, y0 + H / 2, z] }));
    for (const dx of [-0.12, 0.12]) g.add(at(S.filterCanister(0.055, 0.24, 'red', { head: 'grey' }), [x + dx, y0 + H + 0.1, z + 0.08], [Math.PI, 0, 0]));
    g.add(at(cyl(0.04, 0.06, 'black', { axis: 'y' }), [x - 0.15, y0 + H + 0.03, z - 0.18]));
    g.add(box(0.004, 0.2, 0.05, 'glass', { pos: [x + 0.262, y0 + 0.3, z - 0.15] }));
    g.add(box(0.3, 0.3, 0.16, 'grey', { r: 0.01, pos: [x, y0 + 0.25, z - 0.37] }));
    g.add(at(S.nameplate(0.08, 0.05), [x, y0 + 0.3, z - 0.452], [0, Math.PI, 0]));
    api.part('10', g, [0, 0.3, -0.5]);
  }

  // Boyaux du bras et de la rotation (repérés A / B sur la machine) : de la cassette vers le mât.
  const boyaux = group();
  for (const dz of [-0.05, 0.05]) boyaux.add(S.hose([[2.75, YD + 0.62, 0.62 + dz], [2.5, MAT.y - 0.35, 0.35], [2.4, MAT.y - 0.05, 0.2 + dz], [2.55, MAT.y + 0.2, -0.25 + dz]], 0.016));
  api.add(boyaux);

  return { view: { dir: [0.75, 0.45, 1.0] } };
}
