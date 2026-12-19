# Backlog

Tâches d'une journée au plus, rangées par étape (voir [07-plan-attaque.md](07-plan-attaque.md)). **C** = Claude, **F** = François.

## É0 · Prérequis
- [ ] **F** · Répondre aux questions Q1 à Q4 de [questions.md](questions.md).
- [ ] **F** · Décider pour le Apple Developer Program et, si oui, s'inscrire.
- [ ] **F** · Mettre Xcode à jour, appairer la montre, activer le mode développeur sur l'iPhone et la montre.
- [ ] **C** · Écrire le pas-à-pas « installer une appli Hello sur la montre » (`spikes/apple-watch/hello/LISEZMOI.md`).
- [ ] **F** · Installer Hello sur la montre (critère de fin d'É0).
- [ ] **F** · Valider ou corriger les choix de ce plan ; choisir les pistes visuelles de [06](06-mode-rapide-et-ecrans.md) (peut attendre la fin des spikes).

## S1 · Live Activity depuis Capacitor
- [ ] **C** · Branche `watch/s1-live-activity` : ajouter l'extension de widget avec Live Activity (vue écran verrouillé, île dynamique, vue `.small` pour la montre).
- [ ] **C** · Plugin local `TeeNatif` : `liveDemarrer`, `liveMaj`, `liveFin` + contrôleur qui l'enregistre.
- [ ] **C** · Page d'essai qui appelle le plugin par `window.Capacitor` (copie de `beta/`, jamais `beta/` lui-même) ; vérifier que `npm run ios` ne casse rien (`git status` propre).
- [ ] **F** · Installer, jouer 3 trous, noter ce que montrent l'écran verrouillé et la Smart Stack de la montre.
- [ ] **C** · Compte rendu S1 dans `docs/apple-watch/spikes/S1.md` (ce qui marche, ce qui bloque, temps passé).

## S2 · Enregistreur montre + iPhone ↔ montre
- [ ] **C** · Branche `watch/s2-enregistreur` : cible appli montre jetable, capacités HealthKit + Workout processing.
- [ ] **C** · Séance golf (démarrer, arrêter, reprendre après plantage).
- [ ] **C** · Enregistrement GPS + niveau de batterie toutes les 5 minutes dans un fichier.
- [ ] **C** · Enregistrement `CMBatchedSensorManager` (200 Hz et 800 Hz) dans un tampon circulaire + fichier des fenêtres candidates.
- [ ] **C** · Envoi du fichier à l'iPhone par `transferFile` ; écran « reçu » dans le pont.
- [ ] **F** · 9 trous avec l'Enregistreur ; vérifier la réception au club-house.
- [ ] **C** · Compte rendu S2.

## S3 · Capteurs au practice
- [ ] **C** · Mode « Collecte » : choix de l'étiquette à la couronne avant chaque bloc.
- [ ] **C** · Script Mac qui lit les fenêtres, trace les courbes et essaie des seuils.
- [ ] **F** · Séance de practice n° 1 (protocole phase A de [05](05-detection-des-coups.md)).
- [ ] **F** · Séance de practice n° 2.
- [ ] **F** · Séance de practice n° 3 (montre au poignet arrière).
- [ ] **C** · Analyse : seuils V0, taux de séparation swings / swings d'essai ; compte rendu S3.

## S4 · Autonomie 4 h 30
- [ ] **C** · Réglage « tout allumé » de l'Enregistreur (GPS, capteurs, écran toujours allumé) et courbe de batterie.
- [ ] **F** · 18 trous complets avec l'Enregistreur, montre chargée à 100 % au départ.
- [ ] **C** · Analyse de la courbe, go / no-go, parades si besoin ; compte rendu S4.
- [ ] **F + C** · Point de décision (go / no-go, plugin maison ou capgo).

## É1 · Live Activity + widgets iPhone
- [ ] **F** · Choisir la piste de Live Activity (α, β, γ) et des widgets (1, 2, 3).
- [ ] **C** · Planches de design de la piste choisie (avant le code).
- [ ] **C** · Branche `watch/e1-live-activity` : Live Activity propre (vues finales).
- [ ] **C** · `widget.json` dans l'App Group + widgets écran d'accueil.
- [ ] **C** · Widgets écran verrouillé.
- [ ] **C** · `natif.js` + appels dans la web app (PR séparée, petite, au moment choisi par François).
- [ ] **F** · Partie de 9 trous de recette.

## É2 · Appli montre v1 (sans iPhone)
- [ ] **C** · Paquet `natif/TeeCore` : projection, lecture du pack, tests sur les 4 packs.
- [ ] **C** · `TeeCore` : distances avant / centre / arrière + obstacles, tests.
- [ ] **C** · `TeeCore` : trou deviné par la position, tests sur des traces enregistrées en S2.
- [ ] **C** · Fabrication du pack en JS dans la web app (port de `faire_pack.py`), envoi par le pont.
- [ ] **C** · Appli montre : réception et stockage des packs, packs livrés avec l'appli.
- [ ] **F** · Choisir la piste de l'écran principal (A, B, C) ; **C** · planches.
- [ ] **C** · Écran de départ (parcours détecté, JOUER).
- [ ] **C** · Écran principal (piste choisie) + couronne pour les obstacles.
- [ ] **C** · Saisie du score au toucher + carte de score.
- [ ] **C** · Partie écrite à chaque coup (fichier) + reprise après plantage.
- [ ] **C** · Envoi par trou (`transferUserInfo`) et en fin de partie (`transferFile`) ; import dans la web app par `ranger()`.
- [ ] **F** · 18 trous iPhone en mode avion ; noter les trous mal devinés et l'écart sur 3 repères connus.
- [ ] **C** · Corrections après la partie de recette.

## É3 · Mode rapide + détection V0
- [ ] **C** · Règles V0 (seuils de S3) dans l'appli montre.
- [ ] **C** · Filtres GPS : swing d'essai, hors parcours, « le dernier swing gagne ».
- [ ] **C** · Alerte « coup » (vibration, filet de 4 s, double tap, couronne, appui long).
- [ ] **C** · Putts : règles sur le green + question « 2 putts ? ».
- [ ] **C** · Club deviné par la distance.
- [ ] **C** · Script de comparaison montre / iPhone (objectifs de 05).
- [ ] **F** · Parties de 9 trous n° 1 à 5 avec iPhone (COUP) + montre (collecte).
- [ ] **C** · Réglages après les 5 premières parties.
- [ ] **F** · Parties de 9 trous n° 6 à 10.
- [ ] **C** · Bilan : objectifs V0 tenus sur 5 parties de suite ?

## É4 · Complications, Smart Stack, gestes
- [ ] **F** · Choisir le style des complications ; **C** · planches.
- [ ] **C** · Extension complications (rond, coin, rectangle, en ligne).
- [ ] **C** · Widget « pertinent » au golf + contrôle « Jouer ».
- [ ] **C** · Double tap (JOUER, garder le coup) et bouton Action (démarrer, + coup, pause).
- [ ] **C** · Écran toujours allumé réduit.
- [ ] **F** · Départ chronométré au parking (2 gestes, < 5 s), test avec gant.

## É5 · Santé, mode compétition, confidentialité
- [ ] **C** · Séance enregistrée dans Santé avec trajet ; cardio par trou après la partie.
- [ ] **C** · Mode compétition (réglage + écrans vérifiés un par un).
- [ ] **C** · Textes de consentement (position, Santé, mouvement, collecte).
- [ ] **C** · Compléter `confidentialite.html` (PR séparée) et préparer les étiquettes App Store.
- [ ] **F** · Relire les textes ; vérifier une partie dans Santé.

## É6 · (option) Distance en direct sur la Live Activity
- [ ] **F** · Décider (Q6).
- [ ] **C** · GPS natif en arrière-plan dans le pont + calcul avec `TeeCore`.
- [ ] **F** · 9 trous iPhone verrouillé en poche, mesure de batterie iPhone.

## É7 · Détection V1 (Core ML)
- [ ] **C** · Exporter les données étiquetées au format d'entraînement.
- [ ] **C** · Premier modèle, mesure hors ligne sur les parties enregistrées.
- [ ] **C** · Intégration dans l'appli montre avec repli sur la V0.
- [ ] **F** · 5 parties de validation.
- [ ] **C** · Bilan objectifs V1 + batterie.

## É8 · Bêta et App Store
- [ ] **C** · Élargir le contrôle « Version du cache » (`ios/`, `natif/`, `docs/`, `spikes/`) — PR `.github/` avec l'accord de François.
- [ ] **F** · Créer le groupe TestFlight, inviter 5 à 10 golfeurs.
- [ ] **C** · Captures montre et textes de fiche App Store.
- [ ] **C** · Note pour la relecture Apple (séance golf, localisation, Santé).
- [ ] **F** · Envoyer en relecture, répondre à Apple.
