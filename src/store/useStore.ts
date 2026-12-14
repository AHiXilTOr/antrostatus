// src/store/useStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Group } from 'three';
import { computeRisks, ZONE_MAP, type Severity } from '../data/zones';

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'error';
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ModelProgress {
  loaded: number;
  total: number;
  speed: number; // байт в секунду
}

const LEGACY_THEME_KEY = 'antrostatus-theme';
const STORE_KEY = 'antrostatus-state';

const getSystemTheme = (): ResolvedTheme => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const getLegacyThemeMode = (): ThemeMode | null => {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(LEGACY_THEME_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    // localStorage может быть недоступен
  }
  return null;
};

const resolveTheme = (mode: ThemeMode): ResolvedTheme => {
  return mode === 'system' ? getSystemTheme() : mode;
};

interface AppState {
  // Персист
  activeFactors: string[];
  logs: LogEntry[];
  themeMode: ThemeMode;

  // Производные от персиста
  riskZones: Map<string, Severity>;
  resolvedTheme: ResolvedTheme;

  // Рантайм (не персистится)
  isScanning: boolean;
  modelScene: Group | null;
  modelLoading: boolean;
  modelProgress: ModelProgress;
  modelError: string | null;
  modelAttempt: number;

  // Действия
  toggleFactor: (id: string, label: string) => void;
  clearFactors: () => void;
  addLog: (message: string, type?: LogEntry['type']) => void;
  clearLogs: () => void;
  setScanning: (isScanning: boolean) => void;

  setModelScene: (scene: Group | null) => void;
  setModelLoading: (loading: boolean) => void;
  setModelProgress: (loaded: number, total: number, speed: number) => void;
  setModelError: (error: string | null) => void;
  retryModel: () => void;

  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;
  initTheme: () => void;
}

interface PersistedState {
  themeMode: ThemeMode;
  activeFactors: string[];
  logs: LogEntry[];
}

let themeInitialized = false;

const legacyTheme = getLegacyThemeMode();
const initialThemeMode: ThemeMode = legacyTheme ?? 'system';

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeFactors: [],
      riskZones: new Map(),
      themeMode: initialThemeMode,
      resolvedTheme: resolveTheme(initialThemeMode),

      isScanning: false,
      modelScene: null,
      modelLoading: false,
      modelProgress: { loaded: 0, total: 0, speed: 0 },
      modelError: null,
      modelAttempt: 0,

      logs: [
        {
          id: crypto.randomUUID(),
          timestamp: new Date().toLocaleTimeString('ru-RU'),
          message: 'СИСТЕМА ANTROSTATUS ИНИЦИАЛИЗИРОВАНА.',
          type: 'info',
        },
        {
          id: crypto.randomUUID(),
          timestamp: new Date().toLocaleTimeString('ru-RU'),
          message: 'ОЖИДАНИЕ ВВОДА ДАННЫХ...',
          type: 'info',
        },
      ],

      toggleFactor: (id, label) => {
        const { activeFactors } = get();
        const isActive = activeFactors.includes(id);
        const next = isActive
          ? activeFactors.filter((f) => f !== id)
          : [...activeFactors, id];

        const risks = computeRisks(next);
        set({ activeFactors: next, riskZones: risks });

        get().addLog(
          isActive
            ? `ФАКТОР СНЯТ: ${label.toUpperCase()}`
            : `ФАКТОР ДОБАВЛЕН: ${label.toUpperCase()}`,
          isActive ? 'info' : 'warning',
        );

        if (risks.size > 0) {
          const zoneLabels = Array.from(risks.keys())
            .map((zoneId) => ZONE_MAP[zoneId]?.label ?? zoneId)
            .join(', ')
            .toUpperCase();
          get().addLog(`ОБНОВЛЕНЫ ЗОНЫ РИСКА: ${zoneLabels}`, 'info');
        } else {
          get().addLog('ЗОНЫ РИСКА НЕ ОБНАРУЖЕНЫ', 'info');
        }
      },

      clearFactors: () => set({ activeFactors: [], riskZones: new Map() }),

      addLog: (message, type = 'info') =>
        set((state) => ({
          logs: [
            ...state.logs,
            {
              id: crypto.randomUUID(),
              timestamp: new Date().toLocaleTimeString('ru-RU'),
              message,
              type,
            },
          ],
        })),

      clearLogs: () => set({ logs: [] }),
      setScanning: (isScanning) => set({ isScanning }),

      setModelScene: (scene) => set({ modelScene: scene }),
      setModelLoading: (loading) => set({ modelLoading: loading }),
      setModelProgress: (loaded, total, speed) =>
        set({ modelProgress: { loaded, total, speed } }),
      setModelError: (error) => set({ modelError: error }),
      retryModel: () =>
        set((state) => ({
          modelAttempt: state.modelAttempt + 1,
          modelError: null,
        })),

      setThemeMode: (mode) => {
        set({ themeMode: mode, resolvedTheme: resolveTheme(mode) });
      },

      cycleThemeMode: () => {
        const order: ThemeMode[] = ['light', 'dark', 'system'];
        const next = order[(order.indexOf(get().themeMode) + 1) % order.length];
        get().setThemeMode(next);
      },

      initTheme: () => {
        if (typeof window === 'undefined' || themeInitialized) return;
        themeInitialized = true;

        const mql = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = () => {
          if (get().themeMode === 'system') {
            set({ resolvedTheme: getSystemTheme() });
          }
        };

        if (typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', handleChange);
        } else if (typeof mql.addListener === 'function') {
          mql.addListener(handleChange);
        }

        set({ resolvedTheme: resolveTheme(get().themeMode) });
      },
    }),
    {
      name: STORE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedState => ({
        themeMode: state.themeMode,
        activeFactors: state.activeFactors,
        logs: state.logs,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedState>;
        const themeMode = p.themeMode ?? current.themeMode;
        const activeFactors = p.activeFactors ?? current.activeFactors;
        return {
          ...current,
          themeMode,
          resolvedTheme: resolveTheme(themeMode),
          activeFactors,
          riskZones: computeRisks(activeFactors),
          logs: p.logs ?? current.logs,
        };
      },
    },
  ),
);