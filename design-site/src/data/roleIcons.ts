// min: R4 — role → icon. v43 embedded base64; here the old site's role icons (image/role_*.webp → public/icons/roles/).
import type { Role } from "./roles";

export const ROLE_ICON_URLS: Partial<Record<Role, string>> = {
  top: "./icons/roles/top.webp",
  jungle: "./icons/roles/jungle.webp",
  mid: "./icons/roles/mid.webp",
  adc: "./icons/roles/adc.webp",
  support: "./icons/roles/support.webp",
};
