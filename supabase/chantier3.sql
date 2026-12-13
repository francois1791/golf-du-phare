-- Tee Line : chantier 3 (choix du club + parties enregistrées)
-- À coller tel quel dans Supabase > SQL Editor > New query, puis « Run ».
-- On peut le relancer sans risque : il ne modifie que ce qui manque.

-- 1. Le sac de clubs du joueur (liste de codes : DR, B3, H4, F7, PW, PT...)
alter table public.profils add column if not exists sac text[];
alter table public.profils drop constraint if exists profils_sac_14;
alter table public.profils add constraint profils_sac_14 check (sac is null or cardinality(sac) <= 14);
-- le joueur peut modifier son pseudo et son sac, rien d'autre
revoke update on public.profils from authenticated, anon;
grant  update (pseudo, sac) on public.profils to authenticated;

-- 2. Résumé de la partie (pour l'historique sans relire tous les coups)
alter table public.parties add column if not exists total int;          -- coups joués, pénalités comprises
alter table public.parties add column if not exists trous int;          -- trous terminés
alter table public.parties add column if not exists maj   timestamptz;  -- dernier envoi depuis le téléphone

-- 3. Enregistrement d'une partie en un seul appel, depuis le téléphone.
-- Le téléphone garde la partie hors ligne et l'envoie quand le réseau revient.
-- L'appel remplace toute la partie (on peut le renvoyer autant de fois que voulu).
-- Il tourne avec les droits du joueur : les règles RLS s'appliquent.
create or replace function public.enregistrer_partie(p jsonb, c jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare
  pid uuid := (p->>'id')::uuid;
  clubs_ok boolean := public.mon_type() in ('abonne','master');  -- choix du club : abonnés (et master)
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if exists (select 1 from public.parties where id = pid and joueur <> auth.uid()) then
    raise exception 'partie d''un autre joueur';
  end if;
  insert into public.parties as t (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, maj)
  values (pid, auth.uid(), p->>'parcours', p->>'depart', (p->>'trou_debut')::int,
          coalesce((p->>'debut')::timestamptz, now()), (p->>'fin')::timestamptz,
          (p->>'total')::int, (p->>'trous')::int, now())
  on conflict (id) do update set
    depart = excluded.depart, trou_debut = excluded.trou_debut, fin = excluded.fin,
    total = excluded.total, trous = excluded.trous, maj = now();
  delete from public.coups where partie = pid;
  insert into public.coups (partie, trou, numero, genre, lat, lon, club, joue_le)
  select pid, (x->>'trou')::int, (x->>'numero')::int, coalesce(x->>'genre','coup'),
         (x->>'lat')::double precision, (x->>'lon')::double precision,
         case when clubs_ok then left(x->>'club', 4) end,
         coalesce((x->>'joue_le')::timestamptz, now())
  from jsonb_array_elements(coalesce(c, '[]'::jsonb)) x;
end $$;
revoke all on function public.enregistrer_partie(jsonb, jsonb) from public, anon;
grant execute on function public.enregistrer_partie(jsonb, jsonb) to authenticated;

-- 4. Supprimer une de mes parties (depuis « Mes parties »)
-- (la règle « parties: les miennes » le permet déjà ; rien à ajouter)
