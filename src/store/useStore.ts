import { create } from 'zustand';

// --- Типы ---
export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'error';
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

// --- Константы ---
const THEME_STORAGE_KEY = 'antrostatus-theme';

// --- Хелперы для темы ---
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

// --- Стор ---
interface AppState {
  // Данные приложения
  /** Массив id активных зон (из data/zones.ts). Можно комбинировать. */
  activeZones: string[];
  logs: LogEntry[];
  isScanning: boolean;

  // Тема
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;

  // Действия
  toggleZone: (id: string) => void;
  clearZones: () => void;
  addLog: (message: string, type?: LogEntry['type']) => void;
  clearLogs: () => void;
  setScanning: (isScanning: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;
  initTheme: () => void;
}

// Защита от двойной подписки в StrictMode
let themeInitialized = false;

export const useStore = create<AppState>((set, get) => {
  const initialMode = getInitialThemeMode();

  return {
    activeZones: [],
    isScanning: false,
    themeMode: initialMode,
    resolvedTheme: resolveTheme(initialMode),

    logs: [
      {
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString('ru-RU'),
        message: 'СИСТЕМА ANTOSTATUS ИНИЦИАЛИЗИРОВАНА.',
        type: 'info',
      },
      {
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString('ru-RU'),
        message: 'ОЖИДАНИЕ ВВОДА ДАННЫХ...',
        type: 'info',
      },
    ],

    toggleZone: (id) =>
      set((state) => {
        const isActive = state.activeZones.includes(id);
        return {
          activeZones: isActive
            ? state.activeZones.filter((z) => z !== id)
            : [...state.activeZones, id],
        };
      }),

    clearZones: () => set({ activeZones: [] }),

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
        // Fallback для Safari < 14
        mql.addListener(handleChange);
      }

      set({ resolvedTheme: resolveTheme(get().themeMode) });
    },
  };
});