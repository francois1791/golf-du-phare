# 07 · Plan d'attaque

Principe : d'abord des **spikes** (petits prototypes jetables) qui lèvent les plus gros risques en quelques jours, **avant** d'écrire la vraie appli. Chaque étape a un **critère de fin testable sur le parcours**. Les jours sont des jours de travail de François avec Claude (Claude écrit le code, François installe, teste, joue) ; les parties de golf sont comptées à part.

## Ordre et dépendances

```mermaid
flowchart TD
  E0["É0 · Prérequis<br/>compte développeur, montre, Xcode"]
  S1["S1 · Live Activity<br/>lancée depuis Capacitor"]
  S2["S2 · Enregistreur montre<br/>+ iPhone ↔ montre"]
  S3["S3 · Capteurs au practice"]
  S4["S4 · Autonomie 4 h 30"]
  D1{{"Point de décision<br/>go / no-go"}}
  V["Choix visuels de François<br/>(06)"]
  E1["É1 · Live Activity + widgets iPhone"]
  E2["É2 · Appli montre v1 : distances,<br/>trou auto, score, hors réseau, sync"]
  E3["É3 · Mode rapide + détection V0"]
  E4["É4 · Complications, Smart Stack,<br/>double tap, bouton Action"]
  E5["É5 · Santé, mode compétition,<br/>confidentialité"]
  E6["É6 · (option) distance en direct<br/>sur la Live Activity sans montre"]
  E7["É7 · Détection V1 (Core ML)"]
  E8["É8 · TestFlight puis App Store"]
  E0 --> S1 & S2
  S2 --> S3 & S4
  S1 & S3 & S4 --> D1
  D1 --> E1 & E2
  V --> E1 & E2
  E2 --> E3 --> E4
  E2 --> E5
  E1 --> E6
  E3 --> E7
  E4 & E5 --> E8
```

## Les étapes

### É0 · Prérequis (François, ~1 jour)
- Prendre le **Apple Developer Program** (voir décisions). Sans lui, App Groups, HealthKit sur la montre et TestFlight risquent de ne pas marcher avec une « Personal Team » gratuite : **À VÉRIFIER**, mais à prévoir.
- Xcode à jour sur le Mac, montre appairée, **mode développeur** activé sur l'iPhone et la montre.
- Donner le modèle de la montre et sa version de watchOS (voir [questions.md](questions.md)).
- **Critère de fin** : Xcode installe une appli « Hello » sur la montre de François.

