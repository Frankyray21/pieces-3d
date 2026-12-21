import * as THREE from 'three';
import base from '../cubex-mri-5200/index.js';
import { FRAME } from '../cubex-mri-5200/frame.js';
import { MAST } from '../cubex-mri-5200/mast.js';
import { KIT } from '../cubex-mri-5200/tank.js';
import { prise } from '../cubex-mri-5200/raccords.js';
import { flexReel as flex } from './boyau-reel.js';
import { TRAJETS } from '../cubex-mri-5200/raccords-trajets.js';
import { lumber } from '../plancher-dd/lumber.js';
import { mat as matiere } from '../../viewer/materials.js';
import { cageArriere, silencieux, bancLeviers, blocDistribution, etiquette } from './details.js';
import { boyauxPhotos, gris } from './boyaux-photos.js';
import { boyauxBras, boyauxCommande } from './boyaux-bras.js';

// Cubex MRI 5200, unité 2500 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (docs/unites/cubex5200-2500.md). Type 5200 : compresseur (surpresseur) dans la foreuse, mât standard (pas le mât
// lourd « Orion »). La machine est photographiée en forage au front :
//   - mât basculé vers l'arrière sur ses tourillons (le haut vers la machine, le pied vers le front), BASCULE ;
//   - tête de rotation descendue près du pied du mât, CHARIOT ;
//   - pied du mât sur deux madriers posés au sol ;
//   - boyaux de la tête en boucle le long du flanc du mât ;
//   - machine en service sous terre (usure « service » de la fiche, src/main.js).
// Tout le reste est le modèle de type cubex-mri-5200, inchangé. Les vues du modèle de type ne changent pas : les
// builders du mât (F14) et du châssis (F08) ne sont retouchés que lorsque la vue d'ensemble de l'unité le demande.

const DEG = Math.PI / 180;
export const POSE = {
  bascule: 20 * DEG, // mât basculé vers l'arrière (rad), autour du tourillon du support (FRAME.actuator)
  chariot: -0.57, // déplacement du chariot et de la tête le long du mât (m, négatif : vers le pied)
  // Support coulissant du mât poussé vers la droite (+Z) sur sa glissière latérale (vérin de glissière F08 1) : sur
  // les photos, le mât se dresse devant la chenille droite.
  cote: 0.2,
  // Console sur son tabouret : devant la machine, du côté droit, tournée vers la machine (photo prise derrière la
  // console, l'opérateur face au mât). Position du tabouret (m) et rotation autour de la verticale (rad).
  console: { x: 3.2, z: 1.5, rot: 45 * DEG },
};
// Prise du câble sur le tabouret, dans le repère du tabouret (general.js : embase y = 0,45, dessus à 0,4725).
const PRISE_TABOURET = [-0.277, 0.4725 - 0.0475, 0.242];

const C = new THREE.Vector3(FRAME.actuator.x, FRAME.actuator.y, 0);
const RZ = (a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);
/** Point (tableau ou vecteur) tourné de l'angle a autour du tourillon. */
const autourDuTourillon = (p, a) => new THREE.Vector3(...(Array.isArray(p) ? p : p.toArray())).sub(C).applyQuaternion(RZ(a)).add(C);
// Pièces du support coulissant (F08) : support (25), actionneur et sa bride (15, 22, 23), leviers, bagues, vérins de
// bascule, axes et valves d'équilibrage (17, 18, 24, 16, 14). Elles glissent en Z avec le mât.
const SUR_GLISSIERE = new Set(['25', '15', '22', '23', '17', '18', '24', '16', '14']);

/** API qui garde la liste des pièces posées (pour les retoucher avant que le sous-assemblage soit fermé). */
function apiQuiNote(api, pieces, sub) {
  return { ...api, part: (r, o, e, op) => { const x = api.part(r, o, e, op); pieces.push(x); return x; }, sub: sub || api.sub };
}

// ------------------------------------------------------------------ F08 : leviers et vérins de bascule suivent le mât

