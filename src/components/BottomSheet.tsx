import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import {
  X,
  type LucideIcon,
} from 'lucide-react';

import styles from './BottomSheet.module.css';

// =========================================================
// TYPES
// =========================================================

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: LucideIcon;
  status?: boolean;
  meta?: string;
  children: ReactNode;
}

// =========================================================
// FOCUS MANAGEMENT
// =========================================================

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const getFocusableElements = (
  container: HTMLElement,
): HTMLElement[] => {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      FOCUSABLE_SELECTOR,
    ),
  ).filter((element) => {
    return (
      element.getAttribute('aria-hidden') !== 'true' &&
      element.getAttribute('tabindex') !== '-1' &&
      element.getClientRects().length > 0
    );
  });
};

// =========================================================
// COMPONENT
// =========================================================

export const BottomSheet = ({
  open,
  onClose,
  title,
  icon: Icon,
  status = false,
  meta,
  children,
}: BottomSheetProps) => {
  // =======================================================
  // REFS
  // =======================================================

  const dialogRef = useRef<HTMLDivElement>(null);

  const closeButtonRef =
    useRef<HTMLButtonElement>(null);

  const onCloseRef = useRef(onClose);

  const titleId = useId();

  // Всегда используем актуальный callback закрытия.

  onCloseRef.current = onClose;

  // =======================================================
  // SCROLL LOCK AND ACCESSIBILITY
  // =======================================================

  useEffect(() => {
    if (!open) {
      return;
    }

    const body = document.body;
    const html = document.documentElement;

    // Запоминаем элемент, на котором находился фокус
    // до открытия шторки.

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Сохраняем текущую позицию страницы.

    const scrollY = window.scrollY;

    // Сохраняем предыдущие inline-стили.

    const previousBodyStyles = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      touchAction: body.style.touchAction,
    };

    const previousHtmlOverscroll =
      html.style.overscrollBehavior;

    // =====================================================
    // LOCK BACKGROUND SCROLL
    // =====================================================

    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    body.style.touchAction = 'none';

    html.style.overscrollBehavior = 'none';

    // =====================================================
    // INITIAL FOCUS
    // =====================================================

    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({
        preventScroll: true,
      });
    });

    // =====================================================
    // KEYBOARD EVENTS
    // =====================================================

    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      const dialog = dialogRef.current;

      if (!dialog) {
        return;
      }

      // Escape закрывает шторку.

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();

        onCloseRef.current();

        return;
      }

      // Управление клавишей Tab.

      if (event.key !== 'Tab') {
        return;
      }

      const focusable =
        getFocusableElements(dialog);

      if (focusable.length === 0) {
        event.preventDefault();

        dialog.focus({
          preventScroll: true,
        });

        return;
      }

      const first = focusable[0];

      const last =
        focusable[focusable.length - 1];

      const activeElement =
        document.activeElement;

      const activeIndex =
        activeElement instanceof HTMLElement
          ? focusable.indexOf(activeElement)
          : -1;

      // Если фокус оказался вне доступных элементов
      // диалога, возвращаем его внутрь.

      if (
        !dialog.contains(activeElement) ||
        activeIndex === -1
      ) {
        event.preventDefault();

        if (event.shiftKey) {
          last.focus();
        } else {
          first.focus();
        }

        return;
      }

      // Shift + Tab с первого элемента.

      if (
        event.shiftKey &&
        activeElement === first
      ) {
        event.preventDefault();
        last.focus();

        return;
      }

      // Tab с последнего элемента.

      if (
        !event.shiftKey &&
        activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    // =====================================================
    // FOCUS TRAP
    // =====================================================

    const handleFocusIn = (
      event: FocusEvent,
    ) => {
      const dialog = dialogRef.current;

      if (!dialog) {
        return;
      }

      // Не позволяем перевести фокус
      // на элементы фоновой страницы.

      if (
        event.target instanceof Node &&
        !dialog.contains(event.target)
      ) {
        closeButtonRef.current?.focus({
          preventScroll: true,
        });
      }
    };

    // =====================================================
    // REGISTER EVENTS
    // =====================================================

    document.addEventListener(
      'keydown',
      handleKeyDown,
      true,
    );

    document.addEventListener(
      'focusin',
      handleFocusIn,
      true,
    );

    // =====================================================
    // CLEANUP
    // =====================================================

    return () => {
      window.cancelAnimationFrame(focusFrame);

      document.removeEventListener(
        'keydown',
        handleKeyDown,
        true,
      );

      document.removeEventListener(
        'focusin',
        handleFocusIn,
        true,
      );

      // Восстанавливаем стили body.

      body.style.position =
        previousBodyStyles.position;

      body.style.top =
        previousBodyStyles.top;

      body.style.left =
        previousBodyStyles.left;

      body.style.right =
        previousBodyStyles.right;

      body.style.width =
        previousBodyStyles.width;

      body.style.overflow =
        previousBodyStyles.overflow;

      body.style.touchAction =
        previousBodyStyles.touchAction;

      html.style.overscrollBehavior =
        previousHtmlOverscroll;

      // Возвращаем страницу на прежнюю позицию.

      window.scrollTo(0, scrollY);

      // Возвращаем фокус предыдущему элементу.

      if (
        previousFocus &&
        previousFocus.isConnected
      ) {
        previousFocus.focus({
          preventScroll: true,
        });
      }
    };
  }, [open]);

  // =======================================================
  // CLOSED STATE
  // =======================================================

  if (!open) {
    return null;
  }

  // =======================================================
  // BACKDROP CLICK
  // =======================================================

  const handleBackdropClick = (
    event: ReactMouseEvent<HTMLDivElement>,
  ) => {
    // Закрываем шторку только при нажатии
    // непосредственно на затемнённый фон.

    if (event.target === event.currentTarget) {
      onCloseRef.current();
    }
  };

  // =======================================================
  // RENDER
  // =======================================================

  return (
    <div
      className={styles.backdrop}
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        {/* ===========================================
            HANDLE
            =========================================== */}

        <div
          className={styles.handle}
          aria-hidden="true"
        />

        {/* ===========================================
            HEADER
            =========================================== */}

        <div className={styles.header}>
          <div className={styles.headerLeft}>
            {status && (
              <span
                className={styles.statusDot}
                aria-hidden="true"
              />
            )}

            {Icon && (
              <span
                className={styles.headerIcon}
                aria-hidden="true"
              >
                <Icon size="1.125rem" />
              </span>
            )}

            <span
              id={titleId}
              className={styles.title}
            >
              {title}
            </span>
          </div>

          {/* =========================================
              HEADER ACTIONS
              ========================================= */}

          <div className={styles.headerRight}>
            {meta && (
              <span className={styles.meta}>
                {meta}
              </span>
            )}

            <button
              ref={closeButtonRef}
              className={styles.closeBtn}
              onClick={() => onCloseRef.current()}
              aria-label="Закрыть"
              title="Закрыть"
              type="button"
            >
              <X size="1.25rem" />
            </button>
          </div>
        </div>

        {/* ===========================================
            SCROLLABLE CONTENT
            =========================================== */}

        <div className={styles.body}>
          {children}
        </div>
      </div>
    </div>
  );
};