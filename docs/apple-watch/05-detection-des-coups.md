# 05 · Détection des coups

But : en mode rapide, la montre **propose** chaque coup toute seule (vibration), et le joueur n'a rien à faire si c'est juste. Elle ne doit presque jamais vibrer pour rien : une fausse alerte toutes les 3 minutes, et le joueur coupe la fonction.

## Les mots

- **Swing** : le geste complet (montée, descente, impact, accompagnement).
- **Impact** : le choc du club sur la balle, très court (quelques millisecondes). Il se voit à l'accéléromètre rapide (800 Hz), pas à 100 Hz.
- **Rotation** : vitesse à laquelle le poignet tourne (gyroscope), mesurée à 200 Hz [S2].
- **Candidat** : un moment où les capteurs « ressemblent » à un swing. Le GPS et le contexte décident ensuite si c'est un vrai coup.
- **Fausse alerte** : la montre vibre « coup » alors qu'il n'y en a pas eu.
- **Coup manqué** : un vrai coup que la montre n'a pas vu.
- **Modèle Core ML** : un petit programme appris à partir d'exemples, qui tourne sur la montre sans réseau.

## Ce que la montre mesure

Pendant la séance golf (obligatoire pour ces capteurs [S2]) :

| Signal | Fréquence | Sert à |
|---|---|---|
| Mouvement de l'appareil (rotation, gravité, accélération utilisateur, orientation) | 200 Hz [S2] | Voir la montée et la descente du swing, sa vitesse, son ampleur. |
| Accélération brute | 800 Hz [S2] | Voir l'impact (choc net). |
| GPS | ~1 Hz | Savoir où on est (départ, fairway, green), si on a marché depuis le dernier coup, et la distance du coup. |
| Pas, marche (fournis par la séance) | — | Différencier « je reste au même endroit » de « je suis reparti ». |

Sur les montres sans capteurs haute fréquence (avant Series 8), pas de détection : le mode rapide devient « coup au double tap ou au bouton ».

## Version 0 : des règles simples + le GPS + la confirmation du joueur

### 1. Trouver les candidats (capteurs seuls)

Un candidat est retenu si, dans une fenêtre de 2,5 secondes :
1. la rotation du poignet monte au-dessus d'un seuil **S_rot** (montée puis descente dans l'autre sens),
2. un pic d'accélération bref au-dessus de **S_imp** apparaît **pendant** la descente (l'impact),
3. puis la rotation retombe en moins d'une seconde (accompagnement).

Les valeurs de S_rot et S_imp seront fixées avec les données du practice (étape S3), **pas** devinées. Pour économiser la batterie, l'analyse fine ne tourne que si la rotation dépasse un seuil bas ; le reste du temps, la montre ne fait que remplir un tampon circulaire de 4 secondes.

### 2. Filtrer avec le contexte (GPS + parcours)

| Situation | Règle |
|---|---|
| **Swing d'essai** | Pas de pic d'impact = pas un coup. Si un impact existe quand même (on a tapé le sol) : **« le dernier swing au même endroit gagne »**. Deux candidats à moins de 10 m l'un de l'autre et sans marche entre eux : seul le dernier est gardé ; les autres deviennent des swings d'essai. La vibration « coup » n'est donc envoyée qu'**au départ du joueur** (quand il s'éloigne de 15 m ou après 20 secondes sans nouveau swing). |
| **Hors du parcours** | Position hors des polygones du golf (parking, club-house, practice) : rien n'est proposé. Au practice, mode « collecte » seulement. |
| **Coup après marche** | Un candidat après une marche de plus de 15 m est un nouveau coup (cas normal). |
| **Putts** | Position **dans le green** du trou joué. Le putt est un petit mouvement de pendule, sans gros impact : règles à part (rotation faible mais régulière, poignets presque immobiles). Objectif plus bas (voir tableau). Repli : à la sortie du green, la montre demande « 2 putts ? » avec la couronne pour corriger. |
| **Coup de dégagement, drop** | Pas de swing : ce n'est jamais détecté. Le joueur ajoute la pénalité ou le drop comme aujourd'hui (geste manuel). |
| **Rangement du club, poignée de main, taper dans la main** | Pas d'impact + pas de rotation complète = ignoré. À vérifier dans la collecte « gestes du quotidien ». |
| **Swing d'un partenaire filmé, montre en poche** | Hors sujet : la montre doit être au poignet. |