function F08(api, opts = {}) {
  const pieces = [];
  const meta = base.F08(apiQuiNote(api, pieces), opts);
  for (const p of pieces) if (SUR_GLISSIERE.has(p.userData.partRef)) p.position.z += opts.cote || 0;
  const a = opts.bascule || 0;
  if (!a) return meta;
  const q = RZ(a);
  const Lp = new THREE.Vector3(C.x + FRAME.dumpBase.x, C.y + FRAME.dumpBase.y, 0);
  const Up0 = new THREE.Vector3(C.x + FRAME.dumpLever.x, C.y + FRAME.dumpLever.y, 0);
  const Up = autourDuTourillon(Up0, a);
  for (const p of pieces) {
    const ref = p.userData.partRef;
    if (ref === '17' || (ref === '16' && p.userData.oeil === 'levier')) {
      // Levier (17) et axe de son œil (16) : tournent avec le mât autour du tourillon.
      p.updateMatrix();
      const m = new THREE.Matrix4().makeTranslation(-C.x, -C.y, 0).premultiply(new THREE.Matrix4().makeRotationFromQuaternion(q))
        .premultiply(new THREE.Matrix4().makeTranslation(C.x, C.y, 0));
      p.matrix.premultiply(m);
      p.matrix.decompose(p.position, p.quaternion, p.scale);
    } else if (ref === '24') {
      // Vérin de bascule : œil de fond fixe, œil de tige sur le levier tourné ; le vérin rentre d'autant.
      const d0 = Up0.clone().sub(Lp), d1 = Up.clone().sub(Lp);
      const ang = Math.atan2(d1.y, d1.x);
      const r = 0.035;
      p.rotation.z = ang;
      p.position.set(Lp.x + Math.cos(ang) * 0.6 * r, Lp.y + Math.sin(ang) * 0.6 * r, p.position.z);
      p.scale.x = d1.length() / d0.length();
    }
  }
  return meta;
}

// ------------------------------------------------------------------ F14 : chariot et tête près du pied du mât

function F14(api, opts = {}) {
  const pieces = [];
  const meta = base.F14(apiQuiNote(api, pieces), opts);
  const dx = opts.chariot || 0;
  if (!dx) return meta;
  const S = api.S;
  for (const p of pieces) {
    const ref = p.userData.partRef;
    // Chariot (F16), tête de rotation (1) et support du joint tournant (2) : glissent le long du mât (X local).
    if (ref === 'F16' || ref === '1' || ref === '2') p.position.x += dx;
    // Vérin d'avance (3) : fût et tiges fusionnés au modèle de type, chariot au milieu de la course. Refait ici avec
    // le fût qui suit le chariot (mêmes cotes que F14 : tiges du bloc de pied à la cloison haute).
    if (ref === '3') {
      p.clear();
      const cx = MAST.carriageX + dx;
      p.add(S.at(S.cyl(0.03, 2.56, 'chrome', { axis: 'x' }), [1.57, 0, 0]));
      for (const x of [0.285, 2.845]) p.add(S.at(S.cyl(0.04, 0.028, 'steel', { axis: 'x', seg: 6 }), [x, 0, 0]));
      p.add(S.at(S.cyl(0.06, 1.1, 'red', { axis: 'x' }), [cx, 0, 0]));
      for (const x of [cx - 0.52, cx + 0.52]) p.add(S.at(S.cyl(0.065, 0.06, 'red', { axis: 'x' }), [x, 0, 0]));
      p.add(S.at(S.cyl(0.074, 0.07, 'red', { axis: 'x' }), [cx, 0, 0]));
    }
  }
  return meta;
}

// ------------------------------------------------------------------ F04 : vue d'ensemble de l'unité

