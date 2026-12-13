-- Tee Line : chantier 3 (club facultatif par coup + parties enregistrées)
-- À coller tel quel dans Supabase > SQL Editor > New query, puis « Run ».
-- On peut le relancer sans risque : il ne modifie que ce qui manque.

-- 1. Résumé de la partie (pour l'historique sans relire tous les coups)
alter table public.parties add column if not exists total int;          -- coups joués, pénalités comprises
alter table public.parties add column if not exists trous int;          -- trous terminés
alter table public.parties add column if not exists maj   timestamptz;  -- dernier envoi depuis le téléphone

-- 2. Enregistrement d'une partie en un seul appel, depuis le téléphone.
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

-- 3. Supprimer une de mes parties (depuis « Mes parties »)
-- (la règle « parties: les miennes » le permet déjà ; rien à ajouter)
