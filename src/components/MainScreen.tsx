import {
  useEffect,
  useRef,
  useLayoutEffect,
  useState,
  useMemo,
  useCallback,
  Suspense,
  type CSSProperties,
} from 'react';

import { Canvas } from '@react-three/fiber';

import {
  HelpCircle,
  Sun,
  Moon,
  Monitor,
  RefreshCw,
  Activity,
  Network,
  CircleDot,
  CircleOff,
  FileText,
  type LucideIcon,
} from 'lucide-react';

import { useStore } from '../store/useStore';
import { useMediaQuery } from '../hooks/useMediaQuery';

import { Scene } from './Scene';
import { DraggablePanel } from './DraggablePanel';
import { LabelsOverlay, type ProjectionData } from './LabelsOverlay';
import { MobileNav, type MobileNavItem } from './MobileNav';
import { BottomSheet } from './BottomSheet';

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

// =========================================================
// CONSTANTS
// =========================================================

const ALL_FACTORS: FactorDef[] = FACTOR_CATEGORIES.flatMap(
  (category) => category.factors,
);

const MOBILE_LAYOUT_QUERY = '(max-width: 900px)';

const LOADER_RING_RADIUS = 42;
const LOADER_RING_CIRCUMFERENCE =
  2 * Math.PI * LOADER_RING_RADIUS;

const LOADER_SHOW_DELAY_MS = 200;

const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'СЛАБЫЙ',
  medium: 'СРЕДНИЙ',
  high: 'ВЫСОКИЙ',
};

// =========================================================
// FORMATTING HELPERS
// =========================================================

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatSpeed = (bytesPerSec: number): string => {
  if (bytesPerSec <= 0) {
    return '';
  }

  if (bytesPerSec < 1024) {
    return `${Math.round(bytesPerSec)} B/s`;
  }

  if (bytesPerSec < 1024 * 1024) {
    return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  }

  return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
};

// =========================================================
// DESKTOP PANEL LAYOUT
// =========================================================

interface PanelLayout {
  topAlignY: number;
  xDiagnoses: number;
  xNotes: number;
}

const computeLayout = (): PanelLayout => {
  const viewportWidth =
    typeof window !== 'undefined'
      ? window.innerWidth
      : 1920;

  const viewportHeight =
    typeof window !== 'undefined'
      ? window.innerHeight
      : 1080;

  const rootFontSize =
    typeof window !== 'undefined'
      ? parseFloat(
          window.getComputedStyle(
            document.documentElement,
          ).fontSize,
        ) || 16
      : 16;

  // Реальные размеры панелей в rem.
  const diagnosesWidth = 22 * rootFontSize;
  const notesWidth = 28 * rootFontSize;

  // Левая навигация и промежуток до панели.
  const navigationWidth = 3.5 * rootFontSize;
  const panelGap = 1.5 * rootFontSize;

  // Минимальные отступы от краёв.
  const edgePadding = Math.max(12, rootFontSize);

  const topAlignY = Math.max(
    16,
    Math.min(viewportHeight * 0.12, 112),
  );

  const centerShift = Math.min(
    36,
    Math.max(16, viewportWidth * 0.018),
  );

  const xDiagnoses =
    navigationWidth + panelGap + centerShift;

  const xNotes = Math.max(
    viewportWidth - notesWidth - edgePadding - centerShift,
    xDiagnoses + diagnosesWidth + panelGap,
  );

  return {
    topAlignY,
    xDiagnoses,
    xNotes,
  };
};

// =========================================================
// PANEL TITLE
// =========================================================

interface PanelTitleProps {
  children: string;
  className?: string;
  icon?: LucideIcon;
  status?: boolean;
  meta?: string;
}

