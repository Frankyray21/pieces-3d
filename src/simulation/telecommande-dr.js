// Télécommande à leviers de la DR1500-U rendue vivante (console P026 du décor de la visite, equipement-dr.glb ;
// modèle du catalogue : src/models/dr1500-u/parts/P026.js, pièces 18, 19 et 5). Rien n'est ajouté qui ne soit pas sur
// le modèle :
//   - leviers à palette (pièce 18, ×8, au pas de 39 mm) : les palettes des leviers dont la simulation se sert sont
//     sorties du maillage de la coque et basculent vers l'avant ou l'arrière selon la fonction en marche ;
//   - voyants ambre des modules de leviers (deux par levier, pièce 18) : celui du côté où le levier est poussé
//     s'allume ;
//   - barres de voyants de la fenêtre du bandeau (pièce 19, cinq barres claires) : la 1re allumée (sous tension), la 2e
//     allumée quand la porte de l'enceinte est fermée et verrouillée (permission, comme PERMISSIVE TO OPERATE sur la
//     console de la STM-1500) ;
//   - écran de la fenêtre du boîtier (pièce 5, fond « écran » de 355 × 235 mm) : seulement des informations que la
//     simulation connaît déjà (étape, profondeur, rotation, course, porte, hydraulique), sans aucune pression.
// AFFECTATION NON VALIDÉE : la photo du client ne permet de lire ni les fonctions des leviers, ni le sens des voyants
// ambre, ni le sens des barres du bandeau, ni ce qu'affiche l'écran (question E à François). Choix d'illustration :
// levier 1 (à gauche) rotation, 2 serre-tiges, 3 mandrin, 8 (à droite) avance et recul de la table ; levier poussé
// (vers l'avant, loin du foreur) = rotation en marche, avance, fermeture ; tiré = recul, ouverture.
// Lueurs : matières sans éclairage, couleur vive au-dessus de 1 pour le halo du post-traitement (aucune lumière ajoutée).
import * as THREE from 'three';

// leviers dont la simulation se sert (indices 0 à 7, de gauche à droite pour le foreur) : affectation non validée
export const LEVIERS_DR = { rotation: 0, serre: 1, mandrin: 2, avance: 7 };
const BASCULE = (18 * Math.PI) / 180; // débattement d'un levier à fond (valeur non validée)
const ECLAT = 2.4; // éclat des voyants allumés (au-dessus de 1, le halo du post-traitement les fait rayonner)
const AMBRE = new THREE.Color('#ffb02e').multiplyScalar(ECLAT);
const BLANC = new THREE.Color('#ffe9b8').multiplyScalar(ECLAT * 0.8); // sous tension (couleur non validée)
const VERT = new THREE.Color('#7dff6a').multiplyScalar(ECLAT); // permission (vert de la STM-1500 ; non validé)
// lentilles éteintes : ternes (sinon on ne distingue pas un voyant allumé d'un éteint)
const AMBRE_ETEINT = new THREE.Color('#5a4214');
const BARRE_ETEINTE = new THREE.Color('#6e716f');

function trianglesMonde(mesh) {
  const P = mesh.geometry.attributes.position, I = mesh.geometry.index;
  const n = I ? I.count : P.count, id = (k) => (I ? I.getX(k) : k), out = [];
  for (let k = 0; k < n; k += 3) {
    const ix = [id(k), id(k + 1), id(k + 2)];
    out.push({ ix, v: ix.map((i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld)) });
  }
  return out;
}

/** Calque d'un maillage du décor (mêmes sommets, un peu gonflés autour de centres) : couleur par sommet (lentille
 *  éteinte : eteint, terne ; allumée : couleur vive) ; hors des voyants, transparent. groupeDe(p) : indice du voyant d'un
 *  sommet (monde) ou −1 ; centres : centre de chaque voyant. */
