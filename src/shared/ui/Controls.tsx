import type { ComponentPropsWithRef } from 'react';
import styles from './Controls.module.css';

type Variant = 'plain' | 'primary' | 'danger';
export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: Variant;
  loading?: boolean;
};
const classes = (...names: (string | undefined | false)[]) => names.filter(Boolean).join(' ');

export function Button({ variant = 'plain', loading = false, disabled, type = 'button', className, ...props }: ButtonProps) {
  // The mk-* hooks bridge old unlayered CSS until its remaining callers are migrated.
  const legacy = variant === 'primary' ? 'mk-primary' : variant === 'danger' ? 'mk-delete-button' : undefined;
  return <button {...props} type={type} disabled={disabled || loading} aria-busy={loading || props['aria-busy']} className={classes(styles.button, styles[variant], legacy, className)} />;
}

export function IconButton({ className, ...props }: Omit<ButtonProps, 'aria-label'> & { 'aria-label': string }) {
  return <Button {...props} className={classes(styles.iconButton, className)} />;
}

export function Input({ className, ...props }: ComponentPropsWithRef<'input'>) {
  return <input {...props} className={classes(styles.field, className)} />;
}

export function Textarea({ className, ...props }: ComponentPropsWithRef<'textarea'>) {
  return <textarea {...props} className={classes(styles.field, className)} />;
}

export function Checkbox({ className, ...props }: Omit<ComponentPropsWithRef<'input'>, 'type'>) {
  // Compose with a labelled hit area; do not replace native checked/disabled semantics.
  return <input {...props} type="checkbox" className={classes(styles.checkbox, className)} />;
}

export function Alert({ className, ...props }: ComponentPropsWithRef<'p'>) {
  return <p role="alert" {...props} className={classes(styles.error, 'redText', className)} />;
}
