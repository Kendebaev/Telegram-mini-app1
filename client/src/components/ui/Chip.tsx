import React from 'react';

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  accent?: string;
  icon?: React.ReactNode;
  size?: 'sm' | 'md';
}

export const Chip: React.FC<ChipProps> = ({
  active = false,
  accent = 'var(--accent)',
  icon,
  size = 'md',
  className = '',
  children,
  ...props
}) => (
  <button
    type="button"
    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full text-sm font-semibold transition-colors duration-150 active:scale-95 ${
      size === 'sm' ? 'min-h-9 px-3.5' : 'min-h-11 px-4'
    } ${active ? '' : 'bg-panel-inset text-ink-soft'} ${className}`}
    style={
      active
        ? {
            backgroundColor: accent,
            // Category colours are light, theme colours carry their own contrast pair
            color: accent.startsWith('#') ? '#17172b' : 'var(--on-accent)',
          }
        : undefined
    }
    {...props}
  >
    {icon}
    {children}
  </button>
);
