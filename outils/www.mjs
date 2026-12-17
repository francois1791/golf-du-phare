// Prépare le dossier www/ que Capacitor met dans l'app iPhone : exactement les fichiers que l'app web garde
// pour jouer sans réseau (la liste FILES de sw.js, qui reste la seule liste à tenir à jour). Le service worker
// lui-même n'y va pas : dans l'app iPhone, les fichiers sont déjà dans le téléphone.
import fs from 'node:fs';
import path from 'node:path';

const racine = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const sw = fs.readFileSync(path.join(racine, 'sw.js'), 'utf8');
const liste = nom => {
  const m = sw.match(new RegExp(`const ${nom}=\\[([^\\]]*)\\]`));
  if (!m) throw new Error(`liste ${nom} introuvable dans sw.js`);
  return m[1].split(',').map(s => s.trim()).filter(Boolean);
};
const polices = liste('FONTS').map(s => `fonts/${s.replace(/'/g, '')}.woff2`);
const fichiers = liste('FILES').flatMap(s => s === '...FONTS' ? polices : [s.replace(/'/g, '')]).filter(f => f !== './');
const www = path.join(racine, 'www');
fs.rmSync(www, { recursive: true, force: true });
for (const f of [...fichiers, 'icon-512.png']) {
  const de = path.join(racine, f), vers = path.join(www, f);
  if (!fs.existsSync(de)) throw new Error(`fichier absent : ${f}`);
  fs.mkdirSync(path.dirname(vers), { recursive: true });
  fs.copyFileSync(de, vers);
}
console.log(`www/ prêt : ${fichiers.length + 1} fichiers.`);
