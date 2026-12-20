// src/components/LabelsOverlay.tsx
import {
  useEffect, useRef,
  type CSSProperties, type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  SEVERITY_COLORS,
  type BodyZone,
  type Severity,
  type ZoneRisk,
} from '../data/zones';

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
  projectionRef: React.MutableRefObject<ProjectionData>;
  onLabelDragEnd: (zoneId: string, pos: { x: number; y: number }) => void;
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

const rectsIntersect = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

// сдвигает прямоугольник минимально, чтобы он не пересекал препятствия и не выходил за экран
const pushOutRect = (
  rect: Rect,
  obstacles: Rect[],
  width: number,
  height: number,
): Rect => {
  let { x, y, w, h } = rect;
  for (let iter = 0; iter < 10; iter++) {
    let hit: Rect | null = null;
    for (const o of obstacles) {
      if (rectsIntersect({ x, y, w, h }, o)) {
        hit = o;
        break;
      }
    }
    if (!hit) break;

    const overlapLeft = x + w - hit.x;
    const overlapRight = hit.x + hit.w - x;
    const overlapTop = y + h - hit.y;
    const overlapBottom = hit.y + hit.h - y;
    const min = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

    if (min === overlapLeft) x -= overlapLeft;
    else if (min === overlapRight) x += overlapRight;
    else if (min === overlapTop) y -= overlapTop;
    else y += overlapBottom;
  }

  x = clamp(x, 4, Math.max(4, width - w - 4));
  y = clamp(y, 4, Math.max(4, height - h - 4));
  return { x, y, w, h };
};

const nearestEdgePoint = (
  center: { x: number; y: number },
  rect: Rect,
): { x: number; y: number } => {
  const { x, y, w, h } = rect;
  if (center.x < x) return { x, y: clamp(center.y, y, y + h) };
  if (center.x > x + w) return { x: x + w, y: clamp(center.y, y, y + h) };
  if (center.y < y) return { x: clamp(center.x, x, x + w), y };
  if (center.y > y + h) return { x: clamp(center.x, x, x + w), y: y + h };
  return { x: center.x, y: center.y };
};

// граница с панелью на конкретной высоте (панели бывают не на всю высоту экрана)
const getSideLimitAtY = (
  y: number,
  itemH: number,
  side: Side,
  panelRects: Rect[],
  width: number,
): number => {
  const testY = y + itemH / 2;
  if (side === 'left') {
    let limit = 8;
    for (const pr of panelRects) {
      const cx = pr.x + pr.w / 2;
      const yOverlap = testY > pr.y && testY < pr.y + pr.h;
      if (yOverlap && cx < width / 2) {
        limit = Math.max(limit, pr.x + pr.w + 8);
      }
    }
    return limit;
  }
  let limit = width - 8;
  for (const pr of panelRects) {
    const cx = pr.x + pr.w / 2;
    const yOverlap = testY > pr.y && testY < pr.y + pr.h;
    if (yOverlap && cx >= width / 2) {
      limit = Math.min(limit, pr.x - 8);
    }
  }
  return limit;
};

// выбираем сторону один раз: где больше места на высоте подписи, при равенстве — по половине экрана
const pickSide = (
  center: { x: number; y: number },
  modelRect: Rect,
  panelRects: Rect[],
  width: number,
): Side => {
  const getSpace = (side: Side): number => {
    const edge = getSideLimitAtY(center.y, 24, side, panelRects, width);
    if (side === 'left') return Math.max(0, modelRect.x - 8 - edge);
    return Math.max(0, edge - (modelRect.x + modelRect.w + 8));
  };
  const leftSpace = getSpace('left');
  const rightSpace = getSpace('right');
  if (leftSpace > rightSpace + 40) return 'left';
  if (rightSpace > leftSpace + 40) return 'right';
  return center.x < width / 2 ? 'left' : 'right';
};

// размещение на закреплённой стороне
const findSidePlacement = (
  side: Side,
  item: { w: number; h: number; center: { x: number; y: number } },
  modelRect: Rect,
  occupied: Rect[],
  panelRects: Rect[],
  width: number,
  height: number,
): Rect => {
  const step = 24;
  const yAttempts = 25;
  const xAttempts = 10;
  const pad = 8;
  const clampY = (y: number) =>
    clamp(y, 8, Math.max(8, height - item.h - 8));
  const baseY = item.center.y - item.h / 2;

  const tryAt = (x: number, baseYc: number): Rect | null => {
    if (x < 4 || x + item.w > width - 4) return null;
    for (let k = 0; k < yAttempts; k++) {
      const dy =
        k === 0
          ? 0
          : k % 2 === 1
            ? -Math.ceil(k / 2) * step
            : Math.ceil(k / 2) * step;
      const y = clampY(baseYc + dy);
      const sideLimit = getSideLimitAtY(y, item.h, side, panelRects, width);
      if (side === 'left' && x < sideLimit) continue;
      if (side === 'right' && x + item.w > sideLimit) continue;
      const r = { x, y, w: item.w, h: item.h };
      if (!occupied.some((o) => rectsIntersect(r, o))) return r;
    }
    return null;
  };

  if (side === 'left') {
    const maxX = modelRect.x - pad - item.w;
    for (let i = 0; i < xAttempts; i++) {
      const x = maxX - i * step;
      if (x < 4) break;
      const r = tryAt(x, baseY);
      if (r) return r;
    }
    const fbX = clamp(maxX, 4, width - item.w - 4);
    const r = tryAt(fbX, baseY);
    if (r) return r;
    return { x: fbX, y: clampY(baseY), w: item.w, h: item.h };
  }

  const minX = modelRect.x + modelRect.w + pad;
  for (let i = 0; i < xAttempts; i++) {
    const x = minX + i * step;
    if (x + item.w > width - 4) break;
    const r = tryAt(x, baseY);
    if (r) return r;
  }
  const fbX = clamp(minX, 4, width - item.w - 4);
  const r = tryAt(fbX, baseY);
  if (r) return r;
  return { x: fbX, y: clampY(baseY), w: item.w, h: item.h };
};

