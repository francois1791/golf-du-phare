# Tee Line β : le canal d'essai

Ce dossier contient Tee Line telle qu'on la prépare, lot par lot, à partir des pistes choisies sur le canvas de design.

- Adresse de test : https://teeline.eu/beta/ (s'installe sur l'iPhone sous le nom « Tee Line β »).
- **17 décembre 2026 · la bascule** : la refonte est devenue l'app principale, à la racine du site. Depuis, on change d'abord la bêta, on essaie avec Tee Line β, puis `python3 beta/bascule.py` (lancé depuis la racine du dépôt) copie la bêta à la racine : chemins `../` remplacés, nom « Tee Line », version du cache `golf-phare-vNN` montée de 1. On relit, on essaie, puis on fait le commit.
- **Jeu à plusieurs mis de côté** (17 déc.) : plus de « Rejoindre une partie » à l'accueil, plus de « Jouer à plusieurs » sur l'écran du parcours, le lien `?j=1234` ne fait plus rien. Le module `multi.js` est remplacé par un module vide (constante `MJ` dans index.html) ; `multi.js`, `vendor/qrcode.js` et `vendor/jsqr.js` sont retirés. Tout est gardé dans la branche `multijoueur` (l'ancienne app à la racine, la bêta avec le jeu à plusieurs).
- Les données des parcours, les tracés, les polices et les bibliothèques restent à la racine : la beta les lit avec `../` (constante `RACINE`).
- **Audit du 17 décembre** (avant Capacitor) :
  - GPS : un signal perdu en cours de partie ne fait plus passer en mode démo (avant, un simple toucher sur la carte déplaçait alors la balle) ; la dernière position est gardée et le point GPS devient gris. Un point bien moins précis que le précédent, reçu dans les 10 secondes, est ignoré (réveil du téléphone). Une position approximative (« Position exacte » coupée dans les réglages de l'iPhone) est signalée, au lieu de « hors du golf ».
  - Ménage : code qui ne servait plus retiré (la couche photo jamais livrée et son image `ortho.jpg` absente, les restes du jeu à plusieurs, 30 fonctions et variables inutilisées, la requête des dernières parties de Mon compte jamais affichée), 41 règles de style visant des éléments disparus, la police Barlow. Écrans comparés au pixel près avant et après : identiques.
  - Confidentialité : plus de section « Jouer à plusieurs », la police de l'app, plus de mode sombre, mise à jour au 17 décembre.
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
  - 3B · Carte de score : la ligne Pénalité +1. On touche le numéro d'un trou pour y aller, à la place des flèches ‹ ›.
  - La carte passe en style topo : papier, filets encre, courbes de niveau, eau pâle, arbres couleur papier. Les teintes compensent l'éclairage 3D, et le joueur est un point encre.
- **Lot 3b · Les feuilles de la partie** (16 décembre 2026)
  - 2C · Coup choisi : une feuille en bas avec « COUP 1 · 212 M » et ×, la grille des clubs (abonnés), puis Déplacer | Supprimer.
  - 2D · Pénalité : deux lignes, hors limites et zone à pénalité. La balle provisoire n'est plus proposée.
  - 3B · Carte de score : une page de papier avec des tableaux à doubles filets (score, coups, temps, fin vers ; vent, nuit ; la carte). Suivent la ligne Pénalité +1, puis « Bulles d'aide » en NON | OUI. Mesurer et Repérage ne sont que dans le menu « ··· ».
  - 3C · Fin de partie : le score en grand, PAR · PÉNALITÉS, et huit chiffres (temps, meilleur trou, plus long drive, distance, birdies, pars, trous le plus rapide et le plus long). Puis la carte, et rien d'autre : pas de boutons, comme sur la planche 3C validée. La croix ramène à l'accueil.
- **Lot 3c · Les animations de partie** (16 décembre 2026)
  - 1B · Tracé : après COUP, le trait du coup se dessine (420 ms), puis son repère apparaît.
  - 2B · Rouleau : chaque chiffre de la distance roule jusqu'à sa nouvelle valeur (160 ms).
  - 3C · La carte d'abord : avec TROU 2 → ou un trou touché dans la carte de score, la carte glisse jusqu'au trou suivant pendant que le numéro de l'étiquette et la distance roulent.
  - 4C · Le tracé du trou : pendant l'appui long, le papier gagne COUP de gauche à droite. Ensuite, tout le trou se dessine du départ au drapeau, puis le score du trou et TROU 2 → apparaissent.
  - Les traits des coups sont fins, avec une largeur fixe en pixels, et les étiquettes de distance ont disparu. La ligne de jeu est un pointillé encre, le point du joueur est plus petit et tous les drapeaux sont vermillon.
  - Avec « Réduire les animations » de l'iPhone, rien ne bouge.
- **Lot 4 · Avant de jouer, Repérage et Mesure** (16 décembre 2026)
  - 1A · Parcours : en haut, ‹ et le nom du parcours, puis À plusieurs et Repérage. La carte est vue de dessus, sans rotation. En bas, un tableau à doubles filets : sur un 18 trous, TROUS (18 ou 9) et 1ER TROU (1 ou 10) ; partout, REPÈRES avec sa seule pastille de couleur, qui s'ouvre sur les couleurs. Puis DÉPART. Une partie en cours affiche EN COURS, NOUVELLE et REPRENDRE. Sur un 9 trous, on part toujours du 1.
  - Repérage 1B : on arrive sur tout le parcours, chaque trou en pointillé avec son numéro dans une case, et le tableau TROU, PAR, M (deux blocs sur un 18 trous). Le trou en cours, ou le dernier survolé, est encadré.
  - 3B · Plonger : toucher un numéro ou une colonne du tableau fait descendre la caméra sur le trou (420 ms). La fiche du trou montre la longueur en grand et les trous comme une ligne de tableur (deux lignes sur un 18 trous). La grille en haut à gauche fait remonter.
  - 3C · Glisser : sur un trou, un doigt qui glisse vers la gauche ou la droite (ou un numéro de la bande) passe au trou voisin ; la carte glisse pendant que le numéro et la longueur roulent. Deux doigts zooment.
  - 2A · Prendre de la hauteur : depuis la partie, « ··· » puis les jumelles. Le panneau s'efface, la caméra monte jusqu'au parcours entier, l'étiquette devient REPÉRAGE. La croix refait le chemin à l'envers jusqu'à la partie.
  - Mesure 1B : les distances sont écrites sur la carte, dans des cases (de l'origine au point en encre, du point au drapeau en gris), et il ne reste que MOI · DÉPART · LIBRE en bas. Sans GPS sur le parcours, MOI est grisé et la mesure part du départ.
  - Mesure 2A : la mesure s'ouvre depuis « ··· » en partie (elle était inaccessible depuis le lot 3a) ou avec la règle de Repérage. Le point part de toi en laissant un trait, puis les chiffres arrivent. « ··· » devient la croix qui ferme.
  - 3A, 3B, 3C : on déplace le point au doigt, les chiffres suivent sans animation ; LIBRE détache l'origine (elle se pose à 100 m du point si la distance le permet) ; un appui long dessine un cercle autour du point, puis les arcs tous les 50 m sortent un à un.
  - Sur un trou, la carte de Repérage prend la texture fine du trou une fois la caméra arrivée.
  - Les anciens boutons sur la carte (jumelles, règle, Reprendre, fiche du trou) disparaissent.
  - Les panneaux posés sur la carte ont un papier à 99,6 % d'opacité : sans ce presque rien, Chrome (en test) ne dessinait pas le haut de la carte.
- **Lot 5 · Compte, statistiques et édition du parcours** (16 décembre 2026)
  - P4A · Mon compte : la pastille 2 (initiale dans un carré, statut ABONNÉ en or, VIP en vermillon sombre, MASTER encre et or, DEPUIS …), puis un tableau à doubles filets : Mes parties, Statistiques, Espace master ou Mes relevés, Invités, Pseudo, Face ID, Signaler un problème, Bulles d'aide, Confidentialité. Se déconnecter en bas.
  - P4D · Espace membre : E-MAIL, Recevoir le code, Face ID, et une seule petite ligne.
  - P4B · Mes parties : un tableau DATE, PARCOURS, SCORE ; une partie en cours montre son trou.
  - Statistiques : RÉSUMÉ, CLUBS, TROUS, ÉVOLUTION en haut. Clubs : la règle C3 (les écarts entre clubs en vermillon) et, en touchant un club, sa distance coup par coup (C6). Trous : la carte du trou et ses chiffres (T2). Évolution : la courbe E1 avec sa moyenne et la période, puis les records.
  - B · Édition sur la carte (VIP et master) : dans « ··· », le drapeau. TROU 1 | ÉDITION : on choisit P ou une couleur de départ, la carte cadre le repère, puis PLACER. La mesure GPS dure 20 s (un filet vermillon avance, la précision et ses barres), ou, pour le master, À LA MAIN : la mire reste au centre et la carte glisse dessous, puis POSER ICI. Ensuite l'écart en vermillon et la précision, REFAIRE | ENVOYER (APPLIQUER pour le master). La croix ramène à la partie.
  - Espace master et Mes relevés : même papier, onglets carrés, vignettes couleur papier, REFUSER | VALIDER. Sur l'accueil, une ligne « 2 relevés à valider ».
  - Le rond orange et sa cascade disparaissent.
- **Lot 6 · Finitions** (16 décembre 2026)
  - P1D · À plusieurs (hôte) : ×, À PLUSIEURS et 2/4 en haut ; le QR à gauche, le code en grand, le parcours et le trou ; les joueurs en lignes ; LANCER LA PARTIE · 2 JOUEURS. Le grand QR n'a plus de consigne.
  - P1C · Rejoindre : CODE et quatre cases carrées (la case en cours est encadrée), la caméra si le téléphone la permet, REJOINDRE. Puis l'invitation : PRÉNOM, DÉPART en cases, REJOINDRE LA PARTIE. L'attente de l'hôte : une case EN ATTENTE DE PAUL · 4821 en haut, les joueurs en bas.
  - En partie à plusieurs : la bande des joueurs est une rangée de cases sous l'en-tête (la vôtre encadrée) ; le classement et la carte de score ont des onglets carrés. L'écran « Gardez cette partie » ne garde que l'e-mail et le code.
  - Bulles d'aide : papier, filet encre, cadre vermillon carré. Elles montrent ce qui existe aujourd'hui : REPÈRES et Repérage sur l'écran du parcours, COUP, le menu « ··· », la règle de Repérage, puis MOI · DÉPART · LIBRE et le point de la mesure (aussi en partie). Elles ne passent jamais par-dessus les statistiques, l'Espace master, l'édition du trou ni À plusieurs.
  - Réduire les animations : avec le réglage de l'iPhone, plus rien ne glisse ni ne s'efface, partout (aussi dans les écrans des lots 4 à 6), et le réglage est suivi même s'il change pendant que l'app est ouverte.
  - Le panneau du coup choisi et celui de la pénalité ont le même papier à 99,6 % que les autres panneaux posés sur la carte.

- **Lot 7 · Première modification visuelle** (17 décembre 2026, planches de la page « 17 décembre » de la toile)
  - 1A · Le drapeau : un fanion rectangulaire vermillon sur un mât fin ; le trou est un anneau d'encre sur un rond de papier. Tout est dessiné d'un seul tenant, par-dessus le relief : plus rien n'est coupé. Les drapeaux des trous voisins prennent la même forme, en gris et plus petits.
  - 2B · Toi sur la carte : un point bleu cerclé de papier, et la précision en bleu clair avec un filet fin ; par-dessus le relief, à la même taille quel que soit le zoom.
  - 3A · L'onde lente : un anneau fin et bleu part du point toutes les 2,6 s. Avec « Réduire les animations », rien ne bouge.
  - 8A · Le signal GPS : la barre noire disparaît ; une 3e case dans l'en-tête, à côté de TROU et PAR : un point et GPS. Vert jusqu'à 5 m de précision, orange jusqu'à 10 m, rouge au-delà, rond vide loin du golf ou sans GPS. La case s'efface pendant l'édition du trou.
  - Menu « ··· » : la maison disparaît ; en haut, les deux piquets (10B) ouvrent la feuille des pénalités ; puis la carte de score, Mesurer, Repérage, le drapeau d'édition en vermillon (9A, VIP et master) ; la sortie vermillon (5A) est à part, sous la colonne.
  - 4F · Sortir : la case sortie ouvre une fenêtre au milieu de l'écran, trois lignes avec leur icône : MENU PRINCIPAL (l'accueil, la partie reste en cours), ABANDONNER (garder le doigt appuyé 1,8 s, le vermillon remplit la ligne ; lâcher avant n'abandonne pas) et RETOUR À LA PARTIE.
  - Carte de score : plus de ligne Pénalité, plus de ligne Bulles d'aide, plus de boutons ABANDONNER et ACCUEIL ; la croix sans cadre. Le tableau est posé comme celui des parcours sur l'accueil : son haut à 38,2 % de la hauteur de l'écran (la section d'or), remonté s'il ne tient pas.
  - 10C · La feuille aux piquets : PÉNALITÉ et la croix, puis deux cases sans « +1 » ni phrase : le piquet blanc (HORS LIMITES · BALLE PERDUE) et les piquets rouge et jaune (ZONE À PÉNALITÉ · INJOUABLE). Les messages qui suivent n'affichent plus « +1 ».
  - 10D · Le piquet reste sur la carte : le coup pénalisé garde un petit piquet planté à gauche de son repère, blanc après un hors-limites, rouge après une zone.
  - 6E + 6F + 6I + 6J · L'écran du parcours : la caméra se penche (la distance est réglée pour que tout le parcours tienne entre l'en-tête et le panneau, sur les quatre parcours) ; la carte de tout le parcours est gravée (contours plus marqués, greens et départs un ton plus foncés ; l'épaisseur du trait est réglée par parcours pour rester celle du Phare à l'écran) ; chaque trou en pointillés avec son numéro dans une case ; tes trous à l'encre, les autres effacés (TROUS et 1ER TROU), le premier en vermillon ; à l'ouverture, une fois l'écran découvert, les tracés se dessinent l'un après l'autre dans l'ordre du jeu.
  - 7C · DÉPART : le bouton reste à l'encre ; au toucher, le vermillon le traverse en 0,3 s, puis la caméra plonge. Pareil pour REPRENDRE.
  - 5B + 5E · Sur l'accueil : la ligne de la partie en cours glisse vers la gauche et laisse voir l'icône sortie vermillon ; la toucher abandonne la partie gardée sur ce téléphone. Toucher la ligne (sans glisser) reprend toujours la partie ; toucher une ligne ouverte la referme.
  - Bulles d'aide (page « Bulles d'aide » de la toile) : on ne garde que la partie et la mesure. Au premier trou, sur COUP : « Sur votre balle, touchez COUP. » (Balle dans le trou : gardez le doigt dessus.), puis sur le point GPS : « Le signal GPS. » (Vert : précis à 5 m. Orange : à 10 m. Rouge : au-delà.). Après le premier coup, sur ce coup : « Touchez un coup pour le déplacer. », puis sur « ··· » : « Pénalité, carte de score, mesure, repérage et sortie. » Dans la mesure : « Depuis vous, le départ, ou un point libre. », puis sur le point : « Le point sur la carte. » (Gardez le doigt dessus : les arcs apparaissent.). Plus de bulle sur l'accueil, l'écran du parcours, Repérage, la fenêtre Sortir ni la carte de score ; la carte de score n'ajoute plus sa ligne « Bulles d'aide » (le réglage reste dans Mon compte).
  - Bulles d'aide, l'allure (page « Bulles · placement et animation » de la toile, P3 + A4) : plus de boîte ni de trait. Quatre repères d'angle vermillon entourent la cible, un filet vermillon en part une fois et s'efface (comme le point du joueur), puis le texte se pose à côté sur le papier, à la largeur de l'écran. Sur COUP, il prend la place du panneau du bas (la distance revient quand la bulle part). La bulle « déplacer un coup » attend que le coup se voie au-dessus du panneau. Avec « Réduire les animations », tout apparaît d'un coup.

