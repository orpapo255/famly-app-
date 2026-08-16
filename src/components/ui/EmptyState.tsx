import type { ReactNode } from 'react';

interface EmptyStateProps {
  emoji?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function EmptyState({ emoji = '✨', title, subtitle, actions }: EmptyStateProps) {
  return (
    <div className="text-center py-12 px-6 animate-fade-in">
      <div className="text-4xl mb-3">{emoji}</div>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      {subtitle && <p className="mt-1.5 text-sm text-ink-soft max-w-xs mx-auto">{subtitle}</p>}
      {actions && <div className="mt-6 flex flex-wrap gap-3 justify-center">{actions}</div>}
    </div>
  );
}
