// src/components/MainScreen.tsx
import {
  useEffect, useRef, useLayoutEffect, useState, useMemo, useCallback, Suspense,
  type CSSProperties,
} from 'react';
import { Canvas } from '@react-three/fiber';
import {
  HelpCircle, Sun, Moon, Monitor, RefreshCw, Activity, Network,
  CircleDot, CircleOff, FileText,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { Scene } from './Scene';
import { DraggablePanel } from './DraggablePanel';
import { LabelsOverlay, type ProjectionData } from './LabelsOverlay';
import { MobileNav, type MobileNavItem } from './MobileNav';
import { BottomSheet } from './BottomSheet';
import { useIsMobile } from '../hooks/useMediaQuery';
import {
  FACTOR_CATEGORIES,
  ZONE_MAP,
  SEVERITY_COLORS,
  RECOMMENDATIONS,
  computeFactorSeverities,
  type FactorDef,
  type BodyZone,
  type Severity,
  type ZoneRisk,
} from '../data/zones';
import styles from '../App.module.css';

const ALL_FACTORS: FactorDef[] = FACTOR_CATEGORIES.flatMap((c) => c.factors);

const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'СЛАБЫЙ',
  medium: 'СРЕДНИЙ',
  high: 'ВЫСОКИЙ',
};

const LOADER_RING_RADIUS = 42;
const LOADER_RING_CIRCUMFERENCE = 2 * Math.PI * LOADER_RING_RADIUS;
const LOADER_SHOW_DELAY_MS = 200;

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatSpeed = (bytesPerSec: number): string => {
  if (bytesPerSec <= 0) return '';
  if (bytesPerSec < 1024) return `${Math.round(bytesPerSec)} B/s`;
  if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
};

interface PanelLayout {
  topAlignY: number;
  xDiagnoses: number;
  xNotes: number;
}

// пересчёт позиций панелей от размера вьюпорта — вызывается при монтировании и ресайзе
const computeLayout = (): PanelLayout => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1920;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 1080;
  return {
    topAlignY: vh * 0.20,
    xDiagnoses: vw * 0.30 - 22 * (vw / 1920 * 18),
    xNotes: vw * 0.70,
  };
};

const PanelTitle = ({
  children,
  className,
  icon: Icon,
  status,
  meta,
}: {
  children: string;
  className?: string;
  icon?: LucideIcon;
  status?: boolean;
  meta?: string;
}) => {
  const wrapRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);
  const metaRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const text = textRef.current;
    if (!wrap || !text) return;

    const measure = () => {
      const available = wrap.clientWidth;
      const iconEl = iconRef.current;
      const iconWidth = iconEl ? iconEl.getBoundingClientRect().width + 6 : 0;
      const metaEl = metaRef.current;
      const metaWidth = metaEl ? metaEl.getBoundingClientRect().width + 8 : 0;
      const textAvailable = available - iconWidth - metaWidth;
      const natural = text.scrollWidth;

      if (textAvailable > 0 && natural > textAvailable) {
        setScale(textAvailable / natural);
      } else {
        setScale(1);
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [children, Icon, meta]);

  const wrapStyle: CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.375rem',
    maxWidth: '100%',
    width: '100%',
  };

  const leftStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    minWidth: 0,
  };

  const textStyle: CSSProperties = {
    display: 'inline-block',
    whiteSpace: 'nowrap',
    transform: scale < 1 ? `scale(${scale})` : undefined,
    transformOrigin: 'center center',
  };

  return (
    <h2 ref={wrapRef} className={className} style={wrapStyle}>
      <span style={leftStyle}>
        {status && <span className={styles.panelStatusDot} />}
        {Icon && (
          <span ref={iconRef} style={{ display: 'inline-flex', flexShrink: 0 }}>
            <Icon size="1rem" />
          </span>
        )}
        <span ref={textRef} style={textStyle}>{children}</span>
      </span>
      {meta && <span ref={metaRef} className={styles.panelMeta}>{meta}</span>}
    </h2>
  );
};