function calque(mesh, groupeDe, centres, eteint, gonfle = 1.18) {
  // sommets recopiés dans le monde en flottants (les positions du décor exporté sont quantifiées : entiers normalisés)
  const S = mesh.geometry.attributes.position, g = new THREE.BufferGeometry();
  const P = new THREE.BufferAttribute(new Float32Array(S.count * 3), 3), v = new THREE.Vector3(), qui = new Int16Array(S.count);
  for (let i = 0; i < S.count; i++) {
    v.fromBufferAttribute(S, i).applyMatrix4(mesh.matrixWorld);
    const k = groupeDe(v);
    qui[i] = k;
    if (k >= 0) v.sub(centres[k]).multiplyScalar(gonfle).add(centres[k]);
    P.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('position', P);
  if (mesh.geometry.index) g.setIndex(Array.from(mesh.geometry.index.array));
  const col = new THREE.BufferAttribute(new Float32Array(P.count * 4), 4);
  col.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < P.count; i++) if (qui[i] >= 0) col.setXYZW(i, eteint.r, eteint.g, eteint.b, 1);
  g.setAttribute('color', col);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.name = `telecommande-voyants-${mesh.material.name}`;
  const m = new THREE.Mesh(g, mat);
  m.name = mat.name; m.renderOrder = 2; m.frustumCulled = false;
  const etat = new Array(centres.length).fill(null);
  return {
    m,
    /** Couleur du voyant k (THREE.Color, null = éteint). */
    poser(k, c) {
      if (etat[k] === c) return;
      etat[k] = c;
      const q = c || eteint;
      for (let i = 0; i < qui.length; i++) if (qui[i] === k) col.setXYZW(i, q.r, q.g, q.b, 1);
      col.needsUpdate = true;
    },
  };
}

