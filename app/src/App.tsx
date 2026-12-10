import DesignSystem from "@/pages/DesignSystem";
import Shell from "@/pages/Shell";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/feedback";

// VITE_PAGE=shell — макет оболочки; по умолчанию — страница дизайн-системы.
const PAGE = import.meta.env.VITE_PAGE;

export default function App() {
  return (
    <TooltipProvider delayDuration={250}>
      {PAGE === "shell" ? <Shell /> : <DesignSystem />}
      <Toaster />
    </TooltipProvider>
  );
}
