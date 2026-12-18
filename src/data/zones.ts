// src/data/zones.ts
import {
  Cigarette, Wine, Pill, Coffee, Cloud, CupSoda,
  Scale, Armchair, Clock, Zap, Moon, HeartPulse, Gauge, Bone, Syringe, Sparkles,
  Heart, Droplet, ShieldAlert, Brain, Droplets,
  Candy, Utensils, Beef, Pizza, Sun, Smartphone, Package, Wheat,
  type LucideIcon,
} from 'lucide-react';

export const MIRROR_X = 1;

export type Severity = 'low' | 'medium' | 'high';

// id совпадают с CategoryId в questions.ts — 4 блока анкеты = 4 категории на главном
export type FactorCategoryId =
  | 'anthropometry'
  | 'dopamine_loops'
  | 'secondary_dependencies'
  | 'nutrition';

export interface ZonePoint {
  pos: [number, number, number];
  radius: number;
}

export interface BodyZone {
  id: string;
  label: string;
  points: ZonePoint[];
  wholeBody?: boolean;
}

export interface FactorDef {
  id: string;
  label: string;
  tooltip: string;
  icon: LucideIcon;
  color: string;
  category: FactorCategoryId;
}

export interface FactorCategoryDef {
  id: FactorCategoryId;
  title: string;
  icon: LucideIcon;
  factors: FactorDef[];
}

export interface RiskRule {
  factors: string[];
  zone: string;
  severity: Severity;
}

const p = (x: number, y: number, z: number, radius: number): ZonePoint => ({
  pos: [x * MIRROR_X, y, z],
  radius,
});

export const SEVERITY_COLORS: Record<Severity, string> = {
  low: '#f39c12',
  medium: '#ff6b35',
  high: '#ff3b30',
};

export const SEVERITY_RANK: Record<Severity, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

// --- Зоны тела ---
const ZONES_RAW: BodyZone[] = [
  {
    id: 'head',
    label: 'Голова',
    points: [p(0.0, 1.65, 0.0, 0.13), p(0.0, 1.50, 0.0, 0.08)],
  },
  {
    id: 'eyes',
    label: 'Глаза',
    points: [p(0.06, 1.68, 0.10, 0.05), p(-0.06, 1.68, 0.10, 0.05)],
  },
  {
    id: 'thyroid',
    label: 'Щитовидная',
    points: [p(0.0, 1.44, 0.03, 0.08)],
  },
  {
    id: 'chest',
    label: 'Сердце',
    points: [p(0.08, 1.32, 0.06, 0.15)],
  },
  {
    id: 'lungs',
    label: 'Лёгкие',
    points: [p(0.17, 1.34, 0.0, 0.13), p(-0.17, 1.34, 0.0, 0.13)],
  },
  {
    id: 'liver',
    label: 'Печень',
    points: [p(-0.16, 1.15, 0.05, 0.14)],
  },
  {
    id: 'stomach',
    label: 'Желудок',
    points: [p(0.04, 1.12, 0.02, 0.10)],
  },
  {
    id: 'pancreas',
    label: 'Поджелудочная',
    points: [p(-0.06, 1.08, 0.0, 0.09)],
  },
  {
    id: 'intestine',
    label: 'Кишечник',
    points: [p(0.0, 1.02, 0.04, 0.14)],
  },
  {
    id: 'kidneys',
    label: 'Почки',
    points: [p(0.14, 1.06, -0.06, 0.10), p(-0.14, 1.06, -0.06, 0.10)],
  },
  {
    id: 'bladder',
    label: 'Мочевой пузырь',
    points: [p(0.0, 0.94, 0.05, 0.09)],
  },
  {
    id: 'spine',
    label: 'Позвоночник',
    points: [p(0.0, 1.36, -0.08, 0.09), p(0.0, 1.16, -0.08, 0.09), p(0.0, 0.96, -0.08, 0.09)],
  },
  {
    id: 'knees',
    label: 'Колени',
    points: [p(0.13, 0.50, 0.02, 0.11), p(-0.13, 0.50, 0.02, 0.11)],
  },
  {
    id: 'vessels',
    label: 'Сосудистая система',
    wholeBody: true,
    points: [],
  },
];

export const ZONE_MAP: Record<string, BodyZone> = Object.fromEntries(
  ZONES_RAW.map((z) => [z.id, z]),
);

