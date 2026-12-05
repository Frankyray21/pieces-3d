// Marquage des foreuses de Machines Roger, d'après la photo d'une DU311 devant l'atelier (François, 2026-12-04) :
// plaque « ROGER » blanche sur les deux flancs du capot arrière (au-dessus du ventilateur du surpresseur) et sur les
// deux flancs du cadre de la glissière (au-dessus de la roue avant), bandes réfléchissantes blanches le long du haut des
// capots et du caisson arrière. Ce marquage est celui du concessionnaire : il n'est pas dans la trousse d'autocollants
// Sandvik (P022, src/models/du311-std/decals.js) et reste propre au simulateur.
//
// Chaque marque est posée sur la tôle trouvée par un rayon tiré de l'extérieur, vers l'axe de la machine, puis
// rattachée au corps de la pièce touchée : elle suit l'avance et la glissière quand elles bougent, comme un vrai
// autocollant. Une marque dont le rayon ne trouve pas sa tôle (pièce déplacée dans le modèle) n'est pas posée.
import * as THREE from 'three';

/** Plaque « MACHINES ROGER INTERNATIONAL » : fond blanc, lettres noires, O en disque rouge à trois points blancs. */
function texturePlaque() {
  const W = 1024, H = 376;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = 34;
  g.fillStyle = '#f6f6f2';
  g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, r); g.fill();
  g.lineWidth = 6; g.strokeStyle = '#2a2a2a'; g.stroke();
  g.fillStyle = '#1b1b1b'; g.textBaseline = 'middle'; g.textAlign = 'center';
  const police = (px) => `900 ${px}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
  g.font = police(52); g.fillText('MACHINES', W / 2, 62);
  g.font = police(64); g.fillText('INTERNATIONAL', W / 2, H - 58);
  // ROGER : R, disque rouge (le O), GER
  g.font = police(200);
  const lR = g.measureText('R').width, lGER = g.measureText('GER').width, dO = 168, ecart = 10;
  const total = lR + ecart + dO + ecart + lGER, x0 = (W - total) / 2, yM = H / 2 + 6;
  g.textAlign = 'left';
  g.fillText('R', x0, yM);
  const cx = x0 + lR + ecart + dO / 2;
  g.fillStyle = '#d3202a'; g.beginPath(); g.arc(cx, yM - 4, dO / 2, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f6f6f2';
  for (const [dx, dy] of [[-34, -6], [0, -38], [34, -6]]) { g.beginPath(); g.arc(cx + dx, yM - 4 + dy, 15, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#1b1b1b'; g.fillText('GER', cx + dO / 2 + ecart, yM);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Emplacements dans le repère de la machine (m) relevés sur le modèle chargé : x vers l'avant, y vers le haut ; z
// attendu de la tôle de chaque côté (|z|), pour écarter un boyau ou une pièce qui passerait devant.
const PLAQUES = [
  { x: -3.2, y: 1.74, w: 0.34, h: 0.125, z: [0.9, 1.0] },   // capot du surpresseur, au-dessus du ventilateur
  // cadre de la glissière (corps tilt), entre ses deux paliers : coordonnées au repos du corps ; angle : sens de la
  // plaque dans ce repère, pour qu'elle soit horizontale avance couchée (pose de la conduite libre, tilt 1,463 rad)
  { x: 3.2, y: 1.7, w: 0.3, h: 0.11, z: [0.75, 0.95], corps: 'tilt', angle: -1.4628 },
];
const BANDES = [
  // haut des capots : sous l'arête du capot du surpresseur, sous le chanfrein du capot moteur
  ...[-3.5, -3.0].map((x) => ({ x, y: 1.89, w: 0.15, h: 0.035, z: [0.88, 1.0] })),
  ...[-2.5, -1.45].map((x) => ({ x, y: 1.84, w: 0.15, h: 0.035, z: [0.88, 1.0] })),
  ...[-4.15, -3.75, -3.35, -2.95].map((x) => ({ x, y: 0.8, w: 0.16, h: 0.045, z: [0.82, 0.95] })), // caisson arrière
];

/**
 * Pose le marquage sur la machine (à appeler une fois la machine fondue et posée, avant figerMatrices).
 * Rend le nombre de marques posées et la liste des emplacements manqués.
 */
export function poserMarquage(root, rig) {
  root.updateMatrixWorld(true);
  const qRoot = root.getWorldQuaternion(new THREE.Quaternion());
  const rc = new THREE.Raycaster();
  const cibles = [];
  root.traverse((o) => { if (o.isMesh && o.visible && !o.isInstancedMesh && !o.material?.transparent) cibles.push(o); });
  const plaque = new THREE.MeshStandardMaterial({ map: texturePlaque(), roughness: 0.45, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // bande rétroréfléchissante : blanc vif, un peu brillant sous les projecteurs
  const bande = new THREE.MeshStandardMaterial({ color: 0xf3f3ee, roughness: 0.28, metalness: 0, emissive: 0x2a2a28, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  plaque.name = 'marquage MRI (plaque ROGER)'; bande.name = 'marquage MRI (bande réfléchissante)';
  const o = new THREE.Vector3(), d = new THREE.Vector3(), nl = new THREE.Vector3(), pl = new THREE.Vector3();
  const geos = new Map();
  const geo = (w, h) => { const k = `${w}x${h}`; if (!geos.has(k)) geos.set(k, new THREE.PlaneGeometry(w, h)); return geos.get(k); };
  let poses = 0; const manques = [];
  const J = new THREE.Matrix4(), MW = new THREE.Matrix4(), qJ = new THREE.Quaternion(), qA = new THREE.Quaternion();
  const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
  const poser = (m, mat, nom) => {
    // repère du corps qui porte la marque, dans sa pose courante (rig) : repos → machine → monde
    if (m.corps && rig) rig.bodyMatrix(m.corps, J); else J.identity();
    MW.multiplyMatrices(root.matrixWorld, J);
    qJ.setFromRotationMatrix(J);
    for (const s of [1, -1]) {
      o.set(m.x, m.y, s * 3).applyMatrix4(MW);
      d.set(0, 0, -s).transformDirection(MW);
      rc.set(o, d); rc.far = 3;
      const h = rc.intersectObjects(cibles, false)[0];
      const ok = h && (() => {
        const invB = MW.clone().invert();
        pl.copy(h.point).applyMatrix4(invB);
        nl.copy(h.face.normal).transformDirection(h.object.matrixWorld).transformDirection(invB);
        return Math.abs(pl.z) >= m.z[0] && Math.abs(pl.z) <= m.z[1] && nl.z * s > 0.9;
      })();
      if (!ok) { manques.push(`${nom} x=${m.x} ${s > 0 ? '+z' : '-z'}${h ? ` (touché ${h.object.name} z=${pl.z.toFixed(3)} nz=${nl.z.toFixed(2)})` : ''}`); continue; }
      const mesh = new THREE.Mesh(geo(m.w, m.h), mat);
      mesh.name = nom; mesh.receiveShadow = true;
      // à plat sur la tôle, 1,5 mm au-dessus ; texte lisible de chaque côté (de l'avant vers l'arrière vu de -z)
      mesh.position.copy(h.point).addScaledVector(d, -0.0015);
      mesh.quaternion.copy(qRoot).multiply(qJ);
      // face au côté (demi-tour autour de y pour -z), puis tournée dans le plan de la tôle (angle, dans le repère du corps)
      if (s < 0) mesh.quaternion.multiply(qA.setFromAxisAngle(Y, Math.PI));
      if (m.angle) mesh.quaternion.multiply(qA.setFromAxisAngle(Z, s * m.angle));
      // la marque suit la pièce touchée (maillage fondu de son corps, que le rig déplace) ; attach() garde sa pose
      h.object.attach(mesh);
      poses++;
    }
  };
  PLAQUES.forEach((m) => poser(m, plaque, 'Marquage_ROGER'));
  BANDES.forEach((m) => poser(m, bande, 'Bande_reflechissante'));
  return { poses, manques };
}
