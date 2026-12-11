// min: QS — корень приложения + точка входа (последние строки бандла перед </script>).
import "./index.css";
import "./lab.css";
import { StrictMode } from "react"; // min: b.StrictMode
import { createRoot } from "react-dom/client"; // min: Pg
import { TooltipProvider } from "@/components/ui/tooltip"; // min: F6
import { AppToaster as Toaster } from "@/components/AppToaster"; // min: ay
import { installPressFx as bootstrap } from "@/lib/press-fx"; // min: S4
import { Shell } from "@/app/Shell"; // min: jS
import { loadImgPack } from "@/lib/resolveImg";

export function App() {
  return (
    <TooltipProvider delayDuration={250}>
      <Shell />
      <Toaster />
    </TooltipProvider>
  );
}

bootstrap();
loadImgPack().then(() =>
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
