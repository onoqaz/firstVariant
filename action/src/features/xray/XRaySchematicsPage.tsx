import React, { useCallback, useEffect, useState } from 'react';
import { Cable, CheckCircle2, Eye, FlipHorizontal2, Trophy } from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { MirrorTab } from './components/MirrorTab';
import { SchoolsTab } from './components/SchoolsTab';
import type { SchoolId, TabId } from './data/schematics';

export const XRaySchematicsPage: React.FC<{ initialTab?: TabId; initialSchool?: SchoolId }> = ({
  initialTab,
  initialSchool,
}) => {
  const { state, completeMission } = useProgress();
  const [tab, setTab] = useState<TabId>(initialTab ?? 'schools');
  const [visitedSchools, setVisitedSchools] = useState<Record<SchoolId, boolean>>({
    vag: (initialSchool ?? 'vag') === 'vag',
    toyota: initialSchool === 'toyota',
    ford: initialSchool === 'ford',
  });
  const [streak, setStreak] = useState(0);

  const handleSchoolVisited = useCallback((school: SchoolId) => {
    setVisitedSchools((prev) => (prev[school] ? prev : { ...prev, [school]: true }));
  }, []);

  const allSchoolsExplored = visitedSchools.vag && visitedSchools.toyota && visitedSchools.ford;
  const schoolMissionDone = state.completedMissions.includes('xray-schools');
  const mirrorMissionDone = state.completedMissions.includes('xray-connector-mirror');

  useEffect(() => {
    if (allSchoolsExplored && !schoolMissionDone) {
      completeMission('xray-schools', 40);
    }
  }, [allSchoolsExplored, schoolMissionDone, completeMission]);

  const handleCompleteMirrorMission = useCallback(() => {
    completeMission('xray-connector-mirror', 40);
  }, [completeMission]);

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes xrayPulse {
          0% { stroke-dashoffset: 32; }
          100% { stroke-dashoffset: 0; }
        }
        .xray-flow {
          stroke-dasharray: 10 6;
          animation: xrayPulse 0.8s linear infinite;
        }
      `}</style>

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 text-xs font-bold mb-2">
              <Cable className="w-4 h-4" />
              Модули 22–24 · Интерактивный X-Ray
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Режим «X-Ray» для 3 школ электросхем и зеркальность разъёмов
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Сравните логику VAG, Toyota и Ford на одной цепи и отработайте безошибочный счёт пинов при виде спереди и сзади.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                schoolMissionDone
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              3 школы: {Object.values(visitedSchools).filter(Boolean).length}/3
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                mirrorMissionDone
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Trophy className="w-4 h-4" />
              Зеркальность: {mirrorMissionDone ? 'Сдано' : `Серия ${streak}/5`}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => setTab('schools')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              tab === 'schools'
                ? 'bg-sky-500 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Eye className="w-4 h-4" />
            Сравнение 3 школ (VAG / Toyota / Ford)
          </button>
          <button
            type="button"
            onClick={() => setTab('mirror')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              tab === 'mirror'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4" />
            Тренажёр зеркальности разъёма
          </button>
        </div>
      </div>

      {tab === 'schools' && (
        <SchoolsTab
          initialSchool={initialSchool}
          visitedSchools={visitedSchools}
          onSchoolVisited={handleSchoolVisited}
        />
      )}

      {tab === 'mirror' && (
        <MirrorTab
          streak={streak}
          onStreakChange={setStreak}
          mirrorMissionDone={mirrorMissionDone}
          onCompleteMirrorMission={handleCompleteMirrorMission}
        />
      )}
    </div>
  );
};