export const LabelsOverlay = (props: LabelsOverlayProps) => {
  const { zones, visibility, projectionRef, onLabelDragEnd } = props;

  const propsRef = useRef(props);
  propsRef.current = props;

  const labelElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const lineElsRef = useRef<Map<string, (SVGLineElement | null)[]>>(new Map());
  const layoutRef = useRef<Map<string, LayoutItem>>(new Map());
  const obstaclesRef = useRef<Rect[]>([]);
  // закреплённая сторона для каждой видимой зоны; сбрасывается при скрытии
  const sideLockRef = useRef<Map<string, Side>>(new Map());

  const dragRef = useRef<{
    zoneId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    w: number;
    h: number;
  } | null>(null);
  const dragPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      const {
        zones: pZones,
        visibility: pVisibility,
        labelPositions: pLabelPositions,
      } = propsRef.current;

      const data = projectionRef.current;
      const width = window.innerWidth;
      const height = window.innerHeight;

      if (!data || data.zones.length === 0) {
        labelElsRef.current.forEach((el) => {
          el.style.display = 'none';
        });
        lineElsRef.current.forEach((arr) => {
          arr.forEach((line) => {
            if (line) line.style.display = 'none';
          });
        });
        raf = requestAnimationFrame(update);
        return;
      }

      const projMap = new Map(data.zones.map((z) => [z.zoneId, z]));

      // панели/кнопки
      const panelNodes = document.querySelectorAll('[data-panel="true"]');
      const panelRects: Rect[] = [];
      panelNodes.forEach((node) => {
        const r = (node as HTMLElement).getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          panelRects.push({
            x: r.left - 6,
            y: r.top - 6,
            w: r.width + 12,
            h: r.height + 12,
          });
        }
      });

      // рамка модели
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      data.zones.forEach((z) => {
        z.markers.forEach((m) => {
          if (m.x < minX) minX = m.x;
          if (m.x > maxX) maxX = m.x;
          if (m.y < minY) minY = m.y;
          if (m.y > maxY) maxY = m.y;
        });
      });

      const modelRect: Rect = Number.isFinite(minX)
        ? {
            x: minX - 16,
            y: minY - 16,
            w: maxX - minX + 32,
            h: maxY - minY + 32,
          }
        : { x: width / 2 - 80, y: height * 0.2, w: 160, h: height * 0.6 };

      const obstacles: Rect[] = [...panelRects, modelRect];
      obstaclesRef.current = obstacles;

      // ---- какие зоны видимы прямо сейчас ----
      const visibleIds = new Set<string>();
      pZones.forEach(({ zone }) => {
        if (pVisibility.get(zone.id)) visibleIds.add(zone.id);
      });

      // если зона скрылась — снимаем замок стороны, чтобы при повторном показе сторона пересчиталась
      for (const id of Array.from(sideLockRef.current.keys())) {
        if (!visibleIds.has(id)) {
          sideLockRef.current.delete(id);
        }
      }

      // ---- фиксированные (перетащенные или ранее закреплённые) ----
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

      pZones.forEach(({ zone }) => {
        if (!visibleIds.has(zone.id)) return;
        const pd = projMap.get(zone.id);
        if (!pd) return;
        const el = labelElsRef.current.get(zone.id);
        const w = el ? el.offsetWidth : 130;
        const h = el ? el.offsetHeight : 24;

        const drag = dragRef.current;
        let fixedPos: { x: number; y: number } | null = null;
        if (drag && drag.zoneId === zone.id && dragPosRef.current) {
          fixedPos = dragPosRef.current;
        } else {
          const stored = pLabelPositions.get(zone.id);
          if (stored) fixedPos = stored;
        }

        if (fixedPos) {
          fixedItems.push({
            zoneId: zone.id,
            rect: { x: fixedPos.x, y: fixedPos.y, w, h },
            center: pd.center,
          });
        } else {
          autoItems.push({ zoneId: zone.id, w, h, center: pd.center });
        }
      });

      const newLayout = new Map<string, LayoutItem>();
      const occupied: Rect[] = [...obstacles];

      // фиксированные — выталкиваем из препятствий, добавляем в occupied
      fixedItems.forEach(({ zoneId, rect, center }) => {
        const pushed = pushOutRect(rect, obstacles, width, height);
        newLayout.set(zoneId, {
          ...pushed,
          anchor: nearestEdgePoint(center, pushed),
        });
        occupied.push({ x: pushed.x, y: pushed.y, w: pushed.w, h: pushed.h });
      });

      // авто: сначала фиксируем сторону (если ещё не закреплена), потом раскладываем
      // порядок — по zoneId, чтобы расположение было детерминированным
      autoItems.sort((a, b) => a.zoneId.localeCompare(b.zoneId));

      autoItems.forEach((item) => {
        let side = sideLockRef.current.get(item.zoneId);
        if (!side) {
          side = pickSide(item.center, modelRect, panelRects, width);
          sideLockRef.current.set(item.zoneId, side);
        }

        const rect = findSidePlacement(
          side,
          item,
          modelRect,
          occupied,
          panelRects,
          width,
          height,
        );
        newLayout.set(item.zoneId, {
          ...rect,
          anchor: nearestEdgePoint(item.center, rect),
        });
        occupied.push(rect);
      });

      layoutRef.current = newLayout;

      // ---- применяем к DOM ----
      pZones.forEach(({ zone }) => {
        const el = labelElsRef.current.get(zone.id);
        const layout = newLayout.get(zone.id);

        if (el) {
          if (layout) {
            el.style.transform = `translate3d(${layout.x}px, ${layout.y}px, 0)`;
            el.style.display = 'block';
          } else {
            el.style.display = 'none';
          }
        }

        const lines = lineElsRef.current.get(zone.id) ?? [];
        const pd = projMap.get(zone.id);

        if (layout && pd) {
          lines.forEach((line, i) => {
            const m = pd.markers[i];
            if (!line || !m) return;
            line.setAttribute('x1', String(m.x));
            line.setAttribute('y1', String(m.y));
            line.setAttribute('x2', String(layout.anchor.x));
            line.setAttribute('y2', String(layout.anchor.y));
            line.style.display = '';
          });
        } else {
          lines.forEach((line) => {
            if (line) line.style.display = 'none';
          });
        }
      });

      raf = requestAnimationFrame(update);
    };

    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [projectionRef]);

  const handlePointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    zoneId: string,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const layout = layoutRef.current.get(zoneId);
    if (!layout) return;

    dragRef.current = {
      zoneId,
      startX: e.clientX,
      startY: e.clientY,
      origX: layout.x,
      origY: layout.y,
      w: layout.w,
      h: layout.h,
    };
    dragPosRef.current = { x: layout.x, y: layout.y };

    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const rawX = d.origX + (ev.clientX - d.startX);
      const rawY = d.origY + (ev.clientY - d.startY);
      const pushed = pushOutRect(
        { x: rawX, y: rawY, w: d.w, h: d.h },
        obstaclesRef.current,
        window.innerWidth,
        window.innerHeight,
      );
      dragPosRef.current = { x: pushed.x, y: pushed.y };
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      const pos = dragPosRef.current;
      dragRef.current = null;
      dragPosRef.current = null;
      if (pos) {
        propsRef.current.onLabelDragEnd(zoneId, pos);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const baseLabelStyle: CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    background: 'var(--glass-bg)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    borderStyle: 'solid',
    borderWidth: '1px',
    borderLeftWidth: '3px',
    borderRadius: '6px',
    padding: '4px 8px',
    fontSize: '0.6875rem',
    fontWeight: 600,
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    userSelect: 'none',
    pointerEvents: 'auto',
    cursor: 'grab',
    touchAction: 'none',
    willChange: 'transform',
    display: 'none',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 90,
      }}
    >
      <svg
        width="100%"
        height="100%"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        {zones.map(({ zone, risk }) => {
          if (!visibility.get(zone.id)) return null;
          const color = SEVERITY_COLORS[risk.severity];
          return (
            <g key={zone.id}>
              {zone.points.map((_, i) => (
                <line
                  key={i}
                  ref={(el) => {
                    if (el) {
                      const arr = lineElsRef.current.get(zone.id) ?? [];
                      arr[i] = el;
                      lineElsRef.current.set(zone.id, arr);
                    } else {
                      const arr = lineElsRef.current.get(zone.id);
                      if (arr) arr[i] = null;
                    }
                  }}
                  stroke={color}
                  strokeWidth={1.5}
                  style={{ display: 'none' }}
                />
              ))}
            </g>
          );
        })}
      </svg>

      {zones.map(({ zone, risk }) => {
        if (!visibility.get(zone.id)) return null;
        const color = SEVERITY_COLORS[risk.severity];
        return (
          <div
            key={zone.id}
            ref={(el) => {
              if (el) labelElsRef.current.set(zone.id, el);
              else labelElsRef.current.delete(zone.id);
            }}
            style={{
              ...baseLabelStyle,
              borderColor: color,
              borderLeftColor: color,
              color,
            }}
            onPointerDown={(e) => handlePointerDown(e, zone.id)}
          >
            {zone.label} · {risk.percentage}%
          </div>
        );
      })}
    </div>
  );
};