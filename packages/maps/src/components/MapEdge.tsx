import React from 'react';
import type { TopologyEdge, Point } from '../types.ts';
import { EDGE_STYLES } from '../styles/mapTokens.ts';
import { computeEdgePath } from '../layout/schematicLayout.ts';

interface MapEdgeProps {
  edge: TopologyEdge;
  fromPos: Point;
  toPos: Point;
  color?: string;
  bundleOffset?: number;
  isHovered?: boolean;
  isActive?: boolean;
  onHover?: (edgeId: string | null) => void;
  onClick?: (edgeId: string) => void;
}

/** Renders a single transit edge as an SVG path (never a root <svg>). */
export const MapEdge = ({
  edge,
  fromPos,
  toPos,
  color = 'hsl(215, 16%, 47%)',
  bundleOffset = 0,
  isHovered = false,
  isActive = true,
  onHover,
  onClick,
}: MapEdgeProps): React.JSX.Element => {
  const edgeStyle = EDGE_STYLES[edge.type as keyof typeof EDGE_STYLES] ?? EDGE_STYLES.default;
  const pathD = computeEdgePath(fromPos, toPos, bundleOffset);

  const opacity = isActive ? (isHovered ? 1 : 0.85) : 0.15;
  const strokeWidth = isHovered ? edgeStyle.strokeWidth + 1 : edgeStyle.strokeWidth;
  const dashArray = edgeStyle.strokeDasharray === 'none' ? undefined : edgeStyle.strokeDasharray;

  // Flights use a double-line: thick colored outer + thin white inner → alternating color effect.
  const innerStrokeWidth = 'innerStrokeWidth' in edgeStyle ? edgeStyle.innerStrokeWidth : undefined;
  const isFlight = innerStrokeWidth !== undefined;

  const transitionStyle: React.CSSProperties = {
    transition: `opacity var(--duration-fast) var(--ease-default), stroke-width var(--duration-fast) var(--ease-default)`,
  };

  return (
    <g
      style={{
        cursor: onClick ? 'pointer' : 'default',
        transition: `opacity var(--duration-normal) var(--ease-default)`,
      }}
    >
      {/* Wide invisible hit area for easy hover/click */}
      <path
        d={pathD}
        stroke="transparent"
        strokeWidth={Math.max(edgeStyle.strokeWidth + 8, 12)}
        fill="none"
        className="pointer-events-auto"
        onMouseEnter={() => onHover?.(edge.id)}
        onMouseLeave={() => onHover?.(null)}
        onClick={() => onClick?.(edge.id)}
        aria-label={`${edge.label ?? edge.type} route segment`}
      />

      {isFlight ? (
        <>
          {/* Outer thick colored line */}
          <path
            d={pathD}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={opacity}
            className="pointer-events-none"
            style={transitionStyle}
          />
          {/* Inner thin white line — creates the alternating color (red-white-red) railroad effect */}
          <path
            d={pathD}
            stroke="white"
            strokeWidth={isHovered ? innerStrokeWidth + 0.5 : innerStrokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={opacity}
            className="pointer-events-none"
            style={transitionStyle}
          />
        </>
      ) : (
        /* Single line for train, taxi, walk, bus */
        <path
          d={pathD}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={dashArray}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity={opacity}
          className="pointer-events-none"
          style={transitionStyle}
        />
      )}
    </g>
  );
};
