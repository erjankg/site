// min: Is — заглушка раздела «Макет · раздел в работе» (inline-карточка или целая страница с шапкой).
import { Panel as Card } from "@/components/Panel"; // min: q
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { Skeleton } from "@/components/Skeleton"; // min: ey

export function Placeholder({ title, text, inset }: { title: string; text: string; inset?: boolean }) {
  const body = (
    <div className="flex flex-col gap-2">
      <span className="caps text-txt-3">Макет · раздел в работе</span>
      <p className="max-w-prose text-base text-txt-2">{text}</p>
      <div className="mt-2 flex flex-col gap-2">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-3 w-2/3" />
        ))}
      </div>
    </div>
  );
  return inset ? (
    <Card inset title={title}>
      {body}
    </Card>
  ) : (
    <>
      <PageHeader title={title} />
      <Card>{body}</Card>
    </>
  );
}
