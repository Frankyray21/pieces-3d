// Pièce tenue du doigt dans la vue 3D (fiche d'inspection, carte de travail, molette du niveau) : la fonction garde
// alors les événements du premier doigt pour elle, et la visionneuse n'en voit rien. Un deuxième doigt posé à ce
// moment veut dire « rapprocher » : le premier est rendu à la visionneuse, qui zoome avec les deux.

/** Appui réémis par rendreDoigt : les fonctions qui saisissent une pièce le laissent passer. */
export const estRendu = (e) => !!e.rendu;

/** Vrai si l'événement est un deuxième doigt posé pendant le geste tenu par le pointeur id. */
export const deuxiemeDoigt = (e, id) => e.pointerType === 'touch' && e.pointerId !== id;

/** Rend à la visionneuse le doigt tenu ({ id, x, y } : pointeur et dernière position) ; à appeler avant qu'elle reçoive le deuxième. */
export function rendreDoigt(canvas, { id, x, y }) {
  const e = new PointerEvent('pointerdown', { pointerId: id, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: x, clientY: y, cancelable: true });
  e.rendu = true;
  canvas.dispatchEvent(e);
}
