import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  body,
  actionLabel,
  onAction,
  compact = false,
}) => (
  <div className={`flex flex-col items-center text-center ${compact ? 'py-4' : 'py-8'}`}>
    <span
      className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-sun text-sun-ink"
      aria-hidden="true"
    >
      {icon}
    </span>
    <h4 className="text-base font-bold text-ink">{title}</h4>
    <p className="mx-auto mt-1 max-w-[18rem] text-sm leading-relaxed text-muted">{body}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="pressable mt-4 min-h-11 rounded-full bg-accent px-5 text-sm font-bold text-white"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
