# 06 · Mode rapide, gestes et pistes visuelles

**Rien ici n'est codé.** Les pistes sont décrites et esquissées en texte. François choisit, puis on dessine des planches propres (style « carte topo » de l'app), puis seulement on code.

## Rappel de style, adapté à la montre

L'app iPhone est sur papier clair (encre sur papier, accent vermillon, IBM Plex Mono et IBM Plex Sans Condensed, angles droits, filets fins). Sur une montre, l'écran est OLED : **un fond clair allume tous les pixels et coûte de la batterie** pendant 4 h 30, et il éblouit. Proposition commune aux trois pistes : **« papier de nuit »** = fond noir, texte couleur papier (#ece4d2), filets fins couleur papier à 40 %, **un seul** élément vermillon (le drapeau ou le chiffre principal). Mêmes polices. Pas de phrases, pas de chiffres inutiles.
Les polices IBM Plex dans une appli montre : licence libre (SIL OFL) déjà utilisée dans l'app ; intégration sur watchOS **À VÉRIFIER** (taille, lisibilité en petit).

## Le parcours du joueur en mode rapide

| Moment | Ce que fait le joueur | Ce que fait la montre |
|---|---|---|
| Arrivée au golf | Rien | La complication Tee Line affiche le nom du golf le plus proche (widget « pertinent » [S9]). |
| **Geste 1** | Touche la complication (ou appuie sur le bouton Action d'une Ultra [S7]) | Ouvre Tee Line sur le parcours détecté par le GPS, trou de départ deviné (le plus proche), couleur de départ d'hier. |
| **Geste 2** | Touche **JOUER** (ou double tap [S3]) | Démarre la séance golf. Vibration « départ ». |
| Chaque coup | Joue. Rien d'autre. | Détecte le swing, attend que le joueur s'éloigne (swings d'essai), **vibre une fois** : « COUP 2 · 142 M ». |
| Si c'est faux | **Un seul geste** : appui long sur l'alerte = annuler ; couronne = changer de club ; double tap = garder (ou ne rien faire). | Corrige. |
| Coup oublié | Bouton Action (Ultra) ou toucher « + » | Ajoute un coup à la position actuelle. |
| Sur le green | Joue ses putts | Compte les putts ; à la sortie du green, si elle doute : « 2 PUTTS ? » (couronne pour corriger). |
| Trou suivant | Marche vers le départ suivant | Détecte le changement de trou (sortie du green + arrivée près du départ suivant), **vibre** « TROU 8 », affiche le score du trou précédent 3 s. |
| Fin | Rien (dernier trou détecté) ou appui long sur FIN | Enregistre la séance golf dans Santé, envoie la partie à l'iPhone dès qu'il est proche. |

**Deux gestes pour démarrer, zéro ensuite si tout va bien.** C'est la promesse à tenir.

## Vibrations (3 seulement)

| Événement | Vibration WatchKit proposée | Pourquoi |
|---|---|---|
| Coup détecté | `.click` (un petit coup sec) | Discret, ne surprend pas pendant la marche. |
| Nouveau trou | `.directionUp` | Distinct du coup, « on avance ». |
| Problème (GPS perdu > 2 min, batterie < 15 %) | `.failure` | Rare, à ne pas confondre. |

Les noms exacts des vibrations disponibles sont **À VÉRIFIER** dans la doc `WKHapticType` de watchOS 26. Aucune vibration pour l'envoi réussi : il se fait en silence.

## Gestes

| Geste | Rôle | Montres |
|---|---|---|
| Toucher | Toutes les actions | Toutes |
| Double tap (pouce + index) | Action principale de l'écran : JOUER, puis « garder le coup » | Series 9 / Ultra 2 et plus [S3] |
| Couronne Digitale | Changer le club, le nombre de putts, faire défiler les obstacles | Toutes |
| Appui long | Annuler le coup proposé ; FIN de partie | Toutes |
| Bouton Action | 1er appui : démarrer ; ensuite : ajouter un coup ; Action + latéral : pause | Ultra [S7] |
| Balayer vers la gauche | Carte de score | Toutes |

## Écran principal de la montre : 3 pistes

Toutes montrent le même contenu minimal : numéro du trou, par, distance au **centre** du green en grand, **avant** et **arrière** en petit, coups du trou. Les obstacles sont un cran plus loin (couronne).

### Piste A · « Le chiffre » (typographique)

Un seul chiffre domine. On lit la distance à 1 m de distance, poignet baissé.

```
┌──────────────────────┐
│ 7  PAR 4         2   │  trou · par · coups du trou
│                      │
│        128           │  arrière (petit, papier 60 %)
│       ━━━━━          │
│        142           │  centre (énorme, Plex Mono, vermillon)
│       ━━━━━          │
│        155           │  avant (petit)
│                      │
└──────────────────────┘
```
Couronne : défile vers « BUNKER G · 98 / 112 » (atteindre / passer), « EAU · 176 ».
+ Lisible, sobre, le moins de pixels allumés (batterie).
− Pas de forme du trou : on ne voit pas « où » est le danger.

### Piste B · « La ligne de jeu » (règle verticale)

Le trou devient une règle verticale : le joueur en bas, le green en haut, les obstacles en traits sur le côté, comme une échelle de carte topo.

```
┌──────────────────────┐
│ 7 · PAR 4        2   │
│   ┌┐  155 ─ arrière  │
│   ██  142 ─ centre   │  green = bloc, drapeau vermillon
│   └┘  128 ─ avant    │
│   │                  │
│  ═╡   112  bunker G  │  obstacle = trait à gauche ou à droite
│   │                  │
│   ●   toi            │
└──────────────────────┘
```
+ On voit l'ordre des dangers d'un coup d'œil ; très « topo ».
− Plus chargé ; les chiffres sont plus petits.

### Piste C · « Le plan » (mini-carte)

Le trou dessiné en traits fins (contour du green, bunkers en hachures, ligne de jeu en pointillé), le joueur en point, drapeau vermillon en haut. Trois chiffres à droite.

```
┌──────────────────────┐
│ 7 · PAR 4     155    │
│      ╭──╮ ▲   142    │  green + drapeau, distances à droite
│      ╰──╯     128    │
│    ░░   ┆            │  bunker hachuré
│         ┆            │
│         ●       2    │  joueur · coups
└──────────────────────┘
```
+ Le plus proche de l'app iPhone ; rassure au premier trou d'un golf inconnu.
− Le plus coûteux à dessiner (batterie) et le moins lisible en plein soleil.

**Écran toujours allumé (poignet baissé)**, pour les trois pistes : seulement le numéro du trou et la distance au centre, en papier atténué, sans vermillon ni animation [S4], rafraîchi lentement.

### L'alerte « coup détecté » (commune)

```
┌──────────────────────┐
│ COUP 2               │
│ 142 M        F7  ◂▸  │  club deviné, couronne pour changer
│                      │
│ ━━━━━━━━━━━━━━━━━━━  │  filet qui se vide en 4 s = « gardé »
└──────────────────────┘
```
Pas de bouton « OK » : ne rien faire = garder. Double tap = garder tout de suite. Appui long = annuler. En mode compétition, la zone club est vide.

## iPhone : widgets d'écran d'accueil (3 pistes)

| Piste | Petit (2×2) | Moyen (4×2) |
|---|---|---|
| **1 · Dernière partie** | `LE PHARE` / `88` en grand / `+19 · 20 DÉC` | Idem + la ligne des 18 scores en chiffres Mono, trous au-dessus du par en vermillon. |
| **2 · Le golf d'à côté** | `LE PHARE` / `1,2 KM` / un trait « JOUER » | Les 3 golfs les plus proches en tableau à filets, touche = ouvre le parcours. |
| **3 · Saison** | `14 PARTIES` / `91,2` moyenne | Petite courbe des 10 derniers scores, filet fin, dernier point vermillon. |

Recommandation de départ : **1 en petit, 2 en moyen** (le plus utile avant de partir jouer). À trancher.

## iPhone : écran verrouillé (widgets « accessory »)

- **Rond** : score de la dernière partie au centre, anneau = trous joués.
- **Rectangle** : `LE PHARE · 1,2 KM` (golf le plus proche) hors partie ; `T7 · 142 M · +3` pendant une partie.
- **En ligne** (au-dessus de l'heure) : `TEE LINE · T7 · +3`.

## Live Activity (iPhone, et Smart Stack de la montre) : 3 pistes

Contenu : parcours, trou, par, coups du trou, score total, distance au centre (au dernier coup, voir 03).

| Piste | Écran verrouillé | Île dynamique (compacte) | Smart Stack montre (`.small`) |
|---|---|---|---|
| **α · Bandeau** | Une ligne de tableau à filets : `TROU 7 │ PAR 4 │ 2 COUPS │ 142 M │ +3` | `7` · `142` | `T7  142 M` / `+3` |
| **β · Carte de score** | La ligne des scores des 9 trous en cours, trou actuel encadré, total à droite | `7` · `+3` | `T7 · +3` / 3 derniers scores |
| **γ · Ligne de jeu** | Une règle horizontale du départ au drapeau, point du joueur, distance au-dessus | `7` · barre de progression | règle courte + `142` |

Dans la Smart Stack, un bouton « + COUP » avec double tap est possible [S3] : à décider (il ajouterait un coup sur l'iPhone sans le sortir de la poche).

## Montre : complications et Smart Stack

| Famille | Hors partie | En partie |
|---|---|---|
| **Rond** (`accessoryCircular`) | Symbole Tee Line (courbes de niveau) | Numéro du trou + anneau de distance |
| **Coin** (`accessoryCorner`) | Symbole | `142` |
| **Rectangle** (`accessoryRectangular`) | `LE PHARE · 1,2 KM` | `T7 · 128 / 142 / 155` |
| **En ligne** (`accessoryInline`) | `TEE LINE` | `T7 · 142 M` |
| **Smart Stack** | Widget « pertinent » quand on arrive au golf [S9] : `LE PHARE` + JOUER (double tap) | Vue de la partie |
| **Contrôle** (Centre de contrôle, bouton Action) [S9] | « Jouer au golf le plus proche » | « + coup » |

Proposition de 3 styles pour les complications, à choisir avec le reste : **traits seuls** (filets, chiffres Mono), **pastille vermillon** (le chiffre sur un petit carré vermillon), **symbole** (courbes de niveau qui se remplissent avec les trous joués).

## Ce que François choisit

1. Écran principal montre : A, B ou C.
2. Widgets iPhone : 1, 2, 3 (et lesquels en petit / moyen).
3. Live Activity : α, β ou γ (et le bouton « + coup » dans la Smart Stack : oui / non).
4. Style des complications : traits, pastille ou symbole.
5. « Papier de nuit » sur la montre (recommandé pour la batterie) ou papier clair comme l'iPhone.

Après ce choix : planches propres (images au format montre et iPhone) avant toute ligne de code d'interface.
