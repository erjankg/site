-- Список игроков и чужие профили видны и без входа (ники и так публичные): вкладка «Пользователи» не создаёт гостя.
grant execute on function public.list_players(text, int, int), public.get_profile(uuid) to anon;
