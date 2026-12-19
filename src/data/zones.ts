// src/data/zones.ts
import {
  Cigarette, Wine, Pill, Coffee, Cloud, CupSoda,
  Scale, Armchair, Zap, Moon, HeartPulse, Gauge, Syringe, Sparkles,
  Droplets, Candy, Utensils, Beef, Pizza, Sun, Smartphone, Package, Wheat,
  Activity,
  type LucideIcon,
} from 'lucide-react';

export const MIRROR_X = 1;

export type Severity = 'low' | 'medium' | 'high';

export type FactorCategoryId = 'risks';

export interface ZonePoint {
  pos: [number, number, number];
  radius: number;
}

export interface BodyZone {
  id: string;
  label: string;
  points: ZonePoint[];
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

// серый / жёлтый / красный — совпадает с цветами в MainScreen и Scene
export const SEVERITY_COLORS: Record<Severity, string> = {
  low: '#6b7280',
  medium: '#fbbf24',
  high: '#ef4444',
};

export const SEVERITY_RANK: Record<Severity, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

// --- Зоны тела ---
// модель: 1.8 м высотой, руки в A-позе
// все y подняты на +0.05; радиусы увеличены для читаемого шейдерного свечения
const ZONES_RAW: BodyZone[] = [
  {
    id: 'head',
    label: 'Голова',
    points: [p(0.0, 1.70, 0.0, 0.15), p(0.0, 1.59, 0.0, 0.11)],
  },
  {
    id: 'eyes',
    label: 'Глаза',
    points: [p(0.04, 1.72, 0.075, 0.06), p(-0.04, 1.72, 0.075, 0.06)],
  },
  {
    id: 'teeth',
    label: 'Зубы',
    points: [p(0.0, 1.625, 0.07, 0.06)],
  },
  {
    id: 'skin',
    label: 'Кожа',
    // на поверхности правого плеча / верхней части руки
    points: [p(0.28, 1.34, 0.02, 0.13)],
  },
  {
    id: 'thyroid',
    label: 'Щитовидная',
    points: [p(0.0, 1.48, 0.025, 0.10)],
  },
  {
    id: 'chest',
    label: 'Сердце',
    points: [p(0.07, 1.37, 0.06, 0.16)],
  },
  {
    id: 'lungs',
    label: 'Лёгкие',
    points: [p(0.115, 1.39, 0.015, 0.14), p(-0.115, 1.39, 0.015, 0.14)],
  },
  {
    id: 'liver',
    label: 'Печень',
    points: [p(-0.09, 1.19, 0.035, 0.14)],
  },
  {
    id: 'stomach',
    label: 'Желудок',
    points: [p(0.045, 1.14, 0.03, 0.12)],
  },
  {
    id: 'pancreas',
    label: 'Поджелудочная',
    points: [p(0.0, 1.10, -0.015, 0.11)],
  },
  {
    id: 'intestine',
    label: 'Кишечник',
    points: [p(0.0, 1.04, 0.04, 0.15)],
  },
  {
    id: 'kidneys',
    label: 'Почки',
    points: [p(0.09, 1.10, -0.035, 0.12), p(-0.09, 1.10, -0.035, 0.12)],
  },
  {
    id: 'bladder',
    label: 'Мочевой пузырь',
    points: [p(0.0, 0.97, 0.04, 0.11)],
  },
  {
    id: 'spine',
    label: 'Позвоночник',
    points: [p(0.0, 1.41, -0.045, 0.11), p(0.0, 1.20, -0.045, 0.11), p(0.0, 1.00, -0.045, 0.11)],
  },
  {
    id: 'joints',
    label: 'Суставы',
    points: [
      // локти
      p(0.30, 1.11, 0.02, 0.11),
      p(-0.30, 1.11, 0.02, 0.11),
      // запястья
      p(0.40, 0.91, 0.04, 0.10),
      p(-0.40, 0.91, 0.04, 0.10),
    ],
  },
  {
    id: 'knees',
    label: 'Колени',
    points: [p(0.125, 0.54, 0.04, 0.13), p(-0.125, 0.54, 0.04, 0.13)],
  },
  {
    id: 'vessels',
    label: 'Сосудистая система',
    // рядом с кожей, на поверхности правого плеча
    points: [p(0.24, 1.41, 0.02, 0.13)],
  },
];

export const ZONE_MAP: Record<string, BodyZone> = Object.fromEntries(
  ZONES_RAW.map((z) => [z.id, z]),
);

export const ALL_ZONES = ZONES_RAW;

// --- Риски (единый заголовок, 23 фактора) ---
export const FACTOR_CATEGORIES: FactorCategoryDef[] = [
  {
    id: 'risks',
    title: 'РИСКИ',
    icon: Activity,
    factors: [
      { id: 'overweight',        label: 'Избыточный вес',      tooltip: 'Лишний вес',         icon: Scale,       color: '#3498db', category: 'risks' },
      { id: 'sedentary',         label: 'Малоподвижность',     tooltip: 'Малоподвижность',    icon: Armchair,    color: '#7f8c8d', category: 'risks' },
      { id: 'smoking',           label: 'Курение',             tooltip: 'Курение',            icon: Cigarette,   color: '#e67e22', category: 'risks' },
      { id: 'vaping',            label: 'Вейп',                tooltip: 'Вейп',               icon: Cloud,       color: '#95a5a6', category: 'risks' },
      { id: 'alcohol',           label: 'Алкоголь',            tooltip: 'Алкоголь',           icon: Wine,        color: '#9b59b6', category: 'risks' },
      { id: 'drugs',             label: 'Препараты',           tooltip: 'Препараты',          icon: Pill,        color: '#f1c40f', category: 'risks' },
      { id: 'stress',            label: 'Хронический стресс',  tooltip: 'Стресс',             icon: Zap,         color: '#e74c3c', category: 'risks' },
      { id: 'sleep',             label: 'Недосып',             tooltip: 'Недосып',            icon: Moon,        color: '#34495e', category: 'risks' },
      { id: 'caffeine',          label: 'Кофеин',              tooltip: 'Кофеин',             icon: Coffee,      color: '#6f4e37', category: 'risks' },
      { id: 'energy_drinks',     label: 'Энергетики',          tooltip: 'Энергетики',         icon: CupSoda,     color: '#e74c3c', category: 'risks' },
      { id: 'sugar',             label: 'Много сахара',        tooltip: 'Много сахара',       icon: Candy,       color: '#e84393', category: 'risks' },
      { id: 'processed_food',    label: 'Обработанная пища',   tooltip: 'Обработанная пища',  icon: Package,     color: '#8e44ad', category: 'risks' },
      { id: 'fast_food',         label: 'Фастфуд',             tooltip: 'Фастфуд',            icon: Pizza,       color: '#e67e22', category: 'risks' },
      { id: 'salt',              label: 'Много соли',          tooltip: 'Много соли',         icon: Utensils,    color: '#2ecc71', category: 'risks' },
      { id: 'dehydration',       label: 'Обезвоживание',       tooltip: 'Обезвоживание',      icon: Droplets,    color: '#1abc9c', category: 'risks' },
      { id: 'red_meat',          label: 'Много красного мяса', tooltip: 'Красное мясо',       icon: Beef,        color: '#c0392b', category: 'risks' },
      { id: 'low_sun',           label: 'Дефицит солнца',      tooltip: 'Мало солнца',        icon: Sun,         color: '#f1c40f', category: 'risks' },
      { id: 'screen_time',       label: 'Много экрана',        tooltip: 'Много экрана',       icon: Smartphone,  color: '#3498db', category: 'risks' },
      { id: 'low_fiber',         label: 'Мало клетчатки',      tooltip: 'Мало клетчатки',     icon: Wheat,       color: '#a0522d', category: 'risks' },
      { id: 'hypertension',      label: 'Гипертония',          tooltip: 'Гипертония',         icon: HeartPulse,  color: '#c0392b', category: 'risks' },
      { id: 'high_cholesterol',  label: 'Высокий холестерин',  tooltip: 'Холестерин',         icon: Gauge,       color: '#e67e22', category: 'risks' },
      { id: 'diabetes_type2',    label: 'Диабет 2 типа',       tooltip: 'Диабет 2 типа',      icon: Syringe,     color: '#d35400', category: 'risks' },
      { id: 'thyroid_disorder',  label: 'Нарушение щитовидной', tooltip: 'Щитовидная',        icon: Sparkles,    color: '#16a085', category: 'risks' },
    ],
  },
];

// --- Правила комбинаций (AND) ---
export const RISK_RULES: RiskRule[] = [
  { factors: ['smoking'], zone: 'lungs', severity: 'medium' },
  { factors: ['smoking', 'overweight'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'overweight'], zone: 'lungs', severity: 'high' },
  { factors: ['smoking', 'alcohol'], zone: 'liver', severity: 'high' },
  { factors: ['smoking', 'alcohol'], zone: 'stomach', severity: 'medium' },
  { factors: ['smoking', 'stress'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'diabetes_type2'], zone: 'chest', severity: 'high' },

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
  { factors: ['vaping', 'overweight'], zone: 'chest', severity: 'medium' },
  { factors: ['vaping', 'smoking'], zone: 'lungs', severity: 'high' },

  { factors: ['energy_drinks', 'caffeine'], zone: 'head', severity: 'medium' },
  { factors: ['energy_drinks', 'sleep'], zone: 'head', severity: 'high' },
  { factors: ['energy_drinks', 'stress'], zone: 'chest', severity: 'medium' },
  { factors: ['energy_drinks', 'hypertension'], zone: 'chest', severity: 'high' },

  { factors: ['overweight'], zone: 'chest', severity: 'medium' },
  { factors: ['overweight'], zone: 'knees', severity: 'medium' },
  { factors: ['overweight', 'sedentary'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'sedentary'], zone: 'spine', severity: 'medium' },
  { factors: ['overweight', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['overweight', 'sugar'], zone: 'chest', severity: 'medium' },
  { factors: ['overweight', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'fast_food'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'fast_food'], zone: 'knees', severity: 'high' },
  { factors: ['overweight', 'processed_food'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'processed_food'], zone: 'intestine', severity: 'medium' },
  { factors: ['overweight', 'low_sun'], zone: 'knees', severity: 'medium' },

  { factors: ['sedentary'], zone: 'spine', severity: 'low' },
  { factors: ['sedentary'], zone: 'knees', severity: 'low' },
  { factors: ['sedentary', 'low_sun'], zone: 'spine', severity: 'medium' },
  { factors: ['sedentary', 'low_fiber'], zone: 'intestine', severity: 'medium' },

  { factors: ['stress'], zone: 'head', severity: 'medium' },
  { factors: ['stress'], zone: 'chest', severity: 'low' },
  { factors: ['stress', 'sleep'], zone: 'head', severity: 'high' },
  { factors: ['stress', 'sleep'], zone: 'chest', severity: 'medium' },
  { factors: ['stress', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['stress', 'screen_time'], zone: 'head', severity: 'medium' },
  { factors: ['stress', 'thyroid_disorder'], zone: 'thyroid', severity: 'high' },

  { factors: ['sleep'], zone: 'head', severity: 'medium' },
  { factors: ['sleep', 'screen_time'], zone: 'head', severity: 'high' },
  { factors: ['sleep', 'thyroid_disorder'], zone: 'thyroid', severity: 'high' },

  { factors: ['hypertension'], zone: 'chest', severity: 'medium' },
  { factors: ['hypertension', 'salt'], zone: 'chest', severity: 'high' },
  { factors: ['hypertension', 'salt'], zone: 'kidneys', severity: 'high' },
  { factors: ['hypertension', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['hypertension', 'diabetes_type2'], zone: 'kidneys', severity: 'high' },

  { factors: ['high_cholesterol'], zone: 'chest', severity: 'medium' },
  { factors: ['high_cholesterol', 'red_meat'], zone: 'chest', severity: 'high' },
  { factors: ['high_cholesterol', 'diabetes_type2'], zone: 'chest', severity: 'high' },
  { factors: ['high_cholesterol', 'fast_food'], zone: 'chest', severity: 'high' },

  { factors: ['diabetes_type2'], zone: 'pancreas', severity: 'high' },
  { factors: ['diabetes_type2', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['diabetes_type2', 'smoking'], zone: 'chest', severity: 'high' },

  { factors: ['thyroid_disorder'], zone: 'thyroid', severity: 'medium' },
  { factors: ['thyroid_disorder', 'low_sun'], zone: 'thyroid', severity: 'high' },

  { factors: ['sugar'], zone: 'pancreas', severity: 'medium' },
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

  { factors: ['smoking', 'alcohol', 'overweight'], zone: 'vessels', severity: 'high' },
  { factors: ['smoking', 'hypertension', 'high_cholesterol'], zone: 'vessels', severity: 'high' },
  { factors: ['alcohol', 'smoking', 'diabetes_type2'], zone: 'vessels', severity: 'high' },
  { factors: ['alcohol', 'smoking', 'stress'], zone: 'vessels', severity: 'medium' },

  { factors: ['smoking'], zone: 'teeth', severity: 'medium' },
  { factors: ['sugar'], zone: 'teeth', severity: 'medium' },
  { factors: ['smoking', 'sugar'], zone: 'teeth', severity: 'high' },
  { factors: ['caffeine'], zone: 'teeth', severity: 'low' },
  { factors: ['drugs'], zone: 'teeth', severity: 'medium' },
  { factors: ['alcohol'], zone: 'teeth', severity: 'low' },
  { factors: ['sugar', 'processed_food'], zone: 'teeth', severity: 'high' },
  { factors: ['sugar', 'fast_food'], zone: 'teeth', severity: 'medium' },

  { factors: ['smoking'], zone: 'skin', severity: 'medium' },
  { factors: ['low_sun'], zone: 'skin', severity: 'medium' },
  { factors: ['dehydration'], zone: 'skin', severity: 'medium' },
  { factors: ['smoking', 'low_sun'], zone: 'skin', severity: 'high' },
  { factors: ['alcohol', 'dehydration'], zone: 'skin', severity: 'medium' },
  { factors: ['stress', 'sleep'], zone: 'skin', severity: 'medium' },
  { factors: ['sugar', 'processed_food'], zone: 'skin', severity: 'medium' },

  { factors: ['sedentary'], zone: 'joints', severity: 'low' },
  { factors: ['overweight'], zone: 'joints', severity: 'medium' },
  { factors: ['low_sun', 'sedentary'], zone: 'joints', severity: 'medium' },
  { factors: ['overweight', 'sedentary'], zone: 'joints', severity: 'medium' },
];

// индекс правил по фактору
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

export function computeFactorSeverities(
  activeFactors: string[],
): Map<string, Severity> {
  const result = new Map<string, Severity>();
  const activeSet = new Set(activeFactors);

  const candidates = new Set<RiskRule>();
  for (const f of activeFactors) {
    const rules = RULES_BY_FACTOR.get(f);
    if (rules) for (const r of rules) candidates.add(r);
  }

  for (const rule of candidates) {
    if (!rule.factors.every((f) => activeSet.has(f))) continue;
    for (const f of rule.factors) {
      const current = result.get(f);
      if (!current || SEVERITY_RANK[rule.severity] > SEVERITY_RANK[current]) {
        result.set(f, rule.severity);
      }
    }
  }

  return result;
}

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
  teeth: {
    low: 'Следите за гигиеной, сократите сахар.',
    medium: 'Осмотр у стоматолога раз в полгода.',
    high: 'Обратитесь к стоматологу, проверьте эмаль и дёсны.',
  },
  skin: {
    low: 'Увлажняйте кожу, пользуйтесь SPF.',
    medium: 'Пересмотрите образ жизни, добавьте антиоксиданты.',
    high: 'Обратитесь к дерматологу, проверьте обмен веществ.',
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
  joints: {
    low: 'Делайте разминку, растягивайтесь.',
    medium: 'Укрепите мышцы вокруг суставов, проверьте осанку.',
    high: 'Обратитесь к ортопеду или ревматологу.',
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