const PanelTitle = ({
  children,
  className,
  icon: Icon,
  status,
  meta,
}: PanelTitleProps) => {
  const wrapRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);
  const metaRef = useRef<HTMLSpanElement>(null);

  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const text = textRef.current;

    if (!wrap || !text) {
      return;
    }

    const measure = () => {
      const available = wrap.clientWidth;

      const iconWidth = iconRef.current
        ? iconRef.current.getBoundingClientRect().width + 6
        : 0;

      const metaWidth = metaRef.current
        ? metaRef.current.getBoundingClientRect().width + 8
        : 0;

      const textAvailable =
        available - iconWidth - metaWidth;

      const naturalWidth = text.scrollWidth;

      const nextScale =
        textAvailable > 0 && naturalWidth > textAvailable
          ? textAvailable / naturalWidth
          : 1;

      setScale((previous) =>
        Math.abs(previous - nextScale) > 0.01
          ? nextScale
          : previous,
      );
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);

      return () => {
        window.removeEventListener('resize', measure);
      };
    }

    const observer = new ResizeObserver(measure);

    observer.observe(wrap);

    let disposed = false;

    document.fonts?.ready
      .then(() => {
        if (!disposed) {
          measure();
        }
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [children, Icon, meta]);

  const wrapStyle: CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.375rem',
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
  };

  const leftStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    minWidth: 0,
  };

  const textStyle: CSSProperties = {
    display: 'inline-block',
    minWidth: 0,
    whiteSpace: 'nowrap',
    transform:
      scale < 1 ? `scale(${scale})` : undefined,
    transformOrigin: 'left center',
  };

  return (
    <h2
      ref={wrapRef}
      className={className}
      style={wrapStyle}
    >
      <span style={leftStyle}>
        {status && (
          <span className={styles.panelStatusDot} />
        )}

        {Icon && (
          <span
            ref={iconRef}
            style={{
              display: 'inline-flex',
              flexShrink: 0,
            }}
          >
            <Icon size="1rem" />
          </span>
        )}

        <span
          ref={textRef}
          style={textStyle}
        >
          {children}
        </span>
      </span>

      {meta && (
        <span
          ref={metaRef}
          className={styles.panelMeta}
        >
          {meta}
        </span>
      )}
    </h2>
  );
};

// =========================================================
// MAIN SCREEN
// =========================================================

