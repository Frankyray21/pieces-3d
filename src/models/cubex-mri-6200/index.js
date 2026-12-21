// Cubex / MRI 6200 — sous-assemblages propres à la 6200, d'après les dessins de
// fabrication Machines Roger International (G:\DOCUMENTATION TECHNIQUE\10 FOREUSES
// ITH(CUBEX), 2021) : toit 10071900, plaque principale 10071400, réservoir
// hydraulique 10102600. Il n'y a pas de manuel de pièces de la 6200 : seules les
// pièces dessinées sont modélisées. L'implantation générale de la foreuse (modèle
// SolidWorks CUBEX6200 REF.SLDASM) n'a pas encore été récupérée.
//
// Unités : mètres (1 po = 0,0254 m). Repère : X vers l'avant, Y vers le haut.
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';
import { prechargerStl, stlGeo } from './stl.js';
import cubex5200 from '../cubex-mri-5200/index.js';
import { flex } from '../cubex-mri-5200/raccords.js';
import { TRAJETS } from '../cubex-mri-5200/raccords-trajets.js';
import { boyau, coude, chenilleEnService, moteurSansPoulie } from './boyaux.js';
import { TRAJETS as TRAJETS_MAT } from './boyaux-trajets.js';
import { withFinish } from '../../viewer/materials.js';

const { V3, toAxis, xf, aim, box, cyl, ring, revolve, hex, shapeGeo, extY, roundPoly, pipe, weld, bag, bolt, nameplate, hose, cable, gland } = KIT;

const IN = 0.0254;
const po = (v) => v * IN;
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Tube carré entre deux points (section s), arêtes adoucies. */
function bar(B, a, b, s = po(2), m = 'red') {
  const A = V3(a), Bv = V3(b);
  B.add(m, aim(box(s, A.distanceTo(Bv), s, 0.004), A.clone().add(Bv).multiplyScalar(0.5), Bv.clone().sub(A)));
}

/** Plat percé (contour x, y dans le plan de la plaque), posé par une matrice de base. */
function flat(B, w, h, t, pos, rot, holes = [], m = 'red') {
  B.add(m, xf(shapeGeo(roundPoly(rect(-w / 2, -h / 2, w / 2, h / 2), Math.min(w, h) * 0.08, 2), t, { holes }), pos, rot));
}

// ================================================================== P01

/**
 * P01 — la Cubex 6200 : géométrie du modèle SolidWorks CUBEX6200 REF (STL du client),
 * en cinq groupes. Les groupes dessinés en détail ouvrent leur page (toit, plaque, réservoir).
 */
export function P01(api) {
  // Les groupes du STL sont remontés de LEVE pour que le trou du moteur de chenille
  // (flanc du châssis, x ≈ 0,88 m) tombe sur l'axe du barbotin de la chenille 5200.
  const LEVE = 0.11;
  const mesh = (n) => {
    const m = new THREE.Mesh(stlGeo(n), KIT.M('red'));
    m.name = n;
    const g = new THREE.Group();
    g.add(m);
    g.position.y = LEVE;
    return g;
  };
  api.part('1', mesh('chassis'), [0, -0.35, 0]);
  api.part('2', mesh('plaque'), [0, 0.25, 0]);
  const toit = mesh('toit');
  toit.add(visserieToit());
  api.part('3', toit, [0, 0.9, 0]);
  api.part('4', mesh('reservoir'), [-0.6, 0.3, 0]);
  api.part('5', mesh('cadre_avant'), [0.6, 0.1, 0]);

  // ---- Repris de la 5200 (absents du modèle 6200) ----
  // Chenilles F05 : barbotin (x local −1,05) sur le trou du moteur de chenille.
  // CZ : ferrures intérieures des chenilles (z local −0,23) appuyées sur les flancs du châssis (z = ±0,50).
  const CX = 1.93, CZ = 0.73;
  const rh = api.sub('F05');
  rh.position.set(CX, 0, CZ);
  chenilleEnService(rh, mats().chenille, 0, mats().bati);
  api.part('F05', rh, [0, 0, 1.0]);
  const lh = api.sub('F05');
  lh.position.set(CX, 0, -CZ);
  lh.scale.z = -1;
  chenilleEnService(lh, mats().chenille, 57, mats().bati);
  api.part('F05', lh, [0, 0, -1.0]);

  // Mât F14 avec tête de rotation, devant le cadre avant incliné (même orientation que la 5200).
  const mast = api.sub('F14', { tablesFermees: true });
  mast.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1),
  ));
  // Dos du mât à 7 cm de la face avant du cadre (x = 3,331 sondé) pour loger la glissière ; pied au sol.
  mast.position.set(MX, MY, 0);
  api.part('F14', mast, [1.4, 0.3, 0]);

  // Équipement de la plaque principale F09 de la 5200 (sans sa plaque), réduit aux pièces
  // confirmées sur les photos de la 6200. Le moteur électrique F10 est gris sur la 6200.
  // Pas de surcompresseur : la 6200 n'a pas de compresseur dans la foreuse, contrairement
  // à la 5200 (F09, rep. 17, 21 à 29) — c'est ce qui distingue les deux (François, 2026-12-14).
  const F09 = api.sub('F09');
  // Dessus de la plaque principale du STL : y = 0,78 (sondé) ; le dessus de la plaque F09 est à y local 0.
  const O9 = new THREE.Vector3(1.66, PLAQUE_Y, 0);
  const noir = KIT.M('black'), rouge = KIT.M('red');
  for (const c of [...F09.children]) {
    const ref = c.userData.partRef;
    if (!F09_VUS.has(ref)) continue;
    if (ref === 'F10') moteurSansPoulie(c, mats().moteur);
    c.position.add(O9);
    api.part(ref === 'F10' ? 'F10' : `F09.${ref}`, c, ref === 'F10' ? [0, 1.3, 0] : [0, 0.9, c.position.z > 0 ? 0.4 : -0.4]);
  }

  // Phares DEL (F11, rep. 15 de la 5200) sur le haut du réservoir, vus sur les photos.
  const F11 = api.sub('F11');
  for (const c of [...F11.children]) {
    if (c.userData.partRef !== '15') continue;
    // Socles sur le dessus du réservoir (y = 1,53 sondé ; dessous des phares à y local 0,90).
    const zc = new THREE.Box3().setFromObject(c).getCenter(new THREE.Vector3()).z;
    c.position.add(new THREE.Vector3(0.15, RES_Y - 0.90, zc > 0 ? -0.1 : 0));
    api.part('F11.15', c, [0, 0.5, 0]);
  }

  // Mât : gris-noir sur les photos, tables grises, tête de rotation rouge.
  // Noir de service : gris-noir terni qui laisse lire les profilés, les tables un peu plus claires (acier frotté).
  const tables = mats().tables, noirMat = mats().noirMat;
  for (const c of mast.children) {
    const ref = c.userData.partRef;
    if (ref === '1' || ref === '2') continue;
    const cible = ref === '5' ? tables : noirMat;
    c.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material === rouge || o.material.name === 'redDark' || o.material.name === 'castIron') o.material = o.material.name === 'castIron' ? tables : cible;
      else if (o.material === noir) o.material = noirMat;
    });
  }
  // Tige de forage jaune sous la tête de rotation (axe des tiges : 0,59 m devant l'axe du mât).
  const tige = bag();
  // Du fond du trou (−0,3 m) jusque dans la broche de la tête (bas de la tête : 1,68 m).
  const XT = MX + 0.59, yH = 1.68 + DYM; // axe des tiges, bas de la tête de rotation
  tige.add('yellow', xf(cyl(0.044, yH + 0.35, { seg: 24 }), [XT, (yH + 0.05 - 0.3) / 2, 0]));
  for (const y of [0.05, yH - 0.06]) tige.add('darkSteel', xf(cyl(0.047, 0.1, { seg: 24 }), [XT, y, 0]));
  api.part('13', tige.group(), [0.6, 0, 0]);

  // ---- D'après les photos de terrain de la 6200 ----
  api.part('6', consoleArriere(), [-0.9, 0.2, 0]);
  api.part('7', plateformeArriere(), [-1.3, 0, 0]);
  for (const [x, z, zA, yBr] of VERINS) api.part('10', verinStab(x, z, zA, yBr), [0, -0.25, Math.sign(z) * 0.5]);
  api.part('15', glissiere(), [0.8, 0, 0]);
  api.part('16', raccords5200(), [0, 0.35, 0.3]);
  api.part('11', gyrophare(), [0, 0.6, 0]);
  api.part('12', boyauxMat(), [0.9, 0.6, 0]);

  return { view: { dir: [1, 0.55, 1.15], section: { axis: 'z', pos: 0.29 } } };
}

