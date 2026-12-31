// Пульт стрима открыт только аккаунту Эржана — тот же порядок, что у «Кривых» (таблица admins на сервере).
import { useEffect, useState } from "react";
import { isCurveAdmin as isAdmin } from "@/curves/curves";
import { OverlayPage } from "./OverlayPage";

export function OverlayGate() {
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
