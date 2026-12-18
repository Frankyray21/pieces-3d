// Porte de la clôture de la foreuse (porte 1801020 du catalogue, Machines Roger International : src/models/porte-1801020),
// telle que la visite du plancher l'a placée dans le décor (place-travail.glb), dessinée ouverte à 90°. Ici elle bouge :
// le battant tourne sur ses pentures et le verrou à coulisse de la barrure 2210300 (Fortress Interlocks) se tire avant
// d'ouvrir et se pousse après avoir fermé (course de 1 po, estimée sur le plan : plan.js, BARRURE.course).
// Verrou engagé dans la tête d'interverrouillage du cadre : la porte est fermée et les fonctions hydrauliques de la
// foreuse sont permises. Sinon, aucune ne marche (consigne de la place de forage : « aucune fonction hydraulique n'est
// fonctionnelle lorsque la porte est ouverte »). Le voyant du boîtier d'interverrouillage est vert quand le verrou est
// engagé, rouge sinon.
//
// Repère : celui du décor (= monde de la simulation). Dans le décor, le battant ouvert est le long de x (pentures vers
// −3,02 ; côté loquet vers −4,0), la face avant (poignée, bouton du verrou) tournée vers +z ; fermé, il est dans le plan
// de la clôture (x ≈ −3,0), côté loquet vers z −0,8. Les pièces sont trouvées par leurs matières (M_Porte_…).
import * as THREE from 'three';

const IN = 0.0254;
const COURSE = 1 * IN; // course du verrou (plan.js : BARRURE.course = 1 po)
const R_PENTURE = 0.4 * IN; // rayon du fût des pentures (plan.js : PENTURE.r)
// Repères du plan (pouces, x de 0 côté loquet à 42 côté pentures) : axe des pentures, poignée du battant, limite
// entre le bloc de la languette (qui coulisse) et le socle du verrou (fixé au battant).
const X_PENTURE = 40.25, X_POIGNEE = 2.5, X_BLOC = 5.3;
const Y_POIGNEE = (50 + 1 / 8 + 56 + 1 / 8) / 2; // milieu de la poignée, depuis le plancher
const SAILLIE_POIGNEE = 4 - 0.25; // axe du rond de la poignée devant la face du battant

/** Met à part, dans un nouveau maillage (même parent, même matière), les triangles dont le centre (repère du monde)
 *  passe le test ; ils sont retirés du maillage d'origine. */
function separer(o, test) {
  o.updateWorldMatrix(true, false);
  const g = o.geometry.clone();
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  const I = g.index, P = g.attributes.position, W = o.matrixWorld;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const oui = [], non = [];
  for (let k = 0; k < I.count; k += 3) {
    const i0 = I.getX(k), i1 = I.getX(k + 1), i2 = I.getX(k + 2);
    a.fromBufferAttribute(P, i0).applyMatrix4(W); b.fromBufferAttribute(P, i1).applyMatrix4(W); c.fromBufferAttribute(P, i2).applyMatrix4(W);
    (test(a.add(b).add(c).divideScalar(3)) ? oui : non).push(i0, i1, i2);
  }
  if (!oui.length) return null;
  const m = new THREE.Mesh(g.clone(), o.material);
  m.geometry.setIndex(oui);
  m.geometry.computeBoundingSphere();
  g.setIndex(non);
  g.computeBoundingSphere();
  o.geometry = g;
  o.visible = non.length > 0;
  m.name = `${o.name}_mobile`;
  m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow;
  m.matrixAutoUpdate = false;
  m.matrix.copy(o.matrix);
  o.parent.add(m);
  m.updateMatrixWorld(true);
  return m;
}

/**
 * Prépare la porte dans le groupe du décor. Renvoie null si elle n'y est pas, sinon
 * { axe, voyant, poser(ouvre, verrou), poignee(ouvre, verrou, out), bouton(ouvre, verrou, out), verrouillee(ouvre, verrou),
 * direction(ouvre, out) } :
 * ouvre 0 (fermée) → 1 (ouverte à 90°, comme dans le décor) ; verrou 0 (engagé) → 1 (tiré).
 */