/** Boyaux de raccordement (9) du modèle de type, redessinés pour le mât basculé et la tête descendue. */
function boyauxUnite() {
  const B = KIT.bag();
  const { bascule: a, chariot: dx } = POSE;
  const tourne = (p) => autourDuTourillon(p, a).add(new THREE.Vector3(0, 0, POSE.cote)).toArray();
  const tourneDir = (d) => new THREE.Vector3(...d).applyQuaternion(RZ(a)).toArray();
  for (const t of TRAJETS) {
    if (t.cable) {
      // Câble de la console : de la prise du tabouret déplacé, au sol le long du flanc droit, jusqu'à la boîte de
      // jonction de la machine (même prise qu'au modèle de type).
      const { x, z, rot } = POSE.console;
      const A = new THREE.Vector3(...PRISE_TABOURET).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(new THREE.Vector3(x, 0, z));
      const mid = [
        [A.x - 0.01, A.y - 0.06, A.z - 0.01], [A.x - 0.15, 0.012, A.z + 0.1], [1.6, 0.012, 1.75], [0.2, 0.012, 1.55],
        [-1.25, 0.012, 1.25], [-1.32, 0.45, 0.85], [-1.15, 1.07, 0.64],
      ];
      flex(B, A.toArray(), t.da, t.b, t.db, mid, t.r, { cover: 'rubber', fit: 'darkSteel', ends: t.ends, k: t.k });
      prise(B, t.b, t.db);
    } else if (t.nom.startsWith('banc 16')) {
      // Du banc de distributeurs à la platine de jonction du mât : le bout du mât (et les points le long du mât,
      // x > 1,9 m) suivent la bascule ; le reste du trajet ne change pas.
      const mid = t.mid.map((p) => (p[0] > 1.9 ? tourne(p) : p));
      flex(B, t.a, t.da, tourne(t.b), tourneDir(t.db), mid, t.r, { ends: t.ends || [true, true], k: t.k });
    } else if (t.nom.startsWith('tête')) {
      // De la tête (descendue de -dx le long du mât, vertical au repos) à la platine : boucle pendue le long du flanc
      // -Z du mât, comme le faisceau des photos ; le tout tourne avec le mât.
      const A = [t.a[0], t.a[1] + dx, t.a[2]];
      const i = Number(t.nom.slice(-1));
      const e = (i - 2.5) * 0.024;
      const mid = [
        [A[0] - 0.03, A[1] + 0.2, A[2] - 0.12 + e],
        [A[0] - 0.22, A[1] + 0.16, -0.5 + e],
        [t.b[0] + 0.05, t.b[1] - 0.32 - i * 0.03, -0.56 + e],
        [t.b[0] + 0.01, t.b[1] - 0.06, -0.36 + e],
      ];
      flex(B, tourne(A), tourneDir(t.da), tourne(t.b), tourneDir(t.db), mid.map(tourne), t.r, { ends: t.ends || [true, true], k: t.k, cover: gris() });
    } else {
      flex(B, t.a, t.da, t.b, t.db, t.mid, t.r, { ends: t.ends || [true, true], k: t.k });
    }
  }
  return B.group();
}

/** 14 — Boyaux vus sur les photos, en plus de ceux du modèle de type (boyaux-photos.js). */
function boyauxEnPlus() {
  const { bascule: a, chariot: dx } = POSE;
  const tourne = (p) => autourDuTourillon(p, a).add(new THREE.Vector3(0, 0, POSE.cote)).toArray();
  const tourneDir = (d) => new THREE.Vector3(...d).applyQuaternion(RZ(a)).toArray();
  return boyauxPhotos(KIT.bag(), tourne, tourneDir, dx).group();
}

