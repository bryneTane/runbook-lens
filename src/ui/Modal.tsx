import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./Modal.module.css";

/**
 * A modal on the native dialog element: the browser handles focus, Escape and making the page behind inert.
 * Clicking outside the content closes it too.
 */
export function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // The dialog leaves the top layer when it is removed from the page, so unmounting is enough to close it.
  // Calling close() on unmount would fire onClose, and React's development double mount would close it at once.
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={styles.dialog}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      // Escape belongs to the modal while it is open, not to the page shortcuts behind it.
      onKeyDown={(event) => event.key === "Escape" && event.stopPropagation()}
    >
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          <button type="button" className={`${styles.close} with-icon`} onClick={onClose}>
            <X size={14} aria-hidden /> Close
          </button>
        </header>
        <div className={styles.body}>{children}</div>
      </div>
    </dialog>
  );
}
