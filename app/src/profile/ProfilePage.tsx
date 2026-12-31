// Вкладка «Профиль» (#profile). Вход через Google (и One Tap — окошко рисует сам Google), ник, профиль по желанию,
// «Показывать мой профиль», мои тир-листы, история драфтов, «Удалить аккаунт». Логика — useProfile() (lobby/profile.ts).
import { useEffect, useMemo, useState } from "react";
import { Check, Eye, EyeOff, ListOrdered, LogIn, Mail, MailX, Pencil, Trash2, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { loadDraftModel, type DraftModel } from "@/draft/model";
import { loadMyTiers } from "@/lib/myTierStorage";
import { getPatchMail, setPatchMail, useProfile, type MainRole, type Rank, type Socials } from "@/lobby/profile";
import { DeleteConfirm, ERR_RU, HistoryRows, NickForm } from "@/lobby/LobbyScreen";
import { Chip, DEMO, DemoTag, NET_LIST, RANK_LIST, RankMark, ROLE_KEYS, roleRu, SOCIAL } from "./bits";
import { RoleIcon } from "@/components/RoleIcon";
import { useProfileDemo } from "./demo";
import { useNew } from "@/look/look";

const useP = DEMO ? useProfileDemo : useProfile;

export function ProfilePage({ go }: { go: (route: string) => void }) {
  const p = useP();
  const nw = useNew(); // «Новый вид» — только в макете
  const [model, setModel] = useState<DraftModel | null>(null);
  useEffect(() => {
    loadDraftModel("challenger").then(setModel, () => {});
  }, []);
  const me = p.me;
  const signedIn = !!me?.nick;
  return (
    <section className={cn("mx-auto flex w-full flex-col gap-4", nw && !signedIn ? "max-w-md" : "max-w-[1040px]")}>
      <div className="flex items-center gap-2">
        <h1 className="min-w-0 flex-1 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Профиль</h1>
        <DemoTag />
      </div>

      {p.error && (
        <p role="alert" className="surface rounded-xl border border-bad/40 px-3 py-2 text-sm text-bad">
          {ERR_RU[p.error] ?? ERR_RU.bad_args}
        </p>
      )}

      {/* Вернулся от Google, а этот Google уже привязан к другому аккаунту */}
      {me?.googleTaken && (
        <div role="alert" className="surface flex flex-wrap items-center gap-2 rounded-xl border border-gold/40 px-3 py-2">
          <span className="min-w-0 flex-1 text-sm">
            Этот Google уже привязан к другому аккаунту — например, ты входил раньше с телефона.{" "}
            <span className="text-txt-3">Можно войти в тот аккаунт; гость этого браузера останется как был.</span>
          </span>
          <button type="button" disabled={p.busy} onClick={p.switchToGoogle} className="press h-9 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
            Войти в тот аккаунт
          </button>
        </div>
      )}

      {p.phase === "loading" ? (
        <p className="py-16 text-center text-sm text-txt-3">Загружаем…</p>
      ) : p.phase === "error" ? (
        <div className="py-16 text-center">
          <button type="button" onClick={() => location.reload()} className="press h-10 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
            Обновить
          </button>
        </div>
      ) : !signedIn ? (
        <SignIn p={p} />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <AccountCard p={p} />
            <PatchMailCard p={p} />
            {p.profile && <ProfileForm p={p} key={p.profile.id} />}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <TiersCard google={!me!.guest} go={go} />
            <div className="surface flex min-w-0 flex-col gap-3 rounded-xl p-4">
              <h2 className="font-display text-lg font-bold">История драфтов</h2>
              <HistoryRows items={p.history} model={model} busy={p.busy} onOpen={(h) => go("lobby-" + h.code)} />
            </div>
            <DangerCard p={p} />
          </div>
        </div>
      )}
    </section>
  );
}

type P = ReturnType<typeof useProfile>;

// Не входил: Google (основной путь) или просто ник — гостем. One Tap Google покажет сам, сверху справа.
function SignIn({ p }: { p: P }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      <div className="surface flex flex-col gap-3 rounded-xl p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold">Войди, чтобы тебя видели другие игроки</h2>
        <p className="text-sm text-txt-2">С Google ник, профиль, тир-листы и история драфтов будут с тобой на любом устройстве. Почта другим не видна.</p>
        <GoogleBtn p={p} />
        <p className="text-center text-xs text-txt-3">Google может сам предложить вход — в окошке сверху справа.</p>
      </div>
      <NickForm busy={p.busy} onSave={p.saveNick} />
    </div>
  );
}

