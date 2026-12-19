# 04 · Formats de données

Règles communes :
- **JSON**, clés courtes en français comme dans le reste de l'app.
- Chaque format porte un numéro de version `v`. Un appareil qui reçoit un `v` plus grand que ce qu'il connaît garde l'ancien et demande une mise à jour de l'appli.
- Coordonnées **locales** en **décimètres entiers** (`u: "dm"`), dans le plan du parcours : `x = (lon − lon0) × mx`, `z = −(lat − lat0) × my` (même formule que `toLocal` dans `beta/index.html`). Les coordonnées GPS (lat, lon) ne réapparaissent qu'à l'envoi au serveur, comme aujourd'hui.
- Heures en millisecondes depuis 1970 sur les appareils, en ISO 8601 vers le serveur (comme `build()`).

## 1. Pack parcours allégé pour la montre (`pack`, v1)

Fabriqué par la web app au moment où un parcours est ouvert (après corrections VIP), envoyé par `transferFile`. Prototype de fabrication : [`spikes/apple-watch/pack/faire_pack.py`](../../spikes/apple-watch/pack/faire_pack.py) (jetable ; la vraie version sera en JS).

```json
{
  "v": 1,
  "id": "ilbarritz",
  "rev": "2026-12-19T14:00:00Z",
  "proj": {"lon0": -1.57615, "lat0": 43.4581, "mx": 80804.69, "my": 110574},
  "u": "dm",
  "trous": [
    {
      "n": 1, "par": 4, "hcp": 4,
      "l": {"blanc": 306, "jaune": 274, "bleu": 232, "rouge": 185},
      "ligne": [[-1099, 3174], [-3107, 2507], [-3874, 2195]],
      "dr": [-3874, 2195],
      "g": [[-3828, 2113], [-3868, 2102], [-3923, 2103], "…"],
      "dep": {"blanc": [-1099, 3174], "jaune": [-1132, 3170]},
      "obs": [{"k": "b", "p": [[-3758, 2337], [-3842, 2358], "…"]}]
    }
  ]
}
```

