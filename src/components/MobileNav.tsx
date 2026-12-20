// src/components/MobileNav.tsx
import { type LucideIcon } from 'lucide-react';
import styles from './MobileNav.module.css';

export interface MobileNavItem {
  id: string;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}

interface MobileNavProps {
  items: MobileNavItem[];
}

export const MobileNav = ({ items }: MobileNavProps) => {
  return (
    <nav className={styles.nav} aria-label="Основная навигация">
      <div className={styles.inner}>
        {items.map((item) => {
          const Icon = item.icon;
          const cls = [
            styles.item,
            item.active ? styles.itemActive : '',
            item.disabled ? styles.itemDisabled : '',
          ].filter(Boolean).join(' ');
          return (
            <button
              key={item.id}
              className={cls}
              onClick={item.onClick}
              disabled={item.disabled}
              aria-label={item.label}
              aria-pressed={item.active}
              type="button"
            >
              <Icon size="1.25rem" />
              <span className={styles.label}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};