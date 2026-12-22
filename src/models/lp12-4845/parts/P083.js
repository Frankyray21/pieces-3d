// P083 — Tuyauterie hydraulique 628-2442 (manuel 2011076, pages 58 à 61 ; feuilles P083 à P086) : circuit ouvert de la
// direction et des outils — pompe à cylindrée variable 75 cm³/tr 1013338 (P087), filtre de pression 70 gal/min
// (P099), valve logique (P097), distributeur de direction (P101), valve navette, manomètre, coupleurs rapides.
// Repère : REPÈRE DU PORTEUR (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, y vers le haut,
// z vers la droite ; posé à l'identité par P081 (et, par lui, par la ligne 7 de P028).
// Source du circuit : les pages 58 et 60 du manuel renvoient à un « dessin pleine grandeur en fin de section » qui
// N'EST PAS dans le PDF ; le circuit suit donc le schéma 628-2440 (« LP12 MPV open loop steering/implements », fin du
// manuel) : pompe → filtre de pression → valve logique (orifice 1) et entrée P du distributeur ; sortie 2 de la valve
// logique → coupleur de pression des outils ; T du distributeur et coupleur de retour → filtre de retour du
// réservoir ; détection de charge (LS) du distributeur et du coupleur LS → valve navette → orifice X de la pompe et
// orifice 3 de la valve logique ; manomètre sur le refoulement ; A / B du distributeur → les deux vérins de direction
// croisés. Implantation : pompe sur la bride arrière (prise auxiliaire SAE C) de la pompe d'avancement 1012935 (P117,
// ligne 1), elle-même sur la cloche de P051 (face à x = −1,30 m) : longueur de la pompe d'avancement estimée 0,30 m,
// face de la bride SAE C à x = −1,00 m, axe à y = 1,38 m (vilebrequin, P031) ; sous le capot de transmission (P047).
// Filtre de pression debout au coin avant droit du capot moteur (photo ph04, étiquette « HYDRAULIC PRESSURE FILTER ») ;
// distributeur sur la face avant du capot moteur ; tôle de cloison 626-5408 (4) au-dessus du caisson avant droit,
// portant la valve logique et la valve navette côté intérieur, les quatre coupleurs et le manomètre côté extérieur ;
// tôle 625-7708 (6) sur le dessus du cadre motorisé, devant les vérins de direction (P028, ligne 17), portant les
// deux tés de répartition. Retours au réservoir 628-3848 (P157, caisson avant droit) : aspiration par l'orifice bas de
// la face extérieure, retours au filtre de retour (P159), drains au couvercle et à la face extérieure.
// Cotes : brides code 61 (1 po : vis 3/8 × 1-1/4, 2 po : vis 1/2 × 1-3/4, d'après la liste), tailles des raccords
// d'après leurs désignations (n° de taille en 1/16 po), flexibles aux diamètres extérieurs du commerce ; places,
// longueurs et répartition des raccords le long des lignes ESTIMÉES (aucun dessin). Hors tout ≈ x −1,20 → −0,20,
// y 0,45 → 1,90, z −0,40 → 0,98 m.
import { corps, recalerSiSeul } from '../recalage.js';
import * as THREE from 'three';
import { inch } from '../dim.js';
import { sousOu, sansAjouts } from '../outils.js';
import { flexible } from '../cassette/souple.js';
import { POSE3848 } from './P155.js';
import { RES3848 } from './P157.js';

const I = inch;
// Pose des composants (repère du porteur).
export const HYD = {
  pompe: { pos: [-1.0, 1.38, 0], rot: [0, Math.PI, 0] }, // face de la bride SAE C, arbre vers l'arrière (−x)
  filtre: { pos: [-1.05, 1.86, 0.75], rot: [0, Math.PI / 2, 0] }, // dessus de la tête ; entrée côté −z
  distrib: { pos: [-1.09, 1.6, 0.2], rot: [0, Math.PI / 2, 0] }, // face des orifices vers +x, empilage vers −z
  logique: { pos: [-0.86, 1.29, 0.594 - I(1.75) / 2], rot: null },
  plaque4: { z: 0.6, t: I(0.375), x0: -0.975, x1: -0.545, y0: 1.235, y1: 1.475 },
  plaque6: { y: 0.955, t: I(0.375), x0: -0.84, x1: -0.68, z: 0.1 },
};

// Diamètre du filet (m) d'après le n° de taille du raccord (1/16 po) ; rayon extérieur des flexibles.
const FIL = { 2: I(5 / 16), 4: I(7 / 16), 5: I(1 / 2), 6: I(9 / 16), 8: I(0.75), 10: I(0.875), 12: I(1.0625), 16: I(1.3125), 20: I(1.625), 24: I(1.875), 32: I(2.5) };
const RF = { 4: 0.0093, 6: 0.0108, 8: 0.0127, 10: 0.0148, 12: 0.0168, 16: 0.0205, 32: 0.031 };

