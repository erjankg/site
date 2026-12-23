// Письма о новых патчах Wild Rift (Эржан 2026-12-23). Таблицы и функции — миграция 20261223190000_patch_mail.sql.
//  POST с заголовком x-cron-secret — каждый час из pg_cron: есть новый патч → пост в Telegram-канал (один раз)
//    и письма подписчикам (до DAY_CAP в сутки,
//    остальным — в следующие дни; каждому один раз на патч).
//  GET/POST ?u=<игрок>&t=<подпись> — ссылка «отписаться» из письма (POST — отписка в один клик из Gmail/почты).
// Секреты (supabase secrets): RESEND_API_KEY, CRON_SECRET, UNSUB_SECRET, TG_BOT_TOKEN, TG_CHANNEL. SUPABASE_URL/SERVICE_ROLE_KEY даёт сама платформа.
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://pro-wildrift.com";
const FROM = "Pro Wild Rift <news@pro-wildrift.com>";
const DAY_CAP = 90; // бесплатный Resend — 100 писем в сутки; запас на тесты

const env = (k: string) => {
  const v = Deno.env.get(k);
  if (!v) throw new Error("нет секрета " + k);
  return v;
};
const db = () => createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

async function sign(user: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env("UNSUB_SECRET")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("unsub:" + user)));
  return btoa(String.fromCharCode(...mac)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "").slice(0, 32);
}
const same = (a: string, b: string) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;

const text = (s: string, status = 200) => new Response(s, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

async function unsubscribe(url: URL): Promise<Response> {
  const u = url.searchParams.get("u") ?? "";
  const t = url.searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(u) || !same(t, await sign(u))) return text("Ссылка устарела или повреждена.", 400);
  const { error } = await db().rpc("patch_mail_off", { p_user: u });
  if (error) return text("Не получилось, попробуйте позже.", 500);
  return text("Готово: письма о патчах больше не придут.\nВключить снова можно в профиле на pro-wildrift.com.");
}

interface NoteRow { kind: string; mode?: string; name: string; nameRu?: string; label?: string; before?: string; after?: string; why?: number }
interface Patch { patch: string; date: string; count?: number; counts?: Record<string, number> }

/** Письмо: что за патч, кого из чемпионов задело, ссылка на разбор. */
export function letter(p: Patch, champs: string[], nick: string | null, unsub: string) {
  const subject = `Патч ${p.patch} в Wild Rift: что изменилось`;
  const total = p.count ? `Всего изменений: ${p.count}.` : "";
  const who = champs.length ? `Изменены чемпионы (${champs.length}): ${champs.slice(0, 12).join(", ")}${champs.length > 12 ? ` и ещё ${champs.length - 12}` : ""}.` : "";
  const link = `${SITE}/#patch`;
  const hi = nick ? `Привет, ${nick}!` : "Привет!";
  const lines = [hi, "", `Вышел патч ${p.patch}.`, total, who, "",
    `Все изменения и что они значат для игры: ${link}`, "", "—", "Pro Wild Rift",
    "Письмо пришло, потому что вы вошли на pro-wildrift.com через Google.", `Отписаться: ${unsub}`].filter((l, i, a) => l || a[i - 1]);
  const html = `<div style="font:15px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111;max-width:560px">
<p>${esc(hi)}</p><p>Вышел патч <b>${esc(p.patch)}</b>.${total ? `<br>${esc(total)}` : ""}</p>
${who ? `<p>${esc(who)}</p>` : ""}<p><a href="${link}">Все изменения и что они значат для игры</a></p>
<p style="color:#777;font-size:12px">Pro Wild Rift. Письмо пришло, потому что вы вошли на pro-wildrift.com через Google.<br>
<a href="${unsub}" style="color:#777">Отписаться</a></p></div>`;
  return { subject, text: lines.join("\n"), html };
}

interface NotesFile { rows?: NoteRow[]; why?: { en: string; ru?: string }[] }
async function notesOf(patch: string): Promise<NotesFile> {
  const r = await fetch(`${SITE}/data/patches/${encodeURIComponent(patch)}/notes.json`, { cache: "no-store" });
  return r.ok ? ((await r.json()) as NotesFile) : {};
}
const champsOf = (n: NotesFile) => [...new Set((n.rows ?? []).filter((x) => x.kind === "champion" && !x.mode).map((x) => x.nameRu || x.name))];

