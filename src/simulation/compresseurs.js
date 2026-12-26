// Simulation de l'air de forage ITH : compresseur simple R-55 et surcompresseur R-55 Booster (modèles 3D du catalogue,
// GLB des pages autonomes compresseur-r55/ et surcompresseur/), côte à côte dans la galerie.
//
// Fonctionnement (fiches « Simulation interactive » du catalogue, src/ui/features/simulation.js) :
//   - R-55 : démarrage étoile-triangle du moteur électrique, régulation de 100 à 125 psi (marche en charge, puis à vide
//     avec purge quand la pression est atteinte) ;
//   - surcompresseur : il reçoit l'air du R-55 (environ 90 psi à l'entrée, arrêt sous 45 psi) et le monte à 350 psi
//     pour le marteau ITH ; bloc alternatif entraîné par courroies (le bloc et le moteur vibrent à chaque tour).
// La demande d'air du marteau (forage en cours ou arrêté) fait varier la consommation.
// Ce module n'est plus une simulation à part : c'est l'option « compresseurs » de la Cubex (joindre, plus bas),
// placés derrière la foreuse dans la galerie, la demande d'air suivant le forage de la Cubex.
// Les valeurs de régulation sont celles des fiches (à confirmer : absentes des plans et du manuel).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { fondreAutour } from './fusion.js';

export const INFO = {
  id: 'compresseurs',
  titre: 'Compresseur R-55 et surcompresseur',
  sous: 'Air de forage ITH · 125 psi puis 350 psi',
  accel: [1, 2, 4],
  accelDefaut: 1,
};

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

// GLB des pages autonomes (le même que le catalogue lit par src/models/glb-pieces.js), chargé directement ici.
async function chargeGlb(url) {
  await MeshoptDecoder.ready;
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene;
}

async function machineGlb(url, vibrants) {
  const scene = await chargeGlb(url);
  scene.updateMatrixWorld(true);
  const racine = scene.children.length === 1 && scene.children[0].children.length > 1 ? scene.children[0] : scene;
  const noeuds = Object.fromEntries(racine.children.map((c) => [c.name, c]));
  const mobiles = vibrants.map((n) => noeuds[n]).filter(Boolean);
  fondreAutour(scene, mobiles);
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  for (const m of mobiles) m.userData.base = m.position.clone();
  // posée au sol, centrée
  const b = new THREE.Box3().setFromObject(scene);
  const g = new THREE.Group();
  g.add(scene);
  scene.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  return { g, noeuds, mobiles, taille: b.getSize(new THREE.Vector3()) };
}