| Clé | Sens |
|---|---|
| `rev` | Date de la dernière correction prise en compte (surcharges VIP). La montre remplace son pack si `rev` est plus récent. |
| `l` | Longueur officielle du trou par couleur de départ (m). |
| `ligne` | Ligne de jeu du trou (départ → points d'appui → drapeau). Sert à deviner le trou joué et à orienter l'écran. |
| `dr` | Drapeau du jour (dernier point de la ligne, corrigé par les VIP). |
| `g` | Contour du green simplifié à 0,5 m près. Vide si les données n'en ont pas : la montre affiche alors seulement la distance au drapeau. |
| `dep` | Départs par couleur. |
| `obs` | Obstacles à moins de 35 m de la ligne de jeu : `b` bunker, `e` eau ; contour simplifié à 1 m près. |

**Tailles mesurées** par le prototype sur les 4 parcours actuels :

| Parcours | Trous | Fichier de l'app | Pack montre | Pack compressé (gzip) | Obstacles gardés |
|---|---|---|---|---|---|
| Le Phare | 18 | 906 Ko | 19,5 Ko | 5,5 Ko | 144 |
| Ilbarritz | 9 | 577 Ko | 9,9 Ko | 3,0 Ko | 29 |
| Chiberta | 18 | 1 440 Ko | 13,8 Ko | 4,8 Ko | 68 |
| L'Impératrice | 9 | 531 Ko | 5,9 Ko | 2,0 Ko | 29 |

**Taille maximale fixée : 64 Ko par pack** (marge ×3 sur le plus gros). Avec ~100 parcours prévus en 6 mois, la montre garde seulement les packs des parcours **joués ou proches** (les 10 plus récents), soit moins d'1 Mo.

**Calcul avant / centre / arrière** : sur la droite joueur → drapeau, on cherche où elle entre dans le contour du green (avant) et où elle en sort (arrière). Le prototype donne, au trou 1 du Phare depuis le dernier point d'appui : avant 84 m, drapeau 98 m, arrière 111 m. Même calcul pour chaque obstacle (« atteindre » / « passer »).

Pas dans le pack v1 : le relief (dénivelé), les fairways, la pente des greens. On les ajoutera en `v: 2` si un usage le demande.

## 2. Partie (`partie`, v1)

Une partie jouée sur la montre est écrite dans un fichier local à chaque coup, puis envoyée à l'iPhone. Son contenu reprend **exactement** les deux objets que fabrique `build()` dans l'app (`[partie, coups]`), pour que l'iPhone n'ait qu'à appeler `ranger(partie, coups)` :

```json
{
  "v": 1,
  "appareil": "montre",
  "partie": {
    "id": "3f1c…", "parcours": "phare", "depart": "white",
    "trou_debut": 1, "debut": "2026-12-20T09:02:11Z", "fin": "2026-12-20T13:31:40Z",
    "total": 88, "trous": 18, "scores": [6, 3, 5, "…"]
  },
  "coups": [ {"…": "voir format 3"} ],
  "sante": {"enregistree": true, "fc_moy": 104, "kcal": 1240}
}
```

- `depart` garde les noms anglais utilisés par l'app (`white`, `yellow`…), le pack les montre en français à l'écran seulement.
- `sante` reste **sur l'iPhone** pour les stats locales ; il n'est **pas** envoyé au serveur en v1 (décision à confirmer, voir questions).
- Taille : la partie seule tient sous la limite serveur de 4 000 octets (`garde_fous_base.sql`) ; 600 coups maximum.

## 3. Coup (`coup`, v1)

```json
{
  "trou": 7, "numero": 2, "genre": "coup",
  "lat": 43.4912345, "lon": -1.5432109,
  "club": "F7", "metres": 142,
  "joue_le": "2026-12-20T10:14:03Z",
  "source": "auto",
  "confiance": 0.93,
  "corrige": false
}
```

| Clé | Sens |
|---|---|
| `genre` | Mêmes valeurs qu'aujourd'hui : `coup`, `penalite`, `perdu`, `drop`, `originale`, `provisoire`, `trou`. |
| `club` | Code du catalogue de `clubs.js` (`DR`, `B3`, `F7`, `PT`…) ou `null`. Deviné par la distance, ou choisi par le joueur. |
| `source` | **Nouveau.** `manuel` (touché par le joueur), `auto` (détecté et laissé tel quel), `auto_corrige` (détecté puis corrigé). |
| `confiance` | **Nouveau.** Note de 0 à 1 donnée par la détection. `null` pour un coup manuel. |
| `corrige` | **Nouveau.** Vrai si le joueur a changé le club, déplacé ou supprimé un coup proposé. Sert à mesurer la qualité de la détection. |

Les coups **refusés** par le joueur (fausses alertes) ne vont pas au serveur, mais la montre les compte (`fausses_alertes` par partie) pour les objectifs de 05.

## 4. Messages entre iPhone et montre (WatchConnectivity)

Une enveloppe unique : `{"t": "<type>", "v": 1, "id": "<uuid du message>", ...}`. L'`id` évite de traiter deux fois le même message.

| `t` | Sens | Canal [S8] | Taille max |
|---|---|---|---|
| `pack` | Nouveau pack parcours (fichier) | `transferFile` | 64 Ko |
| `reglages` | Départ préféré, poignet, mode compétition, clubs moyens | `updateApplicationContext` (le dernier suffit) | 4 Ko |
| `trou` | Trou fini (score, coups du trou) | `transferUserInfo` (file d'attente) | 8 Ko |
| `partie` | Partie complète en fin de jeu | `transferFile` | 64 Ko |
| `etat` | Trou, score, distance en direct quand les deux sont proches | `sendMessage` (seulement si joignable) | 1 Ko |
| `capteurs` | Fenêtres de capteurs pour l'entraînement (si consentement) | `transferFile`, en charge et en Wi-Fi | 5 Mo par fichier |

## 5. État pour la Live Activity (`ContentState`, v1)

```json
{"trou": 7, "par": 4, "coups": 2, "score": "+3", "dist": 142, "maj": 1797160000000, "fin": false}
```

Environ 100 octets ; la limite d'Apple est 4 Ko pour l'ensemble [S10]. Les données fixes (nom du parcours, nombre de trous) vont dans les attributs de départ.

## 6. Données des widgets iPhone (`widget.json`, v1)

Écrit dans l'App Group par le pont à chaque fin de partie et à l'ouverture de l'app :

```json
{"v": 1, "derniere": {"parcours": "Le Phare", "date": "2026-12-20", "total": 88, "par": 69, "trous": 18},
 "saison": {"parties": 14, "moyenne": 91.2}, "proche": {"id": "phare", "nom": "Le Phare", "km": 1.2}}
```

Taille maximale : 16 Ko. Aucune position du joueur dedans, seulement une distance arrondie.

## 7. Fenêtre de capteurs (collecte pour la détection, v1)

Un fichier binaire par séance, découpé en fenêtres de 4 secondes autour de chaque « candidat swing » (voir 05). En tête, un JSON :

```json
{"v": 1, "montre": "Watch7,1", "watchos": "26.2", "poignet": "gauche", "couronne": "droite",
 "main": "droitier", "mode": "practice", "fenetres": [{"t": 1797160000000, "etiquette": "F7", "dm_hz": 200, "acc_hz": 800}]}
```

Puis, par fenêtre : 800 échantillons de mouvement (rotation, gravité, accélération utilisateur, orientation : 13 nombres de 4 octets) et 3 200 échantillons d'accélération brute (3 nombres de 4 octets) ≈ **80 Ko par fenêtre**, soit ~6 Mo pour 72 swings. Le format exact des échantillons dépend des champs de `CMDeviceMotion` et `CMAccelerometerData` : **À VÉRIFIER** pendant le spike S3.

## 8. Migrations Supabase proposées (non appliquées)

Rien n'est mis dans `supabase/migrations/` : ce dossier part tout seul en production quand il change sur `main` (workflow `supabase.yml`). Les propositions sont ici :

- [`migrations-proposees/01_source_des_coups.sql`](migrations-proposees/01_source_des_coups.sql) : colonnes `source`, `confiance`, `corrige` sur `coups`, `appareil` sur `parties`, et nouvelle version de `enregistrer_partie` qui les accepte (les anciennes apps continuent de marcher : valeurs par défaut).
- [`migrations-proposees/02_collecte_capteurs.sql`](migrations-proposees/02_collecte_capteurs.sql) : table `consentements` et table `collectes` (métadonnées des fichiers capteurs, fichiers dans un espace de stockage privé en Europe), lecture réservée au joueur et au master.

Quand une étape en aura besoin, on copiera le fichier dans `supabase/migrations/` avec une date, dans sa propre PR, après relecture.