export const ALL_ZONES = ZONES_RAW;

// предвычислено — Scene.tsx фильтрует по этому списку на каждом рендере
export const WHOLE_BODY_ZONES: BodyZone[] = ZONES_RAW.filter((z) => z.wholeBody);

// --- Факторы риска, сгруппированные по 4 категориям (совпадают с блоками анкеты) ---
export const FACTOR_CATEGORIES: FactorCategoryDef[] = [
  {
    id: 'anthropometry',
    title: 'АНТРОПОМЕТРИКА',
    icon: Scale,
    factors: [
      { id: 'overweight',           label: 'Избыточный вес',       tooltip: 'Лишний вес',          icon: Scale,       color: '#3498db', category: 'anthropometry' },
      { id: 'sedentary',            label: 'Малоподвижность',      tooltip: 'Малоподвижность',     icon: Armchair,    color: '#7f8c8d', category: 'anthropometry' },
      { id: 'age',                  label: 'Возраст 40+',          tooltip: 'Возраст 40+',         icon: Clock,       color: '#16a085', category: 'anthropometry' },
      { id: 'previous_injury',      label: 'Травмы в анамнезе',    tooltip: 'Травмы в анамнезе',   icon: Bone,        color: '#7f8c8d', category: 'anthropometry' },
      { id: 'family_osteoporosis',  label: 'Остеопороз',           tooltip: 'Остеопороз',          icon: Bone,        color: '#95a5a6', category: 'anthropometry' },
    ],
  },
  {
    id: 'dopamine_loops',
    title: 'ДОФАМИНОВЫЕ ПЕТЛИ',
    icon: Brain,
    factors: [
      { id: 'smoking',           label: 'Курение',       tooltip: 'Курение',         icon: Cigarette,    color: '#e67e22', category: 'dopamine_loops' },
      { id: 'vaping',            label: 'Вейп',          tooltip: 'Вейп',            icon: Cloud,        color: '#95a5a6', category: 'dopamine_loops' },
      { id: 'alcohol',           label: 'Алкоголь',      tooltip: 'Алкоголь',        icon: Wine,         color: '#9b59b6', category: 'dopamine_loops' },
      { id: 'drugs',             label: 'Препараты',     tooltip: 'Препараты',       icon: Pill,         color: '#f1c40f', category: 'dopamine_loops' },
      { id: 'stress',            label: 'Хронический стресс', tooltip: 'Стресс',     icon: Zap,          color: '#e74c3c', category: 'dopamine_loops' },
      { id: 'sleep',             label: 'Недосып',       tooltip: 'Недосып',         icon: Moon,         color: '#34495e', category: 'dopamine_loops' },
      { id: 'family_alzheimer',  label: 'Альцгеймер',    tooltip: 'Альцгеймер',      icon: Brain,        color: '#7f8c8d', category: 'dopamine_loops' },
      { id: 'family_stroke',     label: 'Инсульт',       tooltip: 'Инсульт',         icon: Brain,        color: '#8e44ad', category: 'dopamine_loops' },
    ],
  },
  {
    id: 'secondary_dependencies',
    title: 'ВТОРИЧНЫЕ ЗАВИСИМОСТИ',
    icon: Coffee,
    factors: [
      { id: 'caffeine',          label: 'Кофеин',           tooltip: 'Кофеин',            icon: Coffee,       color: '#6f4e37', category: 'secondary_dependencies' },
      { id: 'energy_drinks',     label: 'Энергетики',       tooltip: 'Энергетики',        icon: CupSoda,      color: '#e74c3c', category: 'secondary_dependencies' },
      { id: 'sugar',             label: 'Много сахара',     tooltip: 'Много сахара',      icon: Candy,        color: '#e84393', category: 'secondary_dependencies' },
      { id: 'processed_food',    label: 'Обработанная пища', tooltip: 'Обработанная пища', icon: Package,      color: '#8e44ad', category: 'secondary_dependencies' },
      { id: 'fast_food',         label: 'Фастфуд',          tooltip: 'Фастфуд',           icon: Pizza,        color: '#e67e22', category: 'secondary_dependencies' },
      { id: 'family_diabetes',   label: 'Диабет',           tooltip: 'Диабет',            icon: Droplet,      color: '#d35400', category: 'secondary_dependencies' },
      { id: 'family_cancer',     label: 'Онкология',        tooltip: 'Онкология',         icon: ShieldAlert,  color: '#8e44ad', category: 'secondary_dependencies' },
      { id: 'high_cholesterol',  label: 'Высокий холестерин', tooltip: 'Холестерин',       icon: Gauge,        color: '#e67e22', category: 'secondary_dependencies' },
      { id: 'diabetes_type2',    label: 'Диабет 2 типа',    tooltip: 'Диабет 2 типа',     icon: Syringe,      color: '#d35400', category: 'secondary_dependencies' },
    ],
  },
  {
    id: 'nutrition',
    title: 'ПРАВИЛЬНОЕ ПИТАНИЕ',
    icon: Utensils,
    factors: [
      { id: 'salt',              label: 'Много соли',       tooltip: 'Много соли',        icon: Utensils,     color: '#2ecc71', category: 'nutrition' },
      { id: 'dehydration',       label: 'Обезвоживание',    tooltip: 'Обезвоживание',     icon: Droplets,     color: '#1abc9c', category: 'nutrition' },
      { id: 'red_meat',          label: 'Много красного мяса', tooltip: 'Красное мясо',    icon: Beef,         color: '#c0392b', category: 'nutrition' },
      { id: 'low_sun',           label: 'Дефицит солнца',   tooltip: 'Мало солнца',       icon: Sun,          color: '#f1c40f', category: 'nutrition' },
      { id: 'screen_time',       label: 'Много экрана',     tooltip: 'Много экрана',      icon: Smartphone,   color: '#3498db', category: 'nutrition' },
      { id: 'low_fiber',         label: 'Мало клетчатки',   tooltip: 'Мало клетчатки',    icon: Wheat,        color: '#a0522d', category: 'nutrition' },
      { id: 'hypertension',      label: 'Гипертония',       tooltip: 'Гипертония',        icon: HeartPulse,   color: '#c0392b', category: 'nutrition' },
      { id: 'thyroid_disorder',  label: 'Нарушение щитовидной', tooltip: 'Щитовидная',    icon: Sparkles,     color: '#16a085', category: 'nutrition' },
      { id: 'family_heart',      label: 'Сердце',           tooltip: 'Сердце',            icon: Heart,        color: '#c0392b', category: 'nutrition' },
      { id: 'family_kidney',     label: 'Почки',            tooltip: 'Почки',             icon: Droplets,     color: '#1abc9c', category: 'nutrition' },
      { id: 'family_thyroid',    label: 'Щитовидная',       tooltip: 'Щитовидная',        icon: Sparkles,     color: '#16a085', category: 'nutrition' },
    ],
  },
];

