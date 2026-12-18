// src/data/questions.ts

// id категорий совпадают с id категорий в zones.ts (FACTOR_CATEGORIES)
export type CategoryId =
  | 'anthropometry'
  | 'dopamine_loops'
  | 'secondary_dependencies'
  | 'nutrition';

export interface QuestionOption {
  id: string;
  label: string;
  // какие факторы активируются на главном экране при выборе этого ответа
  activates?: string[];
}

export interface Question {
  id: string;
  text: string;
  options: QuestionOption[];
  // показывать вопрос только если answers[dependsOn.questionId] входит в optionIds
  dependsOn?: { questionId: string; optionIds: string[] };
}

export interface QuestionBlock {
  id: string;
  title: string;
  categoryId: CategoryId;
  questions: Question[];
}

const ANY_FREQ = ['never', 'sometimes', 'often', 'always'] as const;

const freqOptions = (
  prefix: string,
  activatesFor: { often?: string[]; always?: string[] } = {},
): QuestionOption[] => [
  { id: `${prefix}-never`,   label: 'Никогда' },
  { id: `${prefix}-sometimes`, label: 'Иногда' },
  { id: `${prefix}-often`,   label: 'Часто',     activates: activatesFor.often },
  { id: `${prefix}-always`,  label: 'Постоянно', activates: activatesFor.always },
];

