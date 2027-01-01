// min: QS — корень приложения + точка входа (последние строки бандла перед </script>).
import "./index.css";
import "./lab.css";
import "./look/look.css"; // вид сайта: стекло, лотки, плитки, окна — поверх базовых стилей
import "./trial/trial.css"; // варианты на выбор (видны только в макете)
import { StrictMode } from "react"; // min: b.StrictMode
import { createRoot } from "react-dom/client"; // min: Pg
import { TooltipProvider } from "@/components/ui/tooltip"; // min: F6
import { AppToaster as Toaster } from "@/components/AppToaster"; // min: ay
import { installPressFx as bootstrap } from "@/lib/press-fx"; // min: S4
import { Shell } from "@/app/Shell"; // min: jS
import { PageErrorBoundary } from "@/app/PageErrorBoundary";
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

// Сайт обновили, пока вкладка была открыта: прежних кусочков кода на сервере уже нет — один раз перезагружаем страницу.
// Ход драфта, фильтры и место в списке при этом сохраняются.
window.addEventListener("vite:preloadError", () => {
  try {
    if (navigator.onLine === false || Date.now() - Number(sessionStorage.getItem("wr-reload") ?? 0) < 60000) return;
    sessionStorage.setItem("wr-reload", String(Date.now()));
    location.reload();
  } catch {
    /* память закрыта — без перезагрузки, останется «Повторить» */
  }
});
bootstrap();
installSheets(); // телефон: окна закрываются смахиванием вниз и кнопкой «Назад»
// Рисуем сразу: страница не должна быть пустой, пока что-то грузится.
const root = createRoot(document.getElementById("root")!);
root.render(
  <StrictMode>
    {/* упало меню или окно — вместо чёрного экрана «Обновить» */}
    <PageErrorBoundary>
      <App />
    </PageErrorBoundary>
  </StrictMode>,
);
void loadImgPack(); // только макет: картинки одной пачкой