export async function charger({ progres, pause }) {
  progres(0.1, 'Compresseur R-55');
  await pause();
  const r55 = await machineGlb('../equipment/compresseur-r55/modele.glb', ['moteur', 'compresseur', 'garde']);
  progres(0.5, 'Surcompresseur R-55 Booster');
  await pause();
  const bo = await machineGlb('../equipment/surcompresseur-r55/modele.glb', ['moteur', 'booster', 'garde']);
  progres(0.9, 'Ligne d\'air');
  const machine = new THREE.Group();
  machine.name = 'Compresseurs';
  // côte à côte, le long de la galerie, timons vers l'avant
  const ecart = Math.max(r55.taille.z, bo.taille.z) / 2 + 0.6;
  r55.g.position.set(0, 0, -ecart);
  bo.g.position.set(0, 0, ecart);
  machine.add(r55.g, bo.g);
  progres(1, 'Prêts');

  const ETAPES = [
    { titre: 'Démarrage du R-55', texte: 'Démarrage étoile-triangle du moteur électrique : le compresseur monte en vitesse, à vide.' },
    { titre: 'R-55 en charge', texte: 'Le compresseur remplit son réservoir : la pression monte vers 125 psi (valeur non validée).' },
    { titre: 'Démarrage du surcompresseur', texte: 'Plus de 45 psi à l\'entrée (valeur non validée) : le surcompresseur démarre ; son bloc alternatif, entraîné par courroies, vibre à chaque tour.' },
    { titre: 'Air de forage', texte: 'Le surcompresseur monte l\'air à 350 psi pour le marteau ITH. Le R-55 alterne marche en charge et à vide (purge) entre 100 et 125 psi (valeurs non validées).' },
    { titre: 'Forage : forte demande', texte: 'Le marteau consomme beaucoup d\'air : les deux machines restent en charge, la pression fléchit un peu.' },
    { titre: 'Arrêt du forage', texte: 'Demande coupée : les pressions remontent, le surcompresseur passe à vide (purge), puis le R-55.' },
  ];
  const e = {
    etape: 0, t: 0,
    v1: 0, v2: 0, // vitesse des moteurs (0-1)
    p1: 0, p2: 0, // pressions (psi)
    charge1: false, charge2: false, demande: 0, purge1: 0, purge2: 0, tempsTotal: 0,
    lien: null, // fonction : vrai quand la foreuse consomme de l'air (forage)
  };

  function avancer(dt, accel) {
    dt *= accel;
    e.t += dt; e.tempsTotal += dt;
    const T = e.t;
    // séquence de démonstration en boucle
    if (e.etape === 0 && T > 4) { e.etape = 1; e.t = 0; }
    else if (e.etape === 1 && e.p1 > 90) { e.etape = 2; e.t = 0; }
    else if (e.etape === 2 && T > 5) { e.etape = 3; e.t = 0; }
    else if (e.lien && e.etape >= 3) { const f = e.lien(); e.etape = f ? 4 : 3; }
    else if (e.etape === 3 && T > 14) { e.etape = 4; e.t = 0; }
    else if (e.etape === 4 && T > 16) { e.etape = 5; e.t = 0; }
    else if (e.etape === 5 && T > 14) { e.etape = 3; e.t = 0; }
    const marche1 = true, marche2 = e.etape >= 2 && e.p1 > 45;
    e.v1 += ((marche1 ? 1 : 0) - e.v1) * (1 - Math.exp(-dt * (e.etape === 0 && T < 2 ? 0.6 : 1.8)));
    e.v2 += ((marche2 ? 1 : 0) - e.v2) * (1 - Math.exp(-dt * 1.5));
    e.demande += ((e.etape === 4 ? 1 : e.etape === 3 ? 0.25 : 0) - e.demande) * (1 - Math.exp(-dt * 1.2));
    // R-55 : régulation 100-125 psi ; débit tiré par le surcompresseur
    if (e.etape >= 1) {
      if (e.p1 >= 125) e.charge1 = false;
      if (e.p1 <= 100) e.charge1 = true;
    }
    const tire = e.v2 * (e.charge2 ? 0.9 : 0.15);
    e.p1 += ((e.charge1 && e.etape >= 1 ? 22 * e.v1 : 0) - tire * 14 - 0.4) * dt;
    if (!e.charge1 && e.p1 > 118) e.purge1 = Math.max(e.purge1, e.charge1 ? 0 : 1);
    e.p1 = Math.max(0, Math.min(128, e.p1));
    // surcompresseur : régulation 300-350 psi
    if (e.p2 >= 350) e.charge2 = false;
    if (e.p2 <= 300) e.charge2 = true;
    if (e.p1 < 45) e.charge2 = false;
    // demande du marteau un peu sous le débit du surcompresseur en charge : en forage continu, la pression fléchit un
    // peu (entre 300 et 350 psi) au lieu de tomber jusqu'à celle du R-55 (valeurs non validées)
    e.p2 += ((e.charge2 ? 48 * e.v2 * Math.min(1, e.p1 / 90) : 0) - e.demande * 44 - 0.8) * dt;
    if (!e.charge2 && e.p2 > 340) e.purge2 = 1;
    e.p2 = Math.max(e.p1 * (e.v2 > 0.2 ? 1 : 0.95), Math.min(355, e.p2));
    e.purge1 = Math.max(0, e.purge1 - dt * 0.8);
    e.purge2 = Math.max(0, e.purge2 - dt * 0.8);
  }

  const vib = (liste, amp, f, temps) => {
    for (const m of liste) {
      const b = m.userData.base;
      if (!b) continue;
      m.position.set(b.x + amp * Math.sin(temps * f * 6.283), b.y + amp * 0.7 * Math.sin(temps * f * 6.283 + 1.3), b.z + amp * 0.5 * Math.sin(temps * f * 5.1));
    }
  };
  function poser(temps) {
    // amplitudes en unités du GLB (pouces) : vibrations visibles mais petites
    vib(r55.mobiles, 0.05 * e.v1 * (e.charge1 ? 1 : 0.6), 29.5, temps);
    vib(bo.mobiles, 0.12 * e.v2 * (e.charge2 ? 1 : 0.5), 13.3, temps);
  }

  const p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  return {
    objet: machine,
    galerie: { largeur: Math.max(6, ecart * 2 + 3), hauteur: 4.2, longueur: 14, x0: -7, front: null },
    etapes: ETAPES,
    vues: {
      ensemble: { nom: 'Ensemble', pos: [5.2, 2.8, 3.4], cible: [0, 0.9, 0] },
      r55: { nom: 'R-55', pos: [3.4, 1.8, -ecart - 1.6], cible: [0, 0.9, -ecart] },
      booster: { nom: 'Surcompresseur', pos: [3.4, 1.8, ecart + 1.6], cible: [0, 0.9, ecart] },
    },
    vueDepart: 'ensemble',
    suivre: null,
    avancer,
    poser,
    effets(dt, fx) {
      // purges : bouffée d'air au-dessus de chaque machine
      if (e.purge1 > 0.3 && Math.random() < e.purge1) {
        p1.set(0, r55.taille.y * 0.75, -ecart);
        fx.emettre('air', 1, machine.localToWorld(p1.clone()), new THREE.Vector3(0, 1.2, 0), 0.5);
      }
      if (e.purge2 > 0.3 && Math.random() < e.purge2) {
        p2.set(0, bo.taille.y * 0.75, ecart);
        fx.emettre('air', 1, machine.localToWorld(p2.clone()), new THREE.Vector3(0, 1.2, 0), 0.5);
      }
    },
    son() {
      return { moteur: Math.max(e.v1, e.v2), hz: 30 * Math.max(0.3, e.v1), rotation: 0, trMin: 0, eau: 0, air: Math.max(e.purge1, e.purge2) * 0.8, frappe: e.v2 > 0.5 && e.charge2 ? 13.3 : 0,
        ventilation: 1 };
    },
    tremblement() { return 0.0003 * e.v2; },
    mesures() {
      return [
        // régulation du R-55 et entrée du surcompresseur : valeurs des fiches, non validées ; 350 psi : manuel du surcompresseur
        ['R-55', `${Math.round(e.p1)} psi* · ${e.v1 < 0.95 ? 'démarrage' : e.charge1 ? 'en charge' : 'à vide'}`, 'note'],
        // la pression d'entrée du surcompresseur est celle du R-55 (ligne du dessus) : seule la sortie est affichée,
        // pour que la ligne tienne dans le panneau
        ['Surcompr.', e.v2 < 0.05 ? 'arrêté' : `${Math.round(e.p2)} psi · ${e.charge2 ? 'en charge' : 'à vide'}`],
        ['Demande du marteau', e.demande > 0.6 ? 'forte (forage)' : e.demande > 0.1 ? 'faible' : 'aucune'],
        ['Moteurs', `${Math.round(e.v1 * 1780)} / ${Math.round(e.v2 * 1780)} tr/min`],
      ];
    },
    get etape() { return e.etape; },
    lier(f) { e.lien = f; },
    lisse,
  };
}

