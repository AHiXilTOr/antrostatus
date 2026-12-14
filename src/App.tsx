import { useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { 
  Activity, Settings, User, FileText, Database, Power,
  Stethoscope, Brain, Heart, Wine, Cigarette, Pill,
  Dna, Bone, TestTube, ScanFace,
  Sun, Moon, Monitor
} from 'lucide-react';
import { useStore, type DiagnosisZone } from './store/useStore';
import { Scene } from './components/Scene';
import { DraggablePanel } from './components/DraggablePanel';
import styles from './App.module.css';
import { CATEGORIES } from './data/zones'

const VW = typeof window !== 'undefined' ? window.innerWidth : 1920;
const VH = typeof window !== 'undefined' ? window.innerHeight : 1080;

const TOP_ALIGN_Y = VH * 0.20;

const X_NAV = 0;
const X_DIAG = VW * 0.060;
const X_DEP = VW * 0.120;
const X_ANAL = VW * 0.180;
const X_ORG = VW * 0.240;
const X_NOTES = VW * 0.65;

export const App = () => {
  const { 
    activeZone, setActiveZone, addLog, logs,
    themeMode, resolvedTheme, cycleThemeMode, initTheme
  } = useStore();
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Инициализация подписки на системную тему
  useEffect(() => {
    initTheme();
  }, [initTheme]);

  // Авто-скролл лога
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const handleDiagnosisClick = (zone: DiagnosisZone, label: string) => {
    if (activeZone === zone) {
      setActiveZone(null);
      addLog(`СКАНИРОВАНИЕ ${label.toUpperCase()} ОСТАНОВЛЕНО`, 'info');
    } else {
      setActiveZone(zone);
      addLog(`ОБНАРУЖЕНА АНОМАЛИЯ: ${label.toUpperCase()}`, 'warning');
    }
  };

  // Иконка и подпись для кнопки темы
  const ThemeIcon = themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor;
  const themeTooltip =
    themeMode === 'light'
      ? 'Тема: Светлая'
      : themeMode === 'dark'
        ? 'Тема: Тёмная'
        : 'Тема: Системная';

  return (
    <div className={styles.appContainer} data-theme={resolvedTheme}>
      <div className={styles.bgGradient} />

      <div className={styles.canvasWrapper}>
        <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>

      {/* 1. НАВИГАЦИЯ */}
      <DraggablePanel 
        initialPosition={{ x: X_NAV, y: VH / 2 - VH * 0.18 }} 
        className={`${styles.panelGlass} ${styles.navPanel}`}
      >
        <div className={styles.iconColumn}>
          <button className={styles.iconBtn}><Activity size="1.375rem" /><span className={styles.tooltip}>Статус</span></button>
          <button className={styles.iconBtn}><User size="1.375rem" /><span className={styles.tooltip}>Профиль</span></button>
          <button className={styles.iconBtn}><FileText size="1.375rem" /><span className={styles.tooltip}>Отчеты</span></button>
          <button className={styles.iconBtn}><Database size="1.375rem" /><span className={styles.tooltip}>Архив</span></button>
          <button className={styles.iconBtn}><Settings size="1.375rem" /><span className={styles.tooltip}>Настройки</span></button>
          <button className={styles.iconBtn}><Power size="1.375rem" /><span className={styles.tooltip}>Выход</span></button>
          <button 
            className={`${styles.iconBtn} ${styles.themeBtn}`} 
            onClick={cycleThemeMode}
            aria-label={themeTooltip}
          >
            <ThemeIcon size="1.375rem" />
            <span className={styles.tooltip}>{themeTooltip}</span>
          </button>
        </div>
      </DraggablePanel>

      {/* 2. ДИАГНОЗЫ */}
      <DraggablePanel 
        initialPosition={{ x: X_DIAG, y: TOP_ALIGN_Y }} 
        className={`${styles.panelGlass} ${styles.compactPanel} ${styles.diagnosesPanel}`}
      >
        <h2 className={styles.panelTitle}>ДИАГНОЗЫ</h2>
        <div className={styles.iconColumn}>
          <button 
            className={`${styles.iconBtn} ${styles.largeBtn} ${activeZone === 'left_arm' ? styles.active : ''}`}
            onClick={() => handleDiagnosisClick('left_arm', 'Травма левого локтевого сустава')}
          >
            <Stethoscope size="2.25rem" />
            <span className={styles.tooltip}>Травма локтя</span>
          </button>
          <button 
            className={`${styles.iconBtn} ${styles.largeBtn} ${activeZone === 'head' ? styles.active : ''}`}
            onClick={() => handleDiagnosisClick('head', 'Мигрень / Неврология')}
          >
            <Brain size="2.25rem" />
            <span className={styles.tooltip}>Мигрень</span>
          </button>
          <button 
            className={`${styles.iconBtn} ${styles.largeBtn} ${activeZone === 'chest' ? styles.active : ''}`}
            onClick={() => handleDiagnosisClick('chest', 'Кардиомиопатия')}
          >
            <Heart size="2.25rem" />
            <span className={styles.tooltip}>Кардио</span>
          </button>
          <button className={`${styles.iconBtn} ${styles.largeBtn}`}>
            <Bone size="2.25rem" />
            <span className={styles.tooltip}>Переломы</span>
          </button>
        </div>
      </DraggablePanel>

      {/* 3. ЗАВИСИМОСТИ */}
      <DraggablePanel 
        initialPosition={{ x: X_DEP, y: TOP_ALIGN_Y }} 
        className={`${styles.panelGlass} ${styles.compactPanel} ${styles.dependenciesPanel}`}
      >
        <h2 className={styles.panelTitle}>ЗАВИСИМОСТИ</h2>
        <div className={styles.iconColumn}>
          <button className={`${styles.iconBtn} ${styles.largeBtn}`}>
            <Wine size="2.25rem" />
            <span className={styles.tooltip}>Алкоголь</span>
          </button>
          <button className={`${styles.iconBtn} ${styles.largeBtn}`}>
            <Cigarette size="2.25rem" />
            <span className={styles.tooltip}>Никотин</span>
          </button>
          <button className={`${styles.iconBtn} ${styles.largeBtn}`}>
            <Pill size="2.25rem" />
            <span className={styles.tooltip}>Препараты</span>
          </button>
        </div>
      </DraggablePanel>

      {/* 4. АНАЛИЗЫ */}
      <DraggablePanel 
        initialPosition={{ x: X_ANAL, y: TOP_ALIGN_Y }} 
        className={`${styles.panelGlass} ${styles.compactPanel} ${styles.analysesPanel}`}
      >
        <h2 className={styles.panelTitle}>АНАЛИЗЫ</h2>
        <div className={styles.iconColumn}>
          <button className={`${styles.iconBtn} ${styles.largeBtn}`}>
            <TestTube size="2.25rem" />
            <span className={styles.tooltip}>Кровь</span>
          </button>
          <button className={`${styles.iconBtn} ${styles.largeBtn}`}>
            <Dna size="2.25rem" />
            <span className={styles.tooltip}>Генетика</span>
          </button>
        </div>
      </DraggablePanel>

      {/* 5. ОРГАНЫ */}
      <DraggablePanel 
        initialPosition={{ x: X_ORG, y: TOP_ALIGN_Y }} 
        className={`${styles.panelGlass} ${styles.compactPanel} ${styles.organsPanel}`}
      >
        <h2 className={styles.panelTitle}>ОРГАНЫ</h2>
        <div className={styles.iconColumn}>
          <button className={`${styles.iconBtn} ${styles.largeBtn}`}>
            <ScanFace size="2.25rem" />
            <span className={styles.tooltip}>Сканирование</span>
          </button>
        </div>
      </DraggablePanel>

      {/* 6. ЗАМЕТКИ */}
      <DraggablePanel 
        initialPosition={{ x: X_NOTES, y: TOP_ALIGN_Y }} 
        className={`${styles.panelGlass} ${styles.logPanel}`}
      >
        <h2 className={styles.panelTitle}>ЗАМЕТКИ:</h2>
        <div className={styles.logContent} ref={logContainerRef}>
          {logs.map((log) => (
            <div key={log.id} className={`${styles.logLine} ${styles[log.type]}`}>
              <span className={styles.logTime}>[{log.timestamp}]</span> {log.message}
            </div>
          ))}
        </div>
      </DraggablePanel>

      <div className={styles.disclaimer}>
        !ДАННЫЙ СЕРВИС НЕ ЯВЛЯЕТСЯ МЕДИЦИНСКОЙ РЕКОМЕНДАЦИЕЙ!
      </div>

    </div>
  );
};

export default App;