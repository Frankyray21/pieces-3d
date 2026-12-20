// Coupe du trou (coupe.js) : le roc. Granite de la mine dessiné en texture (couleur et relief), sa matière (blocs coupés
// du roc, face coupée de la souche) et le fond de la galerie au-delà du collet ; coordonnées de texture en mètres, pour
// que le grain ait la même taille sur toutes les faces du roc.
//
// creerRoc(ctx) rend { tex: { carte, relief, clair }, matRoc, matGalerie, dessiner(), defiler(prof, decal), liberer() } :
//  - tex.carte et tex.relief : la tuile de granite (TUILE m de côté), qui défile avec l'avance du trou (defiler) ; pour une
//    surface qui ne défile pas, en prendre un .clone() (l'image reste partagée) et régler son propre repeat et offset ;
//  - tex.clair : le même granite, éclairci (carotte, cassure) ;
//  - dessiner() : dessine les textures, une seule fois, à la première ouverture de la coupe (dessinerRoc de coupe.js).
import * as THREE from 'three';

// Roc de la coupe : granite gris-rose de la mine, en cristaux imbriqués (feldspath rose, plagioclase blanc, quartz gris,
// biotite noire), avec du relief : le quartz dur ressort, la biotite tendre se creuse, les joints des grains sont de
// fines rainures. Une tuile de TUILE m (texture sans couture), posée en mètres sur toutes les faces du roc.
export const TUILE = 1.6;

/** Hasard reproductible (mulberry32) : même graine, même suite de nombres de 0 à 1 ; les textures dessinées au hasard
 *  sont ainsi les mêmes d'une ouverture à l'autre (captures comparables). */
export function alea(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MINERAUX = [ // [part, couleur (r, g, b), écart de teinte, relief (0 à 1)] : teintes douces, le roc ne doit pas
  // prendre le pas sur les tubes
  [0.3, [148, 120, 110], 14, 0.62], // feldspath potassique, rose grisé
  [0.29, [158, 153, 146], 12, 0.56], // plagioclase, blanc grisé
  [0.25, [114, 112, 112], 10, 0.82], // quartz, gris un peu vitreux (le plus dur)
  [0.13, [58, 54, 52], 8, 0.22], // biotite, gris très foncé (tendre)
  [0.03, [70, 72, 66], 6, 0.35], // hornblende, gris-vert sombre
];
/** Dessine la tuile de granite : { carte (couleur), relief (bosses) }, n × n px ; grains d'environ 1 cm, de tailles
 *  inégales (germes pondérés : joints courbes, pas une mosaïque de polygones), avec un reflet de facette par cristal. */
function granite(n = 1024, hasard = alea(1)) {
  const c = Math.max(3, Math.round((6 * n) / 1024)); // pas de la grille des germes (px) : la taille des grains
  const G = Math.round(n / c), pas = n / G;
  // germes : un par case, décalé au hasard ; poids (taille du grain), minéral, teinte, relief et pente de la facette
  const NG = G * G;
  const gx = new Float32Array(NG), gy = new Float32Array(NG), pw = new Float32Array(NG), coul = new Uint8Array(NG * 3);
  const haut = new Float32Array(NG), fx = new Float32Array(NG), fy = new Float32Array(NG);
  for (let i = 0; i < NG; i++) {
    gx[i] = ((i % G) + 0.1 + hasard() * 0.8) * pas;
    gy[i] = (Math.floor(i / G) + 0.1 + hasard() * 0.8) * pas;
    const w = 0.72 + hasard() * 0.56;
    pw[i] = 1 / (w * w);
    let u = hasard(), m = MINERAUX[0];
    for (const mm of MINERAUX) { m = mm; if ((u -= mm[0]) < 0) break; }
    const v = (hasard() - 0.5) * m[2], cl = 0.92 + hasard() * 0.16;
    for (let k = 0; k < 3; k++) coul[i * 3 + k] = Math.max(0, Math.min(255, m[1][k] * cl + v));
    haut[i] = m[3] + (hasard() - 0.5) * 0.12;
    const a = hasard() * Math.PI * 2;
    fx[i] = Math.cos(a) * 0.09 / pas; fy[i] = Math.sin(a) * 0.09 / pas;
  }
  // taches à grande échelle (le roc n'est pas uniforme), sans couture
  const N = 24, tache = new Float32Array(N * N);
  for (let i = 0; i < tache.length; i++) tache[i] = hasard();
  const lisseT = (ux, uy) => { // bruit lissé périodique (N × N), ux et uy en cases
    const ix = Math.floor(ux), iy = Math.floor(uy), tx = ux - ix, ty = uy - iy;
    const a = (x, y) => tache[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (a(ix, iy) * (1 - sx) + a(ix + 1, iy) * sx) * (1 - sy) + (a(ix, iy + 1) * (1 - sx) + a(ix + 1, iy + 1) * sx) * sy;
  };
  const toileC = document.createElement('canvas'), toileR = document.createElement('canvas');
  toileC.width = toileC.height = toileR.width = toileR.height = n;
  const xC = toileC.getContext('2d'), xR = toileR.getContext('2d');
  const imC = xC.createImageData(n, n), imR = xR.createImageData(n, n), dC = imC.data, dR = imR.data;
  for (let py = 0; py < n; py++) {
    const cy = Math.floor(py / pas);
    for (let px = 0; px < n; px++) {
      const cx = Math.floor(px / pas);
      // les deux germes les plus proches, distance pondérée (cases voisines, avec retour de l'autre côté : motif sans
      // couture)
      let d1 = 1e9, d2 = 1e9, i1 = 0, ex = 0, ey = 0;
      for (let oy = -1; oy <= 1; oy++) {
        let yy = cy + oy, dy0 = 0;
        if (yy < 0) { yy += G; dy0 = -n; } else if (yy >= G) { yy -= G; dy0 = n; }
        for (let ox = -1; ox <= 1; ox++) {
          let xx = cx + ox, dx0 = 0;
          if (xx < 0) { xx += G; dx0 = -n; } else if (xx >= G) { xx -= G; dx0 = n; }
          const i = yy * G + xx, dx = px - gx[i] - dx0, dy = py - gy[i] - dy0, d = (dx * dx + dy * dy) * pw[i];
          if (d < d1) { d2 = d1; d1 = d; i1 = i; ex = dx; ey = dy; } else if (d < d2) d2 = d;
        }
      }
      // joint des grains : là où les deux germes sont presque à égale distance (fine ligne sombre et creuse)
      const joint = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / 1.2);
      const t = 0.9 + 0.2 * lisseT((px / n) * 6, (py / n) * 6), bruit = (hasard() - 0.5) * 16;
      const facette = 1 + ex * fx[i1] + ey * fy[i1]; // cristal un peu plus clair d'un côté (reflet de sa face)
      const o = (py * n + px) * 4, f = (0.8 + 0.2 * joint) * t * facette;
      dC[o] = coul[i1 * 3] * f + bruit; dC[o + 1] = coul[i1 * 3 + 1] * f + bruit; dC[o + 2] = coul[i1 * 3 + 2] * f + bruit; dC[o + 3] = 255;
      const h = 255 * (haut[i1] * (0.45 + 0.55 * joint)) + bruit;
      dR[o] = dR[o + 1] = dR[o + 2] = h; dR[o + 3] = 255;
    }
  }
  xC.putImageData(imC, 0, 0); xR.putImageData(imR, 0, 0);
  const carte = new THREE.CanvasTexture(toileC), relief = new THREE.CanvasTexture(toileR);
  carte.colorSpace = THREE.SRGBColorSpace;
  for (const tx of [carte, relief]) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; }
  return { carte, relief };
}
/** Coordonnées de texture en mètres (une tuile = TUILE m), projetées selon l'axe principal de chaque face ; (ox, oy) :
 *  position de la pièce dans le roc (le motif continue d'une pièce à l'autre). */
