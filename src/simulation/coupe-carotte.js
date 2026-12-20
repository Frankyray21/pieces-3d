// Coupe du trou (coupe.js) : le flanc de la carotte (surface forée), dans le tube plein et dans le tube vide.
//
// creerCarotte(ctx) rend { creer(), matiereFlanc(), dessiner(tex), maj(etat), liberer() } :
//  - creer() : une carotte (cylindre de longueur 1 le long de +X depuis son haut, étiré par coupe.js : scale.x = longueur),
//    avec sa matière propre (elle reçoit le trait orange quand la carotte bouge : tout est posé ici, à la création) ;
//  - matiereFlanc() : matière « surface forée » en mètres, la même pour chaque appel (flanc de la souche, coupe-cassure.js) ;
//    convention des coordonnées de texture : u = angle / 2π, v = distance le long du trou / ctx.pasCarotte ;
//  - dessiner(tex) : textures du roc (coupe-roc.js), une seule fois, à la première ouverture ;
//  - maj(etat) : à chaque image, après que coupe-cassure.js a raccourci le flanc (accroche A11).
import * as THREE from 'three';

export function creerCarotte(ctx) {
  const { R } = ctx;
  const carottes = []; // carottes créées (tube plein, tube vide)
  let flanc = null; // matière du flanc de la souche (matiereFlanc)
  let texDessinee = null;
  /** Granite éclairci sur une matière de flanc : une tuile par tour de carotte (coupe-roc.js tex.clair). */
  const habiller = (m, tex) => {
    m.map = tex.clair.clone(); m.bumpMap = tex.relief.clone();
    m.map.repeat.set(1, 1); m.bumpMap.repeat.copy(m.map.repeat);
    m.color.set(0xffffff); m.roughness = 0.55; m.bumpScale = 0.8;
    m.needsUpdate = true;
  };
  function creer() {
    // (granite posé par dessiner, à la première ouverture)
    const carotte = new THREE.Mesh(new THREE.CylinderGeometry(R.carotte, R.carotte, 1, 28).rotateZ(-Math.PI / 2).translate(0.5, 0, 0),
      new THREE.MeshStandardMaterial({ color: 0xcfc9c3, roughness: 0.62, transparent: true }));
    carottes.push(carotte);
    if (texDessinee) habiller(carotte.material, texDessinee);
    return carotte;
  }
  function matiereFlanc() {
    if (!flanc) {
      flanc = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, bumpScale: 0.8, transparent: true });
      if (texDessinee) habiller(flanc, texDessinee);
    }
    return flanc;
  }
  function dessiner(tex) {
    texDessinee = tex;
    // flanc de la carotte et de la souche : la tuile fait un tour de carotte (2πr ; motif sans couture), autant le long
    for (const m of [...carottes.map((c) => c.material), ...(flanc ? [flanc] : [])]) habiller(m, tex);
  }
  // grain de la carotte : une tuile de granite par tour de carotte, autour et le long (grain carré), compté depuis son haut
  function maj(etat) {
    for (const c of carottes) {
      const mp = c.material;
      if (mp.map) mp.map.repeat.y = Math.max(0.0005, c.scale.x / ctx.pasCarotte);
      if (mp.bumpMap) mp.bumpMap.repeat.y = mp.map.repeat.y;
    }
  }
  function liberer() {
    for (const m of [...carottes.map((c) => c.material), ...(flanc ? [flanc] : [])]) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); }
    for (const c of carottes) c.geometry.dispose();
  }
  return { creer, matiereFlanc, dessiner, maj, liberer };
}