export const MainScreen = () => {
  const {
    activeFactors,
    riskZones,

    modelScene,
    modelProgress,
    modelError,
    retryModel,

    themeMode,
    cycleThemeMode,
    goToQuestions,
  } = useStore();

  // =======================================================
  // RESPONSIVE LAYOUT
  // =======================================================

  const isMobile = useMediaQuery(MOBILE_LAYOUT_QUERY);

  const [layout, setLayout] =
    useState<PanelLayout>(computeLayout);

  useEffect(() => {
    const updateLayout = () => {
      setLayout(computeLayout());
    };

    window.addEventListener('resize', updateLayout);

    window.visualViewport?.addEventListener(
      'resize',
      updateLayout,
    );

    return () => {
      window.removeEventListener('resize', updateLayout);

      window.visualViewport?.removeEventListener(
        'resize',
        updateLayout,
      );
    };
  }, []);

  // =======================================================
  // MOBILE SHEETS
  // =======================================================

  const [risksSheetOpen, setRisksSheetOpen] =
    useState(false);

  const [notesSheetOpen, setNotesSheetOpen] =
    useState(false);

  const openRisksSheet = useCallback(() => {
    setNotesSheetOpen(false);
    setRisksSheetOpen(true);
  }, []);

  const openNotesSheet = useCallback(() => {
    setRisksSheetOpen(false);
    setNotesSheetOpen(true);
  }, []);

  const closeRisksSheet = useCallback(() => {
    setRisksSheetOpen(false);
  }, []);

  const closeNotesSheet = useCallback(() => {
    setNotesSheetOpen(false);
  }, []);

  // При переходе из мобильного режима в десктопный
  // закрываем шторки, чтобы они не открывались повторно.

  useEffect(() => {
    if (!isMobile) {
      setRisksSheetOpen(false);
      setNotesSheetOpen(false);
    }
  }, [isMobile]);

  // =======================================================
  // MODEL LOADER
  // =======================================================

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

    const timer = window.setTimeout(() => {
      setLoaderVisible(true);
    }, LOADER_SHOW_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [modelScene, modelError]);

  const isModelReady = Boolean(modelScene);
  const isLoading = !isModelReady && !modelError;

  const showOverlay =
    loaderVisible && (isLoading || Boolean(modelError));

  const { loaded, total, speed } = modelProgress;

  const isIndeterminate = isLoading && total === 0;

  const displayProgress =
    total > 0
      ? Math.min(100, Math.round((loaded / total) * 100))
      : 0;

  const strokeDashoffset =
    LOADER_RING_CIRCUMFERENCE *
    (1 - displayProgress / 100);

  // =======================================================
  // ACTIVE RISKS
  // =======================================================

  const activeZonesList = useMemo(() => {
    const result: {
      zone: BodyZone;
      risk: ZoneRisk;
    }[] = [];

    riskZones.forEach((risk, zoneId) => {
      const zone = ZONE_MAP[zoneId];

      if (zone) {
        result.push({
          zone,
          risk,
        });
      }
    });

    result.sort(
      (a, b) =>
        b.risk.percentage - a.risk.percentage,
    );

    return result;
  }, [riskZones]);

  const activeSet = useMemo(
    () => new Set(activeFactors),
    [activeFactors],
  );

  const factorSeverities = useMemo(
    () => computeFactorSeverities(activeFactors),
    [activeFactors],
  );

  const factorLabels = useMemo(() => {
    const result = new Map<string, string>();

    ALL_FACTORS.forEach((factor) => {
      result.set(factor.id, factor.label);
    });

    return result;
  }, []);

  // =======================================================
  // LABEL VISIBILITY AND POSITIONS
  // =======================================================

  const [labelVisibility, setLabelVisibility] =
    useState<Map<string, boolean>>(new Map());

  const [labelPositions, setLabelPositions] =
    useState<Map<string, { x: number; y: number }>>(
      new Map(),
    );

  const [showNerves, setShowNerves] = useState(false);
  const [showMarkers, setShowMarkers] = useState(true);

  const topRiskId =
    activeZonesList[0]?.zone.id ?? null;

  const alwaysShowIds = useMemo(() => {
    const result = new Set<string>();

    if (topRiskId) {
      result.add(topRiskId);
    }

    return result;
  }, [topRiskId]);

  const showStateMap = useMemo(() => {
    const result = new Map<string, boolean>();

    activeZonesList.forEach(({ zone }) => {
      const defaultVisibility =
        alwaysShowIds.has(zone.id);

      const override = labelVisibility.get(zone.id);

      result.set(
        zone.id,
        override !== undefined
          ? override
          : defaultVisibility,
      );
    });

    return result;
  }, [
    activeZonesList,
    alwaysShowIds,
    labelVisibility,
  ]);

  const hiddenVisibility = useMemo(
    () => new Map<string, boolean>(),
    [],
  );

  const effectiveVisibility = showMarkers
    ? showStateMap
    : hiddenVisibility;

  // Удаляем данные зон, которых больше нет.

  useEffect(() => {
    setLabelVisibility((previous) => {
      let changed = false;

      const next = new Map(previous);

      for (const id of previous.keys()) {
        if (!riskZones.has(id)) {
          next.delete(id);
          changed = true;
        }
      }

      return changed ? next : previous;
    });

    setLabelPositions((previous) => {
      let changed = false;

      const next = new Map(previous);

      for (const id of previous.keys()) {
        if (!riskZones.has(id)) {
          next.delete(id);
          changed = true;
        }
      }

      return changed ? next : previous;
    });
  }, [riskZones]);

  // Удаляем позиции скрытых подписей.

  useEffect(() => {
    setLabelPositions((previous) => {
      let changed = false;

      const next = new Map(previous);

      for (const id of previous.keys()) {
        const isVisible =
          showStateMap.get(id) ?? false;

        if (!isVisible) {
          next.delete(id);
          changed = true;
        }
      }

      return changed ? next : previous;
    });
  }, [showStateMap]);

  const toggleZoneVisibility = useCallback(
    (zoneId: string) => {
      setLabelVisibility((previous) => {
        const defaultVisibility =
          alwaysShowIds.has(zoneId);

        const override = previous.get(zoneId);

        const currentVisibility =
          override !== undefined
            ? override
            : defaultVisibility;

        const next = new Map(previous);

        next.set(zoneId, !currentVisibility);

        return next;
      });
    },
    [alwaysShowIds],
  );

  const handleLabelDragEnd = useCallback(
    (
      zoneId: string,
      position: { x: number; y: number },
    ) => {
      setLabelPositions((previous) => {
        const next = new Map(previous);

        next.set(zoneId, position);

        return next;
      });
    },
    [],
  );

  // =======================================================
  // THREE.JS PROJECTION
  // =======================================================

  const projectionRef = useRef<ProjectionData>({
    width: 0,
    height: 0,
    zones: [],
  });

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
  // LOADER LABELS
  // =======================================================

  const bytesLabel = useMemo(() => {
    if (total > 0) {
      return `${formatBytes(loaded)} / ${formatBytes(total)}`;
    }

    if (loaded > 0) {
      return formatBytes(loaded);
    }

    return '...';
  }, [loaded, total]);

  const speedLabel = formatSpeed(speed);

  // =======================================================
  // BUTTON STYLES
  // =======================================================

  const toggleBtnOnStyle: CSSProperties = {
    background: 'var(--hud-amber-faint)',
    boxShadow: '0 0 0.75rem var(--hud-amber-glow)',
  };

  const toggleBtnOffStyle: CSSProperties = {
    opacity: 0.35,
  };

  // =======================================================
  // FACTOR GRID
  // =======================================================

  const renderRisksGrid = () => (
    <div className={styles.factorGrid}>
      {ALL_FACTORS.map((factor, index) => {
        const isActive = activeSet.has(factor.id);

        const severity =
          factorSeverities.get(factor.id);

        const Icon = factor.icon;

        const cellClass = [
          styles.factorCell,
          isActive
            ? styles.factorCellActive
            : '',
        ]
          .filter(Boolean)
          .join(' ');

        const cellStyle: CSSProperties | undefined =
          isActive && severity
            ? {
                color: SEVERITY_COLORS[severity],
              }
            : undefined;

        return (
          <div
            key={factor.id}
            className={cellClass}
            style={cellStyle}
            data-tooltip={factor.tooltip}
            title={factor.tooltip}
            role="img"
            aria-label={`${factor.label}: ${
              isActive ? 'активен' : 'не активен'
            }`}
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

  // =======================================================
  // NOTES AND RECOMMENDATIONS
  // =======================================================

  const renderNotesList = () => (
    <div className={styles.recommendations}>
      {activeZonesList.length === 0 ? (
        <div className={styles.recEmpty}>
          НЕТ АКТИВНЫХ ЗОН РИСКА
        </div>
      ) : (
        activeZonesList.map(({ zone, risk }) => {
          const reasons = risk.triggered
            .map((trigger) =>
              trigger.factors
                .map(
                  (factorId) =>
                    factorLabels.get(factorId) ??
                    factorId,
                )
                .join(' + '),
            )
            .join('; ');

          const isLabelShown =
            showMarkers &&
            (showStateMap.get(zone.id) ?? false);

          const isDisabled = !showMarkers;

          return (
            <div
              key={zone.id}
              className={[
                styles.recItem,
                isLabelShown
                  ? styles.recItemActive
                  : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                borderLeftColor:
                  SEVERITY_COLORS[risk.severity],
              }}
              role="button"
              tabIndex={0}
              aria-pressed={isLabelShown}
              aria-disabled={isDisabled}
              title={
                isDisabled
                  ? 'Сначала включите точки на модели'
                  : isLabelShown
                    ? 'Скрыть подпись на модели'
                    : 'Показать подпись на модели'
              }
              onClick={() => {
                if (!showMarkers) {
                  return;
                }

                toggleZoneVisibility(zone.id);
              }}
              onPointerDown={(event) =>
                event.stopPropagation()
              }
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' ||
                  event.key === ' '
                ) {
                  event.preventDefault();

                  if (!showMarkers) {
                    return;
                  }

                  toggleZoneVisibility(zone.id);
                }
              }}
            >
              <div className={styles.recHeader}>
                <span className={styles.recZone}>
                  {zone.label}
                </span>

                <span
                  className={styles.recSeverity}
                  style={{
                    color:
                      SEVERITY_COLORS[risk.severity],
                  }}
                >
                  {risk.percentage}% ·{' '}
                  {SEVERITY_LABELS[risk.severity]}
                </span>
              </div>

              <div className={styles.recText}>
                {RECOMMENDATIONS[zone.id]?.[
                  risk.severity
                ] ?? ''}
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

  // =======================================================
  // MOBILE NAVIGATION
  // =======================================================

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
      onClick: openRisksSheet,
      active: risksSheetOpen,
    },
    {
      id: 'notes',
      icon: FileText,
      label: 'Заметки',
      onClick: openNotesSheet,
      active: notesSheetOpen,
    },
    {
      id: 'markers',
      icon: showMarkers
        ? CircleDot
        : CircleOff,
      label: 'Точки',
      onClick: () =>
        setShowMarkers((previous) => !previous),
      active: showMarkers,
    },
    {
      id: 'theme',
      icon: ThemeIcon,
      label: 'Тема',
      onClick: cycleThemeMode,
    },
  ];

  // =======================================================
  // RENDER
  // =======================================================

  return (
    <>
      {/* ================================================
          THREE.JS CANVAS
          ================================================ */}

      <div className={styles.canvasWrapper}>
        <Canvas
          camera={{
            position: [0, 0, 8],
            fov: 45,
          }}
          dpr={isMobile ? 1 : [1, 1.75]}
        >
          <ambientLight intensity={0.5} />

          <directionalLight
            position={[10, 10, 5]}
            intensity={1}
          />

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

      {/* ================================================
          MODEL LABELS
          ================================================ */}

      <LabelsOverlay
        zones={activeZonesList}
        visibility={effectiveVisibility}
        labelPositions={labelPositions}
        projectionRef={projectionRef}
        onLabelDragEnd={handleLabelDragEnd}
      />

      {/* ================================================
          MOBILE INTERFACE
          ================================================ */}

      {isMobile && (
        <>
          <MobileNav items={mobileNavItems} />

          {/* RISKS SHEET */}

          <BottomSheet
            open={risksSheetOpen}
            onClose={closeRisksSheet}
            title="РИСКИ"
            icon={Activity}
            status
            meta={`// ${activeSet.size}`}
          >
            <div className={styles.sheetToolbar}>
              <button
                className={[
                  styles.sheetToggle,
                  showNerves
                    ? styles.sheetToggleOn
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() =>
                  setShowNerves((previous) => !previous)
                }
                aria-pressed={showNerves}
                type="button"
              >
                <Network size="1rem" />

                {showNerves
                  ? 'Скрыть нервы'
                  : 'Показать нервы'}
              </button>
            </div>

            {renderRisksGrid()}
          </BottomSheet>

          {/* NOTES SHEET */}

          <BottomSheet
            open={notesSheetOpen}
            onClose={closeNotesSheet}
            title="ЗАМЕТКИ:"
            status
            meta={`// ${activeZonesList.length}`}
          >
            {renderNotesList()}
          </BottomSheet>
        </>
      )}

      {/* ================================================
          DESKTOP INTERFACE
          ================================================ */}

      {!isMobile && (
        <>
          {/* SIDE NAVIGATION */}

          <div
            className={[
              styles.panelGlass,
              styles.navPanel,
            ].join(' ')}
            data-panel="true"
          >
            <div className={styles.iconColumn}>
              <button
                className={styles.iconBtn}
                onClick={goToQuestions}
                aria-label="Вернуться к вопросам"
                type="button"
              >
                <HelpCircle size="1.375rem" />

                <span className={styles.tooltip}>
                  Вопросы
                </span>
              </button>

              <button
                className={[
                  styles.iconBtn,
                  styles.themeBtn,
                ].join(' ')}
                onClick={cycleThemeMode}
                aria-label={themeTooltip}
                type="button"
              >
                <ThemeIcon size="1.375rem" />

                <span className={styles.tooltip}>
                  {themeTooltip}
                </span>
              </button>

              <button
                className={styles.iconBtn}
                onClick={() =>
                  setShowMarkers((previous) => !previous)
                }
                aria-label={
                  showMarkers
                    ? 'Скрыть точки, подписи и линии'
                    : 'Показать точки, подписи и линии'
                }
                aria-pressed={showMarkers}
                style={
                  showMarkers
                    ? toggleBtnOnStyle
                    : toggleBtnOffStyle
                }
                type="button"
              >
                {showMarkers ? (
                  <CircleDot size="1.375rem" />
                ) : (
                  <CircleOff size="1.375rem" />
                )}

                <span className={styles.tooltip}>
                  {showMarkers
                    ? 'Скрыть точки и подписи'
                    : 'Показать точки и подписи'}
                </span>
              </button>

              <button
                className={styles.iconBtn}
                onClick={() =>
                  setShowNerves((previous) => !previous)
                }
                aria-label={
                  showNerves
                    ? 'Скрыть нервную систему'
                    : 'Показать нервную систему'
                }
                aria-pressed={showNerves}
                style={
                  showNerves
                    ? toggleBtnOnStyle
                    : toggleBtnOffStyle
                }
                type="button"
              >
                <Network size="1.375rem" />

                <span className={styles.tooltip}>
                  {showNerves
                    ? 'Скрыть нервную систему'
                    : 'Показать нервную систему'}
                </span>
              </button>
            </div>
          </div>

          {/* RISKS PANEL */}

          <DraggablePanel
            initialPosition={{
              x: layout.xDiagnoses,
              y: layout.topAlignY,
            }}
            className={[
              styles.panelGlass,
              styles.diagnosesPanel,
            ].join(' ')}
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

          {/* NOTES PANEL */}

          <DraggablePanel
            initialPosition={{
              x: layout.xNotes,
              y: layout.topAlignY,
            }}
            className={[
              styles.panelGlass,
              styles.logPanel,
            ].join(' ')}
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

      {/* ================================================
          MODEL RELOAD BUTTON
          ================================================ */}

      {modelScene && (
        <button
          className={styles.reloadBtn}
          onClick={retryModel}
          title="Перезагрузить модель"
          aria-label="Перезагрузить модель"
          data-panel="true"
          type="button"
        >
          <RefreshCw size="1.25rem" />
        </button>
      )}

      {/* ================================================
          MODEL LOADER
          ================================================ */}

      {showOverlay && (
        <div
          className={styles.loaderOverlay}
          role="status"
          aria-live="polite"
        >
          {modelError ? (
            <div className={styles.loaderContent}>
              <div className={styles.loaderError}>
                ОШИБКА ЗАГРУЗКИ МОДЕЛИ
              </div>

              <div className={styles.loaderErrorMessage}>
                {modelError}
              </div>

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
                className={[
                  styles.loaderRing,
                  isIndeterminate
                    ? styles.loaderRingIndeterminate
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                role="progressbar"
                aria-busy={isIndeterminate}
                aria-valuenow={
                  isIndeterminate
                    ? undefined
                    : displayProgress
                }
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
                    strokeDasharray={
                      LOADER_RING_CIRCUMFERENCE
                    }
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>

                <div className={styles.loaderPercent}>
                  {displayProgress}%
                </div>
              </div>

              <div className={styles.loaderLabel}>
                ЗАГРУЗКА МОДЕЛИ
              </div>

              <div className={styles.loaderStats}>
                <div className={styles.loaderBytes}>
                  {bytesLabel}
                </div>

                {speedLabel && (
                  <div className={styles.loaderSpeed}>
                    {speedLabel}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================
          DISCLAIMER
          ================================================ */}

      <div
        className={styles.disclaimer}
        data-panel="true"
      >
        !ДАННЫЙ СЕРВИС НЕ ЯВЛЯЕТСЯ МЕДИЦИНСКОЙ РЕКОМЕНДАЦИЕЙ!
      </div>
    </>
  );
};