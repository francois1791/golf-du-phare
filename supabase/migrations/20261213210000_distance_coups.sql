-- Tee Line : « Mes parties ». Distance de chaque coup (mètres) et score de chaque trou
-- (scores[n] = coups au trou n, vide si le trou n'est pas fini), pour afficher la liste sans relire tous les coups.
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.
alter table public.coups add column if not exists metres int;
alter table public.parties add column if not exists scores smallint[];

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
  insert into public.parties as t (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores, maj)
  values (pid, auth.uid(), p->>'parcours', p->>'depart', (p->>'trou_debut')::int,
          coalesce((p->>'debut')::timestamptz, now()), (p->>'fin')::timestamptz,
          (p->>'total')::int, (p->>'trous')::int,
          (select array_agg(v::smallint order by i) from jsonb_array_elements_text(coalesce(p->'scores','[]'::jsonb)) with ordinality s(v, i)),
          now())
  on conflict (id) do update set
    depart = excluded.depart, trou_debut = excluded.trou_debut, fin = excluded.fin,
    total = excluded.total, trous = excluded.trous, scores = excluded.scores, maj = now();
  delete from public.coups where partie = pid;
  insert into public.coups (partie, trou, numero, genre, lat, lon, club, metres, joue_le)
  select pid, (x->>'trou')::int, (x->>'numero')::int, coalesce(x->>'genre','coup'),
         (x->>'lat')::double precision, (x->>'lon')::double precision,
         case when clubs_ok then left(x->>'club', 4) end,
         (x->>'metres')::int,
         coalesce((x->>'joue_le')::timestamptz, now())
  from jsonb_array_elements(coalesce(c, '[]'::jsonb)) x;
end $$;