/** Visserie et trappe du toit (dessin 10071900, repères 4, 5, 7 et 8), dans le repère du STL : dix boulons de tôle,
 *  disque boulonné sur le trou rond, écrous du support de boom. Le STL du client n'a que les tôles et le cadre. */
function visserieToit() {
  const B = bag(), y = 1.504, xc = 1.499; // dessus des tôles sondé à 1,614 m, moins LEVE
  for (const x of [-41.05, -6.1, -2.0, 41.2]) for (const z of [-18.75, 18.75]) B.add('steel', bolt([xc - po(x), y, po(z)], [0, 1, 0], po(0.5)));
  const h = [0.53, 0.25], R = po(5.5);
  B.add('red', xf(revolve([[0, 0], [R, 0], [R, po(0.2)], [R - po(0.05), po(0.25)], [0, po(0.25)]], 40), [h[0], y, h[1]]));
  B.add('red', xf(box(po(4), po(0.6), po(1), 0.002), [h[0], y + po(0.55), h[1]]));
  for (const s of [-1, 1]) B.add('steel', bolt([h[0] + s * po(4.9), y + po(0.25), h[1]], [0, 1, 0], po(0.5)));
  // Cordons du cadre sous les tôles, aux quatre poteaux, et joint des deux tôles.
  B.add('black', xf(box(0.003, 0.002, 1.05), [1.632, y + 0.0002, 0]));
  return B.group();
}

// ================================================================== équipements vus sur les photos
//
// Photos de terrain de la Cubex 6200 (François, 2026-11-30) : console arrière à voyants
// verts (600 V), plateforme arrière à grilles rouges perforées et main courante bleue,
// boîte « SETUP JUNCTION BOX » Machines Roger, banque de valves latérale, vérins
// stabilisateurs, gyrophare jaune, boyaux du mât en boucle. Dimensions estimées sur photo.

let MATS = null;
function mats() {
  if (!MATS) {
    const mk = (n, p) => { const m = new THREE.MeshStandardMaterial(p); m.name = n; return m; };
    MATS = {
      led: mk('ledVert', { color: 0x30ff6a, emissive: 0x18e050, emissiveIntensity: 1.6, roughness: 0.3 }),
      ambre: mk('voyantAmbre', { color: 0xffa020, emissive: 0xff8000, emissiveIntensity: 1.2, roughness: 0.3 }),
      // Boyaux gris pâle poussiéreux (eau, air) et gaine spirale noire.
      boyauGris: mk('hoseGris', { color: 0x9c9a92, metalness: 0, roughness: 0.82 }),
      spirale: mk('spiralenoire', { color: 0x1c1d1f, metalness: 0, roughness: 0.7 }),
      etiquette: mk('etiquette', { color: 0xf0efe8, metalness: 0, roughness: 0.55 }),
      // Tresse inox des boyaux haute pression (sans relief, comme dans l'export .glb).
      tresse: mk('braidInox', { color: 0xbfc3c8, metalness: 0.9, roughness: 0.42 }),
      danger: mk('etiquetteDanger', { color: 0xc8141c, metalness: 0, roughness: 0.55 }),
    };
    // Fonte des patins et maillons, brune de boue sèche ; moteur électrique gris (photos de la 6200 et de la 2819).
    MATS.chenille = [0x6c6457, 0x5f574b, 0x7a705f, 0x524b41].map((color, i) => { const m = mk(`fonteChenille${i}`, { color, metalness: 0.3, roughness: 0.8 }); m.userData.fin = 'cast'; return m; });
    const fini = (m, f, reg) => { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return withFinish(m, f, reg); };
    MATS.bati = fini(mk('batiChenille', { color: 0x47484a, metalness: 0.15, roughness: 0.78 }), 'cast');
    MATS.noirMat = fini(mk('noirMat', { color: 0x5b5d60, metalness: 0.12, roughness: 0.55 }), 'paintSatin');
    MATS.tables = fini(mk('fonteTables', { color: 0x6a6b6a, metalness: 0.4, roughness: 0.62 }), 'cast');
    MATS.moteur = mk('moteurGris', { color: 0x9aa0a4, metalness: 0.25, roughness: 0.55 });
    MATS.moteur.userData.fin = 'paint';
    MATS.boyauGris.userData.fin = { fine: 0.16, wave: 0.05, rough: 0.2, tint: 0.34, fs: 30, cs: 2.2, env: 1.1 };
    MATS.spirale.userData.fin = 'rubber';
  }
  return MATS;
}

// Cotes sondées sur le STL (lancers de rayons, scripts/audit-modele.mjs) :
// Mât : 5200 à (3,45 ; 0,53) avancé de 0,15 m et descendu de 0,11 m (pied au sol).
const DXM = 0.15, DYM = -0.11, MX = 3.45 + DXM, MY = 0.53 + DYM;
const PLAQUE_Y = 0.78; // dessus de la plaque principale (7/8 po)
const RES_Y = 1.53; // dessus du réservoir
const ARR = 0.008; // face arrière du réservoir (y 0,85 à 1,45)
const TRAV = { x: 0.023, y: 0.45 }; // traverse arrière basse du châssis (face arrière, dessous)
const PLY = 0.36; // dessus du caillebotis de la plateforme arrière