function GoogleBtn({ p, label = "Войти через Google" }: { p: P; label?: string }) {
  return (
    <button type="button" disabled={p.busy} onClick={p.linkGoogle} className="press flex h-11 items-center justify-center gap-1.5 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv disabled:opacity-40">
      <LogIn className="size-4" />
      {label}
    </button>
  );
}

// Ник (можно сменить) + как вошёл
function AccountCard({ p }: { p: P }) {
  const me = p.me!;
  const [edit, setEdit] = useState(false);
  const [nick, setNick] = useState(me.nick ?? "");
  const ok = nick.trim().length >= 2 && nick.trim().length <= 24;
  return (
    <div className="surface flex flex-col gap-3 rounded-xl p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-3 text-txt-2">
          <UserRound className="size-6" />
        </span>
        {edit ? (
          <form
            className="flex min-w-0 flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!ok) return;
              p.saveNick(nick.trim());
              setEdit(false);
            }}
          >
            <input autoFocus value={nick} onChange={(e) => setNick(e.target.value.slice(0, 24))} aria-label="Ник" className="glass-ctl h-10 min-w-0 flex-1 rounded-md px-3 text-base font-semibold outline-none" />
            <button type="submit" disabled={!ok || p.busy} aria-label="Сохранить ник" className="press grid size-10 shrink-0 place-items-center rounded-md bg-txt text-txt-inv disabled:opacity-40">
              <Check className="size-5" />
            </button>
          </form>
        ) : (
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-xl font-extrabold">{me.nick}</span>
              <span className={cn("shrink-0 rounded-[5px] px-1.5 py-0.5 text-xs font-bold", me.guest ? "bg-txt/10 text-txt-3" : "bg-good/15 text-good")}>{me.guest ? "гость" : "Google"}</span>
            </div>
            <p className="text-xs text-txt-3">{me.guest ? "Ник и история — только в этом браузере" : "Вход через Google — с тобой на любом устройстве"}</p>
          </div>
        )}
        {!edit && (
          <button type="button" onClick={() => setEdit(true)} title="Сменить ник" aria-label="Сменить ник" className="press glass-ctl grid size-10 shrink-0 place-items-center rounded-md text-txt-2">
            <Pencil className="size-4" />
          </button>
        )}
      </div>
      {me.guest && (
        <div className="glass-inset flex flex-col gap-2 rounded-lg p-3">
          <p className="text-sm text-txt-2">Ты гость. Войди через Google — ник и история драфтов останутся, и будут с тобой на телефоне и ПК.</p>
          <GoogleBtn p={p} />
        </div>
      )}
    </div>
  );
}

