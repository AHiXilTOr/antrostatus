// src/components/BottomSheet.tsx
import { useEffect, type ReactNode } from 'react';
import { X, type LucideIcon } from 'lucide-react';
import styles from './BottomSheet.module.css';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: LucideIcon;
  status?: boolean;
  meta?: string;
  children: ReactNode;
}

export const BottomSheet = ({
  open,
  onClose,
  title,
  icon: Icon,
  status = false,
  meta,
  children,
}: BottomSheetProps) => {
  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={styles.sheet} onClick={(e) => e.stopPropagation()}>
        <div className={styles.handle} aria-hidden="true" />
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            {status && <span className={styles.statusDot} aria-hidden="true" />}
            {Icon && (
              <span className={styles.headerIcon}>
                <Icon size="1.125rem" />
              </span>
            )}
            <span className={styles.title}>{title}</span>
          </div>
          <div className={styles.headerRight}>
            {meta && <span className={styles.meta}>{meta}</span>}
            <button
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Закрыть"
              type="button"
            >
              <X size="1.25rem" />
            </button>
          </div>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
};