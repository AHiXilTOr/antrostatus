// src/App.tsx
import {
  useEffect, useRef, useLayoutEffect, useState, useMemo, Suspense,
  type CSSProperties,
} from 'react';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import {
  Activity, Settings, User, FileText, Database, Power,
  Sun, Moon, Monitor,
} from 'lucide-react';
import { useStore } from './store/useStore';
import { Scene } from './components/Scene';
import { DraggablePanel } from './components/DraggablePanel';
import {
  FACTOR_CATEGORIES,
  ZONE_MAP,
  SEVERITY_COLORS,
  SEVERITY_RANK,
  RECOMMENDATIONS,
  type FactorDef,
  type BodyZone,
  type Severity,
} from './data/zones';
import styles from './App.module.css';

const VW = typeof window !== 'undefined' ? window.innerWidth : 1920;
const VH = typeof window !== 'undefined' ? window.innerHeight : 1080;
const TOP_ALIGN_Y = VH * 0.20;

const X_DEP = VW * 0.060;
const X_COND = VW * 0.120;
const X_HERED = VW * 0.180;
const X_LIFE = VW * 0.240;
const X_NOTES = VW * 0.65;

const CATEGORY_LAYOUT: Record<string, { x: number; y: number; panelClass: string }> = {
  dependencies: { x: X_DEP,   y: TOP_ALIGN_Y, panelClass: styles.dependenciesPanel },
  condition:    { x: X_COND,  y: TOP_ALIGN_Y, panelClass: styles.diagnosesPanel },
  heredity:     { x: X_HERED, y: TOP_ALIGN_Y, panelClass: styles.analysesPanel },
  lifestyle:    { x: X_LIFE,  y: TOP_ALIGN_Y, panelClass: styles.organsPanel },
};

const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'НИЗКИЙ',
  medium: 'СРЕДНИЙ',
  high: 'ВЫСОКИЙ',
};

// Радиус круга прогресса (в системе координат SVG 100×100)
const LOADER_RING_RADIUS = 42;
const LOADER_RING_CIRCUMFERENCE = 2 * Math.PI * LOADER_RING_RADIUS;

