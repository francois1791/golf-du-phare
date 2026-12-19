# 08 · Structure : dossiers, cibles Xcode, identifiants, branches

## Mots

- **Cible Xcode** (« target ») : un produit que Xcode fabrique (l'app iPhone, l'appli montre, une extension). Un projet Xcode peut en avoir plusieurs.
- **Bundle ID** : l'identifiant unique de chaque cible chez Apple. Celui de l'app est fixé : `fr.fls.teeline`. Les autres doivent commencer pareil.
- **Paquet Swift** (Swift Package) : un dossier de code Swift réutilisable par plusieurs cibles, testable seul.

## Arborescence proposée

```
teeline/
├── index.html, *.js, beta/ …         ← web app : inchangée (un futur natif.js seulement)
├── capacitor.config.json             ← inchangé
├── natif/
│   └── TeeCore/                      ← paquet Swift partagé (nouveau)
│       ├── Package.swift
│       ├── Sources/TeeCore/
│       │   ├── Projection.swift      ← toLocal / toLL (même formule que la web app)
│       │   ├── Pack.swift            ← lecture du pack parcours (04, format 1)
│       │   ├── Distances.swift       ← avant / centre / arrière, obstacles
│       │   ├── TrouAuto.swift        ← trou joué deviné par la position
│       │   ├── Partie.swift          ← partie et coups (04, formats 2 et 3)
│       │   └── Messages.swift        ← enveloppe WatchConnectivity (04, format 4)
│       └── Tests/TeeCoreTests/       ← tests sur les 4 vrais parcours (packs du spike)
├── ios/App/
│   ├── App/                          ← cible iPhone existante (Capacitor)
│   │   ├── TeeNatif/                 ← plugin local (nouveau) : TeeNatif.swift, Montre.swift, LiveActivite.swift
│   │   └── MonControleur.swift       ← contrôleur qui enregistre le plugin [S13]
│   ├── TeeLineWidgets/               ← extension iPhone : widgets + Live Activity (nouveau)
│   ├── TeeLineWatch/                 ← appli montre SwiftUI (nouveau)
│   │   ├── Seance.swift              ← séance golf HealthKit
│   │   ├── Gps.swift
│   │   ├── Capteurs.swift            ← CMBatchedSensorManager, tampon circulaire
│   │   ├── Detection/                ← V0 règles, puis modèle Core ML
│   │   ├── Ecrans/                   ← SwiftUI (après choix visuel)
│   │   └── Packs/                    ← les 4 packs livrés avec l'appli
│   ├── TeeLineWatchWidgets/          ← extension montre : complications, Smart Stack, contrôles
│   └── App.xcodeproj                 ← les nouvelles cibles s'y ajoutent
├── docs/apple-watch/                 ← ce plan
└── spikes/apple-watch/               ← prototypes jetables (à supprimer après usage)
```

Pourquoi ces emplacements :
- `npx cap sync ios` réécrit `ios/App/CapApp-SPM/` et copie `www/` ; il **ne touche pas** aux autres dossiers de `ios/App/`. À **VÉRIFIER** dans S1 (lancer `npm run ios` après avoir ajouté les cibles et regarder `git status`).
- `natif/TeeCore` en dehors de `ios/` : on peut le tester sur le Mac sans ouvrir le projet de l'app.
- `outils/www.mjs` et `sw.js` ne bougent pas : la montre n'utilise pas les fichiers web.

## Identifiants

| Cible | Bundle ID | Plateforme minimum (proposition) |
|---|---|---|
| App iPhone (existante) | `fr.fls.teeline` | iOS 18 pour la Live Activity dans la Smart Stack [S4] ; l'app peut rester installable plus bas, la Live Activity s'allume si possible. Valeur actuelle du projet : **À VÉRIFIER** dans Xcode. |
| Extension widgets iPhone | `fr.fls.teeline.widgets` | iOS 18 |
| Appli montre | `fr.fls.teeline.watchkitapp` (nom proposé par Xcode : **À VÉRIFIER**) | watchOS 26 |
| Extension complications | `fr.fls.teeline.watchkitapp.widgets` | watchOS 26 |
| App Group iPhone et montre | `group.fr.fls.teeline` | — |

Même nom d'App Group des deux côtés, mais **deux dossiers distincts** (un sur l'iPhone, un sur la montre).

Capacités à cocher dans Xcode (Signing & Capabilities) :
- App iPhone : App Groups, Push (plus tard, pour les Live Activities par push), clé `NSSupportsLiveActivities` [S10].
- Appli montre : HealthKit, App Groups, Background Modes « Workout processing » [S5], clés `NSHealthShareUsageDescription`, `NSHealthUpdateUsageDescription` [S11], `NSLocationWhenInUseUsageDescription`, `NSMotionUsageDescription` (À VÉRIFIER pour CMBatchedSensorManager).
- Extensions : App Groups.

## Pont JavaScript ↔ natif (sans build)

La web app n'a pas d'étape de build, donc pas d'`import` depuis `@capacitor/core`. Proposition (à confirmer dans S1) :

```js
// natif.js — ne fait rien hors de l'app iPhone
const N = globalThis.Capacitor?.Plugins?.TeeNatif || null;
export const natif = !!N;
export const envoyerPack = (pack) => N?.envoyerPack({ pack });
export const liveDemarrer = (etat) => N?.liveDemarrer(etat);
export const liveMaj = (etat) => N?.liveMaj(etat);
export const liveFin = (etat) => N?.liveFin(etat);
export const ecouterMontre = (f) => N?.addListener('partieMontre', f);
```

Que `Capacitor.Plugins.TeeNatif` soit bien rempli pour un plugin local enregistré par `registerPluginInstance` est **À VÉRIFIER** (la doc montre `registerPlugin('Echo')` [S13]).

## Branches

| Branche | Contenu | Règle |
|---|---|---|
| `plan/apple-watch` | Ce plan (docs + spike du pack) | Jamais fusionnée sans accord ; sert de référence. |
| `watch/s1-live-activity`, `watch/s2-enregistreur`, … | Un spike ou une étape par branche, partie de `main` | Les spikes **ne sont pas fusionnés** : on garde ce qu'on a appris, on jette le code. |
| `watch/e1-…` à `watch/e8-…` | Les vraies étapes | PR vers `main`, relue, fusionnée par François. |

Pour ne pas gêner le travail de François sur l'interface iPhone :
- Aucune étape ne modifie `beta/`, `index.html` ou les modules web **sauf** l'ajout de `natif.js` et de quelques appels, dans une PR à part et petite, faite au moment où François le décide.
- Le projet Xcode (`project.pbxproj`) est le seul fichier partagé « à risque » : une seule branche à la fois le modifie.
- Le contrôle « Version du cache » des PR réclamera un changement de `sw.js` pour tout fichier hors `*.md` : il faudra l'élargir à `ios/`, `natif/`, `spikes/` et `docs/` (changement de `.github/`, à faire dans sa propre PR avec l'accord de François).
- GitHub Pages publie tout le dépôt : `docs/` et `spikes/` seront visibles sur teeline.eu. Rien de secret dedans ; à exclure plus tard si François le souhaite.
