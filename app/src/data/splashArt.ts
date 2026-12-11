// min: Zl — in v43: champion key → embedded splash (base64). Here: Data Dragon splash URLs for every roster champion.
// NOTE: v43 embedded only a subset of splashes (exact key list not recovered); with a full map the champion page
// shows that champion's own splash where v43 may have fallen back to the global default (Thresh).
import { roster } from "./roster";
import threshLocal from "@/styles/splash-thresh.jpg";

// Локальный постер WR Thresh (та же картинка): запасной, если картинка с Data Dragon не загрузилась.
export const SPLASH_FALLBACK = threshLocal;

const SPLASH_BASE = "https://ddragon.leagueoflegends.com/cdn/img/champion/splash/";
export const SPLASH_ART: Record<string, string> = Object.fromEntries(roster.map((c) => [c.key, `${SPLASH_BASE}${c.key}_0.jpg`]));
// Дефолт — постер Thresh из Wild Rift (Tencent, hero_list.js → heroId 10130). Если не загрузится — локальная копия (SPLASH_FALLBACK).
SPLASH_ART.Thresh = "https://game.gtimg.cn/images/lgamem/act/lrlib/img/Posters/Thresh_0.jpg";
