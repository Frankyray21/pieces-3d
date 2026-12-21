// Libère tout ce qu'une scène a chargé dans la carte graphique : géométries, matières et toutes leurs textures.
// Les matières et textures du catalogue sont partagées entre les pages (gardées au niveau du module) : chaque moteur de
// rendu qui les dessine y laisse un écouteur « dispose ». Sans cette libération, un moteur fermé, sa vue et la foreuse
// entière restaient en mémoire (environ 150 Mo par ouverture de la coupe du trou). Une matière libérée reste utilisable :
// le prochain moteur la recharge.
// renderer : le moteur qui l'a dessinée (il connaît aussi les textures ajoutées aux nuanceurs, comme l'usure du catalogue).
// autres : matières dessinées à un moment, mais remplacées depuis dans la scène.
export function libererScene(scene, renderer = null, autres = []) {
  const textures = new Set(), matieres = new Set(autres);
  scene.traverse((o) => {
    o.geometry?.dispose?.();
    o.skeleton?.dispose?.();
    if (o.isLight || o.isInstancedMesh) o.dispose?.();
    for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) if (m?.isMaterial) matieres.add(m);
  });
  for (const m of matieres) {
    for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
    const ajoutes = renderer?.properties?.get(m)?.uniforms;
    for (const u of [...Object.values(m.uniforms || {}), ...Object.values(ajoutes || {})]) if (u?.value?.isTexture) textures.add(u.value);
    m.dispose();
  }
  if (scene.environment?.isTexture) textures.add(scene.environment);
  if (scene.background?.isTexture) textures.add(scene.background);
  for (const t of textures) t.dispose();
  scene.environment = null;
}