### 3. Montre au poignet gauche ou droit, joueur droitier ou gaucher

watchOS donne le poignet et le côté de la couronne choisis dans les réglages de la montre (`WKInterfaceDevice.wristLocation` et `crownOrientation` : **À VÉRIFIER** que ces propriétés existent toujours dans watchOS 26). On demande **une fois** au joueur s'il joue droitier ou gaucher.

| Joueur | Montre | Poignet | Effet |
|---|---|---|---|
| Droitier | gauche | poignet « directeur » (le plus courant) | Cas de référence. Golfshot demande ce poignet [S22]. |
| Droitier | droite | poignet arrière | Signal plus fort mais plus de rotation du poignet ; seuils à part. |
| Gaucher | droite | directeur | Miroir du cas de référence : on inverse les axes. |
| Gaucher | gauche | arrière | Miroir du 2e cas. |

En v0, seuls les deux cas « poignet directeur » sont garantis ; les deux autres sont proposés « en essai » jusqu'à avoir assez de données.

### 4. Deviner le club par la distance (comme Arccos)

Quand le coup suivant est joué (ou le trou fini), on connaît la **distance du coup** (GPS). On prend le club dont la moyenne du joueur (`clubs.js`, `tee.clubs.moy`) est la plus proche, en tenant compte :
- du départ : sur un par 4 ou 5, le 1er coup est plutôt un bois ou un driver ;
- du lie : depuis un bunker de green, plutôt un wedge ;
- des coups sans retour possible (balle perdue, dernier coup avant le green) : club laissé vide.

Le club deviné est marqué `source: auto`. Arccos dit faire « sans capteurs de club » [S23], mais sa méthode exacte n'est pas publiée : la nôtre est une hypothèse à mesurer.

**Mode compétition** : traiter les données de la partie en cours pour conseiller un club est interdit [S17]. Deviner **quel club a été joué** pour l'enregistrer n'est pas un conseil, mais par prudence la montre **ne montre aucun club** pendant une partie en mode compétition ; les clubs devinés apparaissent après la partie. Interprétation **À VÉRIFIER** auprès de la FFGolf ou du R&A.

## Version 1 : un modèle appris (Core ML)

Quand on aura assez de swings étiquetés (voir protocole), on remplace l'étape 1 (les seuils) par un modèle qui classe chaque fenêtre de 2,5 s :
`plein swing` · `petit coup (chip, pitch)` · `putt` · `swing d'essai` · `autre geste`.