- **Lot 8 · Retours du premier essai sur teeline.eu** (17 décembre 2026, le soir)
  - Le haut de l'écran n'est plus flou dans l'app posée sur l'écran d'accueil : depuis iOS 26 (et nettement avec iOS 27), le système floute le haut des apps web qui passent sous la barre d'état. La barre d'état est maintenant « default » (elle prend la couleur du papier) et une bande invisible, fixée tout en haut, lui donne sa couleur. Ce réglage est lu à l'installation : il faut supprimer l'icône et la remettre sur l'écran d'accueil.
  - D'un trou à l'autre en partie : la caméra fait le trajet en 1,4 s, adoucie au départ et à l'arrivée (avant : 0,3 s environ). En Repérage, glisser d'un trou au suivant prend 0,65 s (avant 0,42 s).
  - Le point GPS de l'en-tête se touche : la vue se pose sur toi et se rapproche (environ 130 m de haut), comme « recentrer » sur une carte. Le retoucher rend la vue du trou ; changer de trou aussi. Sans position GPS, la vue se pose sur la balle.
  - Numéros des trous voisins : même taille à l'écran quel que soit le zoom (avant : 13 m sur le terrain, minuscules de loin et énormes de près), posés à droite du fanion gris et devant lui. Le drapeau du trou joué passe devant eux.
  - Plus aucune bulle d'aide : `tuto.js` est retiré, et la ligne « Bulles d'aide » de Mon compte avec lui.
  - ABANDONNER : garder le doigt appuyé 1,2 s (avant 1,8 s).
  - Écran du parcours : le premier trou n'est plus en vermillon ; son numéro est à l'encre pleine (chiffre papier) et son tracé un peu plus épais.
  - Le cercle qui bat autour du point bleu est dessiné en CSS, posé sur la carte : il reste fluide quand la carte se met au repos (l'image 3D passe alors à 16 images par seconde pour économiser la batterie, et le cercle saccadait).
  - Drapeaux des trous voisins : de nouveau gris (un commentaire mal placé masquait la fin d'une ligne, ils étaient passés en vermillon pendant une vingtaine de minutes).

- **Lot 9 · La carte en aplats, piste H2b « tonte marquée »** (18 décembre 2026, page « Carte · sur un trou » de la toile)
  - Fairways en vert sauge avec des bandes de tonte, greens et départs plus soutenus, bunkers clairs, eau gris-bleu, rough un peu plus chaud. Sur tout le parcours (donc aussi sur l'écran du parcours) et sur le trou joué, pour qu'on ne voie pas de coupure autour du trou.
  - Le trou joué (en partie et en Repérage) garde maintenant les traits de la gravure : avant, il était peint à part en traits très fins, et on ne le distinguait presque plus.
- **Lot 10 · Les corrections de l'audit** (18 décembre 2026, page « Audit · 18 décembre » de la toile)
  - Couleurs : vert sous le par, rouge au-dessus (écart, mot du résultat, Mes parties) ; les cases sous le par en vert sur la carte de score ; ABANDONNER et le GPS faible en rouge. Le vermillon garde la cible.
  - Partie : la précision du GPS écrite quand elle baisse (« ±8 m ») ; AU DRAPEAU en 13 px ; le mot du résultat de fin de trou en grand.
  - Carte de score : le score ne compte que les trous finis (plus de −4 après un coup) ; le trou en cours sans couleur ; la nuit seulement si elle tombe avant la fin estimée.
  - Fin de partie : la maison à la place de la croix, ‹ pour revenir corriger un trou, et toucher le numéro d'un trou y emmène.
  - Lisibilité : Mesure en 44 px (MOI retiré sans position), Sortir et Pénalité plus grands, étiquettes en 12 px, couleur des repères écrite, numéros des trous en 12 px, tableau et grille de Repérage, onglets des statistiques en 44 px, « Pars sauvés » au lieu de « Scrambling ».
  - Un seul nom par parcours (« Le Phare »), les sigles des clubs comme au choix du club, plus de ligne « Invités », le même en-tête sur Vos données.
  - Écran du parcours : le bord du dessin s'efface au lieu d'être coupé ; sur ordinateur et tablette, les panneaux restent dans une colonne au centre (avant, le panneau du parcours sortait de l'écran).

À la bascule : copier ces fichiers à la racine, remettre `RACINE` à `''` (ou retirer la constante), reprendre le manifeste et le service worker de la racine, puis supprimer ce dossier.