/** 6 — Console électrique arrière (armoire rouge, panneau gris, voyants verts, étiquette 600 V). */
function consoleArriere() {
  const B = bag(), T = mats();
  const x0 = ARR - 0.24, zc = 0.05, y0 = 0.82, W = 0.6, H = 0.72;
  B.add('red', xf(box(0.24, H, W, 0.008), [ARR - 0.12, y0 + H / 2, zc]));
  // Panneau avant gris, encadré
  B.add('grey', xf(box(0.012, H - 0.08, W - 0.12, 0.004), [x0 - 0.006, y0 + H / 2 - 0.01, zc - 0.02]));
  // Plaque Machines Roger (haut) et étiquette 600 VOLTS (à droite)
  B.add(T.etiquette, xf(box(0.004, 0.07, 0.2), [x0 - 0.014, y0 + H - 0.1, zc - 0.05]));
  B.add('black', xf(box(0.005, 0.035, 0.12), [x0 - 0.015, y0 + H - 0.1, zc - 0.05]));
  B.add(T.etiquette, xf(box(0.004, 0.1, 0.1), [x0 - 0.014, y0 + H - 0.2, zc + 0.19]));
  B.add(T.danger, xf(box(0.005, 0.03, 0.1), [x0 - 0.015, y0 + H - 0.165, zc + 0.19]));
  // Voyant ambre en haut, colonne de boutons et sélecteurs
  B.add(T.ambre, aim(cyl(0.016, 0.03), [x0 - 0.02, y0 + H - 0.17, zc - 0.05], [-1, 0, 0]));
  for (let i = 0; i < 4; i++) {
    const y = y0 + H - 0.26 - i * 0.075;
    B.add('steel', aim(ring(0.022, 0.014, 0.012), [x0 - 0.018, y, zc - 0.05], [-1, 0, 0]));
    B.add(i % 2 ? 'black' : 'red', aim(cyl(0.013, 0.03), [x0 - 0.026, y, zc - 0.05], [-1, 0, 0]));
    B.add('black', xf(box(0.025, 0.008, 0.03), [x0 - 0.04, y, zc - 0.05]));
  }
  // Rangée de voyants verts (allumés)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    B.add(T.led, aim(cyl(0.011, 0.02), [x0 - 0.02, y0 + 0.1 + j * 0.035, zc - 0.11 + i * 0.03], [-1, 0, 0]));
  }
  // Charnières et loquets de l'armoire
  for (const y of [y0 + 0.12, y0 + H - 0.12]) B.add('steel', aim(cyl(0.009, 0.06), [x0 - 0.008, y, zc - W / 2 + 0.03], [0, 1, 0]));
  B.add('black', xf(box(0.03, 0.08, 0.025, 0.004), [x0 - 0.02, y0 + H / 2, zc + W / 2 - 0.05]));
  // Presse-étoupe et câbles sous l'armoire
  for (let i = 0; i < 4; i++) {
    const z = zc - 0.18 + i * 0.11;
    B.add('black', gland([ARR - 0.12, y0, z], [0, -1, 0], 0.03));
    // Vers la traverse arrière du châssis (passe-câble dans sa face arrière)
    cable(B, [[ARR - 0.12, y0 - 0.02, z], [ARR - 0.11, y0 - 0.07, z], [TRAV.x - 0.04, TRAV.y + 0.03, z * 0.9], [TRAV.x + 0.02, TRAV.y + 0.03, z * 0.9]], 0.009);
    B.add('black', gland([TRAV.x, TRAV.y + 0.03, z * 0.9], [-1, 0, 0], 0.026));
  }
  return B.group();
}

/** Grille perforée (trous oblongs) dans un cadre en tube, plan XY, centrée en (cx, cy), à z. */
function grille(B, x0, x1, y0, y1, z, t = 0.035) {
  const slots = [];
  const w = x1 - x0, h = y1 - y0, L = 0.045, R = 0.009;
  for (let yy = y0 + t + 0.03; yy < y1 - t - 0.02; yy += 0.028) {
    const dec = Math.round((yy - y0) / 0.028) % 2 ? L * 0.6 : 0;
    for (let xx = x0 + t + 0.02 + dec; xx + L < x1 - t - 0.015; xx += L + 0.018) {
      const pts = [];
      for (let k = 0; k <= 6; k++) { const a = Math.PI / 2 + (k / 6) * Math.PI; pts.push([xx + R + Math.cos(a) * R, yy + Math.sin(a) * R]); }
      for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + (k / 6) * Math.PI; pts.push([xx + L - R + Math.cos(a) * R, yy + Math.sin(a) * R]); }
      slots.push(pts.reverse());
    }
  }
  B.add('red', xf(shapeGeo(rect(x0 + t * 0.5, y0 + t * 0.5, x1 - t * 0.5, y1 - t * 0.5), 0.004, { polys: slots }), [0, 0, z]));
  for (const [a, b] of [[[x0, y0 + t / 2, z], [x1, y0 + t / 2, z]], [[x0, y1 - t / 2, z], [x1, y1 - t / 2, z]], [[x0 + t / 2, y0, z], [x0 + t / 2, y1, z]], [[x1 - t / 2, y0, z], [x1 - t / 2, y1, z]]]) bar(B, a, b, t);
  return w * h;
}

/** 7 — Plateforme arrière : caillebotis, deux grilles latérales rouges perforées, main courante gainée bleue. */
function plateformeArriere() {
  const B = bag(), T = mats();
  const x0 = -0.75, x1 = ARR - 0.01, Z = 0.72;
  // Longerons (tube 2 po) sous le caillebotis, suspendus à la traverse arrière du châssis
  for (const z of [-0.4, 0.4]) {
    const yl = PLY - 0.03 - po(1), xh = TRAV.x + 0.03;
    bar(B, [x0, yl, z], [xh + po(1), yl, z], po(2));
    bar(B, [xh, yl, z], [xh, TRAV.y - 0.012, z], po(2));
    B.add('red', xf(box(0.09, 0.012, 0.09, 0.002), [xh, TRAV.y - 0.006, z]));
    for (const dz of [-0.03, 0.03]) B.add('steel', bolt([xh, TRAV.y - 0.012, z + dz], [0, -1, 0], 0.012, { stud: 0.01 }));
  }
  for (const x of [x0 + 0.03, (x0 + x1) / 2, x1 - 0.03]) bar(B, [x, PLY - 0.03, -Z], [x, PLY - 0.03, Z], po(2));
  // Caillebotis (plats porteurs + entretoises)
  for (let z = -Z + 0.04; z <= Z - 0.03; z += 0.035) B.add('darkSteel', xf(box(x1 - x0 - 0.04, 0.03, 0.004), [(x0 + x1) / 2, PLY - 0.015, z]));
  for (let x = x0 + 0.06; x < x1 - 0.03; x += 0.1) B.add('darkSteel', xf(box(0.005, 0.006, 2 * Z - 0.06), [x, PLY - 0.004, 0]));
  // Grilles latérales (portillons) et poteaux
  for (const z of [-Z, Z]) {
    grille(B, x0, x1 - 0.02, PLY, PLY + 1.02, z);
    bar(B, [x0 + 0.02, PLY, z], [x0 + 0.02, PLY + 1.12, z], po(2));
    bar(B, [x1 - 0.04, PLY, z], [x1 - 0.04, PLY + 1.12, z], po(2));
    for (const y of [PLY + 0.2, PLY + 0.85]) B.add('steel', aim(cyl(0.012, 0.07), [x1 - 0.04, y, z + Math.sign(z) * 0.03], [0, 1, 0]));
  }
  // Main courante arrière gainée de boyau bleu
  const blue = new THREE.CatmullRomCurve3([[x1 - 0.04, PLY + 1.12, Z], [x0 + 0.05, PLY + 1.13, Z], [x0 - 0.04, PLY + 1.05, Z - 0.03], [x0 + 0.0, PLY + 0.62, Z - 0.01]].map(V3));
  B.soft('umBlue', new THREE.TubeGeometry(blue, 40, 0.022, 10, false));
  for (const y of [PLY + 1.12, PLY + 0.6]) B.add('steel', aim(ring(0.03, 0.022, 0.03), [x0 + 0.02, y, Z - 0.01], [1, 0, 0]));
  // Seau d'huile posé sur le caillebotis (jaune et noir, vu sur les photos)
  B.add('black', xf(revolve([[0, 0], [0.13, 0], [0.145, 0.34], [0, 0.34]], 24), [x0 + 0.25, PLY, 0.4]));
  B.add('safety', xf(revolve([[0, 0], [0.152, 0], [0.152, 0.03], [0, 0.03]], 24), [x0 + 0.25, PLY + 0.34, 0.4]));
  B.add(T.etiquette, xf(revolve([[0.146, 0], [0.147, 0], [0.147, 0.14], [0.146, 0.14]], 24, true), [x0 + 0.25, PLY + 0.1, 0.4]));
  return B.group();
}