- Entraînement sur Mac avec Create ML (classement d'activité à partir de séries de capteurs) : **À VÉRIFIER** que Create ML accepte notre format à 200 Hz et que le modèle tient dans le budget de la montre.
- Le modèle ne remplace pas le contexte GPS : il le nourrit. La règle « le dernier swing au même endroit gagne » reste.
- Le modèle est livré dans l'appli. Pas d'apprentissage sur la montre en v1.
- Plus tard : deviner aussi la famille de club par la forme du swing (driver, fer, wedge), en plus de la distance.

## Protocole de collecte des données

Mode « Collecte » caché dans l'appli montre (étape S3 du plan). Chaque fenêtre de 4 s autour d'un candidat est gardée (format 7 de [04-donnees.md](04-donnees.md)), **avec seuils très bas** pour ne rien rater.

### Phase A : au practice (vérité facile)

Par séance (≈ 1 h), montre au poignet directeur :
| Bloc | Nombre | Étiquette |
|---|---|---|
| Driver / bois | 20 | choisie avant le bloc sur la montre (couronne) |
| Fers moyens (6 à 8) | 20 | idem |
| Wedges, petites approches | 20 | idem |
| Swings d'essai sans balle | 20 | idem |
| Putts (green d'entraînement) | 30 | idem |
| Gestes du quotidien : sortir un club du sac, boire, applaudir, lacer, taper dans la main, ramasser une balle | 20 | idem |

**3 séances** au minimum (jours différents), dont une avec la montre au **poignet arrière** pour mesurer l'écart. Total : ~400 fenêtres, ~30 Mo.

### Phase B : sur le parcours (vérité donnée par l'iPhone)

Pendant **10 parties de 9 trous**, François joue comme d'habitude avec l'app iPhone et touche **COUP** à chaque coup (ce qu'il fait déjà). Chaque coup de l'iPhone porte l'heure et la position (`horodatage` dans `G.shots`) : c'est la vérité. La montre, en mode collecte, enregistre ses candidats **sans vibrer**. On compare après coup :
- candidat à moins de 20 s et 15 m d'un COUP de l'iPhone = détection juste ;
- COUP sans candidat = coup manqué ;
- candidat sans COUP = fausse alerte (ou swing d'essai).

C'est la façon la moins chère d'obtenir des centaines de coups étiquetés en vraie condition, sans rien filmer.

### Phase C : bêta-testeurs (plus tard, avec consentement)

Seulement avec un accord explicite, séparé et révocable (table `consentements` proposée en 04). Fenêtres de capteurs seulement, ni cardio ni trace GPS continue.

## Objectifs chiffrés

Mesurés sur les parties de la phase B (et ensuite sur chaque version), pour 9 trous :

| Mesure | V0 (règles) | V1 (modèle) | Comment on mesure |
|---|---|---|---|
| Pleins swings détectés (départs, coups de fer, bois) | ≥ 90 % | ≥ 97 % | détections justes ÷ COUP de l'iPhone hors putts |
| Petits coups détectés (chips, pitchs, sorties de bunker) | ≥ 75 % | ≥ 90 % | idem |
| Putts détectés | ≥ 60 % (ou « 2 putts ? » en fin de green) | ≥ 85 % | idem, sur le green |
| **Fausses alertes par 9 trous** | **≤ 2** | **≤ 0,5** | vibrations « coup » refusées par le joueur |
| Swings d'essai pris pour des coups | ≤ 1 par 9 trous | ≤ 0,2 | sous-ensemble des fausses alertes |
| Bon club deviné (pleins swings) | ≥ 60 % | ≥ 75 % | club deviné = club confirmé |
| Gestes du joueur par trou en mode rapide | ≤ 1 en moyenne | ≤ 0,3 | corrections + ajouts |
| Batterie, 18 trous | voir [09-risques.md](09-risques.md) | | |

Une version de la détection ne passe en bêta que si elle tient **tous** ses objectifs sur 5 parties de suite.

## Plan d'amélioration

1. **S3** (practice) : seuils de la V0 réglés sur la phase A.
2. **Étape 3** du plan : V0 sur le parcours, phase B (10 × 9 trous). Tableau de bord simple (script) qui sort les objectifs ci-dessus.
3. Chaque correction du joueur (`corrige: true`, coups refusés) devient un exemple de plus.
4. **Étape 6** : premier modèle V1 quand on a au moins **1 500 swings** étiquetés, dont 300 swings d'essai et 300 putts (chiffres de départ, à ajuster).
5. Toujours garder la V0 comme filet : si le modèle n'est pas sûr (note < 0,5), on revient aux règles.
6. Nouvelle version du modèle = nouvelle mesure sur les mêmes parties enregistrées avant de la livrer (aucune régression permise).
