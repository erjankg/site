// Мост: старый маршрут #champion-<EnglishKey> (из сетки «Чемпионы») → новая живая страница HeroPage.
// Находим heroId по nameEN === key в индексе и рендерим HeroPage. Старая ChampionPage больше не используется.
import { BackLink } from "@/components/BackLink";
import { LoadFail, NoChamp } from "@/components/LoadFail";
import { useIndex } from "./hooks";
import { HeroPage } from "./HeroPage";

export function HeroByKey({ keyName, go, tab }: { keyName: string; go: (r: string) => void; tab?: string }) {
  const index = useIndex();
  const back = { label: "Чемпионы", route: "champions" };

  if (index.loading) return <p className="py-16 text-center text-sm text-txt-3">Загружаю…</p>;

  // ссылку могли набрать иначе: «KSante», «kaisa», «Kai'Sa» — это те же чемпионы
  const loose = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  const heroId = (index.data?.champions.find((c) => c.nameEN === keyName) ?? index.data?.champions.find((c) => loose(c.nameEN) === loose(decodeURIComponent(keyName))))?.heroId;
  if (!heroId)
    return (
      <>
        <BackLink fallback={back.label} onFallback={() => go(back.route)} />
        {index.data ? <NoChamp go={go} /> : <LoadFail />}
      </>
    );

  return <HeroPage key={heroId} id={heroId} go={go} back={back} tab={tab} />;
}
