// min: QS — корень приложения + точка входа (последние строки бандла перед </script>).
import { StrictMode } from "react"; // min: b.StrictMode
import { createRoot } from "react-dom/client"; // min: Pg
import { TooltipProvider } from "@/components/ui/Tooltip"; // min: F6 (delayDuration 250) — вероятно Radix Tooltip.Provider
import { Toaster } from "@/components/ui/Toaster"; // min: ay — вероятно sonner <Toaster/>
import { bootstrap } from "@/lib/bootstrap"; // min: S4 — вызывается до render, вне диапазона (назначение не видно)
import { Shell } from "./Shell"; // min: jS

export function App() {
  return (
    <TooltipProvider delayDuration={250}>
      <Shell />
      <Toaster />
    </TooltipProvider>
  );
}

bootstrap();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
