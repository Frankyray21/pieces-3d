// P004 — Pompe à eau (page 4) : pompe à pistons Pratissoli KF40 (rep. 5) entraînée par un moteur hydraulique Rexroth
// HA-028 (rep. 1) par un accouplement à chaîne 5016 : moyeu 1-1/4 po à clavette de 5/16 (rep. 2, côté moteur), chaîne
// double (rep. 3), moyeu de 40 mm à clavette de 12 mm (rep. 4, côté pompe).
//
// REPÈRE LOCAL : origine sur l'axe de l'arbre, au milieu de l'accouplement ; arbre le long de X, pompe vers +X,
// moteur vers −X ; Y vers le haut. Plan d'appui des pattes de la pompe : y = −POMPE.pied. Encombrement en X :
// −0,36 à +0,40 (export POMPE). Posé par P003 (rep. 24) sur le support PA037-REX.
// Cotes : arbre de 40 mm et moyeux 5016 [manuel] ; chaîne 50-2, pas de 5/8 po, 16 dents [norme] ; corps de la KF40
// (≈ 0,30 × 0,27 × 0,19 m) et moteur (Ø 0,16 m) [mesure sur la p. 4, à partir de l'arbre de 40 mm].
// Éclaté comme la p. 4 : le long de l'arbre.
import { enJaune } from '../peinture.js';

export const POMPE = {
  pied: 0.095, // hauteur de l'axe au-dessus du plan d'appui [mesure]
  x0: -0.36, x1: 0.4, // encombrement le long de l'arbre
  bride: -0.085, // face de la bride du moteur (x) : le support du moteur s'y appuie
};

