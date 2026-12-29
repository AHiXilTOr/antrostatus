import {
  type LucideIcon,
} from 'lucide-react';

import styles from './MobileNav.module.css';

// =========================================================
// TYPES
// =========================================================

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

// =========================================================
// COMPONENT
// =========================================================

export const MobileNav = ({
  items,
}: MobileNavProps) => {
  return (
    <nav
      className={styles.nav}
      aria-label="Основная навигация"
    >
      <div className={styles.inner}>
        {items.map((item) => {
          const Icon = item.icon;

          const className = [
            styles.item,
            item.active === true
              ? styles.itemActive
              : '',
            item.disabled
              ? styles.itemDisabled
              : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={item.id}
              type="button"
              className={className}
              onClick={item.onClick}
              disabled={item.disabled}
              aria-label={item.label}
              aria-pressed={
                item.active === undefined
                  ? undefined
                  : item.active
              }
              title={item.label}
              data-nav-item={item.id}
            >
              <Icon
                size="1.25rem"
                aria-hidden="true"
                focusable="false"
              />

              <span className={styles.label}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};