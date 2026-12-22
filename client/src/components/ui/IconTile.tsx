import React from 'react';
import { CategoryIcon } from '../glass/CategoryIcon';

interface IconTileProps {
  icon: string;
  color?: string;
  size?: number;
  iconSize?: number;
  className?: string;
}

/** Solid colour with a dark icon: vivid, and readable in both themes. */
export const IconTile: React.FC<IconTileProps> = ({
  icon,
  color,
  size = 40,
  iconSize = Math.round(size * 0.46),
  className = '',
}) => (
  <span
    className={`flex shrink-0 items-center justify-center ${className}`}
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.34,
      backgroundColor: color || 'var(--accent-soft)',
    }}
  >
    <CategoryIcon name={icon} size={iconSize} color={color ? '#17172b' : 'var(--accent)'} />
  </span>
);
