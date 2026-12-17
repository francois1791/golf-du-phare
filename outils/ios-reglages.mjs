// Réglages de l'app iPhone que Capacitor ne pose pas tout seul (Info.plist) :
// la phrase affichée quand l'iPhone demande l'accès à la position, et la barre d'état en encre sur papier.
import fs from 'node:fs';
import path from 'node:path';

const racine = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const plist = path.join(racine, 'ios', 'App', 'App', 'Info.plist');
if (!fs.existsSync(plist)) { console.log("Pas encore de projet iPhone : lancer d'abord « npx cap add ios »."); process.exit(0); }
let s = fs.readFileSync(plist, 'utf8');
const cles = {
  NSLocationWhenInUseUsageDescription: '<string>Tee Line utilise votre position pendant la partie pour mesurer les distances et noter vos coups.</string>',
  UIStatusBarStyle: '<string>UIStatusBarStyleDarkContent</string>',
  UIViewControllerBasedStatusBarAppearance: '<false/>',
};
let n = 0;
for (const [cle, val] of Object.entries(cles)) {
  if (s.includes(`<key>${cle}</key>`)) continue;
  s = s.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${cle}</key>\n\t${val}\n</dict>\n</plist>\n`);
  n++;
}
fs.writeFileSync(plist, s);
console.log(n ? `Info.plist : ${n} réglage(s) ajouté(s).` : 'Info.plist : déjà à jour.');
