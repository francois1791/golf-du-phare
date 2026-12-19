# 09 · Risques, parades, batterie, tests sur vraie montre

## Les risques

| # | Risque | Probabilité | Gravité | Parade | Détecté par |
|---|---|---|---|---|---|
| R1 | **Batterie** : GPS + capteurs à 200/800 Hz pendant 4 h 30 vident une Series | Moyenne | Forte | Budget ci-dessous ; capteurs haute fréquence seulement hors du green et pendant la marche lente ; GPS moins précis en marche rapide ; écran toujours allumé réduit au chiffre ; mode « économie » (distances seules, pas de détection) proposé sous 30 %. | S4 |
| R2 | **Fausses alertes** (swings d'essai, gestes du quotidien) : le joueur coupe le mode rapide | Forte au début | Forte | Règle « le dernier swing au même endroit gagne », vibration seulement au départ du joueur, objectifs chiffrés (05), V0 jamais livrée sans 5 parties conformes. | S3, É3 |
| R3 | **Complexité native** pour un non-développeur : Xcode, signatures, App Groups, 5 cibles | Forte | Moyenne | Claude écrit tout le Swift ; chaque étape a un pas-à-pas « clic par clic » dans un `LISEZMOI` ; une cible ajoutée à la fois ; spikes jetables d'abord. | É0, S1, S2 |
| R4 | **Vue web endormie** : écran de l'iPhone verrouillé, la web app ne met plus à jour la Live Activity | Certaine | Moyenne | Accepté en v1 (distance « au dernier coup ») ; É6 : GPS natif en arrière-plan dans le pont, si François le veut. | S1 |
| R5 | **Précision GPS** de la montre (L1 sur les Series, arbres, falaise du Phare) | Moyenne | Moyenne | Mêmes filtres que l'app iPhone (01) ; moyenne sur 3 points à l'arrêt ; précision affichée si > 8 m ; Ultra = double fréquence [S18]. | É2 (repères connus) |
| R6 | **Le système suspend l'appli** pendant la séance (trop de calcul) [S5] | Faible | Forte | Calculs lourds seulement sur les candidats ; mesure du temps de calcul dans Instruments ; reprise automatique `recoverActiveWorkoutSession` [S5]. | S2, S4 |
| R7 | **Relecture App Store** : séance d'entraînement utilisée pour « garder l'appli en vie » | Moyenne | Forte | C'est une vraie séance golf (calories, cardio, Santé), comme les autres applis de golf ; texte d'explication prêt ; usage Santé « clair dans l'interface et la fiche » [S11]. | É8 |
| R8 | **Règles de golf** : fonctions interdites en compétition | Certaine | Moyenne | Mode compétition (pas de dénivelé, pas de club ni de cardio pendant la partie) [S17] ; interprétation sur le club deviné **À VÉRIFIER** auprès de la FFGolf. | É5 |
| R9 | **Données personnelles** : position, santé, mouvements | Certaine | Forte | Voir section RGPD ci-dessous. | É5 |
| R10 | **Conflits avec le travail iPhone** de François (fichier projet Xcode, `beta/`) | Moyenne | Faible | Règles de branches de 08 ; aucune modification web hors d'une PR dédiée. | Toujours |
| R11 | **Données des parcours incomplètes** (green manquant au trou 5 de Chiberta, départs noirs du Phare) | Certaine | Faible | La montre affiche seulement le drapeau ; corrections par les relevés VIP existants. | Spike pack (fait) |
| R12 | Montre de François **trop ancienne** (pas de capteurs haute fréquence, pas de double tap) | Inconnue | Moyenne | Test au lancement des capacités ; si besoin, montre de test empruntée pour S3 et S4. | É0 |

## Budget batterie (cible, à confirmer par S4)

Repères publiés : Series 12, ~10 h en entraînement extérieur ; Ultra 4, 18 h [S19][S18]. Rien n'est publié par capteur : les lignes ci-dessous sont des **estimations à remplacer par les mesures**.

| Poste (partie de 4 h 30, Series) | Estimation | Comment le réduire |
|---|---|---|
| Séance + cardio + GPS | ~40-45 % | Précision GPS adaptée à la vitesse ; pas de boussole. |
| Capteurs haute fréquence + tampon + règles | ~5-10 % | Analyse seulement au-delà d'un seuil bas ; pas d'analyse sur le green (règles putts plus légères). |
| Écran (levers de poignet + toujours allumé) | ~5 % | Fond noir ; toujours allumé = un chiffre, rafraîchi lentement. |
| Vibrations, WatchConnectivity | < 2 % | 1 message par trou au plus ; gros fichiers en fin de partie. |
| **Objectif total** | **≤ 50 % (Series), ≤ 30 % (Ultra)** | Mode économie proposé sous 30 % restants. |

## RGPD, consentements, étiquettes App Store

- **Ce qui part sur le serveur** (inchangé + 3 champs) : positions des **coups** seulement, pas de trace continue (principe déjà écrit dans `schema.sql`). Nouveaux champs : source du coup, confiance, appareil.
- **Ce qui reste sur les appareils** : trace GPS complète et cardio, dans Santé seulement. Pas envoyés à Supabase en v1. HealthKit interdit la publicité, la revente et le partage sans accord [S11].
- **Collecte capteurs pour l'entraînement** : consentement explicite, séparé, révocable, avec sa date (table `consentements` proposée en 04) ; fenêtres de quelques secondes autour des swings, sans cardio ni trace GPS ; stockage privé en Europe ; effacées avec le compte.
- **Base légale proposée** : exécution du service (positions des coups pour la carte de score et les stats) ; consentement (Santé, collecte capteurs). À relire par François.
- **Accords demandés** au bon moment, pas tous au lancement : position (au 1er JOUER), Santé (au 1er JOUER, refus possible sans perdre le jeu), mouvement (au 1er passage en mode rapide), collecte (dans les réglages, jamais par défaut).
- **Étiquettes de confidentialité App Store** à déclarer (catégories d'Apple) : *Localisation précise* (liée au compte, pour la fonctionnalité de l'app), *Santé et forme* (si Santé activée ; reste sur l'appareil : à confirmer si à déclarer), *Identifiants* (compte), *Données d'utilisation* (aucune si pas d'analytics). Libellés exacts **À VÉRIFIER** dans App Store Connect.
- **Page `confidentialite.html`** à compléter à l'étape É5 : montre, Santé, capteurs, mode compétition.

## Ce qui doit être testé sur une vraie montre (le simulateur ne suffit pas)

| Test | Pourquoi |
|---|---|
| Séance de 4 h 30 et batterie | Le simulateur ne consomme pas de batterie. |
| GPS sur le parcours, sous les arbres, près de la falaise | Pas de vrai GPS dans le simulateur. |
| Capteurs à 200 / 800 Hz, swings réels | Pas de capteurs dans le simulateur. |
| Double tap, avec et sans gant | Geste physique. |
| Bouton Action (si Ultra) | Matériel. |
| WatchConnectivity iPhone ↔ montre, hors de portée puis retour | Le simulateur ne reproduit pas la distance ni la mise en veille. |
| Live Activity dans la Smart Stack | Nécessite les deux vrais appareils (iOS 18+ et watchOS 11+). |
| Écran toujours allumé en plein soleil | Lisibilité réelle. |
| Vibrations perçues en marchant | Sensation réelle. |
| Reprise après plantage pendant la séance | Comportement système. |
