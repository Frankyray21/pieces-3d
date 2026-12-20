// Coupe du trou (coupe.js) : la cassure de la carotte (core break) au fond du trou et la souche restée dans le roc.
// L'arrache-carotte casse la carotte au fond, en travers, sur une surface rugueuse et un peu penchée (une marche, des
// bosses, le grain du roc). Le bas de la carotte qui monte et le haut du bout resté dans le roc (souche) ont la même
// surface : avant la cassure, ils s'emboîtent sans jour.
//
// creerCassure(ctx) rend { carotte, souche, matsCarotte, dessiner(tex), maj(etat, TI), liberer() } :
//  - carotte : cassure du bas de la carotte, posée par coupe.js sous le groupe du tube plein (TI.g) ; elle monte avec lui ;
//  - souche : groupe des pièces fixes dans le roc (dessus cassé, flanc foré, face coupée), posé par coupe.js dans le
//    groupe de la souche (caché en vue « Pièces ») ;
//  - matsCarotte : matières soulignées d'un trait orange avec la carotte (MATS_MOB.carotte de coupe.js) ;
//  - dessiner(tex) : textures du roc (coupe-roc.js), une seule fois, à la première ouverture ;
//  - maj(etat, TI) : à chaque image, après le relief du creux et avant les pièces qui bougent (accroche A11) : raccourcit
//    le flanc de la carotte de A_CASSURE et pose la cassure à son bout.
import * as THREE from 'three';
import { TUILE } from './coupe-roc.js';

// Cassure de la carotte : place moyenne le long du trou (bas de la carotte pendant le forage, m) et relief de part et
// d'autre (m, grossi à l'œil comme les diamètres ; valeur non validée)
export const XB_CASSURE = -0.02, A_CASSURE = 0.018;