// ── Пост в Telegram-канал (Эржан 2026-12-23: формат как пост о 7.3i, со ссылками на стримы) ──
const LINKS = [
  `🎮 Стримы: <a href="https://www.twitch.tv/ERjanKG">twitch.tv/ERjanKG</a>`,
  `▶️ YouTube: <a href="https://www.youtube.com/@erjankg">ERJAN KG</a>`,
];
const num = (s?: string) => { const m = String(s ?? "").replace(",", ".").match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
const LESS_IS_BETTER = /cooldown|cost|price|gold|cast time|delay|respawn|lockout|recharge/i;
/** «Усилен / ослаблен» — сперва по словам Riot (объяснение к чемпиону), если они не ясны — по цифрам «было → стало». */
function sideOf(rows: NoteRow[], why: string): 1 | -1 | 0 {
  // только действия самого Riot: «мы усилили / повысили…», «мы ослабили / снизили…» (не «после ослабления предметов»)
  const up = /(?:^|[^а-яё])мы[^а-яё][^.!?]{0,60}?(усилил|усилив|повысил|повысив|вернул|улучшил|увеличил)/i.test(why);
  const down = /(?:^|[^а-яё])мы[^а-яё][^.!?]{0,60}?(ослабил|снизил|ограничи|уменьшил|понизил|отменил)/i.test(why);
  if (up && down) return 0; // Riot и усилил, и ослабил — переработан
  if (up !== down) return up ? 1 : -1;
  let plus = 0, minus = 0;
  for (const r of rows) {
    const b = num(r.before), a = num(r.after);
    if (b == null || a == null || a === b) continue;
    const d = (a > b ? 1 : -1) * (LESS_IS_BETTER.test(r.label ?? "") ? -1 : 1);
    d > 0 ? plus++ : minus++;
  }
  return plus && !minus ? 1 : minus && !plus ? -1 : 0;
}
export function tgPost(p: Patch, n: NotesFile): string {
  const esc1 = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
  const rows = (n.rows ?? []).filter((x) => !x.mode);
  const whyOf = (r: NoteRow) => (typeof r.why === "number" ? n.why?.[r.why]?.ru || n.why?.[r.why]?.en : "") || "";
  const group = (kind: string) => {
    const by = new Map<string, NoteRow[]>();
    for (const r of rows.filter((x) => x.kind === kind)) by.set(r.nameRu || r.name, [...(by.get(r.nameRu || r.name) ?? []), r]);
    const out = { up: [] as string[], down: [] as string[], mixed: [] as string[] };
    for (const [name, rs] of by) { const s = sideOf(rs, rs.map(whyOf).join(" ")); (s > 0 ? out.up : s < 0 ? out.down : out.mixed).push(name); }
    return out;
  };
  const c = group("champion"), it = group("item");
  const line = (icon: string, label: string, xs: string[]) => (xs.length ? [`${icon} <b>${label}:</b> ${esc1(xs.join(", "))}`] : []);
  const other = (["rune", "spell", "map"] as const).map((k) => [k, rows.filter((x) => x.kind === k).length] as const).filter(([, v]) => v)
    .map(([k, v]) => `${{ rune: "руны", spell: "заклинания", map: "карта" }[k]} — ${v}`);
  const firstWhy = n.why?.[0]?.ru || n.why?.[0]?.en || "";
  const why = firstWhy.length > 200 ? firstWhy.slice(0, firstWhy.lastIndexOf(" ", 200)) + "…" : firstWhy;
  return [
    `⚡️ <b>Патч ${esc1(p.patch)} — Wild Rift</b>`, "", "Вышли патч-ноты. Главное:", "",
    ...line("🟢", "Усилены", c.up), ...line("🔴", "Ослаблены", c.down), ...line("🟡", "Переработаны", c.mixed),
    ...line("🛡", "Предметы усилены", it.up), ...line("🛡", "Предметы ослаблены", it.down), ...line("🛡", "Предметы изменены", it.mixed),
    ...(other.length ? [`🛠 <b>Ещё изменений:</b> ${other.join(", ")}`] : []),
    ...(why ? ["", `💬 <i>Riot: «${esc1(why)}»</i>`] : []),
    "", `📊 Все изменения с цифрами: <a href="${SITE}/#patch">pro-wildrift.com</a>`, ...LINKS,
  ].join("\n");
}
async function postToChannel(text: string): Promise<void> {
  const r = await fetch(`https://api.telegram.org/bot${env("TG_BOT_TOKEN")}/sendMessage`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: env("TG_CHANNEL"), text, parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
  });
  const j = await r.json();
  if (!j.ok) throw new Error("Telegram: " + JSON.stringify(j));
}

