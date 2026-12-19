// src/components/QuestionScreen.tsx
import { HelpCircle, Sun, Moon, Monitor, ArrowLeft, Check, RotateCcw } from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  QUESTION_BLOCKS,
  getVisibleQuestions,
  isBlockFilled,
  getBlockProgress,
} from '../data/questions';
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
  const nextBlock =
    selectedBlockIndex >= 0 && selectedBlockIndex < QUESTION_BLOCKS.length - 1
      ? QUESTION_BLOCKS[selectedBlockIndex + 1]
      : null;
  const selectedBlockFilled = selectedBlock
    ? isBlockFilled(selectedBlock, answers)
    : false;

  return (
    <>
      <div className={styles.navPanel}>
        <div className={styles.iconColumn}>
          <button
            className={styles.iconBtn}
            onClick={goToMain}
            aria-label="К анализу"
          >
            <HelpCircle size="1.375rem" />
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

      <div className={styles.questionScreen}>
        {!selectedBlock ? (
          <div className={styles.choiceScreen}>
            <div className={styles.header}>
              <h1 className={styles.title}>АНТРОСТАТУС</h1>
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

            <div className={styles.questions}>
              {getVisibleQuestions(selectedBlock, answers).map((q) => {
                const selectedOption = answers[q.id];
                const isAnswered = selectedOption !== undefined;
                return (
                  <div
                    key={q.id}
                    className={`${styles.questionCard} ${isAnswered ? styles.questionAnswered : ''}`}
                  >
                    <div className={styles.questionText}>{q.text}</div>
                    <div className={styles.options}>
                      {q.options.map((opt) => {
                        const isSelected = selectedOption === opt.id;
                        return (
                          <button
                            key={opt.id}
                            className={`${styles.option} ${isSelected ? styles.optionSelected : ''}`}
                            onClick={() => setAnswer(q.id, opt.id)}
                          >
                            <span className={styles.optionMarker} />
                            <span className={styles.optionLabel}>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={styles.footer}>
              <button
                className={styles.resetBtn}
                onClick={backToBlocks}
              >
                <ArrowLeft size="0.875rem" />
                К БЛОКАМ
              </button>
              {selectedBlockFilled && nextBlock ? (
                <button
                  className={styles.analyzeBtn}
                  onClick={() => selectBlock(nextBlock.id)}
                >
                  ДАЛЕЕ →
                </button>
              ) : canAnalyze ? (
                <button
                  className={styles.analyzeBtn}
                  onClick={goToMain}
                >
                  АНАЛИЗ
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </>
  );
};