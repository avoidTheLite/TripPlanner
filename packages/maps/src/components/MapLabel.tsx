import React from 'react';
import type { Point } from '../types.ts';

interface MapLabelProps {
  text: string;
  position: Point;
  offset?: Point;
  fontSize?: number;
  anchor?: 'start' | 'middle' | 'end';
  className?: string;
}

/** Positioned SVG text label — uses label-shadow filter for readability. */
export const MapLabel = ({
  text,
  position,
  offset = { x: 0, y: -16 },
  fontSize = 11,
  anchor = 'middle',
}: MapLabelProps): React.JSX.Element => (
  <text
    x={position.x + offset.x}
    y={position.y + offset.y}
    textAnchor={anchor}
    fontSize={fontSize}
    fontFamily="system-ui, -apple-system, sans-serif"
    fontWeight={500}
    fill="hsl(222, 47%, 15%)"
    filter="url(#label-shadow)"
    className="pointer-events-none select-none"
    aria-hidden="true"
  >
    {text}
  </text>
);