// Vérins stabilisateurs : arrière derrière les chenilles, avant à l'extérieur des chenilles.
// Pièces de la plaque F09 de la 5200 confirmées sur les photos de la 6200 (voir data.json).
// Sans le surcompresseur de la 5200 (rep. 17, 21, 22, 24, 29) : la 6200 n'a pas de compresseur.
const F09_VUS = new Set(['F10', '9', '10', '11', '12', '13', '14', '16', '18', '19', '20']);

/** 15 — Glissière du mât (« slide over ») : deux rails chromés horizontaux tenus par des flasques rouges
 *  sur la face avant du cadre, patins du mât serrés sur les rails (photos de face et de côté). */
function glissiere() {
  const B = bag();
  const xf0 = 3.331, xr = xf0 + 0.035, Z = 0.62;
  for (const y of [0.66, 0.98]) B.add('chrome', aim(cyl(0.03, 2 * Z + 0.08, { seg: 24 }), [xr, y, 0], [0, 0, 1]));
  for (const s of [-1, 1]) {
    // Flasque d'extrémité : appuyée sur la traverse avant (y 0,7–0,8), remonte pour tenir le rail haut.
    B.add('red', xf(shapeGeo(roundPoly([[2.98, 0.6], [xr + 0.06, 0.6], [xr + 0.06, 1.04], [2.98, 1.04]], 0.02, 2), 0.025, { holes: [[xr, 0.66, 0.031], [xr, 0.98, 0.031]] }), [0, 0, s * (Z + 0.0125)]));
    for (const y of [0.66, 0.98]) B.add('steel', aim(ring(0.05, 0.031, 0.02), [xr, y, s * (Z + 0.035)], [0, 0, s]));
    for (const [x, y] of [[3.05, 0.68], [3.05, 0.95], [3.2, 0.76]]) B.add('steel', bolt([x, y, s * (Z + 0.025)], [0, 0, s], 0.016));
    // Patins du mât (z = ±0,16) : bloc rouge serré sur les deux rails, boulonné au dos du mât.
    const zp = s * 0.16;
    B.add('red', xf(box(0.07, 0.42, 0.12, 0.006), [xr + 0.003, 0.82, zp]));
    for (const y of [0.66, 0.98]) B.add('darkSteel', aim(ring(0.045, 0.03, 0.13, 24), [xr, y, zp], [0, 0, 1]));
    for (const y of [0.72, 0.92]) for (const dz of [-0.04, 0.04]) B.add('steel', bolt([xr + 0.04, y, zp + dz], [1, 0, 0], 0.014));
  }
  return B.group();
}

// [x, z du vérin, z d'appui, y de la ferrure] : arrière sur les flancs du châssis (z = ±0,50),
// avant sur le cadre avant incliné (z = ±0,85), à l'extérieur des chenilles (z = ±0,94).
const VERINS = [[0.42, 0.66, 0.5, 0.68], [0.42, -0.66, -0.5, 0.68], [3.0, 1.03, 0.85, 0.8], [3.0, -1.03, -0.85, 0.8]];

/** 10 — Vérin stabilisateur vertical : corps orange, tige chromée, patin au sol, ferrure au châssis. */
function verinStab(x, z, zA, yBr) {
  const B = bag();
  const yTop = yBr + 0.09, yFoot = 0.025, s = Math.sign(z);
  B.add('orange', xf(cyl(0.055, yTop - 0.32), [x, (yTop + 0.32) / 2, z]));
  B.add('orange', xf(cyl(0.065, 0.04), [x, yTop - 0.02, z]));
  B.add('orange', xf(cyl(0.065, 0.04), [x, 0.34, z]));
  B.add('chrome', xf(cyl(0.032, 0.34 - 0.07), [x, (0.34 + 0.07) / 2, z]));
  B.add('darkSteel', xf(revolve([[0, 0], [0.11, 0], [0.11, 0.025], [0.05, 0.05], [0, 0.05]], 24), [x, yFoot - 0.02, z]));
  // Ferrure : plaque soudée au châssis
  // Ferrure : collier autour du corps, bras jusqu'à la plaque boulonnée sur le flanc (z d'appui zA)
  B.add('red', xf(cyl(0.07, 0.12), [x, yBr, z]));
  B.add('red', xf(box(0.1, 0.1, Math.abs(z - zA) - 0.05), [x, yBr, (z + zA) / 2 - s * 0.01]));
  B.add('red', xf(box(0.2, 0.16, 0.016, 0.003), [x, yBr, zA + s * 0.008]));
  for (const [dx, dy] of [[-0.075, -0.055], [0.075, -0.055], [-0.075, 0.055], [0.075, 0.055]]) B.add('steel', bolt([x + dx, yBr + dy, zA + s * 0.016], [0, 0, s], 0.014));
  // Boyaux : des orifices haut et bas du corps jusqu'aux raccords de cloison sur le flanc
  for (const [yp, yc] of [[yTop - 0.05, yBr + 0.12], [0.4, yBr - 0.12]]) {
    const zf = zA + s * 0.03;
    B.add('steel', aim(hex(0.03, 0.03), [x - 0.12, yc, zA + s * 0.015], [0, 0, s]));
    hose(B, [x - 0.06, yp, z], [-1, 0, 0], [x - 0.12, yc, zf], [0, 0, s], [[x - 0.16, (yp + yc) / 2, (z + zf) / 2]], 0.009);
  }
  return B.group();
}

/** 11 — Gyrophare jaune sur le haut du réservoir. */
function gyrophare() {
  const B = bag(), T = mats();
  const p = [0.12, RES_Y, 0.18];
  B.add('black', xf(cyl(0.06, 0.04), [p[0], p[1] + 0.02, p[2]]));
  B.add('safety', xf(revolve([[0, 0], [0.055, 0], [0.055, 0.1], [0.04, 0.14, true], [0, 0.15]], 24), [p[0], p[1] + 0.04, p[2]]));
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; B.add('black', xf(box(0.006, 0.13, 0.006), [p[0] + Math.cos(a) * 0.058, p[1] + 0.1, p[2] + Math.sin(a) * 0.058])); }
  // Câble posé sur le dessus du réservoir jusqu'au presse-étoupe du dessus de la console
  cable(B, [[p[0] - 0.06, p[1] + 0.01, p[2]], [p[0] - 0.15, p[1] + 0.007, p[2]], [ARR - 0.05, p[1] + 0.03, p[2]], [ARR - 0.12, 1.6, p[2]], [ARR - 0.12, 1.555, p[2]]], 0.006);
  B.add('black', gland([ARR - 0.12, 1.54, p[2]], [0, 1, 0], 0.022));
  return B.group();
}

/** 12 — Boyaux du mât : boyau d'eau gris du joint tournant, faisceau noir en gaine spirale jusqu'au sol.
 *  Tracés de cordes lourdes (boyaux-trajets.js) : ils pendent entre leurs appuis, sans arche libre. */
