-- Кривые хранятся так, как их рисует экран «Кривые чемпионов»: 51 точка (минуты 0, 0.5 … 25),
-- значение 0–100 или пусто (там не нарисовано). Хотя бы одна точка должна быть нарисована.
alter table public.champ_curves drop constraint champ_curves_points_check;
alter table public.champ_curves add constraint champ_curves_points_check check (
  cardinality(points) = 51
  and cardinality(array_remove(points, null)) > 0
  and 0 <= all (array_remove(points, null))
  and 100 >= all (array_remove(points, null))
);
