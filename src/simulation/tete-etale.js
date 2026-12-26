// Tête du tube intérieur : construction étalée. creerTete (tete-carottier.js) prenait 1,5 s d'un seul bloc au clic « Séquence »
// (critique « vitesse » du 2026-12-22). Ici, rien de ce qui est construit ne change, seulement quand :
//  - differer : la forme d'une pièce (ses triangles) n'est calculée qu'à la première lecture de mesh.geometry (tete-formes.js) ;
//  - forcer, page : calcule ces formes une par une ; un « yield » rend la main entre deux ;
//  - etaler : fait avancer un générateur par petites tranches, quand le navigateur est libre ; finir() le termine d'un coup.
import * as THREE from 'three';
import { setQuality } from '../viewer/shapes.js';

const VIDE = new THREE.BufferGeometry(), differes = new WeakMap(); // (maillage → ce qui fait sa forme)
/** Maillage dont la forme sera faite par faire() à la première lecture (ou remplacée, si on lui en donne une avant). */
export function differer(matiere, faire) {
  const m = new THREE.Mesh(VIDE, matiere);
  const fixer = (g) => { differes.delete(m); Object.defineProperty(m, 'geometry', { value: g, writable: true, configurable: true, enumerable: true }); };
  differes.set(m, faire);
  Object.defineProperty(m, 'geometry', { configurable: true, enumerable: true, get() { fixer(faire()); return m.geometry; }, set: fixer });
  return m;
}
/** faire() avec la finesse q des formes du catalogue (comme buildProcedural), rétablie après. */
function sous(q, faire) { if (!(q < 1)) return faire(); const avant = setQuality(q); try { return faire(); } finally { setQuality(avant); } }
/** Calcule les formes encore à faire sous racine, une par une (faire.partie : une grosse forme, partie par partie) ; q : finesse des formes. */
export function* forcer(racine, q = 1) {
  const l = [];
  racine.traverse((o) => { if (differes.has(o)) l.push(o); });
  const partie = (m) => sous(q, () => differes.get(m)?.partie?.());
  for (const m of l) { while (partie(m)) yield; if (differes.has(m)) yield sous(q, () => m.geometry); }
}
/** Une page du catalogue construite pièce par pièce. Rend un constructeur (comme ceux du catalogue) qui repose d'un coup les pièces
 *  déjà faites (une seule fois) : à donner à buildProcedural à la place de la page. q : finesse des formes. */
export function* page(modeles, id, q = 1) {
  const racine = new THREE.Group(), poses = [];
  const poser = (quoi) => (...a) => { const o = a[quoi === 'part' ? 1 : 0]; poses.push([quoi, a]); racine.add(o); return o; };
  const meta = sous(q, () => modeles[id]({ THREE, part: poser('part'), add: poser('add') }, {}));
  yield;
  yield* forcer(racine, q);
  return (api) => { for (const [quoi, a] of poses) api[quoi](...a); return meta; };
}

export const ATTENDRE = Symbol('attendre'); // (« yield ATTENDRE » : rien à faire pour l'instant, la main tout de suite ; il rend vrai si l'on est pressé)
/**
 * Fait avancer le générateur gen par tranches d'environ ms millisecondes, quand le navigateur est libre (au plus tard toutes les attente
 * ms ; ordinateur trop chargé pour être jamais libre : une part PART du temps, sinon la tête n'arrivait pas). libre() : faux, on attend encore (autre travail en cours). Rend { promesse (la valeur rendue par gen), finir() (tout de suite, d'un coup),
 * fini, arreter() }. ms peut être une fonction (la part change en route). (Durées : valeurs non validées, réglées à l'essai.)
 */
const PART = 0.2;
export function etaler(gen, { ms = 10, attente = 120, libre = () => true } = {}) {
  let fini = false, id = 0, ok, non, dernier = performance.now();
  const promesse = new Promise((o, n) => { ok = o; non = n; }), repos = typeof requestIdleCallback === 'function', part = typeof ms === 'function' ? ms : () => ms;
  function tour(limite) {
    try {
      do {
        const r = gen.next(limite === Infinity);
        if (r.done) { fini = true; ok(r.value); return; }
        if (r.value === ATTENDRE && limite !== Infinity) return;
      } while (performance.now() < limite);
    } catch (err) { fini = true; non(err); }
  }
  function planifier() {
    if (fini) return;
    const faire = (d) => {
      if (fini) return;
      const t = performance.now(), m = part(), reste = d?.timeRemaining?.() ?? m;
      if (libre()) tour(t + (d?.didTimeout ? Math.max(m, PART * (t - dernier)) : Math.min(m, Math.max(2, reste))));
      dernier = performance.now();
      planifier();
    };
    id = repos ? requestIdleCallback(faire, { timeout: attente }) : setTimeout(faire, 30);
  }
  planifier();
  return {
    promesse,
    finir() { if (!fini) { repos ? cancelIdleCallback(id) : clearTimeout(id); tour(Infinity); } },
    get fini() { return fini; },
    arreter() { if (!fini) { fini = true; repos ? cancelIdleCallback(id) : clearTimeout(id); ok(null); } },
  };
}