export function creerCassure(ctx) {
  const { R } = ctx;
  const PAS_C = ctx.pasCarotte; // une tuile de granite le long de la carotte (tour de carotte divisé en tuiles entières)
  const matRoc = ctx.roche.matRoc;
  // carotte, cassure et souche : le même granite que le roc (la carotte en sort), surface forée plus claire et plus lisse,
  // cassure fraîche plus rêche ; matières posées par dessiner
  const matCassure = new THREE.MeshStandardMaterial({ color: 0xf2eeea, roughness: 0.92, bumpScale: 2.5, transparent: true });
  const matCassureSouche = matCassure.clone();
  const matSoucheFlanc = ctx.carotteM.matiereFlanc(); // flanc de la souche : surface forée, comme la carotte

  /** Surface de cassure : décalage le long du trou (m, vers la couronne) au point (y, z) de la carotte ; le même pour la
   *  carotte et la souche. Valeurs à l'œil (relief grossi comme les diamètres), non validées. */
  function decalCassure(y, z) {
    const u = y / R.carotte, v = z / R.carotte;
    const grain = Math.sin(u * 91.7 + v * 37.3) * Math.sin(v * 77.1 - u * 23.9) * 0.5 + (Math.sin(u * 211 + v * 173) * 0.5); // aspérités (grains arrachés)
    const marche = 1 / (1 + Math.exp(-(0.8 * u - 0.6 * v - 0.25) * 18)); // marche : la cassure saute d'un plan à l'autre
    const d = 0.38 * (0.55 * u + 0.3 * v) // penchée
      + 0.42 * (marche - 0.5)
      + 0.16 * Math.sin(u * 3.3 + 1.1) * Math.cos(v * 2.7 - 0.4)
      + 0.08 * Math.sin(u * 8.1 - v * 6.3 + 0.7)
      + 0.05 * grain;
    return A_CASSURE * Math.max(-1, Math.min(1, d));
  }
  /** Géométrie de la cassure : disque en rayons et anneaux (mêmes angles que le cylindre de la carotte, 28 côtés × 2),
   *  pour la carotte (entier, face vers la couronne, posé à son bout) et pour la souche (moitié du fond z ≤ 0, face vers
   *  le collet), avec le flanc de la souche jusqu'au fond du trou et sa face coupée (plan z = 0, roc). */
  function construire() {
    const NS = 56, NR = 12, Rc = R.carotte;
    const pt = (i, j) => { const t = (i / NS) * Math.PI * 2, r = (j / NR) * Rc; return [-r * Math.sin(t), r * Math.cos(t)]; };
    // carotte : x local 0 = bout de son flanc (A_CASSURE avant la cassure moyenne) ; jupe de 2 mm cachée dans la carotte
    const pos = [], uv = [], idx = [];
    const som = (x, y, z) => { pos.push(x, y, z); uv.push(y / PAS_C, z / PAS_C); return pos.length / 3 - 1; };
    const centre = som(A_CASSURE + decalCassure(0, 0), 0, 0);
    const grille = [];
    for (let j = 1; j <= NR; j++) { grille[j] = []; for (let i = 0; i < NS; i++) { const [y, z] = pt(i, j); grille[j][i] = som(A_CASSURE + decalCassure(y, z), y, z); } }
    for (let i = 0; i < NS; i++) { const n = (i + 1) % NS; idx.push(centre, grille[1][i], grille[1][n]); }
    for (let j = 1; j < NR; j++) for (let i = 0; i < NS; i++) { const n = (i + 1) % NS; idx.push(grille[j][i], grille[j + 1][i], grille[j + 1][n], grille[j][i], grille[j + 1][n], grille[j][n]); }
    const bas = []; for (let i = 0; i < NS; i++) { const [y, z] = pt(i, NR); bas[i] = som(-0.002, y, z); }
    for (let i = 0; i < NS; i++) { const n = (i + 1) % NS; idx.push(bas[i], grille[NR][i], grille[NR][n], bas[i], grille[NR][n], bas[n]); }
    const gC = new THREE.BufferGeometry();
    gC.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gC.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gC.setIndex(idx);
    // sens des faces : la cassure regarde vers +X (la couronne)
    gC.computeVertexNormals();
    if (gC.attributes.normal.getX(0) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; gC.setIndex(idx); gC.computeVertexNormals(); }
    const carotte = new THREE.Mesh(gC, matCassure);
    carotte.userData.piece = 'carotte';
    // souche : moitié du fond (angles π/2 à 3π/2 : z ≤ 0), cassure à XB + décalage, face vers le collet
    const sP = [], sU = [], sI = [];
    const sSom = (x, y, z) => { sP.push(x, y, z); sU.push(y / PAS_C, z / PAS_C); return sP.length / 3 - 1; };
    const i0 = NS / 4, i1 = (3 * NS) / 4;
    const sC = sSom(XB_CASSURE + decalCassure(0, 0), 0, 0), sG = [];
    for (let j = 1; j <= NR; j++) { sG[j] = []; for (let i = i0; i <= i1; i++) { const [y, z] = pt(i, j); sG[j][i] = sSom(XB_CASSURE + decalCassure(y, z), y, Math.min(0, z)); } }
    for (let i = i0; i < i1; i++) sI.push(sC, sG[1][i + 1], sG[1][i]);
    for (let j = 1; j < NR; j++) for (let i = i0; i < i1; i++) sI.push(sG[j][i], sG[j + 1][i + 1], sG[j + 1][i], sG[j][i], sG[j][i + 1], sG[j + 1][i + 1]);
    const gS = new THREE.BufferGeometry();
    gS.setAttribute('position', new THREE.Float32BufferAttribute(sP, 3));
    gS.setAttribute('uv', new THREE.Float32BufferAttribute(sU, 2));
    gS.setIndex(sI);
    gS.computeVertexNormals();
    if (gS.attributes.normal.getX(0) > 0) { for (let k = 0; k < sI.length; k += 3) [sI[k + 1], sI[k + 2]] = [sI[k + 2], sI[k + 1]]; gS.setIndex(sI); gS.computeVertexNormals(); }
    const souche = new THREE.Mesh(gS, matCassureSouche);
    // flanc de la souche (surface forée, comme la carotte) : du bord de la cassure jusqu'au fond du trou (x = 0)
    const fP = [], fU = [], fI = [];
    for (let i = i0; i <= i1; i++) {
      const [y, z] = pt(i, NR), t = (i / NS) * Math.PI * 2;
      fP.push(XB_CASSURE + decalCassure(y, z), y, Math.min(0, z), 0, y, Math.min(0, z));
      fU.push(t / (Math.PI * 2), (XB_CASSURE + decalCassure(y, z)) / PAS_C, t / (Math.PI * 2), 0);
    }
    for (let k = 0; k < i1 - i0; k++) { const a = 2 * k; fI.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const gF = new THREE.BufferGeometry();
    gF.setAttribute('position', new THREE.Float32BufferAttribute(fP, 3));
    gF.setAttribute('uv', new THREE.Float32BufferAttribute(fU, 2));
    gF.setIndex(fI);
    gF.computeVertexNormals();
    { const n = gF.attributes.normal, p = gF.attributes.position, m = Math.floor(p.count / 2); if (n.getY(m) * p.getY(m) + n.getZ(m) * p.getZ(m) < 0) { for (let k = 0; k < fI.length; k += 3) [fI[k + 1], fI[k + 2]] = [fI[k + 2], fI[k + 1]]; gF.setIndex(fI); gF.computeVertexNormals(); } }
    const flanc = new THREE.Mesh(gF, matSoucheFlanc);
    // face coupée de la souche (plan z = 0) : le roc, comme la coupe du fond du trou à côté (mêmes coordonnées de texture)
    const cP = [], cU = [], cI = [];
    const ligne = []; // de y = −R à y = R le long du plan z = 0 (rayons i1 puis i0)
    for (let j = NR; j >= 1; j--) ligne.push(pt(i0, j)[0]);
    ligne.push(0);
    for (let j = 1; j <= NR; j++) ligne.push(pt(i1, j)[0]);
    ligne.sort((a, b) => a - b);
    for (const y of ligne) { const x = XB_CASSURE + decalCassure(y, 0); cP.push(x, y, 0, 0, y, 0); cU.push(x / TUILE, y / TUILE, 0, y / TUILE); }
    for (let k = 0; k < ligne.length - 1; k++) { const a = 2 * k; cI.push(a, a + 2, a + 3, a, a + 3, a + 1); }
    const gK = new THREE.BufferGeometry();
    gK.setAttribute('position', new THREE.Float32BufferAttribute(cP, 3));
    gK.setAttribute('uv', new THREE.Float32BufferAttribute(cU, 2));
    gK.setIndex(cI);
    gK.computeVertexNormals();
    if (gK.attributes.normal.getZ(0) < 0) { for (let k = 0; k < cI.length; k += 3) [cI[k + 1], cI[k + 2]] = [cI[k + 2], cI[k + 1]]; gK.setIndex(cI); gK.computeVertexNormals(); }
    const coupe = new THREE.Mesh(gK, matRoc);
    return { carotte, souche, flanc, coupe };
  }
  const M = construire();
  const souche = new THREE.Group(); // pièces fixes dans le roc
  souche.add(M.souche, M.coupe, M.flanc);

  function dessiner(tex) {
    for (const m of [matCassure, matCassureSouche]) { m.map = tex.clair; m.bumpMap = tex.relief; m.needsUpdate = true; }
  }
  // cassure au bas de la carotte (le flanc s'arrête A_CASSURE avant : les bosses de la cassure dépassent)
  function maj(etat, TI) {
    const c = TI.carotte, montre = TI.g.visible && c.scale.x > 0.03;
    M.carotte.visible = montre;
    if (montre) { c.scale.x -= A_CASSURE; M.carotte.position.set(c.position.x + c.scale.x, c.position.y, 0); }
    const m = c.material;
    matCassure.opacity = m.opacity; matCassure.transparent = m.transparent;
    matCassure.emissive.copy(m.emissive); matCassure.emissiveIntensity = m.emissiveIntensity;
  }
  function liberer() {
    for (const o of [M.carotte, M.souche, M.flanc, M.coupe]) o.geometry.dispose();
    matCassure.dispose(); matCassureSouche.dispose();
  }
  return { carotte: M.carotte, souche, matsCarotte: [matCassure], dessiner, maj, liberer };
}