export default enJaune(P004);
function P004(api) {
  const S = api.S;
  const { at, group, box, cyl, ring, gear, bolt, lathe } = S;
  const toX = { axis: 'x' };

  // 5 — Pompe KF40 : carter à nervures, culasse (manifold) en bout, trois bouchons de clapets dessous et dessus,
  // bouchon d'huile jaune, arbre de 40 mm vers −X.
  {
    const g = group();
    const x0 = 0.09; // face avant du carter (côté arbre)
    g.add(at(cyl(0.02, 0.1, 'steel', toX), [x0 - 0.05, 0, 0]));
    g.add(at(box(0.012, 0.008, 0.012, 'darkSteel'), [x0 - 0.06, 0.02, 0])); // clavette de 12 mm
    g.add(at(cyl(0.075, 0.02, 'castAlu', toX), [x0 + 0.005, 0, 0])); // flasque de palier
    g.add(at(box(0.2, 0.17, 0.25, 'castAlu', { r: 0.03 }), [x0 + 0.115, 0, 0])); // carter
    for (const dx of [0.07, 0.16]) g.add(at(box(0.012, 0.18, 0.26, 'castAlu', { r: 0.005 }), [x0 + dx, 0, 0])); // nervures
    g.add(at(box(0.075, 0.15, 0.27, 'brass', { r: 0.008 }), [x0 + 0.255, 0, 0])); // culasse
    for (const dz of [-0.085, 0, 0.085]) {
      g.add(at(cyl(0.022, 0.03, 'brass'), [x0 + 0.255, 0.085, dz]));
      g.add(at(S.nut(0.036, 0.014, 'brass'), [x0 + 0.255, 0.104, dz]));
      g.add(at(cyl(0.022, 0.03, 'brass'), [x0 + 0.255, -0.085, dz]));
      g.add(at(S.nut(0.036, 0.014, 'brass'), [x0 + 0.255, -0.104, dz]));
    }
    g.add(at(cyl(0.02, 0.04, 'brass', toX), [x0 + 0.305, 0.03, 0.09])); // refoulement
    g.add(at(cyl(0.026, 0.04, 'brass', toX), [x0 + 0.305, -0.03, -0.07])); // aspiration
    g.add(at(cyl(0.02, 0.035, 'safety'), [x0 + 0.15, 0.1, 0.03])); // bouchon d'huile
    g.add(at(cyl(0.016, 0.012, 'glass', { axis: 'z' }), [x0 + 0.06, -0.035, 0.127])); // voyant d'huile
    // Pattes.
    for (const dz of [-0.1, 0.1]) g.add(at(box(0.2, 0.02, 0.04, 'castAlu'), [x0 + 0.115, -POMPE.pied + 0.01, dz]));
    for (const [dx, dz] of [[0.04, -0.1], [0.19, -0.1], [0.04, 0.1], [0.19, 0.1]]) g.add(at(bolt(0.01, 0.03, 'zinc'), [x0 + dx, -POMPE.pied + 0.02, dz]));
    api.part('5', g, [0.3, 0, 0]);
  }

  // 2, 4 — Moyeux d'accouplement 5016 (pignon de 16 dents, pas de 5/8 po : Ø primitif 81 mm) ; 3 — chaîne double.
  const moyeu = (sens, bore) => {
    const g = group();
    g.add(at(gear(0.036, 0.044, 16, 0.009, 'darkSteel', { axis: 'x', hole: bore }), [sens * 0.0075, 0, 0]));
    g.add(at(ring(0.03, bore, 0.03, 'darkSteel', toX), [sens * 0.027, 0, 0]));
    g.add(at(cyl(0.004, 0.008, 'blackOxide'), [sens * 0.03, 0.03, 0])); // vis de pression
    return g;
  };
  api.part('2', moyeu(-1, 0.0159), [-0.1, 0, 0]);
  api.part('4', moyeu(1, 0.02), [0.1, 0, 0]);
  {
    const g = group();
    for (const dx of [-0.0075, 0.0075]) {
      g.add(at(ring(0.047, 0.036, 0.011, 'steel', toX), [dx, 0, 0]));
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        g.add(at(cyl(0.005, 0.013, 'darkSteel', toX), [dx, 0.0405 * Math.cos(a), 0.0405 * Math.sin(a)]));
      }
    }
    api.part('3', g, [0, 0.14, 0]);
  }

  // 1 — Moteur hydraulique Rexroth HA-028 : bride à 4 trous, corps cylindrique, bloc d'orifices en bout (bride SAE
  // à 4 vis), arbre cannelé.
  {
    const g = group();
    const xb = POMPE.bride;
    g.add(at(cyl(0.0155, 0.05, 'steel', toX), [xb + 0.025, 0, 0])); // arbre cannelé
    g.add(at(cyl(0.041, 0.008, 'castIron', toX), [xb - 0.004, 0, 0])); // centrage
    g.add(at(box(0.016, 0.15, 0.15, 'castIron', { r: 0.02 }), [xb - 0.016, 0, 0])); // bride
    for (const [dy, dz] of [[0.058, 0.058], [0.058, -0.058], [-0.058, 0.058], [-0.058, -0.058]]) g.add(at(bolt(0.012, 0.03, 'blackOxide', toX), [xb - 0.03, dy, dz], [0, Math.PI, 0]));
    g.add(lathe([[0, 0], [0.06, 0], [0.078, 0.02], [0.08, 0.15], [0.074, 0.16], [0.074, 0.2], [0.066, 0.215], [0, 0.215]], 'castIron', { axis: 'x', pos: [xb - 0.024, 0, 0] }).rotateZ(Math.PI));
    g.add(at(box(0.07, 0.11, 0.09, 'castIron', { r: 0.01 }), [xb - 0.19, 0, 0.075])); // bloc d'orifices
    g.add(at(cyl(0.016, 0.004, 'black', { axis: 'z' }), [xb - 0.19, 0, 0.121]));
    for (const [dx, dy] of [[0.022, 0.035], [0.022, -0.035], [-0.022, 0.035], [-0.022, -0.035]]) g.add(at(bolt(0.008, 0.012, 'blackOxide', { axis: 'z' }), [xb - 0.19 + dx, dy, 0.121]));
    g.add(at(cyl(0.012, 0.02, 'zinc'), [xb - 0.06, 0.085, 0])); // drain
    api.part('1', g, [-0.3, 0, 0]);
  }

  return { view: { dir: [0.3, 0.4, 1] } };
}
