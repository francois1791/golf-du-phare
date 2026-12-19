# Tee Line sur Apple Watch · Résumé pour François

19 décembre 2026. Plan seulement : aucune ligne de l'app n'a changé.

## Ce qu'on construit

1. **Une Live Activity** sur l'iPhone : le trou, les coups et le score sur l'écran verrouillé. Depuis iOS 18 et watchOS 11, elle apparaît **toute seule** sur la montre, sans appli montre [S4]. C'est le gain le plus rapide.
2. **Des widgets** iPhone (dernière partie, golf le plus proche) et des **complications** sur le cadran de la montre.
3. **Une vraie appli montre** (en Swift, le langage d'Apple, car la montre ne sait pas faire tourner la web app) : trou deviné tout seul, distances avant / centre / arrière du green et aux obstacles, score, **sans réseau et sans iPhone dans la poche**. La partie arrive dans « Mes parties » au retour.
4. **Le mode rapide** : 2 gestes pour lancer la partie, puis rien. La montre sent chaque swing, vibre « COUP 2 · 142 M », et on corrige en un geste si besoin. D'abord avec des règles simples, puis avec un modèle appris sur tes propres swings.
5. La partie enregistrée comme **séance « Golf » dans Santé**, et un **mode compétition** conforme à la règle 4.3 [S17].

L'iPhone reste en web + Capacitor. On ajoute un petit « pont » en Swift pour parler à la montre, aux widgets et à la Live Activity.

## Dans quel ordre, en combien de temps

| Quand | Quoi | Jours de travail |
|---|---|---|
| Semaines 1 à 4 | Prérequis + **4 petits prototypes jetables** : Live Activity depuis l'app, enregistreur montre + liaison iPhone, swings au practice, batterie sur 18 trous. Puis **décision go / no-go**. | ~12 |
| Mois 2 à 3 | Live Activity et widgets, appli montre v1 (jouer sans iPhone), mode rapide avec détection par règles, complications, Santé, mode compétition | ~30 |
| Mois 4 | Détection apprise (Core ML), bêta TestFlight, App Store | ~19 |

Soit **~60 jours de travail**, environ **4 mois à 4 jours par semaine**, plus ~20 sorties terrain (practice et parties). Détail : [07-plan-attaque.md](07-plan-attaque.md), tâches : [backlog.md](backlog.md).

## Les 3 risques principaux

1. **La batterie.** GPS + capteurs à 200 et 800 mesures par seconde pendant 4 h 30. Repère publié : ~10 h d'entraînement sur une Series, 18 h sur une Ultra [S19]. Objectif : **≤ 50 %** d'une Series pour 18 trous. Mesuré dès le 4e prototype, avant toute vraie appli.
2. **Les fausses alertes.** Un swing d'essai pris pour un coup, et le joueur coupe le mode rapide. Parade : « le dernier swing au même endroit gagne », vibration seulement quand tu repars, objectif **≤ 2 fausses alertes par 9 trous** avant toute bêta.
3. **La partie native.** Xcode, signatures, 5 « cibles » (l'app, l'appli montre, 2 extensions de widgets, le code partagé). Parade : Claude écrit tout le Swift, une cible à la fois, un pas-à-pas clic par clic à chaque étape.

Tous les risques : [09-risques.md](09-risques.md).

## Les décisions à prendre

1. **Compte Apple Developer** (99 € par an) : nécessaire, sauf surprise, pour Santé, la montre et TestFlight. Sans lui, on s'arrête à la Live Activity.
2. **Ta montre** : modèle et version (la détection des coups demande une Series 8 / Ultra ou plus récente, le double tap une Series 9 / Ultra 2 ou plus récente [S2][S3]).
3. **Les pistes visuelles** : écran montre (A « Le chiffre », B « La ligne de jeu », C « Le plan »), widgets, Live Activity, complications. Voir [06](06-mode-rapide-et-ecrans.md). Rien n'est codé avant ton choix.
4. **Le chemin des parties** : montre → iPhone → serveur (recommandé pour la v1) ou montre → serveur directement.
5. **Les données de tes swings** : d'accord pour les enregistrer (practice + 10 parties de 9 trous en jouant comme d'habitude avec COUP sur l'iPhone) afin d'entraîner la détection ? Et plus tard celles de bêta-testeurs volontaires ?

Autres questions, avec l'hypothèse prise en attendant : [questions.md](questions.md).

## Les fichiers

| Fichier | Contenu |
|---|---|
| [01-etat-des-lieux.md](01-etat-des-lieux.md) | Ce qui existe dans le dépôt, ce qu'on réutilise |
| [02-capacites.md](02-capacites.md) | Chaque capacité de la montre : usage, modèles, batterie, verdict |
| [03-architecture.md](03-architecture.md) | Les briques et les flux, avec et sans réseau (schémas) |
| [04-donnees.md](04-donnees.md) | Formats JSON, tailles mesurées, migrations proposées |
| [05-detection-des-coups.md](05-detection-des-coups.md) | Méthode, collecte, objectifs chiffrés |
| [06-mode-rapide-et-ecrans.md](06-mode-rapide-et-ecrans.md) | Gestes, vibrations, pistes visuelles |
| [07-plan-attaque.md](07-plan-attaque.md) | Étapes, critères de fin, dépendances, jours |
| [08-structure.md](08-structure.md) | Dossiers, cibles Xcode, identifiants, branches |
| [09-risques.md](09-risques.md) | Risques, budget batterie, RGPD, tests sur vraie montre |
| [backlog.md](backlog.md) | Tâches d'une journée, Claude ou François |
| [questions.md](questions.md) | Questions ouvertes et hypothèses |
| [sources.md](sources.md) | Pages Apple et autres citées [S1]…[S23] |
| [migrations-proposees/](migrations-proposees/) | SQL proposé, **non appliqué** |
| [`spikes/apple-watch/pack/`](../../spikes/apple-watch/pack/) | Prototype jetable du pack parcours pour la montre |
