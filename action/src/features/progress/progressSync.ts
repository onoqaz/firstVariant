import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearLocalProgressState,
  readLocalProgressState,
  writeLocalProgressState,
} from './progressMigrations';
import { hasMeaningfulProgress } from './progressReducer';
import { API_URL, DEFAULT_STATE, type ProgressState, type SyncStatus } from './types';

interface UseProgressSyncOptions {
  state: ProgressState;
  onHydrate: (state: ProgressState) => void;
}

export function useProgressSync({ state, onHydrate }: UseProgressSyncOptions) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');

  const hydratedRef = useRef(false);
  const skipNextSaveRef = useRef(false);
  const pendingSaveRef = useRef(false);
  const latestStateRef = useRef<ProgressState>(state);
  const saveTimerRef = useRef<number | null>(null);
  const onHydrateRef = useRef(onHydrate);

  latestStateRef.current = state;
  onHydrateRef.current = onHydrate;

  // Mirror progress to versioned localStorage envelope immediately
  useEffect(() => {
    writeLocalProgressState(state);
  }, [state]);

  // Initial load from SQLite3 API (with seamless migration from localStorage)
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      try {
        const res = await fetch(API_URL, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          exists: boolean;
          state: Partial<ProgressState> | null;
        };
        if (cancelled) return;

        if (data.exists && data.state) {
          const merged: ProgressState = { ...DEFAULT_STATE, ...data.state };
          skipNextSaveRef.current = true;
          hydratedRef.current = true;
          onHydrateRef.current(merged);
          setSyncStatus('saved');
          return;
        }

        // Fresh SQLite DB: migrate non-empty localStorage progress automatically
        const local = readLocalProgressState();
        hydratedRef.current = true;
        if (hasMeaningfulProgress(local)) {
          setSyncStatus('saving');
          const putRes = await fetch(API_URL, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(local),
          });
          if (!putRes.ok) throw new Error(`PUT HTTP ${putRes.status}`);
          if (cancelled) return;
        }
        setSyncStatus('saved');
      } catch {
        if (cancelled) return;
        hydratedRef.current = true;
        setSyncStatus('offline');
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced persist to SQLite3 on state change
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    pendingSaveRef.current = true;
    setSyncStatus('saving');

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(async () => {
      saveTimerRef.current = null;
      const snapshot = latestStateRef.current;
      try {
        const res = await fetch(API_URL, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(snapshot),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        pendingSaveRef.current = false;
        setSyncStatus('saved');
      } catch {
        setSyncStatus('offline');
      }
    }, 300);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [state]);

  // Flush unsaved changes on tab hide/close using sendBeacon
  useEffect(() => {
    const flushBeacon = () => {
      if (!hydratedRef.current || !pendingSaveRef.current) return;
      try {
        const blob = new Blob([JSON.stringify(latestStateRef.current)], {
          type: 'application/json',
        });
        if (navigator.sendBeacon(API_URL, blob)) {
          pendingSaveRef.current = false;
        }
      } catch {
        // ignore
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushBeacon();
    };

    window.addEventListener('pagehide', flushBeacon);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flushBeacon);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const resetRemote = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingSaveRef.current = false;
    skipNextSaveRef.current = true;
    clearLocalProgressState();
    setSyncStatus('saving');
    fetch(API_URL, { method: 'DELETE' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setSyncStatus('saved');
      })
      .catch(() => setSyncStatus('offline'));
  }, []);

  return { syncStatus, resetRemote };
}
