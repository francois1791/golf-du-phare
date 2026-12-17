# Tee Line sur iPhone (Capacitor)

L'app iPhone emballe l'app web telle quelle : HTML, CSS, JavaScript et Three.js, toujours sans framework ni étape de build. Capacitor met ces fichiers dans une vraie app iPhone. Le dossier `ios/` contient le projet Xcode.

## Une seule fois, sur le Mac

1. Installer **Xcode** depuis le Mac App Store, l'ouvrir une fois et accepter ce qu'il propose (licence, composants iOS).
2. Installer **Node.js** 22 ou plus récent (nodejs.org).
3. Dans le Terminal :

   ```
   git clone https://github.com/francois1791/teeline.git
   cd teeline
   npm install
   ```

## Essayer l'app sur l'iPhone

1. Dans le Terminal, dans le dossier `teeline` :

   ```
   npm run ios
   ```

   Cette commande prépare les fichiers de l'app, les copie dans le projet iPhone, puis ouvre Xcode.
2. Dans Xcode, à gauche, cliquer sur **App** (l'icône bleue), puis sur l'onglet **Signing & Capabilities**. Dans **Team**, choisir son identifiant Apple. Sans compte développeur payant, « Personal Team » suffit pour essayer : l'app reste 7 jours sur l'iPhone.
3. Brancher l'iPhone, le choisir en haut de la fenêtre Xcode, puis appuyer sur **▶**.
4. La première fois, sur l'iPhone :
   - activer le **Mode développeur** (Réglages, Confidentialité et sécurité, Mode développeur) ;
   - faire confiance au développeur (Réglages, Général, VPN et gestion de l'appareil).

Si le dossier a été copié sous son ancien nom (`golf-du-phare`), il marche toujours : GitHub fait suivre.

**Après un changement du code :** `git pull`, puis `npm run ios`, puis **▶** dans Xcode.

## À savoir

- `www/` n'est qu'une copie des fichiers de l'app, refaite à chaque `npm run ios`. La liste des fichiers vient de `sw.js` (`FILES`), seule liste à tenir à jour.
- **Connexion :** la connexion par code email marche dans l'app iPhone. Face ID (les clés d'accès) est lié à l'adresse du site : le bouton est caché dans l'app iPhone. Pour le rallumer, il faudra un nom de domaine à nous.
- **Identifiant de l'app :** `fr.fls.teeline` (choisi le 17 décembre). Il devient définitif dès que la fiche App Store est créée.
- **Icône :** l'icône actuelle est agrandie depuis la version 512 px. Pour l'App Store, il faudra un original en 1024 px.
- **Jeu à plusieurs :** il reste dans la branche `multijoueur`.
