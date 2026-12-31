// min: QS — корень приложения + точка входа (последние строки бандла перед </script>).
import "./index.css";
import "./lab.css";
if (import.meta.env.VITE_LOCAL_IMG === "1") void import("./look/look.css"); // «Новый вид» — только в макете
import { StrictMode } from "react"; // min: b.StrictMode
import { createRoot } from "react-dom/client"; // min: Pg
import { TooltipProvider } from "@/components/ui/tooltip"; // min: F6
import { AppToaster as Toaster } from "@/components/AppToaster"; // min: ay
import { installPressFx as bootstrap } from "@/lib/press-fx"; // min: S4
import { Shell } from "@/app/Shell"; // min: jS
import { loadImgPack } from "@/lib/resolveImg";
import { LOOK_LAB, useLookTab } from "@/look/look";
import { LookBar } from "@/look/LookBar";
import { AuditPage } from "@/look/AuditPage";
import { installSheets } from "@/look/sheets";
import { useLang } from "@/i18n";

export function App() {
  useLang(); // смена языка перерисовывает всё (без пересоздания: состояние драфта и т.п. сохраняется)
  return (
    <TooltipProvider delayDuration={250}>
      {LOOK_LAB ? <LookSwitch /> : <Shell />}
      <Toaster />
    </TooltipProvider>
  );
}

// Макет: сверху полоса «Сейчас · Новый вид · Аудит» (src/look). На сайте этой ветки нет — LOOK_LAB всегда false.
function LookSwitch() {
  const tab = useLookTab();
  return (
    <>
      <LookBar />
      {tab === "audit" ? <AuditPage /> : <Shell />}
    </>
  );
}

bootstrap();
if (LOOK_LAB) installSheets();
// Рисуем сразу (страница не должна быть пустой, пока грузится пачка картинок), после загрузки — перерисовка.
const root = createRoot(document.getElementById("root")!);
const paint = (k: number) =>
  root.render(
    <StrictMode>
      <div key={k} style={{ display: "contents" }}>
        <App />
      </div>
    </StrictMode>,
  );
paint(0);
loadImgPack().then(() => paint(1));
