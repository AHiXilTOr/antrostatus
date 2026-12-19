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

// факторы из ответов без дублей
const dedupFactors = (answers: Record<string, string>): string[] =>
  [...new Set(getFactorsFromAnswers(answers))];

interface AppState {
  screen: Screen;
  selectedBlockId: string | null;
  answers: Record<string, string>;
  activeFactors: string[];
  riskZones: Map<string, Severity>;
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  account: Account | null;
  modelScene: Group | null;
  modelLoading: boolean;
  modelProgress: ModelProgress;
  modelError: string | null;
  modelAttempt: number;

  goToMain: () => void;
  goToQuestions: () => void;
  selectBlock: (blockId: string) => void;
  backToBlocks: () => void;

  setAnswer: (questionId: string, optionId: string) => void;
  clearAnswer: (questionId: string) => void;
  clearAllAnswers: () => void;
  canGoToMain: () => boolean;

  setAccount: (account: Account | null) => void;
  login: (name: string, email?: string) => void;
  logout: () => void;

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
  answers: Record<string, string>;
  themeMode: ThemeMode;
}

let themeInitialized = false;

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      screen: 'questions',
      selectedBlockId: null,
      answers: {},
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

      // пускает на главный, если хотя бы один блок пройден полностью
      goToMain: () => {
        if (get().canGoToMain()) set({ screen: 'main' });
      },

      // возврат на вопросы — всегда через экран выбора блока
      goToQuestions: () => set({ screen: 'questions', selectedBlockId: null }),

      selectBlock: (blockId) => set({ selectedBlockId: blockId }),
      backToBlocks: () => set({ selectedBlockId: null }),

      setAnswer: (questionId, optionId) => {
        const nextAnswers = { ...get().answers, [questionId]: optionId };
        const nextActive = dedupFactors(nextAnswers);
        set({
          answers: nextAnswers,
          activeFactors: nextActive,
          riskZones: computeRisks(nextActive),
        });
      },

      clearAnswer: (questionId) => {
        const nextAnswers = { ...get().answers };
        delete nextAnswers[questionId];
        const nextActive = dedupFactors(nextAnswers);
        set({
          answers: nextAnswers,
          activeFactors: nextActive,
          riskZones: computeRisks(nextActive),
        });
      },

      clearAllAnswers: () => {
        set({ answers: {}, activeFactors: [], riskZones: new Map() });
      },

      canGoToMain: () => {
        const { answers } = get();
        return QUESTION_BLOCKS.some((block) => isBlockFilled(block, answers));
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

        if (typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', handleChange);
        } else if (typeof mql.addListener === 'function') {
          mql.addListener(handleChange);
        }

        set({ resolvedTheme: resolveTheme(get().themeMode) });
      },
    }),
    {
      name: 'antrostatus-state-v3',
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedState => ({
        answers: state.answers,
        themeMode: state.themeMode,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedState>;

        // валидация: оставляем только ответы, чьи question id и option id
        // всё ещё существуют в текущей структуре вопросов.
        // защищает от «висячих» ответов после правок в questions.ts.
        const rawAnswers = p.answers ?? {};
        const answers: Record<string, string> = {};
        for (const block of QUESTION_BLOCKS) {
          for (const q of block.questions) {
            const optId = rawAnswers[q.id];
            if (typeof optId === 'string' && q.options.some((o) => o.id === optId)) {
              answers[q.id] = optId;
            }
          }
        }

        const activeFactors = dedupFactors(answers);
        const themeMode = p.themeMode ?? current.themeMode;

        // при новом заходе: если хотя бы один блок заполнен — сразу на экран модели
        const hasFilledBlock = QUESTION_BLOCKS.some((block) =>
          isBlockFilled(block, answers),
        );

        return {
          ...current,
          screen: hasFilledBlock ? 'main' : 'questions',
          selectedBlockId: null,
          answers,
          activeFactors,
          riskZones: computeRisks(activeFactors),
          themeMode,
          resolvedTheme: resolveTheme(themeMode),
        };
      },
    },
  ),
);