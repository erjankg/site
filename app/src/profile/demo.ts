// Только для макета (VITE_LOCAL_IMG=1): сервера там нет, поэтому «Профиль» и «Пользователи» играют на выдуманных данных.
// На экране это помечено «демо — без сервера». На сайте эти хуки не используются.
import { useCallback, useEffect, useMemo, useState } from "react";
import type * as L from "@/lobby/lobby";
import type { MainRole, PlayerRow, Profile, ProfileEdit, Rank, useProfile, usePlayers } from "@/lobby/profile";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const acts = (n: number) => ["Ahri", "Garen", "Jinx", "LeeSin", "Thresh", "Darius", "Yasuo", "Lux", "Ezreal", "Vi"].slice(0, n);

export function useProfileDemo(): ReturnType<typeof useProfile> {
  const [me, setMe] = useState<L.Me | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"loading" | "ready">("loading");
  useEffect(() => {
    const t = setTimeout(() => setPhase("ready"), 400);
    return () => clearTimeout(t);
  }, []);
  const history: L.HistoryItem[] = useMemo(
    () =>
      me?.nick
        ? ([
            { id: "h1", code: "e1e1e1", status: "done", mySide: "blue", opponentNick: "Ari_main", actions: acts(0), locked: [], moveSeconds: 45, createdAt: new Date(Date.now() - 864e5).toISOString() },
            { id: "h2", code: "e2e2e2", status: "closed", mySide: "red", opponentNick: null, actions: acts(0), locked: [], moveSeconds: 60, createdAt: new Date(Date.now() - 3 * 864e5).toISOString() },
          ] as unknown as L.HistoryItem[])
        : [],
    [me?.nick],
  );
  const step = useCallback(async (f: () => void) => {
    setBusy(true);
    await wait(450);
    f();
    setBusy(false);
  }, []);
  return {
    phase,
    me,
    profile,
    history,
    busy,
    error: null,
    saveNick: (nick: string) =>
      step(() => {
        const m = { id: "me", nick, guest: me?.guest ?? true };
        setMe(m);
        setProfile((p) => ({ ...(p ?? { id: "me", mainRole: null, maxRank: null, socials: {}, visible: true }), nick, google: !m.guest }));
      }),
    save: (p: ProfileEdit) => step(() => setProfile((x) => (x ? { ...x, ...p } : x))),
    linkGoogle: () =>
      step(() => {
        setMe((m) => ({ id: "me", nick: m?.nick ?? "Эржан", guest: false }));
        setProfile((p) => ({ ...(p ?? { id: "me", nick: "Эржан", mainRole: null, maxRank: null, socials: {}, visible: true }), google: true }));
      }),
    switchToGoogle: () => step(() => setMe((m) => (m ? { ...m, guest: false, googleTaken: undefined } : m))),
    deleteAccount: () =>
      step(() => {
        setMe(null);
        setProfile(null);
      }),
  } as ReturnType<typeof useProfile>;
}

const NICKS: [string, MainRole | null, Rank | null][] = [
  ["Ari_main", "mid", "grandmaster"],
  ["Garen42", "top", "diamond"],
  ["JungleKing", "jungle", "master"],
  ["Thresh_hook", "support", "challenger"],
  ["ADCarry", "adc", "emerald"],
  ["Skryt", null, null],
  ["KZ_Sovereign", "mid", "sovereign"],
  ["Bishkek_top", "top", "platinum"],
  ["LeeSinKick", "jungle", "gold"],
  ["NamiWave", "support", null],
];
const ALL: PlayerRow[] = NICKS.map(([nick, mainRole, maxRank], i) => ({ id: "p" + i, nick, mainRole, maxRank }));

export function usePlayersDemo(): ReturnType<typeof usePlayers> {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => ALL.filter((p) => p.nick.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  return {
    list,
    online: new Set(["p0", "p3", "p6"]),
    query,
    more: false,
    open,
    busy,
    error: null,
    search: setQuery,
    loadMore: () => {},
    openPlayer: async (id: string) => {
      const p = ALL.find((x) => x.id === id)!;
      const hidden = p.nick === "Skryt";
      setOpen({
        id,
        nick: p.nick,
        mainRole: hidden ? null : p.mainRole,
        maxRank: hidden ? null : p.maxRank,
        socials: hidden ? {} : p.nick === "Ari_main" ? { youtube: "@ari_main", twitch: "ari_main", telegram: "ari_main" } : p.nick === "Thresh_hook" ? { instagram: "thresh.hook" } : {},
        visible: !hidden,
        google: null,
      });
    },
    closePlayer: () => setOpen(null),
    invite: async () => {
      setBusy(true);
      await wait(500);
      setBusy(false);
      return { code: "f00d42" } as L.Room;
    },
  } as ReturnType<typeof usePlayers>;
}
