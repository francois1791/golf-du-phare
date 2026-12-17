# Comptes Tee Line : mise en route (à faire une seule fois)

Tant que `config.js` est vide, l'app marche comme avant, sans comptes.
Compter 20 minutes. Tout est gratuit.

## 1. Créer le serveur (Supabase, gratuit)

1. Aller sur https://supabase.com, « Start your project », se connecter avec GitHub.
2. « New project » :
   - Name : `tee-line`
   - Database password : cliquer « Generate a password », le garder dans le trousseau iCloud (Claude n'en a pas besoin).
   - Region : **West EU (Paris)**. C'est ce qui garde les données en Europe.
   - Plan : Free.
3. Attendre 2 minutes que le projet soit prêt.

Bon à savoir : sur l'offre gratuite, un projet sans aucune connexion pendant 7 jours est mis en pause (rien n'est perdu, un clic sur « Restore » le relance).

## 2. Créer les tables

1. Menu de gauche : **SQL Editor** puis « New query ».
2. Copier tout le contenu de `supabase/schema.sql`, le coller, cliquer **Run**.
3. Le message « Success. No rows returned » veut dire que c'est bon.

## 3. Régler la connexion

**Authentication > Sign In / Providers > Email** :
- Enable Email provider : oui
- Confirm email : oui
- Email OTP length : 6

**Authentication > URL Configuration** :
- Site URL : `https://teeline.eu/`

**Authentication > Passkeys** (Face ID) :
- Activer
- RP Display Name : `Tee Line`
- RP ID : `teeline.eu`
- RP Origins : `https://teeline.eu`

Le 17 décembre 2026, le site est passé de `francois1791.github.io` à `teeline.eu` : les Face ID enregistrés avant ne marchent plus. Chacun se reconnecte une fois par email, puis réactive Face ID dans Mon compte. Ne plus changer de domaine : chaque changement refait perdre les Face ID.

**Authentication > Emails > Templates** : dans **Confirm signup** ET **Magic Link**, remplacer le contenu par :

- Subject : `Votre code Tee Line`
- Body :

```html
<h2>Tee Line</h2>
<p>Votre code de connexion :</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>Il expire dans une heure. Si vous n'avez rien demandé, ignorez cet email.</p>
```

Le code se tape dans l'app : un lien ne marcherait pas bien depuis l'app installée sur l'écran d'accueil de l'iPhone.

## 4. Donner les clés à Claude

**Project Settings > API Keys** : copier
- le **Project URL** (`https://xxxx.supabase.co`)
- la **Publishable key** (`sb_publishable_…`)

et les envoyer dans le fil. Ces deux valeurs sont publiques (elles finissent dans l'app), ce n'est pas un secret.
Ne jamais envoyer la **secret key** ni le mot de passe de la base.

## 5. Devenir « master »

Après s'être inscrit une première fois dans l'app, dans **SQL Editor** :

```sql
update public.profils set type_compte = 'master'
  where id = (select id from auth.users where email = 'ton.adresse@exemple.fr');
```

Pour passer quelqu'un en abonné, même chose avec `'abonne'`. (Le type « pro » existe encore dans la base mais ne donne aucun droit : ne pas l'utiliser.)

## Limite des emails en phase de test

L'expéditeur d'emails fourni par Supabase n'envoie qu'aux membres de l'équipe du projet, et 2 emails par heure au maximum.
- Pour tester avec un 2e téléphone : **Organization > Team > Invite** avec l'adresse de l'autre personne.
- Avant d'ouvrir à tout le monde : brancher un expéditeur gratuit comme Brevo (français, 300 emails par jour) dans **Authentication > Emails > SMTP Settings**.

## Plus tard : « Se connecter avec Apple »

Demande un compte Apple Developer (99 $ par an). Une fois pris, mettre `APPLE = true` dans `config.js` et suivre le guide « Login with Apple » de Supabase.

## Changements de base automatiques (depuis le chantier 3)

Les changements de base sont dans `supabase/migrations/`. À chaque fusion sur `main`, GitHub les applique
tout seul sur Supabase (fichier `.github/workflows/supabase.yml`). Plus besoin de SQL Editor.

Réglage à faire une seule fois :
1. Supabase > ton avatar > **Account preferences** > **Access Tokens** > **Generate new token**. Copie-le.
2. Supabase > projet tee-line > **Project Settings** > **Database** > **Reset database password**. Copie le nouveau
   mot de passe (l'app ne s'en sert pas, rien ne casse).
3. GitHub > dépôt teeline > **Settings** > **Secrets and variables** > **Actions** > **New repository secret** :
   - nom `SUPABASE_ACCESS_TOKEN`, valeur = le jeton de l'étape 1 ;
   - nom `SUPABASE_DB_PASSWORD`, valeur = le mot de passe de l'étape 2.

Pour vérifier : GitHub > onglet **Actions** > « Base Supabase » doit être vert après la fusion.

## Jouer à plusieurs (chantier 5) : 2 cases à cocher une seule fois

La base se met à jour toute seule à la fusion (`migrations/20261213220000_jouer_a_plusieurs.sql`).
Il reste deux réglages que seul le tableau de bord Supabase permet :

1. **Authentication > Sign In / Providers** (en haut : « User Signups ») > cocher **Allow anonymous sign-ins** > Save.
   Sans ça, un invité qui scanne le QR voit « Les invités ne sont pas encore activés ».
2. Même page > cocher **Allow manual linking** > Save.
   Sans ça, l'invité ne peut pas « garder sa partie » en ajoutant son email à la fin.

Invités : un compte provisoire sans email. S'il ne garde pas sa partie, il est effacé au bout de 7 jours
(tâche planifiée `pg_cron` si l'extension est disponible ; sinon lancer à la main dans SQL Editor :
`select public.purger_invites_anonymes();`).

## Sauvegardes

L'offre gratuite de Supabase ne sauvegarde pas la base. Le workflow « Sauvegarde de la base »
(`.github/workflows/sauvegarde.yml`) le fait chaque nuit :

- il appelle le serveur, ce qui compte comme de l'activité : la base n'est pas mise en pause ;
- il exporte la structure, les données et les rôles, chiffre le tout et le garde 30 jours
  (onglet **Actions** du dépôt, puis le dernier passage, section *Artifacts*).

**Réglage unique** : dans GitHub, *Settings > Secrets and variables > Actions > New repository secret*,
nom `SAUVEGARDE_PHRASE`, valeur = une longue phrase secrète. Garde-la aussi dans ton gestionnaire
de mots de passe : sans elle, une sauvegarde est illisible.

**Restaurer** (sur un ordinateur, avec l'aide de Claude) :

```
gpg -d tee-line-AAAA-MM-JJ.tar.gz.gpg | tar xzf -
psql "<adresse de la base>" -f sauvegarde/roles.sql -f sauvegarde/structure.sql -f sauvegarde/donnees.sql
```
