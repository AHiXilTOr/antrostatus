// src/components/QuestionScreen.tsx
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
  const setAnswer = useStore((s) => s.setAnswer);
  const goToMain = useStore((s) => s.goToMain);

  const canAnalyze = QUESTION_BLOCKS.some((block) => isBlockFilled(block, answers));

  return (
    <div className={styles.questionScreen}>
      <div className={styles.header}>
        <h1 className={styles.title}>АНКЕТА</h1>
        <p className={styles.subtitle}>
          Заполните хотя бы один блок, чтобы провести анализ
        </p>
      </div>

      <div className={styles.blocks}>
        {QUESTION_BLOCKS.map((block) => {
          const visible = getVisibleQuestions(block, answers);
          const filled = isBlockFilled(block, answers);
          const progress = getBlockProgress(block, answers);

          return (
            <section
              key={block.id}
              className={`${styles.block} ${filled ? styles.blockFilled : ''}`}
            >
              <header className={styles.blockHeader}>
                <div className={styles.blockTitle}>{block.title}</div>
                <div className={styles.blockProgress}>
                  {filled ? '✓' : `${progress.answered}/${progress.total}`}
                </div>
              </header>

              <div className={styles.questionsList}>
                {visible.map((q) => {
                  const selected = answers[q.id];
                  const isAnswered = selected !== undefined;

                  return (
                    <div
                      key={q.id}
                      className={`${styles.questionCard} ${isAnswered ? styles.questionAnswered : ''}`}
                    >
                      <div className={styles.questionText}>{q.text}</div>

                      <div
                        className={styles.options}
                        role="radiogroup"
                        aria-label={q.text}
                      >
                        {q.options.map((option) => {
                          const isSelected = selected === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              className={`${styles.option} ${isSelected ? styles.optionSelected : ''}`}
                              onClick={() => setAnswer(q.id, option.id)}
                            >
                              <span className={styles.optionMarker} />
                              <span className={styles.optionLabel}>{option.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {canAnalyze && (
        <div className={styles.footer}>
          <button className={styles.analyzeBtn} onClick={goToMain}>
            ПРОВЕСТИ АНАЛИЗ
          </button>
        </div>
      )}
    </div>
  );
};