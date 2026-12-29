// src/components/QuestionScreen.tsx

import {
  useEffect,
  useId,
  useState,
} from 'react';

import {
  Activity,
  Sun,
  Moon,
  Monitor,
  ArrowLeft,
  Check,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import { useStore } from '../store/useStore';

import {
  QUESTION_BLOCKS,
  isBlockFilled,
  getBlockProgress,
} from '../data/questions';

import {
  MobileNav,
  type MobileNavItem,
} from './MobileNav';

import { useMediaQuery } from '../hooks/useMediaQuery';

import styles from './QuestionScreen.module.css';

// =========================================================
// CONSTANTS
// =========================================================

const MOBILE_LAYOUT_QUERY = '(max-width: 900px)';

// =========================================================
// COMPONENT
// =========================================================

export const QuestionScreen = () => {
  // =======================================================
  // STORE
  // =======================================================

  const answers = useStore((state) => state.answers);

  const selectedBlockId = useStore(
    (state) => state.selectedBlockId,
  );

  const setAnswer = useStore(
    (state) => state.setAnswer,
  );

  const clearAllAnswers = useStore(
    (state) => state.clearAllAnswers,
  );

  const selectBlock = useStore(
    (state) => state.selectBlock,
  );

  const backToBlocks = useStore(
    (state) => state.backToBlocks,
  );

  const goToMain = useStore(
    (state) => state.goToMain,
  );

  const themeMode = useStore(
    (state) => state.themeMode,
  );

  const cycleThemeMode = useStore(
    (state) => state.cycleThemeMode,
  );

  // =======================================================
  // RESPONSIVE LAYOUT
  // =======================================================

  const isMobile = useMediaQuery(
    MOBILE_LAYOUT_QUERY,
  );

  // =======================================================
  // ACCESSIBILITY IDS
  // =======================================================

  const progressLabelId = useId();
  const questionGroupId = useId();

  // =======================================================
  // THEME
  // =======================================================

  const ThemeIcon =
    themeMode === 'light'
      ? Sun
      : themeMode === 'dark'
        ? Moon
        : Monitor;

  const themeTooltip =
    themeMode === 'light'
      ? 'Тема: Светлая'
      : themeMode === 'dark'
        ? 'Тема: Тёмная'
        : 'Тема: Системная';

  // =======================================================
  // GENERAL PROGRESS
  // =======================================================

  const hasAnyAnswers =
    Object.keys(answers).length > 0;

  const canAnalyze = QUESTION_BLOCKS.some(
    (block) => isBlockFilled(block, answers),
  );

  // =======================================================
  // SELECTED BLOCK
  // =======================================================

  const selectedBlock = selectedBlockId
    ? QUESTION_BLOCKS.find(
        (block) => block.id === selectedBlockId,
      ) ?? null
    : null;

  const selectedBlockIndex = selectedBlock
    ? QUESTION_BLOCKS.findIndex(
        (block) => block.id === selectedBlock.id,
      )
    : -1;

  const selectedBlockFilled = selectedBlock
    ? isBlockFilled(selectedBlock, answers)
    : false;

  // =======================================================
  // CURRENT QUESTION
  // =======================================================

  const [currentIndex, setCurrentIndex] = useState(0);

  // При выборе блока открываем первый вопрос,
  // на который ещё не был дан ответ.

  useEffect(() => {
    if (!selectedBlockId) {
      setCurrentIndex(0);
      return;
    }

    const block = QUESTION_BLOCKS.find(
      (item) => item.id === selectedBlockId,
    );

    if (!block) {
      setCurrentIndex(0);
      return;
    }

    const currentAnswers =
      useStore.getState().answers;

    const firstUnanswered = block.questions.findIndex(
      (question) =>
        currentAnswers[question.id] === undefined,
    );

    setCurrentIndex(
      firstUnanswered === -1
        ? 0
        : firstUnanswered,
    );
  }, [selectedBlockId]);

  // Защита индекса при изменении выбранного блока.

  useEffect(() => {
    if (!selectedBlock) {
      setCurrentIndex(0);
      return;
    }

    const length = selectedBlock.questions.length;

    if (length === 0) {
      setCurrentIndex(0);
      return;
    }

    if (currentIndex < 0) {
      setCurrentIndex(0);
      return;
    }

    if (currentIndex >= length) {
      setCurrentIndex(length - 1);
    }
  }, [selectedBlock, currentIndex]);

  const totalQuestions =
    selectedBlock?.questions.length ?? 0;

  const currentQuestion = selectedBlock
    ? selectedBlock.questions[currentIndex] ?? null
    : null;

  const currentAnswer = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;

  const currentAnswered =
    currentAnswer !== undefined;

  const isFirst = currentIndex === 0;

  const isLast =
    totalQuestions > 0 &&
    currentIndex === totalQuestions - 1;

  const answeredCount = selectedBlock
    ? selectedBlock.questions.filter(
        (question) =>
          answers[question.id] !== undefined,
      ).length
    : 0;

  // =======================================================
  // NAVIGATION BETWEEN QUESTIONS
  // =======================================================

  const goPrev = () => {
    if (isFirst) {
      return;
    }

    setCurrentIndex((index) =>
      Math.max(0, index - 1),
    );
  };

  const goNext = () => {
    if (isLast || !currentAnswered) {
      return;
    }

    setCurrentIndex((index) =>
      Math.min(totalQuestions - 1, index + 1),
    );
  };

  // =======================================================
  // ANSWER SELECTION
  // =======================================================

  const handleSelectOption = (
    optionId: string,
  ) => {
    if (!currentQuestion) {
      return;
    }

    const wasAnswered =
      answers[currentQuestion.id] !== undefined;

    setAnswer(
      currentQuestion.id,
      optionId,
    );

    // После первого ответа автоматически
    // переходим к следующему вопросу.
    //
    // При изменении уже выбранного ответа
    // остаёмся на текущем вопросе.

    if (!wasAnswered && !isLast) {
      setCurrentIndex((index) =>
        Math.min(totalQuestions - 1, index + 1),
      );
    }
  };

  // =======================================================
  // MOBILE NAVIGATION
  // =======================================================

  const mobileNavItems: MobileNavItem[] = [
    {
      id: 'analyze',
      icon: Activity,
      label: 'Анализ',
      onClick: goToMain,
    },
    {
      id: 'theme',
      icon: ThemeIcon,
      label: 'Тема',
      onClick: cycleThemeMode,
    },
  ];

  // =======================================================
  // DYNAMIC MOBILE SPACING
  // =======================================================

  const mobileScreenStyle = isMobile
    ? {
        paddingTop:
          'max(1rem, env(safe-area-inset-top, 0px))',

        paddingRight:
          'max(0.875rem, env(safe-area-inset-right, 0px))',

        paddingBottom:
          'calc(5.5rem + env(safe-area-inset-bottom, 0px))',

        paddingLeft:
          'max(0.875rem, env(safe-area-inset-left, 0px))',
      }
    : undefined;

  // =======================================================
  // PROGRESS PERCENTAGE
  // =======================================================

  const progressPercentage =
    totalQuestions > 0
      ? (answeredCount / totalQuestions) * 100
      : 0;

  // =======================================================
  // RENDER
  // =======================================================

  return (
    <>
      {/* ================================================
          DESKTOP NAVIGATION
          ================================================ */}

      {!isMobile && (
        <div
          className={styles.navPanel}
          data-panel="true"
        >
          <div className={styles.iconColumn}>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={goToMain}
              aria-label="Перейти к анализу"
            >
              <Activity size="1.375rem" />

              <span className={styles.tooltip}>
                К анализу
              </span>
            </button>

            <button
              type="button"
              className={styles.iconBtn}
              onClick={cycleThemeMode}
              aria-label={themeTooltip}
            >
              <ThemeIcon size="1.375rem" />

              <span className={styles.tooltip}>
                {themeTooltip}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================
          MOBILE NAVIGATION
          ================================================ */}

      {isMobile && (
        <MobileNav items={mobileNavItems} />
      )}

      {/* ================================================
          MAIN QUESTION SCREEN
          ================================================ */}

      <main
        className={styles.questionScreen}
        style={mobileScreenStyle}
      >
        {/* ============================================
            BLOCK SELECTION SCREEN
            ============================================ */}

        {!selectedBlock ? (
          <section className={styles.choiceScreen}>
            {/* HEADER */}

            <header className={styles.header}>
              <div className={styles.titleRow}>
                <h1 className={styles.title}>
                  АНТРОСТАТУС
                </h1>
              </div>

              <p className={styles.subtitle}>
                Выберите блок вопросов, чтобы оценить
                риски для здоровья
              </p>
            </header>

            {/* QUESTION BLOCKS */}

            <div className={styles.blockCards}>
              {QUESTION_BLOCKS.map(
                (block, index) => {
                  const {
                    answered,
                    total,
                  } = getBlockProgress(
                    block,
                    answers,
                  );

                  const filled = isBlockFilled(
                    block,
                    answers,
                  );

                  const Icon = block.icon;

                  const descriptionId =
                    `block-description-${block.id}`;

                  return (
                    <button
                      key={block.id}
                      type="button"
                      className={[
                        styles.blockCard,
                        filled
                          ? styles.blockCardFilled
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() =>
                        selectBlock(block.id)
                      }
                      aria-describedby={descriptionId}
                    >
                      {/* CARD HEADER */}

                      <div className={styles.blockCardHeader}>
                        <span
                          className={styles.blockCardIcon}
                          aria-hidden="true"
                        >
                          <Icon size="1.5rem" />
                        </span>

                        {filled && (
                          <span
                            className={styles.blockCardDone}
                            aria-label="Блок заполнен"
                          >
                            <Check size="1rem" />
                          </span>
                        )}
                      </div>

                      {/* CARD TITLE */}

                      <div
                        className={styles.blockCardTitle}
                      >
                        <span
                          style={{
                            color: 'var(--accent-cyan)',
                            marginRight: '0.375rem',
                            fontFamily:
                              "'Share Tech Mono', monospace",
                          }}
                        >
                          {index}
                        </span>

                        {block.title}
                      </div>

                      {/* CARD DESCRIPTION */}

                      <div
                        id={descriptionId}
                        className={styles.blockCardDesc}
                      >
                        {block.description}
                      </div>

                      {/* CARD FOOTER */}

                      <div
                        className={styles.blockCardFooter}
                      >
                        <span
                          className={styles.blockCardProgress}
                        >
                          {answered}/{total}
                        </span>

                        <span
                          className={styles.blockCardEnter}
                        >
                          ВОЙТИ →
                        </span>
                      </div>
                    </button>
                  );
                },
              )}
            </div>

            {/* GENERAL ACTIONS */}

            {(hasAnyAnswers || canAnalyze) && (
              <div className={styles.footer}>
                {hasAnyAnswers && (
                  <button
                    type="button"
                    className={styles.resetBtn}
                    onClick={clearAllAnswers}
                  >
                    <RotateCcw size="0.875rem" />

                    СБРОСИТЬ ВСЕ ОТВЕТЫ
                  </button>
                )}

                {canAnalyze && (
                  <button
                    type="button"
                    className={styles.analyzeBtn}
                    onClick={goToMain}
                  >
                    АНАЛИЗ
                  </button>
                )}
              </div>
            )}
          </section>
        ) : (
          /* ============================================
             SELECTED BLOCK SCREEN
             ============================================ */

          <section className={styles.blockScreen}>
            {/* BLOCK HEADER */}

            <header className={styles.header}>
              <h1 className={styles.title}>
                {selectedBlockIndex >= 0
                  ? `${selectedBlockIndex}. `
                  : ''}
                {selectedBlock.title}
              </h1>

              <p className={styles.subtitle}>
                {selectedBlock.description}
              </p>
            </header>

            {/* ========================================
                PROGRESS
                ======================================== */}

            <div
              className={styles.progressRow}
              aria-labelledby={progressLabelId}
            >
              <div
                className={styles.progressMeta}
              >
                <span
                  id={progressLabelId}
                  className={styles.progressLabel}
                >
                  ВОПРОС
                </span>

                <span className={styles.progressCount}>
                  {currentIndex + 1} / {totalQuestions}
                </span>

                <span
                  className={styles.progressAnswered}
                  aria-live="polite"
                >
                  отвечено {answeredCount} из {totalQuestions}
                </span>
              </div>

              <div
                className={styles.progressBar}
                role="progressbar"
                aria-label="Прогресс заполнения блока"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(
                  progressPercentage,
                )}
              >
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${progressPercentage}%`,
                  }}
                />
              </div>
            </div>

            {/* ========================================
                CURRENT QUESTION
                ======================================== */}

            {currentQuestion && (
              <section
                key={currentQuestion.id}
                className={styles.questionCard}
                aria-labelledby={questionGroupId}
              >
                <div
                  className={styles.questionNumber}
                >
                  Вопрос {currentIndex + 1}
                </div>

                <div
                  id={questionGroupId}
                  className={styles.questionText}
                >
                  {currentQuestion.text}
                </div>

                {/* ANSWER OPTIONS */}

                <div
                  className={styles.options}
                  role="group"
                  aria-label="Варианты ответа"
                >
                  {currentQuestion.options.map(
                    (option) => {
                      const isSelected =
                        currentAnswer === option.id;

                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={[
                            styles.option,
                            isSelected
                              ? styles.optionSelected
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          onClick={() =>
                            handleSelectOption(option.id)
                          }
                          aria-pressed={isSelected}
                        >
                          <span
                            className={styles.optionMarker}
                            aria-hidden="true"
                          >
                            {isSelected && (
                              <Check
                                size="0.75rem"
                                strokeWidth={3}
                              />
                            )}
                          </span>

                          <span
                            className={styles.optionLabel}
                          >
                            {option.label}
                          </span>
                        </button>
                      );
                    },
                  )}
                </div>
              </section>
            )}

            {/* ========================================
                QUESTION NAVIGATION
                ======================================== */}

            <div className={styles.navRow}>
              <button
                type="button"
                className={styles.navBtn}
                onClick={goPrev}
                disabled={isFirst}
                aria-label="Предыдущий вопрос"
              >
                <ChevronLeft size="1rem" />

                Назад
              </button>

              <button
                type="button"
                className={styles.navBtn}
                onClick={goNext}
                disabled={
                  isLast || !currentAnswered
                }
                aria-label="Следующий вопрос"
              >
                Далее

                <ChevronRight size="1rem" />
              </button>
            </div>

            {/* ========================================
                FOOTER ACTIONS
                ======================================== */}

            <div className={styles.footer}>
              {selectedBlockFilled ? (
                <button
                  type="button"
                  className={styles.analyzeBtn}
                  onClick={backToBlocks}
                >
                  ДАЛЕЕ →
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={backToBlocks}
                >
                  <ArrowLeft size="0.875rem" />

                  К БЛОКАМ
                </button>
              )}
            </div>
          </section>
        )}
      </main>
    </>
  );
};