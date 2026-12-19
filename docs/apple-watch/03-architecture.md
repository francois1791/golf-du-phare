# 03 · Architecture : les briques et ce qui circule entre elles

## Les mots du schéma

- **Web app** : l'app actuelle (HTML, JS, Three.js). Dans l'iPhone, elle tourne dans une « vue web » fournie par Capacitor.
- **Pont natif** (plugin `TeeNatif`) : un petit fichier Swift dans l'app iPhone. La web app l'appelle en JavaScript ; lui parle à la montre, aux widgets et à la Live Activity, ce que le JavaScript ne peut pas faire seul [S13].
- **App Group** : un dossier partagé, sur l'iPhone, entre l'app et ses extensions (widgets, Live Activity). Même chose sur la montre entre l'appli montre et ses complications. **Les deux dossiers ne se voient pas** : la montre et l'iPhone échangent par WatchConnectivity.
- **WatchConnectivity** : le canal Bluetooth / Wi-Fi d'Apple entre l'iPhone et la montre [S8].
- **TeeCore** : du code Swift commun (calcul des distances, détection du trou, format des parties), utilisé par l'appli montre, les widgets et le pont natif. Écrit une fois.
- **Extension** : un petit programme à part que le système lance quand il en a besoin (dessiner un widget, une Live Activity, une complication).

## Schéma des briques

```mermaid
flowchart LR
  subgraph IPHONE["iPhone"]
    WEB["Web app Tee Line<br/>(HTML, JS, Three.js)<br/>dans Capacitor"]
    PONT["Pont natif TeeNatif<br/>(plugin Swift local)"]
    GRP_I[("App Group iPhone<br/>etat.json, widget.json")]
    WID_I["Extension widgets iPhone<br/>écran d'accueil, écran verrouillé<br/>+ Live Activity"]
    LS[("localStorage<br/>parties, file d'envoi")]
    WEB <-- "window.Capacitor" --> PONT
    WEB --- LS
    PONT --> GRP_I
    GRP_I --> WID_I
    PONT -- "ActivityKit" --> WID_I
  end

  subgraph MONTRE["Apple Watch"]
    APPW["Appli montre (SwiftUI)<br/>séance golf, GPS, capteurs<br/>détection des coups"]
    GRP_W[("App Group montre<br/>packs, partie en cours")]
    WID_W["Extension complications<br/>et Smart Stack"]
    SANTE[("Santé<br/>séance golf + trajet")]
    APPW --> GRP_W --> WID_W
    APPW -- "HealthKit" --> SANTE
  end

  CORE["TeeCore (Swift partagé)<br/>distances, trou auto, formats"]
  CORE -.-> PONT
  CORE -.-> APPW
  CORE -.-> WID_I
  CORE -.-> WID_W

  PONT <-- "WatchConnectivity<br/>packs, parties, état" --> APPW
  WID_I -. "Live Activity copiée<br/>dans la Smart Stack (iOS 18 / watchOS 11)" .-> MONTRE

  SUPA[("Supabase (UE)<br/>enregistrer_partie<br/>surcharges")]
  WEB <-- "HTTPS, quand il y a du réseau" --> SUPA
```

## Qui fait quoi

| Brique | Langage | Rôle | Fichiers prévus |
|---|---|---|---|
| Web app | JS (sans build) | Ce qu'elle fait déjà + fabriquer le pack montre de chaque parcours (après corrections VIP) + importer les parties de la montre dans la file d'envoi (`ranger()`). | Un module `natif.js` (à créer plus tard), qui ne fait rien hors de l'app iPhone. |
| Pont natif `TeeNatif` | Swift | Reçoit les ordres du JS : envoyer un pack à la montre, démarrer / mettre à jour / finir la Live Activity, écrire `widget.json`. Renvoie au JS les parties reçues de la montre. | `ios/App/App/TeeNatif/` |
| Extension widgets iPhone | SwiftUI | Widgets d'écran d'accueil et d'écran verrouillé, Live Activity (avec sa vue Smart Stack). | `ios/App/TeeLineWidgets/` |
| Appli montre | SwiftUI | Tout le jeu sur la montre, **seule**, sans iPhone ni réseau. | `ios/App/TeeLineWatch/` |
| Extension complications | SwiftUI | Complications, widgets de la Smart Stack, contrôles. | `ios/App/TeeLineWatchWidgets/` |
| TeeCore | Swift (paquet) | Calculs et formats partagés, testés seuls sur un Mac. | `natif/TeeCore/` |
| Supabase | SQL | Inchangé pour la v1. Colonnes en plus proposées dans 04 (fichiers, pas appliqués). | `docs/apple-watch/migrations-proposees/` |