/**
 * Option « compresseurs » d'une foreuse ITH : les deux compresseurs posés derrière la foreuse, dans la même galerie ;
 * leur demande d'air suit le forage (foreuse.estForage). Rend une simulation combinée de même forme.
 */
export function joindre(f, c) {
  const bf = new THREE.Box3().setFromObject(f.objet), bc = new THREE.Box3().setFromObject(c.objet);
  c.objet.position.x = bf.min.x - 1.2 - bc.max.x;
  const xc = c.objet.position.x, zc = (bc.min.z + bc.max.z) / 2;
  const x0 = Math.min(f.galerie.x0, xc + bc.min.x - 2);
  const objet = new THREE.Group();
  objet.add(f.objet, c.objet);
  // Les compresseurs tournent déjà quand la foreuse commence à forer (le marteau ne frappe pas sans air) : une minute
  // de marche simulée d'avance, sans image et sans demande d'air, pour que le R-55 et le surcompresseur soient en
  // pression dès le départ ; puis la demande suit le forage.
  c.lier(() => false);
  for (let i = 0; i < 600; i++) c.avancer(0.1, 1);
  c.lier(() => (f.estForage ? f.estForage() : false));
  return {
    ...f,
    objet,
    galerie: { ...f.galerie, x0, longueur: f.galerie.longueur + (f.galerie.x0 - x0), largeur: Math.max(f.galerie.largeur, c.galerie.largeur) },
    vues: {
      ...f.vues,
      // nom différent de l'interrupteur d'option « Compresseurs » de la barre (deux boutons de même nom sinon)
      compresseurs: { nom: 'R-55 et surcompr.', pos: [xc + 4.7, 3.3, zc + 1.5], cible: [xc - 0.3, 0.35, zc - 0.4] },
    },
    get etape() { return f.etape; },
    get fini() { return f.fini; }, // (fin de la séquence, rack vide : ...f n'en copie que la valeur du moment)
    avancer(dt, accel) { f.avancer(dt, accel); c.avancer(dt, 1); },
    poser(t) { f.poser(t); c.poser(t); },
    effets(dt, fx) { f.effets(dt, fx); c.effets(dt, fx); },
    son() {
      const a = f.son(), b = c.son();
      return { ...a, moteur: Math.max(a.moteur, b.moteur * 0.8), air: Math.max(a.air, b.air) };
    },
    // la pression d'air vient des compresseurs : la ligne « Air » de la foreuse est remplacée par les leurs
    mesures(accel) { return [...f.mesures(accel).filter(([k]) => k !== 'Air'), ...c.mesures().slice(0, 2)]; },
    // étiquettes 3D (etiquettes.js) : celles de la foreuse, puis le R-55 et le surcompresseur (dessus de chaque machine,
    // relevé une fois dans le repère des compresseurs ; noms et rôles : data.json des deux machines, en-tête du module)
    reperes: (() => {
      let etiquettes = null;
      return () => {
        if (!etiquettes) {
          const point = (g) => {
            let p = null;
            return (cible) => {
              if (!p) {
                c.objet.updateWorldMatrix(true, true);
                const b = new THREE.Box3().setFromObject(g);
                p = c.objet.worldToLocal(b.getCenter(new THREE.Vector3()).setY(b.max.y - 0.03));
              }
              return cible.copy(p).applyMatrix4(c.objet.matrixWorld);
            };
          };
          const [gR55, gBo] = c.objet.children;
          etiquettes = [
            ...(f.reperes ? f.reperes() : []),
            { id: 'r55', nom: 'Compresseur R-55', point: point(gR55), vue: { pos: c.vues.r55.pos.map((v, i) => v + (i === 0 ? xc : 0)), cible: c.vues.r55.cible.map((v, i) => v + (i === 0 ? xc : 0)) },
              texte: 'Compresseur à piston électrique de la place de travail ITH : il alimente le surcompresseur en air basse pression.',
              source: 'Compresseur simple R-55, assemblage 35290000 (plans MRI)' },
            { id: 'surcompresseur', nom: 'Surcompresseur', point: point(gBo), vue: { pos: c.vues.booster.pos.map((v, i) => v + (i === 0 ? xc : 0)), cible: c.vues.booster.cible.map((v, i) => v + (i === 0 ? xc : 0)) },
              texte: 'Reçoit l\'air du R-55 (environ 90 psi, valeur non validée) et le monte jusqu\'à 350 psi pour le marteau ITH de la Cubex. Bloc alternatif entraîné par courroies.',
              source: 'Surcompresseur R-55 Booster, manuel P15125-MRI section 2 (F03 : 350 psi, 75 HP)' },
          ];
        }
        return etiquettes;
      };
    })(),
  };
}
