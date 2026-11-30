import { ReactNode, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

interface DisclosureProps {
  /** Content rendered inside the trigger button. */
  trigger: ReactNode;
  /** Menu content. Render list items as `<li>` children of a `<ul>`. */
  children: ReactNode;
  triggerClassName?: string;
  menuClassName?: string;
  align?: 'left' | 'right';
  triggerLabel?: string;
  id?: string;
}

/**
 * A disclosure popover.
 *
 * The master book allows a `role="menu"` only when the full menu keyboard
 * contract is implemented. This component implements the simpler and fully
 * supported disclosure pattern instead: `aria-haspopup`, a live
 * `aria-expanded`, Escape to close, outside click to close, and focus
 * returned to the trigger.
 */
export function Disclosure({
  trigger,
  children,
  triggerClassName = 'btn btn-ghost',
  menuClassName = 'dropdown-menu',
  align = 'left',
  triggerLabel,
  id,
}: DisclosureProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const menuClasses = [menuClassName, align === 'right' ? 'dropdown-menu-right' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className="dropdown" ref={rootRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={triggerClassName}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={triggerLabel}
        onClick={() => setOpen(current => !current)}
      >
        {trigger}
      </button>
      <ul
        className={menuClasses}
        hidden={!open}
        onClick={event => {
          if ((event.target as HTMLElement).closest('a, button')) setOpen(false);
        }}
      >
        {children}
      </ul>
    </div>
  );
}
