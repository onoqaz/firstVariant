import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckSquare,
  Lock,
  RotateCcw,
  Search,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { useProgressActions, useProgressState } from '../../../store/useProgressStore';
import { isModuleUnlocked } from '../../course/courseSequence';
import {
  CHECKLISTS,
  FREE_OBD_APPS,
  FREE_SCHEMATICS,
  QUICK_WIRE_CODES,
  type ResourceTab,
} from '../data/toolsData';
import { decodeWireCode, type WireSchool } from '../model/wireDecoder';

export const WireColorsSection: React.FC = () => {
  const [colorQuery, setColorQuery] = useState('SW/GE');
  const [schoolFilter, setSchoolFilter] = useState<WireSchool>('all');
  const decodedWires = useMemo(
    () => decodeWireCode(colorQuery, schoolFilter),
    [colorQuery, schoolFilter]
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
      <div>
        <h2 className="text-lg font-extrabold">Переводчик цветов проводов (3 школы)</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Введите код со схемы (например <code>SW/GE</code>, <code>L-W</code>,{' '}
          <code>DK BLU/WHT</code>) или выберите быстрый пресет.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={colorQuery}
          onChange={(e) => setColorQuery(e.target.value)}
          placeholder="SW/GE, WS/BL, L-W, B-R, DK BLU/WHT, BLK..."
          className="flex-1 min-h-[50px] px-4 rounded-xl text-base font-mono font-bold uppercase bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
        />
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'DIN/VAG', 'Toyota/Hyundai', 'USA/Ford/GM'] as WireSchool[]).map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => setSchoolFilter(sc)}
              className={`min-h-[50px] px-3 rounded-xl text-xs font-bold border ${
                schoolFilter === sc
                  ? 'bg-sky-500 text-slate-950 border-sky-500'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {sc === 'all' ? 'Все школы' : sc}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_WIRE_CODES.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setColorQuery(code)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors ${
              colorQuery.toUpperCase() === code
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'
            }`}
          >
            {code}
          </button>
        ))}
      </div>

      {decodedWires.length === 0 ? (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
          Код <strong>{colorQuery}</strong> не распознан. Проверьте сокращение или разделитель (
          <code>/</code> для DIN/USA, <code>-</code> для Toyota/Hyundai).
        </div>
      ) : (
        <div className="space-y-4">
          {decodedWires.map((w, idx) => (
            <div
              key={`${w.school}-${idx}`}
              className="p-4 md:p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-sky-500/15 text-sky-600 dark:text-sky-400 mb-1">
                    Школа: {w.school}
                  </span>
                  <div className="text-lg font-extrabold">
                    {w.base.ru}
                    {w.stripe ? ` с полосой: ${w.stripe.ru.toLowerCase()}` : ' (одноцветный)'}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                <svg viewBox="0 0 440 76" className="w-full h-16">
                  <rect x="12" y="29" width="38" height="18" rx="3" fill="#d97706" />
                  <line x1="14" y1="34" x2="48" y2="34" stroke="#fbbf24" strokeWidth="1.5" />
                  <line x1="14" y1="42" x2="48" y2="42" stroke="#fbbf24" strokeWidth="1.5" />

                  <rect x="390" y="29" width="38" height="18" rx="3" fill="#d97706" />
                  <line x1="392" y1="34" x2="426" y2="34" stroke="#fbbf24" strokeWidth="1.5" />
                  <line x1="392" y1="42" x2="426" y2="42" stroke="#fbbf24" strokeWidth="1.5" />

                  <rect
                    x="48"
                    y="18"
                    width="344"
                    height="40"
                    rx="6"
                    fill={w.base.hex}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />

                  {w.stripe && (
                    <rect x="48" y="33" width="344" height="10" fill={w.stripe.hex} />
                  )}

                  <rect
                    x="48"
                    y="20"
                    width="344"
                    height="6"
                    rx="3"
                    fill="#ffffff"
                    fillOpacity="0.16"
                  />
                </svg>
              </div>

              <div className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{w.note}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ChecklistsSection: React.FC = () => {
  const { state } = useProgressState();
  const { toggleChecklistItem, resetChecklist } = useProgressActions();

  return (
    <div className="space-y-5">
      {CHECKLISTS.map((list) => {
        const total = list.items.length;
        const checkedArray = state.checklists[list.id] || Array(total).fill(false);
        const doneCount = checkedArray.slice(0, total).filter(Boolean).length;
        const pct = Math.round((doneCount / total) * 100);

        return (
          <div
            key={list.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  {list.id === 'garage-hv-safety' ? (
                    <ShieldAlert className="w-5 h-5 text-rose-500" />
                  ) : list.id === 'garage-6steps' ? (
                    <Zap className="w-5 h-5 text-amber-500" />
                  ) : (
                    <CheckSquare className="w-5 h-5 text-sky-500" />
                  )}
                  <h3 className="text-base font-extrabold">{list.title}</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {list.subtitle} · Выполнено: <strong>{doneCount}/{total}</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => resetChecklist(list.id, total)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Сбросить
              </button>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-4">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="space-y-2">
              {list.items.map((itemText, idx) => {
                const checked = Boolean(checkedArray[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleChecklistItem(list.id, idx, total)}
                    className={`w-full min-h-[48px] p-3 rounded-xl border text-left flex items-center gap-3 transition-all ${
                      checked
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 text-xs font-black ${
                        checked
                          ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                          : 'border-slate-400 dark:border-slate-600'
                      }`}
                    >
                      {checked ? '✓' : ''}
                    </span>
                    <span className={`text-sm ${checked ? 'line-through opacity-80' : 'font-medium'}`}>
                      {itemText}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const ResourcesSection: React.FC = () => {
  const { state } = useProgressState();
  const [resourceTab, setResourceTab] = useState<ResourceTab>('schematics');
  const [resourceQuery, setResourceQuery] = useState('');

  const filteredSchematics = useMemo(() => {
    const q = resourceQuery.trim().toLowerCase();
    if (!q) return FREE_SCHEMATICS;
    return FREE_SCHEMATICS.filter((item) =>
      `${item.name} ${item.platform} ${item.coverage} ${item.notes} ${item.tags.join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [resourceQuery]);

  const filteredObdApps = useMemo(() => {
    const q = resourceQuery.trim().toLowerCase();
    if (!q) return FREE_OBD_APPS;
    return FREE_OBD_APPS.filter((item) =>
      `${item.name} ${item.platform} ${item.coverage} ${item.notes} ${item.tags.join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [resourceQuery]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">Бесплатные электросхемы и программы OBD-II</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Быстрый справочник у капота. Подробные разборы — в{' '}
            {isModuleUnlocked('18', state) ? (
              <Link to="/course/10" className="text-sky-500 font-bold hover:underline">
                Модуле 10 (Схемы)
              </Link>
            ) : (
              <span
                className="inline-flex items-center gap-0.5 text-slate-400 font-semibold cursor-not-allowed"
                title="Модуль откроется по ходу курса"
              >
                <Lock className="w-3 h-3" />
                Модуле 10 (Схемы)
              </span>
            )}{' '}
            и{' '}
            {isModuleUnlocked('09', state) ? (
              <Link to="/course/25" className="text-sky-500 font-bold hover:underline">
                Модуле 25 (OBD-II)
              </Link>
            ) : (
              <span
                className="inline-flex items-center gap-0.5 text-slate-400 font-semibold cursor-not-allowed"
                title="Модуль откроется по ходу курса"
              >
                <Lock className="w-3 h-3" />
                Модуле 25 (OBD-II)
              </span>
            )}
            .
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {[
          { id: 'schematics' as ResourceTab, label: `Бесплатные схемы (${FREE_SCHEMATICS.length})` },
          { id: 'obd' as ResourceTab, label: `Бесплатные OBD-II (${FREE_OBD_APPS.length})` },
          { id: 'elm' as ResourceTab, label: 'Выбор ELM327 и поиск PDF' },
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setResourceTab(st.id)}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
              resourceTab === st.id
                ? 'bg-sky-500 text-slate-950 border-sky-500'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {resourceTab !== 'elm' && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={resourceQuery}
              onChange={(e) => setResourceQuery(e.target.value)}
              placeholder="Фильтр по марке или платформе (например: Ford, VAG, Lada, Renault, Android)..."
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['VAG', 'Ford', 'Toyota', 'Renault', 'Lada', 'Android', 'Windows', 'предохранители'].map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setResourceQuery(resourceQuery === chip ? '' : chip)}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold border transition-colors ${
                    resourceQuery.toLowerCase() === chip.toLowerCase()
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {chip}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {resourceTab === 'schematics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredSchematics.map((item) => (
            <div
              key={item.name}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-extrabold text-sky-600 dark:text-sky-400">
                  {item.name}
                </div>
                <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  {item.platform}
                </span>
              </div>
              <div className="text-[12px] font-bold text-emerald-600 dark:text-emerald-400">
                Охват: {item.coverage}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.notes}
              </p>
            </div>
          ))}
          {filteredSchematics.length === 0 && (
            <div className="col-span-full p-6 text-center text-sm text-slate-500">
              Ничего не найдено по запросу «{resourceQuery}». Попробуйте очистить фильтр.
            </div>
          )}
        </div>
      )}

      {resourceTab === 'obd' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredObdApps.map((item) => (
            <div
              key={item.name}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                  {item.name}
                </div>
                <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  {item.platform}
                </span>
              </div>
              <div className="text-[12px] font-bold text-sky-600 dark:text-sky-400">
                Марки: {item.coverage}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.notes}
              </p>
            </div>
          ))}
          {filteredObdApps.length === 0 && (
            <div className="col-span-full p-6 text-center text-sm text-slate-500">
              Ничего не найдено по запросу «{resourceQuery}». Попробуйте очистить фильтр.
            </div>
          )}
        </div>
      )}

      {resourceTab === 'elm' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs sm:text-sm">
            <div className="font-extrabold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              Выбор правильного ELM327
            </div>
            <ul className="list-disc list-inside space-y-1.5 text-slate-700 dark:text-slate-300">
              <li>
                Берите строго <strong>ELM327 v1.5 на чипе PIC18F25K80</strong> (или{' '}
                <code>vLinker MC+/FD+</code>, <code>OBDLink</code>, <code>ELS27</code>).
              </li>
              <li>
                Избегайте дешёвых синих подделок <strong>v2.1</strong> — у них урезаны AT-команды,
                они не работают с <code>PyClip</code>, <code>OpenDiag</code>, <code>FORScan</code> и
                марочными профилями <code>Car Scanner</code>.
              </li>
              <li>
                Бесплатные программы закрывают чтение DTC, Live Data и базовые тесты, но не заменяют
                дилерское ПО для онлайн-кодирования и привязки ключей.
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30 space-y-2 text-xs sm:text-sm">
            <div className="font-extrabold text-sky-700 dark:text-sky-400">
              Точные запросы для поиска бесплатных PDF-схем
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              <div className="p-2 rounded-lg bg-slate-900 text-sky-300">
                &quot;&lt;Модель&gt; &lt;Год&gt; EWD pdf&quot;
              </div>
              <div className="p-2 rounded-lg bg-slate-900 text-sky-300">
                &quot;&lt;Модель&gt; &lt;Год&gt; wiring diagram pdf&quot;
              </div>
              <div className="p-2 rounded-lg bg-slate-900 text-sky-300">
                &quot;&lt;Модель&gt; &lt;Код ЭБУ&gt; pinout&quot;
              </div>
              <div className="p-2 rounded-lg bg-slate-900 text-sky-300">
                &quot;&lt;Модель&gt; FSM pdf&quot;
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Всегда сверяйте рынок сбыта (EU / US / JP / RU), год и код двигателя — американская и
              европейская схемы одной модели могут отличаться по цветам и пинам.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