// факторы без вопроса в анкете — активируются только вручную на главном экране
export const MANUAL_ONLY_FACTORS: string[] = [
  'sedentary', 'age', 'previous_injury', 'family_osteoporosis',
  'stress', 'sleep', 'family_alzheimer', 'family_stroke',
  'family_diabetes', 'family_cancer', 'high_cholesterol', 'diabetes_type2',
  'hypertension', 'thyroid_disorder', 'family_heart', 'family_kidney', 'family_thyroid',
];

// --- Правила комбинаций (AND: все факторы правила должны быть активны) ---
export const RISK_RULES: RiskRule[] = [
  // ===== ЗАВИСИМОСТИ =====
  { factors: ['smoking'], zone: 'lungs', severity: 'medium' },
  { factors: ['smoking', 'overweight'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'overweight'], zone: 'lungs', severity: 'high' },
  { factors: ['smoking', 'alcohol'], zone: 'liver', severity: 'high' },
  { factors: ['smoking', 'alcohol'], zone: 'stomach', severity: 'medium' },
  { factors: ['smoking', 'stress'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'age'], zone: 'lungs', severity: 'high' },
  { factors: ['smoking', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'diabetes_type2'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'family_stroke'], zone: 'head', severity: 'high' },

  { factors: ['alcohol'], zone: 'liver', severity: 'medium' },
  { factors: ['alcohol', 'overweight'], zone: 'liver', severity: 'high' },
  { factors: ['alcohol', 'overweight'], zone: 'pancreas', severity: 'high' },
  { factors: ['alcohol', 'dehydration'], zone: 'kidneys', severity: 'high' },
  { factors: ['alcohol', 'dehydration'], zone: 'bladder', severity: 'high' },
  { factors: ['alcohol', 'drugs'], zone: 'liver', severity: 'high' },
  { factors: ['alcohol', 'caffeine'], zone: 'bladder', severity: 'medium' },
  { factors: ['alcohol', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['alcohol', 'stress'], zone: 'chest', severity: 'medium' },

  { factors: ['drugs'], zone: 'liver', severity: 'medium' },
  { factors: ['drugs'], zone: 'stomach', severity: 'low' },
  { factors: ['drugs', 'stress'], zone: 'head', severity: 'medium' },
  { factors: ['drugs', 'sleep'], zone: 'head', severity: 'medium' },

  { factors: ['caffeine', 'sleep'], zone: 'head', severity: 'medium' },
  { factors: ['caffeine', 'stress'], zone: 'chest', severity: 'medium' },
  { factors: ['caffeine', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['caffeine', 'dehydration'], zone: 'bladder', severity: 'medium' },

  { factors: ['vaping'], zone: 'lungs', severity: 'low' },
  { factors: ['vaping', 'age'], zone: 'lungs', severity: 'medium' },
  { factors: ['vaping', 'overweight'], zone: 'chest', severity: 'medium' },
  { factors: ['vaping', 'smoking'], zone: 'lungs', severity: 'high' },

  { factors: ['energy_drinks', 'caffeine'], zone: 'head', severity: 'medium' },
  { factors: ['energy_drinks', 'sleep'], zone: 'head', severity: 'high' },
  { factors: ['energy_drinks', 'stress'], zone: 'chest', severity: 'medium' },
  { factors: ['energy_drinks', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['energy_drinks', 'age'], zone: 'chest', severity: 'medium' },

  // ===== СОСТОЯНИЕ =====
  { factors: ['overweight'], zone: 'chest', severity: 'medium' },
  { factors: ['overweight'], zone: 'knees', severity: 'medium' },
  { factors: ['overweight', 'sedentary'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'sedentary'], zone: 'spine', severity: 'medium' },
  { factors: ['overweight', 'family_diabetes'], zone: 'pancreas', severity: 'high' },
  { factors: ['overweight', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['overweight', 'sugar'], zone: 'chest', severity: 'medium' },
  { factors: ['overweight', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'family_heart'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'fast_food'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'fast_food'], zone: 'knees', severity: 'high' },
  { factors: ['overweight', 'processed_food'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'processed_food'], zone: 'intestine', severity: 'medium' },
  { factors: ['overweight', 'low_sun'], zone: 'knees', severity: 'medium' },

  { factors: ['sedentary'], zone: 'spine', severity: 'low' },
  { factors: ['sedentary'], zone: 'knees', severity: 'low' },
  { factors: ['sedentary', 'age'], zone: 'spine', severity: 'high' },
  { factors: ['sedentary', 'age'], zone: 'knees', severity: 'high' },
  { factors: ['sedentary', 'previous_injury'], zone: 'knees', severity: 'medium' },
  { factors: ['sedentary', 'previous_injury'], zone: 'spine', severity: 'medium' },
  { factors: ['sedentary', 'low_sun'], zone: 'spine', severity: 'medium' },
  { factors: ['sedentary', 'low_fiber'], zone: 'intestine', severity: 'medium' },
  { factors: ['sedentary', 'family_osteoporosis'], zone: 'spine', severity: 'high' },

  { factors: ['age'], zone: 'chest', severity: 'medium' },
  { factors: ['age'], zone: 'knees', severity: 'medium' },
  { factors: ['age', 'family_heart'], zone: 'chest', severity: 'high' },
  { factors: ['age', 'family_cancer'], zone: 'stomach', severity: 'medium' },
  { factors: ['age', 'salt'], zone: 'kidneys', severity: 'high' },
  { factors: ['age', 'previous_injury'], zone: 'knees', severity: 'high' },
  { factors: ['age', 'low_sun'], zone: 'spine', severity: 'medium' },
  { factors: ['age', 'low_sun'], zone: 'knees', severity: 'medium' },
  { factors: ['age', 'family_alzheimer'], zone: 'head', severity: 'high' },
  { factors: ['age', 'family_osteoporosis'], zone: 'spine', severity: 'high' },
  { factors: ['age', 'family_osteoporosis'], zone: 'knees', severity: 'high' },
  { factors: ['age', 'diabetes_type2'], zone: 'eyes', severity: 'high' },
  { factors: ['age', 'screen_time'], zone: 'eyes', severity: 'high' },
  { factors: ['age', 'red_meat'], zone: 'stomach', severity: 'medium' },
  { factors: ['age', 'processed_food'], zone: 'intestine', severity: 'medium' },
  { factors: ['age', 'low_fiber'], zone: 'intestine', severity: 'medium' },
  { factors: ['age', 'sleep'], zone: 'chest', severity: 'medium' },

  { factors: ['stress'], zone: 'head', severity: 'medium' },
  { factors: ['stress'], zone: 'chest', severity: 'low' },
  { factors: ['stress', 'sleep'], zone: 'head', severity: 'high' },
  { factors: ['stress', 'sleep'], zone: 'chest', severity: 'medium' },
  { factors: ['stress', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['stress', 'family_stroke'], zone: 'head', severity: 'high' },
  { factors: ['stress', 'family_alzheimer'], zone: 'head', severity: 'high' },
  { factors: ['stress', 'screen_time'], zone: 'head', severity: 'medium' },
  { factors: ['stress', 'thyroid_disorder'], zone: 'thyroid', severity: 'high' },

  { factors: ['sleep'], zone: 'head', severity: 'medium' },
  { factors: ['sleep', 'family_alzheimer'], zone: 'head', severity: 'medium' },
  { factors: ['sleep', 'screen_time'], zone: 'head', severity: 'high' },
  { factors: ['sleep', 'thyroid_disorder'], zone: 'thyroid', severity: 'high' },

  { factors: ['hypertension'], zone: 'chest', severity: 'medium' },
  { factors: ['hypertension', 'salt'], zone: 'chest', severity: 'high' },
  { factors: ['hypertension', 'salt'], zone: 'kidneys', severity: 'high' },
  { factors: ['hypertension', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['hypertension', 'family_stroke'], zone: 'head', severity: 'high' },
  { factors: ['hypertension', 'diabetes_type2'], zone: 'kidneys', severity: 'high' },
  { factors: ['hypertension', 'family_kidney'], zone: 'kidneys', severity: 'high' },
  { factors: ['hypertension', 'family_alzheimer'], zone: 'head', severity: 'medium' },

  { factors: ['high_cholesterol'], zone: 'chest', severity: 'medium' },
  { factors: ['high_cholesterol', 'family_heart'], zone: 'chest', severity: 'high' },
  { factors: ['high_cholesterol', 'red_meat'], zone: 'chest', severity: 'high' },
  { factors: ['high_cholesterol', 'diabetes_type2'], zone: 'chest', severity: 'high' },
  { factors: ['high_cholesterol', 'fast_food'], zone: 'chest', severity: 'high' },

  { factors: ['previous_injury', 'overweight'], zone: 'knees', severity: 'high' },
  { factors: ['previous_injury', 'family_osteoporosis'], zone: 'knees', severity: 'high' },

  { factors: ['diabetes_type2'], zone: 'pancreas', severity: 'high' },
  { factors: ['diabetes_type2', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['diabetes_type2', 'family_diabetes'], zone: 'pancreas', severity: 'high' },
  { factors: ['diabetes_type2', 'smoking'], zone: 'chest', severity: 'high' },

  { factors: ['thyroid_disorder'], zone: 'thyroid', severity: 'medium' },
  { factors: ['thyroid_disorder', 'low_sun'], zone: 'thyroid', severity: 'high' },
  { factors: ['thyroid_disorder', 'family_thyroid'], zone: 'thyroid', severity: 'high' },
  { factors: ['thyroid_disorder', 'age'], zone: 'thyroid', severity: 'high' },

  // ===== НАСЛЕДСТВЕННОСТЬ =====
  { factors: ['family_heart'], zone: 'chest', severity: 'medium' },
  { factors: ['family_heart', 'smoking'], zone: 'chest', severity: 'high' },
  { factors: ['family_heart', 'stress'], zone: 'chest', severity: 'medium' },

  { factors: ['family_diabetes'], zone: 'pancreas', severity: 'medium' },
  { factors: ['family_diabetes', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['family_diabetes', 'sedentary'], zone: 'pancreas', severity: 'medium' },

  { factors: ['family_cancer'], zone: 'stomach', severity: 'low' },
  { factors: ['family_cancer', 'red_meat'], zone: 'stomach', severity: 'high' },
  { factors: ['family_cancer', 'low_fiber'], zone: 'intestine', severity: 'high' },
  { factors: ['family_cancer', 'smoking'], zone: 'lungs', severity: 'high' },

  { factors: ['family_stroke'], zone: 'head', severity: 'medium' },
  { factors: ['family_stroke', 'high_cholesterol'], zone: 'head', severity: 'medium' },

  { factors: ['family_kidney'], zone: 'kidneys', severity: 'medium' },
  { factors: ['family_kidney', 'salt'], zone: 'kidneys', severity: 'high' },
  { factors: ['family_kidney', 'dehydration'], zone: 'kidneys', severity: 'high' },
  { factors: ['family_kidney', 'diabetes_type2'], zone: 'kidneys', severity: 'high' },

  { factors: ['family_thyroid'], zone: 'thyroid', severity: 'low' },
  { factors: ['family_thyroid', 'stress'], zone: 'thyroid', severity: 'medium' },

  { factors: ['family_alzheimer', 'hypertension'], zone: 'head', severity: 'medium' },

  { factors: ['family_osteoporosis', 'low_sun'], zone: 'spine', severity: 'medium' },
  { factors: ['family_osteoporosis', 'low_sun'], zone: 'knees', severity: 'medium' },

  // ===== ОБРАЗ ЖИЗНИ =====
  { factors: ['sugar'], zone: 'pancreas', severity: 'medium' },
  { factors: ['sugar', 'family_diabetes'], zone: 'pancreas', severity: 'high' },
  { factors: ['sugar', 'fast_food'], zone: 'pancreas', severity: 'high' },
  { factors: ['sugar', 'dehydration'], zone: 'bladder', severity: 'medium' },

  { factors: ['salt'], zone: 'chest', severity: 'medium' },
  { factors: ['salt'], zone: 'kidneys', severity: 'medium' },
  { factors: ['salt', 'red_meat'], zone: 'chest', severity: 'medium' },
  { factors: ['salt', 'red_meat'], zone: 'kidneys', severity: 'medium' },
  { factors: ['salt', 'fast_food'], zone: 'kidneys', severity: 'high' },
  { factors: ['salt', 'dehydration'], zone: 'bladder', severity: 'medium' },
  { factors: ['salt', 'processed_food'], zone: 'chest', severity: 'high' },
  { factors: ['salt', 'processed_food'], zone: 'kidneys', severity: 'high' },

  { factors: ['dehydration'], zone: 'kidneys', severity: 'medium' },
  { factors: ['dehydration'], zone: 'bladder', severity: 'low' },
  { factors: ['dehydration', 'screen_time'], zone: 'bladder', severity: 'medium' },
  { factors: ['dehydration', 'screen_time'], zone: 'eyes', severity: 'medium' },

  { factors: ['red_meat', 'low_fiber'], zone: 'intestine', severity: 'high' },
  { factors: ['red_meat', 'processed_food'], zone: 'stomach', severity: 'high' },

  { factors: ['fast_food', 'sedentary'], zone: 'chest', severity: 'high' },

  { factors: ['screen_time'], zone: 'eyes', severity: 'low' },

  { factors: ['processed_food', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['processed_food', 'low_fiber'], zone: 'intestine', severity: 'high' },

  { factors: ['low_fiber', 'red_meat'], zone: 'intestine', severity: 'high' },

  // ===== СИСТЕМНЫЕ (wholeBody → vessels) =====
  { factors: ['smoking', 'alcohol', 'overweight'], zone: 'vessels', severity: 'high' },
  { factors: ['smoking', 'hypertension', 'high_cholesterol'], zone: 'vessels', severity: 'high' },
  { factors: ['alcohol', 'smoking', 'diabetes_type2'], zone: 'vessels', severity: 'high' },
  { factors: ['alcohol', 'smoking', 'stress'], zone: 'vessels', severity: 'medium' },
  { factors: ['smoking', 'family_stroke', 'hypertension'], zone: 'vessels', severity: 'high' },
];

// индекс правил по фактору — при клике перебираем только правила,
// содержащие активный фактор, а не все ~130
const RULES_BY_FACTOR: Map<string, RiskRule[]> = (() => {
  const map = new Map<string, RiskRule[]>();
  for (const rule of RISK_RULES) {
    for (const f of rule.factors) {
      const list = map.get(f);
      if (list) list.push(rule);
      else map.set(f, [rule]);
    }
  }
  return map;
})();

// --- Комбинация активных факторов → карта зон с максимальным уровнем риска ---
export function computeRisks(activeFactors: string[]): Map<string, Severity> {
  const result = new Map<string, Severity>();
  const activeSet = new Set(activeFactors);

  const candidates = new Set<RiskRule>();
  for (const f of activeFactors) {
    const rules = RULES_BY_FACTOR.get(f);
    if (rules) for (const r of rules) candidates.add(r);
  }

  for (const rule of candidates) {
    if (!rule.factors.every((f) => activeSet.has(f))) continue;

    const current = result.get(rule.zone);
    if (!current || SEVERITY_RANK[rule.severity] > SEVERITY_RANK[current]) {
      result.set(rule.zone, rule.severity);
    }
  }

  return result;
}

// --- Рекомендации по зонам и уровню риска ---
export const RECOMMENDATIONS: Record<string, Record<Severity, string>> = {
  head: {
    low: 'Контролируйте режим сна и уровень стресса.',
    medium: 'Снизьте нагрузку, практикуйте релаксацию, проверьте давление.',
    high: 'Обратитесь к неврологу, исключите сосудистые риски.',
  },
  eyes: {
    low: 'Делайте перерывы при работе за экраном.',
    medium: 'Сократите экранное время, проверьте зрение.',
    high: 'Обратитесь к офтальмологу, контролируйте сахар.',
  },
  thyroid: {
    low: 'Проверяйте уровень гормонов раз в год.',
    medium: 'Сдайте анализ на ТТГ, следите за самочувствием.',
    high: 'Обратитесь к эндокринологу, проверьте щитовидную.',
  },
  chest: {
    low: 'Контролируйте давление и уровень холестерина.',
    medium: 'Снизьте вес, добавьте кардионагрузку, проверьте ЭКГ.',
    high: 'Обратитесь к кардиологу, исключите ишемические риски.',
  },
  lungs: {
    low: 'Избегайте пассивного курения, проветривайте помещение.',
    medium: 'Откажитесь от курения, проверьте функцию дыхания.',
    high: 'Обратитесь к пульмонологу, сделайте спирометрию.',
  },
  liver: {
    low: 'Сократите алкоголь, пейте больше воды.',
    medium: 'Откажитесь от алкоголя, проверьте печёночные ферменты.',
    high: 'Обратитесь к гепатологу, сделайте УЗИ печени.',
  },
  stomach: {
    low: 'Следите за режимом питания, избегайте острого.',
    medium: 'Исключите раздражающие продукты, проверьте гастрин.',
    high: 'Обратитесь к гастроэнтерологу, сделайте гастроскопию.',
  },
  pancreas: {
    low: 'Сократите сахар и быстрые углеводы.',
    medium: 'Контролируйте глюкозу, пересмотрите рацион.',
    high: 'Обратитесь к эндокринологу, проверьте HbA1c.',
  },
  intestine: {
    low: 'Добавьте клетчатку и воду в рацион.',
    medium: 'Пересмотрите питание, проверьте микробиоту.',
    high: 'Обратитесь к гастроэнтерологу, сделайте колоноскопию.',
  },
  kidneys: {
    low: 'Пейте больше воды, снизьте соль.',
    medium: 'Контролируйте давление и соль, сдайте анализ мочи.',
    high: 'Обратитесь к нефрологу, проверьте креатинин.',
  },
  bladder: {
    low: 'Пейте больше воды, не терпите позывы.',
    medium: 'Сократите кофеин и алкоголь, проверьте мочу.',
    high: 'Обратитесь к урологу, сделайте УЗИ.',
  },
  spine: {
    low: 'Делайте разминку, следите за осанкой.',
    medium: 'Добавьте растяжку и укрепление мышц спины.',
    high: 'Обратитесь к ортопеду, сделайте МРТ.',
  },
  knees: {
    low: 'Снизьте нагрузку, укрепите мышцы ног.',
    medium: 'Пересмотрите вес, добавьте плавание.',
    high: 'Обратитесь к ортопеду, исключите повреждения.',
  },
  vessels: {
    low: 'Контролируйте давление и холестерин.',
    medium: 'Пересмотрите образ жизни, проверьте липидограмму.',
    high: 'Обратитесь к кардиологу, исключите сосудистые риски.',
  },
};