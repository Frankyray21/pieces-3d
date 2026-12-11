// App pour ordinateur « Catalogue équipement 3D » (Windows, Mac, Linux), construite par .github/workflows/desktop.yml.
// Elle sert le contenu de www/ (scripts/desktop-www.mjs : catalogue des équipements de la vitrine, Simulateur DU et
// page Simulation) par l'adresse app://catalogue/, sans réseau. Un fichier absent de l'app (équipement hors vitrine)
// est demandé au site en ligne quand il y a du réseau. Les liens vers d'autres sites s'ouvrent dans le navigateur.
const { app, BrowserWindow, protocol, net, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');

const WWW = path.join(__dirname, 'www');
const SITE = 'https://frankyray21.github.io/pieces-3d';
const ACCUEIL = 'app://catalogue/index.html';

protocol.registerSchemesAsPrivileged([{
  scheme: 'app',
  privileges: { standard: true, secure: true, supportFetchAPI: true, allowServiceWorkers: true, stream: true, corsEnabled: true },
}]);

async function servir(requete) {
  const url = new URL(requete.url);
  let chemin = decodeURIComponent(url.pathname);
  if (chemin.endsWith('/')) chemin += 'index.html';
  const fichier = path.normalize(path.join(WWW, chemin));
  if (!fichier.startsWith(WWW + path.sep)) return new Response('Interdit', { status: 403 });
  if (fs.existsSync(fichier) && fs.statSync(fichier).isFile()) return net.fetch(pathToFileURL(fichier).toString());
  try {
    return await net.fetch(SITE + chemin + url.search);
  } catch {
    return new Response('Absent de l’app et pas de réseau', { status: 404 });
  }
}

function fenetre() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    title: 'Catalogue équipement 3D',
    backgroundColor: '#0e1013',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'www/simulateur-du/icone-512.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs') },
  });
  const externe = (u) => !u.startsWith('app://');
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (externe(url)) { shell.openExternal(url); return { action: 'deny' }; }
    return { action: 'allow' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (externe(url)) { e.preventDefault(); shell.openExternal(url); }
  });
  win.loadURL(ACCUEIL);
}

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.whenReady().then(() => {
  protocol.handle('app', servir);
  fenetre();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) fenetre(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
