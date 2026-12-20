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

export interface TriggeredRule {
  factors: string[];
  severity: Severity;
}

export interface ZoneRisk {
  percentage: number;
  severity: Severity;
  triggered: TriggeredRule[];
}

const p = (x: number, y: number, z: number, radius: number): ZonePoint => ({
  pos: [x * MIRROR_X, y, z],
  radius,
});

export const SEVERITY_COLORS: Record<Severity, string> = {
  low: '#8a7a5c',
  medium: '#ffb000',
  high: '#ff4d2e',
};

export const SEVERITY_RANK: Record<Severity, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

// Вес правила для расчёта процента запущенности зоны
export const SEVERITY_WEIGHT: Record<Severity, number> = {
  low: 5,
  medium: 15,
  high: 30,
};

// Пороги перехода процента в цветовую категорию
export const SEVERITY_THRESHOLDS = {
  medium: 30,
  high: 65,
} as const;

// --- Зоны тела (24) ---
const ZONES_RAW: BodyZone[] = [
  { id: 'brain',    label: 'Мозг',            points: [p(0.0, 1.65, 0.0, 0.11), p(0.0, 1.54, 0.0, 0.07)] },
  { id: 'eyes',     label: 'Глаза',           points: [p(0.04, 1.72, 0.075, 0.06), p(-0.04, 1.72, 0.075, 0.06)] },
  { id: 'teeth',    label: 'Зубы',            points: [p(0.0, 1.625, 0.07, 0.06)] },
  { id: 'skin',     label: 'Кожа',            points: [p(0.28, 1.34, 0.02, 0.13)] },
  { id: 'hormonal', label: 'Гормональная',    points: [p(0.0, 1.48, 0.025, 0.08)] },
  { id: 'chest',    label: 'Сердце',          points: [p(0.07, 1.37, 0.06, 0.16)] },
  { id: 'lungs',    label: 'Лёгкие',          points: [p(0.115, 1.39, 0.015, 0.14), p(-0.115, 1.39, 0.015, 0.14)] },
  { id: 'liver',    label: 'Печень',          points: [p(-0.09, 1.19, 0.035, 0.14)] },
  { id: 'stomach',  label: 'Желудок',         points: [p(0.045, 1.14, 0.03, 0.12)] },
  { id: 'pancreas', label: 'Поджелудочная',   points: [p(0.0, 1.10, -0.015, 0.11)] },
  { id: 'intestine',label: 'Кишечник',        points: [p(0.0, 1.04, 0.04, 0.15)] },
  { id: 'kidneys',  label: 'Почки',           points: [p(0.09, 1.10, -0.035, 0.12), p(-0.09, 1.10, -0.035, 0.12)] },
  { id: 'bladder',  label: 'Мочевой пузырь',  points: [p(0.0, 0.97, 0.04, 0.11)] },
  { id: 'spine',    label: 'Позвоночник',     points: [p(0.0, 1.41, -0.045, 0.11), p(0.0, 1.20, -0.045, 0.11), p(0.0, 1.00, -0.045, 0.11)] },
  { id: 'joints',   label: 'Суставы',         points: [p(0.30, 1.11, 0.02, 0.11), p(-0.30, 1.11, 0.02, 0.11), p(0.40, 0.91, 0.04, 0.10), p(-0.40, 0.91, 0.04, 0.10)] },
  { id: 'knees',    label: 'Колени',          points: [p(0.125, 0.54, 0.04, 0.13), p(-0.125, 0.54, 0.04, 0.13)] },
  { id: 'vessels',  label: 'Сосудистая система', points: [p(0.24, 1.41, 0.02, 0.13)] },
  // Новые зоны
  { id: 'ent',      label: 'ЛОР-органы',      points: [p(0.0, 1.58, 0.05, 0.07), p(0.0, 1.48, 0.02, 0.06)] },
  { id: 'nervous',  label: 'Нервная система', points: [p(0.0, 1.62, -0.06, 0.08), p(0.0, 1.50, -0.07, 0.08)] },
  { id: 'immune',   label: 'Иммунная система',points: [p(0.0, 1.36, 0.05, 0.08), p(0.06, 1.50, 0.02, 0.06)] },
  { id: 'blood',    label: 'Кровь',           points: [p(0.22, 1.12, 0.04, 0.07), p(-0.22, 1.12, 0.04, 0.07)] },
  { id: 'neck',     label: 'Шея и плечи',     points: [p(0.13, 1.42, 0.0, 0.08), p(-0.13, 1.42, 0.0, 0.08)] },
  { id: 'wrists',   label: 'Кисти и запястья',points: [p(0.45, 0.80, 0.04, 0.06), p(-0.45, 0.80, 0.04, 0.06)] },
  { id: 'feet',     label: 'Стопы и голеностоп', points: [p(0.13, 0.10, 0.04, 0.08), p(-0.13, 0.10, 0.04, 0.08)] },
];

