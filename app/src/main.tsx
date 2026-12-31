// min: QS — корень приложения + точка входа (последние строки бандла перед </script>).
import "./index.css";
import "./lab.css";
import "./look/look.css"; // вид сайта: стекло, лотки, плитки, окна — поверх базовых стилей
import { StrictMode } from "react"; // min: b.StrictMode
import { createRoot } from "react-dom/client"; // min: Pg
import { TooltipProvider } from "@/components/ui/tooltip"; // min: F6
import { AppToaster as Toaster } from "@/components/AppToaster"; // min: ay
import { installPressFx as bootstrap } from "@/lib/press-fx"; // min: S4
import { Shell } from "@/app/Shell"; // min: jS
import { loadImgPack } from "@/lib/resolveImg";
import { installSheets } from "@/look/sheets";
import { useLang } from "@/i18n";

export function App() {
  useLang(); // смена языка перерисовывает всё (без пересоздания: состояние драфта и т.п. сохраняется)
  return (
    <TooltipProvider delayDuration={250}>
      <Shell />
      <Toaster />
    </TooltipProvider>
  );
}

bootstrap();
installSheets(); // телефон: окна закрываются смахиванием вниз и кнопкой «Назад»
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
