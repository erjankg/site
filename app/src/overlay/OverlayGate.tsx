// Пульт стрима открыт только аккаунту Эржана — тот же порядок, что у «Кривых» (таблица admins на сервере).
import { useEffect, useState } from "react";
import { isCurveAdmin as isAdmin } from "@/curves/curves";
import { OverlayPage } from "./OverlayPage";

// В макете (VITE_LOCAL_IMG=1) сервера и входа нет — пульт открыт сразу, на демо-данных (overlay.ts).
export const OverlayGate = import.meta.env.VITE_LOCAL_IMG === "1" ? OverlayPage : AdminGate;

function AdminGate() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let dead = false;
    let cancel = () => {};
    const check = () => isAdmin().then((a) => !dead && setOk(a), () => {});
    void (async () => {
      if (await isAdmin().catch(() => false)) return void (!dead && setOk(true));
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
  return ok ? <OverlayPage /> : null;
}
