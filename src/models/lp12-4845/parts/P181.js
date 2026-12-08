// P181 — Essieu oscillant 628-2446 « Axle Oscillating Installation » (manuel 2011076, pages 156 et 157).
// Montage posé sur le porteur : repère du porteur (dim.js), origine au sol sous l'axe d'articulation, x vers
// l'avant, y vers le haut, z vers la droite. Essieu arrière à x = ESSIEU_AR, axe des roues à y = ROUE.r, comme
// le bloc du repère 13 de P028 ; le porteur l'insère tel quel (api.sub('P181')), les roues (repère 12) restant
// des insertions de P179 à [ESSIEU_AR, ROUE.r, ±ROUE.voie].
// Disposition (coupes A-A et B-B, vue isométrique de la page 156) : caisson porte-moteurs (9) entre les deux
// moteurs de roue 1012934 (13, P123), bridés sur ses flasques d'extrémité par dix vis M20 chacun (14, 11, 15) ;
// deux poutres oscillantes (1) le long de l'essieu, devant et derrière le caisson, posées sur ses semelles et
// vissées par en dessous (10, 11, 12) ; au milieu de chaque poutre, rotule (2) et axe d'oscillation longitudinal
// (4) tenu au châssis par sa plaque et deux vis (5, 6), entretoises (3, 7) et cales (8) de réglage du jeu ;
// trappes de visite sur le dessus (16) et sous le caisson (20), vis 3/8 (17, 18, 19).
// Cotes hors tout : 0,97 × 0,71 × 1,98 m (x × y × z, des poutres aux bouts des goujons).
// Coté : visserie (désignations de la liste) ; bride des moteurs contre le flasque à 25-19/32 po de l'axe (même
// voie que les patins du cadre avant 628-2450, roues à ±ROUE.voie).
// Estimé (coupe A-A à ≈ 2,5 mm par point, moteur à l'échelle) : caisson 0,50 × 0,44 m à pans coupés, fond à
// 0,25 m sous l'axe ; poutres 140 × 470 mm de ±0,26 à ±0,40 m de l'axe ; axes d'oscillation Ø 70 à 0,24 m
// au-dessus de l'axe des roues ; rotules Ø 120 × 50 mm.
import { ROUE, ESSIEU_AR, inch } from '../dim.js';
import { sousOu } from '../outils.js';
import { MOT } from './P127.js';

/** Bride des moteurs de roue : face de montage à ±ZM (patins du cadre avant, 51-3/16 po hors tout). */
export const ZM = inch(51.1875 / 2);

/** Angles des dix trous de bride du moteur (repère du moteur, symétriques gauche / droite). */
export const anglesBride = () => Array.from({ length: MOT.bride.n }, (_, i) => Math.PI / 2 + ((i + 0.5) / MOT.bride.n) * Math.PI * 2);

/** Moteur de roue posé : bride contre la face ±ZM, moyeu vers l'extérieur (s = +1 droite, -1 gauche). */
export function poseMoteur(api, id, x, y, s, secours) {
  const m = api.S.group(sousOu(api, id, secours));
  return api.S.at(m, [x, y, s * ZM], s > 0 ? null : [0, Math.PI, 0]);
}

/**
 * Vis de bride des moteurs (M20 × 60) avec rondelle plate et rondelle frein, côté s : ajoute les pièces
 * refVis, refFrein, refPlate (une par exemplaire).
 */
export function visBride(api, x, y, s, [refVis, refFrein, refPlate]) {
  const { S } = api;
  const zf = s * (ZM + MOT.bride.e);
  for (const a of anglesBride()) {
    const px = x + s * Math.cos(a) * MOT.bride.rt, py = y + Math.sin(a) * MOT.bride.rt;
    const e = [0, 0, s * 0.35];
    api.part(refPlate, S.at(S.washer(0.0185, 0.0105, 0.003, 'zinc', { axis: 'z' }), [px, py, zf + s * 0.0015]), e);
    api.part(refFrein, S.at(S.washer(0.0175, 0.0112, 0.005, 'zinc', { axis: 'z' }), [px, py, zf + s * 0.0055]), e);
    api.part(refVis, S.at(S.bolt(0.02, 0.06, 'zinc', { axis: s > 0 ? 'z' : '-z' }), [px, py, zf + s * 0.008]), [0, 0, s * 0.5]);
  }
}

