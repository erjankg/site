// min: d9 — route #map: header + «Коуч карта →», economy map, coaching CTA. Source: index.html line 1737.
// External: wa = PageHeader ({title,subtitle,actions}), Z = Button, q = Card.
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { MAP } from "@/map/mapModel"; // min: ze
import { EconomyMap } from "@/map/EconomyMap"; // min: e9

export function MapPage() {
  return (
    <>
      <PageHeader
        title="Карта"
        subtitle="Ущелье по минутам: башни, пластины, кэмпы, эпики, волны, время возрождения и золото."
        actions={
          <Button variant="secondary" onClick={() => (location.hash = "coach")}>
            Коуч карта →
          </Button>
        }
      />
      {!MAP.traced && <p className="-mt-3 text-sm text-txt-3">Схема без стен и кустов — обводка карты ещё в работе.</p>}
      <EconomyMap />
      <Card inset title="Мап-коучинг" subtitle="Разбор твоей игры по карте с Эржаном — макро, ротации, обзор">
        <Button variant="secondary" onClick={() => (location.hash = "coach")}>
          Открыть коуч карту
        </Button>
      </Card>
    </>
  );
}