Pourquoi une appli montre **native** plutôt qu'un plugin « tout JS » : la montre ne fait pas tourner de web [mission, et S16 : le plugin officiel ne sait afficher que du texte et des boutons]. Et la détection des coups doit tourner sur la montre, au poignet, sans iPhone à portée.

Pourquoi un **plugin maison** plutôt que `@capgo/capacitor-watch` [S14] et `@capgo/capacitor-live-activities` [S15] : on a besoin de trois choses liées (montre, App Group, Live Activity) qui partagent TeeCore ; un seul petit fichier Swift fait moins de dépendances qu'en ajouter deux dont la compatibilité Capacitor 8 et la licence sont à vérifier. **Plan B** si le plugin maison bloque : `@capgo/capacitor-watch`, décidé à la fin du spike S2.

## Les flux de données

### 1. Avant la partie : le pack parcours part sur la montre

1. La web app ouvre un parcours et applique les corrections VIP (comme aujourd'hui).
2. Elle fabrique le **pack montre** (6 à 20 Ko, voir 04) et l'envoie au pont : `TeeNatif.envoyerPack({id, version, pack})`.
3. Le pont l'écrit dans un fichier et l'envoie par `transferFile` [S8] (livré même si l'appli montre est fermée).
4. La montre le range dans son App Group. Les packs restent sur la montre : **la montre n'a plus besoin de l'iPhone pour jouer sur ce parcours.**

Repli : les 4 packs actuels sont aussi **livrés dans l'appli montre** à l'installation (≈ 50 Ko au total), pour qu'une montre neuve marche dès le premier jour.

### 2. Pendant la partie, avec la montre (cas principal)

```mermaid
sequenceDiagram
  participant J as Joueur
  participant M as Appli montre
  participant S as Santé
  participant I as iPhone (pont + web app)
  J->>M: Complication puis JOUER (2 gestes)
  M->>S: séance golf démarre (garde l'appli active)
  loop chaque coup
    M->>M: GPS + capteurs : swing détecté
    M->>J: vibration « coup »
    J-->>M: rien (= confirmé) ou double tap / couronne pour corriger
    M->>M: coup écrit dans la partie (fichier local)
  end
  M-->>I: transferUserInfo à chaque trou fini (si l'iPhone est à portée, sinon en file d'attente)
  J->>M: FIN (ou dernier trou détecté)
  M->>S: séance golf enregistrée
  M->>I: transferFile : partie complète
  I->>I: web app : ranger(partie, coups) puis envoi à Supabase dès qu'il y a du réseau
```

- **Sans réseau** : rien ne change pendant la partie. Tout est calculé sur la montre.
- **iPhone loin** (dans le sac, la voiture) : la montre garde tout ; WatchConnectivity livre les messages en file d'attente quand les deux se retrouvent [S8].
- **iPhone éteint ou sans Tee Line ouvert** : la partie attend sur la montre. Elle arrive dans « Mes parties » à la prochaine ouverture de Tee Line sur l'iPhone.

### 3. Pendant la partie, avec l'iPhone seul (pas d'appli montre)

1. La web app démarre une **Live Activity** par le pont au lancement de la partie (l'app est au premier plan, c'est obligatoire [S10]).
2. À chaque coup, trou fini ou nouveau trou, la web app envoie le nouvel état (≈ 200 octets, limite 4 Ko [S10]).
3. iOS 18 et watchOS 11 copient d'eux-mêmes la Live Activity dans la Smart Stack de la montre [S4].

**Limite** : une Live Activity ne reçoit pas la position [S10], et la vue web de l'iPhone s'endort écran verrouillé. Donc la distance affichée est celle du **dernier geste dans l'app**, pas une distance en direct. Pour du direct, il faudra que le pont natif suive le GPS lui-même en arrière-plan (étape 5 du plan, décision à prendre).

### 4. Après la partie

- La partie montre arrive dans la file d'envoi existante (`parties.js`) : mêmes règles qu'aujourd'hui (compte connecté seulement, invité gardé 24 h).
- Les widgets iPhone relisent `widget.json` (dernière partie, score) ; le pont demande leur rafraîchissement.
- Si la collecte de données capteurs est acceptée (voir 05 et 09), les fenêtres de capteurs partent à part, plus tard, en Wi-Fi.

## Ce qui reste volontairement hors de la v1

- La montre qui parle directement à Supabase (il faudrait y ranger la clé de connexion du joueur).
- Le miroir en direct des coups de la montre sur la carte 3D de l'iPhone.
- Le multijoueur (il est déjà mis de côté dans l'app).
