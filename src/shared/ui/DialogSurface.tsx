import { useEffect, useRef } from 'react';
import type { FormEventHandler, KeyboardEvent, ReactNode, RefObject } from 'react';
import { dialogTabStops, lockModalBodyScroll, trapDialogTab } from './modal-focus';
import styles from './DialogSurface.module.css';

type AccessibleName = { 'aria-label': string; 'aria-labelledby'?: never } |
  { 'aria-labelledby': string; 'aria-label'?: never };
type Surface = { kind: 'form'; onSubmit: FormEventHandler<HTMLFormElement> } |
  { kind?: 'section'; onSubmit?: never };
export type DialogSurfaceProps = AccessibleName & Surface & {
  children: ReactNode;
  className?: string;
  onDismiss: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
  // Existing transaction/recurring controllers own focus across form/detail transitions.
  manageFocus?: boolean;
};

export function DialogSurface(props: DialogSurfaceProps) {
  const { children, className, onDismiss, initialFocusRef, manageFocus = true } = props;
  const formRef = useRef<HTMLFormElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => lockModalBodyScroll(), []);
  useEffect(() => {
    if (!manageFocus) return;
    const previous = document.activeElement;
    const panel = formRef.current ?? sectionRef.current;
    const target = initialFocusRef?.current ?? (panel && dialogTabStops(panel)[0]);
    target?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [initialFocusRef, manageFocus]);
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onDismiss();
    } else trapDialogTab(event);
  };
  const surfaceProps = {
    className: [styles.surface, 'mk-dialog', className].filter(Boolean).join(' '),
    role: 'dialog',
    'aria-modal': true as const,
    'aria-label': props['aria-label'],
    'aria-labelledby': props['aria-labelledby'],
    onClick: (event: React.MouseEvent<HTMLElement>) => event.stopPropagation(),
    onKeyDown: handleKeyDown,
  };
  return <div className={styles.overlay + ' mk-overlay'} onClick={event => {
    if (event.target === event.currentTarget) onDismiss();
  }}>
    {props.kind === 'form'
      ? <form {...surfaceProps} ref={formRef} onSubmit={props.onSubmit}>{children}</form>
      : <section {...surfaceProps} ref={sectionRef}>{children}</section>}
  </div>;
}
