// Code demandé à l'ouverture d'une machine ou d'une animation, un morceau par chose (vite.config.js) : la page démarre sans
// lui. Sans réseau, rien ne change : tous les morceaux sont dans la liste de fichiers gardés (sw.js).
//
// Un morceau peut ne pas venir : réseau coupé, ou site mis à jour pendant que la page était ouverte (les morceaux changent
// alors de nom). Le navigateur garde aussi l'échec en mémoire et le rend tel quel au nouvel essai. Dans ces deux derniers
// cas, la page se recharge d'elle-même, à la même adresse : au plus une fois par minute, jamais en boucle, sauf si la
// personne touche « Réessayer ».

const demandes = new Map(); // clé → promesse, gardée après un échec aussi : un échec n'est retenté que sur un geste
const echecs = new Set(); // clés dont le code n'est pas venu
const TEMOIN = 'pieces3d.recharge';

/** Vrai s'il faut recharger la page. deja : ce morceau a déjà manqué ; bouton : la personne a touché « Réessayer ». */
async function aRecharger(deja, bouton) {
  const script = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  if (!script) return false; // page d'une seule pièce (scripts/build-artifact.mjs)
  try {
    const r = await fetch('index.html', { cache: 'no-store' });
    const page = r.ok ? await r.text() : '';
    if (!/assets\/index-[\w-]+\.js/.test(page)) return false; // page de connexion d'un réseau public
    if (!deja && page.includes(script)) return false;
    const recent = Date.now() - (Number(sessionStorage.getItem(TEMOIN)) || 0) < 60000;
    if (recent && !bouton) return false;
    sessionStorage.setItem(TEMOIN, String(Date.now()));
    return true;
  } catch { return false; } // pas de réseau, ou témoin impossible à garder
}

/**
 * Charge un morceau de code, une seule fois ; rejette s'il ne vient pas. encore : la personne redemande la chose (adresse,
 * page rouverte), un échec est retenté ; bouton : elle a touché « Réessayer ».
 */
export function chargerMorceau(cle, importer, { encore = false, bouton = false } = {}) {
  if (!demandes.has(cle) || ((encore || bouton) && echecs.has(cle))) {
    const deja = echecs.delete(cle);
    demandes.set(cle, importer().catch(async (err) => {
      if (await aRecharger(deja, bouton)) { location.reload(); await new Promise(() => {}); }
      echecs.add(cle);
      throw err;
    }));
  }
  return demandes.get(cle);
}