export const QUESTION_BLOCKS: QuestionBlock[] = [
  {
    id: 'block-0',
    title: 'АНТРОПОМЕТРИКА',
    categoryId: 'anthropometry',
    questions: [
      {
        id: 'height',
        text: 'Ваш рост?',
        options: [
          { id: 'height-lt160', label: '< 160 см' },
          { id: 'height-160-170', label: '160–170 см' },
          { id: 'height-170-180', label: '170–180 см' },
          { id: 'height-180-190', label: '180–190 см' },
          { id: 'height-gt190', label: '> 190 см' },
        ],
      },
      {
        id: 'weight',
        text: 'Ваш вес?',
        options: [
          { id: 'weight-lt50', label: '< 50 кг' },
          { id: 'weight-50-65', label: '50–65 кг' },
          { id: 'weight-65-80', label: '65–80 кг' },
          { id: 'weight-80-95', label: '80–95 кг', activates: ['overweight'] },
          { id: 'weight-gt95', label: '> 95 кг', activates: ['overweight'] },
        ],
      },
      {
        id: 'body_type',
        text: 'Тип телосложения?',
        options: [
          { id: 'body-ecto', label: 'Эктоморф (тонкий, узкий)' },
          { id: 'body-meso', label: 'Мезоморф (спортивный)' },
          { id: 'body-endo', label: 'Эндоморф (полный)', activates: ['overweight'] },
          { id: 'body-unknown', label: 'Не знаю' },
        ],
      },
    ],
  },
  {
    id: 'block-1',
    title: 'ДОФАМИНОВЫЕ ПЕТЛИ',
    categoryId: 'dopamine_loops',
    questions: [
      {
        id: 'smoking',
        text: 'Курите?',
        options: [
          { id: 'smoking-no', label: 'Нет' },
          { id: 'smoking-yes', label: 'Да', activates: ['smoking'] },
          { id: 'smoking-quit', label: 'Бросил', activates: ['smoking'] },
        ],
      },
      {
        id: 'vaping',
        text: 'Парите (вейп)?',
        options: [
          { id: 'vaping-no', label: 'Нет' },
          { id: 'vaping-yes', label: 'Да', activates: ['vaping'] },
          { id: 'vaping-quit', label: 'Бросил', activates: ['vaping'] },
        ],
      },
      {
        id: 'passive_smoke',
        text: 'Присутствует ли пассивное курение?',
        options: [
          { id: 'passive-no', label: 'Нет' },
          { id: 'passive-yes', label: 'Да', activates: ['smoking'] },
        ],
      },
      {
        id: 'smoking_age',
        text: 'Общий стаж курения?',
        dependsOn: { questionId: 'smoking', optionIds: ['smoking-yes', 'smoking-quit'] },
        options: [
          { id: 'smoking-age-lt1', label: '< 1 года' },
          { id: 'smoking-age-1-5', label: '1–5 лет' },
          { id: 'smoking-age-5-10', label: '5–10 лет' },
          { id: 'smoking-age-10p', label: '10+ лет' },
        ],
      },
      {
        id: 'alcohol',
        text: 'Как часто употребляете алкоголь?',
        options: [
          { id: 'alcohol-never', label: 'Никогда' },
          { id: 'alcohol-rare', label: 'Редко' },
          { id: 'alcohol-weekend', label: 'По выходным', activates: ['alcohol'] },
          { id: 'alcohol-weekly', label: 'Несколько раз в неделю', activates: ['alcohol'] },
          { id: 'alcohol-daily', label: 'Ежедневно', activates: ['alcohol'] },
        ],
      },
      {
        id: 'alcohol_age',
        text: 'Стаж употребления алкоголя?',
        dependsOn: {
          questionId: 'alcohol',
          optionIds: ['alcohol-rare', 'alcohol-weekend', 'alcohol-weekly', 'alcohol-daily'],
        },
        options: [
          { id: 'alcohol-age-lt1', label: '< 1 года' },
          { id: 'alcohol-age-1-5', label: '1–5 лет' },
          { id: 'alcohol-age-5-10', label: '5–10 лет' },
          { id: 'alcohol-age-10p', label: '10+ лет' },
        ],
      },
      {
        id: 'drugs',
        text: 'Употребляли ли вы наркотики?',
        options: [
          { id: 'drugs-never', label: 'Никогда' },
          { id: 'drugs-tried', label: 'Пробовал' },
          { id: 'drugs-regular', label: 'Регулярно', activates: ['drugs'] },
          { id: 'drugs-quit', label: 'Бросил', activates: ['drugs'] },
        ],
      },
      {
        id: 'drugs_age',
        text: 'Стаж употребления наркотиков?',
        dependsOn: {
          questionId: 'drugs',
          optionIds: ['drugs-tried', 'drugs-regular', 'drugs-quit'],
        },
        options: [
          { id: 'drugs-age-lt1', label: '< 1 года' },
          { id: 'drugs-age-1-5', label: '1–5 лет' },
          { id: 'drugs-age-5p', label: '5+ лет' },
        ],
      },
      {
        id: 'ejaculation',
        text: 'Сколько раз в неделю происходит эякуляция?',
        options: [
          { id: 'ejac-lt1', label: '< 1 раза' },
          { id: 'ejac-1-2', label: '1–2 раза' },
          { id: 'ejac-3-4', label: '3–4 раза' },
          { id: 'ejac-5p', label: '5+ раз' },
          { id: 'ejac-unknown', label: 'Не считаю' },
        ],
      },
      {
        id: 'porn',
        text: 'Используете ли порнографию для достижения эякуляции?',
        options: [
          { id: 'porn-no', label: 'Нет' },
          { id: 'porn-rare', label: 'Редко' },
          { id: 'porn-often', label: 'Часто' },
          { id: 'porn-daily', label: 'Ежедневно' },
        ],
      },
    ],
  },
  {
    id: 'block-2',
    title: 'ВТОРИЧНЫЕ ЗАВИСИМОСТИ',
    categoryId: 'secondary_dependencies',
    questions: [
      {
        id: 'coffee',
        text: 'Сколько раз в день употребляете кофе?',
        options: [
          { id: 'coffee-0', label: '0' },
          { id: 'coffee-1', label: '1' },
          { id: 'coffee-2-3', label: '2–3', activates: ['caffeine'] },
          { id: 'coffee-4p', label: '4+', activates: ['caffeine'] },
        ],
      },
      {
        id: 'coffee_type',
        text: 'Какой кофе предпочитаете?',
        dependsOn: { questionId: 'coffee', optionIds: ['coffee-1', 'coffee-2-3', 'coffee-4p'] },
        options: [
          { id: 'coffee-type-instant', label: 'Растворимый' },
          { id: 'coffee-type-ground', label: 'Молотый' },
        ],
      },
      {
        id: 'tea',
        text: 'Сколько раз в день употребляете чай?',
        options: [
          { id: 'tea-0', label: '0' },
          { id: 'tea-1', label: '1' },
          { id: 'tea-2-3', label: '2–3', activates: ['caffeine'] },
          { id: 'tea-4p', label: '4+', activates: ['caffeine'] },
        ],
      },
      {
        id: 'tea_type',
        text: 'Какой чай предпочитаете?',
        dependsOn: { questionId: 'tea', optionIds: ['tea-1', 'tea-2-3', 'tea-4p'] },
        options: [
          { id: 'tea-type-bagged', label: 'Пакетированный' },
          { id: 'tea-type-loose', label: 'Рассыпной' },
        ],
      },
      {
        id: 'semi_products',
        text: 'Часто ли употребляете полуфабрикаты?',
        options: freqOptions('semi', {
          often: ['processed_food'],
          always: ['processed_food'],
        }),
      },
      {
        id: 'sausages',
        text: 'Часто ли употребляете колбасные изделия?',
        options: freqOptions('saus', {
          often: ['processed_food'],
          always: ['processed_food'],
        }),
      },
      {
        id: 'chips',
        text: 'Как часто употребляете сухари и чипсы?',
        options: freqOptions('chips', {
          often: ['fast_food'],
          always: ['fast_food'],
        }),
      },
      {
        id: 'soda',
        text: 'Как часто употребляете газировки?',
        options: freqOptions('soda', {
          often: ['sugar'],
          always: ['sugar'],
        }),
      },
      {
        id: 'sweets',
        text: 'Как часто употребляете сладкое?',
        options: freqOptions('sweets', {
          often: ['sugar'],
          always: ['sugar'],
        }),
      },
      {
        id: 'energy',
        text: 'Как часто употребляете энергетики?',
        options: [
          { id: 'energy-no', label: 'Нет' },
          { id: 'energy-rare', label: 'Редко' },
          { id: 'energy-often', label: 'Часто', activates: ['energy_drinks'] },
          { id: 'energy-daily', label: 'Ежедневно', activates: ['energy_drinks'] },
        ],
      },
    ],
  },
  {
    id: 'block-3',
    title: 'ПРАВИЛЬНОЕ ПИТАНИЕ',
    categoryId: 'nutrition',
    questions: [
      {
        id: 'fiber',
        text: 'Сколько порций овощей и фруктов в день?',
        options: [
          { id: 'fiber-lt1', label: '< 1', activates: ['low_fiber'] },
          { id: 'fiber-1-2', label: '1–2', activates: ['low_fiber'] },
          { id: 'fiber-2-3', label: '2–3' },
          { id: 'fiber-3p', label: '3+' },
        ],
      },
      {
        id: 'protein',
        text: 'Сколько порций белка (мясо/рыба/яйца/бобовые) в день?',
        options: [
          { id: 'protein-lt1', label: '< 1' },
          { id: 'protein-1-2', label: '1–2' },
          { id: 'protein-2-3', label: '2–3' },
          { id: 'protein-3p', label: '3+' },
        ],
      },
      {
        id: 'water',
        text: 'Сколько стаканов воды выпиваете в день?',
        options: [
          { id: 'water-lt4', label: '< 4', activates: ['dehydration'] },
          { id: 'water-4-6', label: '4–6' },
          { id: 'water-6-8', label: '6–8' },
          { id: 'water-8p', label: '8+' },
        ],
      },
      {
        id: 'red_meat',
        text: 'Сколько раз в неделю употребляете красное мясо?',
        options: [
          { id: 'red-meat-lt1', label: '< 1' },
          { id: 'red-meat-1-2', label: '1–2' },
          { id: 'red-meat-3-4', label: '3–4', activates: ['red_meat'] },
          { id: 'red-meat-5p', label: '5+', activates: ['red_meat'] },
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
        id: 'sun',
        text: 'Как часто бываете на солнце в светлое время суток?',
        options: [
          { id: 'sun-rare', label: 'Редко', activates: ['low_sun'] },
          { id: 'sun-sometimes', label: 'Иногда' },
          { id: 'sun-often', label: 'Часто' },
        ],
      },
      {
        id: 'screen_time',
        text: 'Сколько часов в день проводите за экраном?',
        options: [
          { id: 'screen-lt2', label: '< 2' },
          { id: 'screen-2-4', label: '2–4' },
          { id: 'screen-4-6', label: '4–6', activates: ['screen_time'] },
          { id: 'screen-6p', label: '6+', activates: ['screen_time'] },
        ],
      },
      {
        id: 'vitamins',
        text: 'Принимаете ли витамины?',
        options: [
          { id: 'vit-no', label: 'Нет' },
          { id: 'vit-sometimes', label: 'Иногда' },
          { id: 'vit-regular', label: 'Регулярно' },
        ],
      },
    ],
  },
];

// вопрос считается отвеченным, если для него есть запись в answers
export const isQuestionAnswered = (
  questionId: string,
  answers: Record<string, string>,
): boolean => answers[questionId] !== undefined;

// показываем отвеченные + первый неотвеченный (с учётом dependsOn).
// условные вопросы с невыполненным условием пропускаются.
export function getVisibleQuestions(
  block: QuestionBlock,
  answers: Record<string, string>,
): Question[] {
  const result: Question[] = [];
  let foundUnanswered = false;

  for (const q of block.questions) {
    const depOk =
      !q.dependsOn ||
      q.dependsOn.optionIds.includes(answers[q.dependsOn.questionId] ?? '');
    if (!depOk) continue;

    const isAnswered = answers[q.id] !== undefined;
    if (isAnswered) {
      // уже отвеченный — показываем всегда, даже после первого неотвеченного
      result.push(q);
    } else if (!foundUnanswered) {
      // первый неотвеченный — показываем и помечаем, что дальше не отвеченные не идут
      result.push(q);
      foundUnanswered = true;
    }
  }

  return result;
}

// блок заполнен, если все видимые вопросы (с учётом dependsOn) отвечены
export function isBlockFilled(
  block: QuestionBlock,
  answers: Record<string, string>,
): boolean {
  for (const q of block.questions) {
    const depOk =
      !q.dependsOn ||
      q.dependsOn.optionIds.includes(answers[q.dependsOn.questionId] ?? '');
    if (!depOk) continue;
    if (answers[q.id] === undefined) return false;
  }
  return true;
}

// id факторов, которые активируются выбором optionId у вопроса questionId
export function getActivatedFactors(
  questionId: string,
  optionId: string,
): string[] {
  for (const block of QUESTION_BLOCKS) {
    for (const q of block.questions) {
      if (q.id !== questionId) continue;
      const opt = q.options.find((o) => o.id === optionId);
      return opt?.activates ?? [];
    }
  }
  return [];
}

// все факторы, активируемые текущими ответами (для пересчёта при смене ответа)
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

// прогресс блока — сколько видимых вопросов отвечено из скольких
export function getBlockProgress(
  block: QuestionBlock,
  answers: Record<string, string>,
): { answered: number; total: number } {
  let answered = 0;
  let total = 0;
  for (const q of block.questions) {
    const depOk =
      !q.dependsOn ||
      q.dependsOn.optionIds.includes(answers[q.dependsOn.questionId] ?? '');
    if (!depOk) continue;
    total += 1;
    if (answers[q.id] !== undefined) answered += 1;
  }
  return { answered, total };
}