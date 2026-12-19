// Глобальные «варианты» дизайна (фон, материал, акцент, нажатие, реклама) + хук подписки.
// Хранятся в localStorage "wr-variants-v3", при загрузке модуля сразу пишутся в атрибуты <html>.
import { useEffect, useState } from "react";

export type Variants = {
  bg: "splash" | "plain" | string;
  splash: string; // ключ сплэша (по умолчанию Thresh)
  dim: string; // затемнение арта, проценты строкой
  champArt: "on" | "off" | string;
  material: "graphite" | "glass-dark" | "glass-grey" | "glass-light" | string;
  accent: "white" | "sand" | string;
  press: "glow" | "ripple" | "sink" | "ring" | "pulse";
  haptic: "on" | "off" | string;
  ripple: "hold" | string;
  ads: "none" | "top" | "feed" | "side" | "sticky" | string;
  bgVideo: string; // "still" — обычный сплеш (Треш, картинка); иначе id из BG_VIDEOS
};

// min: $m
export const VARIANT_DEFAULTS: Variants = {
  bg: "splash",
  splash: "Thresh",
  dim: "65",
  champArt: "on",
  material: "glass-dark",
  accent: "white",
  press: "ripple",
  haptic: "on",
  ripple: "hold",
  ads: "none",
  bgVideo: "rec2", // по умолчанию у всех — живой «Треш (зелёный)»
};

// min: MS
export const VARIANTS_KEY = "wr-variants-v3";
// min: TS
const PRESS_KINDS = ["glow", "ripple", "sink", "ring", "pulse"];

// min: gn (let: модуль-синглтон; в этом диапазоне не переприсваивается — сеттер, если есть, вне диапазона)
export let variants: Variants = (() => {
  try {
    const v = { ...VARIANT_DEFAULTS, ...JSON.parse(localStorage.getItem(VARIANTS_KEY) || "{}") };
    PRESS_KINDS.includes(v.press) || (v.press = "glow");
    v.bgVideo || (v.bgVideo = VARIANT_DEFAULTS.bgVideo); // старое "" (до живого фона по умолчанию) → новый фон
    return v;
  } catch {
    return VARIANT_DEFAULTS;
  }
})();

// min: e1 — подписчики useVariants
export const variantListeners = new Set<() => void>();

// min: IS
function applyVariantsToRoot() {
  const root = document.documentElement;
  variants.material === "graphite" ? root.removeAttribute("data-material") : root.setAttribute("data-material", variants.material);
  variants.accent === "white" ? root.removeAttribute("data-accent") : root.setAttribute("data-accent", variants.accent);
  variants.press === "glow" ? root.removeAttribute("data-press") : root.setAttribute("data-press", variants.press);
  root.dataset.haptic = variants.haptic;
  root.dataset.ripple = variants.ripple;
}
applyVariantsToRoot();

// min: Rc
export function useVariants(): Variants {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    variantListeners.add(l);
    return () => {
      variantListeners.delete(l);
    };
  }, []);
  return variants;
}

// Изменить один вариант (сохраняется в localStorage и сразу применяется везде).
export function setVariant<K extends keyof Variants>(key: K, value: Variants[K]) {
  variants = { ...variants, [key]: value };
  try {
    localStorage.setItem(VARIANTS_KEY, JSON.stringify(variants));
  } catch {}
  applyVariantsToRoot();
  variantListeners.forEach((l) => l());
}