export const ZONE_MAP: Record<string, BodyZone> = Object.fromEntries(
  ZONES_RAW.map((z) => [z.id, z]),
);

export const ALL_ZONES = ZONES_RAW;

// --- Факторы риска (23) — переименованы в понятные причины ---
export const FACTOR_CATEGORIES: FactorCategoryDef[] = [
  {
    id: 'risks',
    title: 'РИСКИ',
    icon: Activity,
    factors: [
      { id: 'overweight',        label: 'Избыточная масса тела',       tooltip: 'Избыточная масса тела',        icon: Scale,       color: '#3498db', category: 'risks' },
      { id: 'sedentary',         label: 'Малоподвижный образ жизни',   tooltip: 'Малоподвижность',              icon: Armchair,    color: '#7f8c8d', category: 'risks' },
      { id: 'smoking',           label: 'Курение табака',              tooltip: 'Курение',                      icon: Cigarette,   color: '#e67e22', category: 'risks' },
      { id: 'vaping',            label: 'Вейпы и снюс',                tooltip: 'Вейп',                         icon: Cloud,       color: '#95a5a6', category: 'risks' },
      { id: 'alcohol',           label: 'Злоупотребление алкоголем',   tooltip: 'Алкоголь',                     icon: Wine,        color: '#9b59b6', category: 'risks' },
      { id: 'drugs',             label: 'Психоактивные вещества',      tooltip: 'Препараты',                    icon: Pill,        color: '#f1c40f', category: 'risks' },
      { id: 'stress',            label: 'Хронический стресс',          tooltip: 'Стресс',                       icon: Zap,         color: '#e74c3c', category: 'risks' },
      { id: 'sleep',             label: 'Хронический недосып',         tooltip: 'Недосып',                      icon: Moon,        color: '#34495e', category: 'risks' },
      { id: 'caffeine',          label: 'Избыток кофеина',             tooltip: 'Кофеин',                       icon: Coffee,      color: '#6f4e37', category: 'risks' },
      { id: 'energy_drinks',     label: 'Злоупотребление энергетиками',tooltip: 'Энергетики',                   icon: CupSoda,     color: '#e74c3c', category: 'risks' },
      { id: 'sugar',             label: 'Избыток добавленного сахара', tooltip: 'Сахар',                        icon: Candy,       color: '#e84393', category: 'risks' },
      { id: 'processed_food',    label: 'Ультраобработанная пища',     tooltip: 'Обработанная пища',            icon: Package,     color: '#8e44ad', category: 'risks' },
      { id: 'fast_food',         label: 'Злоупотребление фастфудом',   tooltip: 'Фастфуд',                      icon: Pizza,       color: '#e67e22', category: 'risks' },
      { id: 'salt',              label: 'Избыток соли',                tooltip: 'Соль',                         icon: Utensils,    color: '#2ecc71', category: 'risks' },
      { id: 'dehydration',       label: 'Хроническое обезвоживание',   tooltip: 'Обезвоживание',                icon: Droplets,    color: '#1abc9c', category: 'risks' },
      { id: 'red_meat',          label: 'Избыток красного мяса',       tooltip: 'Красное мясо',                 icon: Beef,        color: '#c0392b', category: 'risks' },
      { id: 'low_sun',           label: 'Дефицит солнечного света',    tooltip: 'Мало солнца',                  icon: Sun,         color: '#f1c40f', category: 'risks' },
      { id: 'screen_time',       label: 'Избыточное экранное время',   tooltip: 'Много экрана',                 icon: Smartphone,  color: '#3498db', category: 'risks' },
      { id: 'low_fiber',         label: 'Дефицит пищевых волокон',     tooltip: 'Мало клетчатки',               icon: Wheat,       color: '#a0522d', category: 'risks' },
      { id: 'hypertension',      label: 'Повышенное давление',         tooltip: 'Гипертония',                   icon: HeartPulse,  color: '#c0392b', category: 'risks' },
      { id: 'high_cholesterol',  label: 'Нарушение липидного обмена',  tooltip: 'Холестерин',                   icon: Gauge,       color: '#e67e22', category: 'risks' },
      { id: 'diabetes_type2',    label: 'Нарушение углеводного обмена',tooltip: 'Диабет 2 типа',                icon: Syringe,     color: '#d35400', category: 'risks' },
      { id: 'thyroid_disorder',  label: 'Эндокринный дисбаланс',       tooltip: 'Эндокринный дисбаланс',        icon: Sparkles,    color: '#16a085', category: 'risks' },
    ],
  },
];

