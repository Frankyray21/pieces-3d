// Treuil retourné de l'unité MRI 2885 : version UM-032-100A_L « surface drilling with reversed mechanic » du manuel
// (page 8.0), au lieu de la version UM-032-100A_R du modèle de type (transmission du côté −Z, comme sur la 2877).
// Sur la photo prise de l'arrière (vue-arriere), le carter de chaîne et le volant sont du côté +Z.
//
// Ce qui change de côté (dessin _L de la page 8.0 comparé au dessin _R) : la transmission seulement — moteur White et
// ses raccords, support du moteur, pignons et chaîne 80 et leur carter (étape 4), carter de la chaîne 35, volant et
// ressort (étape 1), pignons et chaîne 35, bague et anneau du moyeu (étape 2), bout de la vis-mère côté volant
// (étape 3) ; le tambour, décentré vers le côté opposé à la transmission, et les deux supports pivotants (moyeu plus
// long côté transmission) suivent. Le reste ne change pas : bâti, paliers, capot arrière, capot avant (les lettres UM
// se lisent toujours de l'avant, à l'endroit), charnières, bras de réglage, guide-câble, cadre « underground ».
//
// Les pièces qui changent de côté sont les pièces du modèle de type, retournées par rapport au plan médian du treuil
// (z = 0) : leurs formes sont symétriques ou faites en miroir sur la machine (deux versions du même dessin). Seul le
// ressort du volant garde le sens de son hélice : il est déplacé, pas retourné. Le modèle de type ne change pas : les
// builders ci-dessous appellent ceux de stm-1500 et retournent les pièces au moment où elles sont enregistrées.
import * as THREE from 'three';
import base from '../stm-1500/index.js';
import REFS from '../stm-1500/refs.js';
import { MECA, SLED_PORTS } from '../stm-1500/drill.js';
import { MOTOR_PORTS } from '../stm-1500/winch.js';
import { boyauBranche } from '../stm-1500/boyaux-machine.js';

const MIROIR = new THREE.Matrix4().makeScale(1, 1, -1);

// Pièces qui changent de côté, par assemblage (numéros du manuel) ; '*' : toutes les pièces de l'étape.
const RETOURNEES = {
  P042: ['UMV-10MW-12', '6400-12-12', 'B437-1500', 'UM-041-208F', 'B750-2500', 'W750', 'UM-032-111F', 'UM-032-241F',
    'SS313-375', 'UM-032-112F', 'UM-032-225F', 'SS375-500', 'UM-032-C2', 'UM-032-104B', 'B375-1000', 'W375',
    'UM-032-102A', 'UM-032-131FB'],
  P039: '*',
  P040: '*',
  P041: ['UM-032-226F'],
};
// Pièces déplacées de l'autre côté sans être retournées (sens d'hélice gardé).
const DEPLACEES = { P039: ['UM-032-102F'] };

function refsDe(id, liste) {
  if (liste === '*') return null;
  return new Set((liste || []).map((pn) => REFS[id][pn]));
}

/** Builder retourné : celui du modèle de type, les pièces de la transmission passées de l'autre côté. */
function retourne(id) {
  const tourne = refsDe(id, RETOURNEES[id]);
  const deplace = refsDe(id, DEPLACEES[id]);
  return (api, opts = {}) => base[id]({
    ...api,
    part(ref, obj, explode = null, o) {
      const r = String(ref);
      if (deplace?.has(r)) {
        // Ressort : même forme, centre passé de l'autre côté du plan médian.
        obj.updateMatrixWorld(true);
        const c = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
        obj.position.z -= 2 * c.z;
      } else if (!tourne || tourne.has(r)) {
        obj.applyMatrix4(MIROIR);
      } else return api.part(ref, obj, explode, o);
      return api.part(ref, obj, explode ? [explode[0], explode[1], -explode[2]] : explode, o);
    },
  }, opts);
}

/** Builders du treuil retourné (à mettre dans l'export de l'unité : la foreuse P010 les prend par api.sub). */
export const TREUIL_RETOURNE = { P042: retourne('P042'), P039: retourne('P039'), P040: retourne('P040'), P041: retourne('P041') };

// Boyaux du moteur du treuil. Au modèle de type (drill.js), ils montent des raccords 6400-12-12 du dessus du moteur
// (côté −Z), passent par-dessus les montants du bâti et longent le longeron gauche jusqu'aux raccords arrière du
// sélecteur gauche. Treuil retourné : le moteur est du côté +Z ; les boyaux montent de ses raccords, passent au-dessus
// du devant du bâti vers le côté −Z (le boyau de l'orifice arrière au-dessus de l'autre), puis reprennent le tracé du
// modèle de type le long du longeron gauche. Aucune photo ne les montre (le moteur est caché sous le capot avant).
const W = MECA.winch; // place du bâti du treuil sur le traîneau
// Raccords arrière (bout) du sélecteur gauche : même abscisse et même hauteur que les raccords avant de SLED_PORTS.
const DF_X = 0.765, DF_MID = SLED_PORTS[0][1], L0 = SLED_PORTS[0][2], L1 = SLED_PORTS[1][2];

/** Les deux boyaux, branchés comme ceux du modèle de type (écrou, coude tournant sur le moteur, douille sertie). */
function boyauxTreuil() {
  // Orifice arrière (mB) et avant (mA) du moteur retourné : raccords du modèle de type, de l'autre côté (z → −z).
  const [mB, mA] = MOTOR_PORTS.map(([x, y, z]) => [W.x + x, W.y + y, -z]);
  const moteur = (p, vers) => ({ p, d: [0, 1, 0], vers, corps: 'Treuil' });
  const dos = (z) => ({ p: [DF_X, DF_MID, z], d: [-1, 0, 0], corps: 'Traineau' });
  return [
    boyauBranche(moteur(mA, [0.55, 0, -1]), dos(L0), 0.014, { via: [[-0.74, 0.395, -0.03], [-0.62, 0.36, -0.17], [-0.35, 0.24, -0.205], [-0.1, 0.188, -0.205], [0.3, 0.172, -0.205], [0.56, 0.163, -0.228]] }),
    boyauBranche(moteur(mB, [0.35, 0, -1]), dos(L1), 0.014, { via: [[-0.77, 0.43, -0.09], [-0.65, 0.4, -0.225], [-0.35, 0.262, -0.255], [-0.1, 0.198, -0.255], [0.3, 0.178, -0.265], [0.56, 0.165, -0.298]] }),
  ];
}

/**
 * api de la foreuse P010 dont les deux boyaux du moteur du treuil (circuit « treuil ») sont refaits depuis les
 * raccords du moteur retourné, avec les mêmes étiquettes (circuits, corps du squelette).
 */
export function boyauxMoteurRetourne(api) {
  return {
    ...api,
    add(obj) {
      const vieux = obj.children?.filter((c) => c.userData.circuit === 'treuil') || [];
      if (vieux.length === 2) {
        const neufs = boyauxTreuil();
        vieux.forEach((h, i) => {
          const { branche } = neufs[i].userData; // prises du moteur retourné : celles du modèle de type ne valent plus
          Object.assign(neufs[i].userData, h.userData, { branche });
          obj.add(neufs[i]);
          obj.remove(h);
        });
      }
      return api.add(obj);
    },
  };
}