/** Forme de secours d'un moteur de roue (si P123 / P133 n'était pas disponible). */
export const moteurSecours = (api) => () => api.S.group(
  api.S.lathe([[0, -0.235], [0.13, -0.235], [0.13, 0], [MOT.bride.r, 0], [MOT.bride.r, 0.03], [0.18, 0.03], [0.13, 0.19], [0.15, 0.2], [0.15, MOT.moyeu.z], [0, MOT.moyeu.z]], 'blackCast', { axis: 'z', seg: 40 }),
);

export default function P181(api) {
  const { S } = api;
  const { at, group, box, extrude, merged } = S;
  const X = ESSIEU_AR, Y = ROUE.r;
  const ZP = ZM - 0.025; // face intérieure des flasques d'extrémité
  const yP = 0.24; // hauteur des axes d'oscillation au-dessus de l'axe des roues
  const xB = [0.26, 0.4]; // faces des poutres (distance à l'axe de l'essieu)
  const ySem = -0.11; // dessus des semelles du caisson

  // 9 — caisson porte-moteurs : tube soudé à pans coupés, flasques d'extrémité percés, semelles des poutres.
  {
    const g = group();
    const sec = [[-0.2, 0.19], [-0.25, 0.1], [-0.25, -0.1], [-0.15, -0.25], [0.15, -0.25], [0.25, -0.1], [0.25, 0.1], [0.2, 0.19]];
    const t = 0.016;
    const inn = [[-0.193, 0.174], [-0.234, 0.097], [-0.234, -0.096], [-0.141, -0.234], [0.141, -0.234], [0.234, -0.096], [0.234, 0.097], [0.193, 0.174]];
    // Section en (x, y), extrudée le long de z (longueur entre flasques).
    g.add(at(extrude(sec, 2 * ZP, 'red', { holes: [inn] }), [X, Y, 0]));
    const trous = [[0, 0, 0.142]];
    for (const a of anglesBride()) trous.push([Math.cos(a) * MOT.bride.rt, Math.sin(a) * MOT.bride.rt, 0.0095]);
    for (const s of [-1, 1]) {
      const tr = trous.map(([u, v, r]) => [s * u, v, r]);
      g.add(at(extrude(sec, 0.025, 'red', { holes: tr }), [X, Y, s * (ZP + 0.0125)]));
      g.add(at(S.weld([...sec, sec[0]].map(([u, v]) => [X + u, Y + v, s * ZP]), 0.009, 'red'), [0, 0, 0]));
    }
    // Semelles d'appui des poutres (devant et derrière), raidisseurs dessous.
    for (const sx of [-1, 1]) {
      g.add(box(0.2, 0.022, 1.12, 'red', { pos: [X + sx * 0.335, Y + ySem - 0.011, 0] }));
      for (const z of [-0.5, -0.32, 0, 0.32, 0.5]) {
        g.add(at(extrude([[-0.021, 0], [0.14, 0], [-0.067, -0.068]], 0.012, 'red'), [X + sx * 0.25, Y + ySem - 0.022, z], sx > 0 ? null : [0, Math.PI, 0]));
      }
    }
    api.part('9', g, [0, -0.45, 0]);
  }

  // 1 — poutres oscillantes (×2) : deux joues, dessus, semelle percée, moyeu de rotule au milieu.
  for (const sx of [-1, 1]) {
    const g = group();
    const prof = [[-0.55, ySem], [0.55, ySem], [0.55, 0.16], [0.42, 0.36], [-0.42, 0.36], [-0.55, 0.16]];
    for (const xf of xB) g.add(at(extrude(prof, 0.02, 'red', { holes: [[0, yP, 0.085]] }), [X + sx * (xf + (xf === xB[0] ? 0.01 : -0.01)), Y, 0], [0, -Math.PI / 2, 0]));
    const w = xB[1] - xB[0];
    g.add(box(w, 0.02, 0.84, 'red', { pos: [X + sx * (xB[0] + w / 2), Y + 0.35, 0] }));
    for (const s of [-1, 1]) g.add(at(box(w, 0.02, 0.24, 'red'), [X + sx * (xB[0] + w / 2), Y + 0.26, s * 0.485], [s * 0.99, 0, 0]));
    for (const s of [-1, 1]) g.add(box(w, 0.28, 0.02, 'red', { pos: [X + sx * (xB[0] + w / 2), Y + 0.02, s * 0.54] }));
    g.add(box(0.18, 0.025, 1.1, 'red', { pos: [X + sx * 0.335, Y + ySem + 0.0125, 0] }));
    // Moyeu de la rotule (tube traversant les deux joues).
    g.add(at(S.shell(0.085, 0.06, w + 0.03, 'red', { axis: 'x' }), [X + sx * (xB[0] + w / 2), Y + yP, 0]));
    api.part('1', g, [sx * 0.35, 0.25, 0], { labelAt: [X + sx * 0.33, Y + 0.36, 0.3] });
  }

  // 2 — rotules (bague extérieure et rotule à alésage), dans le moyeu de chaque poutre.
  for (const sx of [-1, 1]) {
    const xc = X + sx * 0.33;
    const g = group(
      S.ring(0.06, 0.05, 0.05, 'steel', { axis: 'x' }),
      S.lathe([[0.035, -0.032], [0.046, -0.032], [0.05, -0.016], [0.051, 0], [0.05, 0.016], [0.046, 0.032], [0.035, 0.032], [0.035, -0.032]], 'chrome', { axis: 'x', seg: 36 }),
    );
    api.part('2', at(g, [xc, Y + yP, 0]), [sx * 0.2, 0.55, 0]);
  }

  // 4 — axes d'oscillation (×2) : axe Ø 70 et plaque d'arrêt soudée côté extérieur, deux trous.
  for (const sx of [-1, 1]) {
    const x0 = X + sx * 0.2, x1 = X + sx * 0.5;
    const g = group(S.rod([x0, Y + yP, 0], [x1, Y + yP, 0], 0.035, 'steel', 28));
    const pl = extrude([[-0.05, -0.065], [0.05, -0.065], [0.05, 0.065], [-0.05, 0.065]], 0.016, 'steel', { holes: [[0, -0.042, 0.0085], [0, 0.042, 0.0085]] });
    g.add(at(pl, [x1 - sx * 0.008, Y + yP, 0], [0, Math.PI / 2, Math.PI / 2]));
    g.add(at(S.weldRing(0.036, 0.006, 'steel', { axis: 'x' }), [x1 - sx * 0.019, Y + yP, 0]));
    api.part('4', g, [sx * 0.6, 0.4, 0]);
    // 5, 6 — vis 5/8 × 1-1/2 et rondelles trempées de la plaque d'arrêt (×2 par axe).
    for (const dz of [-0.042, 0.042]) {
      api.part('6', at(S.washer(0.0175, 0.0085, 0.003, 'zinc', { axis: 'x' }), [x1 + sx * 0.0015, Y + yP, dz]), [sx * 0.7, 0.4, 0]);
      api.part('5', at(S.bolt(inch(0.625), inch(1.5), 'zinc', { axis: sx > 0 ? 'x' : '-x' }), [x1 + sx * 0.003, Y + yP, dz]), [sx * 0.8, 0.4, 0]);
    }
    // 3 / 7 — entretoises de part et d'autre de la poutre ; 8 — cales de 1/8 po (une contre chaque entretoise).
    const barre = (ep) => extrude([[-0.035, -0.08], [0.035, -0.08], [0.035, 0.08], [-0.035, 0.08]], ep, 'red', { holes: [[0, 0, 0.036]] });
    const xo = X + sx * (xB[1] + 0.03), xi = X + sx * (xB[0] - 0.035);
    api.part('3', at(barre(0.02), [xo, Y + yP, 0], [0, Math.PI / 2, 0]), [sx * 0.45, 0.5, 0]);
    api.part('8', at(barre(inch(0.125)), [xo - sx * 0.0125, Y + yP, 0], [0, Math.PI / 2, 0]), [sx * 0.4, 0.5, 0]);
    api.part('7', at(barre(0.02), [xi, Y + yP, 0], [0, Math.PI / 2, 0]), [sx * 0.25, 0.5, 0]);
    api.part('8', at(barre(inch(0.125)), [xi + sx * 0.0125, Y + yP, 0], [0, Math.PI / 2, 0]), [sx * 0.3, 0.5, 0]);
  }

  // 10, 11, 12 — vis 7/8 NF × 3 des poutres sur les semelles (8 par poutre), par en dessous.
  for (const sx of [-1, 1]) for (const dx of [0.3, 0.37]) for (const z of [-0.45, -0.2, 0.2, 0.45]) {
    const px = X + sx * dx, y0 = Y + ySem - 0.022;
    const e = [0, -0.35, 0];
    api.part('12', at(S.washer(0.0235, 0.0122, 0.004, 'zinc'), [px, y0 - 0.002, z]), e);
    api.part('11', at(S.washer(0.0195, 0.0118, 0.005, 'zinc'), [px, y0 - 0.0065, z]), e);
    api.part('10', at(S.bolt(inch(0.875), inch(3), 'zinc', { axis: '-y' }), [px, y0 - 0.009, z]), [0, -0.5, 0]);
  }

  // 13 — moteurs de roue 1012934 (P123) ; 14, 11, 15 — vis M20 de bride.
  for (const s of [-1, 1]) {
    api.part('13', poseMoteur(api, 'P123', X, Y, s, moteurSecours(api)), [0, 0, s * 0.45]);
    visBride(api, X, Y, s, ['14', '11', '15']);
  }

  // 16 — trappes du dessus ; 20 — trappes du dessous ; 17, 18, 19 — vis 3/8 × 5/8 (4 et 2 par trappe).
  const vis38 = (px, py, pz, dir, e) => {
    const sg = dir === 'y' ? 1 : -1;
    api.part('19', at(S.washer(0.0105, 0.0052, 0.002, 'zinc'), [px, py + sg * 0.001, pz]), e);
    api.part('18', at(S.washer(0.009, 0.0052, 0.0025, 'zinc'), [px, py + sg * 0.00325, pz]), e);
    api.part('17', at(S.bolt(inch(0.375), inch(0.625), 'zinc', { axis: dir }), [px, py + sg * 0.0045, pz]), e);
  };
  for (const s of [-1, 1]) {
    const yt = Y + 0.19 + 0.004, zc = s * 0.38;
    api.part('16', box(0.26, 0.008, 0.22, 'red', { r: 0.003, pos: [X, yt, zc] }), [0, 0.3, 0]);
    for (const [dx, dz] of [[-0.1, -0.08], [0.1, -0.08], [-0.1, 0.08], [0.1, 0.08]]) vis38(X + dx, yt + 0.004, zc + dz, 'y', [0, 0.4, 0]);
    const yb = Y - 0.25 - 0.004, zb = s * 0.24;
    api.part('20', box(0.24, 0.008, 0.2, 'red', { r: 0.003, pos: [X, yb, zb] }), [0, -0.3, 0]);
    for (const dz of [-0.075, 0.075]) vis38(X, yb - 0.004, zb + dz, '-y', [0, -0.4, 0]);
  }
  return { view: { dir: [1, 0.6, -1] } };
}
