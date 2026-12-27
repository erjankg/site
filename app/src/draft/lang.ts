// Язык подсказок ИИ: русский — ровно как был, любой другой язык сайта — английский.
import { getLang } from "@/i18n";
import { LANE_LABEL } from "@/live/resolve";
import type { Lane } from "./rules";

export const isRu = () => getLang() === "ru";
export const L = (ru: string, en: string) => (isRu() ? ru : en);

const LANE_EN: Record<Lane, string> = { Baron: "Baron", Jungle: "Jungle", Mid: "Mid", Dragon: "Dragon", Support: "Support" };
export const laneName = (l: Lane) => (isRu() ? LANE_LABEL[l] : LANE_EN[l]);

/** Текст из базы знаний (kb.json): русский `why`/`win` или английский `whyEn`/`winEn`. */
export const whyOf = (o: { why: string; whyEn?: string }) => (isRu() ? o.why : o.whyEn || o.why);
export const winOf = (o: { win?: string; winEn?: string } | undefined) => (o ? (isRu() ? o.win : o.winEn || o.win) : undefined);
