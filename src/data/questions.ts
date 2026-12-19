// src/data/questions.ts
import { Brain, Coffee, Utensils, type LucideIcon } from 'lucide-react';

// id категории совпадает с FactorCategoryId в zones.ts
export type CategoryId = 'risks';

export interface QuestionOption {
  id: string;
  label: string;
  // какие факторы активируются на главном при выборе этого ответа
  activates?: string[];
}

export interface Question {
  id: string;
  text: string;
  options: QuestionOption[];
}

export interface QuestionBlock {
  id: string;
  title: string;
  description: string;
  categoryId: CategoryId;
  icon: LucideIcon;
  questions: Question[];
}

export const QUESTION_BLOCKS: QuestionBlock[] = [
  {
    id: 'block-dopamine',
    title: 'ДОФАМИНОВЫЕ ПЕТЛИ',
    description: 'Никотин, алкоголь, вещества, стресс и сон — то, что сажает дофамин сильнее всего.',
    categoryId: 'risks',
    icon: Brain,
    questions: [
      {
        id: 'nicotine',
        text: 'Что из никотинового вы используете?',
        options: [
          { id: 'nicotine-none', label: 'Ничего' },
          { id: 'nicotine-cig', label: 'Сигареты', activates: ['smoking'] },
          { id: 'nicotine-vape', label: 'Вейп / снюс / кальян', activates: ['vaping'] },
          { id: 'nicotine-both', label: 'И то, и другое', activates: ['smoking', 'vaping'] },
        ],
      },
      {
        id: 'alcohol',
        text: 'Как часто вы пьёте алкоголь?',
        options: [
          { id: 'alcohol-never', label: 'Никогда' },
          { id: 'alcohol-rare', label: 'Редко (по праздникам)' },
          { id: 'alcohol-weekly', label: 'По выходным', activates: ['alcohol'] },
          { id: 'alcohol-daily', label: 'Почти каждый день', activates: ['alcohol'] },
        ],
      },
      {
        id: 'drugs',
        text: 'Был ли у вас опыт с наркотиками или сильнодействующими препаратами?',
        options: [
          { id: 'drugs-never', label: 'Никогда' },
          { id: 'drugs-tried', label: 'Пробовал один раз' },
          { id: 'drugs-regular', label: 'Регулярно', activates: ['drugs'] },
          { id: 'drugs-quit', label: 'Бросил, но опыт был', activates: ['drugs'] },
        ],
      },
      {
        id: 'stress',
        text: 'Как часто вы нервничаете или чувствуете выгорание?',
        options: [
          { id: 'stress-rare', label: 'Редко' },
          { id: 'stress-sometimes', label: 'Иногда' },
          { id: 'stress-often', label: 'Часто', activates: ['stress'] },
          { id: 'stress-always', label: 'Постоянно', activates: ['stress'] },
        ],
      },
      {
        id: 'sleep',
        text: 'Сколько часов вы спите в сутки?',
        options: [
          { id: 'sleep-7p', label: '7 и больше' },
          { id: 'sleep-6-7', label: '6–7', activates: ['sleep'] },
          { id: 'sleep-5-6', label: '5–6', activates: ['sleep'] },
          { id: 'sleep-lt5', label: 'Меньше 5', activates: ['sleep'] },
        ],
      },
    ],
  },
  {
    id: 'block-secondary',
    title: 'ВТОРИЧНЫЕ ЗАВИСИМОСТИ',
    description: 'Кофеин, сахар, быстрая еда и соль — привычки, которые бьют тихо, но постоянно.',
    categoryId: 'risks',
    icon: Coffee,
    questions: [
      {
        id: 'caffeine',
        text: 'Сколько чашек кофе и чая у вас в день?',
        options: [
          { id: 'caffeine-0', label: 'Ни одной' },
          { id: 'caffeine-1', label: '1' },
          { id: 'caffeine-2-3', label: '2–3', activates: ['caffeine'] },
          { id: 'caffeine-4p', label: '4 и больше', activates: ['caffeine'] },
        ],
      },
      {
        id: 'energy',
        text: 'Как часто вы пьёте энергетики?',
        options: [
          { id: 'energy-never', label: 'Никогда' },
          { id: 'energy-rare', label: 'Редко' },
          { id: 'energy-often', label: 'Часто', activates: ['energy_drinks'] },
          { id: 'energy-daily', label: 'Ежедневно', activates: ['energy_drinks'] },
        ],
      },
      {
        id: 'sugar',
        text: 'Сколько сладкого в вашем рационе?',
        options: [
          { id: 'sugar-min', label: 'Минимум' },
          { id: 'sugar-moderate', label: 'Умеренно' },
          { id: 'sugar-many', label: 'Много', activates: ['sugar'] },
          { id: 'sugar-always', label: 'Постоянно', activates: ['sugar'] },
        ],
      },
      {
        id: 'junk',
        text: 'Как часто фастфуд, чипсы и полуфабрикаты?',
        options: [
          { id: 'junk-rare', label: 'Редко' },
          { id: 'junk-sometimes', label: 'Иногда' },
          { id: 'junk-often', label: 'Часто', activates: ['fast_food', 'processed_food'] },
          { id: 'junk-always', label: 'Постоянно', activates: ['fast_food', 'processed_food', 'sugar'] },
        ],
      },
      {
        id: 'salt',
        text: 'Досаливаете ли пищу?',
        options: [
          { id: 'salt-no', label: 'Нет' },
          { id: 'salt-sometimes', label: 'Иногда' },
          { id: 'salt-often', label: 'Часто', activates: ['salt'] },
        ],
      },
      {
        id: 'digital',
        text: 'Как часто вы смотрите порно / занимаетесь цифровым онанизмом?',
        options: [
          { id: 'digital-none', label: 'Никогда' },
          { id: 'digital-rare', label: 'Редко' },
          {
            id: 'digital-often',
            label: 'Часто',
            activates: ['screen_time', 'sleep', 'stress', 'dehydration', 'sedentary'],
          },
          {
            id: 'digital-daily',
            label: 'Ежедневно',
            activates: ['screen_time', 'sleep', 'stress', 'dehydration', 'sedentary'],
          },
        ],
      },
    ],
  },
  {
    id: 'block-nutrition',
    title: 'ПИТАНИЕ И ТЕЛО',
    description: 'Вода, клетчатка, движение, вес, хронические диагнозы.',
    categoryId: 'risks',
    icon: Utensils,
    questions: [
      {
        id: 'water',
        text: 'Сколько воды вы пьёте в день?',
        options: [
          { id: 'water-low', label: 'Мало (< 1 л)', activates: ['dehydration'] },
          { id: 'water-normal', label: '1–2 л' },
          { id: 'water-many', label: '2 л и больше' },
        ],
      },
      {
        id: 'fiber',
        text: 'Сколько овощей и фруктов в день?',
        options: [
          { id: 'fiber-low', label: 'Мало (меньше 2 порций)', activates: ['low_fiber'] },
          { id: 'fiber-mid', label: 'Средне (2–3 порции)' },
          { id: 'fiber-many', label: 'Много (3+ порции)' },
        ],
      },
      {
        id: 'red_meat',
        text: 'Как часто вы едите красное мясо?',
        options: [
          { id: 'red-meat-rare', label: 'Редко' },
          { id: 'red-meat-1-2', label: '1–2 раза в неделю' },
          { id: 'red-meat-3-4', label: '3–4 раза в неделю', activates: ['red_meat'] },
          { id: 'red-meat-daily', label: 'Почти каждый день', activates: ['red_meat'] },
        ],
      },
      {
        id: 'sun',
        text: 'Как часто бываете на солнце?',
        options: [
          { id: 'sun-rare', label: 'Редко', activates: ['low_sun'] },
          { id: 'sun-sometimes', label: 'Иногда' },
          { id: 'sun-often', label: 'Часто' },
        ],
      },
      {
        id: 'screen',
        text: 'Сколько часов в день за экраном?',
        options: [
          { id: 'screen-lt2', label: '< 2' },
          { id: 'screen-2-4', label: '2–4' },
          { id: 'screen-4-6', label: '4–6', activates: ['screen_time'] },
          { id: 'screen-6p', label: '6+', activates: ['screen_time'] },
        ],
      },
      {
        id: 'activity',
        text: 'Насколько вы активны физически?',
        options: [
          { id: 'activity-high', label: 'Активно (спорт 3+ раз в неделю)' },
          { id: 'activity-mid', label: 'Умеренно' },
          { id: 'activity-low', label: 'Мало двигаюсь', activates: ['sedentary'] },
          { id: 'activity-zero', label: 'Почти не двигаюсь', activates: ['sedentary'] },
        ],
      },
      {
        id: 'weight',
        text: 'Ваше телосложение?',
        options: [
          { id: 'weight-slim', label: 'Худощавое' },
          { id: 'weight-normal', label: 'Нормальное' },
          { id: 'weight-heavy', label: 'Полноватое', activates: ['overweight'] },
          { id: 'weight-obese', label: 'Тучное', activates: ['overweight'] },
        ],
      },
      {
        id: 'chronic',
        text: 'Есть ли у вас хронические диагнозы?',
        options: [
          { id: 'chronic-none', label: 'Нет' },
          { id: 'chronic-hypertension', label: 'Гипертония', activates: ['hypertension'] },
          { id: 'chronic-diabetes', label: 'Диабет 2 типа', activates: ['diabetes_type2'] },
          { id: 'chronic-cholesterol', label: 'Высокий холестерин', activates: ['high_cholesterol'] },
          { id: 'chronic-thyroid', label: 'Нарушения щитовидной', activates: ['thyroid_disorder'] },
        ],
      },
    ],
  },
];

