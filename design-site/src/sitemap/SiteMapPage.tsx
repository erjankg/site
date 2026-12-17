// "Карта сайта" page: shell wireframe per device, main chains, section cards. min: ky. Bundle lines 1455–1457.
// `go(key)` navigates the mock; "champion" maps to "champion-Thresh".
import * as React from "react";
import { ArrowRight, Monitor, Smartphone, Tablet } from "lucide-react"; // min: Hg, K2, tw, ow
import { cn } from "@/lib/utils"; // min: E
import { Panel } from "@/components/Panel"; // min: q
import { SectionHeader } from "@/components/SectionHeader"; // min: wa
import { SegmentedControl } from "@/components/SegmentedControl"; // min: Xe
import { DeviceMock, type Device } from "./DeviceMock"; // min: yy
import { SITE_MAP_CARDS, SITE_MAP_LABEL, SITE_MAP_STATUS } from "./siteMapConfig"; // min: by, s0, wy

const target = (k: string) => (k === "champion" ? "champion-Thresh" : k);

// min: ky
export function SiteMapPage({ go }: { go: (key: string) => void }) {
  const [dev, setDev] = React.useState<Device>("pc");
  return (
    <>
      <SectionHeader
        title="Карта сайта"
        subtitle="Как устроен сайт: разделы, что внутри, как связаны и как выглядят на каждом устройстве. Клик по разделу — открыть его в макете."
      />
      <Panel
        title="Каркас — одинаковый на всех страницах"
        actions={
          <SegmentedControl
            label="Устройство"
            size="sm"
            value={dev}
            onChange={setDev}
            options={[
              { value: "phone", label: "Телефон", icon: <Smartphone className="size-4" /> },
              { value: "tablet", label: "Планшет", icon: <Tablet className="size-4" /> },
              { value: "pc", label: "ПК", icon: <Monitor className="size-4" /> },
            ]}
          />
        }
      >
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
          <DeviceMock dev={dev} />
          <ul className="flex flex-col gap-2 text-base text-txt-2">
            {dev === "phone" && (
              <>
                <li>
                  <b className="text-txt">Внизу — 5 табов:</b> Мета, Чемпионы, Предметы, Драфт, «Ещё» (остальные 6
                  разделов + профиль).
                </li>
                <li>
                  <b className="text-txt">Сверху — поиск</b> по чемпам, предметам, рунам. Липнет при скролле.
                </li>
                <li>
                  <b className="text-txt">Одна колонка.</b> Таблицы показывают 3 главные колонки, остальное — на
                  странице чемпа.
                </li>
                <li>
                  <b className="text-txt">Шторки снизу</b> для быстрых вещей (предмет, выбор чемпа). Всё большое —
                  отдельная страница.
                </li>
                <li>Телефон боком — вместо табов узкий рельс слева, чтобы осталось место под контент.</li>
              </>
            )}
            {dev === "tablet" && (
              <>
                <li>
                  <b className="text-txt">Слева узкий рельс 92px:</b> иконка + подпись под ней (на планшете нет
                  наведения, подсказки не годятся).
                </li>
                <li>
                  <b className="text-txt">Таблицы без бокового скролла:</b> 5 колонок вместо 7, шапка липнет.
                </li>
                <li>
                  <b className="text-txt">2 колонки</b> там, где влезает (Мета, калькулятор боком).
                </li>
              </>
            )}
            {dev === "pc" && (
              <>
                <li>
                  <b className="text-txt">Слева раскрытый рельс</b> с подписями (с 1200px).
                </li>
                <li>
                  <b className="text-txt">Контент + правая колонка</b> на страницах, где есть что показать сбоку.
                </li>
                <li>
                  <b className="text-txt">1920 / 2560:</b> весь блок по центру, ширина не больше 1840px — таблицы не
                  растягиваются.
                </li>
                <li>Подсказки при наведении — только с мышкой.</li>
              </>
            )}
          </ul>
        </div>
      </Panel>
      <Panel title="Главные цепочки" subtitle="Сайт держится на том, что из любого места можно перейти дальше — нет тупиков">
        <div className="flex flex-col gap-3">
          {[
            ["winrate", "champion", "calc"],
            ["champions", "champion", "items"],
            ["tiers", "champion", "draft"],
            ["patch", "champion", "calc"],
          ].map((chain, ci) => (
            <div key={ci} className="flex flex-wrap items-center gap-2">
              {chain.map((k, i) => (
                <span key={k + i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => go(target(k))}
                    className="press h-10 rounded-md bg-surface-3 px-3 font-medium"
                  >
                    {SITE_MAP_LABEL[k]}
                  </button>
                  {i < chain.length - 1 && <ArrowRight className="size-4 text-txt-3" />}
                </span>
              ))}
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SITE_MAP_CARDS.map((c) => {
          const [statusText, statusClass] = SITE_MAP_STATUS[c.status];
          return (
            <article key={c.key} className="surface flex flex-col gap-3 rounded-xl p-4 shadow-raised sm:p-5">
              <header className="flex items-start justify-between gap-3">
                <button type="button" onClick={() => go(target(c.key))} className="press -m-1 rounded-sm p-1 text-left">
                  <h2 className="font-display text-lg font-bold">{SITE_MAP_LABEL[c.key]}</h2>
                </button>
                <span className={cn("shrink-0 text-sm", statusClass)}>{statusText}</span>
              </header>
              <p className="text-base text-txt-2">{c.what}</p>
              <ul className="flex flex-col gap-1 text-sm">
                {c.inside.map((line) => (
                  <li key={line} className="flex gap-2">
                    <span className="text-txt-3">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-auto grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t border-line pt-3 text-sm">
                <dt className="text-txt-3">Телефон</dt>
                <dd>{c.phone}</dd>
                <dt className="text-txt-3">ПК</dt>
                <dd>{c.pc}</dd>
                <dt className="text-txt-3">Данные</dt>
                <dd className="text-txt-2">{c.data}</dd>
                {c.links.length > 0 && (
                  <>
                    <dt className="text-txt-3">Ведёт в</dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {c.links.map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => go(target(l))}
                          className="press h-7 rounded-sm bg-surface-3 px-2 text-xs coarse:h-9"
                        >
                          {SITE_MAP_LABEL[l]}
                        </button>
                      ))}
                    </dd>
                  </>
                )}
              </dl>
            </article>
          );
        })}
      </div>
    </>
  );
}
