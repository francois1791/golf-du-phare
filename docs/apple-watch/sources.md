# Sources

Pages lues le 19 décembre 2026 pour préparer ce plan. Dans les autres fichiers, on les cite par leur code entre crochets, par exemple [S3].
Une affirmation sans code est soit une observation du dépôt, soit marquée **À VÉRIFIER**.

## Documentation Apple (developer.apple.com)

| Code | Page | Ce qu'on en retient |
|---|---|---|
| S1 | [CMBatchedSensorManager](https://developer.apple.com/documentation/coremotion/cmbatchedsensormanager) | Disponible à partir de watchOS 10. Méthodes `isAccelerometerSupported`, `isDeviceMotionSupported`, flux `deviceMotionUpdates()` et `accelerometerUpdates()`. |
| S2 | [WWDC23 « What's new in Core Motion »](https://developer.apple.com/videos/play/wwdc2023/10179) | Accéléromètre à 800 Hz et mouvement de l'appareil à 200 Hz, livrés par paquets d'une seconde. Il faut une séance d'entraînement HealthKit active. Matériel : Apple Watch Series 8 et Ultra (et plus récentes). Exemple donné : détection d'un swing de batte (début du swing par la rotation, impact par l'accéléromètre). |
| S3 | [Enabling the double-tap gesture](https://developer.apple.com/documentation/watchos-apps/enabling-double-tap) | Double tap sur Series 9 et Ultra 2 (et plus récentes). Depuis watchOS 11, `.handGestureShortcut(.primaryAction)` sur un bouton. Une seule action principale par écran. Marche aussi dans les widgets et les Live Activities de la Smart Stack, « y compris les Live Activities venues d'iOS ». Le bouton doit être à l'écran. |
| S4 | [WWDC24 « Bring your Live Activity to Apple Watch »](https://developer.apple.com/videos/play/wwdc2024/10068) | iOS 18 + watchOS 11 : la Live Activity de l'iPhone apparaît seule dans la Smart Stack de la montre, même sans appli montre. Vue dédiée avec `.supplementalActivityFamilies([.small])`. Mises à jour synchronisées sans code. Toucher ouvre une vue plein écran avec « ouvrir sur l'iPhone » ; avec une appli montre, on peut lancer celle-ci. |
| S5 | [Running workout sessions](https://developer.apple.com/documentation/healthkit/running-workout-sessions) | Une séance active garde l'appli montre en marche en arrière-plan pendant toute la séance, avec capteurs, vibrations et son. Mode d'arrière-plan « Workout processing » obligatoire. Trop de calcul en arrière-plan = l'appli peut être suspendue. Reprise après plantage : `recoverActiveWorkoutSession`. |
| S6 | [HKWorkoutActivityType.golf](https://developer.apple.com/documentation/healthkit/hkworkoutactivitytype/golf) | Type « golf » disponible (iOS 8, watchOS 2 et plus). |
| S7 | [Responding to the Action button on Apple Watch Ultra](https://developer.apple.com/documentation/appintents/actionbuttonarticle) | `StartWorkoutIntent` : le bouton Action démarre la séance de l'appli. Pendant la séance, un 2e appui lance « l'action suivante » donnée par l'appli. Bouton Action + bouton latéral = pause / reprise. |
| S8 | [WCSession (WatchConnectivity)](https://developer.apple.com/documentation/watchconnectivity/wcsession) | `sendMessage` (immédiat, l'autre appareil doit être joignable), `updateApplicationContext` (seulement le dernier état), `transferUserInfo` (file d'attente, livrée même si l'appli est fermée), `transferFile` (fichiers). Envoyer seulement ce qui a changé : chaque transfert coûte de la batterie. |
| S9 | [WWDC25 « What's new in watchOS 26 »](https://developer.apple.com/videos/play/wwdc2025/334) | Contrôles (Centre de contrôle, Smart Stack, bouton Action de l'Ultra), y compris ceux de l'appli iPhone. Widgets « pertinents » (RelevanceKit) proposés selon le lieu, l'heure, etc. Widgets mis à jour par push. Montres Series 9+ et Ultra 2 en arm64. |
| S10 | [Displaying live data with Live Activities](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities) | Durée maximale 8 h (+ 4 h sur l'écran verrouillé). Données ≤ 4 Ko. Une Live Activity ne peut ni aller sur le réseau ni recevoir la position. Démarrage depuis l'appli au premier plan (ou par une App Intent `LiveActivityIntent`). Code dans une extension de widget, clé `NSSupportsLiveActivities`. |
| S11 | [HealthKit : Protecting user privacy](https://developer.apple.com/documentation/healthkit/protecting-user-privacy) | Accord séparé par type de donnée. Pas de publicité ni de revente. Pas de partage à un tiers sans accord explicite. Politique de confidentialité obligatoire. |
| S12 | [What's new in watchOS 27](https://developer.apple.com/watchos/whats-new) | watchOS 27 (bêta au moment de la page) : zones cardiaques d'entraînement dans HealthKit, Foundation Models sur la montre. Rien de spécifique au golf. |

## Capacitor et plugins

| Code | Page | Ce qu'on en retient |
|---|---|---|
| S13 | [Capacitor 8 : code iOS maison](https://capacitorjs.com/docs/v8/ios/custom-code) | Un plugin local dans la cible App : classe Swift `CAPPlugin` + `CAPBridgedPlugin`, enregistrée dans un contrôleur de vue maison (`registerPluginInstance`). Pas besoin de paquet npm. |
| S14 | [@capgo/capacitor-watch](https://capgo.app/docs/plugins/watch/) | Pont WatchConnectivity côté iPhone : `sendMessage`, `updateApplicationContext`, `transferUserInfo`. Version de Capacitor et licence non indiquées : **À VÉRIFIER**. |
| S15 | [@capgo/capacitor-live-activities](https://capgo.app/docs/plugins/live-activities/) | Live Activities pilotées depuis JavaScript avec des mises en page JSON. iOS 16.1+. Licence et compatibilité Capacitor 8 : **À VÉRIFIER**. |
| S16 | [@capacitor/watch](https://capacitorjs.com/docs/apis/watch) | Plugin officiel « expérimental, sans support » ; interface montre limitée à du texte et des boutons. Écarté. |

## Règles de golf

| Code | Page | Ce qu'on en retient |
|---|---|---|
| S17 | [R&A, Règle 4](https://www.randa.org/sw/rog/the-rules-of-golf/rule-4) | 4.3a(1) : distances et direction autorisées ; dénivelé interdit ; pas de conseil de club ni de ligne de jeu. 4.3a(3) : interdit de traiter les données de la partie en cours (ex. conseil de club tiré des distances du jour) ; enregistrer pour plus tard est permis ; utiliser des données physiologiques pendant la partie n'est pas permis. Un comité peut interdire les appareils de mesure (règle locale G-5). |

## Matériel (pages produit et presse)

| Code | Page | Ce qu'on en retient |
|---|---|---|
| S18 | [Apple Watch Ultra 4, caractéristiques](https://www.apple.com/apple-watch-ultra-4/specs/) | GPS double fréquence (GPS, Galileo, QZSS, BeiDou). Altimètre toujours actif, boussole, accéléromètre « high-g ». Autonomie : 50 h, 18 h en suivi d'entraînement, 25 h en mode étendu. Double tap et « wrist flick ». Puce S11. |
| S19 | [TechRepublic, Series 12 contre Ultra 4](https://www.techrepublic.com/article/news-apple-watch-series-12-ultra-4/) (presse) | Series 12 : GPS L1 simple fréquence, 24 h, 10 h en entraînement extérieur. Ultra 4 : double fréquence, 50 h, 18 h. Sorties le 18 septembre 2026. |
| S20 | [the5krunner, watchOS 27](https://the5krunner.com/2026/06/08/watchos-27-features-compatibility/) (presse) | watchOS 27 : Series 9, 10, 11, Ultra 2, Ultra 3, SE 3 (et les modèles 2026). |
| S21 | [MacRumors, geste « wrist flick »](https://www.macrumors.com/2025/07/17/new-apple-watch-gesture-watchos-26-newer-models/) (presse) | Wrist flick : mêmes montres que le double tap. Aucune API pour les développeurs trouvée : **À VÉRIFIER**. |

## Concurrents

| Code | Page | Ce qu'on en retient |
|---|---|---|
| S22 | [Golfshot : Auto Shot Tracking](https://shotzoom.zendesk.com/hc/en-us/articles/360063182313-How-do-I-set-up-the-Auto-Shot-Tracking-feature-for-my-Apple-Watch) | Montre au poignet « directeur » (lead wrist), modèle « SwingML » téléchargé, Series 4 ou plus. GPS d'arrière-plan « toujours » conseillé. |
| S23 | [Arccos Air](https://www.arccosgolf.com/pages/arccos-air) | Boîtier de poche : gyroscopes, accéléromètres et GPS, détection en arrière-plan sans téléphone. 2 parties par charge. Sa façon de déduire le club n'est pas décrite sur la page : **À VÉRIFIER**. |
