// src/data/zones.ts
// Координаты точек заданы в ЛОКАЛЬНЫХ метрах модели human-muscles.
// BBox модели (из Scene): x ∈ [-0.53, 0.53], y ∈ [0, 1.80], z ∈ [-0.15, 0.15].
// Ориентация: модель стоит на y=0, фронтально к +Z (лицо смотрит в +Z).
// +X — левая сторона персонажа (правая на экране). Если у модели наоборот —
// поменяй знак X у "левых" точек или инвертируй MIRROR_X ниже.

export const MIRROR_X = 1; // 1 — как описано; -1 — если модель развёрнута

export type CategoryId = 'diagnoses' | 'dependencies' | 'analyses' | 'implants';

export interface ZonePoint {
  /** Локальные координаты [x, y, z] в метрах модели */
  pos: [number, number, number];
  /** Радиус свечения в метрах модели */
  radius: number;
}

export interface ZoneDef {
  id: string;
  /** Короткая подпись для тултипа и 3D-выноски */
  label: string;
  /** Текст, который уходит в правый лог */
  logMessage: string;
  category: CategoryId;
  /** Цвет свечения/маркера (hex) */
  color: string;
  points: ZonePoint[];
  /** Если true — подсвечивается вся модель (генетика, рентген) */
  wholeBody?: boolean;
}

export interface CategoryDef {
  id: CategoryId;
  title: string;
  color: string;
  zones: ZoneDef[];
}

// --- Палитра: красная гамма с оттенками по категориям ---
const C_DIAG = '#ff3b30';      // алый
const C_DEP = '#ff6b35';       // оранжево-красный
const C_ANAL = '#ff2d55';      // малиново-красный
const C_IMPL = '#ff453a';      // коралл

// Хелпер: применяет MIRROR_X к точке
const p = (x: number, y: number, z: number, radius: number): ZonePoint => ({
  pos: [x * MIRROR_X, y, z],
  radius,
});

