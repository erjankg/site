// Предохранитель вкладки: если страница упала, меню остаётся, а внутри — «Раздел не открылся» и «Обновить».
// key={маршрут} у обёртки → при переходе на другую вкладку ошибка сбрасывается сама.
import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}
interface State {
  failed: boolean;
}

export class PageErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Раздел не открылся:", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-3 py-16 text-center">
        <p className="text-lg font-bold">Раздел не открылся</p>
        <p className="text-sm text-txt-3">Что-то пошло не так при загрузке. Обычно помогает обновить страницу.</p>
        <button type="button" onClick={() => location.reload()} className="press h-10 rounded-md bg-txt px-5 text-sm font-semibold text-txt-inv">
          Обновить
        </button>
      </section>
    );
  }
}