/** Écran de la fenêtre du boîtier : texte dessiné sur un canevas, redessiné seulement quand il change. */
function ecran(coins) {
  const [hg, hd, bg, bd] = coins; // haut gauche, haut droite, bas gauche, bas droite (monde, déjà avancés devant le fond)
  const W = 512, H = Math.round((W * bg.distanceTo(hg)) / hg.distanceTo(hd)) || 340;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([hg, hd, bg, bd].flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  // écran sans éclairage (il fait sa lumière), assez sombre pour ne pas éblouir sous le halo du post-traitement
  const mat = new THREE.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  mat.name = 'telecommande-ecran';
  const m = new THREE.Mesh(g, mat);
  m.name = 'telecommande-ecran';
  let avant = '';
  const ligne = (y, nom, val, couleur = '#d9e6de') => {
    ctx.font = '600 27px Arial, Helvetica, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#8fa39a'; ctx.fillText(nom, 26, y);
    ctx.font = 'bold 30px Arial, Helvetica, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = couleur; ctx.fillText(val, W - 26, y);
  };
  return {
    m,
    /** i : { etape, profondeur, rpm, course, porte (bool), permise (bool) } */
    maj(i) {
      const cle = JSON.stringify(i);
      if (cle === avant) return;
      avant = cle;
      ctx.fillStyle = '#0b1215'; ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 26px Arial, Helvetica, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#e8eee9';
      ctx.fillText(i.etape, 26, 30);
      ctx.fillStyle = '#33423f'; ctx.fillRect(20, 52, W - 40, 2);
      ligne(88, 'Profondeur', i.profondeur);
      ligne(130, 'Rotation', i.rpm);
      ligne(172, 'Course', i.course);
      ligne(220, 'Porte', i.porte ? 'verrouillée' : 'non verrouillée', i.porte ? '#86e08a' : '#ff7a6e');
      ligne(262, 'Hydraulique', i.permise ? 'permise' : 'bloquée', i.permise ? '#86e08a' : '#ff7a6e');
      ctx.font = '17px Arial, Helvetica, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#6f817a';
      ctx.fillText('Affichage d\u2019illustration : contenu réel de l\u2019écran non validé', W / 2, H - 20);
      tex.needsUpdate = true;
    },
  };
}

/**
 * Télécommande vivante. groupe : décor placé (repère du monde), déjà passé par telecommandeDR (console-commandes.js).
 * Rend { objet (repère du monde), maj(dt, etat), prise(i, out) } ou null.
 * etat : { leviers: { rotation, serre, mandrin, avance } (−1 tiré … +1 poussé), permise, ecran: {…} } ;
 * prise(i, out) : point tenu de la palette du levier i (monde), levier basculé.
 */
export function telecommandeVivante(groupe) {
  groupe.updateMatrixWorld(true);
  const zone = new THREE.Box3(new THREE.Vector3(-4.4, 0.8, 1.3), new THREE.Vector3(-3.5, 1.3, 2.1));
  const par = {};
  groupe.traverse((o) => {
    if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;
    const nom = o.material?.name || '';
    if (!/^(plastic|lampAmber|white|console-ecran)$/.test(nom)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!zone.intersectsBox(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))) return;
    (par[nom] ||= []).push(o);
  });
  const lampes = par.lampAmber?.[0];
  if (!lampes) return null;
  const objet = new THREE.Group();
  objet.name = 'telecommande-vivante';

  // ---- voyants ambre : 16 petites boîtes (2 par levier) ; leviers repérés par elles (z de chaque paire)
  const tl = trianglesMonde(lampes), boites = [];
  for (let k = 0; k + 12 <= tl.length; k += 12) {
    const c = new THREE.Vector3();
    for (let j = k; j < k + 12; j++) for (const p of tl[j].v) c.add(p);
    boites.push(c.divideScalar(36));
  }
  if (boites.length !== 16) return null;
  const zs = [...new Set(boites.map((c) => Math.round(c.z * 1000)))].sort((a, b) => a - b).map((z) => z / 1000);
  if (zs.length !== 8) return null;
  const xs = boites.map((c) => c.x), xMil = (Math.min(...xs) + Math.max(...xs)) / 2, yA = boites[0].y;
  const levierDe = (z) => zs.reduce((b, zz, i) => (Math.abs(zz - z) < Math.abs(zs[b] - z) ? i : b), 0);
  // voyant 2i : côté avant (loin du foreur, x plus grand) ; 2i + 1 : côté foreur
  const centresA = [];
  zs.forEach((z) => {
    const paire = boites.filter((c) => Math.abs(c.z - z) < 0.005).sort((a, b) => b.x - a.x);
    centresA.push(paire[0], paire[1]);
  });
  const ambre = calque(lampes, (p) => 2 * levierDe(p.z) + (p.x > xMil ? 0 : 1), centresA, AMBRE_ETEINT);
  objet.add(ambre.m);
  const axe = new THREE.Vector3().subVectors(centresA[14], centresA[0]).normalize(); // le long de la rangée de leviers

  // ---- palettes des leviers servis : triangles du plastique de la coque tout entiers dans la boîte de la palette
  const plast = par.plastic || [];
  const leviers = {};
  for (const i of Object.values(LEVIERS_DR)) {
    const z = zs[i], dans = (p) => Math.abs(p.z - z) < 0.013 && p.y > yA + 0.008 && p.y < yA + 0.09 && p.x > xMil + 0.015 && p.x < xMil + 0.07;
    const pos = [], nor = [];
    let ref = null;
    for (const o of plast) {
      const ts = trianglesMonde(o).filter((t) => t.v.every(dans));
      if (!ts.length) continue;
      const pris = new Set(ts.map((t) => t.ix.join(',')));
      const I = o.geometry.index, garde = [];
      for (let k = 0; k < I.count; k += 3) { const tri = [I.getX(k), I.getX(k + 1), I.getX(k + 2)]; if (!pris.has(tri.join(','))) garde.push(...tri); }
      o.geometry.setIndex(garde);
      const N = o.geometry.attributes.normal, N3 = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), n = new THREE.Vector3();
      for (const t of ts) for (let j = 0; j < 3; j++) {
        pos.push(t.v[j].x, t.v[j].y, t.v[j].z);
        if (N) { n.fromBufferAttribute(N, t.ix[j]).applyMatrix3(N3).normalize(); nor.push(n.x, n.y, n.z); }
      }
      ref = o;
    }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (nor.length === pos.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
    g.computeBoundingBox();
    const b = g.boundingBox, pivot = new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y, z);
    g.translate(-pivot.x, -pivot.y, -pivot.z);
    const m = new THREE.Mesh(g, ref.material);
    m.name = `telecommande-levier-${i + 1}`;
    m.castShadow = ref.castShadow; m.receiveShadow = true;
    m.position.copy(pivot);
    objet.add(m);
    // point tenu : à 41 mm au-dessus du pied de la palette (relevé sur le décor : dessus à 58 mm)
    leviers[i] = { m, angle: 0, prise: new THREE.Vector3(0, Math.min(0.041, (b.max.y - b.min.y) * 0.7), 0) };
  }

  // ---- barres de voyants du bandeau : sommets du haut du maillage blanc, rangés en cinq colonnes
  let bandeau = null;
  const blanc = par.white?.find((o) => { const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); return bb.max.x - bb.min.x < 0.05; });
  if (blanc) {
    const bb = blanc.geometry.boundingBox.clone().applyMatrix4(blanc.matrixWorld), ySeuil = bb.min.y + (bb.max.y - bb.min.y) * 0.55;
    const P = blanc.geometry.attributes.position, v = new THREE.Vector3(), hauts = [];
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(blanc.matrixWorld); if (v.y > ySeuil) hauts.push(v.clone()); }
    if (hauts.length) {
      const z0 = Math.min(...hauts.map((p) => p.z)), z1 = Math.max(...hauts.map((p) => p.z)), pas = (z1 - z0) / 5;
      const col = (p) => (p.y > ySeuil ? Math.max(0, Math.min(4, Math.floor((p.z - z0) / pas))) : -1);
      const centres = [0, 1, 2, 3, 4].map((k) => {
        const c = new THREE.Vector3(); let n = 0;
        for (const p of hauts) if (col(p) === k) { c.add(p); n++; }
        return n ? c.divideScalar(n) : c;
      });
      // de gauche à droite pour le foreur (z croissant)
      bandeau = calque(blanc, col, centres, BARRE_ETEINTE, 1.12);
      objet.add(bandeau.m);
    }
  }

  // ---- écran : face avant du fond « écran » de la fenêtre (tournée vers le foreur, −x)
  let ec = null;
  for (const o of par['console-ecran'] || []) {
    const ts = trianglesMonde(o).filter((t) => {
      const n = new THREE.Vector3().subVectors(t.v[1], t.v[0]).cross(new THREE.Vector3().subVectors(t.v[2], t.v[0]));
      return n.length() > 2 * 0.03 && n.x < -0.6 * n.length(); // grande face (plus de 300 cm² par triangle), vers −x
    });
    if (ts.length !== 2) continue;
    const pts = [];
    for (const t of ts) for (const p of t.v) if (!pts.some((q) => q.distanceTo(p) < 1e-4)) pts.push(p);
    if (pts.length !== 4) continue;
    const n = new THREE.Vector3().subVectors(ts[0].v[1], ts[0].v[0]).cross(new THREE.Vector3().subVectors(ts[0].v[2], ts[0].v[0])).normalize();
    if (n.x > 0) n.negate();
    // Dans le décor exporté, la face grise de la tête passe devant le fond de l'écran (de 3,5 mm en haut à 13 mm en
    // bas) et la vitre à 3 mm : c'est elle qu'on voyait (« écran vide »). L'affichage est posé à 14,5 mm devant le fond,
    // dans l'ouverture du cadre (16 mm de profondeur, pièce 6).
    pts.forEach((p) => p.addScaledVector(n, 0.0145));
    const yMil = pts.reduce((s, p) => s + p.y, 0) / 4, zMil = pts.reduce((s, p) => s + p.z, 0) / 4;
    const coin = (haut, droite) => pts.find((p) => (p.y > yMil) === haut && (p.z > zMil) === droite);
    ec = ecran([coin(true, false), coin(true, true), coin(false, false), coin(false, true)]);
    objet.add(ec.m);
    break;
  }

  const _q = new THREE.Quaternion();
  let horloge = 1;
  return {
    objet,
    /** Point tenu de la palette du levier i (monde), levier basculé ; out inchangé si le levier n'est pas servi. */
    prise(i, out) {
      const L = leviers[i];
      if (!L) return out;
      return out.copy(L.prise).applyQuaternion(L.m.quaternion).add(L.m.position);
    },
    maj(dt, etat) {
      const saut = dt >= 0.1; // saut d'étape ou première image : leviers posés tout de suite
      for (const [f, i] of Object.entries(LEVIERS_DR)) {
        const L = leviers[i];
        const c = Math.max(-1, Math.min(1, etat.leviers?.[f] || 0));
        if (L) {
          const cible = -c * BASCULE; // poussé = haut de la palette vers l'avant (+x), rotation autour de la rangée
          L.angle = saut ? cible : L.angle + (cible - L.angle) * (1 - Math.exp(-dt * 12));
          L.m.quaternion.copy(_q.setFromAxisAngle(axe, L.angle));
        }
        ambre.poser(2 * i, c > 0.5 ? AMBRE : null);
        ambre.poser(2 * i + 1, c < -0.5 ? AMBRE : null);
      }
      if (bandeau) { bandeau.poser(0, BLANC); bandeau.poser(1, etat.permise ? VERT : null); }
      // écran redessiné au plus quatre fois par seconde (envoi de la texture : léger sur téléphone)
      horloge += dt;
      if (ec && etat.ecran && (saut || horloge >= 0.25)) { ec.maj(etat.ecran); horloge = 0; }
    },
  };
}
