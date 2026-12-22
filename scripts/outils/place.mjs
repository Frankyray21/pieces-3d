// Files d'attente communes aux outils lourds (rendus, audits) : au plus n à la fois sur la machine, tous agents confondus.
import { mkdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

/** Attend une place dans la file « nom » et la rend à la fin du programme. */
export async function place(nom, n = 4, perime = 400e3) {
  for (;;) {
    for (let i = 1; i <= n; i++) {
      const d = `/tmp/${nom}-place-${i}`;
      try {
        if (existsSync(d) && Date.now() - statSync(d).mtimeMs > perime) rmSync(d, { recursive: true });
        mkdirSync(d);
        const lacher = () => { try { rmSync(d, { recursive: true }); } catch { /* déjà rendue */ } };
        process.on('exit', lacher);
        for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
        return;
      } catch { /* place prise */ }
    }
    await new Promise((s) => setTimeout(s, 900));
  }
}

/** Playwright déjà installé sur la machine (PW pour l'indiquer). */
export function playwright() {
  const exige = createRequire('/');
  for (const c of [process.env.PW, 'playwright', '/opt/node22/lib/node_modules/playwright', '/usr/lib/node_modules/playwright']) {
    if (!c) continue;
    try { return exige(c); } catch { /* autre endroit */ }
  }
  throw new Error('Playwright introuvable : indiquer son dossier dans PW.');
}
export const OPTIONS = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
