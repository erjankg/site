// Мост: старый маршрут #champion-<EnglishKey> (из сетки «Чемпионы») → новая живая страница HeroPage.
// Находим heroId по nameEN === key в индексе и рендерим HeroPage. Старая ChampionPage больше не используется.
import { BackLink } from "@/components/BackLink";
import { useIndex } from "./hooks";
import { HeroPage } from "./HeroPage";

export function HeroByKey({ keyName, go }: { keyName: string; go: (r: string) => void }) {
  const index = useIndex();
  const back = { label: "Чемпионы", route: "champions" };

  if (index.loading) return <p className="py-16 text-center text-sm text-txt-3">Загружаю…</p>;

  const heroId = index.data?.champions.find((c) => c.nameEN === keyName)?.heroId;
  if (!heroId)
    return (
      <>
        <BackLink fallback={back.label} onFallback={() => go(back.route)} />
        <p className="py-16 text-center text-sm text-txt-3">По этому чемпиону пока нет данных.</p>
      </>
    );

  return <HeroPage key={heroId} id={heroId} go={go} back={back} />;
}
