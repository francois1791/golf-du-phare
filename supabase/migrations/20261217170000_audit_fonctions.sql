-- Audit du 17 décembre 2026 : trois fonctions ne sont plus appelables sans compte
-- (conseiller de sécurité Supabase : « Public Can Execute SECURITY DEFINER Function »).

-- creer_profil() ne sert qu'au déclencheur qui crée le profil à l'inscription : personne n'a à l'appeler.
-- Le déclencheur, lui, continue de marcher (le service des comptes garde le droit, par précaution).
revoke execute on function public.creer_profil() from public, anon, authenticated;
grant execute on function public.creer_profil() to supabase_auth_admin;

-- mon_type() sert aux règles d'accès des comptes connectés : rien à faire sans compte.
revoke execute on function public.mon_type() from public, anon;
grant execute on function public.mon_type() to authenticated;

-- infos_salon() sert au jeu à plusieurs, mis de côté (branche « multijoueur »).
-- Pour le rallumer : grant execute on function public.infos_salon(text) to anon;
revoke execute on function public.infos_salon(text) from anon;
