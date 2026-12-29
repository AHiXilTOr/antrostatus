import {
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import {
  SEVERITY_COLORS,
  type BodyZone,
  type Severity,
  type ZoneRisk,
} from '../data/zones';

import { useMediaQuery } from '../hooks/useMediaQuery';

// =========================================================
// TYPES
// =========================================================

export interface ProjectedZone {
  zoneId: string;
  label: string;
  percentage: number;
  severity: Severity;
  markers: { x: number; y: number }[];
  center: { x: number; y: number };
}

export interface ProjectionData {
  width: number;
  height: number;
  zones: ProjectedZone[];
}

interface LabelsOverlayProps {
  zones: { zone: BodyZone; risk: ZoneRisk }[];
  visibility: Map<string, boolean>;
  labelPositions: Map<string, { x: number; y: number }>;
  projectionRef: MutableRefObject<ProjectionData>;
  onLabelDragEnd: (
    zoneId: string,
    pos: { x: number; y: number },
  ) => void;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LayoutItem extends Rect {
  anchor: { x: number; y: number };
}

type Side = 'left' | 'right';

interface DragState {
  zoneId: string;
  pointerId: number;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  w: number;
  h: number;
}

interface Viewport {
  width: number;
  height: number;
}

// =========================================================
// RESPONSIVE SETTINGS
// =========================================================

const MOBILE_QUERY = '(max-width: 900px)';

const DESKTOP_PADDING = 8;
const MOBILE_PADDING = 5;

const LABEL_GAP = 10;
const LABEL_VERTICAL_STEP = 28;

const MOBILE_MAX_WIDTH = 180;
const DESKTOP_MAX_WIDTH = 250;

// =========================================================
// GEOMETRY HELPERS
// =========================================================

const clamp = (
  value: number,
  min: number,
  max: number,
): number => {
  return Math.max(min, Math.min(max, value));
};

const rectsIntersect = (
  a: Rect,
  b: Rect,
): boolean => {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
};

const expandRect = (
  rect: Rect,
  padding: number,
): Rect => ({
  x: rect.x - padding,
  y: rect.y - padding,
  w: rect.w + padding * 2,
  h: rect.h + padding * 2,
});

const clampRect = (
  rect: Rect,
  width: number,
  height: number,
  padding: number,
): Rect => ({
  ...rect,
  x: clamp(
    rect.x,
    padding,
    Math.max(padding, width - rect.w - padding),
  ),
  y: clamp(
    rect.y,
    padding,
    Math.max(padding, height - rect.h - padding),
  ),
});

// =========================================================
// PUSH LABEL AWAY FROM OBSTACLES
// =========================================================

const pushOutRect = (
  rect: Rect,
  obstacles: Rect[],
  width: number,
  height: number,
  padding: number,
): Rect => {
  let result = { ...rect };

  for (let iteration = 0; iteration < 16; iteration++) {
    const collision = obstacles.find((obstacle) =>
      rectsIntersect(result, obstacle),
    );

    if (!collision) {
      break;
    }

    const left = result.x + result.w - collision.x;
    const right = collision.x + collision.w - result.x;
    const top = result.y + result.h - collision.y;
    const bottom = collision.y + collision.h - result.y;

    const smallest = Math.min(
      left,
      right,
      top,
      bottom,
    );

    if (smallest === left) {
      result.x -= left + padding;
    } else if (smallest === right) {
      result.x += right + padding;
    } else if (smallest === top) {
      result.y -= top + padding;
    } else {
      result.y += bottom + padding;
    }

    result = clampRect(
      result,
      width,
      height,
      padding,
    );
  }

  return result;
};

// =========================================================
// ANCHOR POINT
// =========================================================

const nearestEdgePoint = (
  center: { x: number; y: number },
  rect: Rect,
): { x: number; y: number } => {
  if (center.x < rect.x) {
    return {
      x: rect.x,
      y: clamp(
        center.y,
        rect.y,
        rect.y + rect.h,
      ),
    };
  }

  if (center.x > rect.x + rect.w) {
    return {
      x: rect.x + rect.w,
      y: clamp(
        center.y,
        rect.y,
        rect.y + rect.h,
      ),
    };
  }

  if (center.y < rect.y) {
    return {
      x: clamp(
        center.x,
        rect.x,
        rect.x + rect.w,
      ),
      y: rect.y,
    };
  }

  if (center.y > rect.y + rect.h) {
    return {
      x: clamp(
        center.x,
        rect.x,
        rect.x + rect.w,
      ),
      y: rect.y + rect.h,
    };
  }

  const distances = [
    {
      distance: Math.abs(center.x - rect.x),
      point: {
        x: rect.x,
        y: center.y,
      },
    },
    {
      distance: Math.abs(center.x - (rect.x + rect.w)),
      point: {
        x: rect.x + rect.w,
        y: center.y,
      },
    },
    {
      distance: Math.abs(center.y - rect.y),
      point: {
        x: center.x,
        y: rect.y,
      },
    },
    {
      distance: Math.abs(center.y - (rect.y + rect.h)),
      point: {
        x: center.x,
        y: rect.y + rect.h,
      },
    },
  ];

  distances.sort(
    (a, b) => a.distance - b.distance,
  );

  return distances[0].point;
};

// =========================================================
// VIEWPORT
// =========================================================

const getViewport = (
  projection: ProjectionData,
): Viewport => {
  const width =
    projection.width ||
    document.documentElement.clientWidth ||
    window.innerWidth;

  const height =
    projection.height ||
    document.documentElement.clientHeight ||
    window.innerHeight;

  return {
    width,
    height,
  };
};

// =========================================================
// UI OBSTACLES
// =========================================================

const getObstacleRects = (): Rect[] => {
  const selectors = [
    '[data-panel="true"]',
    'nav[aria-label="Основная навигация"]',
    '[role="dialog"][aria-modal="true"]',
  ];

  const elements = new Set<Element>();

  selectors.forEach((selector) => {
    document
      .querySelectorAll(selector)
      .forEach((element) => {
        elements.add(element);
      });
  });

  const obstacles: Rect[] = [];

  elements.forEach((element) => {
    const rect = element.getBoundingClientRect();

    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const style = window.getComputedStyle(element);

    if (
      style.display === 'none' ||
      style.visibility === 'hidden'
    ) {
      return;
    }

    obstacles.push(
      expandRect(
        {
          x: rect.left,
          y: rect.top,
          w: rect.width,
          h: rect.height,
        },
        8,
      ),
    );
  });

  return obstacles;
};

// =========================================================
// MODEL BOUNDS
// =========================================================

const getModelRect = (
  zones: ProjectedZone[],
  viewport: Viewport,
): Rect => {
  const markers = zones.flatMap((zone) =>
    zone.markers.filter(
      (marker) =>
        Number.isFinite(marker.x) &&
        Number.isFinite(marker.y),
    ),
  );

  if (markers.length === 0) {
    return {
      x: viewport.width * 0.25,
      y: viewport.height * 0.18,
      w: viewport.width * 0.5,
      h: viewport.height * 0.64,
    };
  }

  const minX = Math.min(
    ...markers.map((point) => point.x),
  );

  const maxX = Math.max(
    ...markers.map((point) => point.x),
  );

  const minY = Math.min(
    ...markers.map((point) => point.y),
  );

  const maxY = Math.max(
    ...markers.map((point) => point.y),
  );

  return {
    x: minX - 18,
    y: minY - 18,
    w: Math.max(1, maxX - minX + 36),
    h: Math.max(1, maxY - minY + 36),
  };
};

// =========================================================
// SIDE SELECTION
// =========================================================

const pickSide = (
  center: { x: number; y: number },
  modelRect: Rect,
  panelRects: Rect[],
  width: number,
  mobile: boolean,
): Side => {
  const leftEdge = modelRect.x;
  const rightEdge = modelRect.x + modelRect.w;

  let leftSpace = Math.max(0, leftEdge);
  let rightSpace = Math.max(0, width - rightEdge);

  const markerY = center.y;

  panelRects.forEach((panel) => {
    const intersectsY =
      markerY >= panel.y &&
      markerY <= panel.y + panel.h;

    if (!intersectsY) {
      return;
    }

    const panelCenter = panel.x + panel.w / 2;

    if (panelCenter < width / 2) {
      leftSpace = Math.max(
        0,
        leftSpace - panel.w,
      );
    } else {
      rightSpace = Math.max(
        0,
        rightSpace - panel.w,
      );
    }
  });

  if (leftSpace > rightSpace + 20) {
    return 'left';
  }

  if (rightSpace > leftSpace + 20) {
    return 'right';
  }

  if (mobile) {
    return center.x < width / 2
      ? 'right'
      : 'left';
  }

  return center.x < width / 2
    ? 'left'
    : 'right';
};

// =========================================================
// FIND FREE LABEL POSITION
// =========================================================

const findSidePlacement = (
  side: Side,
  item: {
    w: number;
    h: number;
    center: { x: number; y: number };
  },
  modelRect: Rect,
  occupied: Rect[],
  width: number,
  height: number,
  mobile: boolean,
): Rect | null => {
  const padding = mobile
    ? MOBILE_PADDING
    : DESKTOP_PADDING;

  const x = mobile
    ? side === 'left'
      ? padding
      : width - item.w - padding
    : side === 'left'
      ? modelRect.x - LABEL_GAP - item.w
      : modelRect.x + modelRect.w + LABEL_GAP;

  if (
    x < padding ||
    x + item.w > width - padding
  ) {
    return null;
  }

  const step = Math.max(
    LABEL_VERTICAL_STEP,
    item.h + 6,
  );

  for (let index = 0; index < 31; index++) {
    let offset = 0;

    if (index > 0) {
      const distance = Math.ceil(index / 2) * step;

      offset =
        index % 2 === 1
          ? -distance
          : distance;
    }

    const candidate = clampRect(
      {
        x,
        y: item.center.y - item.h / 2 + offset,
        w: item.w,
        h: item.h,
      },
      width,
      height,
      padding,
    );

    const collides = occupied.some((rect) =>
      rectsIntersect(candidate, rect),
    );

    if (!collides) {
      return candidate;
    }
  }

  return null;
};

// =========================================================
// COMPONENT
// =========================================================

export const LabelsOverlay = (
  props: LabelsOverlayProps,
) => {
  const {
    zones,
    visibility,
    projectionRef,
  } = props;

  const isMobile = useMediaQuery(MOBILE_QUERY);

  // =======================================================
  // REFS
  // =======================================================

  const propsRef = useRef(props);
  propsRef.current = props;

  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;

  const viewportRef = useRef<Viewport>({
    width: 0,
    height: 0,
  });

  const labelElsRef =
    useRef<Map<string, HTMLDivElement>>(
      new Map(),
    );

  const lineElsRef =
    useRef<Map<string, (SVGLineElement | null)[]>>(
      new Map(),
    );

  const layoutRef =
    useRef<Map<string, LayoutItem>>(
      new Map(),
    );

  const obstaclesRef =
    useRef<Rect[]>([]);

  const sideLockRef =
    useRef<Map<string, Side>>(
      new Map(),
    );

  const lastViewportRef =
    useRef<Viewport>({
      width: 0,
      height: 0,
    });

  const dragRef =
    useRef<DragState | null>(null);

  const dragPosRef =
    useRef<{ x: number; y: number } | null>(
      null,
    );

  // =======================================================
  // VISIBLE ZONES
  // =======================================================

  const visibleZones = useMemo(() => {
    return zones.filter(({ zone }) =>
      visibility.get(zone.id),
    );
  }, [zones, visibility]);

  // =======================================================
  // UPDATE PROJECTION AND LABEL POSITIONS
  // =======================================================

  useEffect(() => {
    let frameId = 0;
    let disposed = false;

    const hideAll = () => {
      labelElsRef.current.forEach((element) => {
        element.style.display = 'none';
      });

      lineElsRef.current.forEach((lines) => {
        lines.forEach((line) => {
          if (line) {
            line.style.display = 'none';
          }
        });
      });
    };

    const update = () => {
      if (disposed) {
        return;
      }

      const currentProps = propsRef.current;

      const projection = projectionRef.current;

      if (
        !projection ||
        !projection.zones ||
        projection.zones.length === 0
      ) {
        hideAll();

        frameId = requestAnimationFrame(update);
        return;
      }

      const viewport = getViewport(projection);

      viewportRef.current = viewport;

      const { width, height } = viewport;

      if (width <= 0 || height <= 0) {
        hideAll();

        frameId = requestAnimationFrame(update);
        return;
      }

      // Сброс блокировок сторон при изменении
      // размеров окна или ориентации устройства.

      const previousViewport =
        lastViewportRef.current;

      if (
        Math.abs(previousViewport.width - width) > 2 ||
        Math.abs(previousViewport.height - height) > 2
      ) {
        sideLockRef.current.clear();
        lastViewportRef.current = viewport;
      }

      // Если открыта модальная мобильная шторка,
      // скрываем подписи, чтобы они не мешали диалогу.

      const dialogOpen = Boolean(
        document.querySelector(
          '[role="dialog"][aria-modal="true"]',
        ),
      );

      if (dialogOpen) {
        hideAll();

        frameId = requestAnimationFrame(update);
        return;
      }

      const mobile = isMobileRef.current;

      const padding = mobile
        ? MOBILE_PADDING
        : DESKTOP_PADDING;

      const obstacles = getObstacleRects();

      obstaclesRef.current = obstacles;

      const projectionMap = new Map(
        projection.zones.map((zone) => [
          zone.zoneId,
          zone,
        ]),
      );

      // Границы области, которую занимает модель.

      const modelRect = getModelRect(
        projection.zones,
        viewport,
      );

      const visibleIds = new Set<string>();

      currentProps.zones.forEach(({ zone }) => {
        if (currentProps.visibility.get(zone.id)) {
          visibleIds.add(zone.id);
        }
      });

      // Удаляем блокировки скрытых зон.

      Array.from(sideLockRef.current.keys()).forEach(
        (zoneId) => {
          if (!visibleIds.has(zoneId)) {
            sideLockRef.current.delete(zoneId);
          }
        },
      );

      // ===================================================
      // FIXED AND AUTOMATIC LABELS
      // ===================================================

      const fixedItems: {
        zoneId: string;
        rect: Rect;
        center: { x: number; y: number };
      }[] = [];

      const autoItems: {
        zoneId: string;
        w: number;
        h: number;
        center: { x: number; y: number };
      }[] = [];

      currentProps.zones.forEach(({ zone }) => {
        if (!visibleIds.has(zone.id)) {
          return;
        }

        const projected =
          projectionMap.get(zone.id);

        if (!projected) {
          return;
        }

        const element =
          labelElsRef.current.get(zone.id);

        if (!element) {
          return;
        }

        const labelWidth = Math.min(
          element.offsetWidth || 130,
          width - padding * 2,
        );

        const labelHeight =
          element.offsetHeight || 24;

        const activeDrag = dragRef.current;

        // Сохранённые координаты используем на десктопе.
        // На мобильном экране автоматически размещаем
        // подписи заново, чтобы не переносить старые
        // координаты с широкого монитора.

        const storedPosition =
          !mobile
            ? currentProps.labelPositions.get(zone.id)
            : undefined;

        const draggedPosition =
          activeDrag?.zoneId === zone.id
            ? dragPosRef.current
            : null;

        const fixedPosition =
          draggedPosition || storedPosition;

        if (fixedPosition) {
          fixedItems.push({
            zoneId: zone.id,
            rect: {
              x: fixedPosition.x,
              y: fixedPosition.y,
              w: labelWidth,
              h: labelHeight,
            },
            center: projected.center,
          });
        } else {
          autoItems.push({
            zoneId: zone.id,
            w: labelWidth,
            h: labelHeight,
            center: projected.center,
          });
        }
      });

      // ===================================================
      // PLACE FIXED LABELS
      // ===================================================

      const newLayout =
        new Map<string, LayoutItem>();

      const occupied: Rect[] = [
        modelRect,
        ...obstacles,
      ];

      const fixedObstacles = [
        ...obstacles,
      ];

      fixedItems.forEach(
        ({ zoneId, rect, center }) => {
          const pushed = pushOutRect(
            rect,
            fixedObstacles,
            width,
            height,
            padding,
          );

          const item: LayoutItem = {
            ...pushed,
            anchor: nearestEdgePoint(center, pushed),
          };

          newLayout.set(zoneId, item);

          occupied.push(pushed);
          fixedObstacles.push(pushed);
        },
      );

      // ===================================================
      // PLACE AUTOMATIC LABELS
      // ===================================================

      autoItems.forEach((item) => {
        let side =
          sideLockRef.current.get(item.zoneId);

        if (!side) {
          side = pickSide(
            item.center,
            modelRect,
            obstacles,
            width,
            mobile,
          );

          sideLockRef.current.set(
            item.zoneId,
            side,
          );
        }

        let position = findSidePlacement(
          side,
          item,
          modelRect,
          occupied,
          width,
          height,
          mobile,
        );

        // Если выбранная сторона занята,
        // пробуем противоположную.

        if (!position) {
          const oppositeSide: Side =
            side === 'left'
              ? 'right'
              : 'left';

          position = findSidePlacement(
            oppositeSide,
            item,
            modelRect,
            occupied,
            width,
            height,
            mobile,
          );

          if (position) {
            side = oppositeSide;

            sideLockRef.current.set(
              item.zoneId,
              side,
            );
          }
        }

        // Последний вариант: размещение без учёта модели.
        // Это особенно важно для узких телефонов,
        // где свободного пространства по бокам нет.

        if (!position) {
          const sideX =
            side === 'left'
              ? padding
              : width - item.w - padding;

          position = pushOutRect(
            {
              x: sideX,
              y: item.center.y - item.h / 2,
              w: item.w,
              h: item.h,
            },
            [
              ...occupied.filter(
                (rect) => rect !== modelRect,
              ),
            ],
            width,
            height,
            padding,
          );
        }

        const layoutItem: LayoutItem = {
          ...position,
          anchor: nearestEdgePoint(
            item.center,
            position,
          ),
        };

        newLayout.set(
          item.zoneId,
          layoutItem,
        );

        occupied.push(position);
      });

      // ===================================================
      // APPLY LAYOUT TO DOM
      // ===================================================

      layoutRef.current = newLayout;

      currentProps.zones.forEach(({ zone }) => {
        const element =
          labelElsRef.current.get(zone.id);

        const layout =
          newLayout.get(zone.id);

        if (element) {
          if (layout && visibleIds.has(zone.id)) {
            element.style.transform =
              `translate3d(${layout.x}px, ${layout.y}px, 0)`;

            element.style.display = 'block';
          } else {
            element.style.display = 'none';
          }
        }

        const lines =
          lineElsRef.current.get(zone.id) ?? [];

        const projected =
          projectionMap.get(zone.id);

        if (layout && projected) {
          lines.forEach((line, index) => {
            const marker =
              projected.markers[index];

            if (!line || !marker) {
              return;
            }

            line.setAttribute(
              'x1',
              String(marker.x),
            );

            line.setAttribute(
              'y1',
              String(marker.y),
            );

            line.setAttribute(
              'x2',
              String(layout.anchor.x),
            );

            line.setAttribute(
              'y2',
              String(layout.anchor.y),
            );

            line.style.display = '';
          });
        } else {
          lines.forEach((line) => {
            if (line) {
              line.style.display = 'none';
            }
          });
        }
      });

      frameId = requestAnimationFrame(update);
    };

    frameId = requestAnimationFrame(update);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
    };
  }, [projectionRef]);

  // =======================================================
  // DESKTOP DRAGGING
  // =======================================================

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    zoneId: string,
  ) => {
    if (isMobileRef.current) {
      return;
    }

    const layout =
      layoutRef.current.get(zoneId);

    if (!layout) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    dragRef.current = {
      zoneId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origX: layout.x,
      origY: layout.y,
      w: layout.w,
      h: layout.h,
    };

    dragPosRef.current = {
      x: layout.x,
      y: layout.y,
    };

    try {
      event.currentTarget.setPointerCapture(
        event.pointerId,
      );
    } catch {
      // Pointer capture может быть недоступен
      // в отдельных старых браузерах.
    }
  };

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;

    if (
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return;
    }

    event.preventDefault();

    const viewport = viewportRef.current;

    const rawX =
      drag.origX +
      event.clientX -
      drag.startX;

    const rawY =
      drag.origY +
      event.clientY -
      drag.startY;

    const position = pushOutRect(
      {
        x: rawX,
        y: rawY,
        w: drag.w,
        h: drag.h,
      },
      obstaclesRef.current,
      viewport.width,
      viewport.height,
      DESKTOP_PADDING,
    );

    dragPosRef.current = {
      x: position.x,
      y: position.y,
    };
  };

  const handlePointerUp = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;

    if (
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const position = dragPosRef.current;

    dragRef.current = null;
    dragPosRef.current = null;

    try {
      if (
        event.currentTarget.hasPointerCapture(
          event.pointerId,
        )
      ) {
        event.currentTarget.releasePointerCapture(
          event.pointerId,
        );
      }
    } catch {
      // Безопасное завершение перетаскивания.
    }

    if (position) {
      propsRef.current.onLabelDragEnd(
        drag.zoneId,
        position,
      );
    }
  };

  // =======================================================
  // LABEL STYLE
  // =======================================================

  const baseLabelStyle: CSSProperties = {
    position: 'absolute',

    left: 0,
    top: 0,

    display: 'none',

    boxSizing: 'border-box',

    maxWidth: isMobile
      ? `min(${MOBILE_MAX_WIDTH}px, calc(44vw - 8px))`
      : `${DESKTOP_MAX_WIDTH}px`,

    padding: isMobile
      ? '5px 7px'
      : '4px 8px',

    background: 'var(--glass-bg)',

    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',

    borderStyle: 'solid',
    borderWidth: '1px',
    borderLeftWidth: '3px',

    borderRadius: '6px',

    fontSize: isMobile
      ? '0.625rem'
      : '0.6875rem',

    fontWeight: 600,

    lineHeight: 1.3,

    letterSpacing: '0.35px',

    textTransform: 'uppercase',

    whiteSpace: isMobile
      ? 'normal'
      : 'nowrap',

    overflowWrap: 'anywhere',

    wordBreak: 'normal',

    boxShadow:
      '0 4px 12px rgba(0,0,0,0.15)',

    userSelect: 'none',
    WebkitUserSelect: 'none',

    pointerEvents: isMobile
      ? 'none'
      : 'auto',

    cursor: isMobile
      ? 'default'
      : 'grab',

    touchAction: isMobile
      ? 'auto'
      : 'none',

    willChange: 'transform',

    zIndex: 91,
  };

  // =======================================================
  // RENDER
  // =======================================================

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,

        width: '100%',
        height: '100%',

        overflow: 'hidden',

        pointerEvents: 'none',

        zIndex: 90,
      }}
      aria-label="Подписи зон риска"
    >
      {/* ===============================================
          CONNECTION LINES
          =============================================== */}

      <svg
        width="100%"
        height="100%"
        viewBox={
          viewportRef.current.width > 0 &&
          viewportRef.current.height > 0
            ? `0 0 ${viewportRef.current.width} ${viewportRef.current.height}`
            : undefined
        }
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          inset: 0,

          width: '100%',
          height: '100%',

          overflow: 'visible',

          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        {visibleZones.map(({ zone, risk }) => {
          const color =
            SEVERITY_COLORS[risk.severity];

          return (
            <g key={zone.id}>
              {zone.points.map((_, index) => (
                <line
                  key={index}
                  ref={(element) => {
                    const lines =
                      lineElsRef.current.get(zone.id) ?? [];

                    lines[index] = element;

                    lineElsRef.current.set(
                      zone.id,
                      lines,
                    );
                  }}
                  stroke={color}
                  strokeWidth={isMobile ? 1 : 1.5}
                  strokeOpacity={isMobile ? 0.65 : 0.8}
                  strokeLinecap="round"
                  style={{
                    display: 'none',
                  }}
                />
              ))}
            </g>
          );
        })}
      </svg>

      {/* ===============================================
          LABELS
          =============================================== */}

      {visibleZones.map(({ zone, risk }) => {
        const color =
          SEVERITY_COLORS[risk.severity];

        return (
          <div
            key={zone.id}
            ref={(element) => {
              if (element) {
                labelElsRef.current.set(
                  zone.id,
                  element,
                );
              } else {
                labelElsRef.current.delete(
                  zone.id,
                );
              }
            }}
            style={{
              ...baseLabelStyle,

              borderColor: color,
              borderLeftColor: color,

              color,
            }}
            aria-label={`${zone.label}: ${risk.percentage}%`}
            title={`${zone.label}: ${risk.percentage}%`}
            onPointerDown={(event) =>
              handlePointerDown(event, zone.id)
            }
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {zone.label} · {risk.percentage}%
          </div>
        );
      })}
    </div>
  );
};