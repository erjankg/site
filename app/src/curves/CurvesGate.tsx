// «Кривые чемпионов» открыты только аккаунту Эржана (таблица admins на сервере).
// Не вошёл — показываем быстрый вход Google; вошёл не он — страницы нет. Вид самой страницы — CurvesPage (Claude Design).
import { useEffect, useState } from "react";
import { CurvesPage } from "./CurvesPage";
import { isCurveAdmin } from "./curves";

export function CurvesGate() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let dead = false;
    let cancel = () => {};
    const check = () => isCurveAdmin().then((a) => !dead && setOk(a), () => {});
    void (async () => {
      if (await isCurveAdmin().catch(() => false)) return void (!dead && setOk(true));
      const { oneTap } = await import("@/lobby/lobby");
      const c = await oneTap(() => void check()).catch(() => () => {});
      if (dead) c();
      else cancel = c;
    })();
    return () => {
      dead = true;
      cancel();
    };
  }, []);
  return ok ? <CurvesPage /> : null;
}