### S1 · Spike Live Activity lancée depuis Capacitor (Claude 2 j, François 0,5 j + 1 sortie)
- Ajouter une extension de widget (avec Live Activity) et un plugin local `TeeNatif` minimal : `demarrer`, `majour`, `finir` [S10][S13].
- Appel depuis la web app par `window.Capacitor` (dans une copie d'essai, pas dans `beta/`).
- **Critère de fin** : sur le parcours, 3 trous joués avec l'iPhone ; la Live Activity affiche le trou et les coups, change à chaque COUP, et apparaît dans la Smart Stack de la montre **sans appli montre** [S4].
- Lève le risque : « peut-on piloter ActivityKit depuis une web app sans build ? ».

### S2 · Spike « Enregistreur » montre + iPhone ↔ montre (Claude 3 j, François 1 j)
- Appli montre jetable : bouton DÉMARRER = séance golf [S5][S6] + GPS + capteurs haute fréquence [S1][S2] écrits dans un fichier ; niveau de batterie noté toutes les 5 min.
- À la fin, le fichier part à l'iPhone par `transferFile` [S8] ; l'iPhone affiche « reçu, N Mo ».
- **Critère de fin** : 9 trous enregistrés, montre jamais rendue au cadran par le système, fichier reçu sur l'iPhone moins de 5 min après le retour au club-house.
- Lève le risque : « l'appli montre reste-t-elle vivante 2 h et la communication marche-t-elle ? ».

### S3 · Spike capteurs au practice (Claude 2 j, François 3 séances de practice)
- Mode « Collecte » de l'Enregistreur, protocole phase A de [05](05-detection-des-coups.md).
- Script (Mac) qui lit les fenêtres et essaie des seuils simples.
- **Critère de fin** : ~400 fenêtres étiquetées ; avec des seuils simples, ≥ 90 % des pleins swings séparés des swings d'essai sur ces données.
- Lève le risque : « la détection est-elle faisable avec nos capteurs ? ».

### S4 · Spike autonomie 4 h 30 (Claude 0,5 j, François 1 partie de 18 trous)
- Enregistreur en continu sur 18 trous : GPS + capteurs haute fréquence + écran toujours allumé.
- **Critère de fin** : courbe de batterie trou par trou. **Go** si ≤ 50 % consommés (Series) ou ≤ 30 % (Ultra). Sinon : parades de [09](09-risques.md) puis nouvelle mesure.

### Point de décision (après S1 à S4)
Go / no-go sur : la Live Activity seule (si S2 échoue, on livre au moins É1), la détection (si S3 échoue, mode rapide = « coup au double tap »), plugin maison ou `@capgo/capacitor-watch`.

### É1 · Live Activity + widgets iPhone (Claude 3 j, François 1 j)
- Version propre de S1 selon la piste visuelle choisie ; widgets écran d'accueil et écran verrouillé ; `widget.json` dans l'App Group.
- **Critère de fin** : partie de 9 trous ; la Live Activity est juste à chaque coup, se termine seule à la fin ; le widget « dernière partie » affiche le bon score dans la minute.

### É2 · Appli montre v1 : jouer sans iPhone (Claude 8 j, François 2 j + 2 parties)
- Packs parcours (fabriqués par la web app, plus les 4 livrés avec l'appli), départ en 2 gestes, trou détecté automatiquement, distances avant / centre / arrière et obstacles, score au toucher, carte de score, séance golf, partie écrite à chaque coup, synchronisation vers « Mes parties ».
- **Critère de fin** : 18 trous joués **iPhone en mode avion dans le sac** ; trou deviné juste ≥ 17 fois sur 18 ; distances au centre à ± 5 m d'un repère connu (piquet, plaque des 150 m) ; la partie apparaît dans « Mes parties » moins de 10 min après le retour au club-house.

### É3 · Mode rapide + détection V0 (Claude 6 j, François 2 j + 10 parties de 9 trous)
- Détection par règles + filtres GPS + alerte « coup » + corrections en un geste + club deviné par la distance.
- Phase B du protocole (l'iPhone donne la vérité).
- **Critère de fin** : objectifs V0 de [05](05-detection-des-coups.md) tenus sur **5 parties de suite**.

### É4 · Complications, Smart Stack, contrôles, double tap, bouton Action (Claude 3 j, François 1 j)
- **Critère de fin** : départ chronométré au parking du golf, montre au cadran : partie lancée en **2 gestes et moins de 5 secondes** ; double tap confirme un coup avec un gant.

### É5 · Santé, mode compétition, confidentialité (Claude 2 j, François 1 j)
- Séance golf enregistrée dans Santé (avec accord), cardio montré après la partie seulement ; réglage « mode compétition » (pas de dénivelé, pas de club pendant la partie, pas de cardio) ; textes de consentement ; page `confidentialite.html` complétée ; étiquettes App Store préparées.
- **Critère de fin** : une partie apparaît dans Santé comme « Golf » avec sa durée ; en mode compétition, aucun dénivelé, club ou cardio visible pendant 9 trous (vérifié écran par écran).

### É6 · (option) Distance en direct sur la Live Activity, sans montre (Claude 3 j, François 1 partie)
- Le pont natif suit le GPS de l'iPhone en arrière-plan et met à jour la Live Activity lui-même (la vue web dort écran verrouillé).
- **Critère de fin** : iPhone verrouillé en poche, la distance de la Live Activity change en marchant ; batterie iPhone mesurée sur 9 trous.

### É7 · Détection V1 (Core ML) (Claude 7 j, François 3 j + données)
- Dès 1 500 swings étiquetés. Modèle entraîné sur Mac, livré dans l'appli, V0 gardée en filet.
- **Critère de fin** : objectifs V1 de [05](05-detection-des-coups.md) sur 5 parties de suite, sans perte de batterie de plus de 5 points sur 18 trous.

### É8 · Bêta puis App Store (Claude 2 j, François 2 j + délais Apple)
- TestFlight pour 5 à 10 golfeurs ; fiche App Store (captures montre) ; justification de la séance d'entraînement et de la localisation pour la relecture d'Apple.
- **Critère de fin** : appli montre publiée avec l'appli iPhone.

## Temps total estimé

| Bloc | Jours de travail | Parties ou séances terrain |
|---|---|---|
| É0 + spikes S1 à S4 | ~12 | 3 practices + 2 parties |
| É1 à É5 (v1 complète en mode rapide V0) | ~30 | ~14 parties de 9 trous |
| É6 à É8 | ~19 | ~6 parties |
| **Total** | **~60 jours** | |

À 4 jours par semaine : **~4 semaines** jusqu'au point de décision, **~3 mois** jusqu'à une v1 en bêta (É1 à É5), **~4 mois** jusqu'à l'App Store avec la détection apprise. La saison (météo, temps de jeu) peut allonger les étapes terrain.
