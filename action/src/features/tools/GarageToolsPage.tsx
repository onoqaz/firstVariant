import React, { useState } from 'react';
import {
  Battery,
  BookOpen,
  Cable,
  ClipboardCheck,
  Palette,
  Wrench,
} from 'lucide-react';
import {
  FuseLeakSection,
  WireSectionCalcSection,
} from './components/CalcToolsSections';
import {
  ChecklistsSection,
  ResourcesSection,
  WireColorsSection,
} from './components/ReferenceToolsSections';
import type { ToolSection } from './data/toolsData';
import { decodeWireCode } from './model/wireDecoder';

export { decodeWireCode };

const SECTION_TABS: ReadonlyArray<{
  id: ToolSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'fuse', label: 'Утечка по мВ', icon: Battery },
  { id: 'wire', label: 'Сечение и пред', icon: Cable },
  { id: 'colors', label: 'Цвета проводов', icon: Palette },
  { id: 'checklists', label: 'Чеклисты бокса', icon: ClipboardCheck },
  { id: 'resources', label: 'Схемы и OBD-II', icon: BookOpen },
];

export const GarageToolsPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState<ToolSection>('fuse');

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mb-2">
          <Wrench className="w-3.5 h-3.5" />
          Полевой режим для гаража (Mobile-First)
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Карманные инструменты диагноста у капота
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Крупные кнопки под телефон или планшет в боксе: утечка по мВ, сечение провода, расшифровка
          цветов 3 школ и чеклисты приёмки.
        </p>

        <div className="mt-5 grid grid-cols-2 lg:grid-cols-5 gap-2.5">
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`min-h-[52px] px-3 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border transition-all ${
                  active
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeSection === 'fuse' && <FuseLeakSection />}
      {activeSection === 'wire' && <WireSectionCalcSection />}
      {activeSection === 'colors' && <WireColorsSection />}
      {activeSection === 'checklists' && <ChecklistsSection />}
      {activeSection === 'resources' && <ResourcesSection />}
    </div>
  );
};
