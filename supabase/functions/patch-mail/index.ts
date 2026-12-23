// Письма о новых патчах Wild Rift (Эржан 2026-12-23). Таблицы и функции — миграция 20261223190000_patch_mail.sql.
//  POST с заголовком x-cron-secret — раз в день из pg_cron: есть новый патч → письма подписчикам (до DAY_CAP в сутки,
//    остальным — в следующие дни; каждому один раз на патч).
//  GET/POST ?u=<игрок>&t=<подпись> — ссылка «отписаться» из письма (POST — отписка в один клик из Gmail/почты).
// Секреты (supabase secrets): RESEND_API_KEY, CRON_SECRET, UNSUB_SECRET. SUPABASE_URL/SERVICE_ROLE_KEY даёт сама платформа.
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

interface NoteRow { kind: string; mode?: string; name: string; nameRu?: string }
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

async function champsOf(patch: string): Promise<string[]> {
  const r = await fetch(`${SITE}/data/patches/${encodeURIComponent(patch)}/notes.json`, { cache: "no-store" });
  if (!r.ok) return [];
  const rows = ((await r.json()).rows ?? []) as NoteRow[];
  return [...new Set(rows.filter((x) => x.kind === "champion" && !x.mode).map((x) => x.nameRu || x.name))];
}

async function run(): Promise<Response> {
  const sb = db();
  const r = await fetch(`${SITE}/data/patches.json`, { cache: "no-store" });
  if (!r.ok) return text("patches.json: " + r.status, 502);
  const notes = ((await r.json()).notes ?? []) as Patch[];
  const p = notes[notes.length - 1];
  if (!p?.patch) return text("нет патча", 502);

  const { data: row } = await sb.from("mail_patches").select("done").eq("patch", p.patch).maybeSingle();
  if (row?.done) return text(`патч ${p.patch}: уже разослан`);
  if (!row) await sb.from("mail_patches").insert({ patch: p.patch });

  const since = new Date(Date.now() - 24 * 3600e3).toISOString();
  const { count: today } = await sb.from("mail_sends").select("*", { count: "exact", head: true }).gte("sent_at", since);
  const room = DAY_CAP - (today ?? 0);
  if (room <= 0) return text(`патч ${p.patch}: лимит на сутки исчерпан, продолжу завтра`);

  const { data: queue, error } = await sb.rpc("patch_mail_queue", { p_patch: p.patch, p_limit: room });
  if (error) return text("очередь: " + error.message, 500);
  if (!queue?.length) {
    await sb.from("mail_patches").update({ done: true }).eq("patch", p.patch);
    return text(`патч ${p.patch}: разослан всем`);
  }

  const champs = await champsOf(p.patch);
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
  return text(`патч ${p.patch}: отправлено ${queue.length}`);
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
