# 02 · Ce que la montre sait faire, et ce qu'on en fait

Mots utiles :
- **Séance d'entraînement** (« workout ») : quand une appli lance une séance HealthKit, la montre la garde en marche tout le temps de la séance, même poignet baissé [S5]. C'est ce qui rend une partie de 4 h 30 possible.
- **API** : la « porte » qu'Apple donne aux développeurs pour utiliser une fonction.
- **Coût batterie** : faible / moyen / fort. Ce sont des estimations ; les vrais chiffres viendront du spike d'autonomie (voir [07-plan-attaque.md](07-plan-attaque.md)). Apple ne publie pas la consommation de chaque capteur.

Montres en vente fin 2026 : Series 12, Ultra 4, SE 3 [S19]. watchOS 27 tourne sur Series 9 et plus récentes, Ultra 2 et plus, SE 3 [S20].
**Hypothèse de cible** : appli montre pour **watchOS 26 minimum** (pour avoir les contrôles et le double tap programmable), avec des fonctions qui s'allument seulement si la montre les a (test au lancement, pas de liste de modèles codée en dur). La liste exacte des montres sous watchOS 26 est **À VÉRIFIER**.

## Tableau

| Capacité | Usage dans Tee Line | API | Modèles et versions minimum | Coût batterie | Verdict |
|---|---|---|---|---|---|
| **Séance « golf » (HealthKit)** | Garder l'appli active 4 h 30 ; partie enregistrée comme séance golf dans Santé ; reprise après plantage. | `HKWorkoutSession`, `HKLiveWorkoutBuilder`, type `.golf` [S5][S6] | Toutes les montres ciblées. Mode d'arrière-plan « Workout processing ». | Moyen (cardio en continu inclus) | **Indispensable.** C'est le socle. |
| **GPS** | Position du joueur, trou détecté, distances avant / centre / arrière, position de chaque coup. | `CLLocationManager` (Core Location) | Toutes. Series : GPS L1. Ultra : double fréquence L1 + L5, plus fiable près des arbres et bâtiments [S18][S19]. Précision en mètres non publiée par Apple : **À VÉRIFIER sur le terrain**. | **Fort** : le poste principal. | **Indispensable.** Réglage fin : précision maximale seulement en marchant, filtre de 2 à 3 m, pause quand le joueur reste immobile (à mesurer). |
| **Capteurs de mouvement haute fréquence** | Détection des coups : swing (rotation à 200 Hz) et impact (accélération à 800 Hz). | `CMBatchedSensorManager` [S1][S2] | watchOS 10+, **Series 8 / Ultra et plus récentes**, séance active obligatoire [S2]. Test `isDeviceMotionSupported` au lancement. | Moyen à fort (inconnu, livraison par paquets d'1 s pensée pour être économe [S2]) | **Oui pour le mode rapide.** Sur les montres plus anciennes : mode manuel seulement. |
| **Capteurs de mouvement classiques** | Repli si pas de haute fréquence : marche ou immobile, poignet levé. | `CMMotionManager` (100 Hz max [S2]) | Toutes | Faible à moyen | Repli seulement. 100 Hz rate l'impact : **pas** de détection auto sur ces montres. |
| **Altimètre** | Dénivelé jusqu'au drapeau (« ça monte de 8 m »). | `CMAltimeter` (pression) | Toutes ; « toujours actif » sur Ultra [S18] | Faible | **Non pour la v1.** Le relief IGN du pack donne déjà le dénivelé, sans capteur. Et le dénivelé est **interdit en compétition** [S17] : masqué en mode compétition. |
| **Boussole** | Orienter une mini-carte du trou vers où regarde le joueur. | `CLLocationManager` cap (heading) | Toutes sauf certaines anciennes : **À VÉRIFIER** | Moyen si continu | **Non par défaut.** Le haut de l'écran = le drapeau, comme l'appli iPhone. |
| **Fréquence cardiaque** | Après la partie : cardio par trou (sert à expliquer un trou raté ?). Pendant : rien d'affiché. | Fournie par la séance (`HKLiveWorkoutBuilder`) [S5] | Toutes | Inclus dans la séance | **Oui, enregistrée, montrée après la partie seulement.** Utiliser une donnée physiologique pendant la partie n'est pas permis en compétition [S17]. |
| **Retour haptique** (vibrations) | « Coup détecté », « nouveau trou », « envoi réussi ». | `WKInterfaceDevice.play(_:)` (types de vibration WatchKit) | Toutes. En arrière-plan, permis pendant une séance [S5]. | Faible | **Oui.** 3 vibrations distinctes au plus (voir 06). |
| **Couronne Digitale** | Corriger un club, un nombre de putts, faire défiler les obstacles. | SwiftUI `digitalCrownRotation` | Toutes | Faible | **Oui.** |
| **Double tap** (pouce + index) | Confirmer un coup détecté sans toucher l'écran (gant, main sale). | `.handGestureShortcut(.primaryAction)` [S3] | **Series 9 / Ultra 2 et plus récentes, watchOS 11+** [S3] | Faible | **Oui.** Marche aussi dans la Live Activity et les widgets de la Smart Stack [S3]. |
| **Wrist flick** (rotation du poignet) | Fermer une alerte. | Aucune API publique trouvée [S21] | Mêmes montres que le double tap [S21] | — | **Non** (À VÉRIFIER plus tard). |
| **Bouton Action (Ultra)** | 1er appui : démarre une partie. Pendant : « coup manuel » (ajouter un coup oublié). Action + latéral : pause. | `StartWorkoutIntent`, intention donnée comme « action suivante », `PauseWorkoutIntent` [S7] | Ultra seulement | Nul | **Oui.** Gratuit et très « mode rapide ». |
| **Écran toujours allumé** | Distance au centre lisible sans lever le poignet. | SwiftUI `isLuminanceReduced` [S4] ; `TimelineView` | Series 5+ sauf SE : **À VÉRIFIER** pour SE 3 | Moyen si on rafraîchit trop | **Oui, vue réduite** : un seul chiffre, sans animation, rafraîchi lentement. |
| **Complications et Smart Stack** | Lancer Tee Line d'un toucher ; voir trou + distance sur le cadran. | WidgetKit (familles `accessory…`), widgets « pertinents » RelevanceKit, contrôles [S9] | watchOS 10+ (widgets), 26+ (contrôles, pertinence) [S9] | Faible (budget de rafraîchissement imposé) | **Oui.** Voir 06 pour les pistes visuelles. |
| **Live Activity de l'iPhone sur la montre** | Trou, score, distance visibles au poignet **sans appli montre**. | ActivityKit + `.supplementalActivityFamilies([.small])` [S4][S10] | **iOS 18 + watchOS 11** [S4] | Faible côté montre | **Gain rapide n° 1** (étape 1 du plan). Limite : elle n'avance que si l'iPhone la met à jour [S10]. |
| **Siri et raccourcis** | « Dis Siri, commence une partie à Tee Line », « mon score ». | App Intents | iOS 16+ / watchOS 9+ : **À VÉRIFIER** | Nul | **Plus tard** (après la v1 montre). Mêmes intentions que le bouton Action. |
| **Santé** | Partie enregistrée comme séance golf (durée, calories, cardio, trajet). | `HKWorkoutBuilder`, `HKWorkoutRouteBuilder` [S9] | Toutes | Inclus | **Oui, facultatif**, accord demandé au 1er lancement. La trace GPS reste dans Santé, jamais sur notre serveur. |
| **Réseau de la montre** (Wi-Fi, cellulaire) | Envoyer la partie sans iPhone. | `URLSession` | Modèles cellulaires pour la 4G/5G | Fort en cellulaire | **Non pour la v1** : la montre envoie à l'iPhone, qui envoie au serveur (voir 03). |
| **NFC** | Étiquettes sur les clubs. | — | Les montres ne lisent pas les puces NFC (énoncé de mission) | — | **Non.** Le club se devine par la distance (voir 05). |
| **Intelligence sur la montre** | Résumé de partie en une phrase. | Foundation Models sur watchOS 27 [S12] | watchOS 27, montres compatibles Apple Intelligence | Moyen, ponctuel | **Plus tard**, après la partie seulement. |

## Budget batterie visé (à confirmer par le spike d'autonomie)

Repères publiés : Series 12, 10 h d'entraînement extérieur ; Ultra 4, 18 h [S19]. Une partie de 4 h 30 consommerait donc environ **45 %** d'une Series et **25 %** d'une Ultra, **avant** d'ajouter les capteurs à 200 et 800 Hz. Ces chiffres sont des ordres de grandeur, pas des mesures.

**Objectif Tee Line** : une partie de 18 trous en mode rapide consomme **au plus 50 %** sur une Series 9 ou plus récente, **au plus 30 %** sur une Ultra. Le détail et les parades sont dans [09-risques.md](09-risques.md).
