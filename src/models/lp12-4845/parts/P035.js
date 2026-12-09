// P035 — Installation du réservoir de carburant 626-1525 (manuel 2011076, pages 10 et 11) : berceau mécano-soudé
// (1), réservoir P037 (2), goulotte de remplissage (3) et son bouchon (7), col à crépine (8), joint torique (9),
// reniflard (10), sangles pliées (4) et barres d'attache (6) sur patins caoutchouc (5), visserie.
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, y vers le haut, z à
// droite. Place : repère 21 de P028 — réservoir couché en travers derrière le radiateur, sur le châssis
// (dessus à 0,95 m), bout du remplissage et des voyants à droite, goulotte et bouchon noir dans le creux entre la
// cabine et le garde-boue droit (photo ph05, goulotte de P028 à x = -2,74).
// Cotes hors tout ≈ 0,32 (x) × 0,52 (y) × 0,98 (z) ; réservoir de x = -2,785 à -2,555, z = 0,14 à 0,88.
// Coté : boulons 3/4 NC × 2,75, 1/2 NC × 2, 5/16 NC × 0,75, écrous et rondelles (désignations) ; reniflard 3/8 NPT.
// Estimé : berceau en profilé en U de 50 mm, sangles plates 50 × 6 mm, patins 12 mm, goulotte ∅ 70 mm à 45°
// (vue de bout de la page 10 et photo ph05), bouchon ∅ 100 mm.
import * as THREE from 'three';
import { sousOu, bent } from '../outils.js';
import { CUVE, REMPL } from './P037.js';

// Pose du réservoir (origine de P037 : milieu du fond).
export const CUVE_POSE = [-2.67, 1.012, 0.51];
const cG = (p) => p.map((v, i) => v + CUVE_POSE[i]);

function poser(obj, p, n) {
  const g = new THREE.Group();
  g.add(obj);
  g.position.set(...p);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize());
  return g;
}