// «Письма о патчах»: у вошедших через Google включены по умолчанию, выключить — здесь. Гостю писем нет — подсказка войти через Google.
// При первом показе с включёнными письмами — строка-пояснение с «Понятно» (запоминается в этом браузере).
const MAIL_NOTED = "wr-patch-mail-noted";
function PatchMailCard({ p }: { p: P }) {
  const google = !p.me!.guest;
  const [st, setSt] = useState<{ available: boolean; enabled: boolean } | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const [noted, setNoted] = useState(() => {
    try {
      return localStorage.getItem(MAIL_NOTED) === "1";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    if (DEMO) {
      setSt({ available: google, enabled: google }); // макет: сервера нет
      return;
    }
    let off = false;
    getPatchMail().then(
      (r) => !off && setSt(r),
      () => !off && setSt(null),
    );
    return () => {
      off = true;
    };
  }, [google, p.me?.id]);
  if (!st) return null;
  const toggle = async (on: boolean) => {
    setErr(false);
    setSt({ ...st, enabled: on });
    setBusy(true);
    try {
      if (!DEMO) await setPatchMail(on);
    } catch {
      setSt({ ...st, enabled: !on });
      setErr(true);
    }
    setBusy(false);
  };
  const okNote = () => {
    setNoted(true);
    try {
      localStorage.setItem(MAIL_NOTED, "1");
    } catch {
      /* без памяти браузера — просто скрыть */
    }
  };
  return (
    <div className="surface flex flex-col gap-3 rounded-xl p-4">
      {st.available && st.enabled && !noted && (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-good/40 bg-good/10 px-3 py-2">
          <span className="min-w-0 flex-1 text-sm">Письма о новых патчах включены — придут на твою почту Google. Выключить можно здесь, переключателем ниже.</span>
          <button type="button" onClick={okNote} className="press h-9 shrink-0 rounded-md bg-txt px-3 text-sm font-bold text-txt-inv">
            Понятно
          </button>
        </div>
      )}
      {st.available ? (
        <label className="glass-inset flex cursor-pointer items-center gap-3 rounded-lg p-3">
          {st.enabled ? <Mail className="size-5 shrink-0 text-txt-2" /> : <MailX className="size-5 shrink-0 text-txt-3" />}
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Письма о патчах</span>
            <span className="block text-xs text-txt-3">{st.enabled ? "Пришлём письмо на почту Google, когда выйдет новый патч." : "Выключены — писем о патчах не будет."}</span>
          </span>
          <Switch checked={st.enabled} disabled={busy} onCheckedChange={toggle} aria-label="Письма о патчах" />
        </label>
      ) : (
        <div className="glass-inset flex items-center gap-3 rounded-lg p-3">
          <MailX className="size-5 shrink-0 text-txt-3" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Письма о патчах</span>
            <span className="block text-xs text-txt-3">Приходят только тем, кто вошёл через Google. Войди через Google выше — письма включатся сами.</span>
          </span>
        </div>
      )}
      {err && <p className="text-xs text-bad">Не сохранилось — попробуй ещё раз.</p>}
    </div>
  );
}

// Профиль по желанию: роль, макс. ранг, соцсети, «Показывать мой профиль»
function ProfileForm({ p }: { p: P }) {
  const pr = p.profile!;
  const [role, setRole] = useState<MainRole | null>(pr.mainRole);
  const [rank, setRank] = useState<Rank | null>(pr.maxRank);
  const [soc, setSoc] = useState<Socials>(pr.socials);
  const [vis, setVis] = useState(pr.visible);
  const [saved, setSaved] = useState(false);
  const dirty = role !== pr.mainRole || rank !== pr.maxRank || vis !== pr.visible || JSON.stringify(clean(soc)) !== JSON.stringify(clean(pr.socials));
  useEffect(() => {
    if (dirty) setSaved(false);
  }, [dirty]);
  return (
    <form
      className="surface flex flex-col gap-4 rounded-xl p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        await p.save({ mainRole: role, maxRank: rank, socials: clean(soc), visible: vis });
        setSaved(true);
      }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-bold">Мой профиль</h2>
        <span className="text-xs text-txt-3">всё по желанию</span>
      </div>

      {/* Показывать мой профиль — по умолчанию включено */}
      <label className="glass-inset flex cursor-pointer items-center gap-3 rounded-lg p-3">
        {vis ? <Eye className="size-5 shrink-0 text-txt-2" /> : <EyeOff className="size-5 shrink-0 text-txt-3" />}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Показывать мой профиль</span>
          <span className="block text-xs text-txt-3">{vis ? "Другие игроки видят роль, ранг и соцсети." : "Другим виден только ник."}</span>
        </span>
        <Switch checked={vis} onCheckedChange={setVis} aria-label="Показывать мой профиль" />
      </label>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-xs text-txt-3">Главная роль</legend>
        <div data-tray="" className="grid grid-cols-6 gap-1">
          <Chip on={role === null} onClick={() => setRole(null)} title="Не указывать" className="px-1">
            —
          </Chip>
          {ROLE_KEYS.map((r) => (
            <Chip key={r} on={role === r} onClick={() => setRole(r)} title={roleRu(r)} className="px-1">
              <RoleIcon role={r} className="size-4 shrink-0" />
              <span className="sr-only">{roleRu(r)}</span>
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-xs text-txt-3">Максимальный ранг</legend>
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
          <Chip on={rank === null} onClick={() => setRank(null)} className="justify-start">
            Не указывать
          </Chip>
          {RANK_LIST.map((r) => (
            <Chip key={r} on={rank === r} onClick={() => setRank(r)} className="justify-start">
              <RankMark rank={r} />
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-xs text-txt-3">Соцсети — можно вставить ссылку, ник возьмём сами</legend>
        {NET_LIST.map((n) => {
          const S = SOCIAL[n];
          return (
            <label key={n} className="glass-ctl flex h-11 items-center gap-2 rounded-md px-3">
              <S.icon className="size-4 shrink-0 text-txt-2" aria-hidden="true" />
              <span className="w-20 shrink-0 text-sm font-semibold">{S.label}</span>
              <input
                value={soc[n] ?? ""}
                onChange={(e) => setSoc((s) => ({ ...s, [n]: e.target.value.slice(0, 120) }))}
                placeholder={S.hint}
                aria-label={S.label}
                className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-txt-3"
              />
            </label>
          );
        })}
      </fieldset>

      <button type="submit" disabled={!dirty || p.busy} className="press flex h-11 items-center justify-center gap-1.5 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv disabled:opacity-40">
        {p.busy ? "Сохраняем…" : saved && !dirty ? (
          <>
            <Check className="size-4" />
            Сохранено
          </>
        ) : (
          "Сохранить"
        )}
      </button>
    </form>
  );
}
const clean = (s: Socials): Socials => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, (v ?? "").trim()]).filter(([, v]) => v)) as Socials;

// Мои тир-листы: сколько чемпов расставлено по ролям + где хранятся
function TiersCard({ google, go }: { google: boolean; go: (r: string) => void }) {
  const counts = useMemo(() => {
    const b = loadMyTiers();
    return ROLE_KEYS.map((r) => [r, Object.keys(b[r] ?? {}).length] as const);
  }, []);
  const total = counts.reduce((a, [, n]) => a + n, 0);
  return (
    <div className="surface flex flex-col gap-3 rounded-xl p-4">
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 font-display text-lg font-bold">Мои тир-листы</h2>
        <button type="button" onClick={() => go("tiers?mine=1")} className="press glass-ctl flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-txt-2">
          <ListOrdered className="size-4" />
          Открыть
        </button>
      </div>
      {total ? (
        <div className="grid grid-cols-5 gap-1">
          {counts.map(([r, n]) => (
            <span key={r} title={roleRu(r)} className="glass-inset flex h-10 items-center justify-center gap-1.5 rounded-md text-sm">
              <RoleIcon role={r} className="size-4 shrink-0" />
              <span className={cn("tnum", n ? "text-txt" : "text-txt-3")}>{n}</span>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-txt-3">Пока пусто — расставь чемпов в «Тир-листы → Свой».</p>
      )}
      <p className="text-xs text-txt-3">{google ? "Хранятся в аккаунте — видны на любом устройстве." : "Хранятся только в этом браузере. С Google — будут в аккаунте."}</p>
    </div>
  );
}

function DangerCard({ p }: { p: P }) {
  const [confirm, setConfirm] = useState(false);
  const me = p.me!;
  return (
    <div className="surface flex flex-wrap items-center gap-3 rounded-xl p-4">
      <p className="min-w-0 flex-1 text-sm text-txt-3">Удалить ник, профиль и историю навсегда.</p>
      <button type="button" disabled={p.busy} onClick={() => setConfirm(true)} className="press glass-ctl flex h-10 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-bad disabled:opacity-40">
        <Trash2 className="size-4" />
        Удалить аккаунт
      </button>
      {confirm && <DeleteConfirm nick={me.nick ?? ""} google={!me.guest} onDelete={p.deleteAccount} onClose={() => setConfirm(false)} />}
    </div>
  );
}
