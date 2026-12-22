// Contrôle du zoom à deux doigts sur les pièces tenues à la main (fiche d'inspection, carte de travail, cadran du
// niveau à degrés), sans navigateur : les vrais modules et le vrai OrbitControls reçoivent des appuis simulés (une page réduite à un document,
// une scène et une toile, avec les phases de capture et de remontée des événements).
//
//  - deux doigts posés sur la feuille puis écartés : la vue se rapproche (avant, le premier doigt restait à la feuille
//    et le second faisait seulement tourner la vue) ;
//  - un seul doigt sur la feuille (ou le cadran) : c'est elle qui tourne, la vue ne bouge pas ;
//  - toucher sans glisser : la pièce est choisie ; geste interrompu par le système (pointercancel) : elle ne l'est pas.
//
// Usage : node scripts/check-deux-doigts.mjs [racine du dépôt à contrôler]
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createServer } from 'vite';

const RACINE = resolve(process.argv[2] || join(import.meta.dirname, '..'));
const L = 400, H = 400; // toile, en px
let failed = false;
const verifie = (ok, msg) => { console.log(`${ok ? '✓' : '✕'} ${msg}`); if (!ok) failed = true; };

const vite = await createServer({
  root: RACINE, configFile: false, appType: 'custom', logLevel: 'error', cacheDir: join(tmpdir(), 'pieces-3d-check-doigts'),
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] },
});

// Page réduite : événements en capture puis en remontée, comme dans un navigateur.
class Noeud {
  constructor(parent = null) { this.parent = parent; this.ecouteurs = []; this.style = {}; }
  addEventListener(type, f, o) { this.ecouteurs.push({ type, f, capture: o === true || !!o?.capture }); }
  removeEventListener(type, f, o) { const c = o === true || !!o?.capture; this.ecouteurs = this.ecouteurs.filter((l) => l.type !== type || l.f !== f || l.capture !== c); }
  dispatchEvent(e) {
    const chemin = [];
    for (let n = this; n; n = n.parent) chemin.push(n);
    e.target = this;
    for (const [liste, capture] of [[[...chemin].reverse(), true], [chemin, false]]) {
      for (const n of liste) {
        for (const l of [...n.ecouteurs]) if (l.type === e.type && l.capture === capture) l.f.call(n, e);
        if (e.arrete) return;
      }
    }
  }
  getRootNode() { return globalThis.document; }
  getBoundingClientRect() { return { left: 0, top: 0, right: L, bottom: H, width: L, height: H }; }
  setPointerCapture() {}
  releasePointerCapture() {}
  get clientWidth() { return L; }
  get clientHeight() { return H; }
}
class Appui {
  constructor(type, o = {}) { Object.assign(this, { type, button: 0, buttons: 1, pageX: o.clientX, pageY: o.clientY }, o); }
  stopPropagation() { this.arrete = true; }
  preventDefault() {}
}
/** Élément de panneau sans page : tout s'y lit, s'y écrit et s'y appelle sans effet. */
const souple = () => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => '' : Object.hasOwn(t, k) && k !== 'prototype' && k !== 'name' && k !== 'length' ? t[k] : (t[k] = souple())),
  set: (t, k, v) => { Object.defineProperty(t, k, { value: v, writable: true, configurable: true }); return true; },
  apply: () => souple(),
});

// Ce que les modules lisent du navigateur dès leur chargement.
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), requestAnimationFrame: () => 1, cancelAnimationFrame: () => {} });

