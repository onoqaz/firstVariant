import React, { Component, Suspense, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Box, ExternalLink, Eye, Image as ImageIcon, Maximize2, Sliders } from 'lucide-react';
import { PageSkeleton } from '../../../components/PageSkeleton';
import { ENGINE_LOADERS } from './engineLoaders';
import type { SimulatorSpec } from './types';
import { useViewportActive } from './useViewportActive';

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

class SimulatorErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export interface InteractiveFigureProps {
  spec: SimulatorSpec;
  fallbackSvg?: string;
  caption: string;
  moduleId?: string;
  onZoomFallback?: () => void;
}

export const InteractiveFigure: React.FC<InteractiveFigureProps> = ({
  spec,
  fallbackSvg,
  caption,
  moduleId,
  onZoomFallback,
}) => {
  const [mode, setMode] = useState<'sim' | 'svg'>('sim');
  const [activated, setActivated] = useState(spec.activationMode !== 'click');
  const { ref, hasEntered } = useViewportActive();

  const staticFallback = fallbackSvg ? (
    <span className="block bg-white p-2 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <button
        type="button"
        onClick={onZoomFallback}
        className="group relative block w-full text-left cursor-zoom-in focus:outline-none"
        title="Нажмите, чтобы увеличить схему"
      >
        <img
          src={fallbackSvg}
          alt={caption}
          className="w-full h-auto max-h-[540px] object-contain mx-auto rounded-lg"
        />
        <span className="mt-2 flex items-center justify-between gap-3 px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs">
          <span className="font-medium leading-snug">{caption}</span>
          {onZoomFallback && (
            <span className="inline-flex items-center gap-1 font-bold text-sky-700 shrink-0 group-hover:underline">
              <Maximize2 className="w-3.5 h-3.5" />
              Увеличить
            </span>
          )}
        </span>
      </button>
    </span>
  ) : (
    <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-500">
      Не удалось отобразить симулятор: {caption}
    </div>
  );

  const isExternalUrl = spec.fullscreenUrl?.startsWith('/models-3d/') || spec.fullscreenUrl?.startsWith('http');
  const fullHref =
    spec.fullscreenUrl && !isExternalUrl && moduleId
      ? `${spec.fullscreenUrl}${spec.fullscreenUrl.includes('?') ? '&' : '?'}fromModule=${encodeURIComponent(moduleId)}`
      : spec.fullscreenUrl;

  const SimComponent = spec.engine !== 'model-3d' ? ENGINE_LOADERS[spec.engine] : null;
  const iframeSrc =
    spec.engine === 'model-3d' && typeof spec.config?.iframeSrc === 'string'
      ? spec.config.iframeSrc
      : null;

  return (
    <div
      ref={ref}
      className="my-6 rounded-2xl border border-amber-500/40 bg-amber-50/50 dark:bg-slate-950/70 p-3.5 md:p-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0 space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            <Sliders className="w-3.5 h-3.5" />
            Интерактивная схема
          </div>
          <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
            {spec.title || caption}
          </div>
          {spec.task && (
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <strong className="text-slate-800 dark:text-slate-200">Попробуй сам:</strong>{' '}
              {spec.task}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {fallbackSvg && (
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'sim' ? 'svg' : 'sim'))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              {mode === 'sim' ? (
                <>
                  <ImageIcon className="w-3.5 h-3.5" />
                  SVG
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  Интерактив
                </>
              )}
            </button>
          )}

          {fullHref &&
            (isExternalUrl ? (
              <a
                href={fullHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                <span>На весь экран</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <Link
                to={fullHref}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                <span>На весь экран</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            ))}
        </div>
      </div>

      {mode === 'svg' ? (
        staticFallback
      ) : !activated ? (
        <div className="space-y-3">
          {staticFallback}
          <button
            type="button"
            onClick={() => setActivated(true)}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Box className="w-4 h-4" />
            Запустить интерактивный 3D-разрез
          </button>
        </div>
      ) : !hasEntered ? (
        <PageSkeleton />
      ) : (
        <SimulatorErrorBoundary fallback={staticFallback}>
          {iframeSrc ? (
            <iframe
              src={iframeSrc}
              className="w-full h-[600px] rounded-xl border border-slate-700 bg-slate-950"
              title={spec.title || caption}
            />
          ) : SimComponent ? (
            <Suspense fallback={<PageSkeleton />}>
              <SimComponent initialState={spec.config} compact fallbackSvg={fallbackSvg} />
            </Suspense>
          ) : (
            staticFallback
          )}
        </SimulatorErrorBoundary>
      )}
    </div>
  );
};