function boyauxMat() {
  const B = bag(), T = mats();
  const du = (n) => TRAJETS_MAT.filter((t) => t.nom === n);
  for (const t of du('gris')) {
    const c = boyau(B, t, { cover: T.boyauGris });
    // Boyau d'eau à carcasse : spires d'armature qui marquent la gaine, deux colliers à vis à chaque bout.
    const L = c.getLength(), n = Math.floor(L / 0.026), Y = [];
    for (let i = 3; i < n - 3; i++) Y.push(i / n);
    for (const u of Y) B.soft(T.boyauGris, aim(revolve([[t.r * 0.985, -0.006], [t.r * 1.045, -0.002], [t.r * 1.045, 0.002], [t.r * 0.985, 0.006]], 16, true), c.getPointAt(u), c.getTangentAt(u)));
    for (const d of [0.13, 0.16, L - 0.16, L - 0.13]) B.add('steel', aim(ring(t.r * 1.12, t.r, 0.013, 24), c.getPointAt(d / L), c.getTangentAt(d / L)));
  }
  coude(B, [4.15, 2.378, 0], [-0.3, 0, 1], 0.03);
  coude(B, [2.76, 1.066, 0.5], [1, 0, 0], 0.03);
  for (const t of du('noir')) boyau(B, t, { cover: 'hose', spirale: T.spirale });
  coude(B, [2.76, 1.066, -0.72], [1, 0, 0], 0.042);
  return B.group();
}

// ================================================================== 16 — boyaux de la 5200

// Décalages F04 (5200) → P01 (6200) des sous-assemblages qui portent les orifices.
const D_F09 = [1.66 - -0.21, PLAQUE_Y - 0.975, 0]; // plaque F09 (pompes F10, banques de valves, boîtes)
const D_MAT = [MX - 2.05, MY - 0.42, 0]; // mât F14

/** Point du trajet 5200 décalé : un bout suit sa pièce, les points intermédiaires passent de l'un à l'autre. */
function decale(p, dA, dB, t) {
  return p.map((v, i) => v + dA[i] + (dB[i] - dA[i]) * t);
}

/**
 * Boyaux de raccordement de la 5200 (raccords-trajets.js) dont les deux bouts existent sur la 6200 :
 * refoulements des pompes F10 vers les banques de valves, banque 16 → mât, tête → platine du mât.
 * Les aspirations partent du réservoir de la 5200 (absent ici) : amorcées seulement, des pompes à
 * l'ouverture de la plaque (piquages du réservoir 6200 inconnus, photo demandée). Câble de console refait vers
 * la même prise de la boîte de jonction F09.10.
 */
function raccords5200() {
  const B = bag();
  const quoi = (t) => (t.nom.startsWith('refoulement') ? [D_F09, D_F09] : t.nom.startsWith('banc') ? [D_F09, D_MAT] : t.nom.startsWith('tête') ? [D_MAT, D_MAT] : null);
  for (const t of TRAJETS) {
    const d = quoi(t);
    // Refoulements des pompes et banque 16 → mât : cordes pendantes (boyaux-trajets.js), sans pli.
    const pendant = TRAJETS_MAT.find((q) => q.nom === t.nom);
    if (pendant) { boyau(B, pendant); continue; }
    if (!d) continue;
    const n = t.mid.length + 1;
    const mid = t.mid.map((p, i) => decale(p, d[0], d[1], (i + 1) / n));
    flex(B, decale(t.a, d[0], d[0], 0), t.da, decale(t.b, d[1], d[1], 0), t.db, mid, t.r, { ends: t.ends || [true, true], k: t.k });
  }
  // Aspirations des pompes : des coudes des pompes jusque dans l'ouverture de la plaque juste dessous (x 2,36 à
  // 2,43 ; z 0,23 à 0,41), vers le réservoir par-dessous. Les piquages du réservoir ne sont pas connus : le boyau
  // s'arrête sous la plaque, hors de vue.
  aspiration(B, [2.37, 0.93, 0.39], [2.396, 0.35], 0.03);
  aspiration(B, [2.30, 0.94, 0.563], [2.396, 0.275], 0.025);
  // Traversée de plaque 2 po sous le boyau tressé F09.17 (son bout bas est à 4 cm au-dessus de la plaque) :
  // sur la 5200 il rejoint les vannes sous la plaque, non visibles sur les photos de la 6200.
  const T17 = [0.92, PLAQUE_Y, -0.081];
  B.add('steel', aim(hex(0.075, 0.022), [T17[0], T17[1] + 0.011, T17[2]], [0, 1, 0]));
  B.add('steel', xf(cyl(0.034, 0.045, { seg: 20 }), [T17[0], T17[1] + 0.022 + 0.0105, T17[2]]));
  B.add('steel', aim(ring(0.05, 0.034, 0.006, 24), [T17[0], T17[1] + 0.003, T17[2]], [0, 1, 0]));
  // Câble de la console arrière : du côté +Z de l'armoire, dehors le long du réservoir, puis
  // au-dessus de la plaque jusqu'à la prise de la boîte de jonction (orifice 5200 décalé).
  const cab = TRAJETS.find((t) => t.cable);
  const b = decale(cab.b, D_F09, D_F09, 0);
  const a = [ARR - 0.12, 0.95, 0.05 + 0.3];
  B.add('black', gland(a, [0, 0, 1], 0.026));
  flex(B, [a[0], a[1], a[2] + 0.02], [0, 0, 1], b, cab.db, [[ARR - 0.12, 0.93, 0.74], [0.3, 0.9, 0.76], [0.62, 0.92, 0.72]], cab.r, { cover: 'rubber', fit: 'darkSteel' });
  prise(B, b, cab.db);
  return B.group();
}

/** Boyau d'aspiration : enfilé sur le coude de la pompe (sortie à 45° vers le bas), deux colliers à vis, puis dans
 *  l'ouverture de la plaque. */
function aspiration(B, a, [x, z], r) {
  const A = V3(a), D = new THREE.Vector3(1, -1, 0).normalize();
  const c = new THREE.CatmullRomCurve3([A.clone().addScaledVector(D, -0.05), A.clone(), new THREE.Vector3(x, PLAQUE_Y - 0.02, z), new THREE.Vector3(x - 0.02, PLAQUE_Y - 0.2, z)], false, 'centripetal');
  B.soft('hose', new THREE.TubeGeometry(c, 30, r, 18, false));
  for (const s of [-0.036, -0.016]) {
    const P = A.clone().addScaledVector(D, s);
    B.add('steel', aim(ring(r + 0.0025, r - 0.001, 0.011, 28), P, D));
    B.add('steel', aim(box(0.022, 0.014, 0.016, 0.002), P.clone().add(new THREE.Vector3(0, 0, r + 0.007)), D));
  }
}

/** Prise de câble à bride carrée (4 vis) sur une face de normale n (comme sur la 5200). */
function prise(B, p, n) {
  const N = V3(n).normalize(), P = V3(p);
  const U = Math.abs(N.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const R = new THREE.Vector3().crossVectors(U, N).normalize(), W = new THREE.Vector3().crossVectors(N, R);
  B.add('darkSteel', aim(box(0.05, 0.004, 0.05, 0.002), P.clone().addScaledVector(N, 0.002), N));
  B.add('darkSteel', aim(cyl(0.016, 0.012, { seg: 18 }), P.clone().addScaledVector(N, 0.01), N));
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    B.add('steel', aim(cyl(0.003, 0.003, { seg: 8 }), P.clone().addScaledVector(R, i * 0.019).addScaledVector(W, j * 0.019).addScaledVector(N, 0.0055), N));
  }
}

// ================================================================== P02 — toit 10071900

