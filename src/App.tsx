import { useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  Activity, Settings, User, FileText, Database, Power,
  Stethoscope, Brain, Heart, Wine, Cigarette, Pill,
  Dna, Bone, TestTube, ScanFace,
  Sun, Moon, Monitor,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from './store/useStore';
import { Scene } from './components/Scene';
import { DraggablePanel } from './components/DraggablePanel';
import { CATEGORIES, type CategoryDef, type ZoneDef } from './data/zones';
import styles from './App.module.css';

const VW = typeof window !== 'undefined' ? window.innerWidth : 1920;
const VH = typeof window !== 'undefined' ? window.innerHeight : 1080;
const TOP_ALIGN_Y = VH * 0.20;

const X_NAV = 0;
const X_DIAG = VW * 0.060;
const X_DEP = VW * 0.120;
const X_ANAL = VW * 0.180;
const X_ORG = VW * 0.240;
const X_NOTES = VW * 0.65;

// Иконки по строковому имени — на случай, если zones.ts хранит их как string
const ICON_MAP: Record<string, LucideIcon> = {
  Stethoscope, Brain, Heart, Wine, Cigarette, Pill,
  Dna, Bone, TestTube, ScanFace, Activity,
};

const resolveIcon = (icon: ZoneDef['icon']): LucideIcon => {
  if (typeof icon === 'function') return icon as LucideIcon;
  if (typeof icon === 'string' && icon in ICON_MAP) return ICON_MAP[icon];
  return Activity; // безопасный fallback
};

// Раскладка панелей по id категории — сохраняем твои позиции и CSS-классы
const CATEGORY_LAYOUT = {
  diagnoses:    { x: X_DIAG, y: TOP_ALIGN_Y, panelClass: styles.diagnosesPanel },
  dependencies: { x: X_DEP,  y: TOP_ALIGN_Y, panelClass: styles.dependenciesPanel },
  analyses:     { x: X_ANAL, y: TOP_ALIGN_Y, panelClass: styles.analysesPanel },
  organs:       { x: X_ORG,  y: TOP_ALIGN_Y, panelClass: styles.organsPanel },
} as const;

export const App = () => {
  const {
    activeZones, toggleZone, addLog, logs,
    themeMode, resolvedTheme, cycleThemeMode, initTheme,
  } = useStore();
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => { initTheme(); }, [initTheme]);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Единый обработчик: активность и лог берутся из одного источника
  const handleZoneClick = (zone: ZoneDef) => {
    const isActive = activeZones.includes(zone.id);
    toggleZone(zone.id);

    if (isActive) {
      addLog(
        `СКАНИРОВАНИЕ ${zone.label.toUpperCase()} ОСТАНОВЛЕНО`,
        'info',
      );
    } else {
      addLog(zone.logMessage, zone.logType ?? 'warning');
    }
  };

  const ThemeIcon = themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor;
  const themeTooltip =
    themeMode === 'light' ? 'Тема: Светлая'
    : themeMode === 'dark' ? 'Тема: Тёмная'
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

      {/* 1. НАВИГАЦИЯ — без изменений */}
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

      {/* 2–5. КАТЕГОРИИ — из CATEGORIES, классы и позиции сохранены */}
      {CATEGORIES.map((category: CategoryDef) => {
        const layout = CATEGORY_LAYOUT[category.id as keyof typeof CATEGORY_LAYOUT];
        if (!layout) return null;

        return (
          <DraggablePanel
            key={category.id}
            initialPosition={{ x: layout.x, y: layout.y }}
            className={`${styles.panelGlass} ${styles.compactPanel} ${layout.panelClass}`}
          >
            <h2 className={styles.panelTitle}>{category.title}</h2>
            <div className={styles.iconColumn}>
              {category.zones.map((zone: ZoneDef) => {
                const isActive = activeZones.includes(zone.id);
                const Icon = resolveIcon(zone.icon);

                return (
                  <button
                    key={zone.id}
                    className={`${styles.iconBtn} ${styles.largeBtn} ${isActive ? styles.active : ''}`}
                    onClick={() => handleZoneClick(zone)}
                  >
                    <Icon size="2.25rem" />
                    <span className={styles.tooltip}>{zone.tooltip ?? zone.label}</span>
                  </button>
                );
              })}
            </div>
          </DraggablePanel>
        );
      })}

      {/* 6. ЗАМЕТКИ — без изменений */}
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