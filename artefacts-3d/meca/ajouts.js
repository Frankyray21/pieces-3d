// Ce que la page des mécanismes ajoute au modèle d'une foreuse : pour la STM-1500, la pompe à eau du manuel (page 1.23, UM-058-800PP) posée
// sur une tub à eau, à la demande de François. La tub et le trajet des boyaux ne sont pas au manuel : forme usuelle, cotes supposées.
import * as THREE from 'three';
import { buildProcedural } from '../../src/viewer/assembly.js';
import { PLACES } from './places.js';
import { boite, groupe, en, maille } from './outils.js';

const ACIER = new THREE.MeshStandardMaterial({ color: 0x5f6b75, roughness: 0.6, metalness: 0.4 }), CAOUTCHOUC = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.9 });
const EAU = new THREE.MeshStandardMaterial({ color: 0x35a7e8, emissive: 0x06344e, transparent: true, opacity: 0.26, depthWrite: false, roughness: 0.15 });
const TUB = { x: -0.95, z: -3.8, L: 1.5, l: 0.84, H: 0.66 }; // centre au sol et cotes (m)
// La pompe est maintenant une vraie pièce : son mécanisme s'y pose, au lieu de flotter au-dessus de la tête.
// Le vérin d'avance de la Diamec U6 n'est plus dessiné télescopique : même place, nouveau nom.
PLACES['epiroc-diamec-u6']["Vérin d'avance à action directe"] = PLACES['epiroc-diamec-u6']["Vérin d'avance télescopique"]; delete PLACES['epiroc-diamec-u6']["Vérin d'avance télescopique"];
PLACES['stm-1500']['Pompe à eau à pistons'] = { p: 'tub>pompe>3', x: '-z', morceaux: [{ de: /^Moteur hydraulique/, p: 'tub>pompe>7', x: 'z' }], nom: 'Pompe à eau Bean 435 sur la tub à eau', note: "La forme de la tub et le trajet de ces boyaux sont supposés : ils ne sont pas au manuel." };

/** Ajoute au modèle ce qui lui manque ; machine : le modèle procédural d'où vient la pompe. */
export function completer(model, id, machine) {
  if (id !== 'stm-1500' || !model.root.userData.parts?.some((p) => p.userData.partRef === '3')) return;
  const { x, z, L, l, H } = TUB, x0 = x - L / 2, x1 = x + L / 2, z0 = z - l / 2, z1 = z + l / 2, e = 0.006, y0 = 0.09;
  const cuve = groupe(en(boite(L, e, l, ACIER), x, y0, z), ...[z0, z1].map((q) => en(boite(L, H - y0, e, ACIER), x, (H + y0) / 2, q)), ...[x0, x1].map((q) => en(boite(e, H - y0, l, ACIER), q, (H + y0) / 2, z)),
    ...[z0, z1].flatMap((q) => [en(boite(L + 0.05, 0.05, 0.05, ACIER), x, H, q)]), ...[x0, x1].map((q) => en(boite(0.05, 0.05, l, ACIER), q, H, z)),
    ...[-0.25, 0.25].map((q) => en(boite(L * 0.96, y0, 0.1, ACIER), x, y0 / 2, z + q))); // deux patins
  const xt = x1 - 0.82, tablier = en(boite(x1 - xt, 0.01, l, ACIER), (x1 + xt) / 2, H + 0.03, z); // couvercle qui porte la pompe ; l'autre bout reste ouvert
  const eau = en(maille(new THREE.BoxGeometry(L - 0.03, H - y0 - 0.14, l - 0.03), EAU), x, (H + y0 - 0.14) / 2, z); eau.castShadow = false; eau.userData.garde = true;
  const pompe = buildProcedural(machine, 'P036').root, px = x1 - 0.4, py = H + 0.036, pz = z; pompe.position.set(px, py, pz);
  const boyau = (pts, r, circuit, label, de, a) => { const o = maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, 'centripetal'), pts.length * 16, r, 14), CAOUTCHOUC); o.userData = { circuit, circuitLabel: label, circuitFrom: de, circuitTo: a }; return o; };
  const ps = [px + 0.17, py + 0.158, pz]; // orifices des deux bouts de la culasse
  const g = groupe(cuve, tablier, eau, pompe,
    boyau([[xt - 0.12, y0 + 0.1, z - 0.2], [xt - 0.12, H + 0.02, z - 0.2], [xt - 0.02, H + 0.3, z - 0.36], [ps[0] - 0.1, ps[1] + 0.1, pz - 0.36], [ps[0] - 0.01, ps[1], pz - 0.27], [ps[0], ps[1], pz - 0.13]], 0.025, 'eau', 'Eau : tub → pompe', 'Tub à eau', 'Pompe à eau Bean 435'),
    boyau([[ps[0], ps[1], pz + 0.13], [ps[0] + 0.02, ps[1], pz + 0.26], [x1 + 0.12, 0.45, z1 + 0.1], [x1 + 0.25, 0.05, z1 + 0.16], [0.42, 0.05, -3.26], [0.58, 0.2, -3.3], [0.615, 0.44, -3.32]], 0.019, 'eau', 'Eau : pompe → console', 'Pompe à eau Bean 435', "Console : bloc d'eau 3 voies"),
    boyau([[1.13, 1.135, -2.79], [1.13, 1.06, -2.6], [1.1, 0.6, -2.48], [0.9, 0.05, -2.5], [0.1, 0.045, -2.95], [px + 0.1, 0.05, z1 + 0.28], [px + 0.04, 0.75, z1 + 0.22], [px - 0.036, py + 0.45, pz + 0.27], [px - 0.036, py + 0.31, pz + 0.256]], 0.0135, 'service', 'Moteur hydraulique White : pression', 'Console : coupleur WATER PUMP', 'Moteur White de la pompe'));
  Object.assign(g.userData, { partRef: 'tub', parts: [pompe], noLabel: true, basePos: new THREE.Vector3(), explode: new THREE.Vector3() });
  Object.assign(pompe.userData, { partRef: 'pompe', noLabel: true, basePos: pompe.position.clone(), explode: new THREE.Vector3() });
  model.root.add(g); model.root.userData.parts.push(g); model.refs.set('tub', [g]); model.root.updateMatrixWorld(true);
}
