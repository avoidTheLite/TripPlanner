import React from 'react';
import type { Point } from '../types.ts';

interface MapTooltipProps {
  visible: boolean;
  position: Point;
  children: React.ReactNode;
}

/**
 * Hover tooltip positioned outside the SVG using absolute CSS positioning.
 * Must be rendered in a relative-positioned wrapper div alongside the SVG.
 */
export const MapTooltip = ({ visible, position, children }: MapTooltipProps): React.JSX.Element => {
  if (!visible) return <></>;

  return (
    <div
      role="tooltip"
      style={{
        position: 'absolute',
        left: position.x + 12,
        top: position.y - 8,
        pointerEvents: 'none',
        zIndex: 10,
        boxShadow: 'var(--shadow-tooltip)',
        transition: `opacity var(--duration-fast) var(--ease-default)`,
      }}
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md px-3 py-2 text-sm max-w-56"
    >
      {children}
    </div>
  );
};
