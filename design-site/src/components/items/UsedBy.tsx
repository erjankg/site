// «Кто собирает / берёт»: чемпионы, у которых предмет или руна есть в сборках. Тап ведёт на страницу чемпиона.
import { Panel as Card } from "@/components/Panel";
import { ChampAvatar } from "@/components/ChampAvatar";
import { CHAMPION_BY_ID } from "@/data/champions";

export function UsedBy({ title, ids, total }: { title: string; ids: string[]; total: number }) {
  const list = ids.filter((id) => CHAMPION_BY_ID[id]);
  if (!list.length) return null;
  return (
    <Card title={title} subtitle={total > list.length ? `показаны ${list.length} из ${total}` : `${total} чемп.`}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
        {list.map((id) => (
          <a key={id} href={`#champion-${id}`} className="flex min-w-0 flex-col items-center gap-1 rounded-md p-1 text-center">
            <span className="block overflow-hidden rounded-md" data-zoom="">
              <ChampAvatar id={id} size={48} />
            </span>
            <span className="line-clamp-1 w-full text-[11px] leading-4 text-txt-2">{CHAMPION_BY_ID[id].ru ?? CHAMPION_BY_ID[id].name}</span>
          </a>
        ))}
      </div>
    </Card>
  );
}