export function uvMetres(g, ox = 0, oy = 0) {
  const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i);
    if (az >= ax && az >= ay) uv.setXY(i, x / TUILE, y / TUILE);
    else if (ay >= ax) uv.setXY(i, x / TUILE, z / TUILE);
    else uv.setXY(i, z / TUILE, y / TUILE);
  }
  uv.needsUpdate = true;
  return g;
}
/** Paroi du trou (demi-cylindre le long de X) : texture en mètres, le long du trou et autour. */
export function uvParoi(g, r, ox = 0) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + ox) / TUILE, (Math.atan2(-p.getZ(i), p.getY(i)) * r) / TUILE);
  uv.needsUpdate = true;
  return g;
}

/** Le roc de la coupe : textures du granite (dessinées à la première ouverture), matière du roc coupé et du fond de la
 *  galerie. ctx : contexte de la coupe (coupe.js, accroche A1) ; seuls ctx.qualite (finesse du granite) sert ici. */
export function creerRoc(ctx) {
  // granite (couleur et relief) : dessiné à la première ouverture (dessiner), pas au chargement de la simulation
  const tex = { carte: null, relief: null, clair: null };
  const matRoc = new THREE.MeshStandardMaterial({ roughness: 0.9, color: 0xaca6a2, bumpScale: 2, transparent: true });
  const matGalerie = new THREE.MeshStandardMaterial({ color: 0x625f5e, roughness: 0.95, vertexColors: true, bumpScale: 1.5 });
  function dessiner() {
    if (tex.carte) return;
    Object.assign(tex, granite(ctx.qualite?.niveau === 'basse' ? 512 : 1024));
    matRoc.map = tex.carte; matRoc.bumpMap = tex.relief; matRoc.needsUpdate = true;
    // la carotte se lit sur le roc : même granite, éclairci (poudre de roc et eau sur la surface forée)
    const clair = document.createElement('canvas'), src = tex.carte.image;
    clair.width = src.width; clair.height = src.height;
    const xc = clair.getContext('2d');
    xc.drawImage(src, 0, 0);
    xc.fillStyle = 'rgba(226,220,212,0.42)'; xc.fillRect(0, 0, clair.width, clair.height);
    const texClair = new THREE.CanvasTexture(clair);
    texClair.colorSpace = THREE.SRGBColorSpace; texClair.wrapS = texClair.wrapT = THREE.RepeatWrapping; texClair.anisotropy = 4;
    tex.clair = texClair;
    // fond de la galerie : même roc, motif fixe (pas de défilement avec l'avance)
    matGalerie.map = tex.carte.clone(); matGalerie.bumpMap = tex.relief.clone(); matGalerie.needsUpdate = true;
  }
  /** Le roc défile avec l'avance (prof : profondeur du trou, m ; decal : recul des blocs qui suivent la caméra). */
  function defiler(prof, decal) {
    if (tex.carte) tex.carte.offset.x = tex.relief.offset.x = ((prof - decal) / TUILE) % 1;
  }
  function liberer() {
    for (const t of [tex.carte, tex.relief, tex.clair, matGalerie.map, matGalerie.bumpMap]) t?.dispose();
    matRoc.dispose(); matGalerie.dispose();
  }
  return { tex, matRoc, matGalerie, dessiner, defiler, liberer };
}
