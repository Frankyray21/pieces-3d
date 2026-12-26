// Sons de la foreuse, synthétisés dans le navigateur (Web Audio), sans fichier son.
//   - groupe de pompage électrique 60 HP (P334) : bourdonnement à 60 Hz et harmoniques, pompes à pistons ;
//   - circuit hydraulique : sifflement selon le débit demandé aux pompes ;
//   - surpresseur 75 HP entraîné par courroies (P416) et air de forage : grondement et souffle ;
//   - translation au panneau ERIS : groupe de pompage électrique et sifflement hydraulique (le débit de translation entre
//     dans le débit demandé aux pompes). Pas de diesel : la translation au panneau ERIS exige le dévidoir de câble actif
//     (p. 137) et se fait en mode électrique HT (p. 251) ; le diesel est arrêté avant de raccorder le câble (p. 169) ;
//   - alarme de déplacement : elle retentit tant que la machine se déplace depuis le panneau ERIS (p. 30) ;
//   - forage : frappe du marteau fond-de-trou, rotation de la tête ;
//   - incendie (feu.js) : ronflement et crépitement des flammes, souffle de la poudre des extincteurs ;
//   - avertisseur sonore (Horn), alarme de la console, chocs (tiges, arrêt d'urgence, paroi).
// Le son démarre au premier geste (règle des navigateurs). maj(etat, dt) à chaque image ; evt(nom) ponctuel.

const CLE = 'du-sim-son';
const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;

