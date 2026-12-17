// min: JS — заглушка раздела «Драфт» (#draft): три карточки-плана + пример слотов из драфтера.
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { DraftPickSlot as DraftSlot } from "@/components/DraftPickSlot"; // min: Yu
import { Swords } from "lucide-react"; // min: Ka
import { Placeholder } from "./Placeholder";

export function DraftPage() {
  return (
    <>
      <PageHeader
        title="Драфт"
        subtitle="Соло-тренировка, серии с фирлесом, кооп. Готовый драфтер переедет сюда как есть."
        actions={
          <Button variant="primary">
            <Swords />
            Начать драфт
          </Button>
        }
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Placeholder inset title="Соло + ИИ" text="Тренируешь драфт, ИИ-кэп подсказывает: «хороший пик» / «опасно» и почему." />
        <Placeholder
          inset
          title="Серии и лобби"
          text="Bo1–Bo7, фирлес, таймер 30/45/60, стороны, глобальные баны. Чат — только внутри лобби."
        />
        <Placeholder inset title="Мини-игра" text="Угадай чемпа / драфт на время — живёт здесь же, чтобы её находили." />
      </div>
      <Card inset title="Так выглядят слоты (из драфтера)">
        <div className="grid max-w-xl gap-2">
          <DraftSlot state="filled" id="Thresh" team="blue" index={0} />
          <DraftSlot state="active" team="blue" index={1} />
        </div>
      </Card>
    </>
  );
}