// Cadre 10071901 : tube carré 2 × 2 × 1/4 po, 87 × 43 po hors-tout, dessus à 27 po.
const RX = po(43.5), RZ = po(21.5), S = po(2), TOP = po(27), YC = TOP - S / 2;
const XCROSS = po(-4.9); // traverse médiane
const PT = po(0.125); // tôles du toit
const SEAM = po(-4.1); // joint des deux tôles (support de boom)

export function P02(api) {
  const P = (ref, g, e) => api.part(ref, g, e);

  // 1 — Cadre de toit (mécano-soudé) : longerons, traverses, pattes, poteaux.
  {
    const B = bag();
    for (const z of [RZ - S / 2, -RZ + S / 2]) bar(B, [-RX, YC, z], [RX, YC, z]);
    for (const x of [-RX + S / 2, RX - S / 2, XCROSS]) bar(B, [x, YC, -RZ + S], [x, YC, RZ - S]);
    // Cordons aux jonctions des traverses.
    for (const x of [-RX + S / 2, RX - S / 2, XCROSS]) for (const s of [-1, 1]) {
      const z = s * (RZ - S);
      for (const d of [-1, 1]) B.soft('red', weld([x + d * (S / 2 + 0.002), YC - S / 2 + 0.006, z], [x + d * (S / 2 + 0.002), YC + S / 2 - 0.006, z], 0.003));
    }
    // Bout arrière : pattes inclinées à 99° (vers l'extérieur) et poteaux droits à plaque de boulonnage.
    const lean = Math.tan((9 * Math.PI) / 180) * TOP;
    for (const s of [-1, 1]) {
      const z = s * (RZ - S / 2);
      const top = [-RX + S / 2, YC - S / 2, z], foot = [-RX + S / 2 - lean, po(1.2), z];
      bar(B, top, foot);
      // Patte de fixation (plat 1) au pied, percée.
      flat(B, po(2.5), po(4), po(0.375), [foot[0] - po(0.6), po(1.0), z + s * po(1.5)], [0, 0, (9 * Math.PI) / 180], [[0, -po(0.9), po(0.4)]]);
      // Poteau droit (tube) jusqu'au plancher, plaque de boulonnage 7 et semelle.
      const xp = -RX + po(2.8);
      bar(B, [xp, YC - S / 2, z - s * po(2.2)], [xp, po(0.375), z - s * po(2.2)]);
      flat(B, po(2.2), po(8.2), po(0.375), [xp, po(7.5 + 4.1), z - s * (po(2.2) + S / 2 + po(0.19))], null, [[0, po(2.4), po(0.28)], [0, -po(2.4), po(0.28)]]);
      B.add('red', xf(extY(roundPoly(rect(-po(2), -po(1.5), po(2), po(1.5)), po(0.2), 2), po(0.375), { holes: [[-po(1.3), 0, po(0.28)], [po(1.3), 0, po(0.28)]] }), [xp, po(0.19), z - s * po(2.2)]));
    }
    // Bout avant : plats 12 et pattes 1 en saillie de 3/4 po, inclinées vers le bas.
    for (const s of [-1, 1]) {
      const z = s * (RZ - S / 2);
      flat(B, po(0.75), S, po(0.375), [RX + po(0.375), YC, z], [0, Math.PI / 2, 0]);
      const a = -(25 * Math.PI) / 180;
      flat(B, po(2), po(8), po(0.375), [RX + po(1.9), YC - po(3.6), z], [0, Math.PI / 2, 0].map((v, i) => (i === 2 ? a : v)), [[0, -po(2.6), po(0.4)]]);
    }
    // Poteau central 6 sous la traverse médiane (descend plus bas que les pattes), semelle de 2 po.
    const zc = po(-3.2);
    bar(B, [XCROSS, YC - S / 2, zc], [XCROSS, po(-4.5), zc]);
    B.add('red', xf(box(po(2), po(0.375), po(4), 0.002), [XCROSS + po(1), po(-4.5) - po(0.19), zc]));
    // Plaque 11 (10071903, 14 5/8 × 7 1/8 po) : embase du support de boom, percée.
    B.add('red', xf(extY(roundPoly([[0, -po(3.56)], [po(10), -po(3.56)], [po(14.6), 0], [po(10), po(3.56)], [0, po(3.56)]], po(0.4), 2), po(0.5),
      { holes: [[po(3), 0, po(0.8)], [po(6.5), po(1.5), po(0.3)], [po(6.5), -po(1.5), po(0.3)], [po(9), 0, po(0.3)], [po(11.5), 0, po(0.35)]] }), [XCROSS + S / 2, YC - S / 2 + po(0.25), -RZ + S + po(4)]));
    P('1', B.group(), [0, -0.25, 0]);
  }

  // 2, 3 — Tôles du toit (10071904, 10071905) : bords tombés à 45°, 44 1/8 po de large.
  const X0 = po(-46.78), X1 = po(46.78), Z0 = po(22.06), YP = TOP + PT / 2;
  const plate = (xa, xb, holes, outerX) => {
    const B = bag();
    B.add('red', xf(extY(rect(xa, -Z0, xb, Z0), PT, { holes }), [0, YP, 0]));
    // Rebords à 45° sur les trois côtés libres.
    const rim = (a, b) => {
      const A = V3(a), Bv = V3(b), d = Bv.clone().sub(A), L = d.length(); d.normalize();
      const out = new THREE.Vector3(-d.z, 0, d.x);
      const g = box(L, po(1.2), PT, 0.0006);
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 4));
      g.applyMatrix4(new THREE.Matrix4().makeBasis(d, new THREE.Vector3(0, 1, 0), out));
      B.add('red', g.translate(...A.add(Bv).multiplyScalar(0.5).add(out.multiplyScalar(po(0.42))).add(new THREE.Vector3(0, YP - po(0.42), 0)).toArray()));
    };
    rim([outerX, 0, Z0], [outerX, 0, -Z0].map((v, i) => v));
    rim([xa, 0, Z0], [xb, 0, Z0]);
    rim([xb, 0, -Z0], [xa, 0, -Z0]);
    return B;
  };
  {
    const B = plate(X0, SEAM - po(0.03), [], X0);
    P('3', B.group(), [-0.15, 0.45, 0]);
  }
  const HX = po(37), HZ = po(-14), HR = po(4.6); // trappe ronde
  {
    const B = plate(SEAM + po(0.03), X1, [[HX, HZ, HR]], X1);
    P('2', B.group(), [0.15, 0.45, 0]);
  }
  // 4 — Boulons de toit (×10) : 8 aux coins des tôles, 2 sur la trappe.
  const holes = [];
  for (const x of [-41.05, -6.1, -2.0, 41.2]) for (const z of [-18.75, 18.75]) holes.push([po(x), po(z)]);
  holes.push([HX - HR - po(0.6), HZ], [HX + HR + po(0.6), HZ]);
  holes.forEach(([x, z]) => {
    const B = bag();
    B.add('steel', bolt([x, TOP + PT + (Math.abs(z - HZ) < 0.01 ? po(0.25) : 0), z], [0, 1, 0], po(0.5)));
    P('4', B.group(), [0, 0.55, 0]);
  });
  // 5 — Plaque de trappe (24022004) : disque boulonné à oreilles.
  {
    const B = bag();
    B.add('red', xf(revolve([[0, 0], [HR + po(0.9), 0], [HR + po(0.9), po(0.25)], [0, po(0.25)]], 36), [HX, TOP + PT, HZ]));
    B.add('red', xf(box(po(4), po(0.6), po(1), 0.002), [HX, TOP + PT + po(0.55), HZ]));
    P('5', B.group(), [0, 0.7, 0]);
  }
  // 6 — Support de boom (10062119) : profilé de 1 1/16 po sur le joint des tôles.
  const BZ = [po(-17.9), po(17.4)];
  {
    const B = bag();
    const y = TOP + PT;
    B.add('red', xf(box(po(1.0625), po(1.5), BZ[1] - BZ[0], 0.002), [SEAM, y + po(0.75), (BZ[0] + BZ[1]) / 2]));
    for (const z of BZ) B.add('red', xf(box(po(3), po(0.375), po(2.5), 0.002), [SEAM, y + po(0.19), z]));
    P('6', B.group(), [0, 0.8, 0]);
  }
  // 7, 8, 9 — Rondelles frein, écrous et boulons 1/2-13 × 3 1/2 du support de boom.
  BZ.forEach((z) => {
    const y = TOP + PT + po(0.375);
    const W = bag(), N = bag(), Bo = bag();
    W.add('steel', xf(ring(po(0.45), po(0.27), po(0.12), 14), [SEAM + po(1.1), y + po(0.06), z]));
    N.add('steel', xf(hex(po(0.75), po(0.44)), [SEAM + po(1.1), y + po(0.34), z]));
    Bo.add('steel', bolt([SEAM + po(1.1), TOP - S, z], [0, -1, 0], po(0.5), { washer: false }));
    Bo.add('steel', xf(cyl(po(0.25), po(3.5), { seg: 10 }), [SEAM + po(1.1), TOP - S + po(1.75), z]));
    P('7', W.group(), [0.15, 0.9, 0]);
    P('8', N.group(), [0.15, 1.0, 0]);
    P('9', Bo.group(), [0.15, -0.35, 0]);
  });
  return { view: { dir: [0.9, 0.7, 1.1] } };
}

