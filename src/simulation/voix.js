// Lecture à voix haute des étapes (Web Speech API, voix de l'appareil, aucun fichier) : à chaque changement d'étape,
// le titre et le texte sont lus avec une voix française (fr-CA de préférence). Coupée par défaut.
const SY = typeof window !== 'undefined' ? window.speechSynthesis : null;

export function creerVoix() {
  let voix = null, actif = false, ecoute = null;

  function choisir() {
    if (!SY) return null;
    const v = SY.getVoices().filter((x) => /^fr\b/i.test(x.lang.replace('_', '-')));
    voix = v.find((x) => /fr-CA/i.test(x.lang.replace('_', '-'))) || v[0] || null;
    return voix;
  }

  /** Rappelle `f(disponible)` maintenant puis quand la liste des voix de l'appareil change (elle arrive en retard). */
  function surDisponible(f) {
    if (!SY) { f(false); return; }
    ecoute = () => f(!!choisir());
    SY.addEventListener?.('voiceschanged', ecoute);
    ecoute();
  }

  function taire() { if (SY && (SY.speaking || SY.pending)) SY.cancel(); }

  return {
    surDisponible,
    get actif() { return actif; },
    basculer(on = !actif) { actif = on && !!voix; if (!actif) taire(); return actif; },
    /** Lit le texte (coupe la lecture précédente). */
    dire(texte) {
      if (!actif || !voix) return;
      taire();
      const u = new SpeechSynthesisUtterance(texte);
      u.voice = voix; u.lang = voix.lang; u.rate = 1;
      SY.speak(u);
    },
    /** Dit une courte phrase d'un personnage (sans couper la lecture en cours : elle passe après) ; seulement si
     *  l'appareil a une voix française. */
    parler(texte) {
      if (!SY || !(voix || choisir())) return;
      const u = new SpeechSynthesisUtterance(texte);
      u.voice = voix; u.lang = voix.lang; u.rate = 1.05;
      SY.speak(u);
    },
    taire,
    detruire() {
      taire();
      if (SY && ecoute) SY.removeEventListener?.('voiceschanged', ecoute);
      actif = false;
    },
  };
}