// Auto-fit заголовок панели: если текст не влезает в одну строку — сжимает через transform: scale()
const PanelTitle = ({ children, className }: { children: string; className?: string }) => {
  const wrapRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const text = textRef.current;
    if (!wrap || !text) return;

    const measure = () => {
      const available = wrap.clientWidth;
      const natural = text.scrollWidth;
      if (available > 0 && natural > available) {
        setScale(available / natural);
      } else {
        setScale(1);
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [children]);

  const wrapStyle: CSSProperties = {
    display: 'flex',
    justifyContent: 'center',
    maxWidth: '100%',
  };

  const textStyle: CSSProperties = {
    display: 'inline-block',
    whiteSpace: 'nowrap',
    transform: scale < 1 ? `scale(${scale})` : undefined,
    transformOrigin: 'center center',
  };

  return (
    <h2 ref={wrapRef} className={className} style={wrapStyle}>
      <span ref={textRef} style={textStyle}>
        {children}
      </span>
    </h2>
  );
};

export const App = () => {
  const {
    activeFactors, toggleFactor, riskZones, logs,
    themeMode, resolvedTheme, cycleThemeMode, initTheme,
  } = useStore();
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Прогресс загрузки 3D-модели (useGLTF в Scene подписан на тот же LoadingManager)
  const { progress, active } = useProgress();
  const isLoading = active || progress < 100;
  const displayProgress = Math.min(100, Math.round(progress));
  const strokeDashoffset =
    LOADER_RING_CIRCUMFERENCE * (1 - displayProgress / 100);

  useEffect(() => { initTheme(); }, [initTheme]);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Активные зоны риска, отсортированные по убыванию severity
  const activeZonesList = useMemo(() => {
    const arr: { zone: BodyZone; severity: Severity }[] = [];
    riskZones.forEach((severity, zoneId) => {
      const zone = ZONE_MAP[zoneId];
      if (zone) arr.push({ zone, severity });
    });
    arr.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
    return arr;
  }, [riskZones]);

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

      {/* 1. НАВИГАЦИЯ — фиксирована, не перемещается */}
      <div className={`${styles.panelGlass} ${styles.navPanel}`}>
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
      </div>

      {/* 2–5. КАТЕГОРИИ ФАКТОРОВ РИСКА */}
      {FACTOR_CATEGORIES.map((category) => {
        const layout = CATEGORY_LAYOUT[category.id];
        if (!layout) return null;

        return (
          <DraggablePanel
            key={category.id}
            initialPosition={{ x: layout.x, y: layout.y }}
            className={`${styles.panelGlass} ${styles.compactPanel} ${layout.panelClass}`}
          >
            <PanelTitle className={styles.panelTitle}>{category.title}</PanelTitle>
            <div className={styles.iconColumn}>
              {category.factors.map((factor: FactorDef) => {
                const isActive = activeFactors.includes(factor.id);
                const Icon = factor.icon;

                return (
                  <button
                    key={factor.id}
                    className={`${styles.iconBtn} ${styles.largeBtn} ${isActive ? styles.active : ''}`}
                    onClick={() => toggleFactor(factor.id, factor.label)}
                  >
                    <Icon size="2.25rem" style={{ color: factor.color }} />
                    <span className={styles.tooltip}>{factor.tooltip}</span>
                  </button>
                );
              })}
            </div>
          </DraggablePanel>
        );
      })}

      {/* 6. ЗАМЕТКИ: рекомендации по активным зонам + узкий лог справа */}
      <DraggablePanel
        initialPosition={{ x: X_NOTES, y: TOP_ALIGN_Y }}
        className={`${styles.panelGlass} ${styles.logPanel}`}
      >
        <h2 className={styles.panelTitle}>ЗАМЕТКИ:</h2>
        <div className={styles.notesBody}>
          <div className={styles.recommendations}>
            {activeZonesList.length === 0 ? (
              <div className={styles.recEmpty}>НЕТ АКТИВНЫХ ЗОН РИСКА</div>
            ) : (
              activeZonesList.map(({ zone, severity }) => (
                <div
                  key={zone.id}
                  className={styles.recItem}
                  style={{ borderLeftColor: SEVERITY_COLORS[severity] }}
                >
                  <div className={styles.recHeader}>
                    <span className={styles.recZone}>{zone.label}</span>
                    <span
                      className={styles.recSeverity}
                      style={{ color: SEVERITY_COLORS[severity] }}
                    >
                      {SEVERITY_LABELS[severity]}
                    </span>
                  </div>
                  <div className={styles.recText}>
                    {RECOMMENDATIONS[zone.id]?.[severity] ?? ''}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className={styles.logStrip} ref={logContainerRef}>
            {logs.map((log) => (
              <div key={log.id} className={`${styles.logLine} ${styles[log.type]}`}>
                <span className={styles.logTime}>[{log.timestamp}]</span> {log.message}
              </div>
            ))}
          </div>
        </div>
      </DraggablePanel>

      {/* Оверлей загрузки: круговой прогресс + процент */}
      {isLoading && (
        <div className={styles.loaderOverlay} role="status" aria-live="polite">
          <div className={styles.loaderContent}>
            <div
              className={styles.loaderRing}
              role="progressbar"
              aria-valuenow={displayProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Загрузка 3D-модели"
            >
              <svg viewBox="0 0 100 100">
                <circle
                  className={styles.loaderRingBg}
                  cx="50"
                  cy="50"
                  r={LOADER_RING_RADIUS}
                />
                <circle
                  className={styles.loaderRingFg}
                  cx="50"
                  cy="50"
                  r={LOADER_RING_RADIUS}
                  strokeDasharray={LOADER_RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className={styles.loaderPercent}>{displayProgress}%</div>
            </div>
            <div className={styles.loaderLabel}>ЗАГРУЗКА МОДЕЛИ</div>
          </div>
        </div>
      )}

      <div className={styles.disclaimer}>
        !ДАННЫЙ СЕРВИС НЕ ЯВЛЯЕТСЯ МЕДИЦИНСКОЙ РЕКОМЕНДАЦИЕЙ!
      </div>
    </div>
  );
};

export default App;