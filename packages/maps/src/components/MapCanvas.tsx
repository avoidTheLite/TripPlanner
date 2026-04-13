import React, { useRef, useCallback } from 'react';
import type { BoundingBox } from '../types.ts';

interface MapCanvasProps {
  viewBox: string;
  bounds: BoundingBox;
  children: React.ReactNode;
  className?: string;
  onPanZoomChange?: (transform: { x: number; y: number; scale: number }) => void;
}

/**
 * Root SVG container for the map service.
 * Owns the <svg> root, <defs>, and the pan/zoom transform group.
 * All child SVG components (MapNode, MapEdge, etc.) render inside the content group.
 */
export const MapCanvas = ({
  viewBox,
  bounds,
  children,
  className = '',
}: MapCanvasProps): React.JSX.Element => {
  const svgRef = useRef<SVGSVGElement>(null);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'Escape') {
      svgRef.current?.blur();
    }
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox={viewBox}
      width={bounds.width}
      height={bounds.height}
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Route comparison map showing transit options from Jacksonville to Florence"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      style={{ maxHeight: '600px' }}
    >
      <defs>
        {/* Arrow marker for directional edges */}
        <marker
          id="arrow-end"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path
            d="M2 2L8 5L2 8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </marker>

        {/* Glow filter for selected/hovered elements */}
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Subtle drop shadow for node labels */}
        <filter id="label-shadow" x="-5%" y="-10%" width="110%" height="120%">
          <feFlood floodColor="white" floodOpacity="0.8" result="bg" />
          <feMerge>
            <feMergeNode in="bg" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* All map content rendered inside this group */}
      <g className="map-content">
        {children}
      </g>
    </svg>
  );
};
