// min: W9 — заглушка вкладки «Предметы» (soon)
import { Panel as Card } from "@/components/Panel"; // min: q

export function SoonTab({ tab }: { tab: string }) {
  const info = (
    {
      items: [
        "Калькулятор предметов",
        "Что даёт предмет именно тебе: +сколько урона за золото, сравнение двух предметов в одном слоте.",
      ],
    } as Record<string, [string, string]>
  )[tab];
  return (
    <Card title={info[0]} subtitle="В работе — переносится из лаба калькулятора">
      <p className="text-base text-txt-2">{info[1]}</p>
    </Card>
  );
}