// --- Зоны ---
const ZONES: ZoneDef[] = [
  // ===== ДИАГНОЗЫ =====
  {
    id: 'elbow_l',
    label: 'Травма левого локтя',
    logMessage: 'ОБНАРУЖЕНА АНОМАЛИЯ: ТРАВМА ЛЕВОГО ЛОКТЕВОГО СУСТАВА',
    category: 'diagnoses',
    color: C_DIAG,
    points: [p(0.42, 1.15, 0.0, 0.10)],
  },
  {
    id: 'head',
    label: 'Мигрень / Неврология',
    logMessage: 'ОБНАРУЖЕНА АНОМАЛИЯ: МИГРЕНЬ / НЕВРОЛОГИЯ',
    category: 'diagnoses',
    color: C_DIAG,
    points: [p(0.0, 1.65, 0.0, 0.13), p(0.0, 1.50, 0.0, 0.08)],
  },
  {
    id: 'chest',
    label: 'Кардиомиопатия',
    logMessage: 'ОБНАРУЖЕНА АНОМАЛИЯ: КАРДИОМИОПАТИЯ',
    category: 'diagnoses',
    color: C_DIAG,
    points: [p(0.08, 1.32, 0.06, 0.15)],
  },
  {
    id: 'ribs',
    label: 'Перелом рёбер',
    logMessage: 'ОБНАРУЖЕНА АНОМАЛИЯ: ПЕРЕЛОМ РЁБЕР',
    category: 'diagnoses',
    color: C_DIAG,
    points: [p(0.17, 1.34, 0.0, 0.12), p(-0.17, 1.34, 0.0, 0.12), p(0.0, 1.34, 0.07, 0.10)],
  },
  {
    id: 'spine',
    label: 'Сколиоз',
    logMessage: 'ОБНАРУЖЕНА АНОМАЛИЯ: СКОЛИОЗ',
    category: 'diagnoses',
    color: C_DIAG,
    points: [
      p(0.0, 1.36, -0.08, 0.09),
      p(0.0, 1.16, -0.08, 0.09),
      p(0.0, 0.96, -0.08, 0.09),
    ],
  },
  {
    id: 'knee_r',
    label: 'Артрит правого колена',
    logMessage: 'ОБНАРУЖЕНА АНОМАЛИЯ: АРТРИТ ПРАВОГО КОЛЕНА',
    category: 'diagnoses',
    color: C_DIAG,
    points: [p(-0.13, 0.50, 0.02, 0.11)],
  },

  // ===== ЗАВИСИМОСТИ =====
  {
    id: 'liver',
    label: 'Алкоголь (печень)',
    logMessage: 'РИСК: АЛКОГОЛЬНАЯ НАГРУЗКА НА ПЕЧЕНЬ',
    category: 'dependencies',
    color: C_DEP,
    points: [p(-0.16, 1.15, 0.05, 0.14)],
  },
  {
    id: 'lungs',
    label: 'Никотин (лёгкие)',
    logMessage: 'РИСК: НИКОТИНОВАЯ НАГРУЗКА НА ЛЁГКИЕ',
    category: 'dependencies',
    color: C_DEP,
    points: [p(0.17, 1.34, 0.0, 0.13), p(-0.17, 1.34, 0.0, 0.13)],
  },
  {
    id: 'cns',
    label: 'Опиоиды (ЦНС)',
    logMessage: 'РИСК: ВОЗДЕЙСТВИЕ НА ЦЕНТРАЛЬНУЮ НЕРВНУЮ СИСТЕМУ',
    category: 'dependencies',
    color: C_DEP,
    points: [
      p(0.0, 1.65, 0.0, 0.12),
      p(0.0, 1.36, -0.08, 0.09),
      p(0.0, 1.16, -0.08, 0.09),
      p(0.0, 0.96, -0.08, 0.09),
    ],
  },
  {
    id: 'diabetes',
    label: 'Диабет (поджелудочная)',
    logMessage: 'РИСК: МЕТАБОЛИЧЕСКИЕ НАРУШЕНИЯ (ПОДЖЕЛУДОЧНАЯ)',
    category: 'dependencies',
    color: C_DEP,
    points: [p(0.04, 1.12, 0.02, 0.09)],
  },

  // ===== АНАЛИЗЫ =====
  {
    id: 'marrow',
    label: 'Кровь (костный мозг)',
    logMessage: 'АНАЛИЗ: ЗАБОР КРОВИ — ОЦЕНКА КОСТНОГО МОЗГА',
    category: 'analyses',
    color: C_ANAL,
    points: [p(0.0, 0.86, 0.0, 0.16), p(0.11, 0.70, 0.0, 0.12), p(-0.11, 0.70, 0.0, 0.12)],
  },
  {
    id: 'genetics',
    label: 'Генетика',
    logMessage: 'АНАЛИЗ: ГЕНЕТИЧЕСКИЙ ПРОФИЛЬ',
    category: 'analyses',
    color: C_ANAL,
    wholeBody: true,
    points: [],
  },
  {
    id: 'dxa',
    label: 'Денситометрия (DXA)',
    logMessage: 'АНАЛИЗ: ДЕНСИТОМЕТРИЯ — МИНЕРАЛЬНАЯ ПЛОТНОСТЬ КОСТЕЙ',
    category: 'analyses',
    color: C_ANAL,
    points: [p(0.0, 0.96, -0.08, 0.13), p(0.11, 0.70, 0.0, 0.12), p(-0.11, 0.70, 0.0, 0.12)],
  },
  {
    id: 'xray',
    label: 'Рентген',
    logMessage: 'АНАЛИЗ: РЕНТГЕНОГРАФИЯ — СКАНИРОВАНИЕ',
    category: 'analyses',
    color: C_ANAL,
    wholeBody: true,
    points: [],
  },

  // ===== ИМПЛАНТЫ (прошлые вмешательства / риски) =====
  {
    id: 'hip_prosthesis',
    label: 'Эндопротез тазобедренного',
    logMessage: 'ИМПЛАНТ: ЭНДОПРОТЕЗ ТАЗОБЕДРЕННОГО СУСТАВА',
    category: 'implants',
    color: C_IMPL,
    points: [p(0.11, 0.86, 0.0, 0.13)],
  },
  {
    id: 'knee_prosthesis',
    label: 'Эндопротез колена',
    logMessage: 'ИМПЛАНТ: ЭНДОПРОТЕЗ КОЛЕННОГО СУСТАВА',
    category: 'implants',
    color: C_IMPL,
    points: [p(-0.13, 0.50, 0.02, 0.11)],
  },
  {
    id: 'plate_forearm',
    label: 'Остеосинтез предплечья',
    logMessage: 'ИМПЛАНТ: ПЛАСТИНА ОСТЕОСИНТЕЗА ПРЕДПЛЕЧЬЯ',
    category: 'implants',
    color: C_IMPL,
    points: [p(0.46, 1.0, 0.0, 0.09)],
  },
  {
    id: 'spinal_implant',
    label: 'Спинальный имплант',
    logMessage: 'ИМПЛАНТ: СПИНАЛЬНАЯ ФИКСАЦИЯ',
    category: 'implants',
    color: C_IMPL,
    points: [p(0.0, 1.16, -0.08, 0.10), p(0.0, 0.96, -0.08, 0.10)],
  },
];

// --- Категории (порядок панелей слева направо) ---
export const CATEGORIES: CategoryDef[] = [
  {
    id: 'diagnoses',
    title: 'ДИАГНОЗЫ',
    color: C_DIAG,
    zones: ZONES.filter((z) => z.category === 'diagnoses'),
  },
  {
    id: 'dependencies',
    title: 'ЗАВИСИМОСТИ',
    color: C_DEP,
    zones: ZONES.filter((z) => z.category === 'dependencies'),
  },
  {
    id: 'analyses',
    title: 'АНАЛИЗЫ',
    color: C_ANAL,
    zones: ZONES.filter((z) => z.category === 'analyses'),
  },
  {
    id: 'implants',
    title: 'ИМПЛАНТЫ',
    color: C_IMPL,
    zones: ZONES.filter((z) => z.category === 'implants'),
  },
];

// --- Быстрый доступ по id ---
export const ZONE_MAP: Record<string, ZoneDef> = Object.fromEntries(
  ZONES.map((z) => [z.id, z])
);

export const ALL_ZONE_IDS = ZONES.map((z) => z.id);