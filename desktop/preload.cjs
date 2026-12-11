// Signale à la page qu'elle tourne dans l'app pour ordinateur (comme window.Capacitor dans l'APK Android) :
// pas de lien de téléchargement, pas de service worker du catalogue (les fichiers sont déjà dans l'app).
const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('catalogueDesktop', true);
