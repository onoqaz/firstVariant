import React from 'react';

export const PageSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Загрузка страницы">
    <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800/80" />
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <div className="h-44 rounded-2xl bg-slate-200 dark:bg-slate-800/70" />
      <div className="h-44 rounded-2xl bg-slate-200 dark:bg-slate-800/70" />
      <div className="h-44 rounded-2xl bg-slate-200 dark:bg-slate-800/70" />
    </div>
  </div>
);
