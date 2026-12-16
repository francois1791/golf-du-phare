# Tee Line β : la refonte en cours

Ce dossier contient la nouvelle version de Tee Line, construite lot par lot à partir des pistes choisies sur le canvas de design.

- Adresse de test : https://francois1791.github.io/golf-du-phare/beta/ (s'installe sur l'iPhone comme l'app actuelle, sous le nom « Tee Line β »).
- L'app actuelle, à la racine du site, ne change pas.
- Les données des parcours, les tracés, les polices et les bibliothèques restent à la racine : la beta les lit avec `../` (constante `RACINE`).
- Mêmes comptes, mêmes parties : seule l'apparence change.
- Le service worker de la beta prend le réseau d'abord, pour voir chaque lot dès qu'il est en ligne.

## Lots livrés

- **Lot 1 · Les bases** (16 décembre 2026)
  - Les couleurs sont le papier, l'encre et le vermillon. Le mode sombre est retiré : le bouton, la ligne des réglages et la palette sombre de la carte.
  - Seules les polices IBM Plex Mono et IBM Plex Sans Condensed restent, sans Barlow ni italique.
  - Les filets font 1 px.
  - Le nouveau logo associe le symbole des courbes de niveau et le nom « tee lıne », dont le point du i est vermillon. Il est dessiné une seule fois dans `index.html` (`#tlSym`) et repris ailleurs avec `<use>`.
  - Le bouton du compte est carré.
  - Les icônes de l'app sont refaites à partir du symbole.
  - La beta ne réécrit pas le réglage `golf-theme` de l'app actuelle.
- **Lot 2 · L'accueil** (16 décembre 2026)
  - 3A · Section d'or : la table PARCOURS | VILLE commence à 38,2 % de la hauteur de l'écran, sans jamais toucher le bouton « Rejoindre une partie ». La partie en cours est marquée « — TROU 7 ».
  - 1A · Cascade : les lignes arrivent l'une après l'autre à l'ouverture.
  - 2A · Gris : la ligne touchée se grise sous le doigt.
  - 3D · La table s'ouvre : le haut monte, le bas descend, et le parcours se trace derrière. Au retour, la table se referme sur la même ligne. Les trois morceaux sont des copies de l'accueil (`.hCut`), d'où des styles en classes.
  - L'accueil n'affiche plus les vignettes de tracé ni les coordonnées.
  - 4A · La table attend (choisi après essai) : il n'y a plus d'écran de chargement. La ligne touchée reste grise et un filet vermillon s'y remplit pendant que le parcours se charge derrière l'accueil (`window.teeAttente`, nourri par `setLoad`). Quand la carte est prête, la table s'ouvre dessus. Sans réseau, l'accueil s'efface pour montrer « Pas de réseau ». Le dessin de chargement ne sert plus que si l'on arrive directement sur un parcours (par exemple en rechargeant la page).
- **Lot 3a · L'écran de partie** (16 décembre 2026)
  - 2A · En haut, l'étiquette TROU | PAR et « ··· » sont posés sur la carte. En bas, la distance en grand, AU DRAPEAU et COUP. Il n'y a plus de bande d'avancée, de compteur ni de +1 dans la barre.
  - Un appui long sur COUP enregistre la balle dans le trou : un filet vermillon se remplit sous le mot.
  - Menu « ··· » (1C Cascade et 2C Croix) : Accueil, Carte de score, Mesurer, Repérage. « ··· » devient une croix. Un toucher sur la carte referme le menu sans rien faire d'autre.
  - 3A · Fin de trou : le score du trou en grand, son nom, puis TROU 2 →.
  - 3B · Carte de score : lignes Pénalité +1, Mesurer, Repérage. On touche le numéro d'un trou pour y aller, à la place des flèches ‹ ›.
  - La carte passe en style topo : papier, filets encre, courbes de niveau, eau pâle, arbres couleur papier. Les teintes compensent l'éclairage 3D, et le joueur est un point encre.
- **Lot 3b · Les feuilles de la partie** (16 décembre 2026)
  - 2C · Coup choisi : une feuille en bas avec « COUP 1 · 212 M » et ×, la grille des clubs (abonnés), puis Déplacer | Supprimer.
  - 2D · Pénalité : deux lignes, hors limites et zone à pénalité. La balle provisoire n'est plus proposée.
  - 3B · Carte de score : une page de papier avec des tableaux à doubles filets (score, coups, temps, fin vers ; vent, nuit ; la carte). Les lignes Pénalité, Mesurer et Repérage suivent, puis « Bulles d'aide » en NON | OUI.
  - 3C · Fin de partie : le score en grand, PAR · PÉNALITÉS, et huit chiffres (temps, meilleur trou, plus long drive, distance, birdies, pars, trous le plus rapide et le plus long). La carte suit, puis Statistiques pour un joueur connecté, puis Nouvelle | Accueil. La croix ramène à l'accueil.

À la bascule : copier ces fichiers à la racine, remettre `RACINE` à `''` (ou retirer la constante), reprendre le manifeste et le service worker de la racine, puis supprimer ce dossier.
