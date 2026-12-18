// src/store/useStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Group } from 'three';
import { computeRisks, type Severity } from '../data/zones';
import {
  QUESTION_BLOCKS,
  getFactorsFromAnswers,
  isBlockFilled,
} from '../data/questions';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type Screen = 'questions' | 'main';

export interface ModelProgress {
  loaded: number;
  total: number;
  speed: number;
}

// Заглушка аккаунта — потом прикрутим реальную авторизацию
export interface Account {
  id: string;
  name: string;
  email?: string;
}

// crypto.randomUUID нет в старых Android WebView (< 92) — фолбэк для Capacitor-сборки
const uuid = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const getSystemTheme = (): ResolvedTheme => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const resolveTheme = (mode: ThemeMode): ResolvedTheme =>
  mode === 'system' ? getSystemTheme() : mode;

// Удаляет ответы, чьи dependsOn больше не удовлетворены (после смены ответа на родительский вопрос).
// Цикл, потому что зависимость может быть цепочкой.
function cleanDependentAnswers(answers: Record<string, string>): Record<string, string> {
  const result = { ...answers };
  let changed = true;
  while (changed) {
    changed = false;
    for (const block of QUESTION_BLOCKS) {
      for (const q of block.questions) {
        if (!q.dependsOn) continue;
        if (result[q.id] === undefined) continue;
        const depValue = result[q.dependsOn.questionId];
        if (!depValue || !q.dependsOn.optionIds.includes(depValue)) {
          delete result[q.id];
          changed = true;
        }
      }
    }
  }
  return result;
}

// activeFactors = факторы из ответов ∪ ручные переключения
function computeActiveFactors(
  answers: Record<string, string>,
  manualFactors: string[],
): string[] {
  const fromAnswers = getFactorsFromAnswers(answers);
  return [...new Set([...fromAnswers, ...manualFactors])];
}

interface AppState {
  // навигация
  screen: Screen;

  // ответы на вопросы (persisted)
  answers: Record<string, string>;

  // факторы, включённые вручную (persisted) — для того, что нельзя получить из вопросов
  manualFactors: string[];

  // производные от answers + manualFactors
  activeFactors: string[];
  riskZones: Map<string, Severity>;

  // тема (persisted)
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;

  // аккаунт (заглушка)
  account: Account | null;

  // модель (рантайм, не персистится — кэшируется HTTP)
  modelScene: Group | null;
  modelLoading: boolean;
  modelProgress: ModelProgress;
  modelError: string | null;
  modelAttempt: number;

  // навигация
  setScreen: (screen: Screen) => void;
  goToMain: () => void;
  goToQuestions: () => void;

  // ответы
  setAnswer: (questionId: string, optionId: string) => void;
  clearAnswer: (questionId: string) => void;
  clearAllAnswers: () => void;
  canGoToMain: () => boolean;

  // факторы
  toggleFactor: (id: string) => void;
  clearManualFactors: () => void;

  // аккаунт
  setAccount: (account: Account | null) => void;
  login: (name: string, email?: string) => void;
  logout: () => void;

  // модель
  setModelScene: (scene: Group | null) => void;
  setModelLoading: (loading: boolean) => void;
  setModelProgress: (loaded: number, total: number, speed: number) => void;
  setModelError: (error: string | null) => void;
  retryModel: () => void;

  // тема
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;
  initTheme: () => void;
}

interface PersistedState {
  answers: Record<string, string>;
  manualFactors: string[];
  themeMode: ThemeMode;
}

// защита от повторной подписки на matchMedia в StrictMode
let themeInitialized = false;

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      screen: 'questions',
      answers: {},
      manualFactors: [],
      activeFactors: [],
      riskZones: new Map(),
      themeMode: 'system',
      resolvedTheme: resolveTheme('system'),
      account: null,
      modelScene: null,
      modelLoading: false,
      modelProgress: { loaded: 0, total: 0, speed: 0 },
      modelError: null,
      modelAttempt: 0,

      setScreen: (screen) => set({ screen }),

      // пускает на главный только если хотя бы один блок анкеты заполнен
      goToMain: () => {
        if (get().canGoToMain()) set({ screen: 'main' });
      },

      goToQuestions: () => set({ screen: 'questions' }),

      setAnswer: (questionId, optionId) => {
        const state = get();
        const nextAnswers = cleanDependentAnswers({
          ...state.answers,
          [questionId]: optionId,
        });
        const nextActive = computeActiveFactors(nextAnswers, state.manualFactors);
        set({
          answers: nextAnswers,
          activeFactors: nextActive,
          riskZones: computeRisks(nextActive),
        });
      },

      clearAnswer: (questionId) => {
        const state = get();
        const nextAnswers = { ...state.answers };
        delete nextAnswers[questionId];
        const clean = cleanDependentAnswers(nextAnswers);
        const nextActive = computeActiveFactors(clean, state.manualFactors);
        set({
          answers: clean,
          activeFactors: nextActive,
          riskZones: computeRisks(nextActive),
        });
      },

      clearAllAnswers: () => {
        const state = get();
        const nextActive = computeActiveFactors({}, state.manualFactors);
        set({
          answers: {},
          activeFactors: nextActive,
          riskZones: computeRisks(nextActive),
        });
      },

      canGoToMain: () => {
        const { answers } = get();
        return QUESTION_BLOCKS.some((block) => isBlockFilled(block, answers));
      },

      toggleFactor: (id) => {
        const state = get();
        const isManual = state.manualFactors.includes(id);
        const nextManual = isManual
          ? state.manualFactors.filter((f) => f !== id)
          : [...state.manualFactors, id];
        const nextActive = computeActiveFactors(state.answers, nextManual);
        set({
          manualFactors: nextManual,
          activeFactors: nextActive,
          riskZones: computeRisks(nextActive),
        });
      },

      clearManualFactors: () => {
        const state = get();
        const nextActive = computeActiveFactors(state.answers, []);
        set({
          manualFactors: [],
          activeFactors: nextActive,
          riskZones: computeRisks(nextActive),
        });
      },

      setAccount: (account) => set({ account }),
      login: (name, email) => set({ account: { id: uuid(), name, email } }),
      logout: () => set({ account: null }),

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

      setThemeMode: (mode) =>
        set({ themeMode: mode, resolvedTheme: resolveTheme(mode) }),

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

        // Safari < 14 не знает addEventListener на MediaQueryList
        if (typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', handleChange);
        } else if (typeof mql.addListener === 'function') {
          mql.addListener(handleChange);
        }

        set({ resolvedTheme: resolveTheme(get().themeMode) });
      },
    }),
    {
      name: 'antrostatus-state-v2',
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedState => ({
        answers: state.answers,
        manualFactors: state.manualFactors,
        themeMode: state.themeMode,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedState>;

        // валидация: answers — только строки (на случай старого формата с массивами)
        const rawAnswers = p.answers ?? {};
        const answers: Record<string, string> = {};
        for (const [k, v] of Object.entries(rawAnswers)) {
          if (typeof v === 'string') answers[k] = v;
        }

        const manualFactors = Array.isArray(p.manualFactors) ? p.manualFactors : [];
        const activeFactors = computeActiveFactors(answers, manualFactors);
        const themeMode = p.themeMode ?? current.themeMode;

        return {
          ...current,
          answers,
          manualFactors,
          activeFactors,
          riskZones: computeRisks(activeFactors),
          themeMode,
          resolvedTheme: resolveTheme(themeMode),
        };
      },
    },
  ),
);