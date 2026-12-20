// src/components/QuestionScreen.tsx
import { useEffect, useState } from 'react';
import {
  Activity, Sun, Moon, Monitor,
  ArrowLeft, Check, RotateCcw,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  QUESTION_BLOCKS,
  isBlockFilled,
  getBlockProgress,
} from '../data/questions';
import { MobileNav, type MobileNavItem } from './MobileNav';
import { useIsMobile } from '../hooks/useMediaQuery';
import styles from './QuestionScreen.module.css';

export const QuestionScreen = () => {
  const answers = useStore((s) => s.answers);
  const selectedBlockId = useStore((s) => s.selectedBlockId);
  const setAnswer = useStore((s) => s.setAnswer);
  const clearAllAnswers = useStore((s) => s.clearAllAnswers);
  const selectBlock = useStore((s) => s.selectBlock);
  const backToBlocks = useStore((s) => s.backToBlocks);
  const goToMain = useStore((s) => s.goToMain);
  const themeMode = useStore((s) => s.themeMode);
  const cycleThemeMode = useStore((s) => s.cycleThemeMode);

  const isMobile = useIsMobile();

  const ThemeIcon =
    themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor;
  const themeTooltip =
    themeMode === 'light' ? 'Тема: Светлая'
    : themeMode === 'dark' ? 'Тема: Тёмная'
    : 'Тема: Системная';

  const hasAnyAnswers = Object.keys(answers).length > 0;
  const canAnalyze = QUESTION_BLOCKS.some((b) => isBlockFilled(b, answers));
  const selectedBlock = selectedBlockId
    ? QUESTION_BLOCKS.find((b) => b.id === selectedBlockId) ?? null
    : null;

  const selectedBlockIndex = selectedBlock
    ? QUESTION_BLOCKS.findIndex((b) => b.id === selectedBlock.id)
    : -1;
  const selectedBlockFilled = selectedBlock
    ? isBlockFilled(selectedBlock, answers)
    : false;

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!selectedBlockId) {
      setCurrentIndex(0);
      return;
    }
    const block = QUESTION_BLOCKS.find((b) => b.id === selectedBlockId);
    if (!block) {
      setCurrentIndex(0);
      return;
    }
    const currentAnswers = useStore.getState().answers;
    const firstUnanswered = block.questions.findIndex(
      (q) => currentAnswers[q.id] === undefined,
    );
    setCurrentIndex(firstUnanswered === -1 ? 0 : firstUnanswered);
  }, [selectedBlockId]);

  useEffect(() => {
    if (!selectedBlock) return;
    const len = selectedBlock.questions.length;
    if (currentIndex < 0) setCurrentIndex(0);
    else if (currentIndex >= len) setCurrentIndex(Math.max(0, len - 1));
  }, [selectedBlock, currentIndex]);

  const totalQuestions = selectedBlock ? selectedBlock.questions.length : 0;
  const currentQuestion = selectedBlock
    ? selectedBlock.questions[currentIndex] ?? null
    : null;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const currentAnswered = currentAnswer !== undefined;
  const isFirst = currentIndex === 0;
  const isLast = totalQuestions > 0 && currentIndex === totalQuestions - 1;
  const answeredCount = selectedBlock
    ? selectedBlock.questions.filter((q) => answers[q.id] !== undefined).length
    : 0;

  const goPrev = () => {
    if (isFirst) return;
    setCurrentIndex((i) => Math.max(0, i - 1));
  };

  const goNext = () => {
    if (isLast || !currentAnswered) return;
    setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1));
  };

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion) return;
    const wasAnswered = currentQuestion.id in answers;
    setAnswer(currentQuestion.id, optionId);
    if (!wasAnswered && !isLast) {
      setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1));
    }
  };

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

  return (
    <>
      {!isMobile && (
        <div className={styles.navPanel}>
          <div className={styles.iconColumn}>
            <button
              className={styles.iconBtn}
              onClick={goToMain}
              aria-label="К анализу"
            >
              <Activity size="1.375rem" />
              <span className={styles.tooltip}>К анализу</span>
            </button>
            <button
              className={styles.iconBtn}
              onClick={cycleThemeMode}
              aria-label={themeTooltip}
            >
              <ThemeIcon size="1.375rem" />
              <span className={styles.tooltip}>{themeTooltip}</span>
            </button>
          </div>
        </div>
      )}

      {isMobile && <MobileNav items={mobileNavItems} />}

      <div className={styles.questionScreen}>
        {!selectedBlock ? (
          <div className={styles.choiceScreen}>
            <div className={styles.header}>
              <div className={styles.titleRow}>
                <h1 className={styles.title}>АНТРОСТАТУС</h1>
              </div>
              <p className={styles.subtitle}>
                Выберите блок вопросов, чтобы оценить риски для здоровья
              </p>
            </div>

            <div className={styles.blockCards}>
              {QUESTION_BLOCKS.map((block, index) => {
                const { answered, total } = getBlockProgress(block, answers);
                const filled = isBlockFilled(block, answers);
                const Icon = block.icon;
                return (
                  <button
                    key={block.id}
                    className={`${styles.blockCard} ${filled ? styles.blockCardFilled : ''}`}
                    onClick={() => selectBlock(block.id)}
                  >
                    <div className={styles.blockCardHeader}>
                      <span className={styles.blockCardIcon}>
                        <Icon size="1.5rem" />
                      </span>
                      {filled && (
                        <span className={styles.blockCardDone}>
                          <Check size="1rem" />
                        </span>
                      )}
                    </div>
                    <div className={styles.blockCardTitle}>
                      <span
                        style={{
                          color: 'var(--accent-cyan)',
                          marginRight: '0.375rem',
                          fontFamily: "'Share Tech Mono', monospace",
                        }}
                      >
                        {index}
                      </span>
                      {block.title}
                    </div>
                    <div className={styles.blockCardDesc}>{block.description}</div>
                    <div className={styles.blockCardFooter}>
                      <span className={styles.blockCardProgress}>
                        {answered}/{total}
                      </span>
                      <span className={styles.blockCardEnter}>
                        ВОЙТИ →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {(hasAnyAnswers || canAnalyze) && (
              <div className={styles.footer}>
                {hasAnyAnswers && (
                  <button
                    className={styles.resetBtn}
                    onClick={clearAllAnswers}
                  >
                    <RotateCcw size="0.875rem" />
                    СБРОСИТЬ ВСЕ ОТВЕТЫ
                  </button>
                )}
                {canAnalyze && (
                  <button
                    className={styles.analyzeBtn}
                    onClick={goToMain}
                  >
                    АНАЛИЗ
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className={styles.blockScreen}>
            <div className={styles.header}>
              <h1 className={styles.title}>
                {selectedBlockIndex >= 0 ? `${selectedBlockIndex}. ` : ''}
                {selectedBlock.title}
              </h1>
              <p className={styles.subtitle}>{selectedBlock.description}</p>
            </div>

            <div className={styles.progressRow}>
              <div className={styles.progressMeta}>
                <span className={styles.progressLabel}>ВОПРОС</span>
                <span className={styles.progressCount}>
                  {currentIndex + 1} / {totalQuestions}
                </span>
                <span className={styles.progressAnswered}>
                  отвечено {answeredCount} из {totalQuestions}
                </span>
              </div>
              <div className={styles.progressBar}>
                <div
                  className={styles.progressFill}
                  style={{
                    width: totalQuestions > 0
                      ? `${(answeredCount / totalQuestions) * 100}%`
                      : '0%',
                  }}
                />
              </div>
            </div>

            {currentQuestion && (
              <div
                key={currentQuestion.id}
                className={styles.questionCard}
              >
                <div className={styles.questionNumber}>
                  Вопрос {currentIndex + 1}
                </div>
                <div className={styles.questionText}>{currentQuestion.text}</div>
                <div className={styles.options}>
                  {currentQuestion.options.map((opt) => {
                    const isSelected = currentAnswer === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`${styles.option} ${isSelected ? styles.optionSelected : ''}`}
                        onClick={() => handleSelectOption(opt.id)}
                      >
                        <span className={styles.optionMarker}>
                          {isSelected && <Check size="0.75rem" strokeWidth={3} />}
                        </span>
                        <span className={styles.optionLabel}>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={styles.navRow}>
              <button
                type="button"
                className={styles.navBtn}
                onClick={goPrev}
                disabled={isFirst}
              >
                <ChevronLeft size="1rem" />
                Назад
              </button>
              <button
                type="button"
                className={styles.navBtn}
                onClick={goNext}
                disabled={isLast || !currentAnswered}
              >
                Далее
                <ChevronRight size="1rem" />
              </button>
            </div>

            <div className={styles.footer}>
              {selectedBlockFilled ? (
                <button
                  className={styles.analyzeBtn}
                  onClick={backToBlocks}
                >
                  ДАЛЕЕ →
                </button>
              ) : (
                <button
                  className={styles.resetBtn}
                  onClick={backToBlocks}
                >
                  <ArrowLeft size="0.875rem" />
                  К БЛОКАМ
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};