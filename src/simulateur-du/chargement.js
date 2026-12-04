// Chargement de la foreuse par tranches : chaque sous-assemblage de la vue générale (porteur, pont arrière,
// glissière, MCP, avance, extinction, finition) est construit seul, puis usé pièce par pièce, avec une image entre
// deux ; les sous-assemblages lourds (pont arrière, module surpresseur, roues…) sont découpés de même à leur tour. La page ne gèle donc pas pendant le chargement : la barre avance et aucune tâche ne dure plusieurs secondes.
// Le modèle obtenu est celui de buildProcedural(builders, id, { quality }) construit d'un seul tenant : mêmes
// pièces, même ordre, mêmes repères, mêmes éclatements.
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';

/** Attend que la page ait dessiné une image (onglet caché : requestAnimationFrame y est suspendu, 0 ms). */
export const uneImage = () => new Promise((r) => {
  if (typeof document === 'undefined' || document.hidden || typeof requestAnimationFrame === 'undefined') setTimeout(r, 0);
  else requestAnimationFrame(() => setTimeout(r, 0));
});

/** Pause entre deux tranches de travail : rend la main au navigateur quand la tranche dépasse ms millisecondes. */
export function tranches(ms = 40) {
  let t = performance.now();
  return async () => {
    if (performance.now() - t < ms) return;
    await uneImage();
    t = performance.now();
  };
}

/**
 * Sous-assemblages lourds du DU311, découpés à leur tour : roues (P208), pont arrière (P416, module surpresseur
 * P430 à P440), glissière (P164), avance (P028)… Aucune tranche ne dépasse alors 0,3 s environ sur un ordinateur
 * (3,7 s d'un bloc pour P416 sans eux).
 */
export const LOURDS_DU311 = ['P208', 'P220', 'P246', 'P278', 'P292', 'P416', 'P420', 'P430', 'P432', 'P434', 'P440', 'P028', 'P032', 'P058', 'P108', 'P164', 'P168'];

/**
 * Construit l'assemblage id par tranches. quality : qualité des facettes (1 : celle de la fiche pièce) ;
 * pause : attente entre deux sous-assemblages ; progres(k) : avancement de 0 à 1 ; decouper : sous-assemblages
 * lourds découpés à leur tour de la même façon (pont arrière P416, module surpresseur, roues…), à toute profondeur.
 */
export async function construireParTranches(builders, id, { quality = 1, pause = uneImage, progres = () => {}, decouper = [] } = {}) {
  const opts = quality < 1 ? { quality } : {};
  const profonds = new Set(decouper);
  if (!builders[id]) return null;
  return construireAssemblage(builders, id, {}, { opts, pause, profonds }, progres);
}

/** Clé d'un appel api.sub(k, o) : le sous-assemblage et ses options (la qualité vient de la construction). */
const cleAppel = (k, o) => `${k}|${JSON.stringify({ ...o, quality: undefined })}`;

/**
 * Un assemblage par tranches : 1) construction à blanc (sous-assemblages remplacés par des groupes vides) pour
 * connaître la liste de ses appels api.sub, dans l'ordre ; si l'assemblage lit un sous-assemblage vide et échoue,
 * la liste s'arrête là ; 2) chaque sous-assemblage de la liste construit seul (découpé à son tour s'il est dans
 * profonds), une pause entre deux ; 3) l'assemblage lui-même, chaque appel api.sub recevant le sous-assemblage
 * déjà construit pour la même clé (même pièce, mêmes options), dans l'ordre ; un appel sans sous-assemblage prêt
 * (après l'échec de l'étape 1, ou d'options différentes) est construit sur place, comme d'un seul tenant. Chaque
 * sous-assemblage est donc construit une fois et rendu une fois : le résultat est celui de buildProcedural.
 */
async function construireAssemblage(builders, id, o, ctx, progres = null) {
  const { opts, pause, profonds } = ctx;
  // 1) construction à blanc
  const appels = [];
  const blanc = new Proxy(builders, {
    get: (b, k) => (k === id || !b[k] ? b[k] : (api, oo = {}) => { appels.push([k, oo]); return {}; }),
  });
  try { buildProcedural(blanc, id, { ...o, ...opts }); } catch (e) { /* liste partielle : le reste est construit sur place */ }
  // 2) chaque sous-assemblage seul
  const prets = new Map();
  for (let i = 0; i < appels.length; i++) {
    const [k, oo] = appels[i];
    await pause();
    const m = profonds.has(k) ? await construireAssemblage(builders, k, oo, ctx) : buildProcedural(builders, k, { ...oo, ...opts });
    const c = cleAppel(k, oo);
    if (!prets.has(c)) prets.set(c, []);
    prets.get(c).push(m);
    progres?.((i + 1) / (appels.length + 1));
  }
  await pause();
  // 3) l'assemblage, ses sous-assemblages repris tels quels (pièces, objets ajoutés et éclatements)
  const rejeu = new Proxy(builders, {
    get: (b, k) => (k === id || !b[k] ? b[k] : (api, oo = {}) => {
      const m = prets.get(cleAppel(k, oo))?.shift();
      if (!m) return b[k](api, oo);
      const pieces = new Set(m.parts);
      for (const x of [...m.root.children]) {
        if (!pieces.has(x)) { api.add(x); continue; }
        const u = x.userData;
        api.part(u.partRef, x, u.explode ? u.explode.toArray() : null, { noLabel: u.noLabel, caption: u.caption, labelAt: u.labelAt?.toArray() });
      }
      return { view: m.view };
    }),
  });
  const model = buildProcedural(rejeu, id, { ...o, ...opts });
  progres?.(1);
  return model;
}

/** Repère fixe à la pose actuelle de racine : il sert de référence aux hauteurs d'usure sans reparcourir racine. */
export function repereDe(racine) {
  racine.updateMatrixWorld(true);
  const r = new THREE.Object3D();
  r.matrixAutoUpdate = false;
  r.matrix.copy(racine.matrixWorld);
  return r;
}

/**
 * Usure de la machine par petits morceaux (usureCubex sur des sous-arbres d'au plus max maillages), avec une pause
 * entre deux tranches. Même résultat que usureCubex(racine, opts) d'un seul tenant : hauteurs mesurées dans le repère
 * de racine ; la feuille d'un morceau (opts.feuilles) est cherchée au-dessus de lui quand il n'en contient pas (le
 * DU311 n'a aucune des feuilles Cubex de usure.js, seules celles de opts.feuilles comptent).
 */
export async function userParTranches(racine, opts, pause = uneImage, max = 300) {
  const reference = repereDe(racine);
  const compte = (o) => { let n = 0; o.traverse((x) => { if (x.isMesh) n++; }); return n; };
  const auDessus = (o) => {
    for (let p = o.parent; p && p !== racine.parent; p = p.parent) {
      const id = p.userData.assemblyId;
      if (id && opts.feuilles && id in opts.feuilles) return id;
    }
    return opts.feuille ?? null;
  };
  const user = async (o) => {
    if (!o.isMesh && o.children.length && compte(o) > max) { for (const c of [...o.children]) await user(c); return; }
    try { usureCubex(o, { ...opts, reference, feuille: auDessus(o) }); } catch (e) { console.warn('usure', e); }
    await pause();
  };
  for (const o of [...racine.children]) await user(o);
}
