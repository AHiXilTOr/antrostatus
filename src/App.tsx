// src/App.tsx
import { useEffect } from 'react';
import { useStore } from './store/useStore';
import { useModelLoader } from './hooks/useModelLoader';
import { QuestionScreen } from './components/QuestionScreen';
import { MainScreen } from './components/MainScreen';
import styles from './App.module.css';

export const App = () => {
  const screen = useStore((s) => s.screen);
  const resolvedTheme = useStore((s) => s.resolvedTheme);
  const initTheme = useStore((s) => s.initTheme);

  // грузит модель только на screen === 'main' (см. useModelLoader),
  // но сам хук живёт здесь, чтобы переживать переключение экранов
  useModelLoader();

  useEffect(() => {
    initTheme();
  }, [initTheme]);

  return (
    <div className={styles.appContainer} data-theme={resolvedTheme}>
      <div className={styles.bgGradient} />

      {screen === 'questions' ? <QuestionScreen /> : <MainScreen />}
    </div>
  );
};

export default App;