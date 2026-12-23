-- Эржан: шкала кривых — до 20-й минуты (поздние чемпы вроде Брэнда раскрываются к 20-й, а не к 25-й).
-- Теперь 41 точка: минуты 0, 0.5 … 20. Уже нарисованное было на шкале 0–25 и рисовалось «правый край = поздняя игра»,
-- поэтому сжимаем по горизонтали: старая минута 25 → новая 20 (линейно между соседними точками; пусто остаётся пустым).
alter table public.champ_curves drop constraint champ_curves_points_check;

update public.champ_curves c
set points = (
  select array_agg(
    case
      when c.points[lo + 1] is null or c.points[hi + 1] is null then coalesce(c.points[lo + 1], c.points[hi + 1])
      else round(c.points[lo + 1] + (c.points[hi + 1] - c.points[lo + 1]) * (x - lo))::smallint
    end
    order by i)
  from generate_series(0, 40) as i,
       lateral (select i * 1.25 as x) as s,
       lateral (select floor(s.x)::int as lo, ceil(s.x)::int as hi) as b
),
updated_at = now()
where cardinality(points) = 51;

alter table public.champ_curves add constraint champ_curves_points_check check (
  cardinality(points) = 41
  and cardinality(array_remove(points, null)) > 0
  and 0 <= all (array_remove(points, null))
  and 100 >= all (array_remove(points, null))
);
