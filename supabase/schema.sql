-- Tee Line : base de données des comptes (chantier 2)
-- À coller tel quel dans Supabase > SQL Editor > New query, puis « Run ».
-- On peut le relancer sans risque : il ne recrée que ce qui manque.

-- 1. Types de compte -------------------------------------------------------
do $$ begin
  create type public.type_compte as enum ('gratuit','abonne','pro','master');
exception when duplicate_object then null; end $$;

-- 2. Profils : une ligne par joueur inscrit ---------------------------------
-- Rien d'autre que le pseudo et le type de compte. L'adresse email reste
-- dans la partie « Auth » de Supabase, jamais copiée ici.
create table if not exists public.profils (
  id          uuid primary key references auth.users(id) on delete cascade,
  pseudo      text check (char_length(pseudo) between 1 and 30),
  type_compte public.type_compte not null default 'gratuit',
  cree_le     timestamptz not null default now()
);

-- Profil créé automatiquement à l'inscription
create or replace function public.creer_profil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profils(id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists apres_inscription on auth.users;
create trigger apres_inscription after insert on auth.users
  for each row execute function public.creer_profil();

-- 3. Invités : profils sans compte créés par un abonné (multijoueur plus tard)
create table if not exists public.invites (
  id        uuid primary key default gen_random_uuid(),
  hote      uuid not null references public.profils(id) on delete cascade,
  pseudo    text not null check (char_length(pseudo) between 1 and 30),
  cree_le   timestamptz not null default now()
);
create index if not exists invites_hote on public.invites(hote);

-- 4. Parties et coups (prêts pour le chantier 3) ---------------------------
-- Seulement les coups joués : aucune trace GPS continue.
create table if not exists public.parties (
  id         uuid primary key default gen_random_uuid(),
  joueur     uuid not null references public.profils(id) on delete cascade,
  invite     uuid references public.invites(id) on delete cascade, -- rempli si la carte est celle d'un invité
  parcours   text not null,            -- 'phare', 'imperatrice', 'ilbarritz', 'chiberta'
  depart     text,                     -- couleur de départ : blanc, jaune, bleu, rouge...
  trou_debut int,
  debut      timestamptz not null default now(),
  fin        timestamptz
);
create index if not exists parties_joueur on public.parties(joueur);

create table if not exists public.coups (
  id        bigint generated always as identity primary key,
  partie    uuid not null references public.parties(id) on delete cascade,
  trou      int  not null check (trou between 1 and 18),
  numero    int  not null check (numero >= 1),
  genre     text not null default 'coup', -- coup, penalite, drop, provisoire, trou
  lat       double precision,
  lon       double precision,
  club      text,                          -- choix du club (version payante, plus tard)
  joue_le   timestamptz not null default now()
);
create index if not exists coups_partie on public.coups(partie);

-- 5. Sécurité : chacun ne voit et ne modifie que ses propres données --------
alter table public.profils enable row level security;
alter table public.invites enable row level security;
alter table public.parties enable row level security;
alter table public.coups   enable row level security;

-- Type de compte de la personne connectée (utilisé par les règles)
create or replace function public.mon_type() returns public.type_compte
language sql stable security definer set search_path = public as $$
  select type_compte from public.profils where id = auth.uid()
$$;

drop policy if exists "profil: lire le sien" on public.profils;
create policy "profil: lire le sien" on public.profils for select to authenticated
  using (id = auth.uid() or public.mon_type() = 'master');
drop policy if exists "profil: modifier le sien" on public.profils;
create policy "profil: modifier le sien" on public.profils for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- Un joueur ne peut changer que son pseudo, jamais son type de compte
revoke update on public.profils from authenticated, anon;
grant  update (pseudo) on public.profils to authenticated;

drop policy if exists "invites: les miens" on public.invites;
create policy "invites: les miens" on public.invites for select to authenticated
  using (hote = auth.uid());
drop policy if exists "invites: créer (abonné)" on public.invites;
create policy "invites: créer (abonné)" on public.invites for insert to authenticated
  with check (hote = auth.uid() and public.mon_type() in ('abonne','master'));
drop policy if exists "invites: modifier les miens" on public.invites;
create policy "invites: modifier les miens" on public.invites for update to authenticated
  using (hote = auth.uid()) with check (hote = auth.uid());
drop policy if exists "invites: supprimer les miens" on public.invites;
create policy "invites: supprimer les miens" on public.invites for delete to authenticated
  using (hote = auth.uid());

drop policy if exists "parties: les miennes" on public.parties;
create policy "parties: les miennes" on public.parties for all to authenticated
  using (joueur = auth.uid())
  with check (joueur = auth.uid()
    and (invite is null or exists (select 1 from public.invites i where i.id = invite and i.hote = auth.uid())));

drop policy if exists "coups: ceux de mes parties" on public.coups;
create policy "coups: ceux de mes parties" on public.coups for all to authenticated
  using (exists (select 1 from public.parties p where p.id = partie and p.joueur = auth.uid()))
  with check (exists (select 1 from public.parties p where p.id = partie and p.joueur = auth.uid()));

-- 6. « Supprimer mon compte » : efface le compte et tout ce qui en dépend ---
create or replace function public.supprimer_mon_compte() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  delete from auth.users where id = auth.uid();  -- profils, invités, parties, coups suivent (cascade)
end $$;
revoke all on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.supprimer_mon_compte() to authenticated;

-- 7. Devenir « master » (à faire une seule fois, après ta propre inscription)
-- Remplace l'adresse ci-dessous par la tienne puis exécute seulement ces lignes :
-- update public.profils set type_compte = 'master'
--   where id = (select id from auth.users where email = 'ton.adresse@exemple.fr');