export default function P083(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, extrude } = S;
  const V = (a) => new THREE.Vector3(...a);
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

  // ------------------------------------------------------------ outils de pose
  /** Base orthonormée : Y = dir, Z = « vers » rendu perpendiculaire. */
  const base = (dir, vers) => {
    const Y = V(dir).normalize();
    let Z = V(vers || [0, 1, 0]);
    Z.addScaledVector(Y, -Z.dot(Y));
    if (Z.lengthSq() < 1e-8) Z = Math.abs(Y.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), Z.addScaledVector(Y, -Z.dot(Y));
    Z.normalize();
    const X = new THREE.Vector3().crossVectors(Y, Z);
    return new THREE.Matrix4().makeBasis(X, Y, Z);
  };
  /** Pose un objet construit selon +Y (origine sur la face de l'orifice) ; renvoie l'objet et ses sorties (monde). */
  const pose = (r, pos, dir, vers) => {
    const m = base(dir, vers);
    const g = group(r.obj);
    g.quaternion.setFromRotationMatrix(m);
    g.position.set(...pos);
    const outs = r.outs.map(({ p, d }) => ({
      p: V(p).applyMatrix4(m).add(V(pos)).toArray(),
      d: V(d).applyMatrix4(new THREE.Matrix4().extractRotation(m)).normalize().toArray(),
    }));
    return { obj: g, outs, dir };
  };

  // ------------------------------------------------------------ raccords (construits selon +Y depuis la face de l'orifice)
  const ZN = 'zinc';
  /** Six-pans de surplat af, de y0 à y1. */
  const hex = (af, y0, y1, mat = ZN) => at(cyl(af / 2 / Math.cos(Math.PI / 6), y1 - y0, mat, { seg: 6 }), [0, (y0 + y1) / 2, 0]);
  /** Embout JIC 37° fileté de y = a à y = b (rayon du filet r). */
  const embout = (r, a, b, mat = ZN) => lathe([[0, a], [r * 0.82, a], [r * 0.82, a + (b - a) * 0.15],
    ...S.thread(r, a + (b - a) * 0.2, b - (b - a) * 0.25, { pitch: r * 0.3, maxTurns: 5, chamferBottom: false }),
    [r * 0.66, b], [r * 0.4, b], [r * 0.4, b - 0.001], [0, b - 0.001]], mat, { seg: 14 });
  /** Queue ORB (filet droit + joint) dans l'orifice, sous la face. */
  const queue = (r) => group(lathe([[0, -r * 1.2], [r * 0.9, -r * 1.2], [r, -r * 1.05], [r, 0], [0, 0]], ZN, { seg: 14 }), at(S.torus(r * 0.92, r * 0.09, 'rubber'), [0, r * 0.12, 0]));
  /** Branche filetée le long de l'axe local u depuis le centre c. */
  const branche = (r, c, u, l0, l1) => {
    const b = embout(r, l0, l1);
    const g = group(b);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(u).normalize());
    g.position.set(...c);
    return g;
  };
  /**
   * Raccord : 'droit' (adaptateur), 'coude' (90°), 'coude45', 'te' (sortie dans l'axe + branche +z), 'reduc'
   * (adaptateur à deux tailles), 'manchon'. d = diamètre du filet côté orifice, d2 = côté flexible.
   */
  const raccord = (kind, d, d2 = d) => {
    const r = d / 2, r2 = d2 / 2, af = d * 1.18, hh = d * 0.32;
    const g = group(queue(r * 0.95), hex(af, 0, hh));
    const outs = [];
    if (kind === 'droit' || kind === 'reduc' || kind === 'manchon') {
      const L = hh + d2 * 1.15;
      g.add(embout(r2, hh, L));
      if (kind === 'reduc') g.add(hex(d2 * 1.18, hh, hh + d2 * 0.25));
      outs.push({ p: [0, L, 0], d: [0, 1, 0] });
    } else {
      const yc = hh + d2 * 0.55, s = d2 * 0.52;
      g.add(lathe([[0, hh], [r2 * 0.9, hh], [r2 * 0.9, yc]], ZN, { seg: 14 }));
      g.add(box(s * 2, s * 2, s * 2, ZN, { r: s * 0.35, pos: [0, yc, 0] }));
      const c = [0, yc, 0];
      if (kind === 'coude' || kind === 'te') {
        g.add(branche(r2, c, [0, 0, 1], s * 0.9, s + d2 * 0.95));
        outs.push({ p: [0, yc, s + d2 * 0.95], d: [0, 0, 1] });
      }
      if (kind === 'coude45') {
        const u = [0, Math.SQRT1_2, Math.SQRT1_2];
        g.add(branche(r2, c, u, s * 0.9, s + d2 * 0.95));
        outs.push({ p: add(c, u, s + d2 * 0.95), d: u });
      }
      if (kind === 'te') {
        g.add(branche(r2, c, [0, 1, 0], s * 0.9, s + d2 * 0.95));
        outs.push({ p: [0, yc + s + d2 * 0.95, 0], d: [0, 1, 0] });
      }
    }
    return { obj: g, outs };
  };
  /** Raccord de cloison : corps fileté au travers d'une tôle d'épaisseur t (milieu de la tôle à l'origine, +Y vers l'extérieur). */
  const cloison = (d, t, { coudeInt = false } = {}) => {
    const r = d / 2, hh = d * 0.32;
    const yi = -t / 2;
    const g = group(
      lathe([[0, yi - 0.002], [r, yi - 0.002], ...S.thread(r, yi, t / 2 + d * 0.55, { pitch: r * 0.25, maxTurns: 7, chamferBottom: false }), [r * 0.8, t / 2 + d * 0.6], [0, t / 2 + d * 0.6]], ZN, { seg: 16 }),
      hex(d * 1.18, yi - hh, yi),
      embout(r, t / 2 + d * 0.55, t / 2 + d * 1.15),
    );
    const outs = [{ p: [0, t / 2 + d * 1.15, 0], d: [0, 1, 0] }];
    if (coudeInt) {
      const yc = yi - hh - d * 0.5, s = d * 0.5;
      g.add(box(s * 2, s * 2, s * 2, ZN, { r: s * 0.35, pos: [0, yc, 0] }));
      g.add(branche(r, [0, yc, 0], [-1, 0, 0], s * 0.9, s + d * 0.95));
      outs.push({ p: [-(s + d * 0.95), yc, 0], d: [-1, 0, 0] });
    } else {
      const e = embout(r, 0, d * 1.0);
      g.add(at(group(e), [0, yi - hh, 0], [Math.PI, 0, 0]));
      outs.push({ p: [0, yi - hh - d * 1.0, 0], d: [0, -1, 0] });
    }
    return { obj: g, outs };
  };
  /** Contre-écrou de cloison (2082) : six-pans plat percé, posé sur la face de la tôle. */
  const contreEcrou = (d) => ({ obj: at(S.nut(d * 1.35, d * 0.3, ZN), [0, d * 0.15, 0]), outs: [] });
  /** Demi-coupleur rapide le long de +Y : 'F' femelle (douille moletée), 'M' mâle (nez lisse). */
  const coupleur = (kind, d) => {
    const r = d / 2;
    const g = group(queue(r * 0.95), hex(d * 1.25, 0, d * 0.4));
    let L;
    if (kind === 'F') {
      L = d * 2.6;
      g.add(lathe([[0, d * 0.4], [r * 1.25, d * 0.4], [r * 1.25, d * 0.9], [r * 1.45, d * 0.95], [r * 1.45, d * 2.2], [r * 1.3, L], [r * 0.7, L], [r * 0.7, L - 0.002], [0, L - 0.002]], ZN, { seg: 20 }));
      for (let k = 0; k < 4; k++) g.add(at(S.ring(r * 1.47, r * 1.4, d * 0.08, 'steel', { seg: 20 }), [0, d * (1.2 + k * 0.25), 0]));
    } else {
      L = d * 2.3;
      g.add(lathe([[0, d * 0.4], [r * 1.0, d * 0.4], [r * 1.0, d * 1.4], [r * 0.85, d * 1.5], [r * 0.85, d * 1.9], [r * 0.95, d * 1.95], [r * 0.95, d * 2.1], [r * 0.6, L], [0, L]], 'steel', { seg: 20 }));
    }
    return { obj: g, outs: [{ p: [0, L, 0], d: [0, 1, 0] }] };
  };
  /** Bouchon ou capuchon anti-poussière (5657 / 5659) au bout d'un coupleur, attaché par une cordelette. */
  const capuchon = (kind, d) => {
    const r = d / 2;
    const g = kind === 'F'
      ? group(lathe([[0, -d * 0.5], [r * 0.6, -d * 0.5], [r * 0.65, 0], [r * 1.5, 0], [r * 1.5, d * 0.35], [0, d * 0.35]], 'rubber', { seg: 18 }))
      : group(lathe([[0, -d * 0.02], [r * 1.25, -d * 0.02], [r * 1.25, d * 0.8], [r * 1.05, d * 0.9], [0, d * 0.9]], 'rubber', { seg: 18 }));
    g.add(at(S.tube([[r * 1.3, d * 0.2, 0], [r * 2.4, -d * 0.6, 0], [r * 1.8, -d * 1.6, 0]], 0.0012, 'black'), [0, 0, 0]));
    return { obj: g, outs: [] };
  };

  /** Flexible entre deux sorties de raccord (points intermédiaires facultatifs). */
  let rang = 0;
  const flex = (a, b, mids, n, k = 0.035, o = {}) => flexible(S, [a.p, add(a.p, a.d, k), ...mids, add(b.p, b.d, k), b.p], RF[n], { cle: `P083 ${++rang}`, ...o });

  // ------------------------------------------------------------ 1 — pompe à cylindrée variable (P087)
  const P = HYD.pompe;
  const pp = (l) => [P.pos[0] - l[0], P.pos[1] + l[1], -l[2]]; // repère pompe → porteur (rotation π autour de y)
  api.part('1', at(group(sousOu(api, 'P087', () => group(
    at(cyl(0.076, 0.17, 'blackCast', { axis: 'x' }), [-0.1, 0, 0]),
    box(0.072, 0.164, 0.164, 'blackCast', { r: 0.008, pos: [-0.224, 0, 0] }),
    box(0.15, 0.24, 0.018, 'blackCast', { r: 0.02, pos: [-0.009, 0, 0] }).rotateY(Math.PI / 2),
  ))), P.pos, P.rot), [0.25, 0.1, 0]);

  // Orifices de la pompe (repère du porteur).
  const pRef = { p: pp([-0.224, -0.01, 0.094]), d: [0, 0, -1] }; // refoulement (bride 1 po), côté gauche
  const pAsp = { p: pp([-0.224, -0.01, -0.094]), d: [0, 0, 1] }; // aspiration (bride 2 po), côté droit
  const pDrain = { p: pp([-0.09, 0.085, 0]), d: [0, 1, 0] }; // carter (dessus)
  const pDrainB = { p: pp([-0.05, -0.085, 0]), d: [0, -1, 0] }; // carter (dessous)
  const pX = { p: pp([-0.2015, 0.125, -0.015]), d: [-1, 0, 0] }; // pilotage X du bloc de commande

  // Bride code 61 : deux demi-brides de part et d'autre de la tête (ex : entraxe des vis selon x, ey selon y).
  const demiBrides = (port, ex, ey, ep, rCol, mat = 'steel') => {
    const g = group();
    for (const s of [-1, 1]) {
      const w = ex * 2 + 0.024, y0 = s > 0 ? rCol * 0.15 : -ey - 0.012, y1 = s > 0 ? ey + 0.012 : -rCol * 0.15;
      const pts = [[-w / 2, y0], [w / 2, y0], [w / 2, y1], [-w / 2, y1]];
      g.add(at(extrude(pts, ep, mat, { holes: [[-ex, s * ey, I(0.21)], [ex, s * ey, I(0.21)], [0, 0, rCol]], bevel: 0.001 }), [0, 0, 0]));
    }
    // Plan de la bride : XY local, épaisseur selon z local = direction de l'orifice.
    const o = group(g);
    const m = base(port.d, [0, 1, 0]);
    // base() met Y = dir : on veut Z = dir. Rotation propre : z local → dir.
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(port.d));
    o.position.set(...add(port.p, port.d, ep / 2));
    void m;
    return o;
  };
  // Vis de bride (têtes côté extérieur), rondelle plate et rondelle Grower sous la tête.
  const visBride = (port, ex, ey, ep, d, L, refs) => {
    const out = [];
    const ax = port.d[2] > 0 ? 'z' : '-z';
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const z0 = port.p[2] + port.d[2] * ep;
      const p = [port.p[0] - sx * ex, port.p[1] + sy * ey, z0];
      const tf = d * 0.18, tg = d * 0.22;
      out.push([refs[1], at(S.washer(d * 1.05, d * 0.53, tf, 'zinc', { axis: 'z' }), [p[0], p[1], z0 + port.d[2] * tf / 2])]);
      out.push([refs[2], at(S.washer(d * 0.9, d * 0.52, tg, 'zinc', { axis: 'z' }), [p[0], p[1], z0 + port.d[2] * (tf + tg / 2)])]);
      out.push([refs[0], S.bolt(d, L, 'zinc', { axis: ax === 'z' ? 'z' : '-z', pos: [p[0], p[1], z0 + port.d[2] * (tf + tg)] })]);
    }
    return out;
  };
  // Le boulon de S.bolt a sa tige le long de −axe : pour une tige qui entre dans la pompe (sens −d), axe = d.
  const exploser = (d, k) => [d[0] * k, d[1] * k, d[2] * k];

  // 10 — trousse de bride FF593-16 (refoulement) ; 73 / 74 / 75 — ses vis 3/8 × 1-1/4, rondelles plates et Grower.
  api.part('10', demiBrides(pRef, 0.019, 0.0265, 0.015, 0.0185), exploser(pRef.d, 0.1));
  for (const [ref, o] of visBride(pRef, 0.019, 0.0265, 0.015, I(0.375), I(1.25), ['73', '74', '75'])) api.part(ref, o, exploser(pRef.d, 0.16));
  // 17 — trousse de bride FF593-32 (aspiration, côté pompe) ; 44 / 45 / 46 — vis 1/2 × 1-3/4, rondelles.
  api.part('17', demiBrides(pAsp, 0.024, 0.039, 0.02, 0.03), exploser(pAsp.d, 0.1));
  for (const [ref, o] of visBride(pAsp, 0.024, 0.039, 0.02, I(0.5), I(1.75), ['44', '45', '46'])) api.part(ref, o, exploser(pAsp.d, 0.16));

  // 13 — tête de bride 2062-20-16 du refoulement : collet pris dans les demi-brides, fût, embout -16 ; deux
  // orifices de contrôle sur le fût (manomètre dessus, prise de pression devant).
  const teteBride = (port, rCol, rFut, Lf, dOut, gauges = false) => {
    const g = group(
      lathe([[0, 0], [rCol, 0], [rCol, 0.008], [rFut, 0.012], [rFut, Lf], [0, Lf]], 'steel', { seg: 24 }),
      embout(dOut / 2, Lf, Lf + dOut * 1.1, 'steel'),
    );
    if (gauges) {
      g.add(at(cyl(0.009, 0.012, 'steel', { seg: 16 }), [0, Lf * 0.6, rFut + 0.004], [Math.PI / 2, 0, 0]));
      g.add(at(cyl(0.009, 0.012, 'steel', { seg: 16 }), [rFut + 0.004, Lf * 0.6, 0], [0, 0, Math.PI / 2]));
    }
    return { obj: g, outs: [{ p: [0, Lf + dOut * 1.1, 0], d: [0, 1, 0] }, { p: [0, Lf * 0.6, rFut + 0.01], d: [0, 0, 1] }, { p: [rFut + 0.01, Lf * 0.6, 0], d: [1, 0, 0] }] };
  };
  const t13 = pose(teteBride(pRef, 0.0185, 0.015, 0.05, FIL[16], true), pRef.p, pRef.d, [0, 1, 0]);
  api.part('13', t13.obj, exploser(pRef.d, 0.22));
  const [t13Out, t13G1, t13G2] = t13.outs;
  // 77 — tête de bride 500024-32-32 de l'aspiration (fût à cannelures pour flexible d'aspiration).
  const t77 = pose(teteBride(pAsp, 0.03, 0.026, 0.07, FIL[32] * 0.9), pAsp.p, pAsp.d, [0, 1, 0]);
  api.part('77', t77.obj, exploser(pAsp.d, 0.22));
  // 47 — coude 202702-4-6 sur l'orifice de manomètre ; 52 — adaptateur 2021-8-4 et 61 — coupleur femelle de prise de pression.
  const r47 = pose(raccord('coude', FIL[4], FIL[4]), t13G1.p, t13G1.d, [1, 0, 0]);
  api.part('47', r47.obj, [0, 0.08, 0]);
  const r52 = pose(raccord('reduc', FIL[8] * 0.7, FIL[4]), t13G2.p, t13G2.d, [0, 1, 0]);
  api.part('52', r52.obj, [0.06, 0, 0]);
  const c61 = pose(coupleur('F', FIL[4]), r52.outs[0].p, r52.outs[0].d, [0, 1, 0]);
  api.part('61', c61.obj, [0.12, 0, 0]);
  // 16 — bouchon de l'orifice de vidange du dessous.
  api.part('16', at(group(hex(I(0.75), 0, 0.008), lathe([[0, -0.012], [0.008, -0.012], [0.008, 0], [0, 0]], ZN, { seg: 12 }), at(cyl(0.004, 0.0012, 'blackOxide', { seg: 6 }), [0, 0.0085, 0])), pDrainB.p, [Math.PI, 0, 0]), [0, -0.08, 0]);
  // 29 (1/2) — coude 45° 203002-8-8 sur le drain du carter, tourné vers la droite.
  const r29a = pose(raccord('coude45', FIL[8]), pDrain.p, pDrain.d, [0, 0, 1]);
  api.part('29', r29a.obj, [0, 0.08, 0]);
  // 34 (1/3) — raccord à gicleur 2216-2-5 et 37 — adaptateur 2022-4-4 sur l'orifice X.
  const r34a = pose(raccord('droit', FIL[2], FIL[2]), pX.p, pX.d, [0, 1, 0]);
  api.part('34', r34a.obj, [-0.05, 0.04, 0]);
  const r37 = pose(raccord('coude', FIL[4]), r34a.outs[0].p, r34a.outs[0].d, [0, 0, 1]); // (coude vers la droite, sous le dessus du capot de transmission)
  api.part('37', r37.obj, [-0.07, 0.08, 0]);

  // ------------------------------------------------------------ 3 — filtre de pression (P099) ; 72 — élément filtrant
  const F = HYD.filtre;
  const fp = (l) => [F.pos[0] + l[2], F.pos[1] + l[1], F.pos[2] - l[0]]; // repère filtre → porteur (rotation +π/2)
  api.part('3', at(group(sansAjouts(sousOu(api, 'P099', () => group(
    box(0.142, 0.138, 0.115, 'darkSteel', { r: 0.004, pos: [0, -0.069, 0] }),
    at(cyl(0.057, 0.3, 'darkSteel'), [0, -0.29, 0]),
  )))), F.pos, F.rot), [0, 0.2, 0.25]);
  // Élément 1010751 : plis en étoile, tube central perforé, flasques (dans la cuve).
  {
    const n = 36, ro = 0.042, ri = 0.03, pts = [];
    for (let k = 0; k < 2 * n; k++) { const q = (k / (2 * n)) * Math.PI * 2; const r = k % 2 ? ri : ro; pts.push([Math.cos(q) * r, Math.sin(q) * r]); }
    const y0 = -0.152, y1 = -0.405, Le = y0 - y1;
    const g = group(at(extrude(pts, Le, 'cream', { holes: [[0, 0, 0.022]] }), [0, (y0 + y1) / 2, 0], [Math.PI / 2, 0, 0]));
    g.add(at(S.shell(0.022, 0.02, Le, 'steel', { seg: 32 }), [0, (y0 + y1) / 2, 0]));
    g.add(at(S.ring(0.044, 0.022, 0.004, 'steel', { seg: 40 }), [0, y0, 0]), at(cyl(0.044, 0.004, 'steel', { seg: 40 }), [0, y1, 0]));
    g.userData.hasInterior = true;
    api.part('72', at(g, F.pos, F.rot), [0, -0.55, 0.25]);
  }
  const fIn = { p: fp([0.0732, -0.058, 0]), d: [0, 0, -1] };
  const fOut = { p: fp([-0.0732, -0.058, 0]), d: [0, 0, 1] };
  // 13 (2/2) — adaptateur -24 / -16 à l'entrée ; 20 — réduction 221501-16-12 et 18 — té 203005-12-12 à la sortie.
  const r13b = pose(raccord('reduc', FIL[24], FIL[16]), fIn.p, fIn.d, [0, 1, 0]);
  api.part('13', r13b.obj, [0, 0, -0.08]);
  const r20 = pose(raccord('reduc', FIL[24], FIL[12]), fOut.p, fOut.d, [0, 1, 0]);
  api.part('20', r20.obj, [0, 0, 0.08]);
  const r18 = pose(raccord('te', FIL[12]), r20.outs[0].p, r20.outs[0].d, [0, -1, 0]);
  api.part('18', r18.obj, [0, 0, 0.16]);
  const [t18Br, t18Run] = r18.outs;

  // ------------------------------------------------------------ 5 — distributeur de direction (P101)
  const D = HYD.distrib;
  const dp = (l) => [D.pos[0] + l[2], D.pos[1] + l[1], D.pos[2] - l[0]];
  api.part('5', at(group(sousOu(api, 'P101', () => group(
    box(0.12, 0.11, 0.108, 'blackCast', { r: 0.003 }),
    at(cyl(0.0035, 0.12, 'chrome'), [0, 0.11, 0]),
  ))), D.pos, D.rot), [0.25, 0.15, 0]);
  const dA = { p: dp([0, 0.0175, 0.054]), d: [1, 0, 0] };
  const dB = { p: dp([0, -0.0175, 0.054]), d: [1, 0, 0] };
  const dP = { p: dp([0.0485, 0.036, 0.054]), d: [1, 0, 0] };
  const dT = { p: dp([0.0485, -0.036, 0.054]), d: [1, 0, 0] };
  const dLS = { p: dp([0.0725, -0.005, 0]), d: [0, 0, -1] };
  // 19 — coudes 202702-10-08 sur A et B (A vers la droite, B vers la gauche) ; 14 (3/3) — coude sur P ;
  // 11 — adaptateur 2024-12-12 sur T ; 34 (3/3) + 43 (1/3) — gicleur et coude sur LS.
  const r19a = pose(raccord('coude', FIL[10], FIL[8]), dA.p, dA.d, [0, 0, 1]);
  api.part('19', r19a.obj, [0.08, 0.02, 0.04]);
  const r19b = pose(raccord('coude', FIL[10], FIL[8]), dB.p, dB.d, [0, 0, -1]);
  api.part('19', r19b.obj, [0.08, -0.02, -0.04]);
  const r14c = pose(raccord('coude', FIL[12]), dP.p, dP.d, [0, 1, 0]);
  api.part('14', r14c.obj, [0.08, 0.04, 0]);
  const r11 = pose(raccord('droit', FIL[12]), dT.p, dT.d, [0, 1, 0]);
  api.part('11', r11.obj, [0.1, 0, 0]);
  const r34c = pose(raccord('droit', FIL[2], FIL[2]), dLS.p, dLS.d, [0, 1, 0]);
  api.part('34', r34c.obj, [0, 0, -0.06]);
  const r43a = pose(raccord('coude', FIL[6], FIL[4]), r34c.outs[0].p, r34c.outs[0].d, [1, 0, 0]);
  api.part('43', r43a.obj, [0, 0.03, -0.1]);

  // ------------------------------------------------------------ 4 — tôle de cloison 626-5408 (au-dessus du caisson avant droit)
  const T4 = HYD.plaque4;
  const zo = T4.z + T4.t / 2, zi = T4.z - T4.t / 2; // faces extérieure et intérieure
  const trous4 = { LS: [-0.74, 1.4], P: [-0.66, 1.42], T: [-0.66, 1.29], Dr: [-0.59, 1.36], G: [-0.94, 1.3] };
  {
    const w = T4.x1 - T4.x0, h = T4.y1 - T4.y0, xc = (T4.x0 + T4.x1) / 2;
    const holes = Object.values(trous4).map(([x, y]) => [x - xc, y - T4.y0, 0.012]);
    holes.push([T4.x0 + 0.08 - xc, 0.16, I(0.2)], [T4.x0 + 0.08 - xc, 0.2, I(0.2)]);
    const r = 0.012;
    const contour = [[-w / 2, 0], [w / 2, 0], [w / 2, h - r], [w / 2 - r, h], [-w / 2 + r, h], [-w / 2, h - r]];
    const g = group(at(extrude(contour, T4.t, 'red', { holes }), [xc, T4.y0, T4.z]));
    // Pied plié vers l'intérieur, deux trous de fixation sur le caisson.
    g.add(at(S.plate(w, 0.08, T4.t, 'red', { holes: [[-w / 2 + 0.05, 0, I(0.22)], [w / 2 - 0.05, 0, I(0.22)]] }), [xc, T4.y0 + T4.t / 2, T4.z - 0.04 + T4.t / 2]));
    g.add(at(cyl(T4.t, w, 'red', { axis: 'x', seg: 12 }), [xc, T4.y0 + T4.t * 0.5, T4.z - T4.t * 0.2]));
    api.part('4', g, [0, 0, 0.35]);
  }
  const cl = (x, y) => [x, y, T4.z]; // centre d'un trou de la tôle 4

  // 2 — valve logique (P097) contre la face intérieure, orifice 2 vers l'arrière, 3 vers l'avant, 1 dessous.
  const Lg = HYD.logique, L97 = I(3.5), H97 = I(3.0);
  api.part('2', at(group(sousOu(api, 'P097', () => box(L97, H97, I(1.75), 'zinc', { r: 0.002, pos: [0, H97 / 2, 0] }))), Lg.pos), [0, 0.05, -0.2]);
  const lg1 = { p: add(Lg.pos, [-L97 * 0.08, 0, 0]), d: [0, -1, 0] };
  const lg2 = { p: add(Lg.pos, [-L97 / 2 - 0.0006, H97 * 0.42, 0]), d: [-1, 0, 0] };
  const lg3 = { p: add(Lg.pos, [L97 / 2 + 0.0006, H97 * 0.62, 0]), d: [1, 0, 0] };
  // 14 (1/3 et 2/3) — coudes 202702-12-12 sur les orifices 1 et 2.
  const r14a = pose(raccord('coude', FIL[12]), lg1.p, lg1.d, [-1, 0, 0]);
  api.part('14', r14a.obj, [0, -0.06, -0.2]);
  const r14b = pose(raccord('coude', FIL[12]), lg2.p, lg2.d, [0, -1, 0]);
  api.part('14', r14b.obj, [-0.06, 0, -0.2]);
  // 34 (2/3) gicleur + 35 (2/2) adaptateur 2024-2-4 sur l'orifice 3 (pilotage).
  const r34b = pose(raccord('droit', FIL[2], FIL[2]), lg3.p, lg3.d, [0, 1, 0]);
  api.part('34', r34b.obj, [0.03, 0, -0.2]);
  const r35b = pose(raccord('reduc', FIL[2], FIL[4]), r34b.outs[0].p, r34b.outs[0].d, [0, 1, 0]);
  api.part('35', r35b.obj, [0.06, 0, -0.2]);

  // 7 — valve navette #6 SAE : bloc à trois orifices contre la face intérieure (entrée 1 vers l'avant, entrée 2 au
  // travers de la tôle vers le coupleur LS, sortie dessus).
  const nav = [trous4.LS[0], trous4.LS[1], zi - 0.0175];
  {
    const g = group(box(0.045, 0.04, 0.035, 'zinc', { r: 0.003, pos: nav }));
    g.add(at(cyl(I(0.4), 0.012, 'steel', { seg: 6 }), [nav[0] - 0.0285, nav[1], nav[2]], [0, 0, Math.PI / 2]));
    for (const z of [-0.008, 0.008]) g.add(at(box(0.004, 0.003, 0.0006, 'darkSteel'), [nav[0], nav[1] - 0.012, nav[2] + z], [0, 0, 0]));
    api.part('7', g, [0, 0.05, -0.2]);
  }
  const nIn1 = { p: [nav[0] + 0.0225, nav[1], nav[2]], d: [1, 0, 0] };
  const nOut = { p: [nav[0], nav[1] + 0.02, nav[2]], d: [0, 1, 0] };
  const nIn2 = { p: [nav[0], nav[1], zi], d: [0, 0, 1] };
  // 43 (2/3, 3/3) — coudes 202702-6-4 sur l'entrée 1 et la sortie ; 42 — té 2028-2-4 sur la sortie.
  const r43b = pose(raccord('coude', FIL[6], FIL[4]), nIn1.p, nIn1.d, [0, -1, 0]);
  api.part('43', r43b.obj, [0.05, 0, -0.2]);
  const r43c = pose(raccord('droit', FIL[6], FIL[4]), nOut.p, nOut.d, [0, 1, 0]);
  api.part('43', r43c.obj, [0, 0.05, -0.2]);
  const r42 = pose(raccord('te', FIL[4]), r43c.outs[0].p, r43c.outs[0].d, [-1, 0, 0]);
  api.part('42', r42.obj, [0, 0.1, -0.2]);
  // 48 — mamelon S3647-6-6 de l'entrée 2 au travers de la tôle ; 68 — raccord de cloison 2081-12-4 ; 54 (2/2) —
  // contre-écrou 2082-12 ; 35 (1/2) — adaptateur ; 70 — coupleur mâle -4 et 71 — capuchon 5657-4 (ligne LS).
  {
    const m48 = pose(raccord('manchon', FIL[6], FIL[6]), nIn2.p, nIn2.d, [0, 1, 0]);
    api.part('48', m48.obj, [0, 0, -0.12]);
    const b68 = pose(cloison(FIL[12] * 0.6, T4.t), cl(...trous4.LS), [0, 0, 1], [0, 1, 0]);
    api.part('68', b68.obj, [0, 0, 0.08]);
    api.part('54', pose(contreEcrou(FIL[12] * 0.6), [nav[0], nav[1], zo], [0, 0, 1], [0, 1, 0]).obj, [0, 0, 0.12]);
    const a35 = pose(raccord('reduc', FIL[6], FIL[4]), b68.outs[0].p, b68.outs[0].d, [0, 1, 0]);
    api.part('35', a35.obj, [0, 0, 0.16]);
    const c70 = pose(coupleur('M', FIL[4]), a35.outs[0].p, a35.outs[0].d, [0, 1, 0]);
    api.part('70', c70.obj, [0, 0, 0.22]);
    api.part('71', pose(capuchon('M', FIL[4]), c70.outs[0].p, c70.outs[0].d, [0, 1, 0]).obj, [0, 0, 0.3]);
  }
  // Ligne de pression des outils : 65 — cloison 2092-12-12, 54 (1/2) contre-écrou, 62 (2/2) adaptateur côté
  // intérieur, 66 — coupleur mâle 5602-12-12 et 67 — capuchon 5657-12.
  let bP, bT, bDr;
  {
    bP = pose(cloison(FIL[12], T4.t), cl(...trous4.P), [0, 0, 1], [0, 1, 0]);
    api.part('65', bP.obj, [0, 0, 0.08]);
    api.part('54', pose(contreEcrou(FIL[12]), [trous4.P[0], trous4.P[1], zo], [0, 0, 1], [0, 1, 0]).obj, [0, 0, 0.12]);
    const c66 = pose(coupleur('M', FIL[12]), bP.outs[0].p, bP.outs[0].d, [0, 1, 0]);
    api.part('66', c66.obj, [0, 0, 0.2]);
    api.part('67', pose(capuchon('M', FIL[12]), c66.outs[0].p, c66.outs[0].d, [0, 1, 0]).obj, [0, 0, 0.3]);
    const a62 = pose(raccord('droit', FIL[12]), bP.outs[1].p, bP.outs[1].d, [0, 1, 0]);
    api.part('62', a62.obj, [0, 0, -0.1]);
    bP.int = a62.outs[0];
  }
  // Ligne de retour des outils : 49 — cloison 2081-24-12, 76 (3/3) contre-écrou 2082-16, 50 — coude 203102-12-12
  // côté intérieur, 63 — coupleur femelle -12 et 64 — bouchon 5659-12.
  {
    bT = pose(cloison(FIL[16], T4.t), cl(...trous4.T), [0, 0, 1], [0, 1, 0]);
    api.part('49', bT.obj, [0, 0, 0.08]);
    api.part('76', pose(contreEcrou(FIL[16]), [trous4.T[0], trous4.T[1], zo], [0, 0, 1], [0, 1, 0]).obj, [0, 0, 0.12]);
    const r50 = pose(raccord('coude', FIL[12]), bT.outs[1].p, bT.outs[1].d, [0, -1, 0]);
    api.part('50', r50.obj, [0, -0.04, -0.1]);
    bT.int = r50.outs[0];
    const c63 = pose(coupleur('F', FIL[12]), bT.outs[0].p, bT.outs[0].d, [0, 1, 0]);
    api.part('63', c63.obj, [0, 0, 0.2]);
    api.part('64', pose(capuchon('F', FIL[12]), c63.outs[0].p, c63.outs[0].d, [0, 1, 0]).obj, [0, 0, 0.3]);
  }
  // Ligne de drain des outils : 55 — cloison S3848-8-8, 53 — contre-écrou 2082-8, 29 (2/2) — coude 45° côté
  // intérieur, 56 — coupleur femelle -10 et 57 — bouchon 5659-10.
  {
    bDr = pose(cloison(FIL[8], T4.t), cl(...trous4.Dr), [0, 0, 1], [0, 1, 0]);
    api.part('55', bDr.obj, [0, 0, 0.08]);
    api.part('53', pose(contreEcrou(FIL[8]), [trous4.Dr[0], trous4.Dr[1], zo], [0, 0, 1], [0, 1, 0]).obj, [0, 0, 0.12]);
    const r29b = pose(raccord('coude45', FIL[8]), bDr.outs[1].p, bDr.outs[1].d, [0, -1, 0]);
    api.part('29', r29b.obj, [0, -0.04, -0.1]);
    bDr.int = r29b.outs[0];
    const c56 = pose(coupleur('F', FIL[10]), bDr.outs[0].p, bDr.outs[0].d, [0, 1, 0]);
    api.part('56', c56.obj, [0, 0, 0.2]);
    api.part('57', pose(capuchon('F', FIL[10]), c56.outs[0].p, c56.outs[0].d, [0, 1, 0]).obj, [0, 0, 0.3]);
  }
  // Manomètre : 69 — cloison coudée 2083-4-4S (coude côté extérieur vers le haut), 60 — adaptateur 2021-4-4 côté
  // intérieur, 58 — adaptateur femelle 2041-4-4, 9 — manomètre 5000 lb/po² à amortisseur, cadran vers la droite.
  let gIn;
  {
    // Posée retournée (+Y local vers l'intérieur) : le coude est côté extérieur, sa branche tournée vers le haut.
    const b69 = pose(cloison(FIL[4], T4.t, { coudeInt: true }), cl(...trous4.G), [0, 0, -1], [1, 0, 0]);
    api.part('69', b69.obj, [0, 0, 0.08]);
    const a60 = pose(raccord('droit', FIL[4]), b69.outs[0].p, b69.outs[0].d, [0, 1, 0]);
    api.part('60', a60.obj, [-0.04, 0, -0.08]);
    gIn = a60.outs[0];
    const a58 = pose(raccord('droit', FIL[4]), b69.outs[1].p, b69.outs[1].d, [0, 0, 1]);
    api.part('58', a58.obj, [0, 0.04, 0.1]);
    const rg = 0.032;
    api.part('9', at(S.gauge(rg, { axis: 'z' }), [a58.outs[0].p[0], a58.outs[0].p[1] + rg * 1.4, a58.outs[0].p[2]]), [0, 0.1, 0.16]);
  }

  // ------------------------------------------------------------ 6 — tôle 625-7708 sur le cadre ; 33 — tés de répartition
  const T6 = HYD.plaque6, ZT = 0.08; // ZT : tés écartés pour que les embouts coudés des deux sorties du milieu passent l'un devant l'autre
  {
    const w = T6.x1 - T6.x0;
    api.part('6', at(S.plate(w, 2 * T6.z, T6.t, 'red', { holes: [[-w / 2 + 0.022, -T6.z + 0.025, I(0.2)], [-w / 2 + 0.022, T6.z - 0.025, I(0.2)], [w / 2 - 0.022, 0, I(0.2)], [0, -ZT, 0.01], [0, ZT, 0.01]], r: 0.01 }),
      [(T6.x0 + T6.x1) / 2, T6.y, 0]), [0, 0.12, 0]);
  }
  const xt = (T6.x0 + T6.x1) / 2, yt = T6.y + T6.t / 2;
  /** Té de cloison 2071-8-8 : tige filetée au travers de la tôle, contre-écrou dessus, corps à trois embouts. */
  const teCloison = (z) => {
    const d = FIL[8], s = d * 0.55, yc = yt + d * 0.3 + d * 0.4 + s;
    const g = group(
      lathe([[0, yt - T6.t - 0.012], [d / 2, yt - T6.t - 0.012], [d / 2, yc], [0, yc]], ZN, { seg: 14 }),
      box(2 * s, 2 * s, 2 * s, ZN, { r: s * 0.35, pos: [0, yc, 0] }),
      branche(d / 2, [0, yc, 0], [0, 1, 0], s * 0.9, s + d * 0.95),
      branche(d / 2, [0, yc, 0], [0, 0, 1], s * 0.9, s + d * 0.95),
      branche(d / 2, [0, yc, 0], [0, 0, -1], s * 0.9, s + d * 0.95),
    );
    const o = at(g, [xt, 0, z]);
    const nut = at(S.nut(FIL[16] * 1.1, d * 0.3, ZN), [xt, yt + d * 0.15, z]);
    return { obj: o, nut, outs: [{ p: [xt, yc + s + d * 0.95, z], d: [0, 1, 0] }, { p: [xt, yc, z + s + d * 0.95], d: [0, 0, 1] }, { p: [xt, yc, z - s - d * 0.95], d: [0, 0, -1] }] };
  };
  const teA = teCloison(-ZT), teB = teCloison(ZT);
  api.part('33', teA.obj, [0, 0.12, -0.05]);
  api.part('33', teB.obj, [0, 0.12, 0.05]);
  api.part('76', teA.nut, [0, 0.06, -0.05]);
  api.part('76', teB.nut, [0, 0.06, 0.05]);

  // 15 — coudes 202702-8-8 sur les orifices des vérins de direction (dessus des fûts, P028 ligne 17).
  const cylPorts = [];
  for (const s of [-1, 1]) {
    const A = [corps(-0.68), 0.79, s * 0.3], B = [corps(0.03), 0.79, s * 0.34]; // œils des vérins (VERINS de P187), en cotes du corps
    const u = V(B).sub(V(A)).normalize(), len = V(B).distanceTo(V(A)), bl = len * 0.6, r = I(1.75);
    for (const xl of [r * 1.05, bl - r * 1.1]) {
      const p = V(A).addScaledVector(u, xl).toArray();
      p[1] += r * 1.46;
      cylPorts.push({ p, s, cap: xl < 0.1 });
    }
  }
  const cyl15 = cylPorts.map((c) => {
    const r = pose(raccord('coude', FIL[8]), c.p, [0, 1, 0], [-1, 0, -c.s * 0.6]);
    api.part('15', r.obj, [0, 0.08, 0]);
    return { ...c, out: r.outs[0] };
  });
  const cylPort = (s, cap) => cyl15.find((c) => c.s === s && c.cap === cap).out;

  // ------------------------------------------------------------ réservoir 628-3848 (P157) : orifices utilisés
  const R0 = POSE3848.pos, Zr = (zin) => R0[2] + zin - RES3848.zMil;
  const tAsp = { p: [R0[0] - 0.11, R0[1] + 0.06, Zr(0.36) + 0.02], d: [0, 0, 1] }; // aspiration, bas de la face extérieure
  const tDrainCouv = { p: [R0[0] + 0.08, R0[1] + RES3848.H + 0.005 + 0.013 + 0.045, Zr(0.11)], d: [0, 1, 0] }; // bloc carré du couvercle
  const tCote = { p: [R0[0] - 0.17, R0[1] + 0.53, Zr(0.36) + 0.026], d: [0, 0, 1] }; // orifice haut de la face extérieure
  const tRet = { p: [R0[0] - 0.13, R0[1] + RES3848.H + 0.005 + 0.045, Zr(0.25) + 0.101], d: [0, 0, 1] }; // entrée SAE -24 du filtre de retour (P159)
  // 17 (2/2) — trousse de bride FF593-32 sur l'orifice d'aspiration du réservoir.
  const t17 = pose(teteBride(tAsp, 0.03, 0.026, 0.05, FIL[32] * 0.9), tAsp.p, tAsp.d, [0, 1, 0]);
  api.part('17', group(demiBrides(tAsp, 0.024, 0.039, 0.02, 0.03), t17.obj), [0, 0, 0.12]);
  // 62 (1/2) — té 2240-12-12 à l'entrée du filtre de retour ; 51 — adaptateur 2021-8-8 sur le couvercle ;
  // 8 — coude 202702-10-12 sur l'orifice haut de la face extérieure.
  const r62 = pose(raccord('te', FIL[24] * 0.9, FIL[12]), tRet.p, tRet.d, [0, 1, 0]);
  api.part('62', r62.obj, [0, 0.05, 0.12]);
  const r51 = pose(raccord('droit', FIL[8]), tDrainCouv.p, tDrainCouv.d, [0, 1, 0]);
  api.part('51', r51.obj, [0, 0.1, 0]);
  const r8 = pose(raccord('coude', FIL[10], FIL[12]), tCote.p, tCote.d, [0, 1, 0]);
  api.part('8', r8.obj, [0, 0, 0.1]);

  // ------------------------------------------------------------ flexibles (un objet par boyau, de raccord à raccord)
  const H = (ref, h, ex = [0, 0.12, 0]) => api.part(ref, h, ex);
  // 12 — H97-PPP-045 : refoulement de la pompe → entrée du filtre (par-dessus la pompe).
  H('12', flex(t13Out, r13b.outs[0], [[-0.78, 1.5, -0.27], [-0.86, 1.68, -0.05], [-0.98, 1.76, 0.35]], 16), [0, 0.2, 0]);
  // 21 — aspiration : réservoir (face extérieure) → bride d'aspiration de la pompe, devant la cuve.
  H('21', flex(t77.outs[0], t17.outs[0], [[-0.73, 1.33, 0.3], [-0.5, 1.22, 0.42], [-0.37, 1.0, 0.62], [-0.37, 0.62, 0.86], [-0.6, 0.5, 0.93]], 32, 0.06), [0.15, 0, 0.15]);
  // 22 — drain du carter → couvercle du réservoir.
  // (22 : le dessus du capot est à 5 cm du coude 29 ; embout coudé vers le bas)
  H('22', flex(r29a.outs[0], r51.outs[0], [[-0.84, 1.45, 0.2], [-0.72, 1.36, 0.42]], 8, 0.035, { coudeA: [0, -1, 1] }), [0, 0.15, 0.1]);
  // 23 — sortie du filtre (branche du té 18) → orifice 1 de la valve logique.
  H('23', flex(t18Br, r14a.outs[0], [[-1.02, 1.5, 0.85], [-1.0, 1.27, 0.64]], 12), [0, 0.1, 0.15]);
  // 27 — sortie du filtre (té 18) → entrée P du distributeur.
  H('27', flex(t18Run, r14c.outs[0], [[-1.0, 1.88, 0.95], [-1.02, 1.84, 0.5], [-0.99, 1.75, 0.2]], 12), [0, 0.2, 0.05]);
  // 24 — orifice 2 de la valve logique → coupleur de pression (cloison 65).
  H('24', flex(r14b.outs[0], bP.int, [[-0.92, 1.16, 0.56], [-0.8, 1.12, 0.52], [-0.68, 1.2, 0.475]], 12, 0.035, { coudeB: [0, -1, 0] }), [0, 0.05, -0.15]);
  // 25 — coupleur de retour (cloison 49) → filtre de retour du réservoir.
  H('25', flex(bT.int, r62.outs[1], [[-0.68, 1.18, 0.56], [-0.8, 1.15, 0.72]], 12), [0, 0.05, -0.1]);
  // 28 — T du distributeur → filtre de retour.
  H('28', flex(r11.outs[0], r62.outs[0], [[-0.96, 1.5, 0.2], [-0.92, 1.3, 0.55], [-0.88, 1.2, 0.86]], 12), [0.1, 0.1, 0]);
  // 26 — coupleur de drain (cloison 55) → orifice haut de la face extérieure du réservoir.
  H('26', flex(bDr.int, r8.outs[0], [[-0.62, 1.3, 0.62], [-0.75, 1.29, 0.86], [-0.86, 1.13, 0.885]], 8), [0, 0, 0.12]);
  // 30 — LS du distributeur → entrée 1 de la valve navette.
  H('30', flex(r43a.outs[0], r43b.outs[0], [[-0.96, 1.66, 0.05], [-0.72, 1.625, 0.36], [-0.71, 1.575, 0.48], [-0.7, 1.45, 0.56]], 4), [0, 0.12, 0]);
  // 36 — sortie de la navette (té 42) → orifice X de la pompe.
  H('36', flex(r42.outs[1], r37.outs[0], [[-0.76, 1.44, 0.45], [-0.8, 1.49, 0.3], [-0.82, 1.515, 0.15]], 4), [0, 0.15, 0]);
  // 41 — trousse de flexible (REF) : pilotage de la valve logique (té 42 → orifice 3).
  H('41', flex(r42.outs[0], r35b.outs[0], [[-0.78, 1.45, 0.54], [-0.8, 1.35, 0.55]], 4, 0.025), [0, 0.08, -0.15]);
  // 59 — H05-EEE-036 : orifice de manomètre de la tête de bride → cloison du manomètre (69 / 60).
  H('59', flex(r47.outs[0], gIn, [[-0.7, 1.5, -0.12], [-0.76, 1.5, 0.2], [-0.8, 1.47, 0.36], [-0.98, 1.36, 0.56]], 4), [0, 0.15, 0]);
  // 38 / 39 — A et B du distributeur → tés de répartition (33) sur la tôle 6.
  H('38', flex(r19a.outs[0], teA.outs[0], [[-0.98, 1.45, 0.3], [-0.86, 1.15, 0.05], [xt, 1.06, -0.05]], 8), [0.1, 0.1, 0]);
  H('39', flex(r19b.outs[0], teB.outs[0], [[-0.99, 1.48, 0.06], [-0.84, 1.18, 0.1], [xt, 1.07, 0.05]], 8), [0.1, 0.1, 0]);
  // Vérins croisés : A → fond du vérin gauche (31) et tige du vérin droit (40) ; B → fond du droit (31) et tige du gauche (32).
  // (40 et 32 descendent par la lumière avant de la tôle de dessus du caisson, x réel > −0,385)
  H('31', flex(teA.outs[2], cylPort(-1, true), [[xt, 1.0, -0.2]], 8), [0, 0.08, -0.1]);
  H('40', flex(teA.outs[1], cylPort(1, false), [[-0.86, 0.93, 0.02], [-0.83, 0.9, 0.12], [-0.66, 0.92, 0.24], [-0.45, 0.93, 0.31]], 8, 0.035, { coudeA: [-1, -0.8, 0] }), [0, 0.08, 0.1]);
  H('31', flex(teB.outs[1], cylPort(1, true), [[xt, 1.0, 0.2]], 8), [0, 0.08, 0.1]);
  H('32', flex(teB.outs[2], cylPort(-1, false), [[-0.86, 0.99, -0.06], [-0.8, 0.985, -0.18], [-0.6, 0.975, -0.24], [-0.45, 0.96, -0.3]], 8, 0.035, { coudeA: [-1, 0, 0] }), [0, 0.08, -0.1]);

  // Page propre (ou parent affiché seul) : recalage du corps arrière sur l'essieu réel ; dans le porteur, c'est P028
  // qui recale (recalage.js).
  recalerSiSeul(api, api.add(new api.THREE.Group()));
  return { view: { dir: [1, 0.7, 0.9] } };
}
