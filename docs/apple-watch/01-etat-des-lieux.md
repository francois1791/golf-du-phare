# 01 · État des lieux : ce qui existe et ce qu'on réutilise

Lu sur `main` le 19 décembre 2026 (dernier commit f14aa24, accueil « Trois lignes », sw v34).

## En deux phrases

Tee Line est une web app écrite à la main (HTML, CSS, JavaScript, Three.js), sans framework ni étape de build, servie par GitHub Pages sur teeline.eu, et emballée dans une appli iPhone par Capacitor 8. Il n'y a encore **aucun code natif à nous** dans `ios/` : seulement le projet Xcode généré par Capacitor.

## Ce qu'on a trouvé

| Sujet | Où | Ce qu'il y a | Réutilisable pour la montre ? |
|---|---|---|---|
| App principale | `index.html`, `*.js` à la racine | L'app servie sur teeline.eu. | Indirectement (voir lignes suivantes). |
| Canal d'essai | `beta/` | La version qu'on prépare ; `beta/bascule.py` la copie à la racine. | Les changements côté web (pont vers la montre) passeront d'abord par `beta/`. |
| GPS | `beta/index.html`, fonction `startGps()` | `navigator.geolocation.watchPosition` avec haute précision. Filtres utiles : point ignoré si précision > 500 m (« Position exacte » coupée), point moins précis juste après le réveil ignoré 10 s, dernière position gardée si le signal se perd. | **Oui, les règles.** À réécrire en Swift avec `CLLocationManager` sur la montre. |
| Conversion GPS → carte | `beta/index.html` : `toLocal(lon,lat)` et `toLL(x,z)` | `x = (lon − lon0) × mx`, `z = −(lat − lat0) × my`. Plan local en mètres centré sur le golf (`proj` dans chaque fichier de parcours). | **Oui, telle quelle.** Même formule en Swift, mêmes nombres. |
| Données des parcours | `data.json` (Phare), `data-ilbarritz.json`, `data-chiberta.json`, `data-imperatrice.json` | Clés `proj`, `dem` (relief), `areas` (polygones : green, bunker, water, fairway…), `lines`, `holes` (n, par, hcp, longueurs par couleur, ligne de jeu `p`), `pins`, `tees`. De 531 Ko à 1,4 Mo chacun. | **Oui, mais allégées.** Le prototype `spikes/apple-watch/pack/` en tire un pack de 6 à 20 Ko (2 à 5,5 Ko compressé). Voir [04-donnees.md](04-donnees.md). |
| Relief LiDAR | `lidar/phare/` (Phare seulement) | `greenbook.json` (pentes des greens), `dem_mesh.f32`, courbes de niveau. | Plus tard (pente du green). Pas pour la v1 montre. |
| Corrections des départs et drapeaux | `vip.js`, table `surcharges` (Supabase) | Les contributeurs VIP déplacent départs et drapeaux ; l'app applique ces corrections à l'ouverture. | **Oui.** Le pack montre doit être fabriqué **après** l'application des corrections. D'où l'idée de le fabriquer dans l'app web (voir 04). |
| Modèle d'un coup | `beta/index.html` : `G.shots[n]` | `[x, z, genre, club, horodatage]` ; genre `''` coup, `p` pénalité, `x` perdu, `d` drop, `q`/`v` balles d'origine et provisoire. | **Oui.** Le coup montre ajoute seulement la source (auto ou manuel) et la confiance. |
| Envoi des parties | `beta/parties.js` : `ranger(partie, coups)` puis `envoyer()` | File d'attente dans le téléphone, envoi au retour du réseau, appel `enregistrer_partie(p, c)` sur Supabase. | **Oui, c'est la clé.** Si la montre produit une partie au même format que `build()` (index.html), l'iPhone n'a qu'à appeler `ranger()` : rien à changer côté serveur pour une v1. |
| Format serveur | `supabase/schema.sql` + `supabase/migrations/` | Tables `parties` et `coups` (trou, numero, genre, lat, lon, club, metres, joue_le). Garde-fous : 600 coups max, partie ≤ 4 000 octets. Principe écrit : « aucune trace GPS continue » sur le serveur. | **Oui.** On garde le principe : la trace complète reste dans Santé, sur l'appareil. Colonnes à ajouter : voir les migrations proposées dans [04-donnees.md](04-donnees.md). |
| Distances moyennes par club | `beta/clubs.js` (`tee.clubs.moy` dans le téléphone) | Moyennes du joueur par club. | **Oui** pour deviner le club d'après la distance (voir 05). |
| Statistiques | `beta/statistiques.js` | Fairways, greens, putts déduits des positions des coups et des polygones. | **Oui.** Les coups de la montre alimenteront les mêmes stats sans rien changer. |
| Capacitor | `capacitor.config.json`, `package.json`, `outils/www.mjs`, `outils/ios-reglages.mjs` | `appId` fr.fls.teeline, `webDir` www. `www.mjs` copie les fichiers listés dans `sw.js`. `ios-reglages.mjs` ajoute la phrase d'accès à la position dans Info.plist. | **Oui.** On ajoute un plugin local et des cibles Xcode sans toucher à ce mécanisme. |
| Projet Xcode | `ios/App/` | Cible App seulement, Capacitor par Swift Package Manager (`CapApp-SPM`, « DO NOT MODIFY »), iOS 15 minimum dans ce paquet. Pas de widget, pas d'appli montre, pas d'App Group. | Base de départ : on y ajoute les cibles (voir [08-structure.md](08-structure.md)). |
| Contrôle du cache | `.github/workflows/version-cache.yml` | Toute PR qui change un fichier hors `supabase/`, `.github/`, `README` et `*.md` doit monter la version de `sw.js`. | **Attention** : les futurs fichiers Swift (et les prototypes de `spikes/`) déclencheront ce contrôle. Il faudra élargir la liste des exceptions (`ios/`, `natif/`, `spikes/`, `docs/`). C'est un changement de `.github/` : proposé ici, pas fait. |
| Confidentialité | `confidentialite.html` | Page à jour du 17 décembre (position, comptes). | À compléter pour Santé, capteurs et montre (voir 09). |

## Petites remarques en passant

- `ios/App/App/Info.plist` contient `UIViewControllerBasedStatusBarAppearance` à `true`, alors que `outils/ios-reglages.mjs` veut `false` (le script n'ajoute la clé que si elle manque). Sans lien avec la montre, signalé pour plus tard.
- Pas de départs noirs dans `tees` du Phare alors que `holes[].dist` en a : le pack montre ne les propose pas.
- Chiberta, trou 5 : aucun green trouvé à moins de 40 m du drapeau dans les polygones. La montre n'y affichera que la distance au drapeau. À corriger dans les données.
- Pas de `README` ni de `CLAUDE.md` dédié au natif : ce plan en tient lieu.

## Ce qu'on garde tel quel (règles du projet)

- L'iPhone reste en web + Capacitor. La montre ne sait pas faire tourner du code web : son appli sera en **Swift / SwiftUI** (langage et outil d'interface d'Apple). Les widgets, les complications et les Live Activities aussi : Apple les impose en SwiftUI dans une « extension de widget » [S10].
- Pas de build côté web : le pont vers le natif se fait par `window.Capacitor` (injecté par Capacitor dans l'app iPhone), sans `import` npm. Le comportement exact sans bundler est **À VÉRIFIER** dans le spike S1.
- Données terrain IGN + OSM, pas de Mapbox.
