import type { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export type BadgeVariant = 'neutral' | 'normal' | 'low' | 'empty' | 'accent';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-bg text-text-muted border-border dark:bg-surface dark:text-text-muted dark:border-border',
  normal: 'bg-status-normal-bg text-status-normal-text border-transparent',
  low: 'bg-status-low-bg text-status-low-text border-transparent',
  empty: 'bg-status-empty-bg text-status-empty-text border-transparent',
  accent: 'bg-accent-light text-accent border-transparent',
};

export function Badge({ variant = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-tight transition-colors duration-150 motion-reduce:transition-none',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