export const isQuestionAnswered = (
  questionId: string,
  answers: Record<string, string>,
): boolean => answers[questionId] !== undefined;

// показываем отвеченные + первый неотвеченный (последовательное появление)
export function getVisibleQuestions(
  block: QuestionBlock,
  answers: Record<string, string>,
): Question[] {
  const result: Question[] = [];
  let foundUnanswered = false;

  for (const q of block.questions) {
    const isAnswered = answers[q.id] !== undefined;
    if (isAnswered) {
      result.push(q);
    } else if (!foundUnanswered) {
      result.push(q);
      foundUnanswered = true;
    }
  }

  return result;
}

// блок заполнен, если все вопросы отвечены
export function isBlockFilled(
  block: QuestionBlock,
  answers: Record<string, string>,
): boolean {
  return block.questions.every((q) => answers[q.id] !== undefined);
}

// все факторы, активируемые текущими ответами
export function getFactorsFromAnswers(
  answers: Record<string, string>,
): string[] {
  const out: string[] = [];
  for (const block of QUESTION_BLOCKS) {
    for (const q of block.questions) {
      const optId = answers[q.id];
      if (!optId) continue;
      const opt = q.options.find((o) => o.id === optId);
      if (opt?.activates) out.push(...opt.activates);
    }
  }
  return out;
}

// прогресс блока — сколько вопросов отвечено из скольких
export function getBlockProgress(
  block: QuestionBlock,
  answers: Record<string, string>,
): { answered: number; total: number } {
  const total = block.questions.length;
  const answered = block.questions.filter((q) => answers[q.id] !== undefined).length;
  return { answered, total };
}