// ================================================================== P03 — plaque principale 10071400

// Plaque 10071401 : 72 3/8 × 66 po, 7/8 po d'épaisseur (1166 lb), coins arrondis.
// Coordonnées relevées au dessin (échelle 1:10) : X le long des 72 3/8 po, Z le long des 66 po.
const PX = (px) => po((px - 205) / 10.98 - 36.19);
const PZ = (py) => po((py - 98) / 10.98 - 33);
const PL = po(0.875);

export function P03(api) {
  const P = (ref, g, e) => api.part(ref, g, e);
  const W = po(72.375) / 2, D = po(33);
  // Découpes (x0, y0, x1, y1 en pixels du dessin).
  const cuts = [[650, 357, 862, 565], [363, 285, 417, 493], [243, 335, 288, 417], [591, 257, 625, 290], [795, 590, 829, 623], [934, 560, 968, 648]];
  const bolts = [[215, 273], [215, 383], [215, 461], [215, 537], [215, 647], [428, 273], [428, 383], [428, 461], [428, 537], [428, 647],
    [637, 273], [637, 383], [637, 537], [637, 647], [989, 273], [989, 383], [989, 461], [989, 537], [989, 647]];
  // Bossages (barres rondes soudées) par repère : [rayon po, hauteur po, positions].
  const boss = {
    2: [0.9, 1.25, [[717, 218], [698, 258], [820, 270], [801, 309], [781, 640], [796, 683], [673, 683], [688, 723]]],
    3: [0.65, 1.0, [[628, 703], [609, 729], [640, 738]]],
    4: [1.0, 1.25, [[606, 433], [606, 488]]],
    6: [2.0, 3.375, [[325, 307], [461, 307], [325, 440], [461, 440]]],
    7: [0.7, 0.75, [[533, 355], [576, 343], [533, 387], [576, 399], [747, 740], [773, 771]]],
    8: [0.8, 1.0, [[283, 117], [283, 155], [562, 117], [562, 155], [858, 117], [858, 155]]],
  };
  // 1 — Plaque.
  {
    const B = bag();
    const polys = cuts.map(([a, b, c, d]) => roundPoly(rect(PX(a), PZ(b), PX(c), PZ(d)), po(0.6), 2).reverse());
    const holes = [...bolts.map(([x, y]) => [PX(x), PZ(y), po(0.45)]),
      ...Object.values(boss).flatMap(([r, , pts]) => pts.map(([x, y]) => [PX(x), PZ(y), po(r + 0.06)]))];
    B.add('red', xf(extY(roundPoly(rect(-W, -D, W, D), po(2.5), 4), PL, { polys, holes }), [0, -PL / 2, 0]));
    P('1', B.group(), [0, -0.25, 0]);
  }
  // 2, 3, 4, 6, 7, 8 — Barres rondes soudées dans la plaque (percées), cordon en surface.
  for (const [ref, [r, h, pts]] of Object.entries(boss)) {
    pts.forEach(([x, y]) => {
      const B = bag(), X = PX(x), Z = PZ(y), R = po(r);
      B.add('steel', xf(revolve([[0, -PL], [R, -PL], [R, h * IN - po(0.06)], [R - po(0.06), h * IN], [0, h * IN]], 28), [X, 0, Z]));
      B.add('black', xf(cyl(R * 0.42, po(0.02), { seg: 20 }), [X, h * IN + po(0.005), Z]));
      B.soft('red', xf(ring(R + po(0.22), R, po(0.22), 28), [X, po(0.06), Z]));
      P(String(ref), B.group(), [0, 0.25 + h * IN, 0]);
    });
  }
  // 5 — Plaque (patte) près du bord, en bas à gauche du dessin : 8 1/4 × 2 po, debout, Ø 1/4 po.
  {
    const B = bag();
    flat(B, po(8.3), po(2), po(0.375), [PX(267), po(1), PZ(786)], null, [[-po(3), 0, po(0.125)], [po(3), 0, po(0.125)]]);
    P('5', B.group(), [0, 0.2, 0.2]);
  }
  return { view: { dir: [0.5, 1.2, 0.8] } };
}

// ================================================================== P04 — réservoir hydraulique 10102600

// Boîte 10102610 : face arrière droite (x = 0), face avant inclinée ; 39 po de large,
// 22 po de profond en haut, 33 1/4 po en bas ; corps de 30 5/8 po sur pattes de 2 3/4 po.
const TW = po(19.5), TD = po(22), BD = po(33.25), TY0 = po(2.75), TY1 = po(33.4);