export default function P035(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const I = (v) => v * 0.0254;
  const { L, H, W } = CUVE;
  const [xc, yb, zc] = CUVE_POSE;
  const yB = yb - 0.012; // dessus du berceau
  const xs = W / 2 + 0.018; // plan des sangles et barres (de part et d'autre de la cuve)
  const zS = [zc - 0.265, zc + 0.26]; // postes des sangles (guides du dessus de la cuve)

  // 1 — berceau mécano-soudé 626-1395 : deux longerons en U, traverses, chapes des sangles, pattes d'ancrage.
  {
    const g = group();
    const lB = L + 0.1;
    for (const s of [-1, 1]) {
      // Longeron en U (âme verticale, ailes vers l'intérieur).
      g.add(at(bent(api, [[s * 0.03, 0.05], [0, 0.05], [0, 0], [s * 0.03, 0]], 0.005, lB, 'red'), [xc + s * (W / 2 - 0.01), yB - 0.05, zc]));
      // Traverses de bout.
      g.add(box(W - 0.02, 0.05, 0.05, 'red', { pos: [xc, yB - 0.025, zc + s * (lB / 2 - 0.025)] }));
    }
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      g.add(at(S.plate(0.07, 0.06, 0.012, 'red', { holes: [[0, 0, I(0.41)]], r: 0.008 }), [xc + s * 0.075, yB - 0.044, zc + t * (lB / 2 + 0.03)]));
    }
    // Pattes d'ancrage au châssis (boulons 3/4) aux quatre coins.
    // Chapes soudées des sangles et barres (deux joues percées par poste et par côté).
    for (const z of zS) for (const s of [-1, 1]) for (const dz of [-0.022, 0.022]) {
      g.add(at(S.extrude([[-0.02, 0], [0.02, 0], [0.02, 0.03], [0, 0.045], [-0.02, 0.03]], 0.008, 'red', { holes: [[0, 0.028, I(0.27)]] }), [xc + s * xs, yB, z + dz]));
    }
    api.part('1', g, [0, -0.35, 0]);
  }

  // 2 — réservoir de carburant P037.
  api.part('2', at(group(sousOu(api, 'P037', () => group(
    box(W, H, L, 'red', { r: 0.01, pos: [0, H / 2, 0] }),
  ))), CUVE_POSE), [0, 0.15, 0]);

  // 5 — patins caoutchouc (×8) : quatre sous le fond (aux deux bouts), quatre sous les sangles sur le dessus.
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    api.part('5', box(0.07, 0.012, 0.06, 'rubber', { r: 0.002, pos: [xc + s * 0.06, yB + 0.006, zc + t * (L / 2 - CUVE.enc.l - 0.04)] }), [0, -0.2, 0]);
  }
  for (const z of zS) for (const s of [-1, 1]) {
    api.part('5', box(0.07, 0.008, 0.05, 'rubber', { r: 0.002, pos: [xc + s * 0.055, yb + H + 0.004, z] }), [0, 0.35, 0]);
  }

  // 4 — sangles pliées 626-1528 (×2) : montent le long de la face +x, passent sur les patins, redescendent à mi-
  // hauteur côté -x ; 6 — barres d'attache 626-1396 (×2) côté -x, de la chape du berceau à la sangle.
  const yH = yb + H + 0.008 + 0.003; // ligne moyenne de la sangle sur le dessus
  for (const z of zS) {
    const ligne = [[xs, 0.028], [xs, yH - yB - 0.02], [xs - 0.02, yH - yB], [-xs + 0.02, yH - yB], [-xs, yH - yB - 0.02], [-xs, yH - yB - 0.2]].map(([u, v]) => [u, v]);
    const s4 = bent(api, ligne, 0.006, 0.05, 'red');
    api.part('4', at(s4, [xc, yB, z]), [0, 0.45, 0]);
    // Barre d'attache : plat percé aux deux bouts, entre la chape et le bout de la sangle (recouvrement).
    const b6 = S.extrude([[-0.02, 0], [0.02, 0], [0.02, 0.22], [-0.02, 0.22]], 0.008, 'red', { holes: [[0, 0.028, I(0.27)], [0, 0.17, I(0.27)], [0, 0.2, I(0.27)]] });
    api.part('6', at(b6, [xc - xs - 0.007, yB, z], [0, Math.PI / 2, 0]), [-0.25, 0, 0]);
  }
  // 16 — HHCS 1/2 × 2 (×4) dans les chapes, 14 — HHCS 1/2 × 2 (×8) : sangle sur barre (×4) et berceau sur les
  // traverses du châssis (×4) ; 15 — écrous freins 1/2 (×12) ; 17 — rondelles 1/2 (×12).
  const boulon12 = (ref, p, axis, e) => {
    const s = axis === 'z' ? 1 : -1;
    api.part(ref, S.bolt(I(0.5), I(2), 'zinc', { axis, pos: p }), e);
    api.part('17', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: axis.replace('-', ''), pos: axis === 'z' ? [p[0], p[1], p[2] - 0.0012] : axis === 'y' ? [p[0], p[1] - 0.0012, p[2]] : [p[0] + 0.0012, p[1], p[2]] }), e);
    const q = [...p];
    if (axis.endsWith('z')) q[2] -= s * 0.048;
    else if (axis.endsWith('x')) q[0] -= (axis.startsWith('-') ? -1 : 1) * 0.045;
    else q[1] -= 0.035;
    api.part('15', at(S.nut(I(0.75), I(0.5), 'zinc', { axis: axis.replace('-', '') }), q), e.map((v) => v * 1.3));
  };
  for (const z of zS) for (const s of [-1, 1]) boulon12('16', [xc + s * xs, yB + 0.028, z + 0.03], 'z', [0, -0.1, 0.25]);
  for (const z of zS) for (const dy of [0.17, 0.2]) boulon12('14', [xc - xs - 0.015, yB + dy, z], '-x', [-0.35, 0, 0]);
  for (const t of [-1, 1]) for (const s of [-1, 1]) boulon12('14', [xc + s * 0.06, yB - 0.05 + 0.003, zc + t * 0.15], 'y', [0, -0.3, 0]);

  // 11 — boulons 3/4 NC × 2,75 (×4), 13 — rondelles 3/4 (×4), 12 — écrous freins 3/4 (×4) : pattes d'ancrage.
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const p = [xc + s * 0.075, yB - 0.038, zc + t * (L / 2 + 0.08)];
    api.part('13', S.washer(I(0.73), I(0.41), 0.004, 'zinc', { pos: [p[0], p[1] + 0.002, p[2]] }), [0, 0.2, t * 0.1]);
    api.part('11', S.bolt(I(0.75), I(2.75), 'zinc', { pos: [p[0], p[1] + 0.004, p[2]] }), [0, 0.3, t * 0.1]);
    api.part('12', at(S.nut(I(1.125), I(0.75), 'zinc'), [p[0], p[1] - 0.012 - 0.03, p[2]]), [0, -0.25, t * 0.1]);
  }

  // 3 — goulotte de remplissage 626-1649 : bride boulonnée sur la collerette, tube à 45°, collet du bouchon.
  const n = REMPL.n, c0 = cG(REMPL.p);
  const Lg = 0.13;
  const along = (d) => c0.map((v, i) => v + n[i] * d);
  {
    const g = group(
      lathe([[0.03, 0], [0.056, 0], [0.056, 0.01], [0.038, 0.01], [0.038, Lg - 0.012], [0.042, Lg - 0.012], [0.042, Lg], [0.03, Lg]], 'red', { seg: 36 }),
      at(S.weldRing(0.038, 0.004, 'red'), [0, 0.01, 0]),
      at(cyl(0.008, 0.016, 'red', { seg: 12 }), [0.04, Lg * 0.6, 0], [0, 0, -Math.PI / 2]),
    );
    api.part('3', poser(g, along(0.0125), n), [0, 0.15, 0.25]); // (bride posée sur la collerette, dessus à 0,012)
  }
  // 18 — vis 5/16 × 0,75 (×4), 19 — rondelles Grower (×4) : bride de la goulotte.
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const loc = [Math.cos(a) * 0.047, 0.022, Math.sin(a) * 0.047];
    const g19 = group(at(S.washer(I(0.29), I(0.16), I(0.08), 'zinc'), [loc[0], loc[1] + I(0.04), loc[2]]));
    const g18 = group(S.bolt(I(0.3125), I(0.75), 'zinc', { pos: [loc[0], loc[1] + I(0.08), loc[2]] }));
    api.part('19', poser(g19, along(0.0), n), [0, 0.12, 0.2]);
    api.part('18', poser(g18, along(0.0), n), [0, 0.2, 0.3]);
  }
  // 8 — col à crépine 1001379 : collet fileté et panier perforé plongé dans la goulotte.
  {
    const trous = [];
    for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) {
      const a = (k / 6) * Math.PI * 2 + j * 0.5;
      trous.push(at(cyl(0.004, 0.004, 'darkSteel', { axis: 'x', seg: 8 }), [Math.cos(a) * 0.031, -0.03 - j * 0.025, Math.sin(a) * 0.031], [0, -a, 0]));
    }
    const g = group(
      lathe([[0.03, -0.1], [0.032, -0.1], [0.032, 0], [0.045, 0], [0.045, 0.012], [0.03, 0.012]], 'zinc', { seg: 32 }),
      at(cyl(0.031, 0.002, 'zinc', { seg: 24 }), [0, -0.1, 0]),
      merged(trous, 'darkSteel'),
    );
    api.part('8', poser(g, along(Lg + 0.012), n), [0, 0.35, 0.35]);
  }
  // 9 — joint torique du col.
  api.part('9', poser(S.torus(0.04, 0.0025, 'rubber'), along(Lg + 0.014), n), [0, 0.42, 0.42]);
  // 7 — bouchon 1001294 : chapeau noir à nervures et poignée, chaînette de retenue.
  {
    const g = group(
      lathe([[0, 0], [0.05, 0], [0.052, 0.006], [0.05, 0.022], [0.04, 0.03], [0, 0.03]], 'blackCast', { seg: 40 }),
      box(0.07, 0.012, 0.014, 'blackCast', { r: 0.004, pos: [0, 0.034, 0] }),
    );
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.add(box(0.004, 0.016, 0.006, 'blackCast', { pos: [Math.cos(a) * 0.051, 0.012, Math.sin(a) * 0.051], rot: [0, -a, 0] })); }
    const maillons = [];
    for (let k = 0; k < 7; k++) maillons.push(at(S.torus(0.0035, 0.0009, 'darkSteel', { axis: k % 2 ? 'x' : 'z' }), [0.052 + k * 0.004, -0.004 - k * 0.006, 0]));
    g.add(merged(maillons, 'darkSteel'));
    api.part('7', poser(g, along(Lg + 0.026), n), [0, 0.55, 0.55]);
  }
  // 10 — reniflard 3/8 NPT sur le piquage latéral de la goulotte : coude laiton et capuchon.
  {
    const g = group(
      lathe([[0, 0], [I(0.3), 0], [I(0.3), 0.012], [0, 0.012]], 'brass', { seg: 6 }),
      at(lathe([[0, 0], [0.011, 0], [0.012, 0.012], [0.008, 0.02], [0, 0.02]], 'brass', { seg: 16 }), [0, 0.012, 0]),
    );
    // Piquage de la goulotte à x local +0,048 (côté avant) à 60 % de la longueur.
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n));
    const off = new THREE.Vector3(0.048, Lg * 0.6 + 0.012, 0).applyQuaternion(q);
    const p = c0.map((v, i) => v + off.toArray()[i]);
    const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(q).toArray();
    api.part('10', poser(g, p, dir), [0.25, 0.2, 0]);
  }
  return { view: { dir: [0.6, 0.5, 1] } };
}
