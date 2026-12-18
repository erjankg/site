// Иконка предмета/руны/заклинания по id Tencent через tencent-map.json (имя, иконка).
// Заклинаниям — сразу иконка Tencent: файлов /icons/spells/ на сервере нет.
import { GameIcon } from "@/components/GameIcon";
import { iconOf, nameOf } from "./resolve";
import type { TencentMap } from "./types";

export function IdIcon({ kind, id, map, size = 28 }: { kind: "items" | "runes" | "spells"; id: string; map: TencentMap; size?: number }) {
  const e = kind === "items" ? map.items[id] : kind === "runes" ? map.runes[id] : map.spells[id];
  return (
    <span className="shrink-0" title={nameOf(e)}>
      <GameIcon
        kind={kind}
        name={kind === "spells" ? "" : (e?.en ?? "")}
        size={size}
        round={kind !== "items"}
        fallbackSrc={kind === "spells" ? (e?.icon ?? "") : iconOf(e)}
      />
    </span>
  );
}