function F04(api) {
  const { bascule: a, chariot: dx } = POSE;
  const pieces = [];
  const sub = (id, o = {}) => api.sub(id, id === 'F08' ? { ...o, bascule: a, cote: POSE.cote } : id === 'F14' ? { ...o, chariot: dx } : o);
  const meta = base.F04(apiQuiNote(api, pieces, sub));
  let mat = null;
  for (const p of pieces) {
    const ref = p.userData.partRef;
    if (ref === 'F14') {
      // Mât basculé autour du tourillon du support (le haut vers l'arrière de la machine).
      p.position.copy(autourDuTourillon(p.position, a));
      p.quaternion.premultiply(RZ(a));
      p.position.z += POSE.cote;
      mat = p;
    }
    if (ref === '6' || ref === '7') {
      // Tabouret (6) et console (7) : déplacés devant la machine (même hauteur qu'au modèle de type).
      p.position.x = POSE.console.x;
      p.position.z = POSE.console.z;
      p.rotation.y = POSE.console.rot;
    }
    if (ref === '2') {
      // Panier : le treillis soudé des ridelles laisse la place à la tôle perforée de la cage (ligne 11).
      p.traverse((o) => { if (o.isMesh && o.material?.name === 'zinc') o.visible = false; });
    }
    if (ref === 'F13') {
      // Toit : tôle du dessus grise de poussière (photos), au lieu du noir du modèle de type.
      const gris = matiere('black').clone();
      gris.color.setHex(0x77736c);
      gris.roughness = 0.8;
      gris.clearcoat = 0.1;
      p.traverse((o) => { if (o.isMesh && o.material?.name === 'black') o.material = gris; });
    }
    if (ref === '4') {
      // Plancher F09 : boîtes de jonction 9 et 10 blanches sur les photos (gris du modèle de type).
      const blanc = matiere('grey').clone();
      blanc.color.setHex(0xd9d6cc);
      blanc.name = 'grey';
      // Garde de courroie (29) et surpresseur (21) rouges sur les photos (noirs au modèle de type).
      p.traverse((o) => {
        if (o.userData.partRef !== '29' && o.userData.partRef !== '21') return;
        o.traverse((m) => { if (m.isMesh && m.material?.name === 'black') m.material = matiere('red'); });
      });
      p.traverse((o) => {
        if (o.userData.partRef !== '9' && o.userData.partRef !== '10') return;
        o.traverse((m) => { if (m.isMesh && m.material?.name === 'grey') m.material = blanc; });
      });
    }
    if (ref === 'F05') {
      // Chenilles : patins (peints en jaune au modèle de type) et maillons rouillés, brun foncé sous la boue (photos).
      const rouilles = new Map();
      p.traverse((o) => {
        if (!o.isMesh) return;
        const remplace = (m) => {
          if (!m || !['yellow', 'steel', 'darkSteel'].includes(m.name)) return m;
          if (!rouilles.has(m)) {
            const r = m.clone();
            r.name = m.name;
            r.color.setHex(m.name === 'yellow' ? 0x5e4130 : m.name === 'steel' ? 0x5a4233 : 0x3d2f26);
            r.metalness = 0.35;
            r.roughness = 0.85;
            rouilles.set(m, r);
          }
          return rouilles.get(m);
        };
        o.material = Array.isArray(o.material) ? o.material.map(remplace) : remplace(o.material);
      });
    }
    if (ref === '9') {
      p.clear();
      p.add(boyauxUnite());
    }
  }
  // Madriers sous le pied du mât (photos : le pied repose sur deux pièces de bois posées au sol, l'une le long de la
  // machine, l'autre en travers devant). Hauteur : celle qui reste sous le pied une fois le mât basculé.
  mat.updateMatrixWorld(true);
  const boite = new THREE.Box3().setFromObject(mat);
  const h = Math.max(0.1, boite.min.y);
  const xp = (boite.min.x + boite.max.x) / 2;
  const S = api.S;
  api.part('10', lumber(S, [1.2, h / 2, 0.2], [xp - 0.15, h * 0.25, 0.12]), [0.5, -0.3, 0.3]);
  api.part('10', lumber(S, [0.2, h / 2, 1.1], [xp + 0.05, h * 0.75, 0.05]), [0.8, -0.2, 0]);
  // Détails vus sur les photos, absents du modèle de type (details.js).
  pieces.push(api.part('11', cageArriere(), [-0.6, 0, 0]));
  pieces.push(api.part('12', silencieux(), [0, 0.3, -0.4]));
  pieces.push(api.part('13', bancLeviers(), [0, 0, 0.5]));
  pieces.push(api.part('14', boyauxEnPlus(), [0.3, 0.2, 0.4]));
  // 15 — Boyaux du bras (vérins du support coulissant) et du banc de commande manuel (boyaux-bras.js).
  const b15 = boyauxBras(KIT.bag(), POSE.cote).group();
  b15.add(boyauxCommande().group());
  b15.add(blocDistribution(undefined, flex));
  pieces.push(api.part('15', b15, [0.4, 0.1, -0.4]));
  for (const x of [-0.59, -0.93]) pieces.push(api.part('16', etiquette(x), [0, 0, 0.3]));
  // Peinture de l'unité (photos) : rouge terni, tirant sur le rose sous la poussière, comme toute la machine. Clone
  // propre à l'unité : la matière commune « red » ne change pas pour les autres modèles.
  const ternie = matiere('red').clone();
  ternie.color.setHex(0x9e302b);
  ternie.roughness = 0.75;
  ternie.clearcoat = 0.15;
  ternie.name = 'red';
  for (const p of pieces) {
    p.traverse((o) => {
      if (!o.isMesh) return;
      if (Array.isArray(o.material)) o.material = o.material.map((m) => (m.name === 'red' ? ternie : m));
      else if (o.material?.name === 'red') o.material = ternie;
    });
  }
  return { ...meta, view: { dir: [1, 0.5, 1.2] } };
}

export default { ...base, F04, F08, F14 };