export function porteCloture(groupe) {
  groupe.updateMatrixWorld(true);
  const parMat = new Map();
  groupe.traverse((o) => {
    const n = o.isMesh && o.material?.name;
    if (n && n.startsWith('M_Porte_')) { if (!parMat.has(n)) parMat.set(n, []); parMat.get(n).push(o); }
  });
  const battant = parMat.get('M_Porte_Battant')?.[0];
  if (!battant) return null;
  const bb = new THREE.Box3().setFromObject(battant);
  // Axe des pentures : les fûts des pentures du battant dépassent de son montant ; l'axe est au milieu des fûts.
  const P = battant.geometry.attributes.position, v = new THREE.Vector3();
  let zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(battant.matrixWorld);
    if (v.x > bb.max.x - 0.006) { zmin = Math.min(zmin, v.z); zmax = Math.max(zmax, v.z); }
  }
  const axe = new THREE.Vector3(bb.max.x - R_PENTURE, 0, Number.isFinite(zmin) ? (zmin + zmax) / 2 : (bb.min.z + bb.max.z) / 2);
  const xPlan = (x) => axe.x - (X_PENTURE - x) * IN; // x du plan → x du décor (battant ouvert)
  const surBattant = (c) => c.z > bb.min.z - 0.03 && c.z < bb.max.z + 0.03 && c.x < axe.x - 0.03 && c.x > bb.min.x - 0.06;

  // Pièces qui bougent : { o, w0 (repère du monde, porte ouverte), pi (inverse du repère du parent), verrou (coulisse) }
  const pieces = [];
  const ajouter = (o, verrou) => {
    if (!o) return;
    o.updateWorldMatrix(true, false);
    o.matrixAutoUpdate = false;
    pieces.push({ o, w0: o.matrixWorld.clone(), pi: o.parent.matrixWorld.clone().invert(), verrou });
  };
  ajouter(battant, false);
  for (const o of parMat.get('M_Porte_Barrure_Barre') || []) ajouter(o, true); // barre et languette
  for (const o of parMat.get('M_Porte_Barrure_Bouton') || []) ajouter(o, true); // bouton champignon
  // Corps de la barrure (fonte d'alu) : tête et boîtier sur le cadre ; socle sur le battant ; bloc de la languette
  // (avec la barre)
  for (const o of parMat.get('M_Porte_Barrure_Corps') || []) {
    const m = separer(o, surBattant);
    if (!m) continue;
    const bloc = separer(m, (c) => c.x < xPlan(X_BLOC));
    ajouter(m, false);
    ajouter(bloc, true);
  }
  for (const o of parMat.get('M_Porte_Visserie') || []) ajouter(separer(o, surBattant), false); // vis du socle
  // Affiches du battant (« Production sécuritaire », « IMPORTANT ») : plans de quelques sommets contre le battant
  const affiches = [];
  groupe.traverse((o) => {
    if (!o.isMesh || o.material?.name?.startsWith('M_Porte_') || o.geometry.attributes.position.count > 64) return;
    const b = new THREE.Box3().setFromObject(o);
    if (b.min.x > bb.min.x - 0.01 && b.max.x < bb.max.x + 0.01 && b.min.z > bb.min.z - 0.01 && b.max.z < bb.max.z + 0.01 && b.min.y > bb.min.y - 0.01 && b.max.y < bb.max.y + 0.01) affiches.push(o);
  });
  for (const o of affiches) ajouter(o, false);

  // Voyant du boîtier d'interverrouillage (sur le cadre) : sa propre matière, lumineuse
  const voyant = new THREE.Vector3(); // centre du voyant (monde) : le foreur et l'aide-foreur le regardent
  const voyants = (parMat.get('M_Porte_Barrure_Voyant') || []).map((o, i) => {
    if (!i) new THREE.Box3().setFromObject(o).getCenter(voyant);
    o.material = o.material.clone();
    return o.material;
  });
  if (!voyants.length) voyant.set(axe.x - 0.05, 1.46, axe.z - 1.05);
  const VERT = new THREE.Color(0x22e05a), ROUGE = new THREE.Color(0xff2a1a);

  // Poignée (rond de 1/2 po sur le montant du côté loquet) et bouton du verrou, porte ouverte (repère du décor)
  const poigneeOuverte = new THREE.Vector3(xPlan(X_POIGNEE), bb.min.y - 7 / 8 * IN + Y_POIGNEE * IN, axe.z - R_PENTURE + SAILLIE_POIGNEE * IN);
  const boutonOuvert = new THREE.Vector3();
  const bBouton = parMat.get('M_Porte_Barrure_Bouton')?.[0];
  if (bBouton) new THREE.Box3().setFromObject(bBouton).getCenter(boutonOuvert);
  else boutonOuvert.set(xPlan(7.52), poigneeOuverte.y - 0.18, axe.z + 0.03);

  const _h = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4(), _m = new THREE.Matrix4();
  /** Matrice du battant (repère du monde) : rotation autour de l'axe des pentures depuis la pose du décor. */
  function charniere(ouvre, out) {
    const a = (-Math.PI / 2) * (1 - ouvre);
    return out.makeTranslation(axe.x, 0, axe.z).multiply(_r.makeRotationY(a)).multiply(_t.makeTranslation(-axe.x, 0, -axe.z));
  }
  let etat = { ouvre: -1, verrou: -1 };
  function poser(ouvre, verrou) {
    if (etat.ouvre === ouvre && etat.verrou === verrou) return;
    etat = { ouvre, verrou };
    charniere(ouvre, _h);
    for (const p of pieces) {
      _m.copy(_h);
      if (p.verrou) _m.multiply(_t.makeTranslation(verrou * COURSE, 0, 0)); // vers les pentures (+x, porte ouverte)
      p.o.matrix.copy(p.pi).multiply(_m).multiply(p.w0);
      p.o.matrixWorldNeedsUpdate = true;
    }
    const ok = verrouillee(ouvre, verrou);
    for (const m of voyants) { m.emissive.copy(ok ? VERT : ROUGE); m.emissiveIntensity = 2.2; m.color.copy(ok ? VERT : ROUGE); }
  }
  /** Verrou engagé dans la tête d'interverrouillage : porte fermée (la languette entre dans la tête aux 2/3 de la course). */
  const verrouillee = (ouvre, verrou) => ouvre < 0.005 && verrou < 0.35;
  const point = (p0, coulisse) => (ouvre, verrou, out) => {
    out.copy(p0);
    if (coulisse) out.x += verrou * COURSE;
    return out.applyMatrix4(charniere(ouvre, _h));
  };
  poser(1, 1); // comme dans le décor : ouverte, verrou tiré
  return {
    axe, // axe des pentures (x, z)
    voyant, // centre du voyant du boîtier d'interverrouillage (sur le cadre : il ne bouge pas)
    rayonPoignee: Math.hypot(poigneeOuverte.x - axe.x, poigneeOuverte.z - axe.z),
    poser,
    poignee: point(poigneeOuverte, false),
    bouton: point(boutonOuvert, true),
    verrouillee,
    /** Direction du battant (de l'axe vers le côté loquet), à l'ouverture donnée (0 → 1). */
    direction: (ouvre, out) => { const a = (-Math.PI / 2) * (1 - ouvre); return out.set(-Math.cos(a), 0, Math.sin(a)); },
  };
}