export function P04(api) {
  const P = (ref, g, e) => api.part(ref, g, e);
  const slopeX = (y) => BD + ((y - TY0) / (TY1 - TY0)) * (TD - BD); // face avant inclinée
  // 3 — Réservoir (boîte soudée, poignées, pattes, cornières, bagues, trappe de visite).
  {
    const B = bag();
    const prof = [[0, TY0], [BD, TY0], [TD, TY1], [0, TY1]]; // contour (x, y)
    B.add('red', xf(shapeGeo(prof, 2 * TW), [0, 0, 0]));
    // Cornières 14 sous la boîte et pattes.
    for (const z of [-TW + po(1), TW - po(1)]) B.add('red', xf(box(BD - po(2), po(2), po(0.25), 0.002), [BD / 2, TY0 - po(1), z]));
    for (const [x, z] of [[po(2), -TW + po(2)], [po(2), TW - po(2)], [BD - po(3), -TW + po(2)], [BD - po(3), TW - po(2)]]) {
      B.add('red', xf(box(po(2), TY0 - po(0.375), po(2), 0.002), [x, (TY0 - po(0.375)) / 2 + po(0.375), z]));
      B.add('red', xf(box(po(3.5), po(0.375), po(3.5), 0.002), [x, po(0.19), z]));
    }
    // Supports tube 2 (pattes de levage percées) aux coins bas.
    for (const z of [-TW - po(1.5), TW + po(1.5)]) {
      B.add('red', xf(box(po(3), po(3), po(3), 0.003), [po(5.5), TY0 + po(2.5), z]));
      B.add('steel', xf(toAxis(ring(po(1.1), po(0.75), po(3.1), 20), 'z'), [po(5.5), TY0 + po(2.5), z]));
    }
    // Poignées 10 (barres pliées) sur la face arrière, en haut et en bas.
    for (const y of [TY1 - po(4.5), TY0 + po(3)]) {
      B.add('red', pipe([[0, y, po(-15)], [po(-2.5), y, po(-15)], [po(-2.5), y, po(4.5)], [0, y, po(4.5)]], po(0.4), po(0.8), 10));
    }
    // Trappe de visite 18 à raidisseurs en X, face arrière.
    const ex = -po(0.25), zc = po(14), yc = TY0 + po(9);
    B.add('red', xf(box(po(0.375), po(13.9), po(7.6), 0.003), [ex, yc, zc]));
    for (const s of [-1, 1]) {
      const g = box(po(0.375), Math.hypot(po(13), po(7)), po(0.5), 0.001);
      g.rotateX(s * Math.atan2(po(7), po(13)));
      B.add('red', g.translate(ex - po(0.3), yc, zc));
    }
    for (const [dy, dz] of [[-6, -3], [-6, 3], [6, -3], [6, 3], [0, -3], [0, 3]]) B.add('steel', bolt([ex - po(0.19), yc + po(dy), zc + po(dz)], [-1, 0, 0], po(0.375)));
    // Bagues NPT (4, 5, 6, 7) sur le flanc +Z, bride 17.
    for (const [x, y, r] of [[17.5, 8, 1.1], [24, 8, 1.3], [17.5, 12.5, 0.5], [24, 12.5, 0.5], [13, 26, 0.9]]) {
      B.add('steel', xf(toAxis(revolve([[0, 0], [po(r) * 1.35, 0], [po(r) * 1.35, po(0.6)], [0, po(0.6)]], 20), 'z'), [po(x), po(y), TW]));
      B.add('black', xf(toAxis(cyl(po(r), po(0.62), { seg: 18 }), 'z'), [po(x), po(y), TW + 0.0005]));
    }
    nameplate(B, [po(-0.2), TY1 - po(9), -po(12)], [-1, 0, 0], [0, 1, 0], po(4), po(2.5));
    P('3', B.group(), [0, 0, 0]);
  }
  // 1, 2 — Couvercles avant et arrière (dessus), boulonnés.
  const split = po(11);
  [['2', 0, split, -1], ['1', split, TD, 1]].forEach(([ref, a, b, s]) => {
    const B = bag();
    B.add('red', xf(box(b - a + (s > 0 ? po(0.5) : po(0.5)), po(0.375), 2 * TW + po(1), 0.002), [(a + b) / 2 + (s > 0 ? po(0.25) : -po(0.25)), TY1 + po(0.19), 0]));
    const n = 7;
    for (let i = 0; i < n; i++) {
      const z = -TW + po(1) + (i * (2 * TW - po(2))) / (n - 1);
      for (const x of [a + po(0.9), b - po(0.9)]) B.add('steel', bolt([x, TY1 + po(0.375), z], [0, 1, 0], po(0.375)));
    }
    P(ref, B.group(), [s * 0.25, 0.4, 0]);
  });
  // 6 — Support du dessus (26042150) : chevalet en tôle pliée, 20 1/4 po de large, 11 3/4 po de haut.
  {
    const B = bag(), zc = po(-3.7), x0 = po(0.6), x1 = po(14.4), h = po(11.7), y0 = TY1 + po(0.375);
    for (const s of [-1, 1]) B.add('red', xf(box(po(5.5), h, po(0.375), 0.002), [x0 + po(2.75), y0 + h / 2, zc + s * po(10)]));
    B.add('red', xf(box(x1 - x0, po(0.375), po(20.3), 0.002), [(x0 + x1) / 2, y0 + h, zc]));
    B.add('red', xf(box(po(5.5), po(0.375), po(20.3), 0.002), [x0 + po(2.75), y0 + po(0.19), zc]));
    for (const s of [-1, 1]) for (const dx of [1, 4.5]) B.add('steel', bolt([x0 + po(dx), y0 + po(0.375), zc + s * po(9)], [0, 1, 0], po(0.375)));
    P('6', B.group(), [0, 0.45, 0]);
  }
  // 5 — Plaque 10280401 : console triangulée sur la face avant, en haut.
  {
    const B = bag(), y = TY1 - po(5), x = slopeX(y);
    B.add('red', xf(box(po(9), po(0.375), po(6), 0.002), [x + po(4.5), y, 0]));
    B.add('red', xf(shapeGeo([[0, 0], [po(8), 0], [0, -po(5)]], po(0.375)), [x, y - po(0.19), 0]));
    flat(B, po(6), po(1.2), po(0.375), [x + po(8.6), y + po(0.6), 0], [0, Math.PI / 2, 0], [[0, 0, po(0.3)]]);
    P('5', B.group(), [0.3, 0, 0]);
  }
  // 7 — Réservoir de lubrification (10062320) sur le flanc +Z, 8 — indicateur de niveau.
  const LZ = TW + po(3.4), LX = po(7.9), LY = TY1 - po(2.5) - po(8.85);
  {
    const B = bag();
    B.add('red', xf(box(po(14.6), po(17.7), po(6.8), 0.004), [LX, LY, LZ]));
    for (const dx of [-5, 5]) B.add('red', xf(revolve([[0, 0], [po(0.9), 0], [po(0.9), po(0.8)], [0, po(0.8)]], 16), [LX + po(dx), LY + po(8.85), LZ]));
    for (const dy of [-6, 6]) B.add('steel', bolt([LX, LY + po(dy), TW + po(0.1)], [0, 0, 1], po(0.375)));
    P('7', B.group(), [0, 0, 0.3]);
  }
  {
    const B = bag(), z = LZ + po(3.4);
    B.add('steel', xf(box(po(1.2), po(9), po(0.4), 0.002), [LX + po(3), LY, z + po(0.2)]));
    B.add('glass', xf(box(po(0.6), po(7.6), po(0.25), 0.001), [LX + po(3), LY, z + po(0.45)]));
    P('8', B.group(), [0, 0, 0.45]);
  }
  // 4 — Indicateur de niveau d'huile (2517018) sur le flanc +Z, près de la face avant.
  {
    const B = bag(), x = po(17.5), y = TY1 - po(7.5);
    B.add('steel', xf(box(po(1.4), po(8), po(0.45), 0.002), [x, y, TW + po(0.22)]));
    B.add('glass', xf(box(po(0.7), po(6.4), po(0.25), 0.001), [x, y, TW + po(0.55)]));
    for (const s of [-1, 1]) B.add('steel', bolt([x, y + s * po(3.4), TW + po(0.45)], [0, 0, 1], po(0.375)));
    P('4', B.group(), [0, 0, 0.35]);
  }
  return { view: { dir: [1.0, 0.6, 1.1] } };
}

// Chargement préalable des fichiers STL (navigateur, contrôles Node, export .glb).
export const preload = prechargerStl;

// Les feuilles de la 5200 sont jointes pour les sous-assemblages repris (chenilles, mât, moteur).
export default { ...cubex5200, P01, P02, P03, P04, preload };
