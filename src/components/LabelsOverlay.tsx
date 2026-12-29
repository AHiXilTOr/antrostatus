import {
  useEffect,
  useLayoutEffect,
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

interface Viewport {
  width: number;
  height: number;
}

interface LabelSize {
  width: number;
  height: number;
}

interface LayoutInput {
  zoneId: string;
  width: number;
  height: number;
  center: { x: number; y: number };
  storedPosition?: { x: number; y: number };
}

type Side = 'left' | 'right';

interface DragState {
  zoneId: string;
  pointerId: number;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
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

// Пересчёт расположения подписей не чаще 30 раз в секунду.
// Координаты соединительных линий обновляются каждый кадр.

const LAYOUT_UPDATE_INTERVAL = 1000 / 30;

// DOM-препятствия обновляются отдельно от анимации.

const OBSTACLES_UPDATE_INTERVAL = 200;

const PROJECTION_EPSILON = 0.5;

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
  let result = clampRect(
    rect,
    width,
    height,
    padding,
  );

  for (let iteration = 0; iteration < 16; iteration++) {
    const collision = obstacles.find((obstacle) =>
      rectsIntersect(result, obstacle),
    );

    if (!collision) {
      break;
    }

    const left =
      result.x + result.w - collision.x;

    const right =
      collision.x + collision.w - result.x;

    const top =
      result.y + result.h - collision.y;

    const bottom =
      collision.y + collision.h - result.y;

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
// FIND NEAREST LABEL EDGE
// =========================================================

const nearestEdgePoint = (
  center: { x: number; y: number },
  rect: Rect,
): { x: number; y: number } => {
  if (center.x < rect.x) {
    return {
      x: rect.x,
      y: clamp(center.y, rect.y, rect.y + rect.h),
    };
  }

  if (center.x > rect.x + rect.w) {
    return {
      x: rect.x + rect.w,
      y: clamp(center.y, rect.y, rect.y + rect.h),
    };
  }

  if (center.y < rect.y) {
    return {
      x: clamp(center.x, rect.x, rect.x + rect.w),
      y: rect.y,
    };
  }

  if (center.y > rect.y + rect.h) {
    return {
      x: clamp(center.x, rect.x, rect.x + rect.w),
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
      distance: Math.abs(
        center.x - (rect.x + rect.w),
      ),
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
      distance: Math.abs(
        center.y - (rect.y + rect.h),
      ),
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
): Viewport => ({
  width: projection.width,
  height: projection.height,
});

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
// CHOOSE LABEL SIDE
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

  panelRects.forEach((panel) => {
    const intersectsY =
      center.y >= panel.y &&
      center.y <= panel.y + panel.h;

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
    width: number;
    height: number;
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
      : width - item.width - padding
    : side === 'left'
      ? modelRect.x - LABEL_GAP - item.width
      : modelRect.x + modelRect.w + LABEL_GAP;

  if (
    x < padding ||
    x + item.width > width - padding
  ) {
    return null;
  }

  const step = Math.max(
    LABEL_VERTICAL_STEP,
    item.height + 6,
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
        y: item.center.y - item.height / 2 + offset,
        w: item.width,
        h: item.height,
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
// PROJECTION CHANGE DETECTION
// =========================================================

const hasProjectionChanged = (
  current: ProjectionData,
  previous: ProjectionData | null,
): boolean => {
  if (!previous) {
    return true;
  }

  if (
    current.width !== previous.width ||
    current.height !== previous.height ||
    current.zones.length !== previous.zones.length
  ) {
    return true;
  }

  for (
    let zoneIndex = 0;
    zoneIndex < current.zones.length;
    zoneIndex++
  ) {
    const currentZone = current.zones[zoneIndex];
    const previousZone = previous.zones[zoneIndex];

    if (
      currentZone.zoneId !== previousZone.zoneId ||
      currentZone.markers.length !==
        previousZone.markers.length
    ) {
      return true;
    }

    for (
      let markerIndex = 0;
      markerIndex < currentZone.markers.length;
      markerIndex++
    ) {
      const currentMarker =
        currentZone.markers[markerIndex];

      const previousMarker =
        previousZone.markers[markerIndex];

      if (
        Math.abs(currentMarker.x - previousMarker.x) >
          PROJECTION_EPSILON ||
        Math.abs(currentMarker.y - previousMarker.y) >
          PROJECTION_EPSILON
      ) {
        return true;
      }
    }
  }

  return false;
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
    labelPositions,
  } = props;

  const isMobile = useMediaQuery(MOBILE_QUERY);

  // =======================================================
  // REFS
  // =======================================================

  const propsRef = useRef(props);
  propsRef.current = props;

  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;

  const visibleZones = useMemo(
    () =>
      zones.filter(({ zone }) =>
        visibility.get(zone.id),
      ),
    [zones, visibility],
  );

  const visibleZonesRef = useRef(visibleZones);
  visibleZonesRef.current = visibleZones;

  const viewportRef = useRef<Viewport>({
    width: 0,
    height: 0,
  });

  const labelElsRef = useRef(
    new Map<string, HTMLDivElement>(),
  );

  const lineElsRef = useRef(
    new Map<string, (SVGLineElement | null)[]>(),
  );

  const labelSizesRef = useRef(
    new Map<string, LabelSize>(),
  );

  const layoutRef = useRef(
    new Map<string, LayoutItem>(),
  );

  const obstaclesRef = useRef<Rect[]>([]);

  const sideLockRef = useRef(
    new Map<string, Side>(),
  );

  const dragRef = useRef<DragState | null>(null);

  const dragPosRef = useRef<{
    x: number;
    y: number;
  } | null>(null);

  const modalOpenRef = useRef(false);

  const layoutDirtyRef = useRef(true);

  const lastLayoutProjectionRef =
    useRef<ProjectionData | null>(null);

  // =======================================================
  // PROPS CHANGE DETECTION
  // =======================================================

  useEffect(() => {
    layoutDirtyRef.current = true;
  }, [
    zones,
    visibility,
    labelPositions,
    isMobile,
  ]);

  // =======================================================
  // LABEL SIZE CACHE
  // =======================================================

  useLayoutEffect(() => {
    const elements = visibleZones
      .map(({ zone }) => ({
        id: zone.id,
        element: labelElsRef.current.get(zone.id),
      }))
      .filter(
        (
          item,
        ): item is {
          id: string;
          element: HTMLDivElement;
        } => Boolean(item.element),
      );

    const measure = (
      id: string,
      element: HTMLDivElement,
    ) => {
      const rect = element.getBoundingClientRect();

      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }

      const previous = labelSizesRef.current.get(id);

      const next: LabelSize = {
        width: rect.width,
        height: rect.height,
      };

      if (
        !previous ||
        Math.abs(previous.width - next.width) > 0.5 ||
        Math.abs(previous.height - next.height) > 0.5
      ) {
        labelSizesRef.current.set(id, next);
        layoutDirtyRef.current = true;
      }
    };

    let observer: ResizeObserver | null = null;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver((entries) => {
        entries.forEach((entry) => {
          const element =
            entry.target as HTMLDivElement;

          const zoneId =
            element.dataset.zoneId;

          if (zoneId) {
            measure(zoneId, element);
          }
        });
      });
    }

    elements.forEach(({ id, element }) => {
      element.dataset.zoneId = id;

      measure(id, element);

      observer?.observe(element);
    });

    document.fonts?.ready
      .then(() => {
        elements.forEach(({ id, element }) => {
          measure(id, element);
        });
      })
      .catch(() => undefined);

    return () => {
      observer?.disconnect();
    };
  }, [visibleZones, isMobile]);

  // =======================================================
  // UI OBSTACLE CACHE
  // =======================================================

  useEffect(() => {
    const refreshObstacles = () => {
      obstaclesRef.current = getObstacleRects();

      modalOpenRef.current = Boolean(
        document.querySelector(
          '[role="dialog"][aria-modal="true"]',
        ),
      );

      layoutDirtyRef.current = true;
    };

    refreshObstacles();

    const interval = window.setInterval(
      refreshObstacles,
      OBSTACLES_UPDATE_INTERVAL,
    );

    const handleViewportChange = () => {
      refreshObstacles();

      sideLockRef.current.clear();
    };

    window.addEventListener(
      'resize',
      handleViewportChange,
    );

    window.addEventListener(
      'scroll',
      handleViewportChange,
      true,
    );

    let mutationObserver: MutationObserver | null = null;

    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(
        refreshObstacles,
      );

      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
      });
    }

    return () => {
      window.clearInterval(interval);

      window.removeEventListener(
        'resize',
        handleViewportChange,
      );

      window.removeEventListener(
        'scroll',
        handleViewportChange,
        true,
      );

      mutationObserver?.disconnect();
    };
  }, []);

  // =======================================================
  // HIDE ALL LABELS
  // =======================================================

  const hideAll = () => {
    labelElsRef.current.forEach((element) => {
      element.style.visibility = 'hidden';
    });

    lineElsRef.current.forEach((lines) => {
      lines.forEach((line) => {
        if (line) {
          line.style.display = 'none';
        }
      });
    });
  };

  // =======================================================
  // CALCULATE LABEL LAYOUT
  // =======================================================

  const calculateLayout = (
    projection: ProjectionData,
    viewport: Viewport,
  ) => {
    const currentProps = propsRef.current;
    const mobile = isMobileRef.current;

    const padding = mobile
      ? MOBILE_PADDING
      : DESKTOP_PADDING;

    const currentZones =
      visibleZonesRef.current;

    const projectionMap = new Map(
      projection.zones.map((zone) => [
        zone.zoneId,
        zone,
      ]),
    );

    const modelRect = getModelRect(
      projection.zones,
      viewport,
    );

    const visibleIds = new Set(
      currentZones.map(({ zone }) => zone.id),
    );

    // Удаляем блокировки скрытых зон.

    Array.from(sideLockRef.current.keys()).forEach(
      (zoneId) => {
        if (!visibleIds.has(zoneId)) {
          sideLockRef.current.delete(zoneId);
        }
      },
    );

    const fixedItems: {
      zoneId: string;
      rect: Rect;
      center: { x: number; y: number };
    }[] = [];

    const autoItems: LayoutInput[] = [];

    // ===================================================
    // PREPARE LABELS
    // ===================================================

    currentZones.forEach(({ zone }) => {
      const projected =
        projectionMap.get(zone.id);

      const element =
        labelElsRef.current.get(zone.id);

      if (!projected || !element) {
        return;
      }

      const cachedSize =
        labelSizesRef.current.get(zone.id);

      const labelWidth = Math.min(
        cachedSize?.width || MOBILE_MAX_WIDTH,
        Math.max(1, viewport.width - padding * 2),
      );

      const labelHeight =
        cachedSize?.height || 24;

      const activeDrag = dragRef.current;

      const draggedPosition =
        activeDrag?.zoneId === zone.id
          ? dragPosRef.current
          : null;

      const storedPosition = mobile
        ? undefined
        : currentProps.labelPositions.get(zone.id);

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
          width: labelWidth,
          height: labelHeight,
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
      ...obstaclesRef.current,
    ];

    fixedItems.forEach(
      ({ zoneId, rect, center }) => {
        const position = pushOutRect(
          rect,
          obstaclesRef.current,
          viewport.width,
          viewport.height,
          padding,
        );

        const layoutItem: LayoutItem = {
          ...position,
          anchor: nearestEdgePoint(center, position),
        };

        newLayout.set(zoneId, layoutItem);

        occupied.push(position);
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
          obstaclesRef.current,
          viewport.width,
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
        viewport.width,
        viewport.height,
        mobile,
      );

      // Если первая сторона занята,
      // проверяем противоположную.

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
          viewport.width,
          viewport.height,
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

      // Последняя возможность — размещение у края экрана.

      if (!position) {
        const sideX =
          side === 'left'
            ? padding
            : viewport.width - item.width - padding;

        position = pushOutRect(
          {
            x: sideX,
            y: item.center.y - item.height / 2,
            w: item.width,
            h: item.height,
          },
          obstaclesRef.current,
          viewport.width,
          viewport.height,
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
    // APPLY NEW LAYOUT
    // ===================================================

    layoutRef.current = newLayout;

    currentZones.forEach(({ zone }) => {
      const element =
        labelElsRef.current.get(zone.id);

      const layout =
        newLayout.get(zone.id);

      if (!element) {
        return;
      }

      if (layout) {
        element.style.transform =
          `translate3d(${layout.x}px, ${layout.y}px, 0)`;

        element.style.visibility = 'visible';
      } else {
        element.style.visibility = 'hidden';
      }
    });
  };

  // =======================================================
  // UPDATE SVG CONNECTION LINES
  // =======================================================

  const updateLines = (
    projection: ProjectionData,
  ) => {
    const projectionMap = new Map(
      projection.zones.map((zone) => [
        zone.zoneId,
        zone,
      ]),
    );

    visibleZonesRef.current.forEach(({ zone }) => {
      const layout =
        layoutRef.current.get(zone.id);

      const projected =
        projectionMap.get(zone.id);

      const lines =
        lineElsRef.current.get(zone.id) ?? [];

      if (!layout || !projected) {
        lines.forEach((line) => {
          if (line) {
            line.style.display = 'none';
          }
        });

        return;
      }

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

        if (line.style.display === 'none') {
          line.style.display = '';
        }
      });
    });
  };

  // =======================================================
  // ANIMATION LOOP
  // =======================================================

  useEffect(() => {
    let frameId = 0;
    let disposed = false;

    let lastLayoutTime = 0;

    const update = (timestamp: number) => {
      if (disposed) {
        return;
      }

      const projection =
        projectionRef.current;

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

      if (
        viewport.width <= 0 ||
        viewport.height <= 0
      ) {
        hideAll();

        frameId = requestAnimationFrame(update);

        return;
      }

      viewportRef.current = viewport;

      // Модальная шторка перекрывает подписи.

      if (modalOpenRef.current) {
        hideAll();

        frameId = requestAnimationFrame(update);

        return;
      }

      const projectionChanged =
        hasProjectionChanged(
          projection,
          lastLayoutProjectionRef.current,
        );

      const shouldUpdateLayout =
        layoutDirtyRef.current ||
        (
          projectionChanged &&
          timestamp - lastLayoutTime >=
            LAYOUT_UPDATE_INTERVAL
        );

      if (shouldUpdateLayout) {
        calculateLayout(
          projection,
          viewport,
        );

        lastLayoutProjectionRef.current =
          projection;

        lastLayoutTime = timestamp;

        layoutDirtyRef.current = false;
      }

      // Линии обновляются каждый кадр,
      // но поиск DOM-элементов и расчёт столкновений
      // не выполняются каждый раз.

      updateLines(projection);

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

    if (
      !event.isPrimary ||
      (
        event.pointerType === 'mouse' &&
        event.button !== 0
      )
    ) {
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

      width: layout.w,
      height: layout.h,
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
      dragRef.current = null;
      dragPosRef.current = null;
    }
  };

  // =======================================================
  // POINTER MOVE
  // =======================================================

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
    event.stopPropagation();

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
        w: drag.width,
        h: drag.height,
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

    // Мгновенное обновление положения подписи.

    const element =
      labelElsRef.current.get(drag.zoneId);

    if (element) {
      element.style.transform =
        `translate3d(${position.x}px, ${position.y}px, 0)`;
    }

    // Одновременно обновляем линию связи.

    const projected =
      projectionRef.current.zones.find(
        (zone) => zone.zoneId === drag.zoneId,
      );

    if (projected) {
      const layout = layoutRef.current.get(
        drag.zoneId,
      );

      if (layout) {
        layoutRef.current.set(
          drag.zoneId,
          {
            ...position,
            anchor: nearestEdgePoint(
              projected.center,
              position,
            ),
          },
        );
      }
    }
  };

  // =======================================================
  // END DRAGGING
  // =======================================================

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
      // Указатель мог быть освобождён браузером.
    }

    if (position) {
      propsRef.current.onLabelDragEnd(
        drag.zoneId,
        position,
      );
    }
  };

  // =======================================================
  // CANCEL DRAGGING
  // =======================================================

  const handlePointerCancel = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    handlePointerUp(event);
  };

  // =======================================================
  // LABEL STYLE
  // =======================================================

  const baseLabelStyle: CSSProperties = {
    position: 'absolute',

    left: 0,
    top: 0,

    display: 'block',

    visibility: 'hidden',

    boxSizing: 'border-box',

    width: 'max-content',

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

    whiteSpace: 'normal',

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
      role="group"
      aria-label="Подписи зон риска"
    >
      {/* ===============================================
          SVG CONNECTION LINES
          =============================================== */}

      <svg
        width="100%"
        height="100%"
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
            data-zone-id={zone.id}
            aria-label={`${zone.label}: ${risk.percentage}%`}
            title={`${zone.label}: ${risk.percentage}%`}
            onPointerDown={(event) =>
              handlePointerDown(event, zone.id)
            }
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onLostPointerCapture={handlePointerCancel}
          >
            {zone.label} · {risk.percentage}%
          </div>
        );
      })}
    </div>
  );
};