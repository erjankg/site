// min: Zl — in v43: champion key → embedded splash (base64). Here: Data Dragon splash URLs for every roster champion.
// NOTE: v43 embedded only a subset of splashes (exact key list not recovered); with a full map the champion page
// shows that champion's own splash where v43 may have fallen back to the global default (Thresh).
import { roster } from "./roster";
import hecarimLocal from "@/styles/splash-hecarim.jpg";

// Заставка Гекарима (общий фон сайта): запасная, если сплеш чемпиона с Data Dragon не загрузился.
export const SPLASH_FALLBACK = hecarimLocal;

const SPLASH_BASE = "https://ddragon.leagueoflegends.com/cdn/img/champion/splash/";
// В адресах Riot у трёх чемпионов другие заглавные буквы, чем в нашем списке — без этого их арт на сайте не находился.
const RIOT_KEY: Record<string, string> = { Kogmaw: "KogMaw", Ksante: "KSante", Reksai: "RekSai" };
// Норра есть только в Wild Rift — арта у Riot для неё нет: остаётся общий фон.
export const SPLASH_ART: Record<string, string> = Object.fromEntries(
  roster.filter((c) => c.key !== "Norra").map((c) => [c.key, `${SPLASH_BASE}${RIOT_KEY[c.key] ?? c.key}_0.jpg`]),
);
// Дефолт — PC-сплэш Thresh (как в v43). Если не загрузится — локальная копия (SPLASH_FALLBACK).