// --- Правила (И-логика) с весами для процентов ---
export const RISK_RULES: RiskRule[] = [
  // Лёгкие
  { factors: ['smoking'], zone: 'lungs', severity: 'medium' },
  { factors: ['smoking', 'overweight'], zone: 'lungs', severity: 'high' },
  { factors: ['vaping'], zone: 'lungs', severity: 'low' },
  { factors: ['vaping', 'smoking'], zone: 'lungs', severity: 'high' },

  // Сердце
  { factors: ['smoking', 'overweight'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'stress'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['smoking', 'diabetes_type2'], zone: 'chest', severity: 'high' },
  { factors: ['alcohol', 'stress'], zone: 'chest', severity: 'medium' },
  { factors: ['caffeine', 'stress'], zone: 'chest', severity: 'medium' },
  { factors: ['caffeine', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['vaping', 'overweight'], zone: 'chest', severity: 'medium' },
  { factors: ['energy_drinks', 'stress'], zone: 'chest', severity: 'medium' },
  { factors: ['energy_drinks', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['overweight'], zone: 'chest', severity: 'medium' },
  { factors: ['overweight', 'sedentary'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'sugar'], zone: 'chest', severity: 'medium' },
  { factors: ['overweight', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'fast_food'], zone: 'chest', severity: 'high' },
  { factors: ['overweight', 'processed_food'], zone: 'chest', severity: 'high' },
  { factors: ['fast_food', 'sedentary'], zone: 'chest', severity: 'high' },
  { factors: ['stress'], zone: 'chest', severity: 'low' },
  { factors: ['stress', 'sleep'], zone: 'chest', severity: 'medium' },
  { factors: ['stress', 'hypertension'], zone: 'chest', severity: 'high' },
  { factors: ['hypertension'], zone: 'chest', severity: 'medium' },
  { factors: ['hypertension', 'salt'], zone: 'chest', severity: 'high' },
  { factors: ['hypertension', 'high_cholesterol'], zone: 'chest', severity: 'high' },
  { factors: ['high_cholesterol'], zone: 'chest', severity: 'medium' },
  { factors: ['high_cholesterol', 'red_meat'], zone: 'chest', severity: 'high' },
  { factors: ['high_cholesterol', 'diabetes_type2'], zone: 'chest', severity: 'high' },
  { factors: ['high_cholesterol', 'fast_food'], zone: 'chest', severity: 'high' },
  { factors: ['salt'], zone: 'chest', severity: 'medium' },
  { factors: ['salt', 'red_meat'], zone: 'chest', severity: 'medium' },
  { factors: ['salt', 'processed_food'], zone: 'chest', severity: 'high' },

  // Печень
  { factors: ['smoking', 'alcohol'], zone: 'liver', severity: 'high' },
  { factors: ['alcohol'], zone: 'liver', severity: 'medium' },
  { factors: ['alcohol', 'overweight'], zone: 'liver', severity: 'high' },
  { factors: ['alcohol', 'drugs'], zone: 'liver', severity: 'high' },
  { factors: ['drugs'], zone: 'liver', severity: 'medium' },

  // Желудок
  { factors: ['smoking', 'alcohol'], zone: 'stomach', severity: 'medium' },
  { factors: ['drugs'], zone: 'stomach', severity: 'low' },
  { factors: ['red_meat', 'processed_food'], zone: 'stomach', severity: 'high' },

  // Поджелудочная
  { factors: ['alcohol', 'overweight'], zone: 'pancreas', severity: 'high' },
  { factors: ['alcohol', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['overweight', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['diabetes_type2'], zone: 'pancreas', severity: 'high' },
  { factors: ['diabetes_type2', 'sugar'], zone: 'pancreas', severity: 'high' },
  { factors: ['sugar'], zone: 'pancreas', severity: 'medium' },
  { factors: ['sugar', 'fast_food'], zone: 'pancreas', severity: 'high' },
  { factors: ['processed_food', 'sugar'], zone: 'pancreas', severity: 'high' },

  // Кишечник
  { factors: ['overweight', 'processed_food'], zone: 'intestine', severity: 'medium' },
  { factors: ['sedentary', 'low_fiber'], zone: 'intestine', severity: 'medium' },
  { factors: ['red_meat', 'low_fiber'], zone: 'intestine', severity: 'high' },
  { factors: ['processed_food', 'low_fiber'], zone: 'intestine', severity: 'high' },

  // Почки
  { factors: ['alcohol', 'dehydration'], zone: 'kidneys', severity: 'high' },
  { factors: ['hypertension', 'salt'], zone: 'kidneys', severity: 'high' },
  { factors: ['hypertension', 'diabetes_type2'], zone: 'kidneys', severity: 'high' },
  { factors: ['salt'], zone: 'kidneys', severity: 'medium' },
  { factors: ['salt', 'red_meat'], zone: 'kidneys', severity: 'medium' },
  { factors: ['salt', 'fast_food'], zone: 'kidneys', severity: 'high' },
  { factors: ['salt', 'processed_food'], zone: 'kidneys', severity: 'high' },
  { factors: ['dehydration'], zone: 'kidneys', severity: 'medium' },

  // Мочевой пузырь
  { factors: ['alcohol', 'dehydration'], zone: 'bladder', severity: 'high' },
  { factors: ['alcohol', 'caffeine'], zone: 'bladder', severity: 'medium' },
  { factors: ['sugar', 'dehydration'], zone: 'bladder', severity: 'medium' },
  { factors: ['salt', 'dehydration'], zone: 'bladder', severity: 'medium' },
  { factors: ['dehydration'], zone: 'bladder', severity: 'low' },
  { factors: ['dehydration', 'screen_time'], zone: 'bladder', severity: 'medium' },

  // Позвоночник
  { factors: ['overweight', 'sedentary'], zone: 'spine', severity: 'medium' },
  { factors: ['sedentary'], zone: 'spine', severity: 'low' },
  { factors: ['sedentary', 'low_sun'], zone: 'spine', severity: 'medium' },

  // Суставы
  { factors: ['sedentary'], zone: 'joints', severity: 'low' },
  { factors: ['overweight'], zone: 'joints', severity: 'medium' },
  { factors: ['low_sun', 'sedentary'], zone: 'joints', severity: 'medium' },
  { factors: ['overweight', 'sedentary'], zone: 'joints', severity: 'medium' },

  // Колени
  { factors: ['overweight'], zone: 'knees', severity: 'medium' },
  { factors: ['overweight', 'fast_food'], zone: 'knees', severity: 'high' },
  { factors: ['overweight', 'low_sun'], zone: 'knees', severity: 'medium' },
  { factors: ['sedentary'], zone: 'knees', severity: 'low' },

  // Сосудистая система
  { factors: ['smoking', 'alcohol', 'overweight'], zone: 'vessels', severity: 'high' },
  { factors: ['smoking', 'hypertension', 'high_cholesterol'], zone: 'vessels', severity: 'high' },
  { factors: ['alcohol', 'smoking', 'diabetes_type2'], zone: 'vessels', severity: 'high' },
  { factors: ['alcohol', 'smoking', 'stress'], zone: 'vessels', severity: 'medium' },

  // Глаза
  { factors: ['screen_time'], zone: 'eyes', severity: 'low' },
  { factors: ['dehydration', 'screen_time'], zone: 'eyes', severity: 'medium' },

  // Зубы
  { factors: ['smoking'], zone: 'teeth', severity: 'medium' },
  { factors: ['sugar'], zone: 'teeth', severity: 'medium' },
  { factors: ['smoking', 'sugar'], zone: 'teeth', severity: 'high' },
  { factors: ['caffeine'], zone: 'teeth', severity: 'low' },
  { factors: ['drugs'], zone: 'teeth', severity: 'medium' },
  { factors: ['alcohol'], zone: 'teeth', severity: 'low' },
  { factors: ['sugar', 'processed_food'], zone: 'teeth', severity: 'high' },
  { factors: ['sugar', 'fast_food'], zone: 'teeth', severity: 'medium' },

  // Кожа
  { factors: ['smoking'], zone: 'skin', severity: 'medium' },
  { factors: ['low_sun'], zone: 'skin', severity: 'medium' },
  { factors: ['dehydration'], zone: 'skin', severity: 'medium' },
  { factors: ['smoking', 'low_sun'], zone: 'skin', severity: 'high' },
  { factors: ['alcohol', 'dehydration'], zone: 'skin', severity: 'medium' },
  { factors: ['stress', 'sleep'], zone: 'skin', severity: 'medium' },
  { factors: ['sugar', 'processed_food'], zone: 'skin', severity: 'medium' },

  // Мозг (бывшая «Голова») — старые правила + новые
  { factors: ['drugs', 'stress'], zone: 'brain', severity: 'medium' },
  { factors: ['drugs', 'sleep'], zone: 'brain', severity: 'medium' },
  { factors: ['caffeine', 'sleep'], zone: 'brain', severity: 'medium' },
  { factors: ['energy_drinks', 'caffeine'], zone: 'brain', severity: 'medium' },
  { factors: ['energy_drinks', 'sleep'], zone: 'brain', severity: 'high' },
  { factors: ['stress'], zone: 'brain', severity: 'medium' },
  { factors: ['stress', 'sleep'], zone: 'brain', severity: 'high' },
  { factors: ['stress', 'screen_time'], zone: 'brain', severity: 'medium' },
  { factors: ['sleep'], zone: 'brain', severity: 'medium' },
  { factors: ['sleep', 'screen_time'], zone: 'brain', severity: 'high' },
  { factors: ['alcohol'], zone: 'brain', severity: 'medium' },
  { factors: ['drugs'], zone: 'brain', severity: 'medium' },
  { factors: ['caffeine'], zone: 'brain', severity: 'low' },
  { factors: ['energy_drinks'], zone: 'brain', severity: 'low' },

  // Гормональная (бывшая «Щитовидная») — старые правила + новые
  { factors: ['thyroid_disorder'], zone: 'hormonal', severity: 'medium' },
  { factors: ['stress', 'thyroid_disorder'], zone: 'hormonal', severity: 'high' },
  { factors: ['sleep', 'thyroid_disorder'], zone: 'hormonal', severity: 'high' },
  { factors: ['thyroid_disorder', 'low_sun'], zone: 'hormonal', severity: 'high' },
  { factors: ['stress'], zone: 'hormonal', severity: 'medium' },
  { factors: ['sleep'], zone: 'hormonal', severity: 'medium' },
  { factors: ['overweight'], zone: 'hormonal', severity: 'medium' },

  // ЛОР-органы (новая)
  { factors: ['smoking'], zone: 'ent', severity: 'medium' },
  { factors: ['alcohol'], zone: 'ent', severity: 'medium' },
  { factors: ['vaping'], zone: 'ent', severity: 'low' },
  { factors: ['smoking', 'alcohol'], zone: 'ent', severity: 'high' },

  // Нервная система (новая)
  { factors: ['stress'], zone: 'nervous', severity: 'medium' },
  { factors: ['sleep'], zone: 'nervous', severity: 'medium' },
  { factors: ['caffeine'], zone: 'nervous', severity: 'low' },
  { factors: ['energy_drinks'], zone: 'nervous', severity: 'low' },
  { factors: ['alcohol'], zone: 'nervous', severity: 'low' },
  { factors: ['stress', 'sleep'], zone: 'nervous', severity: 'high' },

  // Иммунная система (новая)
  { factors: ['stress'], zone: 'immune', severity: 'medium' },
  { factors: ['sleep'], zone: 'immune', severity: 'medium' },
  { factors: ['low_fiber'], zone: 'immune', severity: 'medium' },
  { factors: ['processed_food'], zone: 'immune', severity: 'medium' },
  { factors: ['sedentary'], zone: 'immune', severity: 'low' },
  { factors: ['stress', 'sleep'], zone: 'immune', severity: 'high' },

  // Кровь (новая)
  { factors: ['alcohol'], zone: 'blood', severity: 'medium' },
  { factors: ['smoking'], zone: 'blood', severity: 'medium' },
  { factors: ['fast_food'], zone: 'blood', severity: 'medium' },
  { factors: ['processed_food'], zone: 'blood', severity: 'medium' },
  { factors: ['sedentary'], zone: 'blood', severity: 'low' },
  { factors: ['smoking', 'alcohol'], zone: 'blood', severity: 'high' },

  // Шея и плечи (новая)
  { factors: ['screen_time'], zone: 'neck', severity: 'medium' },
  { factors: ['sedentary'], zone: 'neck', severity: 'medium' },
  { factors: ['screen_time', 'sedentary'], zone: 'neck', severity: 'high' },

  // Кисти и запястья (новая)
  { factors: ['screen_time'], zone: 'wrists', severity: 'medium' },
  { factors: ['sedentary'], zone: 'wrists', severity: 'low' },

  // Стопы и голеностоп (новая)
  { factors: ['overweight'], zone: 'feet', severity: 'medium' },
  { factors: ['sedentary'], zone: 'feet', severity: 'medium' },
  { factors: ['overweight', 'sedentary'], zone: 'feet', severity: 'high' },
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

// суммарный вес всех возможных правил по каждой зоне
const TOTAL_WEIGHT_BY_ZONE: Map<string, number> = (() => {
  const map = new Map<string, number>();
  for (const rule of RISK_RULES) {
    const w = SEVERITY_WEIGHT[rule.severity];
    map.set(rule.zone, (map.get(rule.zone) ?? 0) + w);
  }
  return map;
})();

export function computeRisks(activeFactors: string[]): Map<string, ZoneRisk> {
  const result = new Map<string, ZoneRisk>();
  const activeSet = new Set(activeFactors);

  const candidates = new Set<RiskRule>();
  for (const f of activeFactors) {
    const rules = RULES_BY_FACTOR.get(f);
    if (rules) for (const r of rules) candidates.add(r);
  }

  const triggeredWeights = new Map<string, number>();
  const triggeredByZone = new Map<string, TriggeredRule[]>();

  for (const rule of candidates) {
    if (!rule.factors.every((f) => activeSet.has(f))) continue;
    const w = SEVERITY_WEIGHT[rule.severity];
    triggeredWeights.set(rule.zone, (triggeredWeights.get(rule.zone) ?? 0) + w);
    const list = triggeredByZone.get(rule.zone) ?? [];
    list.push({ factors: rule.factors, severity: rule.severity });
    triggeredByZone.set(rule.zone, list);
  }

  for (const [zoneId, triggered] of triggeredWeights) {
    if (triggered <= 0) continue;
    const total = TOTAL_WEIGHT_BY_ZONE.get(zoneId) ?? 0;
    if (total <= 0) continue;
    const percentage = Math.min(100, Math.round((triggered / total) * 100));
    const severity: Severity =
      percentage >= SEVERITY_THRESHOLDS.high ? 'high'
      : percentage >= SEVERITY_THRESHOLDS.medium ? 'medium'
      : 'low';
    result.set(zoneId, {
      percentage,
      severity,
      triggered: triggeredByZone.get(zoneId) ?? [],
    });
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
  brain: {
    low: 'Контролируйте сон, стресс и кофеин.',
    medium: 'Снизьте нагрузку, добавьте отдых и прогулки.',
    high: 'Обратитесь к неврологу, проверьте когнитивные функции.',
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
  hormonal: {
    low: 'Проверяйте гормоны раз в год, следите за сном.',
    medium: 'Сдайте ТТГ и гормоны, проверьте щитовидную.',
    high: 'Обратитесь к эндокринологу, проверьте гормональный фон.',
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
  ent: {
    low: 'Избегайте раздражителей слизистой, проветривайте помещение.',
    medium: 'Сократите курение и алкоголь, промывайте нос.',
    high: 'Обратитесь к ЛОР-врачу, проверьте пазухи и горло.',
  },
  nervous: {
    low: 'Нормализуйте режим дня, меньше кофеина.',
    medium: 'Снизьте нагрузку, добавьте прогулки и сон.',
    high: 'Обратитесь к неврологу, проверьте вегетативный статус.',
  },
  immune: {
    low: 'Больше овощей и сна, меньше стресса.',
    medium: 'Пересмотрите рацион и режим, добавьте витамин D.',
    high: 'Обратитесь к терапевту, проверьте иммунный статус.',
  },
  blood: {
    low: 'Следите за холестерином и триглицеридами.',
    medium: 'Пересмотрите рацион, добавьте движение.',
    high: 'Обратитесь к кардиологу или терапевту, сдайте липидограмму.',
  },
  neck: {
    low: 'Разминка для шеи и плеч каждый час.',
    medium: 'Организуйте рабочее место, добавьте растяжку.',
    high: 'Обратитесь к неврологу, проверьте осанку.',
  },
  wrists: {
    low: 'Делайте перерывы при работе с мышью и клавиатурой.',
    medium: 'Смените позу, добавьте эргономику рабочего места.',
    high: 'Обратитесь к неврологу или ортопеду, проверьте туннельный синдром.',
  },
  feet: {
    low: 'Подберите удобную обувь, делайте разминку стоп.',
    medium: 'Пересмотрите вес, добавьте ходьбу и упражнения для стоп.',
    high: 'Обратитесь к ортопеду, проверьте плоскостопие и фасциит.',
  },
};