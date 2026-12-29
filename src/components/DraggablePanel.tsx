import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from 'react';

// =========================================================
// TYPES
// =========================================================

interface DraggablePanelProps {
  children: ReactNode;
  initialPosition: {
    x: number;
    y: number;
  };
  className?: string;
}

interface Position {
  x: number;
  y: number;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  panelX: number;
  panelY: number;
  started: boolean;
}

// =========================================================
// CONSTANTS
// =========================================================

const DRAG_THRESHOLD = 4;

const INTERACTIVE_SELECTOR = [
  'button',
  'a[href]',
  'input',
  'select',
  'textarea',
  '[role="button"]',
  '[data-no-drag]',
  '[contenteditable="true"]',
  '.recommendations',
  '.factorGrid',
].join(',');

// =========================================================
// HELPERS
// =========================================================

const sanitizePosition = (
  position: Position,
): Position => ({
  x: Number.isFinite(position.x)
    ? position.x
    : 0,

  y: Number.isFinite(position.y)
    ? position.y
    : 0,
});

// =========================================================
// COMPONENT
// =========================================================

export const DraggablePanel = ({
  children,
  initialPosition,
  className = '',
}: DraggablePanelProps) => {
  // =======================================================
  // STATE
  // =======================================================

  const [position, setPosition] = useState<Position>(
    () => sanitizePosition(initialPosition),
  );

  const [isDragging, setIsDragging] = useState(false);

  // =======================================================
  // REFS
  // =======================================================

  const panelRef = useRef<HTMLDivElement>(null);

  const positionRef = useRef<Position>(
    sanitizePosition(initialPosition),
  );

  const dragRef = useRef<DragState | null>(null);

  // =======================================================
  // CLAMP POSITION
  // =======================================================

  const clampPosition = useCallback(
    (nextPosition: Position): Position => {
      const element = panelRef.current;

      const safePosition =
        sanitizePosition(nextPosition);

      if (!element) {
        return safePosition;
      }

      const offsetParent =
        element.offsetParent instanceof HTMLElement
          ? element.offsetParent
          : null;

      const viewport = window.visualViewport;

      const availableWidth = offsetParent
        ? offsetParent.clientWidth
        : viewport?.width ?? window.innerWidth;

      const availableHeight = offsetParent
        ? offsetParent.clientHeight
        : viewport?.height ?? window.innerHeight;

      const panelWidth = element.offsetWidth;
      const panelHeight = element.offsetHeight;

      const maxX = Math.max(
        0,
        availableWidth - panelWidth,
      );

      const maxY = Math.max(
        0,
        availableHeight - panelHeight,
      );

      return {
        x: Math.min(
          Math.max(0, safePosition.x),
          maxX,
        ),

        y: Math.min(
          Math.max(0, safePosition.y),
          maxY,
        ),
      };
    },
    [],
  );

  // =======================================================
  // UPDATE POSITION
  // =======================================================

  const updatePosition = useCallback(
    (nextPosition: Position) => {
      const clampedPosition =
        clampPosition(nextPosition);

      positionRef.current = clampedPosition;

      setPosition(clampedPosition);
    },
    [clampPosition],
  );

  // =======================================================
  // SYNC INITIAL POSITION
  // =======================================================

  useEffect(() => {
    updatePosition(initialPosition);
  }, [
    initialPosition.x,
    initialPosition.y,
    updatePosition,
  ]);

  // =======================================================
  // RESPONSIVE RESIZE
  // =======================================================

  useEffect(() => {
    const element = panelRef.current;

    if (!element) {
      return;
    }

    const handleResize = () => {
      updatePosition(positionRef.current);
    };

    window.addEventListener(
      'resize',
      handleResize,
    );

    window.addEventListener(
      'orientationchange',
      handleResize,
    );

    const viewport = window.visualViewport;

    viewport?.addEventListener(
      'resize',
      handleResize,
    );

    viewport?.addEventListener(
      'scroll',
      handleResize,
    );

    let observer: ResizeObserver | null = null;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);

      observer.observe(element);

      if (
        element.offsetParent instanceof HTMLElement
      ) {
        observer.observe(element.offsetParent);
      }
    }

    handleResize();

    return () => {
      window.removeEventListener(
        'resize',
        handleResize,
      );

      window.removeEventListener(
        'orientationchange',
        handleResize,
      );

      viewport?.removeEventListener(
        'resize',
        handleResize,
      );

      viewport?.removeEventListener(
        'scroll',
        handleResize,
      );

      observer?.disconnect();
    };
  }, [updatePosition]);

  // =======================================================
  // POINTER DOWN
  // =======================================================

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    // Только основная кнопка мыши или основной указатель.

    if (!event.isPrimary) {
      return;
    }

    if (
      event.pointerType === 'mouse' &&
      event.button !== 0
    ) {
      return;
    }

    // Не начинаем перемещение при взаимодействии
    // с кнопками, полями ввода и прокручиваемыми блоками.

    const target = event.target;

    if (
      target instanceof Element &&
      target.closest(INTERACTIVE_SELECTOR)
    ) {
      return;
    }

    const currentPosition =
      positionRef.current;

    dragRef.current = {
      pointerId: event.pointerId,

      startX: event.clientX,
      startY: event.clientY,

      panelX: currentPosition.x,
      panelY: currentPosition.y,

      started: false,
    };

    // Захватываем указатель именно на панели,
    // а не на дочернем элементе.

    try {
      event.currentTarget.setPointerCapture(
        event.pointerId,
      );
    } catch {
      dragRef.current = null;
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

    const deltaX =
      event.clientX - drag.startX;

    const deltaY =
      event.clientY - drag.startY;

    // Не считаем обычное нажатие перемещением.
    // Это сохраняет нормальную работу кликов.

    if (!drag.started) {
      const distance = Math.hypot(
        deltaX,
        deltaY,
      );

      if (distance < DRAG_THRESHOLD) {
        return;
      }

      drag.started = true;

      setIsDragging(true);
    }

    event.preventDefault();

    updatePosition({
      x: drag.panelX + deltaX,
      y: drag.panelY + deltaY,
    });
  };

  // =======================================================
  // POINTER UP / CANCEL
  // =======================================================

  const finishDragging = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;

    if (
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return;
    }

    dragRef.current = null;

    setIsDragging(false);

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
  };

  // =======================================================
  // LOST POINTER CAPTURE
  // =======================================================

  const handleLostPointerCapture = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;

    if (
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return;
    }

    dragRef.current = null;

    setIsDragging(false);
  };

  // =======================================================
  // STYLES
  // =======================================================

  const panelStyle: React.CSSProperties = {
    position: 'absolute',

    left: 0,
    top: 0,

    transform: `translate3d(
      ${position.x}px,
      ${position.y}px,
      0
    )`,

    cursor: isDragging
      ? 'grabbing'
      : 'grab',

    zIndex: isDragging ? 50 : 10,

    transition: isDragging
      ? 'none'
      : 'transform 0.1s ease-out',

    userSelect: isDragging
      ? 'none'
      : 'auto',

    WebkitUserSelect: isDragging
      ? 'none'
      : 'auto',

    touchAction: 'auto',

    willChange: isDragging
      ? 'transform'
      : 'auto',
  };

  // =======================================================
  // RENDER
  // =======================================================

  return (
    <div
      ref={panelRef}
      className={className}
      data-panel="true"
      style={panelStyle}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDragging}
      onPointerCancel={finishDragging}
      onLostPointerCapture={handleLostPointerCapture}
    >
      {children}
    </div>
  );
};