export const MainScreen = () => {
  const {
    activeFactors, riskZones,
    modelScene, modelProgress, modelError, retryModel,
    themeMode, cycleThemeMode, goToQuestions,
  } = useStore();

  const isMobile = useIsMobile();

  // пересчёт позиций панелей при ресайзе (пункт 6)
  const [layout, setLayout] = useState<PanelLayout>(computeLayout);
  useEffect(() => {
    const onResize = () => setLayout(computeLayout());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // открытые шторки на мобилке
  const [risksSheetOpen, setRisksSheetOpen] = useState(false);
  const [notesSheetOpen, setNotesSheetOpen] = useState(false);

  const [loaderVisible, setLoaderVisible] = useState(false);
  useEffect(() => {
    if (modelScene) {
      setLoaderVisible(false);
      return;
    }
    if (modelError) {
      setLoaderVisible(true);
      return;
    }
    const timer = setTimeout(() => setLoaderVisible(true), LOADER_SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [modelScene, modelError]);

  const isModelReady = !!modelScene;
  const isLoading = !isModelReady && !modelError;
  const showOverlay = loaderVisible && (isLoading || !!modelError);

  const { loaded, total, speed } = modelProgress;
  const isIndeterminate = isLoading && total === 0;
  const displayProgress =
    total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
  const strokeDashoffset =
    LOADER_RING_CIRCUMFERENCE * (1 - displayProgress / 100);

  const activeZonesList = useMemo(() => {
    const arr: { zone: BodyZone; risk: ZoneRisk }[] = [];
    riskZones.forEach((risk, zoneId) => {
      const zone = ZONE_MAP[zoneId];
      if (zone) arr.push({ zone, risk });
    });
    arr.sort((a, b) => b.risk.percentage - a.risk.percentage);
    return arr;
  }, [riskZones]);

  const activeSet = useMemo(() => new Set(activeFactors), [activeFactors]);
  const factorSeverities = useMemo(
    () => computeFactorSeverities(activeFactors),
    [activeFactors],
  );

  const FACTOR_LABELS = useMemo(() => {
    const m = new Map<string, string>();
    ALL_FACTORS.forEach((f) => m.set(f.id, f.label));
    return m;
  }, []);

  const [labelVisibility, setLabelVisibility] = useState<Map<string, boolean>>(new Map());
  const [labelPositions, setLabelPositions] = useState<Map<string, { x: number; y: number }>>(new Map());
  const [showNerves, setShowNerves] = useState(false);
  const [showMarkers, setShowMarkers] = useState(true);

  const topRiskId = activeZonesList[0]?.zone.id ?? null;
  const alwaysShowIds = useMemo(() => {
    const s = new Set<string>();
    if (topRiskId) s.add(topRiskId);
    return s;
  }, [topRiskId]);

  const showStateMap = useMemo(() => {
    const map = new Map<string, boolean>();
    activeZonesList.forEach(({ zone }) => {
      const def = alwaysShowIds.has(zone.id);
      const ov = labelVisibility.get(zone.id);
      map.set(zone.id, ov !== undefined ? ov : def);
    });
    return map;
  }, [activeZonesList, alwaysShowIds, labelVisibility]);

  const hiddenVisibility = useMemo(() => new Map<string, boolean>(), []);
  const effectiveVisibility = showMarkers ? showStateMap : hiddenVisibility;

  useEffect(() => {
    setLabelVisibility((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const id of prev.keys()) {
        if (!riskZones.has(id)) {
          next.delete(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    setLabelPositions((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const id of prev.keys()) {
        if (!riskZones.has(id)) {
          next.delete(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [riskZones]);

  useEffect(() => {
    setLabelPositions((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const id of prev.keys()) {
        const shown = showStateMap.get(id) ?? false;
        if (!shown) {
          next.delete(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [showStateMap]);

  const toggleZoneVisibility = useCallback(
    (zoneId: string) => {
      setLabelVisibility((prev) => {
        const def = alwaysShowIds.has(zoneId);
        const ov = prev.get(zoneId);
        const cur = ov !== undefined ? ov : def;
        const next = new Map(prev);
        next.set(zoneId, !cur);
        return next;
      });
    },
    [alwaysShowIds],
  );

  const handleLabelDragEnd = useCallback(
    (zoneId: string, pos: { x: number; y: number }) => {
      setLabelPositions((prev) => {
        const next = new Map(prev);
        next.set(zoneId, pos);
        return next;
      });
    },
    [],
  );

  const projectionRef = useRef<ProjectionData>({ width: 0, height: 0, zones: [] });

  const ThemeIcon = themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor;
  const themeTooltip =
    themeMode === 'light' ? 'Тема: Светлая'
    : themeMode === 'dark' ? 'Тема: Тёмная'
    : 'Тема: Системная';

  const bytesLabel = useMemo(() => {
    if (total > 0) return `${formatBytes(loaded)} / ${formatBytes(total)}`;
    if (loaded > 0) return formatBytes(loaded);
    return '...';
  }, [loaded, total]);

  const speedLabel = formatSpeed(speed);

  const toggleBtnOnStyle: CSSProperties = {
    background: 'var(--hud-amber-faint)',
    boxShadow: '0 0 0.75rem var(--hud-amber-glow)',
  };
  const toggleBtnOffStyle: CSSProperties = {
    opacity: 0.35,
  };

  // контент панели/шторки РИСКИ — 1-в-1 как было в DraggablePanel
  const renderRisksGrid = () => (
    <div className={styles.factorGrid}>
      {ALL_FACTORS.map((factor, index) => {
        const isActive = activeSet.has(factor.id);
        const severity = factorSeverities.get(factor.id);
        const Icon = factor.icon;

        const cellClass = [
          styles.factorCell,
          isActive ? styles.factorCellActive : '',
        ].filter(Boolean).join(' ');

        const cellStyle: CSSProperties | undefined =
          isActive && severity
            ? { color: SEVERITY_COLORS[severity] }
            : undefined;

        return (
          <div
            key={factor.id}
            className={cellClass}
            style={cellStyle}
            data-tooltip={factor.tooltip}
          >
            <span className={styles.factorIndex}>
              {String(index + 1).padStart(2, '0')}
            </span>
            <Icon size="2rem" />
          </div>
        );
      })}
    </div>
  );

  // контент панели/шторки ЗАМЕТКИ
  const renderNotesList = () => (
    <div className={styles.recommendations}>
      {activeZonesList.length === 0 ? (
        <div className={styles.recEmpty}>НЕТ АКТИВНЫХ ЗОН РИСКА</div>
      ) : (
        activeZonesList.map(({ zone, risk }) => {
          const reasons = risk.triggered
            .map((tr) =>
              tr.factors
                .map((fid) => FACTOR_LABELS.get(fid) ?? fid)
                .join(' + '),
            )
            .join('; ');

          const isLabelShown = showMarkers && (showStateMap.get(zone.id) ?? false);

          return (
            <div
              key={zone.id}
              className={`${styles.recItem} ${isLabelShown ? styles.recItemActive : ''}`}
              style={{ borderLeftColor: SEVERITY_COLORS[risk.severity] }}
              role="button"
              tabIndex={0}
              aria-pressed={isLabelShown}
              title={
                !showMarkers
                  ? 'Сначала включите точки на модели'
                  : isLabelShown
                    ? 'Скрыть подпись на модели'
                    : 'Показать подпись на модели'
              }
              onClick={() => {
                if (!showMarkers) return;
                toggleZoneVisibility(zone.id);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (!showMarkers) return;
                  toggleZoneVisibility(zone.id);
                }
              }}
            >
              <div className={styles.recHeader}>
                <span className={styles.recZone}>{zone.label}</span>
                <span
                  className={styles.recSeverity}
                  style={{ color: SEVERITY_COLORS[risk.severity] }}
                >
                  {risk.percentage}% · {SEVERITY_LABELS[risk.severity]}
                </span>
              </div>
              <div className={styles.recText}>
                {RECOMMENDATIONS[zone.id]?.[risk.severity] ?? ''}
              </div>
              {reasons && (
                <div className={styles.recReasons}>
                  Причина: {reasons}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );

  const mobileNavItems: MobileNavItem[] = [
    {
      id: 'questions',
      icon: HelpCircle,
      label: 'Вопросы',
      onClick: goToQuestions,
    },
    {
      id: 'risks',
      icon: Activity,
      label: 'Риски',
      onClick: () => setRisksSheetOpen(true),
      active: risksSheetOpen,
    },
    {
      id: 'notes',
      icon: FileText,
      label: 'Заметки',
      onClick: () => setNotesSheetOpen(true),
      active: notesSheetOpen,
    },
    {
      id: 'markers',
      icon: showMarkers ? CircleDot : CircleOff,
      label: 'Точки',
      onClick: () => setShowMarkers((v) => !v),
      active: showMarkers,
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
      <div className={styles.canvasWrapper}>
        <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          <Suspense fallback={null}>
            {modelScene && (
              <Scene
                modelScene={modelScene}
                projectionRef={projectionRef}
                onToggleZone={toggleZoneVisibility}
                visibility={showStateMap}
                showNerves={showNerves}
                showMarkers={showMarkers}
              />
            )}
          </Suspense>
        </Canvas>
      </div>

      <LabelsOverlay
        zones={activeZonesList}
        visibility={effectiveVisibility}
        labelPositions={labelPositions}
        projectionRef={projectionRef}
        onLabelDragEnd={handleLabelDragEnd}
      />

      {/* Мобильный режим: нижний навбар + шторки */}
      {isMobile && (
        <>
          <MobileNav items={mobileNavItems} />

          <BottomSheet
            open={risksSheetOpen}
            onClose={() => setRisksSheetOpen(false)}
            title="РИСКИ"
            icon={Activity}
            status
            meta={`// ${activeSet.size}`}
          >
            <div className={styles.sheetToolbar}>
              <button
                className={`${styles.sheetToggle} ${showNerves ? styles.sheetToggleOn : ''}`}
                onClick={() => setShowNerves((v) => !v)}
                aria-pressed={showNerves}
                type="button"
              >
                <Network size="1rem" />
                {showNerves ? 'Скрыть нервы' : 'Показать нервы'}
              </button>
            </div>
            {renderRisksGrid()}
          </BottomSheet>

          <BottomSheet
            open={notesSheetOpen}
            onClose={() => setNotesSheetOpen(false)}
            title="ЗАМЕТКИ:"
            status
            meta={`// ${activeZonesList.length}`}
          >
            {renderNotesList()}
          </BottomSheet>
        </>
      )}

      {/* Десктопный режим: сайдбар + перетаскиваемые панели */}
      {!isMobile && (
        <>
          <div className={`${styles.panelGlass} ${styles.navPanel}`} data-panel="true">
            <div className={styles.iconColumn}>
              <button
                className={styles.iconBtn}
                onClick={goToQuestions}
                aria-label="Вернуться к вопросам"
              >
                <HelpCircle size="1.375rem" />
                <span className={styles.tooltip}>Вопросы</span>
              </button>
              <button
                className={`${styles.iconBtn} ${styles.themeBtn}`}
                onClick={cycleThemeMode}
                aria-label={themeTooltip}
              >
                <ThemeIcon size="1.375rem" />
                <span className={styles.tooltip}>{themeTooltip}</span>
              </button>
              <button
                className={styles.iconBtn}
                onClick={() => setShowMarkers((v) => !v)}
                aria-label={showMarkers ? 'Скрыть точки, подписи и линии' : 'Показать точки, подписи и линии'}
                aria-pressed={showMarkers}
                style={showMarkers ? toggleBtnOnStyle : toggleBtnOffStyle}
              >
                {showMarkers ? <CircleDot size="1.375rem" /> : <CircleOff size="1.375rem" />}
                <span className={styles.tooltip}>
                  {showMarkers ? 'Скрыть точки и подписи' : 'Показать точки и подписи'}
                </span>
              </button>
              <button
                className={styles.iconBtn}
                onClick={() => setShowNerves((v) => !v)}
                aria-label={showNerves ? 'Скрыть нервную систему' : 'Показать нервную систему'}
                aria-pressed={showNerves}
                style={showNerves ? toggleBtnOnStyle : toggleBtnOffStyle}
              >
                <Network size="1.375rem" />
                <span className={styles.tooltip}>
                  {showNerves ? 'Скрыть нервную систему' : 'Показать нервную систему'}
                </span>
              </button>
            </div>
          </div>

          <DraggablePanel
            initialPosition={{ x: layout.xDiagnoses, y: layout.topAlignY }}
            className={`${styles.panelGlass} ${styles.diagnosesPanel}`}
          >
            <PanelTitle
              className={styles.panelTitle}
              icon={Activity}
              status
              meta={`// ${activeSet.size}`}
            >
              РИСКИ
            </PanelTitle>
            {renderRisksGrid()}
          </DraggablePanel>

          <DraggablePanel
            initialPosition={{ x: layout.xNotes, y: layout.topAlignY }}
            className={`${styles.panelGlass} ${styles.logPanel}`}
          >
            <PanelTitle
              className={styles.panelTitle}
              status
              meta={`// ${activeZonesList.length}`}
            >
              ЗАМЕТКИ:
            </PanelTitle>
            {renderNotesList()}
          </DraggablePanel>
        </>
      )}

      {/* перезагрузка модели — общая для обоих режимов */}
      {modelScene && (
        <button
          className={styles.reloadBtn}
          onClick={retryModel}
          title="Перезагрузить модель"
          aria-label="Перезагрузить модель"
          data-panel="true"
        >
          <RefreshCw size="1.25rem" />
        </button>
      )}

      {/* лоадер — общий */}
      {showOverlay && (
        <div className={styles.loaderOverlay} role="status" aria-live="polite">
          {modelError ? (
            <div className={styles.loaderContent}>
              <div className={styles.loaderError}>ОШИБКА ЗАГРУЗКИ МОДЕЛИ</div>
              <div className={styles.loaderErrorMessage}>{modelError}</div>
              <button
                className={styles.loaderRetry}
                onClick={retryModel}
                type="button"
              >
                ПОВТОРИТЬ
              </button>
            </div>
          ) : (
            <div className={styles.loaderContent}>
              <div
                className={`${styles.loaderRing} ${isIndeterminate ? styles.loaderRingIndeterminate : ''}`}
                role="progressbar"
                aria-busy={isIndeterminate}
                aria-valuenow={isIndeterminate ? undefined : displayProgress}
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
              <div className={styles.loaderStats}>
                <div className={styles.loaderBytes}>{bytesLabel}</div>
                {speedLabel && (
                  <div className={styles.loaderSpeed}>{speedLabel}</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className={styles.disclaimer} data-panel="true">
        !ДАННЫЙ СЕРВИС НЕ ЯВЛЯЕТСЯ МЕДИЦИНСКОЙ РЕКОМЕНДАЦИЕЙ!
      </div>
    </>
  );
};