try {
  const { buildProcedural } = await vite.ssrLoadModule('/src/viewer/assembly.js');
  const essais = [];
  for (const [eq, module, nom] of [['fiche-inspection-dd', 'fiche-inspection', 'fiche d\'inspection'], ['carte-forage-dd', 'carte-forage', 'carte de travail'], ['niveau-a-degres', 'niveau-degres', 'cadran du niveau']]) {
    const { default: builders, CADRAN, T } = await vite.ssrLoadModule(`/src/models/${eq}/index.js`);
    if (builders.preload) await builders.preload();
    // Le doigt se pose au milieu de la feuille, ou sur l'axe du cadran du niveau (mm, repère de l'outil).
    const sur = CADRAN ? new THREE.Vector3(CADRAN.x, CADRAN.y, T / 2).multiplyScalar(0.001) : null;
    essais.push({ eq, nom, sur, model: buildProcedural(builders, 'P01'), fonction: (await vite.ssrLoadModule(`/src/ui/features/${module}.js`)).default });
  }
  // (Modèles construits avant que « document » existe : sans navigateur, ils se passent de leurs images.)
  const depart = new Map(essais.map(({ model }) => [model, { p: model.root.position.clone(), q: model.root.quaternion.clone() }]));
  for (const { eq, nom, sur, model, fonction } of essais) {
    const essai = (geste) => {
      const fenetre = new Noeud(), doc = new Noeud(fenetre), scene = new Noeud(doc), canvas = new Noeud(scene);
      doc.createElement = souple;
      Object.assign(globalThis, { window: fenetre, document: doc, PointerEvent: Appui });
      model.root.position.copy(depart.get(model).p);
      model.root.quaternion.copy(depart.get(model).q);
      model.root.updateMatrixWorld(true);
      const s = new THREE.Box3().setFromObject(model.root).getBoundingSphere(new THREE.Sphere());
      const camera = new THREE.PerspectiveCamera(35, L / H, s.radius / 50, s.radius * 50);
      camera.position.copy(s.center).addScaledVector(new THREE.Vector3(...(model.view?.dir || [0, 0, 1])).normalize(), s.radius * 5);
      const controls = new OrbitControls(camera, canvas);
      controls.target.copy(s.center);
      controls.update();
      camera.updateMatrixWorld(true);
      const choisis = [], suite = {};
      fonction.init({
        ui: { stage: scene, addTool: () => ({ querySelector: () => null }), sidePanel: souple() }, compact: () => true, go() {}, registerRoute() {}, on: (n, f) => { suite[n] = f; },
        viewer: { model, canvas, camera, invalidate() {}, frame() {}, select: (r) => choisis.push(r), objects: (r) => model.root.userData.parts.filter((p) => p.userData.partRef === r) },
      });
      suite.assembly({ is3d: true, model, equipment: { id: eq } });
      // Centre de la feuille à l'écran, et la feuille bien sous les doigts.
      const c = (sur ? model.root.localToWorld(sur.clone()) : s.center.clone()).project(camera), X = ((c.x + 1) / 2) * L, Y = ((1 - c.y) / 2) * H;
      // Ce que le doigt fait tourner : la feuille, ou la pièce mobile du cadran.
      const tournants = [];
      model.root.traverse((o) => tournants.push([o, o.quaternion.clone()]));
      const avant = { d: camera.position.distanceTo(controls.target), p: camera.position.clone() };
      const envoie = (type, id, dx, dy = 0) => { canvas.dispatchEvent(new Appui(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: X + dx, clientY: Y + dy })); controls.update(); camera.updateMatrixWorld(true); };
      geste(envoie);
      const r = { rapport: avant.d / camera.position.distanceTo(controls.target), vue: camera.position.distanceTo(avant.p) / avant.d, feuille: Math.max(...tournants.map(([o, q]) => o.quaternion.angleTo(q))), choisis };
      controls.dispose();
      return r;
    };
    const pince = essai((e) => {
      e('pointerdown', 1, -8); e('pointerdown', 2, 8);
      for (let k = 10; k <= 24; k += 2) { e('pointermove', 1, -k); e('pointermove', 2, k); }
      e('pointerup', 1, -24); e('pointerup', 2, 24);
    });
    verifie(pince.rapport > 2, `${nom} : deux doigts écartés du triple, vue ${pince.rapport.toFixed(2)} fois plus proche`);
    verifie(pince.choisis.length === 0, `${nom} : le zoom ne choisit aucune pièce`);
    const glisse = essai((e) => { e('pointerdown', 1, -8); for (let k = 2; k <= 14; k += 2) e('pointermove', 1, -8 - k, k * 2); e('pointerup', 1, -22, 28); });
    verifie(glisse.feuille > 0.15 && glisse.vue < 1e-6, `${nom} : un doigt la fait tourner (${(glisse.feuille * 57.3).toFixed(0)}°), la vue ne bouge pas`);
    verifie(essai((e) => { e('pointerdown', 1, 0); e('pointerup', 1, 0); }).choisis.length === 1, `${nom} : un toucher la choisit`);
    verifie(essai((e) => { e('pointerdown', 1, 0); e('pointercancel', 1, 0); }).choisis.length === 0, `${nom} : un toucher interrompu ne choisit rien`);
  }
} finally { await vite.close(); }
process.exit(failed ? 1 : 0);
