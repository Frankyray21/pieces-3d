// P013 — Capots (page 13) : capot du châssis FA020 (P002 rep. G, repères 1 à 5 et 11) et capot de la table
// coulissante FA021 (P002 rep. H, repères 6 à 10). Repère foreuse (../layout.js, CAPOTS).
// Capot du châssis : cadre FP0082 (rep. 1 : barre faîtière le long de X, arceau avant, jambe arrière), deux volets
// de chaque côté articulés sur la barre faîtière (charnière piano) — #1 (rep. 2 à gauche, 4 à droite) à l'avant,
// #2 (rep. 3 et 5) à l'arrière, échancré contre le compartiment moteur — et plaque de fond FP0126 (rep. 11) contre
// l'arceau. Les flancs des volets s'arrêtent au-dessus des garde-boue et des coffres latéraux (Y_BAS).
// Capot de la table : cadre en tube GP0063 (rep. 9), capot #1 FA028 (rep. 6 : pente arrière, dessus et flanc droit),
// capot #2 FP0122 (rep. 7 : flanc gauche et son retour en pente), capot #3 FP0113 (rep. 8 : tôle de fond à bords
// relevés) et plaque GP0096 (rep. 10) à l'autre bout.
// Cotes : enveloppes CAPOTS de ../layout.js [mesure couverture et p. 2] ; découpe des tôles [mesure p. 13] ;
// épaisseurs [estimé]. Éclaté comme la p. 13.
import { CAPOTS } from '../layout.js';
import { arc, band, rect, profilX, profilY, profilZ, boxAt } from '../../dr1500-u/parts/_structure.js';

const Y = 'yellow';
const EP = 0.003; // tôle [estimé]
export const Y_BAS = 0.76; // bas des flancs du capot du châssis : au-dessus des garde-boue (R + 0,03 + axe) [estimé]