async function run(): Promise<Response> {
  const sb = db();
  const r = await fetch(`${SITE}/data/patches.json`, { cache: "no-store" });
  if (!r.ok) return text("patches.json: " + r.status, 502);
  const notes = ((await r.json()).notes ?? []) as Patch[];
  const p = notes[notes.length - 1];
  if (!p?.patch) return text("нет патча", 502);

  const { data: row } = await sb.from("mail_patches").select("done, tg_posted").eq("patch", p.patch).maybeSingle();
  if (row?.done && row?.tg_posted) return text(`патч ${p.patch}: уже разослан`);
  if (!row) await sb.from("mail_patches").insert({ patch: p.patch });
  const n = await notesOf(p.patch);
  let tg = "";
  if (!row?.tg_posted) {
    // отметка ДО отправки: сбой посреди — лучше пропустить пост, чем запостить дважды
    await sb.from("mail_patches").update({ tg_posted: true }).eq("patch", p.patch);
    try { await postToChannel(tgPost(p, n)); tg = "пост в канале; "; } catch (e) { tg = `пост не ушёл (${e instanceof Error ? e.message : e}); `; }
  }
  if (row?.done) return text(`патч ${p.patch}: ${tg}письма уже разосланы`);

  const since = new Date(Date.now() - 24 * 3600e3).toISOString();
  const { count: today } = await sb.from("mail_sends").select("*", { count: "exact", head: true }).gte("sent_at", since);
  const room = DAY_CAP - (today ?? 0);
  if (room <= 0) return text(`патч ${p.patch}: ${tg}лимит на сутки исчерпан, продолжу завтра`);

  const { data: queue, error } = await sb.rpc("patch_mail_queue", { p_patch: p.patch, p_limit: room });
  if (error) return text("очередь: " + error.message, 500);
  if (!queue?.length) {
    await sb.from("mail_patches").update({ done: true }).eq("patch", p.patch);
    return text(`патч ${p.patch}: ${tg}разослан всем`);
  }

  const champs = champsOf(n);
  const fn = `${env("SUPABASE_URL")}/functions/v1/patch-mail`;
  const batch = await Promise.all(queue.map(async (q: { user_id: string; email: string; nick: string | null }) => {
    const unsub = `${fn}?u=${q.user_id}&t=${await sign(q.user_id)}`;
    const m = letter(p, champs, q.nick, unsub);
    return { from: FROM, to: [q.email], subject: m.subject, text: m.text, html: m.html,
      headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
  }));
  const res = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json",
      "Idempotency-Key": `patch-${p.patch}-${queue[0].user_id}-${queue.length}` },
    body: JSON.stringify(batch),
  });
  if (!res.ok) return text(`Resend ${res.status}: ${await res.text()}`, 502);
  await sb.from("mail_sends").insert(queue.map((q: { user_id: string }) => ({ patch: p.patch, user_id: q.user_id })));
  return text(`патч ${p.patch}: ${tg}отправлено ${queue.length}`);
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  try {
    if (url.searchParams.has("u")) return await unsubscribe(url);
    const secret = req.headers.get("x-cron-secret") ?? "";
    if (req.method === "POST" && secret && same(secret, env("CRON_SECRET"))) return await run();
    return text("not found", 404);
  } catch (e) {
    return text(String(e instanceof Error ? e.message : e), 500);
  }
});
