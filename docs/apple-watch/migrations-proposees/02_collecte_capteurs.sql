-- PROPOSITION (non appliquée) — Tee Line sur Apple Watch, plan du 2026-12-19.
-- Ne pas copier dans supabase/migrations/ sans relecture : ce dossier part tout seul en production.
--
-- But : recueillir, avec l'accord explicite du joueur, des fenêtres de capteurs de la montre
-- (quelques secondes autour de chaque swing) pour entraîner la détection des coups.
-- Les fichiers eux-mêmes vont dans un espace de stockage privé (Supabase Storage, région UE),
-- bucket « collectes », un dossier par joueur. Ici : le consentement et l'index des fichiers.
-- Rien de médical : pas de cardio, pas de trace GPS continue.
-- Relançable sans risque.

-- 1. Consentements (un par sujet, révocable ; on garde la date)
create table if not exists public.consentements (
  joueur     uuid not null references public.profils(id) on delete cascade,
  sujet      text not null check (sujet in ('collecte_capteurs')),
  accorde    boolean not null,
  version    int not null default 1,           -- version du texte montré au joueur
  le         timestamptz not null default now(),
  primary key (joueur, sujet)
);
alter table public.consentements enable row level security;
drop policy if exists "consentements: les miens" on public.consentements;
create policy "consentements: les miens" on public.consentements for all to authenticated
  using (joueur = auth.uid()) with check (joueur = auth.uid());

-- 2. Index des fichiers de capteurs
create table if not exists public.collectes (
  id         uuid primary key default gen_random_uuid(),
  joueur     uuid not null references public.profils(id) on delete cascade,
  mode       text not null check (mode in ('practice','parcours')),
  montre     text check (char_length(montre) <= 20),    -- ex. Watch7,1
  watchos    text check (char_length(watchos) <= 10),
  poignet    text check (poignet in ('gauche','droite')),
  main       text check (main in ('droitier','gaucher')),
  fenetres   int  check (fenetres between 0 and 2000),
  chemin     text not null check (char_length(chemin) <= 200),   -- <uid>/<fichier> : vérifié par la règle d'insertion
  octets     int  check (octets between 0 and 50000000),
  cree_le    timestamptz not null default now()
);
create index if not exists collectes_joueur on public.collectes(joueur);
alter table public.collectes enable row level security;

drop policy if exists "collectes: lire les miennes ou master" on public.collectes;
create policy "collectes: lire les miennes ou master" on public.collectes for select to authenticated
  using (joueur = auth.uid() or public.est_master());

drop policy if exists "collectes: ajouter si consentement" on public.collectes;
create policy "collectes: ajouter si consentement" on public.collectes for insert to authenticated
  with check (
    joueur = auth.uid()
    and chemin like auth.uid()::text || '/%'
    and exists (select 1 from public.consentements k
                where k.joueur = auth.uid() and k.sujet = 'collecte_capteurs' and k.accorde)
  );

drop policy if exists "collectes: supprimer les miennes" on public.collectes;
create policy "collectes: supprimer les miennes" on public.collectes for delete to authenticated
  using (joueur = auth.uid());

-- 3. Bucket de stockage : à créer dans le tableau de bord Supabase (privé), avec des règles
--    « un joueur n'écrit et ne lit que son dossier <uid>/ ; le master lit tout ».
--    La suppression du compte (déjà en place) doit aussi vider ce dossier : À VÉRIFIER dans supprimer_compte.
