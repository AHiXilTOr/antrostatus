import { create } from 'zustand';
import { computeRisks, ZONE_MAP, type Severity } from '../data/zones';

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'error';
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'antrostatus-theme';

const getSystemTheme = (): ResolvedTheme => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const getInitialThemeMode = (): ThemeMode => {
  if (typeof window === 'undefined') return 'system';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored;
    }
  } catch {
    // localStorage может быть недоступен
  }
  return 'system';
};

const resolveTheme = (mode: ThemeMode): ResolvedTheme => {
  return mode === 'system' ? getSystemTheme() : mode;
};

interface AppState {
  /** id активных факторов (из data/zones.ts) */
  activeFactors: string[];
  /** Карта: id зоны → максимальный уровень риска */
  riskZones: Map<string, Severity>;
  logs: LogEntry[];
  isScanning: boolean;
  /** Флаг: 3D-модель загружена (Scene смонтирован после Suspense) */
  modelLoaded: boolean;

  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;

  toggleFactor: (id: string, label: string) => void;
  clearFactors: () => void;
  addLog: (message: string, type?: LogEntry['type']) => void;
  clearLogs: () => void;
  setScanning: (isScanning: boolean) => void;
  setModelLoaded: (loaded: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;
  initTheme: () => void;
}

let themeInitialized = false;

export const useStore = create<AppState>((set, get) => {
  const initialMode = getInitialThemeMode();

  return {
    activeFactors: [],
    riskZones: new Map(),
    isScanning: false,
    modelLoaded: false,
    themeMode: initialMode,
    resolvedTheme: resolveTheme(initialMode),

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
    setModelLoaded: (loaded) => set({ modelLoaded: loaded }),

    setThemeMode: (mode) => {
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(THEME_STORAGE_KEY, mode);
        }
      } catch {
        // Игнорируем ошибки localStorage
      }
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
  };
});