export default function P013(api) {
  const S = api.S;

  // ---- Capot du châssis --------------------------------------------------------------------------------------
  const C = CAPOTS.chassis, ym = C.top;
  const xm = -0.5; // joint entre les volets #1 (avant) et #2 (arrière) [mesure p. 13]
  // Demi-section d'un volet dans le plan (z, y), côté +Z : dessus en légère pente, épaule arrondie, flanc.
  const re = 0.1, ye = ym - 0.035;
  const demi = [[0.012, ym], [C.z - re, ye], ...arc([C.z - re, ye - re], re, Math.PI / 2, 0, 8).slice(1), [C.z, Y_BAS]];
  const volet = (s, xa, xb, echancre) => {
    const g = [profilX(api, band(demi, EP).map(([z, y]) => [s * z, y]), [], xb - xa, (xa + xb) / 2, Y)];
    // Charnière piano le long de la barre faîtière et patte de verrou au bas du flanc.
    g.push(S.cyl(0.006, xb - xa - 0.04, 'steel', { axis: 'x', pos: [(xa + xb) / 2, ym + 0.004, s * 0.014] }));
    g.push(profilZ(api, [[-0.025, 0], [0.025, 0], [0.012, -0.035], [-0.012, -0.035]], [[0, -0.02, 0.005]], EP, s * (C.z + EP / 2), Y).translateX(xb - 0.15).translateY(Y_BAS));
    void echancre;
    return S.group(g);
  };
  // 1 — Cadre : barre faîtière, arceau avant (tube cintré suivant la section), jambe arrière.
  const arceau = [[C.z - 0.02, Y_BAS], ...[...demi].reverse().slice(1).map(([z, y]) => [z - 0.02 * Math.sign(z - 0.02), y - 0.02]),
    ...demi.slice(1, -1).map(([z, y]) => [-(z - 0.02), y - 0.02]), [-(C.z - 0.02), Y_BAS]];
  api.part('1', S.group(
    S.box(C.x1 - C.x0 - 0.02, 0.03, 0.04, Y, { r: 0.004, pos: [(C.x0 + C.x1) / 2, ym - 0.02, 0] }),
    S.tube(arceau.map(([z, y]) => [C.x1 - 0.03, y, z]), 0.014, Y, { sharp: true, tension: 0.05, seg: 40 }),
    S.box(0.04, ym - 0.035 - C.y0, 0.04, Y, { r: 0.004, pos: [C.x0 + 0.03, (ym - 0.035 + C.y0) / 2, 0] }),
  ), [0, 0.35, 0]);
  api.part('2', volet(-1, xm, C.x1), [0, 0.25, -0.7]);
  api.part('4', volet(1, xm, C.x1), [0, 0.25, 0.7]);
  // Volets #2 : même section, plus courts, dessus échancré près du compartiment (p. 13).
  const volet2 = (s) => {
    const xa = C.x0, xb = xm - 0.004, xe = xa + 0.28;
    const flanc = profilX(api, band(demi.slice(1), EP).map(([z, y]) => [s * z, y]), [], xb - xa, (xa + xb) / 2, Y);
    // Dessus : de la faîtière à l'épaule, échancré sur la moitié du côté de la faîtière.
    const zt = C.z - re, pente = Math.atan2(ym - ye, zt - 0.012);
    const dessus = profilY(api, [[xe, 0.012], [xb, 0.012], [xb, zt], [xa, zt], [xa, zt * 0.55], [xe, zt * 0.55]].map(([x, z]) => [x, s * z]), [], EP, 0, Y);
    const gd = S.group(dessus);
    gd.rotation.x = s * pente;
    gd.position.set(0, ym + EP / 2 + 0.012 * Math.tan(pente), 0);
    return S.group(flanc, gd, S.cyl(0.006, xb - xe - 0.02, 'steel', { axis: 'x', pos: [(xe + xb) / 2, ym + 0.004, s * 0.014] }));
  };
  api.part('3', volet2(-1), [-0.35, 0.3, -0.7]);
  api.part('5', volet2(1), [-0.35, 0.3, 0.7]);
  // 11 — Plaque de fond : ferme le bout avant du capot, contre l'arceau.
  const fond = [[C.z - 0.01, Y_BAS + 0.02], ...[...demi].reverse().slice(1).map(([z, y]) => [z - 0.01, y - 0.01]), ...demi.slice(1, -1).map(([z, y]) => [-(z - 0.01), y - 0.01]), [-(C.z - 0.01), Y_BAS + 0.02]];
  api.part('11', profilX(api, fond, [], EP, C.x1 - 0.01, Y), [0.3, 0.1, 0]);

  // ---- Capot de la table coulissante ----------------------------------------------------------------------------
  const T = CAPOTS.table, xp = T.x0 + 0.3; // haut de la pente arrière [mesure couverture]
  const yb = T.y0 + 0.02, yt = T.top;
  // 9 — Cadre en tube : rectangle du dessus, deux arceaux, quatre pieds.
  const rt = 0.011, zi = T.z - 0.025, xa = xp + 0.02, xb = T.x1 - 0.03, yc = yt - 0.02;
  const tb = (pts) => S.tube(pts, rt, Y, { sharp: true, tension: 0.05, seg: 24 });
  api.part('9', S.group(
    ...[-1, 1].map((s) => tb([[xa, yb, s * zi], [xa, yc, s * zi], [xb, yc, s * zi], [xb, yb, s * zi]])),
    tb([[xa, yc, -zi], [xa, yc, zi]]), tb([[xb, yc, -zi], [xb, yc, zi]]), tb([[(xa + xb) / 2, yc, -zi], [(xa + xb) / 2, yc, zi]]),
    ...[-1, 1].map((s) => tb([[T.x0 + 0.04, yb, s * zi], [xa, yc, s * zi]])),
  ), [0, 0.3, 0]);
  // 6 — Capot #1 : pente arrière, dessus et flanc droit d'une seule tôle pliée.
  const lignePente = [[T.x0, yb], [xp, yt], [T.x1, yt]];
  api.part('6', S.group(
    profilZ(api, band(lignePente, -EP), [], 2 * T.z, 0, Y),
    profilZ(api, [[T.x0, yb], [xp, yt], [T.x1, yt], [T.x1, yb]], [], EP, T.z - EP / 2, Y),
  ), [0, 0.6, 0.15]);
  // 7 — Capot #2 : flanc gauche, retour plié le long de la pente, encoche au bas (passage de la table).
  api.part('7', S.group(
    profilZ(api, [[T.x0, yb], [xp, yt - 0.004], [T.x1, yt - 0.004], [T.x1, yb + 0.09], [T.x1 - 0.12, yb + 0.09], [T.x1 - 0.12, yb]], [], EP, -(T.z - EP / 2), Y),
    profilZ(api, band([[T.x0 + 0.01, yb - 0.004], [xp, yt - 0.012]], -EP), [], 0.06, -(T.z - 0.03), Y),
  ), [-0.2, 0.15, -0.6]);
  // 8 — Capot #3 : tôle de fond sous le cadre, bords relevés sur les côtés.
  api.part('8', S.group(
    profilY(api, rect(T.x0 + 0.02, -(T.z - 0.01), T.x1 - 0.02, T.z - 0.01), [], EP, T.y0 + 0.012, Y),
    ...[-1, 1].map((s) => boxAt(api, [T.x0 + 0.02, T.y0 + 0.012, s * (T.z - 0.01)], [T.x1 - 0.02, T.y0 + 0.05, s * (T.z - 0.01 - EP)], Y, 0)),
  ), [0, -0.25, 0.25]);
  // 10 — Plaque du bout (« Rear Slide Plate Hood ») : ferme le capot à l'opposé de la pente, coin supérieur arrondi.
  api.part('10', profilX(api, [[-T.z, yb], [T.z, yb], [T.z, yt - 0.03], ...arc([T.z - 0.03, yt - 0.03], 0.03, 0, Math.PI / 2, 6).slice(1), [-T.z, yt]], [], EP, T.x1 - EP / 2, Y), [0.45, 0, 0]);

  return { view: { dir: [0.6, 0.6, 0.75] } };
}