export function creerSons() {
  let ctx = null, maitre = null;
  let muet = false;
  try { muet = localStorage.getItem(CLE) === '0'; } catch (e) { /* rien */ }
  const voies = {};
  let tFrappe = 0, tAlarme = 0, tDeplacement = 0, tCrepite = 0;

  function bruit(sec = 2) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
    const d = b.getChannelData(0);
    let x = 0;
    for (let i = 0; i < d.length; i++) { x = 0.97 * x + 0.03 * (Math.random() * 2 - 1); d[i] = (Math.random() * 2 - 1) * 0.6 + x * 3; }
    return b;
  }
  function source(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  function gain(v = 0) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function filtre(type, f, q = 1) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function osc(type, f) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }

  function construire() {
    if (ctx || !AC) return;
    ctx = new AC();
    maitre = gain(muet ? 0 : 0.8);
    const comp = ctx.createDynamicsCompressor();
    maitre.connect(comp).connect(ctx.destination);
    const nb = bruit();

    // groupe de pompage : 60 Hz + harmoniques
    const gPompe = gain(0);
    const o1 = osc('sawtooth', 60), o2 = osc('sine', 120), o3 = osc('sine', 360);
    const fP = filtre('lowpass', 700, 0.7);
    [o1, o2, o3].forEach((o) => o.connect(fP));
    fP.connect(gPompe).connect(maitre);
    voies.pompe = { g: gPompe, o: [o1, o2, o3] };

    // sifflement hydraulique
    const gHyd = gain(0);
    const sH = source(nb), fH = filtre('bandpass', 1400, 6);
    sH.connect(fH).connect(gHyd).connect(maitre);
    voies.hyd = { g: gHyd, f: fH };

    // surpresseur (courroies, pistons) et air
    const gComp = gain(0);
    const oc = osc('square', 23), fc = filtre('lowpass', 180, 1);
    oc.connect(fc).connect(gComp).connect(maitre);
    const gAir = gain(0), sA = source(nb), fA = filtre('highpass', 2500, 0.5);
    sA.connect(fA).connect(gAir).connect(maitre);
    voies.comp = { g: gComp }; voies.air = { g: gAir };

    // rotation de la tête
    const gRot = gain(0), orot = osc('triangle', 180), frot = filtre('bandpass', 400, 3);
    orot.connect(frot).connect(gRot).connect(maitre);
    voies.rot = { g: gRot, o: orot };

    // avertisseur
    const gK = gain(0), ok1 = osc('square', 415), ok2 = osc('square', 520), fk = filtre('lowpass', 2400, 0.8);
    ok1.connect(fk); ok2.connect(fk); fk.connect(gK).connect(maitre);
    voies.klaxon = { g: gK };

    // incendie : ronflement des flammes, souffle de la poudre
    const voixBruit = (f) => { const g = gain(0); source(nb).connect(f).connect(g).connect(maitre); return { g }; };
    voies.feu = voixBruit(filtre('lowpass', 420, 0.8));
    voies.poudre = voixBruit(filtre('bandpass', 3200, 0.6));
    voies.nb = nb;
  }

  const lisse = (p, v, k = 0.08) => p.setTargetAtTime(v, ctx.currentTime, k);

  /** Coup bref filtré (frappe, choc). */
  function coup(f = 900, dur = 0.06, vol = 0.4, q = 2) {
    if (!ctx || muet) return;
    const s = ctx.createBufferSource(); s.buffer = voies.nb;
    const fl = filtre('bandpass', f, q), g = gain(0);
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(fl).connect(g).connect(maitre);
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  function bip(f = 2400, dur = 0.12, vol = 0.12) {
    if (!ctx || muet) return;
    const o = ctx.createOscillator(), g = gain(0);
    o.type = 'square'; o.frequency.value = f;
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(vol, t0); g.gain.setValueAtTime(0, t0 + dur);
    o.connect(g).connect(maitre); o.start(t0); o.stop(t0 + dur + 0.02);
  }

  /** etat : { pompe, debit (m³/s), compresseur, air, rpm, frappe (vrai pendant le forage), klaxon, alarme,
   *  deplacement (vrai tant que la machine se déplace depuis le panneau ERIS), feu (force des flammes, 0 à 1), poudre } */
  function maj(e, dt) {
    if (!ctx) return;
    const v = voies;
    lisse(v.pompe.g.gain, e.pompe ? 0.05 + Math.min(0.05, e.debit * 30) : 0, 0.4);
    v.pompe.o[0].frequency.setTargetAtTime(e.pompe ? 59 - Math.min(2, e.debit * 600) : 50, ctx.currentTime, 0.3);
    lisse(v.hyd.g.gain, e.pompe ? Math.min(0.08, e.debit * 45) : 0, 0.1);
    v.hyd.f.frequency.setTargetAtTime(1100 + Math.min(900, e.debit * 4e5), ctx.currentTime, 0.1);
    lisse(v.comp.g.gain, e.compresseur ? 0.05 : 0, 0.6);
    lisse(v.air.g.gain, e.air ? 0.035 : 0, 0.3);
    const rpm = Math.abs(e.rpm || 0);
    lisse(v.rot.g.gain, rpm > 1 ? 0.035 : 0, 0.15);
    v.rot.o.frequency.setTargetAtTime(120 + rpm * 2.2, ctx.currentTime, 0.2);
    lisse(v.klaxon.g.gain, e.klaxon ? 0.09 : 0, 0.02);
    lisse(v.feu.g.gain, (e.feu || 0) * 0.3, 0.5);
    lisse(v.poudre.g.gain, e.poudre ? 0.16 : 0, 0.15);
    if (e.feu) {
      // crépitement : petits claquements secs, au hasard
      tCrepite -= dt;
      if (tCrepite <= 0) { coup(1800 + Math.random() * 3200, 0.012 + Math.random() * 0.03, 0.12 + 0.3 * e.feu * Math.random(), 2); tCrepite = 0.03 + Math.random() * 0.22; }
    }
    // marteau fond-de-trou : environ 25 coups par seconde à l'air de forage
    if (e.frappe) {
      tFrappe -= dt;
      while (tFrappe <= 0) { coup(700 + Math.random() * 300, 0.035, 0.22, 3); tFrappe += 0.04; }
    }
    if (e.alarme) {
      tAlarme -= dt;
      if (tAlarme <= 0) { bip(2400, 0.15); tAlarme = 0.6; }
    }
    // alarme de déplacement (p. 30) : bip de 0,5 s toutes les secondes, seulement pendant le déplacement ; à l'arrêt,
    // elle se tait et le prochain départ sonne aussitôt
    if (e.deplacement) {
      tDeplacement -= dt;
      if (tDeplacement <= 0) { bip(1100, 0.5, 0.06); tDeplacement = 1; }
    } else tDeplacement = 0;
  }

  function evt(nom) {
    if (!ctx || muet) return;
    if (nom === 'clic') coup(3500, 0.02, 0.15, 1);
    if (nom === 'estop') { coup(160, 0.25, 0.6, 1); coup(900, 0.05, 0.3, 2); }
    if (nom === 'tige') { coup(1250, 0.4, 0.25, 18); coup(2110, 0.3, 0.12, 22); }
    if (nom === 'collision') coup(90, 0.4, 0.8, 0.7);
    // piston cannelé qui s'enclenche dans les cannelures de la tige (p. 205, étape 6 : « un déclic se fait entendre »)
    if (nom === 'declic') { coup(4200, 0.015, 0.3, 4); setTimeout(() => coup(3600, 0.02, 0.22, 4), 70); }
    if (nom === 'reussi') { bip(880, 0.12, 0.08); setTimeout(() => bip(1320, 0.2, 0.08), 140); }
    if (nom === 'faute') bip(330, 0.25, 0.1);
  }

  return {
    auPremierGeste() {
      const go = () => { construire(); ctx?.resume?.(); };
      window.addEventListener('pointerdown', go, { once: false });
      window.addEventListener('keydown', go, { once: false });
    },
    maj, evt,
    muet: () => muet,
    /** Onglet caché (on) : le contexte audio est suspendu, sinon klaxon, moteur et rotation garderaient leur dernier
     * gain. Au retour, il reprend ; si le navigateur refuse sans geste, le prochain geste le reprend (auPremierGeste). */
    pause(on) {
      if (!ctx) return;
      try { const r = on ? ctx.suspend() : ctx.resume(); r?.catch?.(() => {}); } catch (e) { /* rien */ }
    },
    basculer() {
      muet = !muet;
      try { localStorage.setItem(CLE, muet ? '0' : '1'); } catch (e) { /* rien */ }
      if (maitre) maitre.gain.setTargetAtTime(muet ? 0 : 0.8, ctx.currentTime, 0.05);
      return muet;
    },
  };
}
